import { type GenericCtx, createClient } from '@convex-dev/better-auth';
import { convex } from '@convex-dev/better-auth/plugins';
import { betterAuth } from 'better-auth/minimal';
import { components } from './_generated/api';
import type { DataModel } from './_generated/dataModel';
import { query } from './_generated/server';
import authConfig from './auth.config';
import { sendResetPasswordEmail, sendVerificationEmail } from './email';

const NINETY_DAYS_SECONDS = 60 * 60 * 24 * 90;
const ONE_DAY_SECONDS = 60 * 60 * 24;

export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:5173';
  const extraTrustedOrigins = (process.env.TRUSTED_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const requireEmailVerification = process.env.REQUIRE_EMAIL_VERIFICATION === 'true';

  return betterAuth({
    baseURL: siteUrl,
    trustedOrigins: [siteUrl, ...extraTrustedOrigins],
    database: authComponent.adapter(ctx),
    // 90-day sliding session (refreshed whenever active after 24 hours).
    // Do NOT enable session.cookieCache: unsupported by @convex-dev/better-auth.
    session: {
      expiresIn: NINETY_DAYS_SECONDS,
      updateAge: ONE_DAY_SECONDS,
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification,
      sendResetPassword: async ({ user, url }) => {
        await sendResetPasswordEmail({
          to: user.email,
          name: user.name,
          url,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: requireEmailVerification,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendVerificationEmail({
          to: user.email,
          name: user.name,
          url,
        });
      },
    },
    plugins: [convex({ authConfig })],
  });
};

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return authComponent.safeGetAuthUser(ctx);
  },
});
