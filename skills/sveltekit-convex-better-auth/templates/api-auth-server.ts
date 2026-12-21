import { proxyAuthRequest } from '$lib/server/auth';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ request }) => proxyAuthRequest(request);
export const POST: RequestHandler = ({ request }) => proxyAuthRequest(request);
