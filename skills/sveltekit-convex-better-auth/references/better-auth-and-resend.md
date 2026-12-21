# Better Auth + Resend Reference for SvelteKit & Convex

Official Resources & Agent Documentation:
- **Better Auth LLM Index**: https://www.better-auth.com/llms.txt
- **Convex Better Auth Component**: https://labs.convex.dev/better-auth
- **Resend LLM Index**: https://resend.com/docs/llms.txt
- **Convex HTTP Actions**: https://docs.convex.dev/functions/http-actions.md

## Why This Stack

- **No session timeout paywall**: Sessions use a **90-day sliding window** (`expiresIn: 60 * 60 * 24 * 90`, `updateAge: 60 * 60 * 24`) stored directly inside your Convex database via `@convex-dev/better-auth`.
- **First-party SvelteKit + Svelte 5 runes wrapper**: Zero community Svelte auth wrapper dependencies. We use only first-party `better-auth/svelte`, `better-auth/cookies`, `@convex-dev/better-auth`, and `convex-svelte`'s `setupAuth()` / `withServerConvexToken()`.
- **First-party cookies on Portless & Vercel**: SvelteKit proxies `/api/auth/[...all]` to `PUBLIC_CONVEX_SITE_URL`, so session cookies stay strictly first-party on `https://<project-name>.localhost` and production Vercel domains (no `crossDomain` plugin needed).
- **Zero-key local dev email fallback**: `convex/email.ts` calls Resend's REST API directly via `fetch()` (no `"use node"` required). When `RESEND_API_KEY` is unset, reset and verification links are logged cleanly to the Convex console.

> [!NOTE]
> **Version Pairing & Harmless `react` Peer Warning**:
> - `@convex-dev/better-auth@0.13.1` requires `better-auth` `>=1.7.25 <1.8.0`. Always install `better-auth@^1.7.25` (or `~1.7.25`) instead of blindly pulling `better-auth@latest` across a minor bump.
> - `@convex-dev/better-auth` declares `react` as a peer dependency for its optional `/react` and `/nextjs` subpaths. Because this wrapper never imports those subpaths, the `pnpm` peer warning for `react` is harmless. You can optionally silence it in `package.json`:
>   ```json
>   "pnpm": {
>     "peerDependencyRules": {
>       "ignoreMissing": ["react"]
>     }
>   }
>   ```

---

## Architecture Overview

### 1. Convex Backend Component
Four small files in `convex/`:
- **`convex/convex.config.ts`**: Registers `app.use(betterAuth)` from `@convex-dev/better-auth/convex.config`.
- **`convex/auth.config.ts`**: Uses `getAuthConfigProvider()` from `@convex-dev/better-auth/auth-config`.
- **`convex/auth.ts`**:
  - Instantiates `authComponent = createClient<DataModel>(components.betterAuth)`.
  - Exports `createAuth(ctx)` returning `betterAuth(...)` from `better-auth/minimal` with:
    - `baseURL: siteUrl` resolved inside `createAuth` from `process.env.SITE_URL` (never module top-level).
    - `trustedOrigins: [siteUrl, ...extraTrustedOrigins]` parsing optional comma-separated `process.env.TRUSTED_ORIGINS`.
    - `session: { expiresIn: 60 * 60 * 24 * 90, updateAge: 60 * 60 * 24 }` (90-day sliding session).
    - `emailAndPassword` (`enabled: true`, `requireEmailVerification`, `sendResetPassword`).
    - `emailVerification` (`sendOnSignUp`, `autoSignInAfterVerification: true`, `sendVerificationEmail`).
    - `plugins: [convex({ authConfig })]`.
  - Exports `getCurrentUser` query delegating to `authComponent.safeGetAuthUser(ctx)`.
- **`convex/http.ts`**: Mounts `authComponent.registerRoutes(http, createAuth)` on the Convex `httpRouter()`.

> [!WARNING]
> **Do NOT enable `session.cookieCache`**: `@convex-dev/better-auth` disables `session.cookieCache` at runtime and logs a warning because Better Auth 1.7 expects `Date` objects while the Convex adapter returns numeric timestamps.

