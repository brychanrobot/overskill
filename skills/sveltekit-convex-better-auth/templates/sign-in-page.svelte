<script lang="ts">
import { goto } from '$app/navigation';
import { useAuthSession } from '$lib/auth/context.svelte';
import AuthForm from '$lib/components/AuthForm.svelte';

const session = useAuthSession();
</script>

<div class="mx-auto my-12 max-w-md rounded-xl border border-border bg-card p-6 md:p-8 text-card-foreground shadow-sm">
  {#if session.isAuthenticated}
    <div class="space-y-4 text-center">
      <h1 class="text-2xl font-bold tracking-tight">You are signed in</h1>
      <p class="text-sm text-muted-foreground">
        Signed in as <span class="font-medium text-foreground">{session.user?.email}</span>.
      </p>
      <a
        href="/"
        class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Go to Home
      </a>
    </div>
  {:else}
    <AuthForm onSuccess={() => void goto('/')} />
  {/if}
</div>
