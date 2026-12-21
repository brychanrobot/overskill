---
name: playwright
description: Interactively beta-test web applications, click elements, fill forms, execute compound operations (create, form, assert, smoke), run arbitrary Playwright scripts, inspect live browser console logs and errors, capture high-definition screenshots, and verify Better Auth authentication flows using the bundled Playwright CLI script (skills/playwright/scripts/playwright-cli.ts). Use when testing local dev servers, validating UI workflows, capturing visual proof, or debugging client-side runtime errors.
---

# Ergonomic Browser Automation & Compound Testing (`playwright`)

This skill defines the standard procedure for agents and developers to perform **manual beta testing**, **browser automation**, **compound user flow testing**, **visual inspection**, **console debugging**, and **authenticated verification** using the bundled **Playwright CLI script** (`skills/playwright/scripts/playwright-cli.ts`).

Rather than relying on a persistent MCP daemon that can lock browser sessions or require environment restarts, `overskill` provides an ergonomic, standalone CLI utility designed with:
1. **Smart User-Centric Locators**: Auto-detects buttons, links, inputs, and labels by natural text (e.g. `"Add Item"` or `"Email"`), role, placeholder, or CSS.
2. **Helpful Failure Diagnostics**: If a selector fails, the CLI scans the live DOM and prints all visible interactive buttons, inputs, and links so the agent can self-correct immediately, while automatically saving a failure screenshot.
3. **Ergonomic Compound Workflows**: Single-line commands for frequent operations:
   - `create`: Fills input, submits, asserts real-time render, and captures screenshot.
   - `form`: Fills multiple fields and submits in one pass.
   - `assert`: Runs multi-condition page assertions (has-text, visible, count, missing).
   - `smoke`: Multi-route health probe and screenshot gallery.
   - `run`: Multi-step action chains (`--click`, `--fill`, `--press`, `--wait-for`, `--screenshot`).
4. **Full Script Flexibility (`exec`)**: Full access to `(page, context, browser)` for executing arbitrary Playwright code or external `.ts` test scripts.

---

## 1. Script Location & Execution

The CLI is located directly inside this skill:

```bash
# Executable via Node:
node skills/playwright/scripts/playwright-cli.ts <command> [options]

# Or executed directly:
./skills/playwright/scripts/playwright-cli.ts <command> [options]
```

---

## 2. Smart Locators Reference

You do not need to guess fragile CSS classes. The CLI automatically resolves:

| Target String | Resolution Strategy | Example |
| :--- | :--- | :--- |
| **Plain Text** | Matches button, link, label, or text with that name | `"Add Task"`, `"Sign In"` |
| `role=<role>[name='...']` | Accessible role locator | `"role=button[name='Submit']"` |
| `placeholder='...'` | Accessible input placeholder | `"placeholder='Add a new item...'"` |
| `label='...'` | Associated form `<label>` text | `"label='Email Address'"` |
| `testid='...'` | Playwright test ID attribute | `"testid='task-item'"` |
| `text='...'` | Substring text match | `"text='Congratulations'"` |
| **CSS Selector** | Standard DOM selector | `"button.primary"`, `"#submit"` |

> [!TIP]
> **Self-Healing Locator Diagnostics**:
> If a button or input cannot be found, the CLI will output:
> ```text
> ❌ Action Failed: Could not perform click element 'Add Task'
> 💡 Visible interactive elements on page right now:
>    • Button: "Add"
>    • Button: "Clear Completed"
>    • Input: placeholder="Add a new item..."
>    • Link: "Sign In"
> 📸 Saved failure screenshot: .playwright/failures/failure-1718000000.png
> ```
> This allows the agent to immediately spot the correct element name without guessing.

---

## 3. Ergonomic Compound Commands

### A. Compound `create` (Add Item + Verify Real-Time Sync)

Fills an input, submits, waits for the new item to appear (confirming Convex WebSocket reactivity), and saves visual proof in a single command:

```bash
node skills/playwright/scripts/playwright-cli.ts create https://my-app.localhost \
  --input "Add a new item..." \
  --value "Buy fresh sourdough" \
  --submit "Add" \
  --expect "Buy fresh sourdough" \
  -o /home/bryant/.gemini/antigravity/brain/<conversation-id>/task-created.png
```