### 2. First-Party SvelteKit Proxy & SSR Token Resolution
- **`src/routes/api/auth/[...all]/+server.ts`**: Forwards `GET` and `POST` to `proxyAuthRequest(request)` in `src/lib/server/auth.ts`.
- **`src/lib/server/auth.ts`**:
  - Hardcodes `const CONVEX_JWT_COOKIE_NAME = 'convex_jwt';` so SvelteKit server bundles never pull in `@convex-dev/better-auth/plugins`.
  - **`proxyAuthRequest(request)`**:
    - Proxies to `${PUBLIC_CONVEX_SITE_URL}${pathname}${search}` with `redirect: 'manual'`.
    - Deletes hop-by-hop and spoofable headers (`transfer-encoding`, `content-length`, `connection`, `x-forwarded-host`, `x-forwarded-proto`).
    - Sets `host` to `new URL(siteUrl).host`, `accept-encoding: identity`, `x-better-auth-forwarded-host`, and `x-better-auth-forwarded-proto`.
    - Strips `content-encoding`, `content-length`, and `transfer-encoding` on the upstream response while preserving all `set-cookie` headers.
  - **`getServerAuth(request)`**:
    1. **Fast path 1 (anonymous)**: Returns empty auth immediately with 0 network calls when no Better Auth session cookie is present.
    2. **Fast path 2 (cached JWT)**: Reads the `convex_jwt` cookie; if unexpired with a 60-second skew buffer, decodes the user payload locally and returns with 0 network calls.
    3. **Slow path (refresh)**: Calls `GET ${siteUrl}/api/auth/convex/token` forwarding `cookie`, optional `user-agent`, and forwarded origin headers, returning the fresh JWT, decoded user, and any `set-cookie` headers for `hooks.server.ts` to append.
- **`src/hooks.server.ts`**: Short-circuits `/api/auth`, calls `getServerAuth`, populates `event.locals`, wraps `resolve(event)` in `withServerConvexToken(token, ...)`, appends any refreshed `set-cookie` headers, and sequences `convexLoadHydration` after `convexAuth`.

### 3. Client Svelte 5 Runes Bridge & UI
- **`src/lib/auth/client.ts`**: Creates `authClient` via `createAuthClient({ plugins: [convexClient()] })` from `better-auth/svelte`.
- **`src/lib/auth/context.svelte.ts`**: Exports typed `useAuthSession()` / `setAuthSessionContext()` backed by a private `Symbol` context key.
- **`src/lib/components/ConvexAuth.svelte`**:
  - Seeds SSR token and caches JWTs per `sessionId` (never reusing tokens across account switches) with in-flight request deduplication.
  - Subscribes to `authClient.useSession()` only when `browser` is `true` and cleans up on destroy.
  - Wires `setupAuth()` using `authClient.convex.token({ fetchOptions: { throw: false } })`.
  - Wraps initial `$props()` reads in `untrack(...)` to avoid Svelte 5 `state_referenced_locally` warnings.
  - Calls `invalidateAll()` on genuine sign-in / sign-out transitions once session loading settles.
  - Hosts `<AuthDialog />` so any component calling `useAuthSession().openAuthDialog()` can open sign-in, sign-up, or forgot-password modals.
- **UI Components & Routes**:
  - `src/lib/components/AuthForm.svelte` (`sign-in`, `sign-up`, `forgot-password` using `authClient.requestPasswordReset`).
  - `src/lib/components/AuthDialog.svelte` (accessible modal dialog with Escape & backdrop close).
  - `src/lib/components/UserMenu.svelte` (header Sign In button / avatar initials dropdown with Sign Out).
  - `src/routes/sign-in/+page.svelte` (standalone auth route).
  - `src/routes/reset-password/+page.svelte` (consumes `?token=` and calls `authClient.resetPassword`).

---

## Transactional Email with Resend (`convex/email.ts`)

`convex/email.ts` calls `POST https://api.resend.com/emails` using native `fetch()` inside Convex's V8 runtime.

### Local Development (No API Key Required)
When `RESEND_API_KEY` is unset, `sendEmail()` logs the recipient, subject, and full verification/reset link to the Convex console (`pnpm convex logs` or dashboard logs) and returns cleanly.

