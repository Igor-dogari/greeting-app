import { test, expect } from '@playwright/test';

test('chatbox exchanges messages with the mocked users', async ({ page }) => {
  await page.goto('/');

  // open the chat panel
  await page.getByRole('button', { name: 'Open chat' }).click();
  await expect(page.locator('.chat-panel')).toBeVisible();

  // every user is shown in the header: four mocked participants plus you
  await expect(page.locator('.chat-user')).toHaveCount(5);

  // helper: is the message list scrolled to the bottom?
  const isScrolledToBottom = () =>
    page
      .locator('.chat-list')
      .evaluate((el: HTMLElement) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2);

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

  // overflow the list with more messages, then check the view pins to the newest one
  for (let i = 0; i < 5; i++) {
    await input.fill(`spam ${i}`);
    await input.press('Enter');
  }
  await expect
    .poll(async () => page.locator('.msg').count(), { timeout: 15000 })
    .toBeGreaterThan(baseline + 5);
  await expect.poll(isScrolledToBottom, { timeout: 10000 }).toBe(true);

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
  // the unique message survived in the persisted history (it is no longer the
  // last one — the spam messages came after it — so filter instead of last())
  await expect(page.locator('.msg.you').filter({ hasText: unique })).toHaveCount(1);
  // opening the panel pins the view to the newest message
  await expect.poll(isScrolledToBottom, { timeout: 5000 }).toBe(true);

  // the test intentionally ends with the chat box open
  await expect(page.locator('.chat-fab')).toHaveAttribute('aria-label', 'Close chat');
});
