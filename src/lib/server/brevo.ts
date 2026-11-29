import { BREVO_API_KEY, BREVO_LIST_ID, BREVO_DOI_TEMPLATE_ID, MOCK_SERVICES } from 'astro:env/server';

export type DoiRequest = {
  email: string;
  firstName?: string;
  /** E.164 mobile, only included when the person ticked the separate SMS consent box. */
  sms?: string;
  redirectionUrl: string;
};

/**
 * Create a contact through Brevo's double opt-in flow.
 * Brevo emails a confirmation link (using BREVO_DOI_TEMPLATE_ID); the contact is only
 * added to BREVO_LIST_ID once they click it. Brevo adds an unsubscribe link to every campaign.
 */
export async function createDoubleOptIn(req: DoiRequest): Promise<{ ok: boolean; mocked?: unknown; error?: string; alreadySubscribed?: boolean }> {
  const attributes: Record<string, string> = {};
  if (req.firstName) attributes.FIRSTNAME = req.firstName;
  if (req.sms) attributes.SMS = req.sms;
  const payload = {
    email: req.email,
    attributes,
    includeListIds: [BREVO_LIST_ID ?? 0],
    templateId: BREVO_DOI_TEMPLATE_ID ?? 0,
    redirectionUrl: req.redirectionUrl,
  };
  if (MOCK_SERVICES) return { ok: true, mocked: payload };
  if (!BREVO_API_KEY || !BREVO_LIST_ID || !BREVO_DOI_TEMPLATE_ID) {
    return { ok: false, error: 'Brevo is not configured (BREVO_API_KEY, BREVO_LIST_ID, BREVO_DOI_TEMPLATE_ID)' };
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
    if (data.code === 'duplicate_parameter') return { ok: true, alreadySubscribed: true };
    console.error('[brevo]', res.status, data.code, data.message);
    return { ok: false, error: data.message || `HTTP ${res.status}` };
  } catch (e) {
    console.error('[brevo] network error', e);
    return { ok: false, error: 'network' };
  }
}
