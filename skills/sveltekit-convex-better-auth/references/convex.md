# Convex Reference for SvelteKit

Official Resources & Agent Documentation:
- **Convex LLM Index**: https://docs.convex.dev/llms.txt
- **Official Convex Agent Skills**: https://github.com/get-convex/agent-skills
- **Convex Svelte Guide**: https://docs.convex.dev/client/svelte/overview.md
- **Convex Better Auth Component**: https://labs.convex.dev/better-auth

> [!IMPORTANT]
> **Node.js 22+ Requirement (`convex@1.49+`)**:
> `convex@1.49.0` and newer dropped support for Node.js 20 and strictly requires **Node.js 22+** (e.g. 22.x LTS or newer). Ensure local toolchains (`mise`), project `package.json` (`"engines": { "node": ">=22" }`), and deployment targets (e.g. Vercel Node version) are configured for Node 22+.

## Live Freshness Protocol for Convex
Convex renders all documentation pages as clean, raw markdown by appending `.md` to the URL. When designing schemas, implementing advanced database features, or handling edge cases, fetch the live topic markdown via HTTP GET:
- Indexes & compound queries: `https://docs.convex.dev/database/reading-data/indexes.md`
- Svelte client integration: `https://docs.convex.dev/client/svelte/overview.md`
- File storage: `https://docs.convex.dev/file-storage.md`
- Text search: `https://docs.convex.dev/text-search.md`
- Scheduled crons: `https://docs.convex.dev/scheduling/cron-jobs.md`
- Best practices: `https://docs.convex.dev/understanding/best-practices.md`

## Core Concepts & `convex-svelte@0.15.1` API

1. **Reactive Backend**: Convex automatically syncs query results to the browser over WebSocket connections.
2. **Universal SSR & Hydration Singleton (`initConvex` in `src/hooks.ts`)**:
   - SvelteKit `transport` serializes preloaded query data from server SSR to client hydration, paired with `initConvex(PUBLIC_CONVEX_URL)` for universal client initialization.
   - Export `transport` in `src/hooks.ts`:
     ```ts
     // src/hooks.ts
     import { PUBLIC_CONVEX_URL } from '$env/static/public';
     import {
       decodeConvexLoad,
       decodeConvexLoadPaginated,
       encodeConvexLoad,
       encodeConvexLoadPaginated,
       initConvex,
     } from 'convex-svelte/sveltekit';

     initConvex(PUBLIC_CONVEX_URL);

     export const transport = {
       ConvexLoadResult: {
         encode: encodeConvexLoad,
         decode: decodeConvexLoad,
       },
       ConvexLoadPaginatedResult: {
         encode: encodeConvexLoadPaginated,
         decode: decodeConvexLoadPaginated,
       },
     };
     ```
3. **Component Context Binding (`setupConvex` in `+layout.svelte`)**:
   - `setupConvex(PUBLIC_CONVEX_URL)` binds the client to Svelte component context (`setContext`).
   - Must be called in the root layout `<script lang="ts">`:
     ```svelte
     <script lang="ts">
       import { setupConvex } from 'convex-svelte';
       import { PUBLIC_CONVEX_URL } from '$env/static/public';

       setupConvex(PUBLIC_CONVEX_URL);
     </script>
     ```
4. **Reactive Queries (`useQuery` with Svelte 5 Runes)**:
   - `useQuery(api.module.fn, args)` subscribes to Convex queries and returns a **reactive object** (powered by Svelte 5 runes):
     * `query.data`: Query result, or `undefined` while loading.
     * `query.isLoading`: `boolean`, `true` while the initial query is pending.
     * `query.error`: Error thrown by the query, or `undefined`.
     * `query.isStale`: `boolean`, `true` when cached data is being refreshed in the background.
   - **NOT a Svelte Store**: Never prefix queries with `$` (do **NOT** use `$query.data` or `$tasks.isLoading`). Access properties directly on the returned object (e.g. `tasks.data`, `tasks.isLoading`).
   - **Reactive Arguments & Conditional Skipping**:
     * Pass a reactive getter function `() => args` to dynamically re-execute queries when reactive dependencies change.
     * Pass `'skip'` (or return `'skip'` from the getter) to conditionally disable the query (e.g. when unauthenticated):
       ```ts
       const tasks = useQuery(api.tasks.list, () => (auth.isAuthenticated ? {} : 'skip'));
       ```
