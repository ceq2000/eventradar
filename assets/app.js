import { rebaseDemo, upcoming, todayISO, formatRange, dateBadge, buildICS } from './calendar.js';

const UI = {
  en: {
    kicker: 'Field marketing',
    title: 'Event calendar',
    intro: 'Upcoming events where the team can meet buyers (HR and BPO leaders) and technical talent (developers, students and educators). An AI workflow researches and vets new events every Friday afternoon and drops the ones that have passed.',
    updated: 'Last refreshed: ',
    demo: 'Demo data: every event, organizer and link on this page is fictional.',
    notesOn: 'Review notes: on',
    notesOff: 'Review notes: off',
    icsAll: 'Save all events (.ics)',
    ics: 'Add to calendar (.ics)',
    pdf: 'Download PDF',
    pdfBusy: 'Preparing…',
    pdfFail: 'Could not build the PDF. Check your connection and try again.',
    link: 'Event page',
    when: 'When', where: 'Where', focus: 'Focus', cost: 'Tickets',
    whyH: 'Why go or sponsor',
    action: 'Next step: ',
    source: 'Source: ',
    noteLbl: 'Review note: ',
    verified: 'Date verified',
    unverified: 'Date not verified',
    fit: 'Fit',
    empty: 'No verified upcoming events in this category yet. The list refreshes every Friday afternoon.',
    saved: 'Saved. Open the file to add it to Google Calendar, Outlook or Apple Calendar.',
    footer: 'Researched by an <a href="https://github.com/ceq2000/n8n-ai-automations/tree/main/workflows/02-ai-event-radar">n8n + Claude workflow</a> · <a href="https://github.com/ceq2000/eventradar">Source on GitHub</a>',
  },
  es: {
    kicker: 'Mercadeo de campo',
    title: 'Calendario de eventos',
    intro: 'Próximos eventos donde el equipo puede conocer compradores (líderes de RR. HH. y BPO) y talento técnico (desarrolladores, estudiantes y educadores). Un flujo con IA investiga y valida eventos nuevos cada viernes por la tarde y quita los que ya pasaron.',
    updated: 'Última actualización: ',
    demo: 'Datos de demostración: todos los eventos, organizadores y enlaces de esta página son ficticios.',
    notesOn: 'Notas de revisión: sí',
    notesOff: 'Notas de revisión: no',
    icsAll: 'Guardar todos los eventos (.ics)',
    ics: 'Añadir al calendario (.ics)',
    pdf: 'Descargar PDF',
    pdfBusy: 'Preparando…',
    pdfFail: 'No se pudo crear el PDF. Revisa tu conexión e intenta de nuevo.',
    link: 'Página del evento',
    when: 'Cuándo', where: 'Dónde', focus: 'Enfoque', cost: 'Entradas',
    whyH: 'Por qué asistir o patrocinar',
    action: 'Siguiente paso: ',
    source: 'Fuente: ',
    noteLbl: 'Nota de revisión: ',
    verified: 'Fecha verificada',
    unverified: 'Fecha sin verificar',
    fit: 'Afinidad',
    empty: 'Aún no hay eventos próximos verificados en esta categoría. La lista se actualiza cada viernes por la tarde.',
    saved: 'Guardado. Ábrelo para agregarlo a Google Calendar, Outlook o Apple Calendar.',
    footer: 'Investigado por un <a href="https://github.com/ceq2000/n8n-ai-automations/tree/main/workflows/02-ai-event-radar">flujo de n8n + Claude</a> · <a href="https://github.com/ceq2000/eventradar">Código en GitHub</a>',
  },
};

const store = {
  get(k, d) { try { return localStorage.getItem('eventradar:' + k) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('eventradar:' + k, v); } catch { /* private mode */ } },
};

const state = {
  cal: null,
  lang: store.get('lang', (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en'),
  region: store.get('region', ''),
  category: store.get('category', ''),
  notes: store.get('notes', '1') === '1',
};

const $ = (id) => document.getElementById(id);
const L = () => UI[state.lang];
const label = (obj) => (obj && (obj[state.lang] || obj.en)) || '';
const T = (e, field) => (e[state.lang] && e[state.lang][field]) || (e.en && e.en[field]) || '';

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== '') n.append(c);
  return n;
}

function inRegion() {
  return upcoming(state.cal.events, todayISO()).filter((e) => e.region === state.region);
}

function card(e) {
  const b = dateBadge(e.start, state.lang);
  const tags = (e[state.lang]?.tags || e.tags || []).map((t) => el('span', { class: 'tag' }, t));
  tags.unshift(el('span', { class: 'tag ' + (e.verified ? 'ok' : 'warn') }, e.verified ? L().verified : L().unverified));
  const fit = el('span', { class: 'fit', title: L().fit + ' ' + e.fit_score + '/100' },
    L().fit, el('meter', { min: 0, max: 100, low: 50, high: 75, optimum: 100, value: e.fit_score || 0 }), String(e.fit_score ?? '–'));

  const dl = el('dl', {},
    el('dt', {}, L().when), el('dd', {}, formatRange(e.start, e.end, state.lang) + (T(e, 'when') ? '. ' + T(e, 'when') : '')),
    el('dt', {}, L().where), el('dd', {}, T(e, 'where')),
    el('dt', {}, L().focus), el('dd', {}, T(e, 'focus')),
    el('dt', {}, L().cost), el('dd', {}, T(e, 'cost')));

  return el('article', { class: 'card' },
    el('div', { class: 'date', 'aria-hidden': 'true' }, el('div', { class: 'd' }, b.day), el('div', { class: 'm' }, b.month)),
    el('div', {},
      el('h2', {}, T(e, 'name')),
      el('div', { class: 'tags' }, tags, fit),
      dl,
      el('div', { class: 'why' },
        el('h3', {}, L().whyH),
        el('p', {}, T(e, 'why')),
        el('p', {}, el('strong', {}, L().action), T(e, 'action'))),
      T(e, 'note') ? el('p', { class: 'note' }, el('strong', {}, L().noteLbl), T(e, 'note')) : null,
      el('p', { class: 'source' }, L().source + T(e, 'source')),
      el('div', { class: 'actions' },
        e.url ? el('a', { href: e.url, target: '_blank', rel: 'noopener' }, T(e, 'link_label') || L().link) : null,
        el('button', { type: 'button', onclick: () => downloadICS([e], e.id) }, L().ics))));
}

