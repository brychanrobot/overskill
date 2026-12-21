import type { InitialAuthUser } from '$lib/auth/context.svelte';

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
  namespace App {
    interface Locals {
      token: string | undefined;
      isAuthenticated: boolean;
      user: InitialAuthUser | null;
    }
  }
}

export {};
