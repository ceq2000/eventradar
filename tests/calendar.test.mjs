import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lastFriday, rebaseDemo, upcoming, buildICS, fold, icsEscape, addDays } from '../assets/calendar.js';

const calendar = JSON.parse(readFileSync(new URL('../data/events.json', import.meta.url)));

test('lastFriday returns the same day on a Friday and the previous Friday otherwise', () => {
  assert.equal(lastFriday('2026-11-27'), '2026-11-27');
  assert.equal(lastFriday('2026-11-30'), '2026-11-27');
  assert.equal(lastFriday('2026-12-03'), '2026-11-27');
  assert.equal(lastFriday('2026-12-04'), '2026-12-04');
});

test('demo data is rebased so it never goes stale', () => {
  const rebased = rebaseDemo(calendar, '2027-03-10');
  assert.equal(rebased.updated, '2027-03-05');
  const shift = (Date.parse('2027-03-05') - Date.parse(calendar.updated)) / 86400000;
  calendar.events.forEach((e, i) => {
    assert.equal(rebased.events[i].start, addDays(e.start, shift));
  });
  assert.ok(upcoming(rebased.events, '2027-03-10').length > 0);
});

test('real (non-demo) data is left untouched', () => {
  const real = { ...calendar, demo: false };
  assert.equal(rebaseDemo(real, '2030-01-01'), real);
});

test('upcoming drops past events and sorts by date', () => {
  const list = upcoming(calendar.events, '2026-12-09');
  assert.ok(list.every((e) => (e.end || e.start) >= '2026-12-09'));
  const starts = list.map((e) => e.start);
  assert.deepEqual(starts, [...starts].sort());
});

test('every event has the fields the page and the n8n workflow rely on', () => {
  const regions = new Set(calendar.regions.map((r) => r.id));
  const cats = new Set(calendar.categories.map((c) => c.id));
  for (const e of calendar.events) {
    assert.ok(regions.has(e.region), e.id);
    assert.ok(cats.has(e.category), e.id);
    assert.match(e.start, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(e.end >= e.start, e.id);
    assert.equal(typeof e.verified, 'boolean');
    assert.ok(e.fit_score >= 0 && e.fit_score <= 100);
    for (const lang of ['en', 'es']) {
      for (const f of ['name', 'where', 'focus', 'cost', 'why', 'action', 'source']) {
        assert.ok(e[lang][f], e.id + ' ' + lang + '.' + f);
      }
    }
  }
});

test('demo links point only at reserved example domains', () => {
  for (const e of calendar.events) assert.match(e.url, /^https:\/\/example\.(org|com)\//);
});

test('ICS output is valid enough for calendar apps', () => {
  const ics = buildICS(calendar.events.slice(0, 2), { lang: 'es', stamp: '2026-11-27T12:00:00.000Z' });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.ok(ics.includes('DTSTAMP:20261127T120000Z'));
  for (const line of ics.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75, line);
});

test('all-day DTEND is the day after the last day', () => {
  const ev = { id: 'x', region: 'r', category: 'c', start: '2026-12-31', end: '2026-12-31', en: { name: 'N' } };
  assert.match(buildICS([ev]), /DTEND;VALUE=DATE:20270101/);
});

test('escaping and folding', () => {
  assert.equal(icsEscape('a,b;c\nd\\e'), 'a\\,b\\;c\\nd\\\\e');
  const long = 'DESCRIPTION:' + 'á'.repeat(80);
  assert.ok(fold(long).split('\r\n').length > 1);
});
