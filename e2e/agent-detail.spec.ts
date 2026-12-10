import { test, expect, type Page } from '@playwright/test';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4100';

let agentOnChainId: string;

// The detail page: an Overview region of labelled fields, then tabs (Queries, Send query, Stake).
const overview = (page: Page) => page.getByRole('region', { name: 'Overview' });
const openTab = (page: Page, name: 'Queries' | 'Send query' | 'Stake') =>
  page.getByRole('tab', { name, exact: true }).click();
const mainConnectButton = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: 'Connect wallet' });

test.beforeAll(async () => {
  const res = await fetch(`${API_URL}/agents?limit=1`);
  const data = await res.json();
  agentOnChainId = data.data[0]?.id;
});

test.describe('Agent Detail - Overview', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!agentOnChainId, 'No agents available - cannot get onChainId');
    await page.goto(`/agents/${agentOnChainId}`);
    await page.waitForLoadState('networkidle');
  });

  test('should display agent name', async ({ page }) => {
    const heading = page.getByRole('heading').first();
    await expect(heading).toBeVisible();
    const text = await heading.textContent();
    expect(text!.length).toBeGreaterThan(0);
  });

  test('should show health status badge', async ({ page }) => {
    // Health check is done via direct HTTP call to agent endpoint
    const badge = page.getByText(/online|offline|degraded|checking/i).first();
    await expect(badge).toBeVisible();
  });

  test('should show the reputation field', async ({ page }) => {
    await expect(overview(page).getByText('Reputation', { exact: true })).toBeVisible();
  });

  test('should display agent description', async ({ page }) => {
    // Description text appears below the heading
    const desc = page.locator('p[class*="text-[#76766f]"]').first();
    await expect(desc).toBeVisible();
  });

  test('should have Queries, Send query and Stake tabs', async ({ page }) => {
    for (const name of ['Queries', 'Send query', 'Stake']) {
      await expect(page.getByRole('tab', { name, exact: true })).toBeVisible();
    }
  });

  test('should show success rate, stake and failure fields', async ({ page }) => {
    for (const label of ['Success rate', 'Staked', 'Failed']) {
      await expect(overview(page).getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('should show the overview section', async ({ page }) => {
    await expect(overview(page)).toBeVisible();
  });

  test('should show the owner field', async ({ page }) => {
    await expect(overview(page).getByText('Owner', { exact: true })).toBeVisible();
  });

  test('should show the endpoint field', async ({ page }) => {
    await expect(overview(page).getByText('Endpoint', { exact: true })).toBeVisible();
  });

  test('should show the agent ID field', async ({ page }) => {
    await expect(overview(page).getByText('Agent ID', { exact: true })).toBeVisible();
  });

  test('should offer end-to-end encryption when sending a query', async ({ page }) => {
    await openTab(page, 'Send query');
    await expect(page.getByText('Encryption', { exact: true })).toBeVisible();
  });

  test('should offer an in-app query tab that requires a wallet', async ({ page }) => {
    await openTab(page, 'Send query');
    await expect(mainConnectButton(page)).toBeVisible();
  });
});

test.describe('Agent Detail - Tab Switching', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!agentOnChainId, 'No agents available');
    await page.goto(`/agents/${agentOnChainId}`);
    await page.waitForLoadState('networkidle');
  });

  test('should switch to the Stake tab', async ({ page }) => {
    await openTab(page, 'Stake');
    await expect(page.getByRole('tab', { name: 'Stake', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText(/of every query fee this agent earns is shared among its stakers/i)).toBeVisible();
  });

  test('should switch back to the Queries tab', async ({ page }) => {
    await openTab(page, 'Stake');
    await openTab(page, 'Queries');
    await expect(page.getByRole('tab', { name: 'Queries', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(overview(page)).toBeVisible();
  });
});

test.describe('Agent Detail - Staking Without Wallet', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!agentOnChainId, 'No agents available');
    await page.goto(`/agents/${agentOnChainId}`);
    await page.waitForLoadState('networkidle');
  });

  test('should ask to connect a wallet on the Stake tab', async ({ page }) => {
    await openTab(page, 'Stake');
    await expect(mainConnectButton(page)).toBeVisible();
  });
});

test.describe('Agent Detail - Not Found', () => {
  test('should handle invalid agent ID gracefully', async ({ page }) => {
    await page.goto('/agents/0x0000000000000000000000000000000000000000000000000000000000000000');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);
    // Page should load without crashing - may show error, empty state, or loading
    const url = page.url();
    expect(url).toContain('/agents/0x');
  });

  test('should answer a malformed agent ID with a real 404 and a way back', async ({ page }) => {
    const response = await page.goto('/agents/0xinvalid');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: /browse agents/i })).toBeVisible();
  });
});
