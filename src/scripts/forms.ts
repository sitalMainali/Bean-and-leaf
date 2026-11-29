/**
 * Progressive enhancement for every <form data-enhance="kind">.
 * The forms work without this script (plain POST); with it, people get instant,
 * accessible validation and an in-page success message.
 */
import { VALIDATORS, type FieldErrors, type FormKind } from '../lib/validation';

declare global {
  interface Window {
    baTrack?: (name: string, props?: Record<string, unknown>) => void;
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      getResponse: (id?: string) => string | undefined;
    };
    __baTurnstileLoading?: Promise<void>;
  }
}

const brisbaneToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Brisbane' }).format(new Date());

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!window.__baTurnstileLoading) {
    window.__baTurnstileLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('turnstile failed to load'));
      document.head.appendChild(s);
    });
  }
  return window.__baTurnstileLoading;
}

function setupTurnstile(form: HTMLFormElement) {
  const box = form.querySelector<HTMLElement>('[data-turnstile]');
  if (!box) return;
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    loadTurnstile()
      .then(() => {
        box.dataset.widgetId = window.turnstile!.render(box, {
          sitekey: box.dataset.sitekey,
          appearance: 'interaction-only',
          theme: 'light',
          size: 'flexible',
        });
      })
      .catch(() => {
        /* the server will reject without a token and explain */
      });
  };
  // Only load Cloudflare's script when someone is about to use the form (keeps pages fast).
  form.addEventListener('focusin', start, { once: true });
  form.addEventListener('pointerdown', start, { once: true });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        start();
        io.disconnect();
      }
    }, { rootMargin: '200px' });
    io.observe(form);
  }
}

async function waitForToken(form: HTMLFormElement, timeoutMs = 8000): Promise<void> {
  const box = form.querySelector<HTMLElement>('[data-turnstile]');
  if (!box) return;
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const input = form.querySelector<HTMLInputElement>('input[name="cf-turnstile-response"]');
    if (input?.value) return;
    await new Promise((r) => setTimeout(r, 200));
  }
}

function formToObject(form: HTMLFormElement) {
  const out: Record<string, string> = {};
  new FormData(form).forEach((v, k) => {
    if (typeof v === 'string') out[k] = v;
  });
  return out;
}

function clearErrors(form: HTMLFormElement) {
  form.querySelectorAll<HTMLElement>('[data-error-for]').forEach((el) => {
    el.hidden = true;
    el.textContent = '';
  });
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  const summary = form.querySelector<HTMLElement>('[data-form-summary]');
  if (summary) summary.hidden = true;
}

function showErrors(form: HTMLFormElement, errors: FieldErrors, focusSummary = true) {
  clearErrors(form);
  const keys = Object.keys(errors);
  if (!keys.length) return;
  const summary = form.querySelector<HTMLElement>('[data-form-summary]');
  const list = summary?.querySelector('ul');
  if (list) list.innerHTML = '';
  for (const key of keys) {
    const msg = errors[key]!;
    const errEl = form.querySelector<HTMLElement>(`[data-error-for="${key}"]`);
    if (errEl) {
      errEl.textContent = msg;
      errEl.hidden = false;
    }
    const input = form.querySelector<HTMLElement>(`[name="${key}"]`);
    input?.setAttribute('aria-invalid', 'true');
    if (list) {
      const li = document.createElement('li');
      if (input?.id) {
        const a = document.createElement('a');
        a.href = `#${input.id}`;
        a.textContent = msg;
        a.className = 'underline';
        a.addEventListener('click', (e) => {
          e.preventDefault();
          input.focus();
        });
        li.appendChild(a);
      } else li.textContent = msg;
      list.appendChild(li);
    }
  }
  if (summary && focusSummary) {
    summary.hidden = false;
    summary.focus();
  }
}

function setBusy(form: HTMLFormElement, busy: boolean) {
  const btn = form.querySelector<HTMLButtonElement>('[data-submit]');
  if (!btn) return;
  btn.disabled = busy;
  btn.setAttribute('aria-busy', String(busy));
  btn.querySelector<HTMLElement>('[data-label]')!.hidden = busy;
  btn.querySelector<HTMLElement>('[data-busy]')!.hidden = !busy;
}

function validate(kind: FormKind, data: Record<string, string>): FieldErrors {
  if (kind === 'catering') return VALIDATORS.catering(data, brisbaneToday()).errors;
  return VALIDATORS[kind](data).errors;
}

function enhance(form: HTMLFormElement) {
  if (form.dataset.enhanced) return;
  form.dataset.enhanced = 'true';
  const kind = form.dataset.enhance as FormKind;
  form.noValidate = true; // we show our own accessible messages instead of browser bubbles

  // Catering: don't allow past dates in the date picker.
  form.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((i) => (i.min = brisbaneToday()));

  setupTurnstile(form);

  // Re-validate a field when the person leaves it, once they've tried to submit.
  form.addEventListener('focusout', (e) => {
    if (!form.dataset.attempted) return;
    const target = e.target as HTMLInputElement;
    if (!target.name) return;
    const errors = validate(kind, formToObject(form));
    const errEl = form.querySelector<HTMLElement>(`[data-error-for="${target.name}"]`);
    if (!errEl) return;
    const msg = errors[target.name];
    errEl.textContent = msg ?? '';
    errEl.hidden = !msg;
    if (msg) target.setAttribute('aria-invalid', 'true');
    else target.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.dataset.attempted = 'true';
    const data = formToObject(form);
    const errors = validate(kind, data);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      return;
    }
    clearErrors(form);
    setBusy(form, true);
    try {
      await waitForToken(form);
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; errors?: FieldErrors; message?: string };
      if (res.ok && json.ok) {
        const success = form.querySelector<HTMLElement>('[data-success]')!;
        Array.from(form.children).forEach((c) => {
          if (c !== success) (c as HTMLElement).hidden = true;
        });
        success.hidden = false;
        success.focus();
        window.baTrack?.(form.dataset.trackSuccess || `${kind} sent`);
        form.dispatchEvent(new CustomEvent('form:success', { bubbles: true, detail: json }));
      } else {
        showErrors(form, json.errors && Object.keys(json.errors).length ? json.errors : { server: json.message || 'Something went wrong. Please try again.' });
        const box = form.querySelector<HTMLElement>('[data-turnstile]');
        if (box?.dataset.widgetId) window.turnstile?.reset(box.dataset.widgetId);
      }
    } catch {
      showErrors(form, { server: 'We couldn’t reach the server. Please check your connection and try again.' });
    } finally {
      setBusy(form, false);
    }
  });
}

document.querySelectorAll<HTMLFormElement>('form[data-enhance]').forEach(enhance);
