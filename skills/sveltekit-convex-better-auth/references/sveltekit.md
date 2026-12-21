# SvelteKit & Svelte 5 Reference

Official Documentation Indexes:
- **Root LLM Hub**: https://svelte.dev/llms.txt
- **Svelte 5 Runes & Core**: https://svelte.dev/docs/svelte/llms.txt
- **SvelteKit (Routing, Loaders, Hooks)**: https://svelte.dev/docs/kit/llms.txt
- **Svelte CLI (`sv`)**: https://svelte.dev/docs/cli/llms.txt
- **Tiered Reference**: https://svelte.dev/llms-small.txt (minimal) | https://svelte.dev/llms-full.txt (complete)

## Live Freshness Protocol for Agents
When generating or modifying Svelte components or SvelteKit routes:
1. Fetch `https://svelte.dev/docs/svelte/llms.txt` to verify current rune syntax (`$state`, `$derived`, `$effect`, `$props`, snippets).
2. Fetch `https://svelte.dev/docs/kit/llms.txt` for server loaders, actions, hooks, and routing behavior.
3. **Strictly avoid Svelte 4 legacy patterns**:
   - ❌ `export let foo;` $\to$ ✅ `const { foo }: { foo: string } = $props();`
   - ❌ `$: double = count * 2;` $\to$ ✅ `const double = $derived(count * 2);`
   - ❌ `<slot />` or `<slot name="..." />` $\to$ ✅ `Snippet` and `{@render children?.()}`
   - ❌ `on:click={...}` $\to$ ✅ `onclick={...}`

## Key Architectural Patterns

1. **Scaffolding**:
   ```bash
   pnpm dlx sv create . --template minimal --types ts --no-add-ons
   ```
2. **Svelte 5 Runes**:
   - `$state(initialValue)` for local reactive state.
   - `$state.raw(initialValue)` for immutable or performance-sensitive state.
   - `$derived(expression)` for computed reactive values.
   - `$effect(() => { ... })` for side effects and subscriptions.
   - `untrack(() => ...)` when seeding initial `$state` from `$props()` to avoid `state_referenced_locally` warnings.
   - `Snippet` and `{@render snippet()}` for slot/children composition.
3. **Environment Variables**:
   - Client-accessible public variables must start with `PUBLIC_` and be imported from `$env/static/public` or `$env/dynamic/public` (e.g. `PUBLIC_CONVEX_URL`, `PUBLIC_CONVEX_SITE_URL`).
   - Backend secrets (`BETTER_AUTH_SECRET`, `RESEND_API_KEY`) live exclusively on Convex via `pnpm convex env set`, never in client bundles.
4. **Vercel Adapter**:
   - `@sveltejs/adapter-auto` automatically detects Vercel deployment environments and optimizes serverless functions and edge middleware.

---

## Path Aliases Configuration: `svelte.config.js`

In SvelteKit, the default path alias is `$lib` pointing to `src/lib`. By default, the `convex/` backend directory resides in the project root alongside `src/`. SvelteKit's module resolver cannot resolve imports starting with `$convex/` unless configured explicitly in `kit.alias`:

```javascript
// svelte.config.js
import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    alias: {
      $convex: 'convex',
    },
  },
};

export default config;
```

### Why the `$convex` Alias is Required
Convex code generation outputs typed API definitions and schemas to `convex/_generated/api.js` and `convex/_generated/dataModel.d.ts`. When application loaders (`+page.ts`) or Svelte components import the typed API:
```ts
import { api } from '$convex/_generated/api';
```
Without `alias: { $convex: 'convex' }`, SvelteKit and Vite fail to locate the package with `Cannot find package '$convex'`.

---

## First-Party `/api/auth/[...all]` Proxy & Context Boundary

### 1. First-Party Cookie Proxy
Better Auth runs inside your Convex deployment (`PUBLIC_CONVEX_SITE_URL`). Rather than making cross-origin browser requests (which trigger third-party cookie restrictions and CORS issues), `src/routes/api/auth/[...all]/+server.ts` proxies `GET` and `POST` requests through SvelteKit using `proxyAuthRequest()` in `src/lib/server/auth.ts`.

This keeps all cookies strictly first-party on:
- Local development: `https://<project-name>.localhost`
- Production: `https://<your-app>.vercel.app`

### 2. Svelte Context Boundary (`<ConvexAuth>`)
In Svelte 5, component context (`setContext` / `getContext`) is scoped to descendants of the provider component. `<ConvexAuth>` initializes both Convex auth (`setupAuth()`) and session context (`setAuthSessionContext()`).

