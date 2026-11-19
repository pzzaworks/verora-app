import { test, expect } from '@playwright/test';
import nacl from 'tweetnacl';
import { concat, encodeAbiParameters, hexToBytes, sha256, stringToBytes, toHex, type Hex } from 'viem';
import {
  DecryptionError,
  decryptResponse,
  readAnswer,
  ResponseContextMismatchError,
  UnsupportedResponseFormatError,
  type EncryptionKeyPair,
  type ResponseContext,
} from '../src/lib/encryption';

/**
 * Answer decryption in `src/lib/encryption.ts`, checked without a browser. The vector below was produced by
 * verora-sdk's `encryptResponse` (its encryption tests pin the same bytes), so this also proves that the app
 * reads exactly what SDK agents write.
 */
const context: ResponseContext = {
  chainId: 11155111,
  queryConsumer: '0x5FC8d32690cc91D4c39d9d3abcBD16989F875707',
  queryId: `0x${'aa'.repeat(32)}`,
  agentId: `0x${'bb'.repeat(32)}`,
};
const requesterKeys = nacl.box.keyPair.fromSecretKey(new Uint8Array(32).fill(7));
const keyPair: EncryptionKeyPair = { publicKey: '', secretKey: requesterKeys.secretKey };
const VECTOR_PLAINTEXT = '{"answer":"bound to its slot"}';
const VECTOR_RESPONSE: Hex =
  '0x7b2276657273696f6e223a322c22636f6e74657874223a226e636f747050324a465254316d4e327430472b5879454a79646f31466f57736632322f63684c4b51714f513d222c2263697068657274657874223a2255364453534e316b336435654a5930435536426c6d74463273517871766f4f76567a345666396278485762316c616a565064724c7048787943584c6230673d3d222c226e6f6e6365223a22414d716d357439515443334b4976724574435a6a6d474b79767138586a447849222c22657068656d6572616c5075626c69634b6579223a224a532f52745679775446577458433638447437685831794d396d6c30734c762f6176466f34504d634977513d227d';

function base64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

test.describe('Encrypted answer decryption', () => {
  test('reads an SDK-encrypted answer for its own query and agent', () => {
    expect(decryptResponse(VECTOR_RESPONSE, requesterKeys.secretKey, context)).toBe(VECTOR_PLAINTEXT);
    // Address and hex casing are not part of the binding
    expect(decryptResponse(VECTOR_RESPONSE, requesterKeys.secretKey, { ...context, queryConsumer: '0x5fc8d32690cc91d4c39d9d3abcbd16989f875707' })).toBe(
      VECTOR_PLAINTEXT,
    );
    expect(readAnswer(VECTOR_RESPONSE, true, keyPair, context)).toBe(VECTOR_PLAINTEXT);
  });

  test('rejects the same ciphertext in any other answer slot', () => {
    const elsewhere: ResponseContext[] = [
      { ...context, queryId: `0x${'cc'.repeat(32)}` },
      { ...context, agentId: `0x${'dd'.repeat(32)}` },
      { ...context, chainId: 31337 },
      { ...context, queryConsumer: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512' },
    ];
    for (const other of elsewhere) {
      expect(() => decryptResponse(VECTOR_RESPONSE, requesterKeys.secretKey, other)).toThrow(ResponseContextMismatchError);
      expect(readAnswer(VECTOR_RESPONSE, true, keyPair, other)).toBe('This answer was encrypted for a different query or agent, so it was rejected.');
    }
  });

  test('rejects a copy whose clear-text context was relabelled', () => {
    const sealed = JSON.parse(Buffer.from(VECTOR_RESPONSE.slice(2), 'hex').toString('utf8')) as Record<string, unknown>;
    // The documented digest: sha256("Verora encrypted response v2" || abi.encode(chainId, queryConsumer, queryId, agentId))
    const digest = ({ chainId, queryConsumer, queryId, agentId }: ResponseContext) =>
      base64(
        sha256(
          concat([
            stringToBytes('Verora encrypted response v2'),
            hexToBytes(
              encodeAbiParameters(
                [{ type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }],
                [BigInt(chainId), queryConsumer, queryId, agentId],
              ),
            ),
          ]),
          'bytes',
        ),
      );
    expect(sealed.context).toBe(digest(context));

    // A copy relabelled with the target slot's (public) digest passes the label check but never authenticates,
    // because the key is derived from the slot being read
    const otherSlot = { ...context, queryId: `0x${'cc'.repeat(32)}` as Hex };
    const forged = toHex(JSON.stringify({ ...sealed, context: digest(otherSlot) }));
    let caught: unknown;
    try {
      decryptResponse(forged, requesterKeys.secretKey, otherSlot);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DecryptionError);
    expect(caught).not.toBeInstanceOf(ResponseContextMismatchError);
    expect(readAnswer(forged, true, keyPair, otherSlot)).not.toContain('bound to its slot');
  });

  test('refuses unbound answers in the old format', () => {
    const ephemeral = nacl.box.keyPair();
    const nonce = nacl.randomBytes(nacl.box.nonceLength);
    const legacy = toHex(
      JSON.stringify({
        ciphertext: base64(nacl.box(new TextEncoder().encode('old answer'), nonce, requesterKeys.publicKey, ephemeral.secretKey)),
        nonce: base64(nonce),
        ephemeralPublicKey: base64(ephemeral.publicKey),
      }),
    );
    expect(() => decryptResponse(legacy, requesterKeys.secretKey, context)).toThrow(UnsupportedResponseFormatError);
    expect(readAnswer(legacy, true, keyPair, context)).toBe('This answer is not bound to this query, so it cannot be verified or shown.');
  });

  test('reports an answer for another wallet as such', () => {
    const otherWallet = nacl.box.keyPair();
    let caught: unknown;
    try {
      decryptResponse(VECTOR_RESPONSE, otherWallet.secretKey, context);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DecryptionError);
    expect(caught).not.toBeInstanceOf(ResponseContextMismatchError);
    expect(readAnswer(VECTOR_RESPONSE, true, { publicKey: '', secretKey: otherWallet.secretKey }, context)).toBe(
      'This answer is not encrypted for the connected wallet.',
    );
    expect(readAnswer(VECTOR_RESPONSE, true, null, context)).toBe('Unlock your encryption key to read this answer.');
  });
});
