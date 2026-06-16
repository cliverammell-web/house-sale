// La Colmena mobile - timeline-centric, persistent (localStorage)

const { useState, useMemo, useEffect, useRef, useCallback } = React;

// -- SEED DATA (initial only - written to localStorage on first run) --
const SEED = {
  property: {
    name: "La Colmena Famosa",
    where: "Colmenar · Málaga",
    price: "€599,000",
    note: "target asking · pre-listing",
  },
  months: [
    {
      key: 'apr', label: 'April', subtitle: '2026', stage: 'Decision', state: 'done',
      events: [
        { id:'a1', when:'12 Apr', title:'Decided to sell', done:true, body:'After the winter, agreed with family this is the right year.', tags:[{t:'decision', c:'terra'}] },
        { id:'a2', when:'24 Apr', title:'First meeting with estate agent', done:true, body:'Walk-around, agent suggested ~€600k. Discussed exclusivity.', tags:[{t:'agent', c:'sky'}], people:['Estate agent'] },
        { id:'a3', when:'29 Apr', title:'First call with lawyer', done:true, body:'Confirmed CGT exemption applies (over 65, primary residence > 3 yrs).', tags:[{t:'legal', c:'sky'}], people:['Lawyer'] },
      ],
    },
    {
      key: 'may', label: 'May', subtitle: 'now', stage: 'Preparing', state: 'now',
      events: [
        { id:'m1', when:'Today · 4:30 pm', today:true, now:true, title:'Call lawyer about Nota Simple & energy certificate', body:'He left a voicemail Monday - needs the deed reference before he can pull the Nota Simple.', tags:[{t:'call', c:'terra'}, {t:'legal', c:'sky'}], people:['Lawyer'] },
        { id:'m2', when:'Sat 9 May · all day', title:'Prepare house for photographer', body:'Carmen sent a 9-item checklist - fresh flowers, pool cleaned, declutter terrace, pack away personal photos.', tags:[{t:'prep', c:'ochre'}, {t:'house', c:'olive'}] },
        { id:'m3', when:'Sun 10 May · 10:00', title:'Photographer & drone shoot', body:'Estudio Mira · 2-hour slot. Weather forecast clear. €420 invoice received.', tags:[{t:'appt', c:'sage'}, {t:'marketing', c:'ochre'}], people:['Photographer'] },
        { id:'m4', when:'Tue 12 May', title:'Decide listing price with agent', body:"Carmen's comparables: €575k-€640k. She suggests €619k. Reply Tuesday.", tags:[{t:'decision', c:'terra'}, {t:'agent', c:'sky'}] },
        { id:'m5', when:'Thu 14 May · 11:00', title:'EPC inspector visit', body:'Mandatory before listing. ~90 min on site. €180.', tags:[{t:'appt', c:'sage'}, {t:'legal', c:'sky'}], people:['Inspector'] },
        { id:'m6', when:'Mon 18 May', title:'Sign listing agreement', body:'Exclusive 6-month mandate, 3% commission. Lawyer to review draft beforehand.', tags:[{t:'legal', c:'sky'}, {t:'agent', c:'sky'}] },
        { id:'m7', when:'Late May', title:'Final repairs & touch-ups', body:'Plumber for terrace tap, paint touch-ups in master, polish front door.', tags:[{t:'prep', c:'ochre'}] },
      ],
    },
    {
      key: 'jun', label: 'June', subtitle: 'planned', stage: 'Listing', state: 'future',
      events: [
        { id:'j1', when:'Early Jun', title:'Listing goes live', body:"Idealista, Fotocasa, agent's site, international portal.", tags:[{t:'milestone', c:'terra'}] },
        { id:'j2', when:'Mid Jun', title:'First open weekend', body:'Two-day window for viewings.', tags:[{t:'open', c:'sage'}] },
      ],
    },
    {
      key: 'jul', label: 'July - August', subtitle: 'planned', stage: 'Showings', state: 'future',
      events: [
        { id:'jl1', when:'Ongoing', title:'Private viewings', body:"Agent will book; you'll need 24 hr notice.", tags:[{t:'open', c:'sage'}] },
        { id:'jl2', when:'When offers come', title:'Offer review window', body:'Agent presents in writing; you have 48 hr typical to respond.', tags:[{t:'milestone', c:'terra'}] },
      ],
    },
    {
      key: 'sep', label: 'September', subtitle: 'planned', stage: 'Under contract', state: 'future',
      events: [
        { id:'s1', when:'Day of acceptance', title:'Contrato de arras (deposit contract)', body:'Buyer pays 10% deposit. Lawyer drafts; both sides sign.', tags:[{t:'legal', c:'sky'}, {t:'milestone', c:'terra'}] },
        { id:'s2', when:'+2 weeks', title:"Buyer's survey & valuation", body:'If buyer needs mortgage. Allow access.', tags:[{t:'appt', c:'sage'}] },
      ],
    },
    {
      key: 'oct', label: 'October & beyond', subtitle: 'planned', stage: 'Completion', state: 'future',
      events: [
        { id:'o1', when:'Completion day', title:'Escritura at notary · hand over keys', body:'Final payment received. Property transferred. Bring passport, padrón, NIE.', tags:[{t:'milestone', c:'terra'}, {t:'legal', c:'sky'}] },
        { id:'o2', when:'Within 30 days', title:'Notify utilities · cancel community fees', body:'Water, electricity, internet. Update padrón at town hall.', tags:[{t:'house', c:'olive'}] },
        { id:'o3', when:'Move out', title:'Leave Spain', body:'Coordinate with completion date. Storage in Marbella as buffer if needed.', tags:[{t:'house', c:'olive'}] },
      ],
    },
  ],
  documents: [
    { id:'d1', name:'Escritura de compraventa', meta:'Deed · 12 pp · 2021', stat:'have' },
    { id:'d2', name:'IBI receipts 2022-2025', meta:'Property tax · 4 receipts', stat:'have' },
    { id:'d3', name:'Plano catastral', meta:'Cadastral plan · 218 m²', stat:'have' },
    { id:'d4', name:'Cédula de habitabilidad', meta:'Habitation cert · expires 2027', stat:'have' },
    { id:'d5', name:'Nota Simple', meta:'Lawyer requesting · est. 1 week', stat:'wait' },
    { id:'d6', name:'Community fees certificate', meta:'Asked admin Mon 5 May', stat:'wait' },
    { id:'d7', name:'Energy Performance Certificate', meta:'Inspector visit Thu 14 May', stat:'soon' },
    { id:'d8', name:'Listing photos · final', meta:'After Sun 10 May shoot', stat:'soon', folder:true },
  ],
  todos: [
    { id:'td1', title:'Ask lawyer for Nota Simple update', notes:'Send deed reference before Friday.', createdAt:'2026-05-13T10:00:00.000Z', done:false },
    { id:'td2', title:'Confirm EPC inspector arrival time', notes:'Thu 14 May visit.', createdAt:'2026-05-12T10:00:00.000Z', done:false },
    { id:'td3', title:'Send photographer invoice to expenses', notes:'Estudio Mira €420.', createdAt:'2026-05-10T10:00:00.000Z', done:true },
  ],
  contacts: [
    { id:'c1', initials:'MS', color:'#c5664a', name:'Marge Schuurman', role:'Estate agent', org:'Inmobiliaria Sur', phone:'+34 666 12 34 56', email:'marge@inmobiliaria-sur.es' },
    { id:'c2', initials:'AM', color:'#6e8aa8', name:'Álvaro Méndez', role:'Lawyer', org:'Méndez & Pareja Abogados', phone:'+34 952 87 65 43', email:'alvaro@mp-abogados.es' },
    { id:'c3', initials:'EM', color:'#6f7a48', name:'Estudio Mira', role:'Photographer', org:'', phone:'+34 600 11 22 33', email:'hola@estudiomira.es' },
    { id:'c4', initials:'IE', color:'#d4a24a', name:'EPC inspector', role:'Energy certificate', org:'Junta de Andalucía', phone:'+34 951 00 00 00', email:'' },
    { id:'c5', initials:'PL', color:'#8a9b7a', name:'Pepe - plumber', role:'Trusted local', org:'', phone:'+34 600 88 99 00', email:'' },
    { id:'c6', initials:'NB', color:'#46617c', name:'Notary office', role:'Notaría Sierra', org:'For escritura', phone:'+34 952 11 22 33', email:'' },
    { id:'c7', initials:'BK', color:'#9c4a32', name:'Bank - Santander Marbella', role:'For final transfer', org:'', phone:'+34 902 24 24 24', email:'' },
  ],
  notes: [
    { id:'n1', title:"Pricing - agent's view", body:'Comparables €575-€640k. Suggests list at €619k, expect to land €595-605k. Per-sqm comps are noisy - countryside houses are too different.', when:'Mon 5 May' },
    { id:'n2', title:'Tax - CGT exempt', body:'Over 65 + primary residence > 3 yrs. Bring passport + padrón certificate to escritura. Confirmed by lawyer.', when:'Sat 3 May' },
    { id:'n3', title:'After the sale', body:'Storage in Marbella €180/mo if completion timing is awkward. Ferry to Portsmouth - flexible date.', when:'28 Apr' },
  ],
  offers: [
    { id:'o1', when:'5 May', buyer:'Mr & Mrs Henderson', amount:'€555,000', status:'pending', notes:'Verbal via Marge - written offer due Friday. Subject to survey.' },
    { id:'o2', when:'1 May', buyer:'Sr. Romero', amount:'€520,000', status:'declined', notes:'Cash buyer, no chain - but too low. Replied politely declining.' },
  ],
  expenses: [
    { id:'e1', when:'5 May', cat:'Photography', amount:'€420', notes:'Estudio Mira - drone + interior shoot.' },
    { id:'e2', when:'2 May', cat:'Cleaning', amount:'€180', notes:'Pre-shoot deep clean.' },
    { id:'e3', when:'29 Apr', cat:'Energy cert', amount:'€150', notes:'EPC inspector.' },
  ],
  meta: {
    lastBackup: null,
    links: {
      email: '',
      whatsapp: '',
      drive: '',
    },
    backupDrive: '',
    commissions: {
      agentPct: 5,
      lawyerPct: 1,
    },
  },
};

const STORAGE_KEY = 'la-colmena-v1';
const PIN_KEY = 'la-colmena-pin';