function render() {
  const cal = state.cal;
  document.documentElement.lang = state.lang;
  document.title = 'EventRadar · ' + L().title;
  document.body.classList.toggle('hide-notes', !state.notes);

  $('demoBanner').hidden = !cal.demo;
  $('demoBanner').textContent = L().demo;
  $('kicker').textContent = L().kicker;
  $('title').textContent = L().title;
  $('intro').textContent = L().intro;
  $('updated').textContent = L().updated + formatRange(cal.updated, cal.updated, state.lang);
  $('footer').innerHTML = L().footer;
  $('icsAll').textContent = L().icsAll;
  $('pdfBtn').textContent = L().pdf;
  $('notesToggle').textContent = state.notes ? L().notesOn : L().notesOff;
  $('notesToggle').setAttribute('aria-pressed', String(state.notes));

  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));

  $('regions').replaceChildren(...cal.regions.map((r) => el('button', {
    type: 'button', 'aria-pressed': String(r.id === state.region),
    onclick: () => { state.region = r.id; store.set('region', r.id); render(); },
  }, label(r.label))));

  const events = inRegion();
  $('tabs').replaceChildren(...cal.categories.map((c) => el('button', {
    type: 'button', role: 'tab', 'aria-selected': String(c.id === state.category),
    onclick: () => { state.category = c.id; store.set('category', c.id); render(); },
  }, label(c.label), el('span', { class: 'count' }, String(events.filter((e) => e.category === c.id).length)))));

  const shown = events.filter((e) => e.category === state.category);
  $('list').replaceChildren(...(shown.length ? shown.map(card) : [el('p', { class: 'empty' }, L().empty)]));

  const note = cal.notes?.[state.region + ':' + state.category];
  $('tabNote').hidden = !note;
  $('tabNote').replaceChildren(el('strong', {}, L().noteLbl), label(note));
}

function save(name, text, mime) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadICS(events, name) {
  const cats = Object.fromEntries(state.cal.categories.map((c) => [c.id, label(c.label)]));
  save(name + '.ics', buildICS(events, { lang: state.lang, calName: 'EventRadar', categoryLabel: (id) => cats[id] || id }), 'text/calendar;charset=utf-8');
  $('status').textContent = L().saved;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = el('script', { src, crossorigin: 'anonymous' });
    s.onload = resolve;
    s.onerror = reject;
    document.head.append(s);
  });
}

async function downloadPDF() {
  const btn = $('pdfBtn');
  btn.textContent = L().pdfBusy;
  btn.disabled = true;
  try {
    if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
    const W = doc.internal.pageSize.getWidth() - 96;
    let y = 56;
    const need = (h) => { if (y + h > 740) { doc.addPage(); y = 56; } };
    const block = (text, size = 10, style = 'normal', gap = 4) => {
      doc.setFont('helvetica', style);
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(text, W);
      need(lines.length * size * 1.3);
      doc.text(lines, 48, y);
      y += lines.length * size * 1.3 + gap;
    };
    const region = state.cal.regions.find((r) => r.id === state.region);
    block('EventRadar · ' + L().title + ' · ' + label(region?.label), 18, 'bold', 6);
    block(L().updated + formatRange(state.cal.updated, state.cal.updated, state.lang), 9, 'normal', 14);
    for (const c of state.cal.categories) {
      const list = inRegion().filter((e) => e.category === c.id);
      if (!list.length) continue;
      block(label(c.label), 14, 'bold', 6);
      for (const e of list) {
        block(T(e, 'name'), 12, 'bold', 2);
        block(formatRange(e.start, e.end, state.lang) + ' · ' + T(e, 'where'), 10);
        block(L().cost + ': ' + T(e, 'cost') + ' · ' + L().fit + ': ' + e.fit_score + ' · ' + (e.verified ? L().verified : L().unverified), 10);
        block(L().action + T(e, 'action'), 10);
        if (e.url) block(e.url, 9, 'normal', 12);
      }
    }
    doc.save('eventradar-' + state.region + '.pdf');
  } catch {
    $('status').textContent = L().pdfFail;
  } finally {
    btn.disabled = false;
    btn.textContent = L().pdf;
  }
}

async function start() {
  const res = await fetch('data/events.json', { cache: 'no-cache' });
  state.cal = rebaseDemo(await res.json(), todayISO());
  if (!state.cal.regions.some((r) => r.id === state.region)) state.region = state.cal.regions[0].id;
  if (!state.cal.categories.some((c) => c.id === state.category)) state.category = state.cal.categories[0].id;

  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    state.lang = b.dataset.lang;
    store.set('lang', state.lang);
    render();
  }));
  $('notesToggle').addEventListener('click', () => { state.notes = !state.notes; store.set('notes', state.notes ? '1' : '0'); render(); });
  $('icsAll').addEventListener('click', () => downloadICS(inRegion(), 'eventradar-' + state.region));
  $('pdfBtn').addEventListener('click', downloadPDF);
  render();
}

start();