---

### B. Compound `form` (Multi-Field Submission)

Fill multiple inputs and submit in one pass:

```bash
node skills/playwright/scripts/playwright-cli.ts form https://my-app.localhost/sign-in \
  --fields "email=test-agent@example.com, password=TestPassword123!" \
  --submit "Sign In" \
  --expect "Dashboard" \
  -o /home/bryant/.gemini/antigravity/brain/<conversation-id>/logged-in.png
```

---

### C. Compound `assert` (Multi-Condition Page Checks)

Assert that required elements and text are present, and errors are absent:

```bash
node skills/playwright/scripts/playwright-cli.ts assert https://my-app.localhost \
  --has-text "My Recipe Box" \
  --missing-text "500 Internal Error" \
  --visible "button:has-text('Add')" \
  --count "ul > li, 3"
```

Exits with code `0` if all assertions pass, or code `1` with a failure screenshot if any condition fails.

---

### D. Compound `smoke` (Multi-Route Health & Gallery)

Verify multiple routes across the application in one command:

```bash
node skills/playwright/scripts/playwright-cli.ts smoke https://my-app.localhost \
  --routes "/, /sign-in, /pricing" \
  --out-dir .playwright/smoke
```

---

### E. Chained Action Sequences (`run`)

Chain arbitrary steps in a single browser session:

```bash
node skills/playwright/scripts/playwright-cli.ts run \
  --goto https://my-app.localhost \
  --click "button:has-text('Add Item')" \
  --fill "input[placeholder='New item...'],Buy oat milk" \
  --press Enter \
  --assert-text "Buy oat milk" \
  --screenshot /home/bryant/.gemini/antigravity/brain/<conversation-id>/item-added.png
```

---

### F. Arbitrary Playwright Code Execution (`exec`)

Execute raw Playwright code when advanced logic (loops, canvas, custom evaluations) is required:

```bash
node skills/playwright/scripts/playwright-cli.ts exec "
  await page.goto('https://my-app.localhost');
  const items = page.locator('ul > li');
  console.log('Count:', await items.count());

  await page.getByRole('button', { name: 'Add' }).click();
  await page.getByPlaceholder('Add a new item...').fill('Learn Svelte 5');
  await page.keyboard.press('Enter');
  await page.waitForSelector('text=Learn Svelte 5');
  await page.screenshot({ path: 'preview.png', fullPage: true });
"
```

---

## 4. Authenticated Testing & Test User Accounts (Better Auth)

When beta-testing pages protected by authentication, sign in (or register) a test user against the app's Better Auth endpoints using `auth-setup`:

```bash
node skills/playwright/scripts/playwright-cli.ts auth-setup --save-session
```

*Under the hood, this command:*
1. Launches headless Chromium with `ignoreHTTPSErrors: true` (supporting Portless local HTTPS certificates).
2. Calls `POST /api/auth/sign-in/email` for `test-agent@example.com`, falling back to `POST /api/auth/sign-up/email` if the user does not exist yet.
3. Calls `GET /api/auth/get-session` so Better Auth's Convex plugin sets the `convex_jwt` cookie alongside the session cookie.
4. Saves the authenticated session to `playwright/.auth/user.json` (`storageState`).

No external secret keys are required. Now run any compound command pre-authenticated using `--auth`:
```bash
node skills/playwright/scripts/playwright-cli.ts create https://my-app.localhost/dashboard \
  --auth playwright/.auth/user.json \
  --input "Add a new item..." \
  --value "Protected Task" \
  --submit "Add" \
  -o /home/bryant/.gemini/antigravity/brain/<conversation-id>/protected-task.png
```

---

## 5. Summary of Commands

| Command | Best Used For |
| :--- | :--- |
| `create <url>` | Adding items, real-time sync checks, creating records |
| `form <url>` | Multi-input submissions, registration, profile forms |
| `assert <url>` | Multi-condition assertions, smoke gates |
| `smoke <url>` | Route crawling, screenshot gallery generation |
| `run [flags...]` | Custom multi-step interaction chains |
| `exec <code>` | Custom Playwright scripts and complex page interactions |
| `probe <url>` | Quick console health and runtime exception check |
| `screenshot <url>` | On-demand full-page visual proof |
| `snapshot <url>` | Text-based accessibility tree inspection |
| `auth-setup` | Better Auth test user sign-in/sign-up & `storageState` capture |

