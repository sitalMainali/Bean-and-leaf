import { TURNSTILE_SECRET_KEY } from 'astro:env/server';

/**
 * Verify a Cloudflare Turnstile token. If no secret is configured (local dev / tests),
 * verification is skipped so forms still work; production must set TURNSTILE_SECRET_KEY.
 */
export async function verifyTurnstile(token: string | null, ip?: string | null): Promise<{ ok: boolean; skipped?: boolean }> {
  if (!TURNSTILE_SECRET_KEY) return { ok: true, skipped: true };
  if (!token) return { ok: false };
  try {
    const body = new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await res.json()) as { success?: boolean };
    return { ok: !!data.success };
  } catch {
    return { ok: false };
  }
}
