<script lang="ts">
import { invalidateAll } from '$app/navigation';
import { authClient } from '$lib/auth/client';
import { useAuthSession } from '$lib/auth/context.svelte';

const session = useAuthSession();

let menuOpen = $state(false);
let isSigningOut = $state(false);
let menuContainer = $state<HTMLDivElement | null>(null);

const initials = $derived.by(() => {
  const source = session.user?.name?.trim() || session.user?.email?.trim() || '?';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
});

async function handleSignOut() {
  if (isSigningOut) return;
  isSigningOut = true;
  try {
    await authClient.signOut();
    menuOpen = false;
    await invalidateAll();
  } finally {
    isSigningOut = false;
  }
}

function handleWindowClick(event: MouseEvent) {
  if (menuOpen && menuContainer && !menuContainer.contains(event.target as Node)) {
    menuOpen = false;
  }
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (menuOpen && event.key === 'Escape') {
    menuOpen = false;
  }
}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

{#if !session.isAuthenticated}
  <button
    type="button"
    onclick={() => session.openAuthDialog('sign-in')}
    class="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
  >
    Sign In
  </button>
{:else}
  <div class="relative" bind:this={menuContainer}>
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={menuOpen}
      aria-label="Account menu"
      onclick={() => {
        menuOpen = !menuOpen;
      }}
      class="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary text-xs font-semibold text-secondary-foreground transition-colors hover:bg-accent cursor-pointer"
    >
      {initials}
    </button>

    {#if menuOpen}
      <div
        role="menu"
        class="absolute right-0 mt-2 w-60 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-md z-50"
      >
        <div class="border-b border-border px-2.5 py-2 mb-1">
          <p class="truncate text-sm font-semibold text-foreground">
            {session.user?.name || 'Account'}
          </p>
          {#if session.user?.email}
            <p class="truncate text-xs text-muted-foreground">{session.user.email}</p>
          {/if}
        </div>
        <button
          type="button"
          role="menuitem"
          disabled={isSigningOut}
          onclick={handleSignOut}
          class="flex w-full items-center rounded-md px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-muted disabled:opacity-50 cursor-pointer"
        >
          {isSigningOut ? 'Signing out...' : 'Sign Out'}
        </button>
      </div>
    {/if}
  </div>
{/if}
