import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

interface AuthUserResponse {
  user?: {
    id?: string;
    email?: string;
    name?: string;
  };
}

/**
 * Parses simple KEY=VALUE or KEY="VALUE" format from .env files without external dependencies.
 */
function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf-8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getDefaultUrl(): string {
  let projectName = 'app';
  try {
    const pkgPath = path.resolve('package.json');
    if (existsSync(pkgPath)) {
      projectName = JSON.parse(readFileSync(pkgPath, 'utf-8')).name || 'app';
    }
  } catch {}

  const raw =
    process.env.PLAYWRIGHT_TEST_BASE_URL ||
    process.env.PORTLESS_URL ||
    (process.env.LOCAL_DOMAIN
      ? `https://${process.env.LOCAL_DOMAIN}`
      : `https://${projectName}.localhost`);
  return raw.replace(/\/+$/, '');
}

/**
 * Signs in (or registers) a test user against the app's Better Auth endpoints
 * via Playwright's APIRequestContext (ignoring Portless's local CA cert) and
 * optionally saves the authenticated storageState JSON.
 */
export async function setupTestUser(
  options: {
    url?: string;
    email?: string;
    password?: string;
    name?: string;
    saveSession?: boolean;
    sessionPath?: string;
  } = {},
) {
  loadEnvFile(path.resolve('.env.local'));
  loadEnvFile(path.resolve('.env'));

  const {
    url = getDefaultUrl(),
    email = 'test-agent@example.com',
    password = 'TestPassword123!',
    name = 'Test Agent',
    saveSession = false,
    sessionPath = path.resolve('playwright/.auth/user.json'),
  } = options;

  const baseUrl = url.replace(/\/+$/, '');
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const headers = { origin: baseUrl };

    console.log(`Checking if test user '${email}' can sign in at ${baseUrl}...`);
    let authRes = await context.request.post(`${baseUrl}/api/auth/sign-in/email`, {
      headers,
      data: { email, password },
    });

    if (!authRes.ok()) {
      console.log(`Creating test user '${email}' via /api/auth/sign-up/email...`);
      authRes = await context.request.post(`${baseUrl}/api/auth/sign-up/email`, {
        headers,
        data: { email, password, name },
      });
    }

    if (!authRes.ok()) {
      const errText = await authRes.text();
      console.error(`Failed to sign in or register test user: ${authRes.status()} ${errText}`);
      process.exit(1);
    }

    const authBody = (await authRes.json()) as AuthUserResponse;
    const userId = authBody.user?.id ?? 'unknown';

    // Hit get-session so Better Auth's Convex plugin also sets the `convex_jwt` cookie.
    const sessionRes = await context.request.get(`${baseUrl}/api/auth/get-session`, {
      headers,
    });
    if (!sessionRes.ok()) {
      console.warn(`Warning: /api/auth/get-session returned ${sessionRes.status()}.`);
    }

    if (saveSession) {
      const stateDir = path.dirname(path.resolve(sessionPath));
      if (!existsSync(stateDir)) mkdirSync(stateDir, { recursive: true });
      await context.storageState({ path: sessionPath });
    }

    console.log('\n============================================================');
    console.log('Test User Ready!');
    console.log(`   User ID  : ${userId}`);
    console.log(`   Email    : ${email}`);
    console.log(`   Password : ${password}`);
    console.log(`   Sign-In  : ${baseUrl}/sign-in`);
    if (saveSession) {
      console.log(`   Session  : ${sessionPath}`);
      console.log("   Usage    : use: { storageState: 'playwright/.auth/user.json' }");
    }
    console.log('============================================================\n');

    return {
      userId,
      email,
      password,
      signInUrl: `${baseUrl}/sign-in`,
      sessionPath: saveSession ? sessionPath : undefined,
    };
  } finally {
    await browser.close();
  }
}

// Direct execution via CLI: node scripts/create-test-user.ts [--save-session]
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const saveSession = args.includes('--save-session') || args.includes('-s');
  setupTestUser({ saveSession }).catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}
