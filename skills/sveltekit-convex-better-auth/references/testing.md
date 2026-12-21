# Testing Reference: Vitest & Playwright in SvelteKit

Official Resources:
- Vitest Documentation: https://vitest.dev/
- Playwright Documentation: https://playwright.dev/
- Svelte Testing Guide: https://svelte.dev/docs/kit/testing

## 1. Scaffolding with `sv add`

In modern SvelteKit, Vitest and Playwright are installed via the official `sv add` utility:
```bash
pnpm dlx sv add vitest="usages:unit,component" playwright --install pnpm
pnpm exec playwright install --with-deps chromium
```

## 2. Test Scripts & Baseline Setup

Standardized scripts configured in `package.json`:
- `pnpm run test:unit`: Executes Vitest tests once (`vitest run`).
- `pnpm run test:e2e`: Runs Playwright headless browser tests (`playwright test`).
- `pnpm run test`: Executes both unit and E2E suites sequentially (`pnpm run test:unit && pnpm run test:e2e`).

### Baseline Sanity Tests

Ensure baseline test files exist so test suites pass immediately upon project creation:

- **Unit Test**: `src/demo.test.ts`
  ```ts
  import { describe, expect, it } from 'vitest';

  describe('sanity test', () => {
    it('verifies vitest test runner', () => {
      expect(1 + 1).toBe(2);
    });
  });
  ```

- **E2E Test**: `e2e/demo.test.ts`
  ```ts
  import { expect, test } from '@playwright/test';

  test('homepage renders navigation and auth controls', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByRole('button', { name: /^sign in$/i })).toBeVisible();
  });
  ```

---

## 3. Biome Linter & Formatter Alignment

Biome formats and checks test files without requiring third-party ESLint plugins. Test output directories are ignored in `biome.json`:
```json
"ignore": [
  "playwright-report/**",
  "test-results/**"
]
```

---

## 4. Dev Server Lifecycle & Collision Prevention

Default starter templates configure Playwright with:
```typescript
webServer: {
  command: 'pnpm run build && pnpm run preview',
  port: 4173
}
```

### The Collision Problem (`500 ENOENT: stat $types.d.ts` and `.vite-temp`)
When an AI agent or developer runs `pnpm run test:e2e` while `vite dev` is running concurrently in the background, `vite build` wipes `.svelte-kit/output` and unlinks `.svelte-kit/types/` and `.svelte-kit/generated/` (and `.vite-temp/`).
The active dev server's file watcher catches the deletion and tries to stat `.svelte-kit/types/src/routes/$types.d.ts` or temporary Vite files at the exact microsecond `vite build` unlinked them, crashing the dev server with `500 ENOENT: stat $types.d.ts`.

### The Process Tree Hang Problem (`pnpm -> portless -> vite`)
When Playwright's `webServer` executes `pnpm run dev`, the process hierarchy is:
`Playwright` $\to$ `pnpm` $\to$ `portless` $\to$ `vite dev`.
Playwright sends `SIGTERM` to `pnpm` when tests complete. However, `pnpm` does **not** reliably forward termination signals down to grandchild processes (`portless` and `vite`).
The dev server survives holding the ephemeral port, causing Playwright to hang indefinitely waiting for the `webServer` process tree to exit.

### The Mandatory Solution: Reusing Active Dev Server with Portless
1. Always run the dev server as a persistent background daemon (`IsDaemon: true`).
2. Configure `playwright.config.ts` with `reuseExistingServer: true`, bound to `baseURL` (Portless `https://<project-name>.localhost` or `process.env.PORTLESS_URL`):

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import pkg from './package.json';

const projectName = pkg.name || process.env.npm_package_name || 'app';
const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL ||
  process.env.PORTLESS_URL ||
  (process.env.LOCAL_DOMAIN ? `https://${process.env.LOCAL_DOMAIN}` : `https://${projectName}.localhost`);

