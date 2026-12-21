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
  <div class="min-h-screen flex flex-col bg-background text-foreground">
    <header class="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div class="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" class="flex items-center gap-2 font-bold text-lg tracking-tight hover:opacity-90 transition-opacity">
          <span class="text-xl">⚡</span>
          <span>SvelteKit + Convex</span>
        </a>
        <nav class="flex items-center gap-3">
          <UserMenu />
        </nav>
      </div>
    </header>

    <main class="flex-1 max-w-5xl w-full mx-auto px-4 py-8">
      {@render children?.()}
    </main>

    <footer class="border-t border-border/40 py-6 text-center text-sm text-muted-foreground">
      <p>Built with SvelteKit, Convex, Better Auth & Tailwind CSS</p>
    </footer>
  </div>
</ConvexAuth>
