import type { APIRoute } from 'astro';
import { EMAIL_TO, MOCK_SERVICES } from 'astro:env/server';
import settings from '../../content/settings/index.json';
import { validateCatering } from '../../lib/validation';
import { brisbaneParts } from '../../lib/hours';
import { readForm, success, failure } from '../../lib/server/respond';
import { verifyTurnstile } from '../../lib/server/turnstile';
import { sendEmail, emailLayout, detailsTable, escapeHtml } from '../../lib/server/email';

export const prerender = false;

const prettyDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const data = await readForm(request);

  // Honeypot: real people never see or fill this field. Pretend success so bots learn nothing.
  if (data.website) return success(request, 'catering');

  const { value: v, errors, ok } = validateCatering(data, brisbaneParts(new Date()).date);
  if (!ok) return failure(request, 'catering', 422, 'Please check your enquiry', errors, settings.phone);

  const human = await verifyTurnstile(data['cf-turnstile-response'] ?? null, clientAddress);
  if (!human.ok) {
    return failure(request, 'catering', 400, 'We couldn’t confirm you’re not a robot', {
      turnstile: `Please try again, or call us on ${settings.phone}. If JavaScript is turned off, our spam check can’t run — calling is quickest.`,
    }, settings.phone);
  }

  const ownerTo = EMAIL_TO || settings.email;
  if (!ownerTo && !MOCK_SERVICES) {
    console.error('[catering] No EMAIL_TO configured');
    return failure(request, 'catering', 500, 'Sorry, our enquiry form isn’t set up yet', { server: `Please call us on ${settings.phone}.` }, settings.phone);
  }

  const identity = `${settings.name} · ${settings.streetAddress}, ${settings.suburb} ${settings.state} ${settings.postcode} · ${settings.phone}${settings.abn ? ` · ABN ${settings.abn}` : ''}`;

  const ownerEmail = {
    to: ownerTo || 'owner@example.com',
    replyTo: v.email,
    subject: `Catering enquiry: ${v.people} people on ${prettyDate(v.date)}${v.company ? ` — ${v.company}` : ''}`,
    html: emailLayout({
      heading: 'New catering enquiry',
      bodyHtml:
        `<p>Reply to this email to answer ${escapeHtml(v.name)} directly.</p>` +
        detailsTable([
          ['Name', v.name],
          ['Company', v.company],
          ['Email', v.email],
          ['Phone', v.phone],
          ['Date', prettyDate(v.date)],
          ['Number of people', v.people],
          ['Budget', v.budget],
          ['Notes', v.notes],
        ]),
      footer: `Sent from the catering form on thebeanandleaf.com.au${human.skipped ? ' (spam check not configured)' : ''}.`,
    }),
    text: `New catering enquiry\n\nName: ${v.name}\nCompany: ${v.company}\nEmail: ${v.email}\nPhone: ${v.phone}\nDate: ${prettyDate(v.date)}\nPeople: ${v.people}\nBudget: ${v.budget}\nNotes:\n${v.notes}`,
  };

  const customerEmail = {
    to: v.email,
    replyTo: ownerTo || undefined,
    subject: 'Thanks for your catering enquiry — The Bean & Leaf Cafe',
    html: emailLayout({
      heading: `Thanks, ${v.name.split(' ')[0]} — we’ve got your enquiry`,
      bodyHtml:
        `<p>Thanks for thinking of The Bean &amp; Leaf for your catering. We’ll be in touch within one business day to confirm the details and a quote.</p>` +
        `<p><strong>Your enquiry</strong></p>` +
        detailsTable([
          ['Date', prettyDate(v.date)],
          ['Number of people', v.people],
          ['Budget', v.budget],
          ['Notes', v.notes],
        ]) +
        `<p style="margin-top:24px;">Need to change something or it’s urgent? Just reply to this email or call us on <a href="tel:${settings.phoneE164}" style="color:#b43a16;font-weight:bold;">${escapeHtml(settings.phone)}</a>.</p>`,
      footer: `You’re receiving this one-off email because you sent a catering enquiry. ${escapeHtml(identity)}`,
    }),
    text: `Thanks for your catering enquiry, ${v.name}.\n\nWe'll be in touch within one business day.\n\nDate: ${prettyDate(v.date)}\nPeople: ${v.people}\nBudget: ${v.budget}\nNotes: ${v.notes}\n\nQuestions? Reply to this email or call ${settings.phone}.\n\n${identity}`,
  };

  const owner = await sendEmail(ownerEmail);
  if (!owner.ok) {
    return failure(request, 'catering', 502, 'Sorry, something went wrong sending your enquiry', { server: `Please try again, or call us on ${settings.phone}.` }, settings.phone);
  }
  // The auto-reply is best-effort: the owner already has the enquiry.
  const customer = await sendEmail(customerEmail);

  return success(request, 'catering', MOCK_SERVICES ? { debug: { owner: owner.mocked, customer: customer.mocked } } : {});
};
