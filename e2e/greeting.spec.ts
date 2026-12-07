import { test, expect } from '@playwright/test';

test('greets the visitor and reacts to name input and language switch', async ({ page }) => {
  // The NestJS backend must be up: http://localhost:3000
  const health = await page.request.get('http://localhost:3000/health');
  expect(health.ok()).toBeTruthy();
  expect((await health.json()).status).toBe('ok');

  await page.goto('/');

  const heading = page.locator('h1');

  // Default state: greets "friend" with a time-of-day greeting
  await expect(heading).toContainText('friend');
  await expect(heading).toContainText(/Good (morning|afternoon|evening)|Bună/);

  // Typing a name updates the greeting live
  await page.locator('input[type="text"]').fill('Igor');
  await expect(heading).toContainText('Igor');
  await expect(heading).not.toContainText('friend');

  // Switching language changes the greeting (served by the NestJS API)
  await page.getByRole('button', { name: /Română/ }).click();
  await expect(heading).toContainText('Bună');

  // The API counted our greeting request
  const stats = await page.request.get('http://localhost:3000/greetings/stats');
  expect((await stats.json()).total).toBeGreaterThanOrEqual(1);

  // The live Socket.IO ticker shows the persisted SQLite total
  await expect(page.locator('.live-stats')).toContainText(/📡 [1-9]\d*/);
});
