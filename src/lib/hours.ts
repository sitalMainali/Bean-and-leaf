/**
 * Opening-hours logic. Pure functions with no dependencies, so the same code runs
 * at build time (JSON-LD, hours table) and in the browser (live "Open now" badge).
 * All calculations use Australia/Brisbane time (AEST, UTC+10, no daylight saving).
 */

export const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_LABELS: Record<DayKey, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export type DayHours = { closed: boolean; open: string; close: string };
export type HoursException = { date: string | null; label: string; closed: boolean; open: string; close: string };
export type HoursData = Record<DayKey, DayHours> & { exceptions: readonly HoursException[]; note?: string };

export const TIME_ZONE = 'Australia/Brisbane';

/** "06:00" -> 360 */
export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** "14:00" -> "2pm", "06:30" -> "6:30am", "12:00" -> "12pm" */
export function formatTime(hhmm: string): string {
  const mins = toMinutes(hhmm);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 || h === 24 ? 'am' : 'pm'}`;
}

/** Wall-clock parts of `now` in Brisbane. */
export function brisbaneParts(now: Date) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'long',
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const date = `${get('year')}-${get('month')}-${get('day')}`;
  const dayKey = get('weekday').toLowerCase() as DayKey;
  const minutes = Number(get('hour')) * 60 + Number(get('minute'));
  return { date, dayKey, minutes };
}

/** Add `n` days to a YYYY-MM-DD date string (calendar maths, timezone-safe). */
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const dayKeyOf = (date: string): DayKey => {
  const idx = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return DAY_KEYS[(idx + 6) % 7]!;
};

/** Effective hours for a given calendar date, taking exceptions into account. */
export function hoursForDate(hours: HoursData, date: string): { closed: boolean; open: string; close: string; label?: string } {
  const ex = hours.exceptions.find((e) => e.date === date);
  if (ex) return { closed: ex.closed, open: ex.open, close: ex.close, label: ex.label || undefined };
  return hours[dayKeyOf(date)];
}

export type OpenStatus =
  | { state: 'open'; closesAt: string; label?: string }
  | { state: 'opens-later-today'; opensAt: string; label?: string }
  | { state: 'closed'; nextOpenDay: 'tomorrow' | DayKey | null; opensAt: string | null; nextDate: string | null };

export function getOpenStatus(hours: HoursData, now: Date = new Date()): OpenStatus {
  const { date, minutes } = brisbaneParts(now);
  const today = hoursForDate(hours, date);
  if (!today.closed) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (minutes < open) return { state: 'opens-later-today', opensAt: today.open, label: today.label };
    if (minutes < close) return { state: 'open', closesAt: today.close, label: today.label };
  }
  for (let i = 1; i <= 14; i++) {
    const d = addDays(date, i);
    const h = hoursForDate(hours, d);
    if (!h.closed) {
      return { state: 'closed', nextOpenDay: i === 1 ? 'tomorrow' : dayKeyOf(d), opensAt: h.open, nextDate: d };
    }
  }
  return { state: 'closed', nextOpenDay: null, opensAt: null, nextDate: null };
}

/** Human sentence for the status badge. */
export function describeStatus(s: OpenStatus): { headline: string; detail: string; isOpen: boolean } {
  switch (s.state) {
    case 'open':
      return { headline: 'Open now', detail: `Closes at ${formatTime(s.closesAt)}`, isOpen: true };
    case 'opens-later-today':
      return { headline: 'Closed now', detail: `Opens ${formatTime(s.opensAt)} today`, isOpen: false };
    case 'closed':
      if (!s.opensAt || !s.nextOpenDay) return { headline: 'Closed', detail: 'Check back soon for our hours', isOpen: false };
      return {
        headline: 'Closed now',
        detail: `Opens ${formatTime(s.opensAt)} ${s.nextOpenDay === 'tomorrow' ? 'tomorrow' : DAY_LABELS[s.nextOpenDay]}`,
        isOpen: false,
      };
  }
}

/** Group consecutive days with identical hours, e.g. "Mon–Fri 6am–2pm". */
export function groupedHours(hours: HoursData) {
  const short: Record<DayKey, string> = {
    monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun',
  };
  const sig = (d: DayHours) => (d.closed ? 'closed' : `${d.open}-${d.close}`);
  const groups: { days: DayKey[]; hours: DayHours }[] = [];
  for (const k of DAY_KEYS) {
    const last = groups.at(-1);
    if (last && sig(last.hours) === sig(hours[k])) last.days.push(k);
    else groups.push({ days: [k], hours: hours[k] });
  }
  return groups.map((g) => ({
    label: g.days.length === 1 ? DAY_LABELS[g.days[0]!] : `${short[g.days[0]!]}–${short[g.days.at(-1)!]}`,
    longLabel: g.days.length === 1 ? DAY_LABELS[g.days[0]!] : `${DAY_LABELS[g.days[0]!]} to ${DAY_LABELS[g.days.at(-1)!]}`,
    text: g.hours.closed ? 'Closed' : `${formatTime(g.hours.open)}–${formatTime(g.hours.close)}`,
    days: g.days,
  }));
}

/** Upcoming exceptions (today onwards), sorted. */
export function upcomingExceptions(hours: HoursData, now: Date = new Date()) {
  const { date } = brisbaneParts(now);
  return hours.exceptions
    .filter((e): e is HoursException & { date: string } => !!e.date && e.date >= date)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** schema.org OpeningHoursSpecification array. */
export function toOpeningHoursSpecification(hours: HoursData, now: Date = new Date()) {
  const schemaDay: Record<DayKey, string> = {
    monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
  };
  const byTime = new Map<string, string[]>();
  for (const k of DAY_KEYS) {
    const d = hours[k];
    if (d.closed) continue;
    const key = `${d.open}|${d.close}`;
    byTime.set(key, [...(byTime.get(key) ?? []), `https://schema.org/${schemaDay[k]}`]);
  }
  const regular = [...byTime.entries()].map(([key, days]) => {
    const [opens, closes] = key.split('|');
    return { '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens, closes };
  });
  const special = upcomingExceptions(hours, now).map((e) => ({
    '@type': 'OpeningHoursSpecification',
    validFrom: e.date,
    validThrough: e.date,
    ...(e.closed ? { opens: '00:00', closes: '00:00' } : { opens: e.open, closes: e.close }),
  }));
  return [...regular, ...special];
}
