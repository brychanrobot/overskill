---
name: sveltekit-convex-better-auth
description: Scaffolds, configures, wires, creates a GitHub repository for, and deploys full-stack SvelteKit applications with modern Svelte 5 runes, Vite build engine, Tailwind CSS v4, shadcn-svelte, strict pnpm, Biome linting, Vitest unit testing, Playwright E2E testing, Convex reactive database, Better Auth (90-day sliding sessions via a first-party SvelteKit wrapper), Resend transactional email, and Vercel hosting. Use when creating, scaffolding, or deploying a new SvelteKit project with Convex and Better Auth.
---

# SvelteKit Full-Stack Pipeline (Vite + Tailwind v4 + Convex + Better Auth + Resend + Biome + Vitest + Playwright + Vercel)

This skill provides an automated, end-to-end orchestration runbook for scaffolding, wiring, and deploying a modern full-stack web application. Auth runs directly inside your Convex database via `@convex-dev/better-auth` with **90-day sliding sessions**, a **first-party SvelteKit + Svelte 5 runes wrapper** (zero community Svelte auth wrappers), and **Resend** for transactional email (with a zero-key dev console fallback).

## Architecture & Technology Stack

| Layer | Technology | Key Capabilities & Rules |
| :--- | :--- | :--- |
| **Toolchain & Runtime** | [`mise`](https://mise.jdx.dev) | User-space toolchain manager in `~/.local/bin`. Pins Node 22+ (`convex@1.49+` dropped Node 20), `pnpm`, `gh`, `portless`. |
| **Local Proxy & Domains** | [Portless](https://github.com/vercel-labs/portless) | **MANDATORY**: Maps single-level `https://<project-name>.localhost` (with path-based `/<endpoint>` routes, never double subdomains) via ephemeral ports without collisions. |
| **Framework & UI** | [SvelteKit](https://svelte.dev) + TypeScript | Modern Svelte 5 runes (`$state`, `$derived`, `$effect`, `Snippet`, `{@render}`), minimal template. |
| **Build Engine & Bundler** | [Vite](https://vite.dev) (`vite.config.ts`) | Instant HMR dev server, official `@tailwindcss/vite` compiler plugin, Vitest runner, production SSR bundling. |
| **Styling & Components** | [Tailwind CSS v4](https://tailwindcss.com) + [shadcn-svelte](https://shadcn-svelte.com) | `@tailwindcss/vite`, CSS-first design system, accessible Bits UI primitives, dark-mode ready. |
| **Package Manager** | Strict [`pnpm`](https://pnpm.io) | Deterministic & fast. **FORBIDDEN: NEVER use `npx`, `npm`, `yarn`, or `bun`. Use ONLY `pnpm dlx` or `pnpm <cmd>`.** |
| **Code Quality** | [Biome](https://biomejs.dev) (`@biomejs/biome`) | Unified Rust-powered linter & formatter. **STRICTLY NO** ESLint or Prettier. |
| **Testing** | [Vitest](https://vitest.dev) + [Playwright](https://playwright.dev) | Unit sanity & component testing via Vitest; robust E2E browser automation via Playwright. |
| **Database & Realtime** | [Convex](https://convex.dev) (`convex@1.49+`, `convex-svelte@0.15.1`) | Real-time reactive queries over WebSocket, TypeScript schema, universal SSR prefetching (`convexLoad`). Requires Node 22+. |
| **Authentication** | [Better Auth](https://www.better-auth.com) (`@convex-dev/better-auth@^0.13.1`, `better-auth@^1.7.25`) | Self-hosted in Convex DB, 90-day sliding sessions, first-party `/api/auth/[...all]` cookie proxy & Svelte 5 runes wrapper. |
| **Email Delivery** | [Resend](https://resend.com) (REST API via `fetch`) | Transactional password-reset & verification emails in `convex/email.ts` with zero-key console fallback in dev. |
| **VCS & Hosting** | [GitHub CLI](https://cli.github.com) + [Vercel](https://vercel.com) | Automated repository creation (`gh repo create`) and headless zero-config deployments (`vercel --prod`). |

### Non-Negotiable Guardrails
1. **Node.js 22+ Runtime**: `convex@1.49+` dropped support for Node 20. Strictly enforce Node 22+ across `.mise.toml`, `package.json` (`"engines": { "node": ">=22" }`), and Vercel build settings.
2. **Strict Package Toolchain**: NEVER invoke `npx`, `npm`, `yarn`, or `bun`. Use ONLY `pnpm dlx <pkg>` for CLI tools and `pnpm <cmd>` for project packages.
3. **Mandatory Portless Routing**: Local dev servers MUST be served under `https://<project-name>.localhost` with path-based auxiliary endpoints (`https://<project-name>.localhost/<endpoint>`, matching `https://<project-name>.<your-domain.com>/<endpoint>` on Cloudflare Tunnels). **Never use double subdomains** (`<endpoint>.<project-name>.*`), which break Cloudflare Tunnel Universal SSL (`*.<your-domain.com>`). Never expose raw localhost ports.
4. **Svelte 5 Runes Only**: Never use deprecated Svelte 4 syntax (`export let`, `$:`, `<slot />`, `on:click`). Use `$state`, `$derived`, `$effect`, `untrack`, and `{@render}` snippets.
5. **Better Auth Version & Context Rules**: Pin `better-auth@^1.7.25` alongside `@convex-dev/better-auth@^0.13.1` (peer constraint `>=1.7.25 <1.8.0`). Never enable `session.cookieCache`. Never import `@convex-dev/better-auth/plugins` in SvelteKit server code. Never call `useAuthSession()` or `useAuth()` in root `+layout.svelte` `<script>` — call them inside descendants of `<ConvexAuth>`.
6. **Direct Query Property Access**: In `convex-svelte@0.15.1`, queries are reactive rune objects, NOT stores. NEVER use `$tasks.*` or `$query.*` store syntax. Access properties directly: `tasks.isLoading`, `tasks.data`, `tasks.error`.
7. **Non-SWE Plain-English Protocol**: Never surface raw stack traces or TypeScript error codes. Interview the user on their app idea, guide optional Resend setup click-by-click, and celebrate milestones with clickable links.

---

## Companion Resources Index

Verbose boilerplate files and deep-dive technical guides are modularized into `templates/` and `references/`.

### Templates (37 Files)

| Template File | Target Destination | Purpose |
| :--- | :--- | :--- |
| [`templates/.mise.toml`](templates/.mise.toml) | `.mise.toml` | Toolchain pinning (Node 22, pnpm, gh, portless) |
| [`templates/svelte.config.js`](templates/svelte.config.js) | `svelte.config.js` | Adapter-auto, vitePreprocess, and `$convex` path alias |
| [`templates/vite.config.ts`](templates/vite.config.ts) | `vite.config.ts` | Vite build config with `@tailwindcss/vite` & Vitest |
| [`templates/app.d.ts`](templates/app.d.ts) | `src/app.d.ts` | Ambient TypeScript declarations for `App.Locals` auth state |
| [`templates/app.css`](templates/app.css) | `src/app.css` | Tailwind v4 theme & `hsl(...)` color wrappers |
| [`templates/components.json`](templates/components.json) | `components.json` | shadcn-svelte CLI registry & path configuration |
| [`templates/biome.json`](templates/biome.json) | `biome.json` | Unified Biome v1.9.4 linter & formatter configuration |
| [`templates/convex-config.ts`](templates/convex-config.ts) | `convex/convex.config.ts` | Registers `@convex-dev/better-auth` Convex component |
| [`templates/convex-schema.ts`](templates/convex-schema.ts) | `convex/schema.ts` | Convex database schema with table definitions & indexes |
| [`templates/convex-tasks.ts`](templates/convex-tasks.ts) | `convex/tasks.ts` | Authenticated queries and mutations with `ctx.auth` |
| [`templates/convex-auth.config.ts`](templates/convex-auth.config.ts) | `convex/auth.config.ts` | Convex auth provider via `getAuthConfigProvider()` |
| [`templates/convex-email.ts`](templates/convex-email.ts) | `convex/email.ts` | Resend REST API email helper with dev console fallback |
| [`templates/convex-auth.ts`](templates/convex-auth.ts) | `convex/auth.ts` | Better Auth factory with 90-day sliding sessions & `getCurrentUser` |
| [`templates/convex-http.ts`](templates/convex-http.ts) | `convex/http.ts` | Convex HTTP router mounting `authComponent.registerRoutes` |
| [`templates/auth-client.ts`](templates/auth-client.ts) | `src/lib/auth/client.ts` | Better Auth Svelte client with `convexClient()` plugin |
| [`templates/auth-context.svelte.ts`](templates/auth-context.svelte.ts) | `src/lib/auth/context.svelte.ts` | Typed `useAuthSession()` / `setAuthSessionContext()` helpers |
| [`templates/auth-server.ts`](templates/auth-server.ts) | `src/lib/server/auth.ts` | First-party `/api/auth` proxy and fast-path SSR token resolver |
| [`templates/api-auth-server.ts`](templates/api-auth-server.ts) | `src/routes/api/auth/[...all]/+server.ts` | Catch-all GET/POST route proxying to Convex Better Auth |
| [`templates/hooks.ts`](templates/hooks.ts) | `src/hooks.ts` | Universal client/server hooks (`transport` & `initConvex`) |
| [`templates/hooks.server.ts`](templates/hooks.server.ts) | `src/hooks.server.ts` | Server hooks sequence with `getServerAuth` & `withServerConvexToken` |
| [`templates/layout.server.ts`](templates/layout.server.ts) | `src/routes/+layout.server.ts` | Root server loader returning `isAuthenticated`, `initialToken`, `initialUser` |
| [`templates/ConvexAuth.svelte`](templates/ConvexAuth.svelte) | `src/lib/components/ConvexAuth.svelte` | First-party Svelte 5 auth bridge with per-session JWT cache & `<AuthDialog>` |
| [`templates/AuthForm.svelte`](templates/AuthForm.svelte) | `src/lib/components/AuthForm.svelte` | Accessible email/password sign-in, sign-up & password reset form |
| [`templates/AuthDialog.svelte`](templates/AuthDialog.svelte) | `src/lib/components/AuthDialog.svelte` | Modal dialog hosting `<AuthForm>` with Escape & backdrop close |
| [`templates/UserMenu.svelte`](templates/UserMenu.svelte) | `src/lib/components/UserMenu.svelte` | Header Sign In button / avatar initials menu with Sign Out |
| [`templates/sign-in-page.svelte`](templates/sign-in-page.svelte) | `src/routes/sign-in/+page.svelte` | Standalone `/sign-in` route |
| [`templates/reset-password-page.svelte`](templates/reset-password-page.svelte) | `src/routes/reset-password/+page.svelte` | Password reset completion route consuming `?token=` |
| [`templates/layout.svelte`](templates/layout.svelte) | `src/routes/+layout.svelte` | Root layout with `setupConvex()`, `<ConvexAuth>`, and `<UserMenu>` |
| [`templates/page.ts`](templates/page.ts) | `src/routes/+page.ts` | Universal route loader prefetching query via `convexLoad` |
| [`templates/page.svelte`](templates/page.svelte) | `src/routes/+page.svelte` | Reactive UI consuming `useAuthSession()`, `useAuth()`, and `data.tasks` |
| [`templates/unit.test.ts`](templates/unit.test.ts) | `src/demo.test.ts` | Baseline Vitest unit sanity test |
| [`templates/demo.spec.ts`](templates/demo.spec.ts) | `e2e/demo.test.ts` | Playwright E2E smoke test verifying page and auth button |
| [`templates/playwright.config.ts`](templates/playwright.config.ts) | `playwright.config.ts` | Playwright test config with `reuseExistingServer: true` |
| [`templates/env.example`](templates/env.example) | `.env.example` | Environment variable reference for Convex, Better Auth & Resend |
| [`templates/LICENSE.mit`](templates/LICENSE.mit) | `LICENSE` | Standard MIT open-source license template |
| [`templates/create-test-user.ts`](templates/create-test-user.ts) | `scripts/create-test-user.ts` | Keyless Better Auth test-user & `storageState` provisioning script |
| [`templates/record-demo.ts`](templates/record-demo.ts) | `scripts/record-demo.ts` | Automated Playwright walkthrough recorder & animated GIF generator |

### References (11 Files)

| Reference File | Focus | When to Read |
| :--- | :--- | :--- |
| [`references/mise.md`](references/mise.md) | Polyglot runtime management | Missing developer tools, PATH setup, or `prefer_offline = true` |
| [`references/portless.md`](references/portless.md) | Local proxy & domain routing | Portless setup, path-based endpoints, Cloudflare Tunnels, Tailscale |
| [`references/sveltekit.md`](references/sveltekit.md) | SvelteKit SSR & architecture | `/api/auth` proxy, hooks sequencing, `$convex` alias, load contracts |
| [`references/convex.md`](references/convex.md) | Convex database & `convex-svelte` | `convex-svelte@0.15.1`, `convexLoad`, SSR prefetching, Node 22+ |
| [`references/better-auth-and-resend.md`](references/better-auth-and-resend.md) | Better Auth + Resend wrapper | 90-day sessions, proxy headers, Resend domain rules, optional OAuth |
| [`references/tailwind-and-shadcn.md`](references/tailwind-and-shadcn.md) | Tailwind v4 & shadcn-svelte | `@tailwindcss/vite`, CSS design system, `hsl(...)` color wrappers |
| [`references/biome.md`](references/biome.md) | Biome linting & formatting | Replacing ESLint/Prettier, Biome v1.9.4 rules, package scripts |
| [`references/testing.md`](references/testing.md) | Vitest & Playwright testing | Unit/E2E test setup, dev server reuse, `playwright/.auth/user.json` |
| [`references/playwright-walkthroughs.md`](references/playwright-walkthroughs.md) | Visual proof & demo recording | Playwright CLI probing, session saving, high-definition GIF recording |
| [`references/vercel.md`](references/vercel.md) | Headless Vercel deployment | Vercel CLI deployment, Node 22.x engine setting, env synchronization |
| [`references/non-swe-guide.md`](references/non-swe-guide.md) | Plain-English user communication | Idea interview, zero-jargon communication, optional Resend walkthrough |

> [!NOTE]
> **Standalone Raw-URL Fallback**: If consuming `SKILL.md` directly via raw URL without cloning the repository, fetch sibling files from:
> `https://raw.githubusercontent.com/brychanrobot/overskill/main/skills/sveltekit-convex-better-auth/<templates|references>/<filename>`

---

## Live Documentation Freshness Protocol

Consult upstream machine-readable documentation endpoints before implementing novel features:

| Framework / Service | Live Upstream Endpoint | Purpose |
| :--- | :--- | :--- |
| **Svelte 5 Runes** | `https://svelte.dev/docs/svelte/llms.txt` | Core reactivity, runes (`$state`, `$derived`, `$effect`), snippets |
| **SvelteKit** | `https://svelte.dev/docs/kit/llms.txt` | Loaders, server hooks, routing, form actions |
| **Svelte CLI (`sv`)** | `https://svelte.dev/docs/cli/llms.txt` | Scaffolding flags, official add-ons |
| **Tailwind CSS v4** | `https://tailwindcss.com/docs` | CSS-first configuration, theme variables |
| **shadcn-svelte** | `https://shadcn-svelte.com/docs` | Bits UI component primitives, CLI add commands |
| **Convex Realtime** | `https://docs.convex.dev/llms.txt` *(append `.md` to doc URLs)* | Schema definitions, reactive queries, mutations, `convex-svelte` |
| **Better Auth** | `https://www.better-auth.com/llms.txt` | Auth options, plugins, session rules, social OAuth |
| **Convex Better Auth** | `https://labs.convex.dev/better-auth` | Component config, adapters, `registerRoutes`, JWT plugin |
| **Resend Email** | `https://resend.com/docs/llms.txt` | REST API, domains, deliverability, rate limits |
| **Vercel** | `https://vercel.com/docs/llms.txt` | CLI deployment, project settings, environment variables |
| **Biome** | `https://biomejs.dev/` | Linter rules, formatter options, CI commands |
| **Mise** | `https://mise.jdx.dev` | User-space toolchain management |

---

## Execution Runbook (Steps 1–9)

```mermaid
flowchart LR
    S1["1. Toolchain & Idea"] --> S2["2. Scaffolding"] --> S3["3. Quality & Tests"]
    S3 --> S4["4. Convex + Auth Backend"] --> S5["5. Svelte 5 Wrapper & UI"] --> S6["6. Provision & Verify"]
    S6 --> S7["7. Git & GitHub"] --> S8["8. Vercel Deploy"] --> S9["9. Celebration"]
```

### Step 1: System Prerequisites & Idea Discovery
1. Check toolchain presence and verify Node 22+ (`convex@1.49+` dropped Node 20):
   ```bash
   command -v node && node -v # Node 22+ required (convex@1.49+ dropped Node 20)
   command -v pnpm && command -v gh && command -v portless && portless doctor
   ```
2. Verify CLI authentication states (**FORBIDDEN: NEVER use `npx`**):
   ```bash
   gh auth status && pnpm dlx vercel whoami && pnpm dlx convex whoami
   ```
   *(No external auth SaaS login required!)* If any CLI reports unauthenticated:
   ```bash
   gh auth login
   pnpm dlx vercel login
   pnpm dlx convex login
   ```
3. Pin project tools with [`templates/.mise.toml`](templates/.mise.toml). If tools are missing, offer automated setup via [`references/mise.md`](references/mise.md).
4. Conduct the Idea Interview per [`references/non-swe-guide.md`](references/non-swe-guide.md): ask what the user wants to build and customize the schema/UI accordingly.

### Step 2: Scaffolding Automation (SvelteKit + Tailwind v4 + Testing)
1. Scaffold minimal TypeScript SvelteKit project and official add-ons:
   ```bash
   pnpm dlx sv create . --template minimal --types ts --no-add-ons
   pnpm dlx sv add tailwindcss vitest="usages:unit,component" playwright --install pnpm
   pnpm exec playwright install --with-deps chromium
   ```
2. Configure path aliases, build settings, test configuration, and styling:
   - [`templates/svelte.config.js`](templates/svelte.config.js) $\to$ `svelte.config.js` (ensuring `$convex: 'convex'` alias)
   - [`templates/vite.config.ts`](templates/vite.config.ts) $\to$ `vite.config.ts`
   - [`templates/playwright.config.ts`](templates/playwright.config.ts) $\to$ `playwright.config.ts`
   - [`templates/app.d.ts`](templates/app.d.ts) $\to$ `src/app.d.ts`
   - [`templates/app.css`](templates/app.css) $\to$ `src/app.css`
   See [`references/sveltekit.md`](references/sveltekit.md) and [`references/tailwind-and-shadcn.md`](references/tailwind-and-shadcn.md).

### Step 3: Tooling, Testing & UI Components Setup
1. Install Biome and shadcn-svelte:
   ```bash
   pnpm add -D @biomejs/biome@^1.9.4
   pnpm dlx shadcn-svelte@latest init -y
   pnpm dlx shadcn-svelte@latest add button card input label badge separator scroll-area tooltip alert dropdown-menu avatar
   ```
2. Copy configuration and test baselines:
   - `templates/biome.json` $\to$ `biome.json`
   - `templates/components.json` $\to$ `components.json`
   - `templates/unit.test.ts` $\to$ `src/demo.test.ts`
   - `templates/demo.spec.ts` $\to$ `e2e/demo.test.ts`
3. Add Node 22+ engine constraint, optional `pnpm.peerDependencyRules` (to silence the harmless `react` peer notice from `@convex-dev/better-auth`), and unified scripts to `package.json`:
   ```json
   "engines": {
     "node": ">=22"
   },
   "pnpm": {
     "peerDependencyRules": {
       "ignoreMissing": ["react"]
     }
   },
   "scripts": {
     "dev": "portless run vite dev",
     "build": "vite build",
     "preview": "portless <project-name>-preview vite preview",
     "check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json && biome check .",
     "lint": "biome lint .",
     "format": "biome format --write .",
     "lint:fix": "biome check --write .",
     "test": "pnpm run test:unit && pnpm run test:e2e",
     "test:unit": "vitest run",
     "test:e2e": "playwright test"
   }
   ```
   See [`references/biome.md`](references/biome.md) and [`references/testing.md`](references/testing.md).

### Step 4: Backend Database & Auth Component Wiring (Convex + Better Auth + Resend)
1. Install Convex, reactive Svelte client, and Better Auth (pin `better-auth@^1.7.25` to match `@convex-dev/better-auth@^0.13.1`):
   ```bash
   pnpm add convex convex-svelte@0.15.1 @convex-dev/better-auth@^0.13.1 better-auth@^1.7.25
   ```
2. Copy backend templates into `convex/`:
   - `templates/convex-config.ts` $\to$ `convex/convex.config.ts`
   - `templates/convex-schema.ts` $\to$ `convex/schema.ts` (tailor tables to the user's domain model)
   - `templates/convex-tasks.ts` $\to$ `convex/tasks.ts`
   - `templates/convex-auth.config.ts` $\to$ `convex/auth.config.ts`
   - `templates/convex-email.ts` $\to$ `convex/email.ts`
   - `templates/convex-auth.ts` $\to$ `convex/auth.ts`
   - `templates/convex-http.ts` $\to$ `convex/http.ts`
   See [`references/convex.md`](references/convex.md) and [`references/better-auth-and-resend.md`](references/better-auth-and-resend.md).

### Step 5: First-Party Svelte 5 Auth Wrapper & Reactive UI Wiring
Copy the first-party wrapper and UI templates:
- `templates/auth-client.ts` $\to$ `src/lib/auth/client.ts`
- `templates/auth-context.svelte.ts` $\to$ `src/lib/auth/context.svelte.ts`
- `templates/auth-server.ts` $\to$ `src/lib/server/auth.ts`
- `templates/api-auth-server.ts` $\to$ `src/routes/api/auth/[...all]/+server.ts`
- `templates/hooks.ts` $\to$ `src/hooks.ts`
- `templates/hooks.server.ts` $\to$ `src/hooks.server.ts`
- `templates/layout.server.ts` $\to$ `src/routes/+layout.server.ts`
- `templates/ConvexAuth.svelte` $\to$ `src/lib/components/ConvexAuth.svelte`
- `templates/AuthForm.svelte` $\to$ `src/lib/components/AuthForm.svelte`
- `templates/AuthDialog.svelte` $\to$ `src/lib/components/AuthDialog.svelte`
- `templates/UserMenu.svelte` $\to$ `src/lib/components/UserMenu.svelte`
- `templates/sign-in-page.svelte` $\to$ `src/routes/sign-in/+page.svelte`
- `templates/reset-password-page.svelte` $\to$ `src/routes/reset-password/+page.svelte`
- `templates/layout.svelte` $\to$ `src/routes/+layout.svelte`
- `templates/page.ts` $\to$ `src/routes/+page.ts`
- `templates/page.svelte` $\to$ `src/routes/+page.svelte`
- `templates/env.example` $\to$ `.env.example`

See [`references/better-auth-and-resend.md`](references/better-auth-and-resend.md) and [`references/sveltekit.md`](references/sveltekit.md).

### Step 6: Backend Provisioning, Env Setup & Live Verification
1. Provision Convex development backend and generate `_generated/` types:
   ```bash
   pnpm convex dev --once
   ```
2. Add `PUBLIC_CONVEX_URL` (`.convex.cloud`) and `PUBLIC_CONVEX_SITE_URL` (`.convex.site`) to `.env.local`, then configure Better Auth secrets/origin on Convex:
   ```bash
   pnpm convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
   pnpm convex env set SITE_URL "https://<project-name>.localhost"
   # Optional: add Cloudflare Tunnel origin if testing remotely
   # pnpm convex env set TRUSTED_ORIGINS "https://<project-name>.<your-domain.com>"
   ```
3. *(Optional — for real password reset / verification emails to external users)* Verify a custom domain in Resend and set:
   ```bash
   pnpm convex env set RESEND_API_KEY "re_xxxxxxxxxxxxxxxxxxxxxxxxxx"
   pnpm convex env set RESEND_FROM_EMAIL "auth@yourdomain.com"
   # pnpm convex env set REQUIRE_EMAIL_VERIFICATION "true"
   ```
   *(If omitted in dev, `convex/email.ts` logs links to the Convex console cleanly.)*
4. Verify code quality and run unit tests:
   ```bash
   pnpm run check && pnpm run test:unit
   ```
5. Prune stale routes, start Portless dev server as a persistent background daemon (`IsDaemon: true`), copy walkthrough scripts, and run authenticated verification:
   ```bash
   portless prune
   pnpm run dev # launch as persistent background daemon (IsDaemon: true)
   mkdir -p scripts && cp templates/create-test-user.ts scripts/create-test-user.ts && cp templates/record-demo.ts scripts/record-demo.ts
   node skills/playwright/scripts/playwright-cli.ts probe https://<project-name>.localhost
   node skills/playwright/scripts/playwright-cli.ts auth-setup --save-session
   node skills/playwright/scripts/playwright-cli.ts screenshot https://<project-name>.localhost --auth playwright/.auth/user.json -o preview.png
   ```
   Record walkthrough media using [`templates/create-test-user.ts`](templates/create-test-user.ts) and [`templates/record-demo.ts`](templates/record-demo.ts). See [`references/playwright-walkthroughs.md`](references/playwright-walkthroughs.md) and [`references/portless.md`](references/portless.md).

### Step 7: Remote GitHub Repository Creation & Licensing
1. Apply MIT license if public using [`templates/LICENSE.mit`](templates/LICENSE.mit):
   ```bash
   YEAR=$(date +%Y) AUTHOR=$(gh api user -q '.name // .login' 2>/dev/null || git config user.name || echo "Author")
   sed -e "s/<YEAR>/$YEAR/g" -e "s/<AUTHOR>/$AUTHOR/g" templates/LICENSE.mit > LICENSE
   ```
2. Initialize repository and push to GitHub:
   ```bash
   git init -b main && git add -A && git commit -m "feat: initial scaffold with sveltekit, convex, better-auth, resend, and biome"
   gh repo create <repo-name> --public --source=. --push # or --private
   gh repo view
   ```

### Step 8: Headless Vercel Deployment & Environment Sync
1. Run pre-deployment verification gate:
   ```bash
   pnpm run check && pnpm run test:unit && pnpm run test:e2e
   ```
2. Deploy Convex production backend and set production secrets:
   ```bash
   pnpm convex deploy
   pnpm convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)" --prod
   pnpm convex env set SITE_URL "https://<your-project>.vercel.app" --prod
   # Optional Resend production config (requires verified custom domain):
   # pnpm convex env set RESEND_API_KEY "re_..." --prod
   # pnpm convex env set RESEND_FROM_EMAIL "auth@yourdomain.com" --prod
   # pnpm convex env set REQUIRE_EMAIL_VERIFICATION "true" --prod
   ```
3. Deploy headlessly to Vercel and sync public environment variables:
   ```bash
   pnpm add -D vercel && pnpm vercel --prod --yes
   pnpm vercel env add PUBLIC_CONVEX_URL production
   pnpm vercel env add PUBLIC_CONVEX_SITE_URL production
   pnpm vercel --prod --yes
   ```
   *Note*: Ensure Vercel Node.js version is set to **`22.x`** in Project Settings. See [`references/vercel.md`](references/vercel.md).

### Step 9: Celebration & Shareable Links Handoff
Present results to the user with enthusiasm and clear links per [`references/non-swe-guide.md`](references/non-swe-guide.md):
- **Local Preview**: `https://<project-name>.localhost` (served via Portless over trusted local HTTPS).
- **Live Production App**: `https://<your-project>.vercel.app` (shareable web/mobile link).
- **Remote Dev Link** *(optional)*: `https://<project-name>.<your-domain.com>` via Cloudflare Tunnel or Tailscale.
- Suggest 2–3 creative next steps (e.g., Google/GitHub OAuth, custom Resend domain for email verification, photo uploads, dark mode styling).

---

## Troubleshooting & Common Pitfalls

| Issue / Error | Root Cause | Resolution & Guide |
| :--- | :--- | :--- |
| `convex@1.49+ wanted node ">=22"` | Node 20 dropped upstream | Set `node = "22"` in `.mise.toml`, `package.json`, and Vercel ([`references/convex.md`](references/convex.md)) |
| `PUBLIC_CONVEX_SITE_URL must be your .convex.site URL` | `.convex.cloud` URL used instead of `.convex.site` | Set `PUBLIC_CONVEX_SITE_URL` to your HTTP Actions `.convex.site` URL ([`references/better-auth-and-resend.md`](references/better-auth-and-resend.md)) |
| `403 Invalid Origin` on auth requests | `SITE_URL` / `TRUSTED_ORIGINS` mismatch | Run `pnpm convex env set SITE_URL <exact-origin>` and list extra origins in `TRUSTED_ORIGINS` ([`references/better-auth-and-resend.md`](references/better-auth-and-resend.md)) |
| `useAuthSession()` / `useAuth()` boundary error | Called in root `+layout.svelte` `<script>` | Call inside child components rendered inside `<ConvexAuth>` ([`references/sveltekit.md`](references/sveltekit.md)) |
| `$tasks.isLoading` / `$query.data` error | Store syntax used on rune objects | Access properties directly without `$`: `tasks.isLoading`, `tasks.data` ([`references/convex.md`](references/convex.md)) |
| Missing `$convex` alias | Cannot resolve `$convex/_generated/api` | Configure `alias: { $convex: 'convex' }` in [`templates/svelte.config.js`](templates/svelte.config.js) ([`references/sveltekit.md`](references/sveltekit.md)) |
| Resend `403` sending to external email | Using `onboarding@resend.dev` sandbox sender | Verify a custom domain in Resend and set `RESEND_FROM_EMAIL` ([`references/better-auth-and-resend.md`](references/better-auth-and-resend.md)) |
| SSR flash / missing hydration | Wrong hook sequence or missing token forwarding | Sequence `sequence(convexAuth, convexLoadHydration)` in `src/hooks.server.ts` ([`references/sveltekit.md`](references/sveltekit.md)) |

---

## Completion Verification Checklist

- [ ] Node 22+ requirement strictly verified (`node -v` $\ge$ 22.0.0; `node = "22"` in `.mise.toml`, `"engines": { "node": ">=22" }` in `package.json`, Node 22.x on Vercel).
- [ ] `pnpm --version` confirmed `pnpm` is strictly used (no `npm` or `yarn` lockfiles created).
- [ ] `@convex-dev/better-auth@^0.13.1` and `better-auth@^1.7.25` installed (no community Svelte auth wrappers, no `react` imported).
- [ ] `convex/convex.config.ts`, `convex/auth.config.ts`, `convex/auth.ts` (90-day sliding session, no `session.cookieCache`), `convex/email.ts`, and `convex/http.ts` configured.
- [ ] SvelteKit initialized with `$convex` alias configured in `svelte.config.js`.
- [ ] First-party `/api/auth/[...all]` proxy (`src/lib/server/auth.ts` + `src/routes/api/auth/[...all]/+server.ts`) forwards `x-better-auth-forwarded-host` / `-proto` and never imports `@convex-dev/better-auth/plugins`.
- [ ] Universal SSR `transport` configured alongside `initConvex(PUBLIC_CONVEX_URL)` in `src/hooks.ts`.
- [ ] Server hooks pipeline sequenced with `sequence(convexAuth, convexLoadHydration)` using `getServerAuth` and `withServerConvexToken` in `src/hooks.server.ts`.
- [ ] Root layout server loader returns `{ isAuthenticated, initialToken, initialUser }` in `src/routes/+layout.server.ts`.
- [ ] `ConvexAuth.svelte` caches JWTs per `sessionId`, subscribes to `authClient.useSession()` only in the browser, wires `setupAuth()`, exposes `useAuthSession()`, calls `invalidateAll()` on auth transitions, and hosts `<AuthDialog />`.
- [ ] Auth UI (`AuthForm.svelte`, `AuthDialog.svelte`, `UserMenu.svelte`, `/sign-in`, `/reset-password`) uses Svelte 5 runes only (zero `$tasks.*` / `$query.*` store syntax).
- [ ] Tailwind CSS v4 configured with `@tailwindcss/vite`; `shadcn-svelte` components and `src/app.css` configured with `hsl(...)` color wrappers.
- [ ] No `eslint` or `prettier` packages or configuration files exist; `biome.json` configured and `pnpm run check` passes.
- [ ] Portless configured in `package.json` with `https://<project-name>.localhost` and trusted CA certificate (`portless doctor`).
- [ ] Vitest unit tests and Playwright E2E tests (including keyless `scripts/create-test-user.ts` -> `playwright/.auth/user.json`) pass (`pnpm run test`).
- [ ] Visual proof captured (screenshots and demo GIF via Playwright + ffmpeg) and embedded in walkthrough artifact.
- [ ] Remote GitHub repository created via `gh repo create` (with MIT license if public).
- [ ] Project deployed to Vercel (`PUBLIC_CONVEX_URL`, `PUBLIC_CONVEX_SITE_URL`, Node 22.x) and Convex production (`BETTER_AUTH_SECRET`, `SITE_URL`, optional Resend vars with verified custom domain).
- [ ] Live shareable Vercel URL and local preview URL (`https://<project-name>.localhost`) presented clearly to the user.
