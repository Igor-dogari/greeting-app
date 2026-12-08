import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  // The app has ONE shared group chat (single visitor identity, global
  // Socket.IO broadcast): specs that write chat messages must not run
  // concurrently, or they race over the same persisted state.
  workers: 1,
  use: {
    baseURL: 'http://localhost:4200',
    headless: true,
  },
  projects: [
    {
      name: 'chrome',
      use: { channel: 'chrome' }, // uses the system-installed Google Chrome
    },
  ],
});
