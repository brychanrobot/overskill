import { getContext, setContext } from 'svelte';
import type { AuthSession, AuthUser } from './client';

export interface InitialAuthUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

export type AuthDialogMode = 'sign-in' | 'sign-up' | 'forgot-password';

export interface AuthSessionContext {
  readonly isPending: boolean;
  readonly isAuthenticated: boolean;
  readonly user: AuthUser | InitialAuthUser | null;
  readonly session: AuthSession['session'] | null;
  readonly error: Error | null;
  openAuthDialog: (mode?: AuthDialogMode) => void;
  closeAuthDialog: () => void;
}

const AUTH_SESSION_CONTEXT_KEY = Symbol('auth-session-context');

export function setAuthSessionContext(context: AuthSessionContext): void {
  setContext(AUTH_SESSION_CONTEXT_KEY, context);
}

export function useAuthSession(): AuthSessionContext {
  const context = getContext<AuthSessionContext | undefined>(AUTH_SESSION_CONTEXT_KEY);
  if (!context) {
    throw new Error(
      'useAuthSession() must be called inside a component rendered under <ConvexAuth>.',
    );
  }
  return context;
}
