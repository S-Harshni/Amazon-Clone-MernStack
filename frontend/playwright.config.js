import { defineConfig, devices } from '@playwright/test';

// Default: the GitHub Pages demo build (in-browser API) served by `vite preview`.
// E2E_FULLSTACK=1: the real Express API (in-memory MongoDB) + Vite dev server.
const fullstack = !!process.env.E2E_FULLSTACK;
const base = fullstack ? 'http://localhost:5102/' : 'http://localhost:5102/Amazon-Clone-MernStack/';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: base, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: fullstack
    ? [
        {
          command: 'npm --prefix ../backend start',
          url: 'http://localhost:8102/api/health',
          timeout: 180_000,
          reuseExistingServer: false,
          env: { NODE_ENV: 'development', PORT: '8102', RATE_LIMIT_AUTH: '200' },
        },
        { command: 'npx vite --port 5102', url: base, reuseExistingServer: false },
      ]
    : {
        command: 'npm run build:demo && npx vite preview --base /Amazon-Clone-MernStack/ --port 5102',
        url: base,
        timeout: 120_000,
        reuseExistingServer: false,
      },
});
