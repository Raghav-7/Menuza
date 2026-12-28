import { defineConfig } from '@playwright/test';
import { TEST_ANON_KEY } from './tests/support/anonKey';

const DATABASE = 54390;
const LIVE = 4390;
const DEMO = 4391;
const UNSET = 4392;

/** Each project tests a production build, made with exactly the settings a host would use. */
const site = (name: string, port: number, env: Record<string, string>) => ({
  command: `npx vite build --outDir node_modules/.e2e/${name} --emptyOutDir && npx vite preview --outDir node_modules/.e2e/${name} --host 127.0.0.1 --port ${port} --strictPort`,
  port,
  // Empty values win over a developer's own .env.local.
  env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_DEMO_MODE: '', VITE_PUBLIC_APP_URL: '', ...env },
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [['list']],
  use: { channel: 'chrome', actionTimeout: 10_000, trace: 'retain-on-failure', locale: 'en-IN' },
  projects: [
    {
      name: 'live',
      testMatch: 'live.spec.ts',
      use: {
        baseURL: `http://127.0.0.1:${LIVE}`,
        // The page and the test database share this computer, which Chrome otherwise asks about.
        launchOptions: { args: ['--disable-features=LocalNetworkAccessChecks'] },
      },
    },
    { name: 'demo', testMatch: 'demo.spec.ts', use: { baseURL: `http://127.0.0.1:${DEMO}` } },
    { name: 'unset', testMatch: 'unset.spec.ts', use: { baseURL: `http://127.0.0.1:${UNSET}` } },
  ],
  webServer: [
    { command: `node tests/support/runEmulator.ts ${DATABASE}`, port: DATABASE, reuseExistingServer: false },
    site('live', LIVE, { VITE_SUPABASE_URL: `http://127.0.0.1:${DATABASE}`, VITE_SUPABASE_ANON_KEY: TEST_ANON_KEY }),
    site('demo', DEMO, { VITE_DEMO_MODE: 'true' }),
    site('unset', UNSET, {}),
  ],
});