export default defineConfig({
  testDir: './e2e',
  webServer: {
    command: 'pnpm run dev',
    url: baseURL,
    reuseExistingServer: true, // Always reuse persistent Portless daemon; prevents Playwright from spawning/leaking child processes
    timeout: 60 * 1000,
  },
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

And in `vite.config.ts`, ensure `strictPort: true` and `allowedHosts: true` so the Portless proxy on `*.localhost` can communicate with Vite:
```typescript
// vite.config.ts
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  server: {
    // Portless automatically assigns an ephemeral port and injects --port / PORT
    strictPort: true,
    allowedHosts: true, // Allow Portless proxy on *.localhost (e.g. <project-name>.localhost)
  },
  preview: {
    strictPort: true,
    allowedHosts: true,
  },
});
```

### Dev Server Lifecycle Hygiene (`portless prune`)
If an interrupted test run, crashed session, or terminated subagent leaves dangling dev servers behind:
```bash
portless prune
# or force termination:
portless prune --force
```
This scans `~/.portless/routes.json`, reaps dead CLI routes, and sends `SIGTERM`/`SIGKILL` to any surviving orphaned child dev servers (`vite dev`) holding previous ephemeral ports.

---

## 5. Interactive Testing & Verification with Playwright CLI

Agents should verify live application behavior and capture visual evidence without writing throwaway browser scripts, using the bundled **Playwright CLI script** (`skills/playwright/scripts/playwright-cli.ts`):

### A. Health & Console Probe
Verify zero unhandled runtime exceptions, reactivity warnings, or failed network requests occurred:
```bash
node skills/playwright/scripts/playwright-cli.ts probe https://<project-name>.localhost
```

### B. Authenticated Session Setup
Signs in (or registers) a test user against the app's Better Auth endpoints and saves `storageState` to `playwright/.auth/user.json`:
```bash
node skills/playwright/scripts/playwright-cli.ts auth-setup --save-session
```
*No external secret keys are required.* It uses Playwright's `browser.newContext({ ignoreHTTPSErrors: true })` so Portless local HTTPS certificates work cleanly.

### C. Capture High-Definition Visual Proof
Capture screenshots of protected routes for walkthrough artifacts:
```bash
node skills/playwright/scripts/playwright-cli.ts screenshot https://<project-name>.localhost \
  --auth playwright/.auth/user.json \
  -o /home/bryant/.gemini/antigravity/brain/<conversation-id>/dashboard-preview.png
```

---

## 6. Headless Test User Provisioning (`create-test-user.ts`)

For fully automated, headless testing with zero external API keys, the project provides `templates/create-test-user.ts` (installed into `scripts/create-test-user.ts`).

### How It Works:
1. **Launches Playwright Request Context**: Uses `chromium.launch({ headless: true })` + `browser.newContext({ ignoreHTTPSErrors: true })` so Portless's local CA cert never fails with Node TLS errors.
2. **Signs In or Registers**: Sends `POST /api/auth/sign-in/email` (with `origin: baseUrl`). If sign-in fails because the user doesn't exist yet, falls back to `POST /api/auth/sign-up/email`.
3. **Hydrates Convex JWT Cookie**: Sends `GET /api/auth/get-session` so Better Auth's Convex plugin sets the `convex_jwt` cookie in the browser cookie jar alongside the session cookie.
4. **Captures `storageState` (`--save-session`)**: Saves cookies to `playwright/.auth/user.json`.

*(If you enable `REQUIRE_EMAIL_VERIFICATION=true` in dev, temporarily omit it for automated test runs or read the verification link printed in the Convex console logs.)*

### Execution:
```bash
# Provision test user and save session cookies for Playwright
node scripts/create-test-user.ts --save-session
```

### Using in Automated Playwright Tests:
In `playwright.config.ts` or individual test files:
```typescript
import { expect, test } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test('authenticated user can view and create tasks', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /account menu/i })).toBeVisible();
});
```
