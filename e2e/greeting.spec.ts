import { test, expect } from '@playwright/test';

test('greets the visitor and reacts to name input and language switch', async ({ page }) => {
  await page.goto('/');

  const heading = page.locator('h1');

  // Default state: greets "friend" with a time-of-day greeting
  await expect(heading).toContainText('friend');
  await expect(heading).toContainText(/Good (morning|afternoon|evening)|Bună/);

  // Typing a name updates the greeting live
  await page.locator('input[type="text"]').fill('Igor');
  await expect(heading).toContainText('Igor');
  await expect(heading).not.toContainText('friend');

  // Switching language changes the greeting
  await page.getByRole('button', { name: /Română/ }).click();
  await expect(heading).toContainText('Bună');
});