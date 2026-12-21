import { PUBLIC_CONVEX_SITE_URL } from '$env/static/public';
import type { InitialAuthUser } from '$lib/auth/context.svelte';
import { getSessionCookie } from 'better-auth/cookies';

// Keep hardcoded so SvelteKit server bundles never pull in `@convex-dev/better-auth/plugins`.
const CONVEX_JWT_COOKIE_NAME = 'convex_jwt';
const JWT_EXPIRY_SKEW_SECONDS = 60;

export interface ServerAuthResult {
  token: string | undefined;
  user: InitialAuthUser | null;
  setCookies: string[];
}

function getConvexSiteUrl(): string {
  const siteUrl = PUBLIC_CONVEX_SITE_URL?.trim();
  if (!siteUrl) {
    throw new Error(
      'PUBLIC_CONVEX_SITE_URL is not set. Add your https://<deployment>.convex.site URL to .env.local.',
    );
  }
  if (siteUrl.endsWith('.convex.cloud')) {
    throw new Error(
      `PUBLIC_CONVEX_SITE_URL must be your .convex.site URL (not .convex.cloud). Received: ${siteUrl}`,
    );
  }
  return siteUrl.replace(/\/+$/, '');
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const segment = token.split('.')[1];
    if (!segment) return null;
    const base64 = segment.replaceAll('-', '+').replaceAll('_', '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function extractInitialUser(token: string | undefined): InitialAuthUser | null {
  if (!token) return null;
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  const id = payload.sub;
  const email = payload.email;
  if (typeof id !== 'string' || typeof email !== 'string') {
    return null;
  }

  return {
    id,
    email,
    name: typeof payload.name === 'string' ? payload.name : email,
    emailVerified: Boolean(payload.emailVerified),
  };
}

export async function proxyAuthRequest(request: Request): Promise<Response> {
  const siteUrl = getConvexSiteUrl();
  const requestUrl = new URL(request.url);
  const targetUrl = `${siteUrl}${requestUrl.pathname}${requestUrl.search}`;

  const headers = new Headers(request.headers);
  // Strip hop-by-hop headers; undici rejects outbound `transfer-encoding: chunked`.
  headers.delete('transfer-encoding');
  headers.delete('content-length');
  headers.delete('connection');
  headers.delete('x-forwarded-host');
  headers.delete('x-forwarded-proto');
  headers.set('accept-encoding', 'identity');
  headers.set('host', new URL(siteUrl).host);
  headers.set('x-better-auth-forwarded-host', requestUrl.host);
  headers.set('x-better-auth-forwarded-proto', requestUrl.protocol.replace(/:$/, ''));

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: 'manual',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) {
      init.body = body;
    }
  }

  const upstream = await fetch(targetUrl, init);
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');
  responseHeaders.delete('transfer-encoding');

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export async function getServerAuth(request: Request): Promise<ServerAuthResult> {
  // Fast path 1: anonymous visitor (no session cookie -> zero network requests).
  if (!getSessionCookie(request.headers)) {
    return { token: undefined, user: null, setCookies: [] };
  }

  // Fast path 2: valid cached Convex JWT cookie (zero network requests).
  const cachedJwt = getSessionCookie(request.headers, {
    cookieName: CONVEX_JWT_COOKIE_NAME,
  });
  if (cachedJwt) {
    const payload = decodeJwtPayload(cachedJwt);
    const exp = payload?.exp;
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof exp === 'number' && nowSeconds < exp - JWT_EXPIRY_SKEW_SECONDS) {
      return {
        token: cachedJwt,
        user: extractInitialUser(cachedJwt),
        setCookies: [],
      };
    }
  }

  // Slow path: mint a fresh Convex JWT from the active session cookie.
  try {
    const siteUrl = getConvexSiteUrl();
    const requestUrl = new URL(request.url);
    const headers = new Headers();
    const cookie = request.headers.get('cookie');
    const userAgent = request.headers.get('user-agent');
    if (cookie) headers.set('cookie', cookie);
    if (userAgent) headers.set('user-agent', userAgent);
    headers.set('accept-encoding', 'identity');
    headers.set('host', new URL(siteUrl).host);
    headers.set('x-better-auth-forwarded-host', requestUrl.host);
    headers.set('x-better-auth-forwarded-proto', requestUrl.protocol.replace(/:$/, ''));

    const response = await fetch(`${siteUrl}/api/auth/convex/token`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      return { token: undefined, user: null, setCookies: [] };
    }

    const data = (await response.json()) as { token?: string };
    const token = typeof data.token === 'string' && data.token.length > 0 ? data.token : undefined;
    const setCookies = response.headers.getSetCookie?.() ?? [];

    return {
      token,
      user: extractInitialUser(token),
      setCookies,
    };
  } catch {
    return { token: undefined, user: null, setCookies: [] };
  }
}