5. **Universal SSR Prefetching (`convexLoad`)**:
   - `convexLoad(api.module.fn, args, { fetch })` executes inside universal load functions (`+page.ts` / `+layout.ts`) using SvelteKit's universal `fetch`.
   - Pre-populates the query cache on the server, eliminating client-side loading spinners and layout shift during initial page load.
   - Paired with `withServerConvexToken` and `convexLoadHydration` in `src/hooks.server.ts` to forward auth tokens and inject hydration scripts into SSR HTML.
   - Supports `'skip'` when unauthenticated:
     ```ts
     // src/routes/+page.ts
     export const load: PageLoad = async ({ fetch, parent }) => {
       const { isAuthenticated } = await parent();
       return {
         tasks: await convexLoad(api.tasks.list, isAuthenticated ? {} : 'skip', { fetch }),
       };
     };
     ```
6. **Mutations (`useMutation`)**:
   - `useMutation(api.module.fn)`: Returns an async function that invokes a backend mutation.
7. **Auth Provider Configuration (`setupAuth` & `useAuth`)**:
   - `setupAuth(() => ({ isLoading, isAuthenticated, fetchAccessToken }), { initialState })` coordinates authentication state synchronization inside `ConvexAuth.svelte`.
   - `useAuth()` returns a reactive object `{ isLoading, isAuthenticated }` reflecting whether Convex itself has confirmed and verified the auth token with the backend (distinct from client Better Auth session state exposed via `useAuthSession()`).
8. **Better Auth JWT Verification (`@convex-dev/better-auth`)**:
   - `convex/convex.config.ts` registers `betterAuth`.
   - `convex/auth.config.ts` delegates provider config to `getAuthConfigProvider()`.
   - `convex/http.ts` registers `/api/auth/*` routes via `authComponent.registerRoutes(http, createAuth)`.
   - In mutations/queries, identify the user with:
     ```ts
     const identity = await ctx.auth.getUserIdentity();
     if (!identity) throw new Error('Unauthenticated');
     const userId = identity.subject;
     ```

## 4. Defense-in-Depth Authorization

Never rely exclusively on client-side routing or conditional UI rendering for security. Every Convex query and mutation must independently authenticate the caller:

1. **Authenticate the caller**: Check `await ctx.auth.getUserIdentity()`.
2. **Verify resource ownership**: When mutating or deleting an existing document, look up the document and verify `doc.userId === identity.subject`.
   ```ts
   export const remove = mutation({
     args: { id: v.id('tasks') },
     handler: async (ctx, args) => {
       const identity = await ctx.auth.getUserIdentity();
       if (!identity) throw new Error('Unauthenticated');

       const task = await ctx.db.get(args.id);
       if (!task || task.userId !== identity.subject) {
         throw new Error('Not authorized to delete this task');
       }

       await ctx.db.delete(args.id);
     },
   });
   ```

## 5. Compound Indexing for Filtered Queries

In-memory filtering (`q.filter(...)` or Array `.filter()`) wastes database bandwidth and compute. Define compound indexes in `convex/schema.ts` for common multi-field predicates:

```ts
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export default defineSchema({
  tasks: defineTable({
    text: v.string(),
    isCompleted: v.boolean(),
    userId: v.string(),
  })
    .index('by_user', ['userId'])
    .index('by_user_completed', ['userId', 'isCompleted']),
});
```

Query with index bounds:
```ts
export const listCompleted = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    return await ctx.db
      .query('tasks')
      .withIndex('by_user_completed', (q) =>
        q.eq('userId', identity.subject).eq('isCompleted', true)
      )
      .order('desc')
      .collect();
  },
});
```

## 6. End-to-End Better Auth Bridge Architecture (`convex-svelte@0.15.1`)

In `convex-svelte@0.15.1`, synchronizing Better Auth and Convex across both SSR and client hydration uses our first-party wrapper (zero community Svelte auth wrapper packages):

### Architecture Overview

1. **`convex/convex.config.ts`, `convex/auth.config.ts`, `convex/auth.ts`, `convex/email.ts`, `convex/http.ts`**: Mount the Better Auth component with a 90-day sliding session (`expiresIn: 60 * 60 * 24 * 90`, `updateAge: 60 * 60 * 24`) and Resend email helper (with dev console fallback).
2. **`src/routes/api/auth/[...all]/+server.ts` & `src/lib/server/auth.ts`**: Proxy `/api/auth/*` first-party to `PUBLIC_CONVEX_SITE_URL` and resolve SSR tokens with two zero-network fast paths (anonymous visitors and unexpired `convex_jwt` cookie).
3. **`src/hooks.ts`**: Universal hook registering `transport` via `initConvex` for universal SSR/hydration data serialization.
4. **`src/hooks.server.ts`**: Sequences `convexAuth` (short-circuiting `/api/auth`, calling `getServerAuth`, populating `event.locals`, wrapping downstream execution in `withServerConvexToken`, appending refreshed cookies) and `convexLoadHydration`.
5. **`src/routes/+layout.server.ts`**: Returns `{ isAuthenticated, initialToken, initialUser }` from `locals`.
6. **`src/lib/components/ConvexAuth.svelte`**: Subscribes to `authClient.useSession()` in the browser, caches JWTs per `sessionId`, wires `setupAuth()` with `initialState`, exposes `useAuthSession()` context, calls `invalidateAll()` on sign-in/sign-out transitions, and hosts `<AuthDialog />`.
7. **`src/routes/+page.ts` & `+page.svelte`**: SSR prefetching with `convexLoad` (or `'skip'` when unauthenticated) and consuming reactive `tasks.isLoading` / `tasks.data` without Svelte store `$` prefixes.

