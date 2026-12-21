<script lang="ts">
import type { AuthDialogMode } from '$lib/auth/context.svelte';
import AuthForm from '$lib/components/AuthForm.svelte';

let {
  open = $bindable(false),
  mode = 'sign-in',
}: {
  open?: boolean;
  mode?: AuthDialogMode;
} = $props();

function closeDialog() {
  open = false;
}

function handleKeydown(event: KeyboardEvent) {
  if (open && event.key === 'Escape') {
    closeDialog();
  }
}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <button
      type="button"
      aria-label="Close dialog"
      tabindex="-1"
      onclick={closeDialog}
      class="fixed inset-0 bg-background/80 backdrop-blur-sm cursor-default"
    ></button>

    <div
      role="dialog"
      aria-modal="true"
      aria-label="Authentication"
      class="relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg"
    >
      <button
        type="button"
        aria-label="Close"
        onclick={closeDialog}
        class="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
      >
        <span aria-hidden="true" class="text-lg leading-none">&times;</span>
      </button>

      <AuthForm initialMode={mode} onSuccess={closeDialog} />
    </div>
  </div>
{/if}
