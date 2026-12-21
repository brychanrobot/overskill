<script lang="ts">
import { page } from '$app/state';
import { authClient } from '$lib/auth/client';

const token = $derived(page.url.searchParams.get('token'));
const tokenError = $derived(page.url.searchParams.get('error'));

let newPassword = $state('');
let confirmPassword = $state('');
let isSubmitting = $state(false);
let errorMessage = $state<string | null>(null);
let isResetComplete = $state(false);

async function handleSubmit(event: SubmitEvent) {
  event.preventDefault();
  if (!token || isSubmitting) return;

  errorMessage = null;
  if (newPassword !== confirmPassword) {
    errorMessage = 'Passwords do not match.';
    return;
  }

  isSubmitting = true;
  try {
    const result = await authClient.resetPassword({
      newPassword,
      token,
    });
    if (result.error) {
      errorMessage = result.error.message || 'Could not reset password. The link may have expired.';
      return;
    }
    isResetComplete = true;
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  } finally {
    isSubmitting = false;
  }
}
</script>

<div class="mx-auto my-12 max-w-md rounded-xl border border-border bg-card p-6 md:p-8 text-card-foreground shadow-sm space-y-5">
  <div class="space-y-1.5">
    <h1 class="text-xl font-bold tracking-tight">Choose a new password</h1>
    <p class="text-sm text-muted-foreground">Enter a strong password of at least 8 characters.</p>
  </div>

  {#if isResetComplete}
    <div class="rounded-md border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-foreground">
      Your password has been updated. You can now sign in with your new password.
    </div>
    <a
      href="/sign-in"
      class="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
    >
      Back to Sign In
    </a>
  {:else if tokenError || !token}
    <div
      role="alert"
      class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {tokenError === 'INVALID_TOKEN'
        ? 'This password reset link is invalid or has expired.'
        : 'Missing password reset token. Please request a new reset link.'}
    </div>
    <a
      href="/sign-in"
      class="inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
    >
      Back to Sign In
    </a>
  {:else}
    {#if errorMessage}
      <div
        role="alert"
        class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
      >
        {errorMessage}
      </div>
    {/if}

    <form onsubmit={handleSubmit} class="space-y-4">
      <div class="space-y-1.5">
        <label for="reset-new-password" class="text-sm font-medium text-foreground">
          New password
        </label>
        <input
          id="reset-new-password"
          type="password"
          bind:value={newPassword}
          required
          minlength={8}
          autocomplete="new-password"
          placeholder="At least 8 characters"
          disabled={isSubmitting}
          class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <div class="space-y-1.5">
        <label for="reset-confirm-password" class="text-sm font-medium text-foreground">
          Confirm new password
        </label>
        <input
          id="reset-confirm-password"
          type="password"
          bind:value={confirmPassword}
          required
          minlength={8}
          autocomplete="new-password"
          placeholder="Re-enter your password"
          disabled={isSubmitting}
          class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        class="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      >
        {isSubmitting ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  {/if}
</div>
