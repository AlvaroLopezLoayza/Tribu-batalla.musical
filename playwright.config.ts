import { defineConfig } from '@playwright/test';
const port = Number(process.env.TRIBU_TEST_PORT || 4178);
const baseURL = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './tests', workers: 1, timeout: 60000,
  use: { baseURL, channel: process.env.TRIBU_BROWSER || undefined },
  webServer: { command: 'npm run preview -- --port ' + port + ' --strictPort', url: baseURL, reuseExistingServer: false, timeout: 120000 },
});