> [!IMPORTANT]
> **Svelte Context Boundary Constraint**:
> `useAuthSession()` and `useAuth()` **MUST** be called in descendant components rendered inside `<ConvexAuth>` (such as `UserMenu.svelte` or route `+page.svelte` files), **never** inside the `<script>` block of root `src/routes/+layout.svelte` alongside `<ConvexAuth>`.

### Correct Context Hierarchy in `+layout.svelte`:
```svelte
<script lang="ts">
  import '../app.css';
  import { PUBLIC_CONVEX_URL } from '$env/static/public';
  import ConvexAuth from '$lib/components/ConvexAuth.svelte';
  import UserMenu from '$lib/components/UserMenu.svelte';
  import { setupConvex } from 'convex-svelte';
  import type { Snippet } from 'svelte';
  import type { LayoutData } from './$types';

  const { data, children }: { data: LayoutData; children: Snippet } = $props();

  setupConvex(PUBLIC_CONVEX_URL);
</script>

<ConvexAuth
  initialToken={data.initialToken}
  initialUser={data.initialUser}
  initialState={{ isAuthenticated: data.isAuthenticated }}
>
  <header><UserMenu /></header>
  <main>{@render children?.()}</main>
</ConvexAuth>
```

---

## SvelteKit SSR & Hydration Pipeline

Seamless SSR without unauthenticated loading flashes coordinates universal client hooks, server handle hooks, layout loaders, and route loaders. Detailed auth implementation references are in [convex.md](convex.md) and [better-auth-and-resend.md](better-auth-and-resend.md).

```text
Server Request
   │
   ├── /api/auth/* ──► src/routes/api/auth/[...all]/+server.ts (proxyAuthRequest)
   │                   ──► Proxies to PUBLIC_CONVEX_SITE_URL with x-better-auth-forwarded-*
   │
   ▼
1. src/hooks.server.ts
   ├── convexAuth Handle          ── Short-circuits /api/auth
   │                              ── Calls getServerAuth(event.request)
   │                                 • Fast path 1: no session cookie (0 network calls)
   │                                 • Fast path 2: valid cached convex_jwt cookie (0 calls)
   │                                 • Slow path: GET /api/auth/convex/token
   │                              ── Sets event.locals.{token, isAuthenticated, user}
   │                              ── Executes withServerConvexToken(token, () => resolve(event))
   │                              ── Appends any refreshed set-cookie headers
   └── convexLoadHydration        ── Injects preloaded query hydration scripts into HTML
   │
   ▼
2. src/routes/+layout.server.ts
   └── LayoutServerLoad           ── Returns { isAuthenticated, initialToken, initialUser }
   │
   ▼
3. src/routes/+page.ts (Universal Load)
   └── PageLoad ({ fetch, parent }) ── Reads isAuthenticated from parent()
                                    ── Awaits convexLoad(api.tasks.list, isAuthenticated ? {} : 'skip', { fetch })
   │
   ▼
4. src/hooks.ts (Universal Hook)
   ├── initConvex(PUBLIC_CONVEX_URL) ── Universal client initialization
   └── export const transport     ── Serializes/deserializes ConvexLoadResult across SSR boundary
   │
   ▼
5. Client Hydration (+layout.svelte & ConvexAuth.svelte)
   ├── setupConvex(PUBLIC_CONVEX_URL) ── Binds client to Svelte context
   └── <ConvexAuth>               ── Seeds SSR token & initialUser, subscribes to authClient.useSession()
                                     in browser, calls setupAuth() with per-session JWT cache,
                                     calls invalidateAll() on auth transitions, hosts <AuthDialog />
   │
   ▼
6. Reactive Page Component (src/routes/+page.svelte)
   └── const tasks = $derived(data.tasks) ── Accesses tasks.isLoading, tasks.data, tasks.error directly (no $)
```

### Key Rules of the Pipeline:
1. **Pass `{ fetch }` to `convexLoad`**: Universal `PageLoad` functions must pass SvelteKit's injected `fetch` (`{ fetch }`) to `convexLoad(...)` so SvelteKit deduplicates and replays SSR query results during hydration.
2. **Conditional Skipping (`'skip'`)**: When unauthenticated, pass `'skip'` in `convexLoad(api.tasks.list, isAuthenticated ? {} : 'skip', { fetch })` to avoid triggering unauthenticated errors during SSR.
3. **No Svelte Stores for Convex Queries**: In `convex-svelte@0.15.1`, query results are reactive rune objects, NOT stores. Use `tasks.isLoading` and `tasks.data` directly — never `$tasks`.