See [`better-auth-and-resend.md`](better-auth-and-resend.md) for full details and copy-pasteable template locations (`templates/convex-*.ts`, `templates/auth-*.ts`, `templates/ConvexAuth.svelte`).

### SSR Loader & Page Consumption (`src/routes/+page.ts` & `src/routes/+page.svelte`)

Universal route loader (`src/routes/+page.ts`):
```ts
import { api } from '$convex/_generated/api';
import { convexLoad } from 'convex-svelte/sveltekit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, parent }) => {
  const { isAuthenticated } = await parent();
  return {
    tasks: await convexLoad(
      api.tasks.list,
      isAuthenticated ? {} : 'skip',
      { fetch },
    ),
  };
};
```

Page component consuming preloaded SSR data (`src/routes/+page.svelte`):
```svelte
<script lang="ts">
import { useAuthSession } from '$lib/auth/context.svelte';
import { useAuth } from 'convex-svelte';
import type { PageData } from './$types';

const { data }: { data: PageData } = $props();
const session = useAuthSession();
const auth = useAuth();
const tasks = $derived(data.tasks);
</script>

{#if !session.isAuthenticated}
  <button type="button" onclick={() => session.openAuthDialog('sign-in')}>Sign In</button>
{:else if auth.isLoading}
  <p>Authenticating...</p>
{:else if tasks.isLoading}
  <p>Loading tasks...</p>
{:else if tasks.error}
  <p class="text-destructive">Error: {tasks.error.toString()}</p>
{:else if tasks.data}
  <ul>
    {#each tasks.data as task (task._id)}
      <li>{task.text}</li>
    {/each}
  </ul>
{/if}
```

### Client-Only Query Component (`useQuery`)

When prefetching during SSR is not required (e.g. in client-only dialogs, modals, or secondary views), use `useQuery`:

```svelte
<script lang="ts">
  import { api } from '$convex/_generated/api';
  import { useAuth, useQuery } from 'convex-svelte';

  const auth = useAuth();
  const tasks = useQuery(api.tasks.list, () => (auth.isAuthenticated ? {} : 'skip'));
</script>
```

---

## 7. Troubleshooting & Common Pitfalls

| Issue / Error | Root Cause | Resolution |
| :--- | :--- | :--- |
| `Unsupported engine: package "convex@1.49.x" wanted node ">=22"` | Node 20 dropped upstream | Set `node = "22"` in `.mise.toml`, `"engines": { "node": ">=22" }` in `package.json`, and Node `22.x` on Vercel |
| `useAuthSession()` / `useAuth()` context error | Called in root `+layout.svelte` `<script>` | Call inside a descendant component rendered inside `<ConvexAuth>` |
| `$tasks.isLoading` / `$query.data` error | Store syntax used on rune objects | Access properties directly without `$`: `tasks.isLoading`, `tasks.data`, `tasks.error` |
| Manual `client.setAuth()` conflicts | Bypasses `setupAuth()` lifecycle | Delegate auth bridging to `src/lib/components/ConvexAuth.svelte` using `setupAuth()` |
| Missing `$convex` alias | Cannot resolve `$convex/_generated/api` | Configure `alias: { $convex: 'convex' }` in `svelte.config.js` |
| Convex `Unauthenticated` or `403 Invalid Origin` | Missing `BETTER_AUTH_SECRET`, `SITE_URL`, `TRUSTED_ORIGINS`, or wrong `PUBLIC_CONVEX_SITE_URL` | Verify `PUBLIC_CONVEX_SITE_URL` ends in `.convex.site` and run `pnpm convex env set SITE_URL <exact-origin>` |
| Unauthenticated flashes or missing SSR hydration | Wrong hook sequence or missing `withServerConvexToken` | Sequence `sequence(convexAuth, convexLoadHydration)` in `src/hooks.server.ts`, export `transport` in `src/hooks.ts`, and pass `{ fetch }` to `convexLoad` |
