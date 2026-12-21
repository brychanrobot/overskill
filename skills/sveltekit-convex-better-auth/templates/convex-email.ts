interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendEmail({ to, subject, html, text }: SendEmailOptions): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(
      [
        '============================================================',
        '[email:dev] RESEND_API_KEY is not set; skipping email send.',
        `To: ${to}`,
        `Subject: ${subject}`,
        text,
        '============================================================',
      ].join('\n'),
    );
    return;
  }

  const from = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(
      `Failed to send email via Resend (${response.status} ${response.statusText}): ${errorBody}`,
    );
  }
}

export async function sendResetPasswordEmail({
  to,
  name,
  url,
}: {
  to: string;
  name?: string | null;
  url: string;
}): Promise<void> {
  const greeting = name ? `Hi ${escapeHtml(name)},` : 'Hi,';
  const safeUrl = escapeHtml(url);
  const subject = 'Reset your password';
  const text = `${name ? `Hi ${name},` : 'Hi,'}\n\nReset your password by opening this link:\n${url}\n\nIf you did not request this, you can safely ignore this email.`;
  const html = [
    `<p>${greeting}</p>`,
    '<p>Click the button below to reset your password:</p>',
    `<p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:#18181b;color:#fafafa;text-decoration:none;font-weight:600;">Reset Password</a></p>`,
    `<p style="color:#71717a;font-size:13px;">Or copy and paste this link: <a href="${safeUrl}">${safeUrl}</a></p>`,
    '<p style="color:#71717a;font-size:13px;">If you did not request this, you can safely ignore this email.</p>',
  ].join('\n');

  await sendEmail({ to, subject, html, text });
}

export async function sendVerificationEmail({
  to,
  name,
  url,
}: {
  to: string;
  name?: string | null;
  url: string;
}): Promise<void> {
  const greeting = name ? `Hi ${escapeHtml(name)},` : 'Hi,';
  const safeUrl = escapeHtml(url);
  const subject = 'Verify your email address';
  const text = `${name ? `Hi ${name},` : 'Hi,'}\n\nVerify your email address by opening this link:\n${url}\n\nIf you did not create an account, you can safely ignore this email.`;
  const html = [
    `<p>${greeting}</p>`,
    '<p>Confirm your email address by clicking the button below:</p>',
    `<p><a href="${safeUrl}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:#18181b;color:#fafafa;text-decoration:none;font-weight:600;">Verify Email</a></p>`,
    `<p style="color:#71717a;font-size:13px;">Or copy and paste this link: <a href="${safeUrl}">${safeUrl}</a></p>`,
    '<p style="color:#71717a;font-size:13px;">If you did not create an account, you can safely ignore this email.</p>',
  ].join('\n');

  await sendEmail({ to, subject, html, text });
}
