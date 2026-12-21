import { getServerAuth } from '$lib/server/auth';
import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { withServerConvexToken } from 'convex-svelte/sveltekit/server';
import { convexLoadHydration } from 'convex-svelte/sveltekit/server/hydration';

const convexAuth: Handle = async ({ event, resolve }) => {
  if (event.url.pathname.startsWith('/api/auth')) {
    event.locals.token = undefined;
    event.locals.isAuthenticated = false;
    event.locals.user = null;
    return resolve(event);
  }

  const { token, user, setCookies } = await getServerAuth(event.request);
  event.locals.token = token;
  event.locals.isAuthenticated = Boolean(token);
  event.locals.user = user;

  const response = await withServerConvexToken(token, () => resolve(event));
  for (const cookie of setCookies) {
    response.headers.append('set-cookie', cookie);
  }
  return response;
};

export const handle: Handle = sequence(convexAuth, convexLoadHydration);