### Production Setup
1. Create a free account at [https://resend.com](https://resend.com) (free tier: **3,000 emails/month**, **100 emails/day** cap, up to **3 verified custom domains**).
2. Add and verify your custom domain (or subdomain like `auth.yourdomain.com`) in **Domains** by adding the SPF/DKIM DNS records at your registrar (e.g. Cloudflare).
3. Create an API key in **API Keys** and configure Convex:
   ```bash
   pnpm convex env set RESEND_API_KEY re_xxxxxxxxxxxxxxxxxxxxxxxxxx
   pnpm convex env set RESEND_FROM_EMAIL auth@yourdomain.com
   # Optional: require users to verify email before signing in
   pnpm convex env set REQUIRE_EMAIL_VERIFICATION true
   ```
   *(Add `--prod` when configuring your production Convex deployment.)*

> [!WARNING]
> **`onboarding@resend.dev` Sandbox Restriction**:
> Resend's default sender `onboarding@resend.dev` **only delivers to your own Resend account email** and returns HTTP `403` for any other recipient. Verify a custom domain and set `RESEND_FROM_EMAIL` before emailing external users or enabling `REQUIRE_EMAIL_VERIFICATION=true` in production.

---

## Environment Variables

### Frontend (`.env.local` / Vercel)
```env
PUBLIC_CONVEX_URL=https://your-deployment-name.convex.cloud
PUBLIC_CONVEX_SITE_URL=https://your-deployment-name.convex.site
```

### Convex Backend (`pnpm convex env set`)
```bash
pnpm convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
pnpm convex env set SITE_URL "https://<project-name>.localhost"
# Optional extra exact origins (e.g. Cloudflare Tunnel dev domain):
pnpm convex env set TRUSTED_ORIGINS "https://<project-name>.<your-domain.com>"
# Optional Resend settings:
pnpm convex env set RESEND_API_KEY "re_..."
pnpm convex env set RESEND_FROM_EMAIL "auth@yourdomain.com"
pnpm convex env set REQUIRE_EMAIL_VERIFICATION "true"
```

---

## Optional: Adding Social OAuth (Google / GitHub)

To enable OAuth alongside email/password, add `socialProviders` inside `createAuth` in `convex/auth.ts`:

```ts
socialProviders: {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID!,
    clientSecret: process.env.GITHUB_CLIENT_SECRET!,
  },
},
```

Register the OAuth callback URL on each provider as:
- Local: `https://<project-name>.localhost/api/auth/callback/<provider>`
- Production: `https://<your-app>.vercel.app/api/auth/callback/<provider>`

Then trigger sign-in from the UI via `authClient.signIn.social({ provider: 'google', callbackURL: '/' })`.

---

## Troubleshooting & Common Pitfalls

| Issue / Error | Root Cause | Resolution |
| :--- | :--- | :--- |
| `PUBLIC_CONVEX_SITE_URL must be your .convex.site URL` | `.convex.cloud` URL pasted into `PUBLIC_CONVEX_SITE_URL` | Copy the `.convex.site` HTTP Actions URL from `pnpm convex dev` or the Convex Dashboard |
| `403 Invalid Origin` on sign-in / sign-up | `SITE_URL` or `TRUSTED_ORIGINS` doesn't match the browser's origin | Run `pnpm convex env set SITE_URL https://<exact-origin>` (and add tunnel/preview origins to `TRUSTED_ORIGINS`) |
| `[convex-better-auth] session.cookieCache isn't supported` | `cookieCache` enabled in `betterAuth({ session: ... })` | Remove `session.cookieCache`; keep `expiresIn` and `updateAge` only |
| Resend `403` sending to external email | Using `onboarding@resend.dev` without a verified domain | Verify your custom domain in Resend and set `RESEND_FROM_EMAIL=auth@yourdomain.com` |
| `useAuthSession() must be called inside... <ConvexAuth>` | Called in root `+layout.svelte` `<script>` | Invoke `useAuthSession()` in descendant components rendered inside `<ConvexAuth>` |
| Peer/type mismatch in `better-auth` | Installed `better-auth` outside `>=1.7.25 <1.8.0` | Pin `better-auth@^1.7.25` (or `~1.7.25`) to match `@convex-dev/better-auth@0.13.1` |
| `authClient.forgetPassword is not a function` | Removed/deprecated method name in Better Auth 1.7 | Use `authClient.requestPasswordReset({ email, redirectTo })` |
