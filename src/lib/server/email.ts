import { Resend } from 'resend';
import { RESEND_API_KEY, EMAIL_FROM, MOCK_SERVICES } from 'astro:env/server';

export type OutgoingEmail = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

/**
 * Send an email via Resend. With MOCK_SERVICES=true (tests) nothing is sent;
 * the payload is returned so tests can assert on it.
 */
export async function sendEmail(email: OutgoingEmail): Promise<{ ok: boolean; id?: string; mocked?: OutgoingEmail; error?: string }> {
  const from = EMAIL_FROM || 'The Bean & Leaf Cafe <onboarding@resend.dev>';
  if (MOCK_SERVICES) return { ok: true, id: 'mock', mocked: email };
  if (!RESEND_API_KEY) return { ok: false, error: 'RESEND_API_KEY is not set' };
  const resend = new Resend(RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
    replyTo: email.replyTo,
  });
  if (error) {
    console.error('[email] Resend error', error.name, error.message);
    return { ok: false, error: error.message };
  }
  return { ok: true, id: data?.id };
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Simple, robust email layout (tables-free, inline styles) with the business identity in the footer. */
export function emailLayout(opts: { heading: string; bodyHtml: string; footer: string }) {
  return `<!doctype html><html><body style="margin:0;background:#fdf8eb;font-family:Arial,Helvetica,sans-serif;color:#1e1a17;">
<div style="max-width:600px;margin:0 auto;padding:32px 24px;">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#1f4a2c;">The Bean &amp; Leaf Cafe</p>
<h1 style="font-size:24px;line-height:1.2;margin:0 0 16px;">${escapeHtml(opts.heading)}</h1>
<div style="font-size:16px;line-height:1.6;">${opts.bodyHtml}</div>
<hr style="border:none;border-top:1px solid #e3d9c6;margin:32px 0 16px;">
<p style="font-size:13px;line-height:1.5;color:#5c534b;margin:0;">${opts.footer}</p>
</div></body></html>`;
}

/** key/value table for the owner notification email */
export function detailsTable(rows: [string, string | undefined | null][]) {
  return (
    '<table style="border-collapse:collapse;width:100%;font-size:15px;">' +
    rows
      .filter(([, v]) => v != null && String(v).trim() !== '')
      .map(
        ([k, v]) =>
          `<tr><th align="left" style="padding:8px 12px 8px 0;border-bottom:1px solid #eee;vertical-align:top;width:38%;">${escapeHtml(k)}</th><td style="padding:8px 0;border-bottom:1px solid #eee;white-space:pre-wrap;">${escapeHtml(String(v))}</td></tr>`,
      )
      .join('') +
    '</table>'
  );
}
