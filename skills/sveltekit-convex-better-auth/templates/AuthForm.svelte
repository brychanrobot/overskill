<script lang="ts">
import { authClient } from '$lib/auth/client';
import type { AuthDialogMode } from '$lib/auth/context.svelte';
import { untrack } from 'svelte';

let nextFormId = 0;

const {
  initialMode = 'sign-in',
  onSuccess,
}: {
  initialMode?: AuthDialogMode;
  onSuccess?: () => void;
} = $props();

const formId = `auth-form-${nextFormId++}`;

let mode = $state<AuthDialogMode>(untrack(() => initialMode));
let name = $state('');
let email = $state('');
let password = $state('');
let isSubmitting = $state(false);
let errorMessage = $state<string | null>(null);
let statusMessage = $state<string | null>(null);

$effect(() => {
  mode = initialMode;
  errorMessage = null;
  statusMessage = null;
});

function switchMode(nextMode: AuthDialogMode) {
  mode = nextMode;
  errorMessage = null;
  statusMessage = null;
}

const heading = $derived(
  mode === 'sign-up'
    ? 'Create your account'
    : mode === 'forgot-password'
      ? 'Reset your password'
      : 'Sign in to your account',
);

const description = $derived(
  mode === 'sign-up'
    ? 'Enter your details below to get started.'
    : mode === 'forgot-password'
      ? 'We will send a password reset link to your email address.'
      : 'Welcome back. Sign in with your email and password.',
);

async function handleSubmit(event: SubmitEvent) {
  event.preventDefault();
  if (isSubmitting) return;

  errorMessage = null;
  statusMessage = null;
  isSubmitting = true;

  try {
    if (mode === 'sign-in') {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (result.error) {
        errorMessage = result.error.message || 'Could not sign in. Please check your credentials.';
        return;
      }
      onSuccess?.();
    } else if (mode === 'sign-up') {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (result.error) {
        errorMessage = result.error.message || 'Could not create your account.';
        return;
      }
      if (!result.data?.token) {
        statusMessage =
          'Account created! Check your inbox for a verification link before signing in.';
        return;
      }
      onSuccess?.();
    } else {
      const redirectTo = `${window.location.origin}/reset-password`;
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo,
      });
      if (result.error) {
        errorMessage = result.error.message || 'Could not send password reset email.';
        return;
      }
      statusMessage =
        'If an account exists for that email, a password reset link has been sent.';
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
  } finally {
    isSubmitting = false;
  }
}
</script>

<div class="space-y-5">
  <div class="space-y-1.5">
    <h2 class="text-xl font-bold tracking-tight text-foreground">{heading}</h2>
    <p class="text-sm text-muted-foreground">{description}</p>
  </div>

  {#if errorMessage}
    <div
      role="alert"
      class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {errorMessage}
    </div>
  {/if}

  {#if statusMessage}
    <div class="rounded-md border border-primary/20 bg-primary/10 px-3 py-2 text-sm text-foreground">
      {statusMessage}
    </div>
  {/if}

  <form onsubmit={handleSubmit} class="space-y-4">
    {#if mode === 'sign-up'}
      <div class="space-y-1.5">
        <label for="{formId}-name" class="text-sm font-medium text-foreground">Name</label>
        <input
          id="{formId}-name"
          type="text"
          bind:value={name}
          required
          autocomplete="name"
          placeholder="Your name"
          disabled={isSubmitting}
          class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
    {/if}

    <div class="space-y-1.5">
      <label for="{formId}-email" class="text-sm font-medium text-foreground">Email</label>
      <input
        id="{formId}-email"
        type="email"
        bind:value={email}
        required
        autocomplete="email"
        placeholder="you@example.com"
        disabled={isSubmitting}
        class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </div>

    {#if mode !== 'forgot-password'}
      <div class="space-y-1.5">
        <div class="flex items-center justify-between">
          <label for="{formId}-password" class="text-sm font-medium text-foreground">Password</label>
          {#if mode === 'sign-in'}
            <button
              type="button"
              onclick={() => switchMode('forgot-password')}
              class="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          {/if}
        </div>
        <input
          id="{formId}-password"
          type="password"
          bind:value={password}
          required
          minlength={mode === 'sign-up' ? 8 : undefined}
          autocomplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
          placeholder={mode === 'sign-up' ? 'At least 8 characters' : 'Enter your password'}
          disabled={isSubmitting}
          class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
    {/if}

    <button
      type="submit"
      disabled={isSubmitting}
      class="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
    >
      {#if isSubmitting}
        Please wait...
      {:else if mode === 'sign-up'}
        Create Account
      {:else if mode === 'forgot-password'}
        Send Reset Link
      {:else}
        Sign In
      {/if}
    </button>
  </form>

  <div class="text-center text-sm text-muted-foreground">
    {#if mode === 'sign-in'}
      Don't have an account?
      <button
        type="button"
        onclick={() => switchMode('sign-up')}
        class="font-medium text-foreground hover:underline cursor-pointer"
      >
        Sign up
      </button>
    {:else}
      Already have an account?
      <button
        type="button"
        onclick={() => switchMode('sign-in')}
        class="font-medium text-foreground hover:underline cursor-pointer"
      >
        Sign in
      </button>
    {/if}
  </div>
</div>
