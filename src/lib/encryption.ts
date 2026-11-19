import nacl from 'tweetnacl';
import { encodeAbiParameters, hexToBytes, isAddress, isHex, sha256, stringToBytes, toHex, type Address, type Hex } from 'viem';

/**
 * End-to-end encryption for queries (X25519 + XSalsa20-Poly1305), wire-compatible with verora-sdk:
 * - encrypted query:    UTF-8 JSON { ciphertext, nonce, ephemeralPublicKey, replyPublicKey }
 * - encrypted response: UTF-8 JSON { version: 2, context, ciphertext, nonce, ephemeralPublicKey }
 * The requester key pair is derived from a wallet signature, so nothing secret is ever stored and
 * answers stay readable after a reload.
 *
 * A response is bound to the answer slot it was written for (chain, QueryConsumer, query, agent): the
 * secretbox key is sha512(box shared key || contextDigest)[0..32] with
 * contextDigest = sha256("Verora encrypted response v2" || abi.encode(chainId, queryConsumer, queryId, agentId)).
 * A ciphertext an agent copied from another query therefore never decrypts. The clear-text `context`
 * field only makes that case reportable; the binding does not depend on it.
 */
export const ENCRYPTION_KEY_MESSAGE =
  'Verora encryption key v1\n\nSign to unlock end-to-end encrypted queries. This does not send a transaction or cost gas.';

const ENCRYPTED_RESPONSE_VERSION = 2;
const RESPONSE_CONTEXT_DOMAIN = 'Verora encrypted response v2';
const CONTEXT_DIGEST_BYTES = 32;

export interface EncryptionKeyPair {
  publicKey: string;
  secretKey: Uint8Array;
}

/** The answer slot an encrypted response belongs to */
export interface ResponseContext {
  chainId: number;
  queryConsumer: Address;
  queryId: Hex;
  agentId: Hex;
}

/** The response is not encrypted for this key, or it was tampered with */
export class DecryptionError extends Error {}

/** The response is encrypted for a different query, agent, chain, or QueryConsumer */
export class ResponseContextMismatchError extends DecryptionError {}

/** The response predates context binding (or is not a Verora response at all) */
export class UnsupportedResponseFormatError extends DecryptionError {}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

export function isValidPublicKey(publicKey: string): boolean {
  try {
    return fromBase64(publicKey).length === nacl.box.publicKeyLength;
  } catch {
    return false;
  }
}

export function keyPairFromSignature(signature: Hex): EncryptionKeyPair {
  const keyPair = nacl.box.keyPair.fromSecretKey(hexToBytes(sha256(signature)));
  return { publicKey: toBase64(keyPair.publicKey), secretKey: keyPair.secretKey };
}

/** Encrypts a prompt for an agent; the result is the `queryData` of an `encrypted` query */
export function encryptQuery(prompt: string, agentPublicKey: string, replyPublicKey: string): Hex {
  if (!isValidPublicKey(agentPublicKey)) throw new Error('This agent has no valid encryption key');
  const ephemeral = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const ciphertext = nacl.box(new TextEncoder().encode(prompt), nonce, fromBase64(agentPublicKey), ephemeral.secretKey);
  const payload = {
    ciphertext: toBase64(ciphertext),
    nonce: toBase64(nonce),
    ephemeralPublicKey: toBase64(ephemeral.publicKey),
    replyPublicKey,
  };
  return toHex(new TextEncoder().encode(JSON.stringify(payload)));
}

const isBytes32 = (value: unknown): value is Hex => typeof value === 'string' && isHex(value, { strict: true }) && value.length === 66;

function responseContextDigest({ chainId, queryConsumer, queryId, agentId }: ResponseContext): Uint8Array {
  if (!Number.isSafeInteger(chainId) || chainId <= 0 || !isAddress(queryConsumer, { strict: false }) || !isBytes32(queryId) || !isBytes32(agentId)) {
    throw new DecryptionError('Invalid response context');
  }
  const encoded = hexToBytes(
    encodeAbiParameters(
      [{ type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }],
      [BigInt(chainId), queryConsumer, queryId, agentId],
    ),
  );
  const domain = stringToBytes(RESPONSE_CONTEXT_DOMAIN);
  const input = new Uint8Array(domain.length + encoded.length);
  input.set(domain);
  input.set(encoded, domain.length);
  return sha256(input, 'bytes');
}

