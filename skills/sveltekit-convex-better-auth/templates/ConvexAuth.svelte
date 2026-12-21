<script lang="ts">
import { browser } from '$app/environment';
import { invalidateAll } from '$app/navigation';
import { type AuthSession, authClient } from '$lib/auth/client';
import {
  type AuthDialogMode,
  type InitialAuthUser,
  setAuthSessionContext,
} from '$lib/auth/context.svelte';
import AuthDialog from '$lib/components/AuthDialog.svelte';
import { type SetupAuthOptions, setupAuth } from 'convex-svelte';
import { type Snippet, onDestroy, untrack } from 'svelte';

interface CachedTokenEntry {
  sessionId: string | undefined;
  token: string;
}

interface PendingTokenEntry {
  sessionId: string | undefined;
  promise: Promise<string | null>;
}

const {
  children,
  initialToken = null,
  initialUser = null,
  initialState,
}: {
  children?: Snippet;
  initialToken?: string | null;
  initialUser?: InitialAuthUser | null;
  initialState?: SetupAuthOptions['initialState'];
} = $props();

function getTokenSessionId(token: string): string | undefined {
  try {
    const segment = token.split('.')[1];
    if (!segment) return undefined;
    const base64 = segment.replaceAll('-', '+').replaceAll('_', '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as { sessionId?: unknown };
    return typeof parsed.sessionId === 'string' ? parsed.sessionId : undefined;
  } catch {
    return undefined;
  }
}

const seededToken = untrack<CachedTokenEntry | null>(() =>
  initialToken
    ? {
        sessionId: getTokenSessionId(initialToken),
        token: initialToken,
      }
    : null,
);

let ssrToken = $state<CachedTokenEntry | null>(seededToken);
let sessionData = $state<AuthSession | null>(null);
let isSessionPending = $state(true);
let sessionError = $state<Error | null>(null);
let authDialogOpen = $state(false);
let authDialogMode = $state<AuthDialogMode>('sign-in');

// Per-session token cache so tokens are never reused across account switches.
let cachedToken: CachedTokenEntry | null = seededToken;
let pendingToken: PendingTokenEntry | null = null;

if (browser) {
  const sessionStore = authClient.useSession();
  const unsubscribe = sessionStore.subscribe((snapshot) => {
    const nextSession = snapshot.data ?? null;
    const nextSessionId = nextSession?.session?.id;

    sessionData = nextSession;
    isSessionPending = snapshot.isPending;
    sessionError = snapshot.error ? new Error(snapshot.error.message || 'Auth session error') : null;

    if (!snapshot.isPending) {
      ssrToken = null;
      if (cachedToken && cachedToken.sessionId !== nextSessionId) {
        cachedToken = null;
      }
      if (pendingToken && pendingToken.sessionId !== nextSessionId) {
        pendingToken = null;
      }
    }
  });

  onDestroy(unsubscribe);
}

const isSsrTokenActive = $derived(isSessionPending && ssrToken !== null);
const isAuthenticated = $derived(Boolean(sessionData?.session) || isSsrTokenActive);
const currentSessionId = $derived(
  isSsrTokenActive ? ssrToken?.sessionId : sessionData?.session?.id,
);
const currentUser = $derived(sessionData?.user ?? (isSsrTokenActive ? initialUser : null));

const fetchAccessToken = async ({ forceRefreshToken }: { forceRefreshToken: boolean }) => {
  const sessionId = untrack(() => currentSessionId);

  if (!forceRefreshToken) {
    if (pendingToken && pendingToken.sessionId === sessionId) {
      return pendingToken.promise;
    }
    if (cachedToken && cachedToken.sessionId === sessionId) {
      return cachedToken.token;
    }
  }

  const promise = authClient.convex
    .token({ fetchOptions: { throw: false } })
    .then(({ data }) => data?.token ?? null)
    .catch(() => null)
    .then((token) => {
      if (pendingToken?.promise === promise) {
        pendingToken = null;
      }
      if (token) {
        cachedToken = { sessionId, token };
      } else if (cachedToken && cachedToken.sessionId === sessionId) {
        cachedToken = null;
      }
      return token;
    });

  pendingToken = { sessionId, promise };
  return promise;
};

setupAuth(
  () => ({
    isLoading: isSessionPending && !isAuthenticated,
    isAuthenticated,
    fetchAccessToken,
  }),
  untrack(() => (initialState ? { initialState } : undefined)),
);

function openAuthDialog(mode: AuthDialogMode = 'sign-in') {
  authDialogMode = mode;
  authDialogOpen = true;
}

function closeAuthDialog() {
  authDialogOpen = false;
}

setAuthSessionContext({
  get isPending() {
    return isSessionPending && !isSsrTokenActive;
  },
  get isAuthenticated() {
    return isAuthenticated;
  },
  get user() {
    return currentUser;
  },
  get session() {
    return sessionData?.session ?? null;
  },
  get error() {
    return sessionError;
  },
  openAuthDialog,
  closeAuthDialog,
});

let previousSignedIn: boolean | undefined = untrack(() => initialState?.isAuthenticated);

$effect(() => {
  if (isSessionPending) return;

  const signedInNow = isAuthenticated;
  if (previousSignedIn === undefined) {
    previousSignedIn = signedInNow;
  } else if (signedInNow !== previousSignedIn) {
    previousSignedIn = signedInNow;
    void invalidateAll();
  }
});
</script>

{@render children?.()}
<AuthDialog bind:open={authDialogOpen} mode={authDialogMode} />
