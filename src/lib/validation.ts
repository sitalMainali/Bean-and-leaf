/**
 * Form validation shared by the browser (instant feedback) and the API routes (authoritative).
 * No dependencies so it bundles small.
 */
export type FieldErrors = Record<string, string>;
export type FormKind = 'catering' | 'contact' | 'rewards';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Normalise an Australian phone number. Returns null if it doesn't look valid. */
export function normaliseAuPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '');
  if (!digits) return null;
  let d = digits;
  if (d.startsWith('+61')) d = '0' + d.slice(3);
  else if (d.startsWith('61') && d.length === 11) d = '0' + d.slice(2);
  if (!/^0[2-478]\d{8}$/.test(d)) return null;
  return d;
}

/** Australian mobile to E.164 (+614XXXXXXXX), as Brevo requires for SMS. */
export function auMobileToE164(input: string): string | null {
  const d = normaliseAuPhone(input);
  if (!d || !d.startsWith('04')) return null;
  return '+61' + d.slice(1);
}

export type CateringInput = {
  name: string;
  company: string;
  email: string;
  phone: string;
  date: string;
  people: string;
  budget: string;
  notes: string;
};

export function validateCatering(data: Record<string, unknown>, today = new Date().toISOString().slice(0, 10)) {
  const v: CateringInput = {
    name: str(data.name),
    company: str(data.company),
    email: str(data.email),
    phone: str(data.phone),
    date: str(data.date),
    people: str(data.people),
    budget: str(data.budget),
    notes: str(data.notes),
  };
  const errors: FieldErrors = {};
  if (v.name.length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL_RE.test(v.email)) errors.email = 'Please enter a valid email address, like name@example.com.';
  if (!v.phone) errors.phone = 'Please add a phone number so we can confirm details.';
  else if (!normaliseAuPhone(v.phone)) errors.phone = 'Please enter an Australian phone number, like 0412 345 678.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) errors.date = 'Please choose the date of your event.';
  else if (v.date < today) errors.date = 'That date has already passed — please choose an upcoming date.';
  const n = Number(v.people);
  if (!v.people || !Number.isInteger(n) || n < 1) errors.people = 'Please tell us roughly how many people.';
  else if (n > 2000) errors.people = 'For more than 2,000 people please call us.';
  if (v.notes.length > 3000) errors.notes = 'Please keep notes under 3,000 characters.';
  if (v.company.length > 200) errors.company = 'Company name is too long.';
  return { value: v, errors, ok: Object.keys(errors).length === 0 };
}

export type ContactInput = { name: string; email: string; phone: string; message: string };

export function validateContact(data: Record<string, unknown>) {
  const v: ContactInput = { name: str(data.name), email: str(data.email), phone: str(data.phone), message: str(data.message) };
  const errors: FieldErrors = {};
  if (v.name.length < 2) errors.name = 'Please tell us your name.';
  if (!EMAIL_RE.test(v.email)) errors.email = 'Please enter a valid email address, like name@example.com.';
  if (v.phone && !normaliseAuPhone(v.phone)) errors.phone = 'Please enter an Australian phone number, or leave it blank.';
  if (v.message.length < 5) errors.message = 'Please write a short message.';
  else if (v.message.length > 5000) errors.message = 'Please keep your message under 5,000 characters.';
  return { value: v, errors, ok: Object.keys(errors).length === 0 };
}

export type RewardsInput = { firstName: string; email: string; mobile: string; consent: boolean; smsConsent: boolean };

const isChecked = (v: unknown) => v === 'on' || v === 'yes' || v === 'true' || v === true;

export function validateRewards(data: Record<string, unknown>) {
  const v: RewardsInput = {
    firstName: str(data.firstName),
    email: str(data.email),
    mobile: str(data.mobile),
    consent: isChecked(data.consent),
    smsConsent: isChecked(data.smsConsent),
  };
  const errors: FieldErrors = {};
  if (!EMAIL_RE.test(v.email)) errors.email = 'Please enter a valid email address, like name@example.com.';
  if (v.firstName.length > 60) errors.firstName = 'That name is a bit long.';
  if (v.mobile && !auMobileToE164(v.mobile)) errors.mobile = 'Please enter an Australian mobile, like 0412 345 678, or leave it blank.';
  if (v.smsConsent && !v.mobile) errors.mobile = 'Add your mobile number to receive SMS offers, or untick the SMS box.';
  if (!v.consent) errors.consent = 'Please tick the box to agree to receive our emails — we can’t sign you up without it.';
  return { value: v, errors, ok: Object.keys(errors).length === 0 };
}

export const VALIDATORS = {
  catering: validateCatering,
  contact: validateContact,
  rewards: validateRewards,
} as const;
