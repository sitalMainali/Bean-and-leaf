import type { APIRoute } from 'astro';
import { EMAIL_TO, MOCK_SERVICES } from 'astro:env/server';
import settings from '../../content/settings/index.json';
import { validateContact } from '../../lib/validation';
import { readForm, success, failure } from '../../lib/server/respond';
import { verifyTurnstile } from '../../lib/server/turnstile';
import { sendEmail, emailLayout, detailsTable, escapeHtml } from '../../lib/server/email';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const data = await readForm(request);
  if (data.website) return success(request, 'contact');

  const { value: v, errors, ok } = validateContact(data);
  if (!ok) return failure(request, 'contact', 422, 'Please check your message', errors, settings.phone);

  const human = await verifyTurnstile(data['cf-turnstile-response'] ?? null, clientAddress);
  if (!human.ok) {
    return failure(request, 'contact', 400, 'We couldn’t confirm you’re not a robot', {
      turnstile: `Please try again, or call us on ${settings.phone}.`,
    }, settings.phone);
  }

  const ownerTo = EMAIL_TO || settings.email;
  if (!ownerTo && !MOCK_SERVICES) {
    return failure(request, 'contact', 500, 'Sorry, our contact form isn’t set up yet', { server: `Please call us on ${settings.phone}.` }, settings.phone);
  }

  const res = await sendEmail({
    to: ownerTo || 'owner@example.com',
    replyTo: v.email,
    subject: `Website message from ${v.name}`,
    html: emailLayout({
      heading: 'New message from the website',
      bodyHtml: `<p>Reply to this email to answer ${escapeHtml(v.name)} directly.</p>` + detailsTable([['Name', v.name], ['Email', v.email], ['Phone', v.phone], ['Message', v.message]]),
      footer: 'Sent from the contact form on thebeanandleaf.com.au.',
    }),
    text: `Name: ${v.name}\nEmail: ${v.email}\nPhone: ${v.phone}\n\n${v.message}`,
  });
  if (!res.ok) return failure(request, 'contact', 502, 'Sorry, something went wrong sending your message', { server: `Please try again, or call us on ${settings.phone}.` }, settings.phone);

  return success(request, 'contact', MOCK_SERVICES ? { debug: { owner: res.mocked } } : {});
};
