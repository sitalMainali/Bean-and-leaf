import type { FieldErrors, FormKind } from '../validation';
import { escapeHtml } from './email';

export const wantsJson = (request: Request) => (request.headers.get('accept') || '').includes('application/json');

/** Parse urlencoded/multipart form bodies into a plain object. */
export async function readForm(request: Request): Promise<Record<string, string>> {
  const ct = request.headers.get('content-type') || '';
  if (ct.includes('application/json')) return (await request.json()) as Record<string, string>;
  const fd = await request.formData();
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v;
  return out;
}

const BACK: Record<FormKind, string> = { catering: '/catering#enquiry', contact: '/contact#message', rewards: '/rewards#join' };

/** Success: JSON for enhanced forms, 303 redirect to /thanks for plain HTML forms. */
export function success(request: Request, form: FormKind, extra: Record<string, unknown> = {}) {
  if (wantsJson(request)) return Response.json({ ok: true, ...extra });
  return new Response(null, { status: 303, headers: { Location: `/thanks?form=${form}` } });
}

/**
 * Failure: JSON errors for enhanced forms; for no-JS visitors a small, accessible HTML page that
 * lists the problems and links back (the browser keeps what they typed when they go back).
 */
export function failure(request: Request, form: FormKind, status: number, message: string, errors: FieldErrors = {}, phone = '(07) 3821 0006') {
  if (wantsJson(request)) return Response.json({ ok: false, message, errors }, { status });
  const list = Object.values(errors)
    .map((e) => `<li>${escapeHtml(e)}</li>`)
    .join('');
  const html = `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Please check your details | The Bean &amp; Leaf Cafe</title>
<style>body{font-family:system-ui,sans-serif;background:#fdf8eb;color:#1e1a17;font-size:18px;line-height:1.6;margin:0}main{max-width:40rem;margin:0 auto;padding:3rem 1.25rem}h1{font-size:2rem;line-height:1.1}a{color:#b43a16;font-weight:700}li{margin:.4rem 0}.btn{display:inline-block;margin-top:1.5rem;background:#e4572e;color:#1e1a17;padding:.8rem 1.5rem;border-radius:999px;text-decoration:none}</style></head>
<body><main><h1>${escapeHtml(message)}</h1>${list ? `<ul>${list}</ul>` : ''}
<p>Use your browser’s back button to fix your details — what you typed should still be there.</p>
<a class="btn" href="${BACK[form]}">Back to the form</a>
<p>Or call us on <a href="tel:+61738210006">${escapeHtml(phone)}</a>.</p></main></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