/** Reads a base64 field of the response JSON, checking its decoded length when one is fixed */
function field(message: ReadonlyMap<string, unknown>, name: string, length?: number): Uint8Array {
  const value = message.get(name);
  if (typeof value !== 'string') throw new UnsupportedResponseFormatError(`Encrypted response has no ${name}`);
  let bytes: Uint8Array;
  try {
    bytes = fromBase64(value);
  } catch {
    throw new UnsupportedResponseFormatError(`Encrypted response has an invalid ${name}`);
  }
  if (length !== undefined && bytes.length !== length) throw new UnsupportedResponseFormatError(`Encrypted response has an invalid ${name}`);
  return bytes;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return toHex(a) === toHex(b);
}

/**
 * Decrypts an agent response for the answer slot in `context` with the requester key. Throws
 * `ResponseContextMismatchError` for a response written for another slot, `UnsupportedResponseFormatError`
 * for an unbound or malformed payload, and `DecryptionError` when it is not encrypted for this key.
 */
export function decryptResponse(responseData: Hex, secretKey: Uint8Array, context: ResponseContext): string {
  let message: unknown;
  try {
    message = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(hexToBytes(responseData)));
  } catch {
    throw new UnsupportedResponseFormatError('Response is not an encrypted Verora message');
  }
  if (typeof message !== 'object' || message === null || Array.isArray(message)) {
    throw new UnsupportedResponseFormatError('Response is not an encrypted Verora message');
  }
  const record = new Map<string, unknown>(Object.entries(message));
  if (record.get('version') !== ENCRYPTED_RESPONSE_VERSION) {
    throw new UnsupportedResponseFormatError('Response is not bound to its query (unsupported format)');
  }

  const contextDigest = responseContextDigest(context);
  if (!sameBytes(field(record, 'context', CONTEXT_DIGEST_BYTES), contextDigest)) {
    throw new ResponseContextMismatchError('Response was encrypted for a different query or agent');
  }
  const ciphertext = field(record, 'ciphertext');
  const nonce = field(record, 'nonce', nacl.secretbox.nonceLength);
  const ephemeralPublicKey = field(record, 'ephemeralPublicKey', nacl.box.publicKeyLength);

  const shared = nacl.box.before(ephemeralPublicKey, secretKey);
  const keyInput = new Uint8Array(shared.length + contextDigest.length);
  keyInput.set(shared);
  keyInput.set(contextDigest, shared.length);
  const key = nacl.hash(keyInput).slice(0, nacl.secretbox.keyLength);

  const plaintext = nacl.secretbox.open(ciphertext, nonce, key);
  if (!plaintext) throw new DecryptionError('This response was not encrypted for your wallet');
  return new TextDecoder().decode(plaintext);
}

export function decodeText(data: Hex): string {
  return new TextDecoder().decode(hexToBytes(data));
}

export function encodeText(text: string): Hex {
  return toHex(new TextEncoder().encode(text));
}

/** Random key pair for a new agent; the operator configures the secret key on the agent server */
export function generateAgentKeyPair(): { publicKey: string; secretKey: string } {
  const keyPair = nacl.box.keyPair();
  return { publicKey: toBase64(keyPair.publicKey), secretKey: toBase64(keyPair.secretKey) };
}

/**
 * Readable text of an agent answer. Plaintext answers are decoded; encrypted ones are decrypted with
 * the requester key for their answer slot when it is unlocked, otherwise a short explanation is
 * returned in their place.
 */
export function readAnswer(
  responseData: Hex,
  encrypted: boolean,
  keyPair: EncryptionKeyPair | null,
  context: ResponseContext,
): string {
  if (!encrypted) return decodeText(responseData);
  if (!keyPair) return 'Unlock your encryption key to read this answer.';
  try {
    return decryptResponse(responseData, keyPair.secretKey, context);
  } catch (error) {
    if (error instanceof ResponseContextMismatchError) return 'This answer was encrypted for a different query or agent, so it was rejected.';
    if (error instanceof UnsupportedResponseFormatError) return 'This answer is not bound to this query, so it cannot be verified or shown.';
    return 'This answer is not encrypted for the connected wallet.';
  }
}
