import { test, expect, type Page } from '@playwright/test';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4100';

test.describe('Agents Registry', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/agents');
    await page.waitForLoadState('networkidle');
  });

  test('should display page header', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /agent.*registry/i }).first()).toBeVisible();
  });

  test('should have search input', async ({ page }) => {
    await expect(page.getByPlaceholder(/search agents/i)).toBeVisible();
  });

  test('should always offer agent registration in the header', async ({ page }) => {
    // Shown next to the search whether or not the registry has agents (the empty state adds its own button)
    const register = page.getByRole('link', { name: 'Register agent' });
    await expect(register).toBeVisible();
    await expect(register).toHaveAttribute('href', '/agents/register');
  });

  test('should display agent count in stats line', async ({ page }) => {
    // Exact: the list footer also says "Showing N of N agents".
    await expect(page.getByText(/^\d+ agents$/)).toBeVisible();
  });

  // The registry is an accessible table: one link row per agent under the column headers.
  const agentRows = (page: Page) => page.getByRole('table', { name: 'Agents' }).locator('a[role="row"]');

  test('should display agent rows from on-chain data', async ({ page }) => {
    await expect(agentRows(page).first()).toBeVisible();
    expect(await agentRows(page).count()).toBeGreaterThan(0);
  });

  test('should show agent names in rows', async ({ page }) => {
    const name = agentRows(page).first().getByRole('cell').first();
    await expect(name).toBeVisible();
    expect((await name.textContent())?.trim().length).toBeGreaterThan(0);
  });

  test('should show answered queries and stake columns', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: /answered/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /staked/i })).toBeVisible();
  });

  test('should show the success rate column', async ({ page }) => {
    await expect(page.getByRole('columnheader', { name: /success/i })).toBeVisible();
  });

  test('should filter agents on search', async ({ page }) => {
    // Get an agent name from the API to search for
    const res = await fetch(`${API_URL}/agents?limit=1`);
    const data = await res.json();
    const agentName = data.data[0]?.metadata?.name;

    if (!agentName) {
      test.skip(true, 'No agents available');
      return;
    }

    const searchInput = page.getByPlaceholder(/search agents/i);
    await searchInput.fill(agentName.slice(0, 5));
    await page.waitForTimeout(300);

    // Should show the matching agent
    await expect(page.getByText(agentName, { exact: true })).toBeVisible();
    // Should show search result count
    await expect(page.getByText(/\d+ results? found/)).toBeVisible();
  });

  test('should show no results state on bad search', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/search agents/i);
    await searchInput.fill('xyznonexistent123456');
    await page.waitForTimeout(300);

    await expect(page.getByText(/no agents match/i)).toBeVisible();
  });

  test('should clear search and restore agent list', async ({ page }) => {
    const searchInput = page.getByPlaceholder(/search agents/i);
    await searchInput.fill('test');
    await page.waitForTimeout(300);

    await searchInput.fill('');
    await page.waitForTimeout(300);

    // Should be back to showing agent count
    await expect(page.getByText(/^\d+ agents$/)).toBeVisible();
  });

  test('should navigate to agent detail on row click', async ({ page }) => {
    await agentRows(page).first().click();
    // Agent detail URL uses on-chain bytes32 IDs (0x...)
    await expect(page).toHaveURL(/\/agents\/0x[a-fA-F0-9]+/);
  });
});
