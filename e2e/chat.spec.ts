import { test, expect } from '@playwright/test';

test('chatbox exchanges messages with the mocked users', async ({ page }) => {
  await page.goto('/');

  // open the chat panel
  await page.getByRole('button', { name: 'Open chat' }).click();
  await expect(page.locator('.chat-panel')).toBeVisible();

  // the mocked users are shown in the header
  await expect(page.locator('.chat-user')).toHaveCount(4);

  // send a unique message
  const baseline = await page.locator('.msg').count();
  const unique = `hello ${Date.now()}`;
  const input = page.locator('.chat-input');
  await input.fill(unique);
  await input.press('Enter');

  // our message appears immediately, right-aligned
  await expect(page.locator('.msg.you').last()).toContainText(unique);

  // mocked users reply: the message count must grow beyond the baseline
  // (random delays up to ~3.4s; content checks are unreliable because history persists across runs)
  await expect
    .poll(async () => page.locator('.msg').count(), { timeout: 15000 })
    .toBeGreaterThan(baseline);

  // closing the panel leaves a "last message" preview on the dock
  await page.locator('.chat-fab').click();
  await expect(page.locator('.chat-panel')).toHaveCount(0);
  await expect(page.locator('.fab-preview')).toContainText(/Aria|Bruno|Chichi|Dmitri|You/);

  // persistence: the conversation lives in SQLite, so a reload keeps the messages;
  // the open/closed state is an in-memory signal, so the panel starts closed after reload
  await page.reload();
  await expect(page.locator('.chat-panel')).toHaveCount(0);
  // the restored history brings the last-message preview back too
  await expect(page.locator('.fab-preview')).toContainText(/Aria|Bruno|Chichi|Dmitri|You/);
  await page.getByRole('button', { name: 'Open chat' }).click();
  await expect(page.locator('.chat-panel')).toBeVisible();
  await expect(page.locator('.msg.you').last()).toContainText(unique);

  // the test intentionally ends with the chat box open
  await expect(page.locator('.chat-fab')).toHaveAttribute('aria-label', 'Close chat');
});
