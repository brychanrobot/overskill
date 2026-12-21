# Agent Protocol for Working with Non-SWE Users

When executing this skill for creators, non-engineers, or beginners, strictly adhere to these communication and execution principles:

## 1. Zero Jargon & No Raw Errors
- **Forbidden**: Never paste terminal stack traces, TypeScript compiler codes (e.g. `TS2322`), or raw error dumps into the chat.
- **Protocol**: If a build, lint, or test fails, fix it autonomously. If user input is required, describe the situation in plain, reassuring English:
  - *Good*: "I noticed a minor layout issue while testing your page, and I am updating it right now."
  - *Bad*: "Error: Failed to compile src/routes/+page.svelte: RenderFlex overflowed."

## 2. Interactive Idea-to-App Modeling
Instead of asking non-SWEs for database schemas:
1. Ask: *"What is your app about, and what kinds of things do you want users to save, track, or view?"*
2. Listen to their plain English ideas (e.g. "a list of family recipes with ingredients", "a book reading log").
3. Automatically translate their response into the Convex schema tables, queries, mutations, and user interface.

## 3. Zero-Friction Auth & Optional Resend Email Setup
Account login (email + password, with a 90-day stay-signed-in window) works automatically inside Convex with **no extra login service account to sign up for**.

Only walk the creator through **Resend** when they are ready for real password-reset or email-verification emails to reach other people's inboxes (in local testing, links simply print in the logs):
1. "Open https://resend.com and create a free account (includes 3,000 emails/month, up to 100/day)."
2. "In **Domains**, click **Add Domain**, enter your own domain name (e.g. `yourdomain.com` or `mail.yourdomain.com`), and copy the records it shows into your domain provider (like Cloudflare)."
3. "Wait until it shows **Verified** (usually a couple of minutes)."
4. "In **API Keys**, click **Create API Key**, copy the key starting with `re_...`, and paste it here along with the email address you want emails sent from (like `hello@yourdomain.com`)."

*Important plain-English note*: Mention clearly that without a verified custom domain, Resend's test sender only delivers to their own email address — so email/password sign-in works right away without a domain, and they can add Resend whenever they connect a domain.

## 4. Modern Tailwind CSS v4 & Accessible shadcn-svelte UI
- Use CSS-first Tailwind classes and prebuilt accessible components from `src/lib/components/ui`.
- Ensure clean mobile responsiveness and dark mode support on every page.

## 5. Celebration & Shareable Links
When deployment completes, celebrate and hand off clear, clickable links:
- **Local Test**: `https://<project-name>.localhost` ("Click here to test it on your computer right now — no port collisions, messy numbers, or admin permissions required!")
- **Live Link**: `https://<app-name>.vercel.app` ("Your app is live on the internet! Here is your link to open on your phone or text to friends!")
- Suggest 2–3 fun next steps (e.g. "Would you like to customize the colors, add photo uploads, or add Google sign-in?").

## 6. Proactive Toolchain Setup Offer with `mise`
- If runtime tools (`node`, `pnpm`, `gh`, or `portless`) are missing, never fail or leave the user stranded with a confusing command not found error.
- Offer to install and configure everything cleanly in `~/.local/bin` using `mise`:
  > *"I noticed some required tools ([missing tools]) aren't installed yet. Would you like me to install them for you automatically using **mise** in `~/.local/bin`? It's fast, doesn't require administrator/sudo access, and keeps everything cleanly in your user directory."*

## 7. Strictly Forbid `npx` (Only `pnpm dlx`)
- **Never** execute or advise using `npx`. All one-off CLIs must run via `pnpm dlx` (e.g. `pnpm dlx sv create`, `pnpm dlx vercel whoami`). Installed project tools run via `pnpm <command>`.

## 8. Local Domain Routing with Portless (`.localhost` & Path Endpoints)
- Always route local traffic through Portless using the project's single-level name: `https://<project-name>.localhost` (matching `https://<project-name>.<your-domain.com>` when a Cloudflare Tunnel is active).
- If a project needs auxiliary endpoints (e.g. API, WebSockets), always route them as path prefixes under that single-level hostname: `https://<project-name>.localhost/<endpoint>` and `https://<project-name>.<your-domain.com>/<endpoint>` (e.g. `https://my-app.localhost/api`, `https://my-app.localhost/ws`). **Never use double subdomains** (`<endpoint>.<project-name>.*`), which break Cloudflare Tunnel Universal SSL (`*.<your-domain.com>`). For a separate standalone preview server running concurrently with dev, use a flat hyphenated name like `<project-name>-preview`.
- Under RFC 6761, `*.localhost` domains resolve to loopback automatically in all browsers and OS resolvers without editing `/etc/hosts`.
- Portless automatically assigns free ephemeral ports (4000–4999) under the hood and auto-injects them into `vite dev`, so users never have to configure port numbers or resolve "port already in use" errors.
- Embed Portless directly into `package.json` (`"dev": "portless run vite dev"` or `"portless": { "name": "<project-name>", "script": "dev:app" }`).
- Never expose raw, colliding port numbers (`:5173`, `:5174`, `:3000`) to non-technical users.