const EMPTY = {
  property: {
    name: 'La Colmena Famosa',
    where: 'Colmenar · Málaga',
    price: '€599,000',
    note: 'target asking · pre-listing',
  },
  months: [
    { key: 'apr', label: 'April',           subtitle: '2026',    stage: 'Decision',       state: 'done',   events: [] },
    { key: 'may', label: 'May',             subtitle: 'now',     stage: 'Preparing',      state: 'now',    events: [] },
    { key: 'jun', label: 'June',            subtitle: 'planned', stage: 'Listing',        state: 'future', events: [] },
    { key: 'jul', label: 'July - August',   subtitle: 'planned', stage: 'Showings',       state: 'future', events: [] },
    { key: 'sep', label: 'September',       subtitle: 'planned', stage: 'Under contract', state: 'future', events: [] },
    { key: 'oct', label: 'October & beyond', subtitle: 'planned', stage: 'Completion',     state: 'future', events: [] },
  ],
  documents: [],
  todos: [],
  contacts: [],
  notes: [],
  offers: [],
  expenses: [],
  meta: { lastBackup: null, links: { email: '', whatsapp: '', drive: '' }, backupDrive: '', commissions: { agentPct: 5, lawyerPct: 1 }, fx: { gbpEur: 1.16 } },
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(EMPTY));
    const parsed = JSON.parse(raw);
    return {
      ...EMPTY,
      ...parsed,
      offers: parsed.offers || [],
      expenses: parsed.expenses || [],
      todos: parsed.todos || [],
      meta: {
        ...EMPTY.meta,
        ...(parsed.meta || {}),
        links: { ...EMPTY.meta.links, ...((parsed.meta && parsed.meta.links) || {}) },
        backupDrive: (parsed.meta && parsed.meta.backupDrive) || '',
        commissions: { ...EMPTY.meta.commissions, ...((parsed.meta && parsed.meta.commissions) || {}) },
        fx: { ...EMPTY.meta.fx, ...((parsed.meta && parsed.meta.fx) || {}) },
      },
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(EMPTY));
  }
}

function useStore() {
  const [state, setState] = useState(loadState);
  const t = useRef();
  useEffect(() => {
    clearTimeout(t.current);
    t.current = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e) {}
    }, 150);
  }, [state]);
  return [state, setState];
}

// helpers to mutate inside months/events
function updateEvent(state, eventId, fn) {
  return {
    ...state,
    months: state.months.map(m => ({
      ...m,
      events: m.events.map(ev => ev.id === eventId ? fn(ev) : ev),
    })),
  };
}

function addEvent(state, monthKey, ev) {
  return {
    ...state,
    months: state.months.map(m => m.key === monthKey
      ? { ...m, events: [...m.events, ev] } : m),
  };
}

function deleteEvent(state, eventId) {
  return {
    ...state,
    months: state.months.map(m => ({ ...m, events: m.events.filter(e => e.id !== eventId) })),
  };
}

function moveOrUpdateEvent(state, eventId, monthKey, ev) {
  const monthsWithoutEvent = state.months.map(m => ({
    ...m,
    events: m.events.filter(e => e.id !== eventId),
  }));

  return {
    ...state,
    months: monthsWithoutEvent.map(m => m.key === monthKey
      ? { ...m, events: [...m.events, ev] }
      : m),
  };
}

const uid = () => 'x' + Math.random().toString(36).slice(2, 9);

const MONTH_ORDER = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };

function monthSortValue(month) {
  return MONTH_ORDER[month.key] ?? -1;
}

function eventSortValue(ev, monthKey) {
  if (ev.date) {
    const t = new Date(ev.date + 'T00:00:00').getTime();
    if (!Number.isNaN(t)) return t;
  }

  const when = ev.when || '';
  const match = when.match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?/i);
  const month = match?.[2]?.toLowerCase() || monthKey;
  let day = match ? parseInt(match[1], 10) : 15;

  if (/late/i.test(when)) day = 28;
  if (/mid/i.test(when)) day = 15;
  if (/early/i.test(when)) day = 1;

  const monthIdx = MONTH_ORDER[month];
  if (monthIdx == null) return -Infinity;
  return new Date(2026, monthIdx, day).getTime();
}

// Sort events newest first; fall back to the month bucket and display label for older saved items.
function sortEvents(events, monthKey) {
  return [...events].sort((a, b) => eventSortValue(b, monthKey) - eventSortValue(a, monthKey));
}

function sortMonths(months) {
  return [...months].sort((a, b) => monthSortValue(b) - monthSortValue(a));
}

// Format an ISO date (yyyy-mm-dd) for display, e.g. "Tue 12 May"
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

function draftForEdit(kind, item) {
  const draft = { ...(item || {}) };
  if (kind === 'event' && item) {
    if (!draft.date) {
      const match = String(item.when || '').match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
      if (match) {
        const month = MONTH_ORDER[match[2].toLowerCase()];
        const date = new Date(2026, month, parseInt(match[1], 10));
        draft.date = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      }
    }
    const timeMatch = String(item.when || '').match(/(\d{1,2}:\d{2})(?:\s*(am|pm))?/i);
    draft.when = timeMatch ? timeMatch[0] : '';
  }
  return draft;
}

// -- ICONS --
const I = {
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15z"/><path d="M10 21h4"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>,
  print: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 8V4h10v4"/><path d="M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v6H7z"/><path d="M17 12h.01"/></svg>,
  cal: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>,
  doc: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2 21c.7-3.5 3.6-5.5 7-5.5s6.3 2 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M22 19c-.4-2.2-2.1-3.5-4.5-3.5"/></svg>,
  note: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h14v16l-4-3-3 3-3-3-4 3z"/><path d="M9 9h6M9 12h6"/></svg>,
  plus: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>,
  phone: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A14 14 0 0 1 4 7a3 3 0 0 1 1-3z"/></svg>,
  mail: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>,
  user: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>,
  hex: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M12 3 21 8v8l-9 5-9-5V8z"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13M10 11v7M14 11v7"/></svg>,
  settings: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h0a1.6 1.6 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v0a1.6 1.6 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>,
  download: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v12m-5-5 5 5 5-5"/><path d="M4 20h16"/></svg>,
  upload: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V8m-5 5 5-5 5 5"/><path d="M4 4h16"/></svg>,
  edit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4z"/></svg>,
  check: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7"/></svg>,
  link: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>,
  whatsapp: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.5 8.5 0 1 1-3.4-6.8L21 4l-1 3.5A8.5 8.5 0 0 1 21 11.5z"/><path d="M9.2 9.5c-.2.6 0 1.6.7 2.7s1.6 1.8 2.2 2c.4.1.9 0 1.2-.4l.4-.5c.2-.2.5-.2.7-.1l1.4.6c.3.1.4.5.2.8-.5.7-1.4 1.2-2.4 1.1-1.6-.1-3.1-1-4.2-2.2s-1.8-2.7-1.8-4.3c0-1 .5-1.8 1.2-2.2.3-.2.7 0 .8.3l.5 1.4c.1.2 0 .5-.1.7l-.5.4c-.4.3-.5.7-.3 1z" fill="currentColor" stroke="none"/></svg>,
  tag: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h18l-2 11H5z"/><path d="M8 8V5a4 4 0 0 1 8 0v3"/></svg>,
  coin: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19 6.5a8 8 0 1 0 0 11"/><path d="M4.5 11h11M4.5 13.5h11"/></svg>,
  drive: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>,
  ext: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-8 8"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>,
};

const Tag = ({t, c}) => <span className={`chip ${c||''}`}><span className="dot"></span>{t}</span>;

function openOutlookCompose(email) {
  const address = (email || '').trim();
  if (!address) return;
  const outlookUrl = `ms-outlook://compose?to=${encodeURIComponent(address)}`;
  const mailtoUrl = `mailto:${encodeURIComponent(address)}`;
  window.location.href = outlookUrl;
  setTimeout(() => {
    if (document.visibilityState === 'visible') window.location.href = mailtoUrl;
  }, 800);
}

function whatsappUrl(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

function formatEuroInput(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `€${Number(digits).toLocaleString('en-GB')}` : '';
}

function cleanMoneyText(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  return text.replace(/^([^0-9-])(?=\d)/, '\u20ac').replace(/[\uFFFDА]/g, '\u20ac');
}

function offerSortValue(offer, index) {
  if (offer.decisionDate) {
    const parsed = new Date(offer.decisionDate);
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime();
  }
  const when = offer.decisionDate || offer.when || '';
  const match = String(when).match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?/i);
  if (match) {
    const monthKey = (match[2] || '').toLowerCase();
    const monthIdx = MONTH_ORDER[monthKey];
    if (monthIdx != null) return new Date(2026, monthIdx, parseInt(match[1], 10)).getTime();
  }
  return -index;
}

function normalizeBuyerOffers(buyer) {
  const history = Array.isArray(buyer?.offers) ? buyer.offers : [];
  if (history.length) {
    return history.map((offer, index) => ({
      id: offer.id || `hist-${index}`,
      amount: cleanMoneyText(offer.amount) || '',
      when: offer.when || '',
      status: offer.status || 'pending',
      decisionDate: offer.decisionDate || '',
      notes: offer.notes || '',
    }));
  }
  if (buyer?.amount || buyer?.when || buyer?.status || buyer?.decisionDate) {
    return [{
      id: buyer.offerId || 'legacy-offer',
      amount: cleanMoneyText(buyer.amount) || '',
      when: buyer.when || '',
      status: buyer.status || 'pending',
      decisionDate: buyer.decisionDate || '',
      notes: buyer.offerNotes || '',
    }];
  }
  return [];
}

function currentBuyerOffer(buyer) {
  const history = normalizeBuyerOffers(buyer);
  return history.find(o => String(o.status || '').toLowerCase() === 'accepted') || history[history.length - 1] || null;
}

function latestAcceptedOffer(offers) {
  return (offers || [])
    .flatMap((buyer, buyerIndex) => normalizeBuyerOffers(buyer).map((offer, offerIndex) => ({
      offer: { ...offer, buyer: buyer.buyer, buyerId: buyer.id, visitDate: buyer.visitDate },
      index: buyerIndex * 100 + offerIndex,
    })))
    .filter(({ offer }) => ['accepted', 'received'].includes(String(offer.status || '').toLowerCase()))
    .sort((a, b) => offerSortValue(b.offer, b.index) - offerSortValue(a.offer, a.index))[0]?.offer || null;
}

