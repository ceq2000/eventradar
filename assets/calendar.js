// Pure helpers shared by the page and the tests. No DOM access here.

const DAY = 86400000;

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function toISO(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(iso, days) {
  return toISO(parseISO(iso) + days * DAY);
}

export function todayISO(now = new Date()) {
  return toISO(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

// Most recent Friday on or before the given date (the weekly refresh day).
export function lastFriday(iso) {
  const dow = new Date(parseISO(iso)).getUTCDay(); // 0 = Sunday, 5 = Friday
  return addDays(iso, -((dow - 5 + 7) % 7));
}

// Demo data is written around a fixed "updated" date. Shift every date so the
// demo always looks like it was refreshed last Friday and never goes stale.
export function rebaseDemo(calendar, today) {
  if (!calendar.demo) return calendar;
  const target = lastFriday(today);
  const shift = Math.round((parseISO(target) - parseISO(calendar.updated)) / DAY);
  if (shift === 0) return calendar;
  return {
    ...calendar,
    updated: target,
    events: calendar.events.map((e) => ({
      ...e,
      start: addDays(e.start, shift),
      end: addDays(e.end || e.start, shift),
    })),
  };
}

export function upcoming(events, today) {
  return events
    .filter((e) => (e.end || e.start) >= today)
    .sort((a, b) => a.start.localeCompare(b.start) || (b.fit_score || 0) - (a.fit_score || 0));
}

export function formatRange(start, end, lang) {
  const locale = lang === 'es' ? 'es-CO' : 'en-US';
  const opts = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' };
  const fmt = new Intl.DateTimeFormat(locale, opts);
  if (!end || end === start) return fmt.format(parseISO(start));
  return fmt.formatRange
    ? fmt.formatRange(parseISO(start), parseISO(end))
    : fmt.format(parseISO(start)) + ' – ' + fmt.format(parseISO(end));
}

export function dateBadge(iso, lang) {
  const locale = lang === 'es' ? 'es-CO' : 'en-US';
  const d = parseISO(iso);
  return {
    day: new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }).format(d),
    month: new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(d).replace('.', ''),
  };
}

// ---------- iCalendar (RFC 5545) ----------

export function icsEscape(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// Lines longer than 75 octets are folded with CRLF + space, counting UTF-8 bytes.
export function fold(line) {
  const enc = new TextEncoder();
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > 75) {
      out.push(cur);
      cur = ' ';
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

export function buildICS(events, { lang = 'en', calName = 'EventRadar', categoryLabel = (c) => c, stamp } = {}) {
  const dtstamp = (stamp || new Date().toISOString()).replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventRadar//Event calendar//' + lang.toUpperCase(),
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + icsEscape(calName),
  ];
  for (const e of events) {
    const t = e[lang] || e.en || {};
    const desc = [t.when, t.focus, t.action, e.url].filter(Boolean).join('\n\n');
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + e.id + '@eventradar',
      'DTSTAMP:' + dtstamp,
      'DTSTART;VALUE=DATE:' + e.start.replace(/-/g, ''),
      'DTEND;VALUE=DATE:' + addDays(e.end || e.start, 1).replace(/-/g, ''),
      'SUMMARY:' + icsEscape(t.name),
      'LOCATION:' + icsEscape(t.where),
      'DESCRIPTION:' + icsEscape(desc),
    );
    if (e.url) lines.push('URL:' + e.url);
    lines.push('CATEGORIES:' + icsEscape(categoryLabel(e.category)), 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
