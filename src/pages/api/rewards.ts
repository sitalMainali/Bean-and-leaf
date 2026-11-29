import type { APIRoute } from 'astro';
import { MOCK_SERVICES } from 'astro:env/server';
import settings from '../../content/settings/index.json';
import { validateRewards, auMobileToE164 } from '../../lib/validation';
import { readForm, success, failure } from '../../lib/server/respond';
import { verifyTurnstile } from '../../lib/server/turnstile';
import { createDoubleOptIn } from '../../lib/server/brevo';
import { SITE_URL } from '../../lib/site';

export const prerender = false;

/**
 * Rewards sign-up → Brevo double opt-in.
 * Spam Act 2003: consent must be express (an unticked box the person ticks), we say what they'll
 * receive and who we are on the form, and Brevo includes an unsubscribe link in every message.
 * SMS consent is a separate, optional box; the mobile number is only sent to Brevo if it's ticked.
 */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const data = await readForm(request);
  if (data.website) return success(request, 'rewards');

  const { value: v, errors, ok } = validateRewards(data);
  if (!ok) return failure(request, 'rewards', 422, 'Please check your details', errors, settings.phone);

  const human = await verifyTurnstile(data['cf-turnstile-response'] ?? null, clientAddress);
  if (!human.ok) {
    return failure(request, 'rewards', 400, 'We couldn’t confirm you’re not a robot', {
      turnstile: 'Please try again. Our spam check needs JavaScript — if it’s turned off, ask us to sign you up next time you’re in.',
    }, settings.phone);
  }

  const result = await createDoubleOptIn({
    email: v.email,
    firstName: v.firstName || undefined,
    sms: v.smsConsent && v.mobile ? auMobileToE164(v.mobile) ?? undefined : undefined,
    redirectionUrl: `${SITE_URL}/rewards/confirmed`,
  });
  if (!result.ok) {
    return failure(request, 'rewards', 502, 'Sorry, we couldn’t sign you up just now', { server: 'Please try again in a few minutes, or ask us at the counter.' }, settings.phone);
  }
  return success(request, 'rewards', MOCK_SERVICES ? { debug: { brevo: result.mocked } } : {});
};