function icsEscape(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function icsDate(value) {
  return value.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function downloadCalendarEvent(event) {
  if (!event.date || !event.title) return;

  const timeMatch = String(event.when || '').match(/(\d{1,2})(?::(\d{2}))?/);
  const hours = timeMatch ? String(Math.min(parseInt(timeMatch[1], 10), 23)).padStart(2, '0') : '09';
  const minutes = timeMatch?.[2] ? timeMatch[2] : '00';
  const start = new Date(`${event.date}T${hours}:${minutes}:00`);
  if (Number.isNaN(start.getTime())) return;

  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  const stamp = icsDate(new Date().toISOString());
  const uidValue = `${event.id || uid()}@la-colmena`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//La Colmena//Sale Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uidValue}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${icsDate(start.toISOString())}`,
    `DTEND:${icsDate(end.toISOString())}`,
    `SUMMARY:${icsEscape(event.title)}`,
    event.body ? `DESCRIPTION:${icsEscape(event.body)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');

  const blob = new Blob([lines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeTitle = String(event.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
  a.href = url;
  a.download = `${safeTitle}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// -- Property strip (top of timeline) --
const PropertyStrip = ({ property, acceptedOffer }) => {
  const price = cleanMoneyText(acceptedOffer?.amount || property.price);
  const note = acceptedOffer ? `Accepted offer - ${acceptedOffer.buyer || 'buyer'}` : property.note;
  return (
    <div className="prop">
      <div className="prop-img" />

      <div className="prop-info">
        <div className="nm">{property.name}</div>
        <div className="lo">{property.where}</div>
        <div className="pr">{price}</div>
        {note && note !== 'target asking · pre-listing' && <div className="ts">{note}</div>}
      </div>
    </div>
  );
};

// -- Today banner - finds the next not-done event --
const TodayBanner = ({ state, onTap }) => {
  const upcoming = useMemo(() => {
    const today = new Date(); today.setHours(0,0,0,0);
    const cutoff = new Date(today); cutoff.setDate(cutoff.getDate() + 7);
    const monthIdx = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
    const out = [];
    for (const m of state.months) {
      const mIdx = monthIdx[m.key];
      for (const ev of m.events) {
        if (ev.done) continue;
        let date = null;
        const w = (ev.when || '').toLowerCase();
        if (ev.today || w.includes('today')) {
          date = new Date(today);
        } else {
          const match = (ev.when || '').match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)?/i);
          if (match) {
            const day = parseInt(match[1], 10);
            const mn = match[2] ? match[2].toLowerCase() : null;
            const useM = mn ? monthIdx[mn] : (mIdx != null ? mIdx : null);
            if (useM != null && day >= 1 && day <= 31) {
              date = new Date(today.getFullYear(), useM, day);
            }
          }
        }
        if (date && date >= today && date <= cutoff) out.push({ ev, date });
      }
    }
    out.sort((a, b) => a.date - b.date);
    return out;
  }, [state.months]);

  if (upcoming.length === 0) return null;
  const first = upcoming[0].ev;
  const summary = upcoming.length === 1
    ? `${first.when} - ${first.title}`
    : `${upcoming.length} events in the next 7 days · next: ${first.title}`;
  return (
    <div className="today-banner" onClick={() => onTap(first)}>
      <div className="ic">{I.bell}</div>
      <div style={{flex:1, minWidth: 0}}>
        <div className="ttl">Upcoming</div>
        <div className="body">{summary}</div>
      </div>
    </div>
  );
};

// -- Timeline view --
function TimelineView({ state, onEvent }) {
  return (
    <div>
      <TodayBanner state={state} onTap={onEvent} />

      {sortMonths(state.months).map(m => (
        <section key={m.key}>
          {sortEvents(m.events, m.key).map(ev => (
            <div key={ev.id}
              className={`ev ${ev.now ? 'now' : ''} ${ev.today && !ev.done ? 'today' : ''} ${ev.done ? 'done' : ''}`}
              onClick={() => onEvent(ev)}>
              <div className="ev-when">{ev.when}</div>
              <div className="ev-ttl">{ev.title}</div>
              {ev.body && <div className="ev-body">{ev.body}</div>}
              {ev.userNote && (
                <div style={{marginTop: 8, padding: '8px 10px', background:'rgba(212,162,74,.10)', border:'1px solid rgba(212,162,74,.3)', borderRadius: 9, fontSize: 12.5, color:'var(--ink-2)', lineHeight: 1.45}}>
                  <strong style={{color: 'var(--ink)'}}>Your note:</strong> {ev.userNote}
                </div>
              )}
              {ev.tags?.length > 0 && (
                <div className="ev-tags">
                  {ev.tags.map((t,i) => <Tag key={i} {...t} />)}
                </div>
              )}
              {ev.people?.length > 0 && (
                <div className="ev-att">
                  {ev.people.map((p, i) => (
                    <div key={i} className="ev-att-row">
                      {I.user}<span>Linked: <span className="who">{p}</span></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

// -- To do view --
function TodosView({ state, setState, onAdd, onEdit, printTodoIds }) {
  const allItems = [...(state.todos || [])].sort((a, b) => {
    if (!!a.done !== !!b.done) return a.done ? 1 : -1;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
  const printSet = printTodoIds ? new Set(printTodoIds) : null;
  const items = printSet ? allItems.filter(todo => printSet.has(todo.id)) : allItems;
  const outstandingCount = allItems.filter(todo => !todo.done).length;
  const toggleTodo = (todo) => {
    setState(s => ({
      ...s,
      todos: (s.todos || []).map(t => t.id === todo.id ? { ...t, done: !t.done, doneAt: !t.done ? new Date().toISOString() : '' } : t),
    }));
  };

  return (
    <div>
      <div className="docs-h">
        <b>To do</b>
        <span className="add" onClick={onAdd}>+ Add</span>
      </div>
      <div style={{color:'var(--ink-3)', fontSize:12.5, padding:'0 4px 8px'}}>
        {outstandingCount} {outstandingCount === 1 ? 'task' : 'tasks'} outstanding
      </div>

      {items.map(todo => (
        <div key={todo.id} className={`todo ${todo.done ? 'done' : ''}`} onClick={() => onEdit(todo)}>
          <button
            className="todo-check"
            onClick={e => { e.stopPropagation(); toggleTodo(todo); }}
            aria-label={todo.done ? 'Mark not done' : 'Mark done'}>
            {todo.done && I.check}
          </button>
          <div className="todo-info">
            <div className="nm">{todo.title || 'Untitled task'}</div>
            {todo.notes && <div className="notes">{todo.notes}</div>}
            {todo.createdAt && <div className="when">{new Date(todo.createdAt).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' })}</div>}
          </div>
        </div>
      ))}
      {items.length === 0 && (
        <div style={{padding:24, textAlign:'center', color:'var(--ink-3)', fontSize:13}}>
          No to do items yet. Tap + Add to create one.
        </div>
      )}
    </div>
  );
}

// -- Contacts view --
function ContactsView({ state, setState, onAdd, onEdit }) {
  const [phoneChoice, setPhoneChoice] = React.useState(null);
  const [whatsappChoice, setWhatsappChoice] = React.useState(null);
  const getPhones = c => [c.phone, c.phone2].map(p => (p || '').trim()).filter(Boolean);
  const handlePhone = (contact, phones, e) => {
    e.preventDefault();
    if (phones.length === 1) {
      window.location.href = `tel:${phones[0]}`;
      return;
    }
    if (phones.length > 1) setPhoneChoice({ contact, phones });
  };
  const handleWhatsApp = (contact, phones, e) => {
    e.preventDefault();
    if (phones.length === 1) {
      window.location.href = whatsappUrl(phones[0]);
      return;
    }
    if (phones.length > 1) setWhatsappChoice({ contact, phones });
  };

  return (
    <div>
      <div className="docs-h">
        <b>Contacts</b>
        <span className="add" onClick={onAdd}>+ Add</span>
      </div>
      <div style={{color:'var(--ink-3)', fontSize:12.5, padding:'0 4px 8px'}}>
        Tap row to edit · tap icons to call, WhatsApp, or email
      </div>

      {state.contacts.map(c => {
        const phones = getPhones(c);
        return (
          <div key={c.id} className="ct" onClick={() => onEdit(c)}>
            <span className="av" style={{background: c.color}}>{c.initials}</span>
            <div className="ct-info">
              <div className="nm">{c.name}</div>
              <div className="role">{c.role}</div>
              {c.org && <div className="org">{c.org}</div>}
            </div>
            <div className="ct-actions" onClick={e => e.stopPropagation()}>
              {phones.length > 0 && (
                <a
                  href={phones.length === 1 ? `tel:${phones[0]}` : '#'}
                  onClick={e => handlePhone(c, phones, e)}
                  title={phones.length === 1 ? phones[0] : 'Choose phone number'}
                  aria-label={phones.length === 1 ? `Call ${phones[0]}` : `Choose phone number for ${c.name}`}>
                  {I.phone}
                </a>
              )}
              {phones.length > 0 && (
                <a
                  className="whatsapp-action"
                  href={phones.length === 1 ? whatsappUrl(phones[0]) : '#'}
                  onClick={e => handleWhatsApp(c, phones, e)}
                  title={phones.length === 1 ? `WhatsApp ${phones[0]}` : 'Choose WhatsApp number'}
                  aria-label={phones.length === 1 ? `WhatsApp ${phones[0]}` : `Choose WhatsApp number for ${c.name}`}>
                  {I.whatsapp}
                </a>
              )}
              {c.email && (
                <a
                  className="email-action"
                  href={`ms-outlook://compose?to=${encodeURIComponent(c.email)}`}
                  onClick={e => { e.preventDefault(); openOutlookCompose(c.email); }}
                  title={`Email ${c.email} in Outlook`}
                  aria-label={`Email ${c.email} in Outlook`}>
                  {I.mail}
                </a>
              )}
            </div>
          </div>
        );
      })}
      <PhoneChoiceSheet choice={phoneChoice} onClose={() => setPhoneChoice(null)} />
      <WhatsAppChoiceSheet choice={whatsappChoice} onClose={() => setWhatsappChoice(null)} />
    </div>
  );
}

function PhoneChoiceSheet({ choice, onClose }) {
  if (!choice) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet phone-sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>Choose number</h3>
        <div className="sub">{choice.contact.name}</div>
        <div className="phone-options">
          {choice.phones.map((phone, index) => (
            <a key={`${phone}-${index}`} className="phone-option" href={`tel:${phone}`} onClick={onClose}>
              {I.phone}
              <span>
                <b>{index === 0 ? 'Phone 1' : 'Phone 2'}</b>
                <small>{phone}</small>
              </span>
            </a>
          ))}
        </div>
        <div className="actions">
          <button className="ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function WhatsAppChoiceSheet({ choice, onClose }) {
  if (!choice) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet phone-sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>Choose WhatsApp number</h3>
        <div className="sub">{choice.contact.name}</div>
        <div className="phone-options">
          {choice.phones.map((phone, index) => (
            <a key={`${phone}-${index}`} className="phone-option" href={whatsappUrl(phone)} onClick={onClose}>
              {I.whatsapp}
              <span>
                <b>{index === 0 ? 'Phone 1' : 'Phone 2'}</b>
                <small>{phone}</small>
              </span>
            </a>
          ))}
        </div>
        <div className="actions">
          <button className="ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function TodoPrintSheet({ open, todos, selectedIds, setSelectedIds, onClose, onPrintAll, onPrintSelection }) {
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    if (open) setChoosing(false);
  }, [open]);

  if (!open) return null;

  const sorted = [...(todos || [])].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const selected = new Set(selectedIds || []);
  const toggle = (id) => {
    setSelectedIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
  };

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>Print To do</h3>
        <div className="sub">Do you want to print all To do items or a selection?</div>

        {!choosing ? (
          <>
            <div className="actions">
              <button onClick={onPrintAll}>Print All</button>
              <button className="ghost" onClick={() => setChoosing(true)}>Choose</button>
            </div>
            <button onClick={onClose} style={{marginTop:10, width:'100%', padding:11, borderRadius:12, background:'transparent', border:'1px solid var(--line)', color:'var(--ink-2)', fontWeight:600, fontSize:13.5, cursor:'pointer'}}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <div className="todo-pick-list">
              {sorted.map(todo => (
                <label key={todo.id} className={`todo-pick ${selected.has(todo.id) ? 'selected' : ''}`}>
                  <input type="checkbox" checked={selected.has(todo.id)} onChange={() => toggle(todo.id)} />
                  <span>
                    <b>{todo.title || 'Untitled task'}</b>
                    {todo.notes && <small>{todo.notes}</small>}
                  </span>
                </label>
              ))}
            </div>
            <div className="actions">
              <button className="ghost" onClick={() => setChoosing(false)}>Back</button>
              <button onClick={onPrintSelection} disabled={selected.size === 0} style={{opacity: selected.size === 0 ? .55 : 1}}>Print</button>
            </div>
            <button onClick={onClose} style={{marginTop:10, width:'100%', padding:11, borderRadius:12, background:'transparent', border:'1px solid var(--line)', color:'var(--ink-2)', fontWeight:600, fontSize:13.5, cursor:'pointer'}}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// -- Notes view --
function NotesView({ state, setState, onAdd, onEdit }) {
  return (
    <div>
      <div className="docs-h">
        <b>Notes & decisions</b>
        <span className="add" onClick={onAdd}>+ New</span>
      </div>
      {state.notes.map(n => (
        <div key={n.id} className="note" onClick={() => onEdit(n)}>
          <h4>{n.title}</h4>
          <p>{n.body}</p>
          <div className="when">{I.cal} {n.when}</div>
        </div>
      ))}
      {state.notes.length === 0 && (
        <div style={{padding: 24, textAlign:'center', color: 'var(--ink-3)', fontSize: 13}}>
          No notes yet. Tap + New to add one.
        </div>
      )}
    </div>
  );
}

// -- Detail sheet for an event --
function EventSheet({ event, state, setState, onClose }) {
  const [note, setNote] = useState(event?.userNote || '');
  useEffect(() => { setNote(event?.userNote || ''); }, [event?.id]);
  if (!event) return null;
  const save = () => {
    setState(s => updateEvent(s, event.id, ev => ({ ...ev, userNote: note })));
    onClose();
  };
  const toggleDone = () => {
    setState(s => updateEvent(s, event.id, ev => ({ ...ev, done: !ev.done })));
    onClose();
  };
  const del = () => {
    if (!confirm(`Delete "${event.title}"?`)) return;
    setState(s => deleteEvent(s, event.id));
    onClose();
  };

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>{event.title}</h3>
        <div className="sub">{event.when}</div>

        {event.body && (
          <div style={{padding:'10px 0', fontSize:13.5, color:'var(--ink-2)', lineHeight:1.5}}>
            {event.body}
          </div>
        )}

        {event.tags?.length > 0 && (
          <div className="row">
            <div className="lbl">Tags</div>
            <div className="val" style={{display:'flex', gap:6, flexWrap:'wrap'}}>
              {event.tags.map((t,i) => <Tag key={i} {...t} />)}
            </div>
          </div>
        )}

        {event.people?.length > 0 && (
          <div className="row">
            <div className="lbl">People</div>
            <div className="val">{event.people.join(', ')}</div>
          </div>
        )}

        <div className="row" style={{flexDirection:'column', alignItems:'stretch', gap: 6, paddingTop: 14}}>
          <div className="lbl">Your note</div>
          <textarea placeholder="Add a personal note about this…" value={note} onChange={e => setNote(e.target.value)}></textarea>
        </div>

        <div className="actions">
          <button className="ghost" onClick={toggleDone}>{event.done ? 'Mark not done' : 'Mark done'}</button>
          <button onClick={save}>Save note</button>
        </div>
        <button onClick={del} style={{marginTop:10, width:'100%', padding:11, borderRadius:12, background:'transparent', border:'1px solid var(--line)', color:'var(--terracotta-deep)', fontWeight:600, fontSize:13.5, cursor:'pointer'}}>
          Delete Task
        </button>
      </div>
    </div>
  );
}

// -- Generic edit sheet (contact / note / new event / new todo) --
function EditSheet({ kind, item, state, setState, onClose }) {
  const [draft, setDraft] = useState(draftForEdit(kind, item));
  useEffect(() => { setDraft(draftForEdit(kind, item)); }, [kind, item]);
  if (!kind) return null;

  const isNew = !item?.id;

  const save = () => {
    if (kind === 'contact') {
      const initials = (draft.initials || (draft.name || '').split(/\s+/).slice(0,2).map(s => s[0]).join('').toUpperCase().slice(0,2) || '··');
      const c = { ...draft, initials, color: draft.color || '#8a7969', id: draft.id || uid() };
      setState(s => ({ ...s, contacts: isNew ? [...s.contacts, c] : s.contacts.map(x => x.id === c.id ? c : x) }));
    } else if (kind === 'note') {
      const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      const n = { ...draft, id: draft.id || uid(), when: draft.when || today };
      setState(s => ({ ...s, notes: isNew ? [n, ...s.notes] : s.notes.map(x => x.id === n.id ? n : x) }));
    } else if (kind === 'event') {
      // Build a display "when" from date + time note, so the timeline looks consistent
      const dateLabel = draft.date ? fmtDate(draft.date) : '';
      const timeNote = (draft.when || '').trim();
      const whenDisplay = [dateLabel, timeNote].filter(Boolean).join(' · ') || dateLabel || timeNote;
      const ev = { ...draft, addToOutlook: undefined, id: draft.id || uid(), when: whenDisplay };
      // Auto-route into the right month bucket based on the chosen date
      let monthKey = draft.monthKey;
      if (draft.date) {
        const m = new Date(draft.date + 'T00:00:00').getMonth();
        const map = { 3:'apr', 4:'may', 5:'jun', 6:'jul', 7:'jul', 8:'sep', 9:'oct', 10:'oct', 11:'oct' };
        monthKey = map[m] || monthKey || 'may';
      }
      monthKey = monthKey || 'may';
      setState(s => isNew ? addEvent(s, monthKey, ev) : moveOrUpdateEvent(s, ev.id, monthKey, ev));
      if (draft.addToOutlook) setTimeout(() => downloadCalendarEvent(ev), 0);
    } else if (kind === 'doc') {
      const d = { ...draft, id: draft.id || uid(), stat: draft.stat || 'wait' };
      setState(s => ({ ...s, documents: isNew ? [...s.documents, d] : s.documents.map(x => x.id === d.id ? d : x) }));
    } else if (kind === 'todo') {
      const todo = { ...draft, id: draft.id || uid(), createdAt: draft.createdAt || new Date().toISOString(), done: !!draft.done };
      setState(s => ({ ...s, todos: isNew ? [todo, ...(s.todos || [])] : (s.todos || []).map(x => x.id === todo.id ? todo : x) }));
    } else if (kind === 'offer') {
      const today = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short' });
      let history = normalizeBuyerOffers(draft).map((offer, index) => ({
        ...offer,
        id: offer.id || uid(),
        amount: formatEuroInput(offer.amount),
        when: offer.when || today,
        status: offer.status || 'pending',
      }));
      if (!history.length) {
        history = [{ id: uid(), amount: formatEuroInput(draft.amount), when: draft.when || today, status: draft.status || 'pending', decisionDate: draft.decisionDate || '', notes: draft.offerNotes || '' }];
      }
      const current = history.find(offer => String(offer.status || '').toLowerCase() === 'accepted') || history[0];
      const o = { ...draft, id: draft.id || uid(), offers: history, amount: current?.amount || '', when: current?.when || today, status: current?.status || 'pending', decisionDate: current?.decisionDate || '' };
      setState(s => ({ ...s, offers: isNew ? [o, ...(s.offers||[])] : (s.offers||[]).map(x => x.id === o.id ? o : x) }));
    } else if (kind === 'expense') {
      const today = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short' });
      const e = { ...draft, id: draft.id || uid(), when: draft.when || today };
      setState(s => ({ ...s, expenses: isNew ? [e, ...(s.expenses||[])] : (s.expenses||[]).map(x => x.id === e.id ? e : x) }));
    }
    onClose();
  };

  const del = () => {
    if (!confirm('Delete?')) return;
    if (kind === 'contact') setState(s => ({ ...s, contacts: s.contacts.filter(x => x.id !== item.id) }));
    else if (kind === 'note') setState(s => ({ ...s, notes: s.notes.filter(x => x.id !== item.id) }));
    else if (kind === 'event') setState(s => deleteEvent(s, item.id));
    else if (kind === 'doc') setState(s => ({ ...s, documents: s.documents.filter(x => x.id !== item.id) }));
    else if (kind === 'todo') setState(s => ({ ...s, todos: (s.todos || []).filter(x => x.id !== item.id) }));
    else if (kind === 'offer') setState(s => ({ ...s, offers: (s.offers||[]).filter(x => x.id !== item.id) }));
    else if (kind === 'expense') setState(s => ({ ...s, expenses: (s.expenses||[]).filter(x => x.id !== item.id) }));
    onClose();
  };

  const fld = (label, key, opts={}) => (
    <div className="row" style={{flexDirection:'column', alignItems:'stretch', gap: 4}}>
      <div className="lbl">{label}</div>
      {opts.long ? (
        <textarea value={draft[key]||''} onChange={e => setDraft({...draft, [key]: e.target.value})} placeholder={opts.placeholder || ''}/>
      ) : opts.select ? (
        <select value={draft[key]||''} onChange={e => setDraft({...draft, [key]: e.target.value})}
          style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--bg)', font:'inherit'}}>
          {opts.select.map(o => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
        </select>
      ) : (
        <input type={opts.type || 'text'} inputMode={opts.inputMode || undefined} value={draft[key]||''} onChange={e => setDraft({...draft, [key]: opts.format ? opts.format(e.target.value) : e.target.value})} placeholder={opts.placeholder || ''}
          style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--bg)', font:'inherit', color:'var(--ink)', width:'100%'}}/>
      )}
    </div>
  );

  const buyerOffers = normalizeBuyerOffers(draft);
  const visibleBuyerOffers = buyerOffers.length ? buyerOffers : [{ id:'draft-offer', amount:'', when:'', status:'pending', decisionDate:'', notes:'' }];
  const updateBuyerOffer = (index, patch) => setDraft(d => {
    const offers = normalizeBuyerOffers(d);
    const base = offers.length ? offers : [{ id: uid(), amount:'', when:'', status:'pending', decisionDate:'', notes:'' }];
    const next = base.map((offer, i) => i === index ? { ...offer, ...patch } : offer);
    return { ...d, offers: next };
  });
  const addBuyerOffer = () => setDraft(d => ({ ...d, offers: [...normalizeBuyerOffers(d), { id: uid(), amount:'', when:'', status:'pending', decisionDate:'', notes:'' }] }));
  const removeBuyerOffer = (index) => setDraft(d => ({ ...d, offers: normalizeBuyerOffers(d).filter((_, i) => i !== index) }));

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>
          {kind === 'offer' && isNew ? 'New Buyer' : `${isNew ? 'New ' : 'Edit '}${
           kind === 'contact' ? 'contact' :
           kind === 'note' ? 'note' :
           kind === 'event' ? 'timeline event' :
           kind === 'todo' ? 'to do item' :
           kind === 'offer' ? 'offer' :
           kind === 'expense' ? 'expense' : 'document'}`}
        </h3>

        {kind === 'contact' && <>
          {fld('Name', 'name', {placeholder:'e.g. Marge Schuurman'})}
          {fld('Role', 'role', {placeholder:'Lawyer, agent, plumber…'})}
          {fld('Organisation', 'org')}
          {fld('Phone', 'phone', {type:'tel', placeholder:'+34 …'})}
          {fld('Phone 2', 'phone2', {type:'tel', placeholder:'+34 …'})}
          {fld('Email', 'email', {type:'email'})}
        </>}

        {kind === 'note' && <>
          {fld('Title', 'title', {placeholder:'Pricing, tax, logistics…'})}
          {fld('Body', 'body', {long:true, placeholder:'What you decided, why, what to remember.'})}
        </>}

        {kind === 'event' && <>
          {fld('What', 'title', {placeholder:'e.g. Call surveyor'})}
          {fld('Date', 'date', {type:'date'})}
          {fld('Time / note (optional)', 'when', {placeholder:'e.g. 10:00, or “all day”'})}
          {fld('Notes', 'body', {long:true})}
          {!isNew && (
            <button type="button"
              onClick={() => setDraft(d => ({ ...d, done: !d.done, doneAt: !d.done ? new Date().toISOString() : '' }))}
              style={{
                width:'100%', marginTop:8, padding:11, borderRadius:12, cursor:'pointer',
                background: draft.done ? 'rgba(111,122,72,.16)' : 'var(--bg)',
                border: draft.done ? '1px solid var(--olive)' : '1px solid var(--line)',
                color: draft.done ? 'var(--olive)' : 'var(--ink-2)',
                font:'700 13px Inter',
                display:'flex', alignItems:'center', justifyContent:'center', gap:7,
              }}>
              <span style={{display:'inline-flex', width:15, height:15}}>{draft.done ? I.check : I.hex}</span>
              Completed
            </button>
          )}
          {isNew && (
            <label className="calendar-option">
              <input
                type="checkbox"
                checked={!!draft.addToOutlook}
                onChange={e => setDraft({...draft, addToOutlook: e.target.checked})}
              />
              <span>
                <b>Add to Gmail</b>
                <small>Create a calendar file after saving.</small>
              </span>
            </label>
          )}
        </>}

        {kind === 'doc' && <>
          {fld('Name', 'name', {placeholder:'e.g. Survey report'})}
          {fld('Drive link', 'link', {placeholder:'https://drive.google.com/…'})}
          {fld('Status', 'stat', { select: [
            {value:'have', label:'Have it'}, {value:'wait', label:'Waiting'}, {value:'soon', label:'Coming up'}
          ]})}
        </>}

        {kind === 'todo' && <>
          {fld('Task', 'title', {placeholder:'e.g. Call lawyer'})}
          {fld('Notes', 'notes', {long:true, placeholder:'Optional details, names, or dates.'})}
          <button type="button"
            onClick={() => setDraft(d => ({ ...d, done: !d.done, doneAt: !d.done ? new Date().toISOString() : '' }))}
            style={{
              width:'100%', marginTop:8, padding:11, borderRadius:12, cursor:'pointer',
              background: draft.done ? 'rgba(111,122,72,.16)' : 'var(--bg)',
              border: draft.done ? '1px solid var(--olive)' : '1px solid var(--line)',
              color: draft.done ? 'var(--olive)' : 'var(--ink-2)',
              font:'700 13px Inter',
              display:'flex', alignItems:'center', justifyContent:'center', gap:7,
            }}>
            <span style={{display:'inline-flex', width:15, height:15}}>{draft.done ? I.check : I.hex}</span>
            Completed
          </button>
        </>}

        {kind === 'offer' && <>
          {fld('Buyer', 'buyer', {placeholder:'e.g. Mr & Mrs Henderson'})}
          {fld('Visit date', 'visitDate', {placeholder:'e.g. 12 May'})}
          {fld('Notes / feedback', 'notes', {long:true, placeholder:'Viewing feedback, buyer position, conditions, who introduced them...'})}

          <div className="row" style={{flexDirection:'column', alignItems:'stretch', gap:8}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
              <div className="lbl">Offers</div>
              <button type="button" onClick={addBuyerOffer}
                style={{border:'1px solid var(--line)', background:'var(--bg)', color:'var(--terracotta-deep)', borderRadius:10, padding:'7px 10px', font:'700 12px Inter', cursor:'pointer'}}>+ Add offer</button>
            </div>
            {visibleBuyerOffers.map((offer, index) => {
              const status = offer.status || 'pending';
              return (
                <div key={offer.id || index} style={{border:'1px solid var(--line)', borderRadius:12, background:'var(--bg)', padding:10, display:'flex', flexDirection:'column', gap:8}}>
                  <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8}}>
                    <input inputMode="numeric" value={offer.amount || ''} onChange={e => updateBuyerOffer(index, { amount: formatEuroInput(e.target.value) })} placeholder="€555,000"
                      style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--paper)', font:'600 13px Inter', color:'var(--ink)', minWidth:0}}/>
                    <input value={offer.when || ''} onChange={e => updateBuyerOffer(index, { when: e.target.value })} placeholder="Date received"
                      style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--paper)', font:'600 13px Inter', color:'var(--ink)', minWidth:0}}/>
                  </div>
                  <div style={{display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:6}}>
                    {[
                      {v:'pending',  l:'Pending',  c:'ochre'},
                      {v:'accepted', l:'Accepted', c:'olive'},
                      {v:'declined', l:'Declined', c:'terra'},
                    ].map(opt => {
                      const active = status === opt.v;
                      return (
                        <button key={opt.v} type="button"
                          onClick={() => {
                            const today = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
                            updateBuyerOffer(index, {
                              status: opt.v,
                              decisionDate: (opt.v === 'accepted' || opt.v === 'declined') ? (offer.decisionDate || today) : '',
                            });
                          }}
                          style={{
                            padding:'9px 5px', borderRadius:10, fontSize:12, fontWeight:700, cursor:'pointer',
                            background: active ? (opt.c === 'olive' ? 'rgba(111,122,72,.18)' : opt.c === 'terra' ? 'rgba(197,102,74,.16)' : 'rgba(212,162,74,.22)') : 'var(--paper)',
                            border: active ? `1px solid ${opt.c === 'olive' ? '#6f7a48' : opt.c === 'terra' ? 'var(--terracotta-deep)' : '#a87b1f'}` : '1px solid var(--line)',
                            color: active ? (opt.c === 'olive' ? '#4a5a3a' : opt.c === 'terra' ? 'var(--terracotta-deep)' : '#8a6a20') : 'var(--ink-2)',
                          }}>{opt.l}</button>
                      );
                    })}
                  </div>
                  {(status === 'accepted' || status === 'declined') && (
                    <input value={offer.decisionDate || ''} onChange={e => updateBuyerOffer(index, { decisionDate: e.target.value })} placeholder={status === 'accepted' ? 'Date accepted' : 'Date declined'}
                      style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--paper)', font:'600 13px Inter', color:'var(--ink)'}}/>
                  )}
                  <input value={offer.notes || ''} onChange={e => updateBuyerOffer(index, { notes: e.target.value })} placeholder="Offer note, conditions, follow-up..."
                    style={{padding:10, borderRadius:10, border:'1px solid var(--line)', background:'var(--paper)', font:'500 13px Inter', color:'var(--ink)'}}/>
                  {visibleBuyerOffers.length > 1 && (
                    <button type="button" onClick={() => removeBuyerOffer(index)}
                      style={{alignSelf:'flex-start', border:0, background:'transparent', color:'var(--terracotta-deep)', font:'700 12px Inter', padding:'2px 0', cursor:'pointer'}}>Delete offer</button>
                  )}
                </div>
              );
            })}
          </div>
        </>}

        {kind === 'expense' && <>
          {fld('Category', 'cat', {placeholder:'e.g. Photography, Legal, EPC'})}
          {fld('Amount', 'amount', {placeholder:'€420'})}
          {fld('Date', 'when', {placeholder:'e.g. 5 May'})}
          {fld('Notes', 'notes', {long:true, placeholder:'Who paid, invoice ref, what for…'})}
        </>}

        <div className="actions">
          <button className="ghost" onClick={onClose}>Cancel</button>
          <button onClick={save}>{isNew ? 'Add' : 'Save'}</button>
        </div>
        {!isNew && (kind === 'contact' || kind === 'note' || kind === 'event' || kind === 'doc' || kind === 'todo' || kind === 'offer' || kind === 'expense') && (
          <button onClick={del} style={{marginTop:10, width:'100%', padding:11, borderRadius:12, background:'transparent', border:'1px solid var(--line)', color:'var(--terracotta-deep)', fontWeight:600, fontSize:13.5, cursor:'pointer'}}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

// -- Settings sheet (export / import / reset) --
function SettingsSheet({ state, setState, onClose, open, pinEnabled, onPinSet, onPinClear }) {
  const importRef = useRef();
  const [pinDraft, setPinDraft] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  useEffect(() => {
    if (open) {
      setPinDraft('');
      setPinMsg('');
    }
  }, [open]);

  if (!open) return null;

  const makeBackupFile = () => {
    const data = JSON.stringify(state, null, 2);
    const today = new Date().toISOString().slice(0,10);
    return new File([data], `la-colmena-backup-${today}.json`, { type: 'application/json' });
  };

  const downloadBackup = (file) => {
    const blob = file instanceof Blob ? file : new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file?.name || `la-colmena-backup-${new Date().toISOString().slice(0,10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  const markBackedUp = () => {
    setState(s => ({ ...s, meta: { ...s.meta, lastBackup: new Date().toISOString() } }));
  };

  const exportBackup = () => {
    const file = makeBackupFile();
    downloadBackup(file);
    markBackedUp();
    onClose();
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(r.result);
        if (!parsed.months || !parsed.contacts) throw new Error('not a valid backup');
        if (confirm('Replace all current data with this backup? This cannot be undone.')) {
          setState(parsed);
          onClose();
        }
      } catch (err) {
        alert('Could not read this file as a La Colmena backup.\n' + err.message);
      }
    };
    r.readAsText(file);
  };

  const startEmpty = () => {
    if (confirm('Clear everything and start with an empty planner? Your edits will be lost.')) {
      setState(JSON.parse(JSON.stringify(EMPTY)));
      onClose();
    }
  };
  const loadSample = () => {
    if (confirm('Replace current data with sample example data? Your edits will be lost.')) {
      setState(JSON.parse(JSON.stringify(SEED)));
      onClose();
    }
  };

  const lastB = state.meta?.lastBackup
    ? new Date(state.meta.lastBackup).toLocaleString('en-GB', { weekday:'short', day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })
    : 'never';
  const savePin = () => {
    if (!/^\d{4}$/.test(pinDraft)) {
      setPinMsg('Enter exactly 4 digits.');
      return;
    }
    onPinSet(pinDraft);
    setPinDraft('');
    setPinMsg('PIN saved.');
  };
  const clearPin = () => {
    if (!pinEnabled) return;
    if (confirm('Remove the PIN lock from this device?')) {
      onPinClear();
      setPinDraft('');
      setPinMsg('PIN removed.');
    }
  };
  const currentGbpEur = Number(state.meta?.fx?.gbpEur ?? (state.meta?.fx?.eurGbp ? (1 / state.meta.fx.eurGbp) : 1.16));
  const setGbpEur = (value) => {
    const next = Math.max(0, Number(Number(value || 0).toFixed(2)));
    setState(s => ({ ...s, meta: { ...s.meta, fx: { ...(s.meta?.fx || {}), gbpEur: next } } }));
  };
  const nudgeGbpEur = (delta) => setGbpEur((isFinite(currentGbpEur) ? currentGbpEur : 1.16) + delta);
  const backupSection = (
    <>
      {/* - Backup - */}
      <div style={{marginTop:18, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', color:'var(--ink-3)', padding:'0 2px 4px'}}>
        Backup
      </div>
      <div style={{display:'flex', gap:6, alignItems:'center'}}>
        <button onClick={exportBackup} style={{flex:1, padding:'8px 10px', borderRadius:9, background:'var(--terracotta)', color:'#fff8ee', border:0, font:'600 12px Inter', display:'flex', alignItems:'center', justifyContent:'center', gap:5, cursor:'pointer'}}>
          <span style={{display:'inline-flex', width:13, height:13}}>{I.download}</span> Export
        </button>
        <button onClick={() => importRef.current?.click()} style={{flex:1, padding:'8px 10px', borderRadius:9, background:'var(--bg)', color:'var(--ink)', border:'1px solid var(--line)', font:'600 12px Inter', display:'flex', alignItems:'center', justifyContent:'center', gap:5, cursor:'pointer'}}>
          <span style={{display:'inline-flex', width:13, height:13}}>{I.upload}</span> Import
        </button>
        <input type="file" ref={importRef} accept="application/json,.json" style={{display:'none'}} onChange={importBackup} />
      </div>
      <div style={{marginTop:6, fontSize:11, color:'var(--ink-3)', lineHeight:1.4}}>
        Last backup: <strong style={{color:'var(--ink-2)', fontWeight:600}}>{lastB}</strong> · {Math.round(JSON.stringify(state).length/1024)} KB on this device
      </div>
    </>
  );

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <h3>Settings</h3>
        <div className="sub">Configure quick-action links and back up your data.</div>

        {/* - Quick-action link targets - */}
        <div style={{marginTop:10, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', color:'var(--ink-3)', padding:'0 2px 4px'}}>
          Bottom-bar shortcuts
        </div>
        <div style={{padding:'2px 0', fontSize:12, color:'var(--ink-2)', lineHeight:1.45, marginBottom:6}}>
          The chips above the main tabs open these on tap. Leave blank to disable.
        </div>
        {[
          { k:'email', label:'Email folder', ic:I.mail, ph:'ms-outlook://… or https://outlook.office.com/…' },
          { k:'whatsapp', label:'WhatsApp chat', ic:I.whatsapp, ph:'https://wa.me/34666123456' },
          { k:'drive', label:'Drive folder', ic:I.drive, ph:'https://drive.google.com/drive/folders/…' },
        ].map(row => (
          <div key={row.k} style={{display:'flex', gap:8, alignItems:'center', padding:'6px 0', borderTop:'1px solid var(--line)'}}>
            <div style={{width:30, height:30, borderRadius:8, background:'var(--bg)', display:'grid', placeItems:'center', color:'var(--ink-2)', flexShrink:0}}>{row.ic}</div>
            <div style={{flex:1, minWidth:0}}>
              <div style={{fontSize:12, fontWeight:600, color:'var(--ink-2)', marginBottom:2}}>{row.label}</div>
              <input type="url" value={state.meta?.links?.[row.k] || ''}
                onChange={e => setState(s => ({...s, meta:{...s.meta, links:{...(s.meta?.links||{}), [row.k]: e.target.value}}}))}
                placeholder={row.ph}
                style={{width:'100%', padding:'7px 10px', borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', font:'500 12px Inter', color:'var(--ink)'}}/>
            </div>
          </div>
        ))}

        {backupSection}

        {/* - Commissions - */}
        <div style={{marginTop:18, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', color:'var(--ink-3)', padding:'0 2px 4px'}}>
          Commission rates
        </div>
        <div style={{padding:'2px 0', fontSize:12, color:'var(--ink-2)', lineHeight:1.45, marginBottom:6}}>
          Used on the Expenses page to auto-calculate fees from the sale price.
        </div>
        {[
          { k:'agentPct', label:'Agent commission' },
          { k:'lawyerPct', label:'Lawyer commission' },
        ].map(row => (
          <div key={row.k} style={{display:'flex', gap:10, alignItems:'center', padding:'6px 0', borderTop:'1px solid var(--line)'}}>
            <div style={{flex:1, fontSize:12.5, fontWeight:600, color:'var(--ink-2)'}}>{row.label}</div>
            <div style={{display:'flex', alignItems:'center', gap:4}}>
              <input type="number" step="0.1" min="0" max="100"
                value={state.meta?.commissions?.[row.k] ?? ''}
                onChange={e => setState(s => ({...s, meta:{...s.meta, commissions:{...(s.meta?.commissions||{}), [row.k]: e.target.value === '' ? 0 : Number(e.target.value)}}}))}
                style={{width:64, padding:'7px 8px', borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', font:'600 13px Inter', color:'var(--ink)', textAlign:'right'}}/>
              <span style={{fontSize:13, color:'var(--ink-2)', fontWeight:600}}>%</span>
            </div>
          </div>
        ))}

        {/* - Exchange rate - */}
        <div style={{marginTop:18, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', color:'var(--ink-3)', padding:'0 2px 4px'}}>
          Exchange rate
        </div>
        <div style={{padding:'2px 0', fontSize:12, color:'var(--ink-2)', lineHeight:1.45, marginBottom:6}}>
          Used on the Expenses page to show the estimated GBP equivalent of your net proceeds.
        </div>
        <div style={{display:'flex', gap:10, alignItems:'center', padding:'6px 0', borderTop:'1px solid var(--line)'}}>
          <div style={{flex:1, fontSize:12.5, fontWeight:600, color:'var(--ink-2)'}}>GBP to EUR</div>
          <div style={{display:'flex', alignItems:'center', gap:5}}>
            <span style={{fontSize:12.5, color:'var(--ink-3)', fontWeight:600}}>£1 = €</span>
            <button type="button" onClick={() => nudgeGbpEur(-0.01)} aria-label="Decrease GBP to EUR rate" style={{width:30, height:30, borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', color:'var(--ink-2)', font:'800 16px Inter', display:'grid', placeItems:'center', cursor:'pointer'}}>-</button>
            <input type="number" step="0.01" min="0"
              value={(isFinite(currentGbpEur) ? currentGbpEur : 1.16).toFixed(2)}
              onChange={e => setGbpEur(e.target.value)}
              style={{width:68, padding:'7px 8px', borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', font:'600 13px Inter', color:'var(--ink)', textAlign:'right'}}/>
            <button type="button" onClick={() => nudgeGbpEur(0.01)} aria-label="Increase GBP to EUR rate" style={{width:30, height:30, borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', color:'var(--ink-2)', font:'800 16px Inter', display:'grid', placeItems:'center', cursor:'pointer'}}>+</button>
          </div>
        </div>

        {/* - PIN lock - */}
        <div style={{marginTop:18, fontSize:11, fontWeight:600, textTransform:'uppercase', letterSpacing:'.08em', color:'var(--ink-3)', padding:'0 2px 4px'}}>
          App PIN
        </div>
        <div style={{padding:'2px 0', fontSize:12, color:'var(--ink-2)', lineHeight:1.45, marginBottom:6}}>
          {pinEnabled ? 'PIN lock is on for this device.' : 'Add a 4-digit PIN to lock the app on launch.'}
        </div>
        <div style={{display:'grid', gridTemplateColumns:'1fr auto', gap:8, alignItems:'center', padding:'6px 0', borderTop:'1px solid var(--line)'}}>
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength="4"
            value={pinDraft}
            onChange={e => {
              setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4));
              setPinMsg('');
            }}
            placeholder="4 digits"
            style={{width:'100%', padding:'8px 10px', borderRadius:9, border:'1px solid var(--line)', background:'var(--bg)', font:'600 13px Inter', color:'var(--ink)', letterSpacing:'.18em', textAlign:'center'}}/>
          <button onClick={savePin} style={{padding:'8px 10px', borderRadius:9, background:'var(--terracotta)', color:'#fff8ee', border:0, font:'600 12px Inter', cursor:'pointer'}}>
            {pinEnabled ? 'Change' : 'Set'}
          </button>
        </div>
        <div style={{display:'flex', justifyContent:'space-between', gap:8, alignItems:'center', marginTop:4}}>
          <span style={{fontSize:11.5, color: pinMsg === 'Enter exactly 4 digits.' ? 'var(--terracotta-deep)' : 'var(--ink-3)'}}>{pinMsg}</span>
          {pinEnabled && (
            <button onClick={clearPin} style={{border:0, background:'transparent', color:'var(--terracotta-deep)', font:'600 11.5px Inter', cursor:'pointer', padding:4}}>
              Remove PIN
            </button>
          )}
        </div>

        {/* - Reset - */}
        <div style={{marginTop:14, display:'flex', gap:6}}>
          <button onClick={startEmpty} style={{flex:1, padding:'7px 8px', borderRadius:9, background:'transparent', border:'1px solid var(--line)', color:'var(--terracotta-deep)', fontWeight:600, fontSize:11.5, cursor:'pointer'}}>
            Clear all
          </button>
          <button onClick={loadSample} style={{flex:1, padding:'7px 8px', borderRadius:9, background:'transparent', border:'1px solid var(--line)', color:'var(--ink-2)', fontWeight:500, fontSize:11.5, cursor:'pointer'}}>
            Load sample data
          </button>
        </div>

        <div className="actions" style={{marginTop:14}}>
          <button className="ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// -- Bottom dock --
function Dock({ tab, setTab }) {
  const items = [
    { k:'tl', label:'Timeline', ic:I.cal },
    { k:'doc', label:'To do', ic:I.check },
    { k:'ct', label:'People', ic:I.users },
    { k:'nt', label:'Notes', ic:I.note },
    { k:'of', label:'Viewings & Offers', ic:I.tag },
    { k:'ex', label:'Expenses', ic:I.coin },
  ];
  return (
    <div className="dock">
      {items.map(it => (
        <div key={it.k} className={`item ${tab===it.k?'active':''}`} onClick={() => setTab(it.k)}>
          {it.ic}<span>{it.label}</span>
        </div>
      ))}
    </div>
  );
}

// -- Quick-action chip row (launch out to Email / WhatsApp / Drive) --
function ChipRow({ links, onConfigure }) {
  const open = (url, name) => {
    if (!url) {
      if (confirm(`No ${name} link set yet. Open Settings to add one?`)) onConfigure();
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const chips = [
    { k:'email', label:'Email', ic:I.mail, url: links.email },
    { k:'wa', label:'WhatsApp', ic:I.whatsapp, url: links.whatsapp },
    { k:'drive', label:'Drive', ic:I.drive, url: links.drive },
  ];
  return (
    <div className="chip-row">
      {chips.map(c => (
        <div key={c.k} className={`qchip ${c.url ? '' : 'unset'}`} onClick={() => open(c.url, c.label)}>
          {c.ic}<span>{c.label}</span>
        </div>
      ))}
    </div>
  );
}

// -- Viewings & offers view --
function OffersView({ state, setState, onAdd, onEdit }) {
  const items = state.offers || [];
  const statusChip = (s) => s === 'accepted' ? <Tag t="accepted" c="olive" /> :
                            s === 'pending'  ? <Tag t="pending"  c="ochre" /> :
                            s === 'declined' ? <Tag t="declined" c="terra" /> :
                            <Tag t={s||'-'} />;
  return (
    <div>
      <div className="docs-h"><b>New viewing</b><span className="add" onClick={onAdd}>+ Add</span></div>
      <div style={{color:'var(--ink-3)', fontSize:12.5, padding:'0 4px 8px'}}>
        {items.length} {items.length === 1 ? 'buyer' : 'buyers'} · tap to edit
      </div>
      {items.map(o => {
        const history = normalizeBuyerOffers(o);
        const current = currentBuyerOffer(o);
        const status = current?.status || o.status;
        return (
          <div key={o.id} className="note" onClick={() => onEdit(o)} style={{cursor:'pointer'}}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'baseline', gap:10}}>
              <h4 style={{margin:0}}>{current?.amount || o.amount || '-'}</h4>
              <div style={{fontFamily:'Fraunces,serif', fontSize:13, color:'var(--ink-3)'}}>{current?.when || o.when}</div>
            </div>
            {o.visitDate && <div style={{marginTop:4, fontSize:12.5, color:'var(--ink-3)'}}>Visit: {o.visitDate}</div>}
            <p style={{marginTop:4}}><strong style={{color:'var(--ink)'}}>{o.buyer || 'Unknown buyer'}</strong>{o.notes ? ' - ' + o.notes : ''}</p>
            <div style={{marginTop:8, display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
              {statusChip(status)}
              {history.length > 1 && <Tag t={`${history.length} offers`} c="sky" />}
              {current?.decisionDate && (status === 'accepted' || status === 'declined') && (
                <span style={{fontSize:11.5, color:'var(--ink-3)'}}>on {current.decisionDate}</span>
              )}
            </div>
          </div>
        );
      })}
      {items.length === 0 && (
        <div style={{padding:24, textAlign:'center', color:'var(--ink-3)', fontSize:13}}>
          No viewings or offers yet. Tap + Add to record one.
        </div>
      )}
    </div>
  );
}

// -- helpers for €-money parsing/formatting --
function parseMoney(s) {
  if (typeof s === 'number') return s;
  const n = parseFloat(String(s || '').replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : 0;
}
function fmtEur(n, opts={}) {
  const v = isFinite(n) ? n : 0;
  return '\u20ac' + v.toLocaleString('en-GB', { minimumFractionDigits: opts.dp || 0, maximumFractionDigits: opts.dp || 0 });
}
function fmtGbp(n, opts={}) {
  const v = isFinite(n) ? n : 0;
  return '\u00a3' + v.toLocaleString('en-GB', { minimumFractionDigits: opts.dp || 0, maximumFractionDigits: opts.dp || 0 });
}

// -- Expenses view (spreadsheet-style net-proceeds calculator) --
function ExpensesView({ state, setState, onAdd, onEdit }) {
  const items = state.expenses || [];
  const offers = state.offers || [];
  const accepted = latestAcceptedOffer(offers);
  const askingPrice = parseMoney(state.property?.price) || 599000;
  const salePrice = accepted ? parseMoney(accepted.amount) : askingPrice;
  const priceLabel = accepted ? `Accepted offer - ${accepted.buyer || 'buyer'}` : 'Asking price';

  const agentPct = Number(state.meta?.commissions?.agentPct ?? 5);
  const lawyerPct = Number(state.meta?.commissions?.lawyerPct ?? 1);
  const agentFee = salePrice * agentPct / 100;
  const lawyerFee = salePrice * lawyerPct / 100;
  const otherTotal = items.reduce((sum, e) => sum + parseMoney(e.amount), 0);
  const net = salePrice - agentFee - lawyerFee - otherTotal;
  const gbpEur = Number(state.meta?.fx?.gbpEur ?? (state.meta?.fx?.eurGbp ? (1 / state.meta.fx.eurGbp) : 1.16));
  const netGbp = gbpEur > 0 && isFinite(gbpEur) ? net / gbpEur : 0;

  return (
    <div>
      <div className="docs-h"><b>Net proceeds</b><span className="add" onClick={onAdd}>+ Add row</span></div>
      <div style={{color:'var(--ink-3)', fontSize:12, padding:'0 4px 10px', lineHeight:1.45}}>
        Sale price minus fees and other costs. Commission % set in Settings; sale price auto-fills from any accepted offer.
      </div>

      <div className="ss">
        {/* Sale price (income) */}
        <div className="ss-row income">
          <div className="ss-cat">
            <div className="ss-cat-main">{priceLabel}</div>
            {accepted && <div className="ss-cat-sub">was €{askingPrice.toLocaleString('en-GB')} asking</div>}
          </div>
          <div className="ss-amt">{fmtEur(salePrice)}</div>
        </div>

        {/* Commissions */}
        <div className="ss-row">
          <div className="ss-cat">
            <div className="ss-cat-main">Agent commission</div>
            <div className="ss-cat-sub">{agentPct}% of sale price</div>
          </div>
          <div className="ss-amt minus">- {fmtEur(agentFee)}</div>
        </div>
        <div className="ss-row">
          <div className="ss-cat">
            <div className="ss-cat-main">Lawyer commission</div>
            <div className="ss-cat-sub">{lawyerPct}% of sale price</div>
          </div>
          <div className="ss-amt minus">- {fmtEur(lawyerFee)}</div>
        </div>

        {/* Free-text expense rows */}
        {items.length > 0 && <div className="ss-section">Other expenses</div>}
        {items.map(e => (
          <div key={e.id} className="ss-row clickable" onClick={() => onEdit(e)}>
            <div className="ss-cat">
              <div className="ss-cat-main">{e.cat || 'Expense'}</div>
              {(e.when || e.notes) && <div className="ss-cat-sub">{[e.when, e.notes].filter(Boolean).join(' · ')}</div>}
            </div>
            <div className="ss-amt minus">- {fmtEur(parseMoney(e.amount))}</div>
          </div>
        ))}

        {/* Total */}
        <div className="ss-row total">
          <div className="ss-cat">
            <div className="ss-cat-main">Net to you</div>
            <div className="ss-cat-sub">Exchange rate: £1 = €{(gbpEur > 0 && isFinite(gbpEur) ? gbpEur : 0).toFixed(2)}</div>
          </div>
          <div className="ss-total-values">
            <div className="ss-amt big">{fmtEur(net)}</div>
            <div className="ss-amt-gbp">{fmtGbp(netGbp)}</div>
          </div>
        </div>
      </div>

      {items.length === 0 && (
        <div style={{padding:'18px 4px 0', textAlign:'center', color:'var(--ink-3)', fontSize:12.5, lineHeight:1.5}}>
          Add other costs (photographer, EPC, repairs…) with <strong style={{color:'var(--ink-2)'}}>+ Add row</strong>.
        </div>
      )}
    </div>
  );
}

// -- Global search --
const SEARCH_GROUPS = [
  { key: 'timeline', label: 'Timeline' },
  { key: 'todos', label: 'To do' },
  { key: 'people', label: 'People' },
  { key: 'notes', label: 'Notes' },
  { key: 'offers', label: 'Viewings & Offers' },
];

const OFFER_TERMS = ['offer', 'offers', 'acceptance', 'accepted', 'arras', 'deposit', 'buyer', 'buyers', 'contract', 'contrato'];

function searchText(...parts) {
  return parts.flat(Infinity).filter(Boolean).join(' ');
}

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isOfferRelated(text) {
  const norm = normalizeSearch(text);
  return OFFER_TERMS.some(term => norm.includes(term));
}

function matchesSearch(text, query) {
  return normalizeSearch(text).includes(query);
}

function makeSnippet(...parts) {
  const text = searchText(...parts).replace(/\s+/g, ' ').trim();
  return text.length > 132 ? text.slice(0, 129).trim() + '...' : text;
}

function buildSearchSections(state, rawQuery) {
  const query = normalizeSearch(rawQuery);
  if (!query) return SEARCH_GROUPS.map(g => ({ ...g, items: [] }));

  const sections = SEARCH_GROUPS.map(g => ({ ...g, items: [] }));
  const add = (group, item) => sections.find(s => s.key === group).items.push(item);

  for (const month of state.months || []) {
    for (const ev of month.events || []) {
      const tags = (ev.tags || []).map(t => t.t);
      const haystack = searchText(ev.when, ev.title, ev.body, ev.userNote, tags, ev.people, month.label, month.stage, month.subtitle);
      const result = {
        id: `event-${ev.id}`,
        kind: 'event',
        item: ev,
        title: ev.title || 'Timeline event',
        meta: searchText(month.label, ev.when),
        body: makeSnippet(ev.body, ev.userNote, tags),
      };
      if (matchesSearch(haystack, query)) add('timeline', result);
      if (isOfferRelated(haystack) && matchesSearch(haystack, query)) {
        add('offers', { ...result, id: `offer-event-${ev.id}`, meta: searchText('Timeline', month.label, ev.when) });
      }
    }
  }

  for (const todo of state.todos || []) {
    const haystack = searchText(todo.title, todo.notes, todo.done ? 'done' : 'to do');
    if (matchesSearch(haystack, query)) add('todos', { id: `todo-${todo.id}`, kind: 'todo', item: todo, title: todo.title || 'To do item', meta: todo.done ? 'done' : 'to do', body: makeSnippet(todo.notes) });
  }

  for (const c of state.contacts || []) {
    const haystack = searchText(c.name, c.role, c.org, c.phone, c.phone2, c.email);
    if (matchesSearch(haystack, query)) add('people', { id: `contact-${c.id}`, kind: 'contact', item: c, title: c.name || 'Contact', meta: c.role || 'person', body: makeSnippet(c.org, c.phone, c.phone2, c.email) });
  }

  for (const n of state.notes || []) {
    const haystack = searchText(n.title, n.body, n.when);
    const result = { id: `note-${n.id}`, kind: 'note', item: n, title: n.title || 'Note', meta: n.when || 'note', body: makeSnippet(n.body) };
    if (matchesSearch(haystack, query)) add('notes', result);
    if (isOfferRelated(haystack) && matchesSearch(haystack, query)) add('offers', { ...result, id: `offer-note-${n.id}`, meta: searchText('Note', n.when) });
  }

  for (const o of state.offers || []) {
    const history = normalizeBuyerOffers(o);
    const current = currentBuyerOffer(o);
    const haystack = searchText(o.when, o.visitDate, o.buyer, o.amount, o.status, o.notes, o.decisionDate, history.map(h => [h.amount, h.when, h.status, h.decisionDate, h.notes]));
    if (matchesSearch(haystack, query)) {
      add('offers', { id: `offer-${o.id}`, kind: 'offer', item: o, title: searchText(current?.amount, o.buyer) || 'Buyer', meta: searchText(current?.status, o.visitDate || current?.when || o.when), body: makeSnippet(o.notes, history.map(h => [h.amount, h.when, h.status, h.decisionDate, h.notes])) });
    }
  }

  return sections;
}

function SearchSheet({ open, state, onClose, onSelect }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setTimeout(() => inputRef.current?.focus(), 80);
  }, [open]);

  const sections = useMemo(() => buildSearchSections(state, query), [state, query]);
  const resultCount = sections.reduce((sum, sec) => sum + sec.items.length, 0);
  const hasQuery = normalizeSearch(query).length > 0;

  if (!open) return null;

  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet search-sheet" onClick={e => e.stopPropagation()}>
        <div className="grab"></div>
        <div className="search-head">
          <h3>Search</h3>
          <button className="search-close" onClick={onClose} aria-label="Close search">Close</button>
        </div>
        <div className="search-box">
          {I.search}
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Timeline, to do, people, notes, offers" aria-label="Search all sale planner content" />
          {query && <button onClick={() => setQuery('')} aria-label="Clear search">Clear</button>}
        </div>

        {!hasQuery && <div className="search-empty">Search timeline, to do, people, notes, and offers.</div>}
        {hasQuery && resultCount === 0 && <div className="search-empty">No results for "{query}".</div>}

        {hasQuery && resultCount > 0 && (
          <div className="search-results">
            {sections.map(sec => sec.items.length > 0 && (
              <section key={sec.key}>
                <div className="search-section">{sec.label}</div>
                {sec.items.map(item => (
                  <button key={item.id} className="search-result" onClick={() => onSelect(item)}>
                    <span className="search-result-main">
                      <span className="search-title">{item.title}</span>
                      {item.body && <span className="search-body">{item.body}</span>}
                    </span>
                    {item.meta && <span className="search-meta">{item.meta}</span>}
                  </button>
                ))}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// -- PIN lock --
function PinLock({ onUnlock }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const saved = localStorage.getItem(PIN_KEY);
    if (pin === saved) {
      setPin('');
      setError('');
      onUnlock();
    } else {
      setPin('');
      setError('Wrong PIN');
    }
  };

  useEffect(() => {
    if (pin.length === 4) submit();
  }, [pin]);

  return (
    <div className="app pin-app">
      <div className="pin-card">
        <div className="pin-mark">{I.hex}</div>
        <h1>La Colmena</h1>
        <div className="pin-sub">Enter PIN</div>
        <input
          autoFocus
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength="4"
          value={pin}
          onChange={e => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
            setError('');
          }}
          onKeyDown={e => { if (e.key === 'Enter') submit(); }}
          aria-label="4 digit PIN"
        />
        <div className="pin-dots" aria-hidden="true">
          {[0,1,2,3].map(i => <span key={i} className={i < pin.length ? 'filled' : ''}></span>)}
        </div>
        <button onClick={submit}>Unlock</button>
        <div className="pin-error">{error}</div>
      </div>
    </div>
  );
}

// -- Top bar --
function Topbar({ tab, onSettings, onSearch, onPrint }) {
  const now = new Date();
  const dateStr = now.toLocaleDateString(undefined, { weekday:'long', day:'numeric', month:'long' });
  const start = new Date(2026, 3, 27); // 27 April 2026
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayNum = Math.floor((today - startDay) / 86400000) + 1;
  const titles = {
    tl: { h:'House Sale Planner', s:`${dateStr} · day ${dayNum}` },
    doc: { h:'To do', s:'Newest tasks first' },
    ct: { h:'People', s:'The people involved' },
    nt: { h:'Notes', s:'Decisions & thoughts' },
    of: { h:'Viewings & Offers', s:'Viewings and offers from buyers' },
    ex: { h:'Expenses', s:'Costs of getting it sold' },
  };
  const t = titles[tab] || titles.tl;
  return (
    <div className="topbar">
      <div style={{minWidth: 0}}>
        <h1 className={tab === 'tl' ? 'long-title' : ''}>{t.h}</h1>
        <div className="sub">{t.s}</div>
      </div>
      <div className="top-actions">
        <button className="icobtn" onClick={onSearch} aria-label="Search">{I.search}</button>
        <button className="icobtn" onClick={onPrint} aria-label="Print current tab">{I.print}</button>
        <button className="icobtn" onClick={onSettings} aria-label="Settings">{I.settings}</button>
      </div>
    </div>
  );
}

// -- App --
function MobileApp() {
  const [state, setState] = useStore();
  const [tab, setTab] = useState('tl');
  const tabRef = useRef('tl');
  const [edit, setEdit] = useState(null); // {kind, item}
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [todoPrintOpen, setTodoPrintOpen] = useState(false);
  const [todoPrintIds, setTodoPrintIds] = useState(null);
  const [todoPrintSelection, setTodoPrintSelection] = useState([]);
  const [pinEnabled, setPinEnabled] = useState(() => !!localStorage.getItem(PIN_KEY));
  const [unlocked, setUnlocked] = useState(() => !localStorage.getItem(PIN_KEY));

  const changeTab = (nextTab) => {
    tabRef.current = nextTab;
    setTab(nextTab);
  };

  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  const fabAction = () => {
    if (tab === 'tl') setEdit({ kind: 'event', item: null });
    else if (tab === 'doc') setEdit({ kind: 'todo', item: null });
    else if (tab === 'ct') setEdit({ kind: 'contact', item: null });
    else if (tab === 'nt') setEdit({ kind: 'note', item: null });
    else if (tab === 'of') setEdit({ kind: 'offer', item: null });
    else if (tab === 'ex') setEdit({ kind: 'expense', item: null });
  };

  const openSearchResult = (result) => {
    setSearchOpen(false);
    if (result.kind === 'event') {
      changeTab('tl');
      setEdit({ kind: 'event', item: result.item });
    } else if (result.kind === 'todo') {
      changeTab('doc');
      setEdit({ kind: 'todo', item: result.item });
    } else if (result.kind === 'contact') {
      changeTab('ct');
      setEdit({ kind: 'contact', item: result.item });
    } else if (result.kind === 'note') {
      changeTab('nt');
      setEdit({ kind: 'note', item: result.item });
    } else if (result.kind === 'offer') {
      changeTab('of');
      setEdit({ kind: 'offer', item: result.item });
    }
  };

  const setPinLock = (pin) => {
    localStorage.setItem(PIN_KEY, pin);
    setPinEnabled(true);
    setUnlocked(true);
  };

  const clearPinLock = () => {
    localStorage.removeItem(PIN_KEY);
    setPinEnabled(false);
    setUnlocked(true);
  };

  const printCurrentTab = () => {
    const labels = { tl:'Timeline', doc:'To do', ct:'People', nt:'Notes', of:'Viewings & Offers', ex:'Expenses' };
    const activeTab = tabRef.current || tab;
    if (activeTab === 'doc') {
      setTodoPrintSelection((state.todos || []).map(todo => todo.id));
      setTodoPrintOpen(true);
      return;
    }
    printTab(activeTab, labels[activeTab] || 'Sale planner');
  };

  const printTab = (activeTab, label, afterPrint) => {
    const previousTitle = document.title;
    document.body.dataset.printTab = activeTab;
    document.title = `La Colmena - ${label}`;
    requestAnimationFrame(() => window.print());
    setTimeout(() => {
      document.title = previousTitle;
      delete document.body.dataset.printTab;
      if (afterPrint) afterPrint();
    }, 500);
  };

  const printAllTodos = () => {
    setTodoPrintOpen(false);
    setTodoPrintIds(null);
    setTimeout(() => printTab('doc', 'To do'), 60);
  };

  const printSelectedTodos = () => {
    const ids = todoPrintSelection.filter(Boolean);
    if (ids.length === 0) return;
    setTodoPrintOpen(false);
    setTodoPrintIds(ids);
    setTimeout(() => printTab('doc', 'To do', () => setTodoPrintIds(null)), 60);
  };

  if (!unlocked) return <PinLock onUnlock={() => setUnlocked(true)} />;

  const acceptedOffer = latestAcceptedOffer(state.offers || []);

  return (
    <div className="app" data-active-tab={tab}>
      <Topbar tab={tab} onSearch={() => setSearchOpen(true)} onPrint={printCurrentTab} onSettings={() => setSettingsOpen(true)} />
      {tab === 'tl' && <PropertyStrip property={state.property} acceptedOffer={acceptedOffer} />}

      <div className="content">
        {tab === 'tl' && <TimelineView state={state} onEvent={(ev) => setEdit({kind:'event', item:ev})} />}
        {tab === 'doc' && <TodosView state={state} setState={setState} printTodoIds={todoPrintIds} onAdd={() => setEdit({kind:'todo', item:null})} onEdit={(todo) => setEdit({kind:'todo', item:todo})} />}
        {tab === 'ct' && <ContactsView state={state} setState={setState} onAdd={() => setEdit({kind:'contact', item:null})} onEdit={(c) => setEdit({kind:'contact', item:c})} />}
        {tab === 'nt' && <NotesView state={state} setState={setState} onAdd={() => setEdit({kind:'note', item:null})} onEdit={(n) => setEdit({kind:'note', item:n})} />}
        {tab === 'of' && <OffersView state={state} setState={setState} onAdd={() => setEdit({kind:'offer', item:null})} onEdit={(o) => setEdit({kind:'offer', item:o})} />}
        {tab === 'ex' && <ExpensesView state={state} setState={setState} onAdd={() => setEdit({kind:'expense', item:null})} onEdit={(e) => setEdit({kind:'expense', item:e})} />}
      </div>

      {tab !== 'ex' && <button className="fab" onClick={fabAction} aria-label="Add new">{I.plus}</button>}
      <ChipRow links={state.meta?.links || {}} onConfigure={() => setSettingsOpen(true)} />
      <Dock tab={tab} setTab={changeTab} />

      <EditSheet kind={edit?.kind} item={edit?.item} state={state} setState={setState} onClose={() => setEdit(null)} />
      <SettingsSheet
        open={settingsOpen}
        state={state}
        setState={setState}
        pinEnabled={pinEnabled}
        onPinSet={setPinLock}
        onPinClear={clearPinLock}
        onClose={() => setSettingsOpen(false)}
      />
      <SearchSheet open={searchOpen} state={state} onClose={() => setSearchOpen(false)} onSelect={openSearchResult} />
      <TodoPrintSheet
        open={todoPrintOpen}
        todos={state.todos || []}
        selectedIds={todoPrintSelection}
        setSelectedIds={setTodoPrintSelection}
        onClose={() => setTodoPrintOpen(false)}
        onPrintAll={printAllTodos}
        onPrintSelection={printSelectedTodos}
      />
    </div>
  );
}

// -- Mount: phone frame on desktop, full-bleed on real phones --
function Root() {
  const [isPhone, setIsPhone] = React.useState(window.innerWidth <= 480);
  React.useEffect(() => {
    const onR = () => setIsPhone(window.innerWidth <= 480);
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);

  if (isPhone) return <MobileApp />;

  return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      padding: '40px 20px',
      background: 'radial-gradient(1100px 700px at 50% 0%, rgba(212,162,74,.10), transparent 60%), #efe6d7',
    }}>
      <div style={{textAlign:'center'}}>
        <div style={{fontFamily:'Fraunces,serif', fontWeight:500, fontSize:26, marginBottom:6, letterSpacing:'-0.01em'}}>La Colmena</div>
        <div style={{color:'#8a7969', fontSize:13, marginBottom:22, fontFamily:'Instrument Serif,serif', fontStyle:'italic'}}>preview - open this file on your phone for the real thing</div>
        <IOSDevice width={390} height={820}>
          <MobileApp />
        </IOSDevice>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Root />);

