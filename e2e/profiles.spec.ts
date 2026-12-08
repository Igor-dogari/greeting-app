import { test, expect } from '@playwright/test';

test('every user has a profile window with their own data', async ({ page }) => {
  await page.goto('/');

  // open the chat panel
  await page.getByRole('button', { name: 'Open chat' }).click();
  await expect(page.locator('.chat-panel')).toBeVisible();

  // the header lists every user: four mocked participants plus you
  await expect(page.locator('.chat-user')).toHaveCount(5);

  // send a unique message as the visitor so "your" profile has fresh data
  const unique = `profile-probe ${Date.now()}`;
  const input = page.locator('.chat-input');
  await input.fill(unique);
  await input.press('Enter');
  await expect(page.locator('.msg.you').last()).toContainText(unique);

  // open your own profile window: identity + your message data
  await page.locator('.chat-user[title="You"]').click();
  await expect(page.locator('.profile-window')).toBeVisible();
  await expect(page.locator('.profile-name')).toHaveText('You');
  await expect(page.locator('.profile-badge')).toContainText("that's you");
  await expect(page.locator('.profile-count')).toHaveText(/^\d+$/);
  // your recent messages are oldest-first, so the probe is the newest one
  await expect(page.locator('.profile-recent li').last()).toContainText(unique);

  // Escape closes the window (in-memory signal state, like the chat panel)
  await page.keyboard.press('Escape');
  await expect(page.locator('.profile-window')).toHaveCount(0);

  // a mocked user's window shows their own identity and reply style
  await page.locator('.chat-user[title="Aria"]').click();
  await expect(page.locator('.profile-name')).toHaveText('Aria');
  await expect(page.locator('.profile-badge')).toContainText('hype');

  // clicking a message author opens that author's profile too
  await page.locator('.profile-close').click();
  await expect(page.locator('.profile-window')).toHaveCount(0);
  await page.locator('.msg.you .msg-name').first().click();
  await expect(page.locator('.profile-name')).toHaveText('You');
});
