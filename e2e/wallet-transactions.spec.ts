import { test, expect, type Page } from '@playwright/test';
import { API_URL, TEST_ACCOUNTS, connectWallet, increaseTime, installTestWallet } from './support/test-wallet';

/**
 * Wallet-connected flows against the local stack from the Local Development guide: real transactions and
 * signatures on Anvil, answers delivered by the oracle and the local agent. Tests share chain state, so they
 * run in order.
 */
test.describe.configure({ mode: 'serial' });

let agentId: string;

test.beforeAll(async () => {
  const res = await fetch(`${API_URL}/agents?limit=100`);
  const body = (await res.json()) as { data: Array<{ id: string; owner: string; status: string }> };
  const agent = body.data.find(
    (a) => a.owner.toLowerCase() === TEST_ACCOUNTS.agentOwner.toLowerCase() && a.status === 'active',
  );
  if (!agent) {
    throw new Error(
      'No active agent owned by Anvil account 1; run `pnpm example:full-flow` in verora-sdk first',
    );
  }
  agentId = agent.id;
});

async function openAgentTab(page: Page, tab: 'Send query' | 'Stake') {
  await page.goto(`/agents/${agentId}`);
  await page.getByRole('tab', { name: tab, exact: true }).click();
  await connectWallet(page);
}

async function expectToast(page: Page, text: string) {
  await expect(page.getByText(text).first()).toBeVisible({ timeout: 30000 });
}

test.describe('Wallet - user', () => {
  test.beforeEach(async ({ page }) => {
    await installTestWallet(page, TEST_ACCOUNTS.user);
  });

  test('registers an agent with hosted metadata', async ({ page }) => {
    await page.goto('/agents/register');
    await connectWallet(page);
    await page.locator('#name').fill(`E2E Agent ${Date.now()}`);
    await page.locator('#description').fill('Registered by the wallet e2e suite.');
    await page.locator('#endpoint').fill('http://localhost:4102/query');
    await page.locator('#capabilities').fill('e2e, testing');
    await page.getByRole('button', { name: 'Register Agent Onchain' }).click();

    await expect(page.getByRole('heading', { name: 'Agent Registered Onchain!' })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Save Your Encryption Secret Key')).toBeVisible();
  });

  test('stakes on an agent', async ({ page }) => {
    await openAgentTab(page, 'Stake');
    await page.getByPlaceholder('0.00').fill('1');
    await page.getByRole('button', { name: 'Stake ETH' }).click();
    await expectToast(page, 'Staked successfully');
    const position = page.getByRole('region', { name: 'Your position' });
    await expect(position.getByText('Staked', { exact: true }).locator('..')).toContainText(/[1-9]/);
  });

  test('sends a plaintext query and shows the answer', async ({ page }) => {
    test.setTimeout(120000);
    await openAgentTab(page, 'Send query');
    // Queries are sealed by default whenever the agent publishes a key.
    await page.getByLabel("Seal the prompt to this agent's key").uncheck();
    await page.getByPlaceholder('ETH price and 24h change').fill('What is the ETH price?');
    // The form's submit, not the "Send query" shortcut button above the tabs.
    await page.getByRole('button', { name: 'Send query' }).and(page.locator('[type="submit"]')).click();
    await expectToast(page, 'Query submitted');

    // The answer field of the submitted query, filled once the query settles.
    const answer = page.getByRole('region', { name: 'Your query' }).locator('[aria-live="polite"] p').first();
    await expect(answer).toBeVisible({ timeout: 90000 });
    await expect(answer).not.toBeEmpty();

    // The submitted query links to its page by id.
    await page.getByRole('region', { name: 'Your query' }).getByRole('link').first().click();
    await expect(page).toHaveURL(/\/queries\/0x[0-9a-f]{64}$/);
    await expect(page.getByRole('heading', { level: 1, name: /^Query/ })).toBeVisible();
    await expect(page.getByText('What is the ETH price?')).toBeVisible();
  });

  test('sends an encrypted query and decrypts the answer', async ({ page }) => {
    test.setTimeout(120000);
    await openAgentTab(page, 'Send query');
    const encrypt = page.getByLabel("Seal the prompt to this agent's key");
    await expect(encrypt).toBeEnabled();
    await encrypt.check();
    await page.getByPlaceholder('ETH price and 24h change').fill('Encrypted: what is the ETH price?');
    // The form's submit, not the "Send query" shortcut button above the tabs.
    await page.getByRole('button', { name: 'Send query' }).and(page.locator('[type="submit"]')).click();
    await expectToast(page, 'Query submitted');

    // The answer field of the submitted query, filled once the query settles.
    const answer = page.getByRole('region', { name: 'Your query' }).locator('[aria-live="polite"] p').first();
    await expect(answer).toBeVisible({ timeout: 90000 });
    const unlock = page.getByRole('button', { name: 'Unlock to decrypt' });
    if (await unlock.isVisible()) await unlock.click();
    await expect(answer).not.toContainText('Unlock your encryption key');
    await expect(answer).not.toContainText('not encrypted for the connected wallet');
    await expect(answer).not.toBeEmpty();
  });

  test('claims staking rewards earned from queries', async ({ page }) => {
    await openAgentTab(page, 'Stake');
    const claim = page.getByRole('button', { name: 'Claim', exact: true });
    await expect(claim).toBeEnabled({ timeout: 15000 });
    await claim.click();
    await expectToast(page, 'Rewards claimed');
  });

  test('unbonds and withdraws after the unstaking period', async ({ page }) => {
    await openAgentTab(page, 'Stake');
    await page.getByRole('button', { name: 'Unstake', exact: true }).click();
    await page.getByPlaceholder('0.00').fill('1');
    await page.getByRole('button', { name: 'Start unbonding' }).click();
    await expectToast(page, 'Unbonding started');

    // Unstaking period on the local deployment is well under 30 days
    await increaseTime(30 * 24 * 60 * 60 + 1);
    await page.reload();
    await page.getByRole('tab', { name: 'Stake', exact: true }).click();
    const withdraw = page
      .getByRole('region', { name: 'Your position' })
      .getByRole('button', { name: 'Withdraw', exact: true });
    await expect(withdraw).toBeEnabled({ timeout: 15000 });
    await withdraw.click();
    await expectToast(page, 'Stake withdrawn');
  });
});

test.describe('Wallet - agent owner', () => {
  test.beforeEach(async ({ page }) => {
    await installTestWallet(page, TEST_ACCOUNTS.agentOwner);
  });

  test('withdraws agent fees from the dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await connectWallet(page);
    const withdraw = page.getByRole('button', { name: 'Withdraw', exact: true });
    await expect(withdraw).toBeEnabled({ timeout: 15000 });
    await withdraw.click();
    await expectToast(page, 'Fees withdrawn');
  });
});