---

## 6. Dev Server Lifecycle, Portless & Clean Exit Management

When testing local web applications served under Portless (`*.localhost`), proper lifecycle management prevents test suite hangs and dangling processes.

### The `pnpm -> portless -> vite` Process Tree Hang

When Playwright's `playwright.config.ts` attempts to manage the dev server directly via `webServer: { command: 'pnpm run dev' }`, the resulting process hierarchy is:
`Playwright Runner` $\to$ `pnpm` $\to$ `portless` $\to$ `vite dev`.

- **The Failure Mode**: After tests pass or fail, Playwright sends a `SIGTERM` signal to the immediate child (`pnpm`). However, package managers like `pnpm` do not reliably propagate termination signals down to grandchild processes (`portless` and `vite`).
- **The Symptom**: The underlying `vite dev` process remains alive and listening on its ephemeral port, while Playwright hangs indefinitely waiting for the `webServer` process tree and socket to close cleanly.

### Mandatory Architecture: Persistent Daemon & `reuseExistingServer: true`

To guarantee clean, instant test execution and exit without process hangs:
1. **Decouple the Dev Server**: Run `pnpm dev` as a separate, persistent background daemon (e.g. `IsDaemon: true` in Antigravity task management or in a dedicated background shell) before launching Playwright tests.
2. **Configure `reuseExistingServer: true`**: In `playwright.config.ts`, always set `reuseExistingServer: true`:
   ```ts
   // playwright.config.ts
   import { defineConfig, devices } from '@playwright/test';
   import pkg from './package.json';

   const projectName = pkg.name || 'app';
   const baseURL = process.env.PLAYWRIGHT_TEST_BASE_URL ||
     process.env.PORTLESS_URL ||
     (process.env.LOCAL_DOMAIN ? `https://${process.env.LOCAL_DOMAIN}` : `https://${projectName}.localhost`);

   export default defineConfig({
     testDir: './e2e',
     webServer: {
       command: 'pnpm run dev',
       url: baseURL,
       reuseExistingServer: true, // Reuse persistent Portless server; prevents process tree hang on exit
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

### Cold-Start 502 Bad Gateway Race & `res?.ok()` Probes

Because Portless binds port 443 immediately while Vite takes 1–3 seconds to compile on cold start, direct test navigations (`page.goto(baseURL)`), `playwright-cli.ts` invocations, or tests started immediately after launching a background daemon can receive an HTTP `502 Bad Gateway` from the proxy. In Playwright, `page.goto()` resolves without throwing an exception on HTTP 502, rendering the Portless 502 error page and causing subsequent element locators to time out.

- **The Remedy**: Running the dev server as a persistent daemon avoids cold-start races entirely. When authoring test probes or pre-flight verification scripts, always verify `res?.ok()` with a retry loop rather than merely checking socket availability:
  ```ts
  // Resilient warm-up probe
  const maxRetries = 10;
  let isReady = false;
  for (let i = 0; i < maxRetries; i++) {
    const res = await page.request.get(baseURL).catch(() => null);
    if (res?.ok()) {
      isReady = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!isReady) {
    throw new Error(`Dev server at ${baseURL} failed to respond with 200 OK within timeout.`);
  }
  ```

### Reaping Orphaned Servers with `portless prune`

If a test run, background task, or subagent session crashes or is terminated before closing its server, orphaned `vite dev` processes may linger holding ephemeral ports and leave stale entries in `~/.portless/routes.json`.

Clean them up instantly with `portless prune`:
```bash
# Graceful cleanup: terminates orphaned child processes (SIGTERM) & removes stale routes
portless prune

# Forceful cleanup: kills stubborn processes (SIGKILL) & clears stale routes
portless prune --force
```

Run `portless prune`:
- After killing or canceling any background task or subagent that ran dev servers or E2E tests.
- Whenever a Playwright run hangs on exit or fails due to an unresponsive local server.
- Before starting a new dev server session after an interrupted workflow.
