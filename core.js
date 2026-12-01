// Zurich Nutrition OS — core: state, dates, targets, day totals, router, swipe, notifications.
'use strict';
const KEY = 'zurich_os_v1';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; };
const r1 = n => Math.round(n * 10) / 10, r0 = n => Math.round(n);
const fmtN = n => Math.round(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dow = s => pd(s).getDay();
const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MFULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtD = s => { const d = pd(s); return `${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`; };
const diffD = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const nowHM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const uid = () => Math.random().toString(36).slice(2, 9);
const slug = s => norm(s).trim().replace(/\s+/g, '_').slice(0, 40) || uid();
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ');

// ---------- programs & targets ----------
const PROGRAMS = [
  { id: 'cut', name: 'Lose fat', f: 0.85, pk: 2.0, note: '−15% · about 0.5 kg a week' },
  { id: 'recomp', name: 'Body recomp', f: 0.95, pk: 2.0, note: '−5% · lose fat, build muscle slowly' },
  { id: 'maintain', name: 'Maintain', f: 1.0, pk: 1.8, note: 'keep your weight steady' },
  { id: 'lean', name: 'Lean bulk', f: 1.10, pk: 1.8, note: '+10% · gain muscle, little fat' },
  { id: 'bulk', name: 'Bulk', f: 1.15, pk: 1.6, note: '+15% · fastest weight gain' }
];
const ACT = [[1.2, 'Desk job, little exercise'], [1.375, 'Light: 1–3 workouts a week'], [1.55, 'Active: 3–5 workouts a week'], [1.725, 'Very active: 6–7 a week or physical job']];

function defaults() {
  return {
    v: 1, created: today(), setupDone: false, lastSplash: '',
    profile: { name: 'Zurich', callMe: 'Mr. Zurich', sex: 'm', age: 25, height: 173, weight: 75, act: 1.55, bf: '', waist: '', program: 'cut', adj: 0 },
    weights: [], foods: {}, plans: defaultPlans(), days: {}, reasons: {}, supps: [],
    grocery: { checked: {}, extra: [] },
    settings: {
      theme: 'light', swipe: true, tips: true, weekend: [0, 6], notify: false,
      water: { on: true, every: 90, from: '08:00', to: '22:00', goal: 8, ml: 250 },
      evening: { on: true, at: '20:00' }, morning: { on: true, at: '07:00' }, meals: { on: false }, lowDays: 7
    }
  };
}
function defaultPlans() {
  const m = (id, name, time) => ({ id, name, time, items: [] });
  return { weekday: [m('b', 'Breakfast', '07:30'), m('l', 'Lunch', '12:30'), m('s', 'Snack', '16:00'), m('d', 'Dinner', '19:30')], weekend: [m('b', 'Breakfast', '09:00'), m('l', 'Lunch', '13:00'), m('s', 'Snack', '16:30'), m('d', 'Dinner', '20:00')] };
}
let S;
function load() {
  let raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  const d = defaults();
  S = raw && typeof raw === 'object' ? raw : d;
  for (const k of Object.keys(d)) if (S[k] == null) S[k] = d[k];
  S.profile = { ...d.profile, ...S.profile };
  S.settings = { ...d.settings, ...S.settings };
  for (const k of ['water', 'evening', 'morning', 'meals']) S.settings[k] = { ...d.settings[k], ...(S.settings[k] || {}) };
  S.grocery = { ...d.grocery, ...S.grocery };
}
let saveT = null;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage full — export a backup in Me › Settings.'); } }

function latestWeight() { const w = [...S.weights].sort((a, b) => (a.d < b.d ? -1 : 1)).filter(x => x.kg); return w.length ? w[w.length - 1].kg : num(S.profile.weight) || 75; }
function bmi(kg = latestWeight()) { const h = num(S.profile.height) / 100; return h ? kg / (h * h) : 0; }
function maintenance() {
  const p = S.profile, w = latestWeight(), bf = num(p.bf);
  const bmr = bf > 3 && bf < 60 ? 370 + 21.6 * w * (1 - bf / 100) : 10 * w + 6.25 * num(p.height) - 5 * num(p.age) + (p.sex === 'f' ? -161 : 5);
  return bmr * (num(p.act) || 1.55);
}
function progOf(id) { return PROGRAMS.find(x => x.id === id) || PROGRAMS[0]; }
function targets(progId) {
  const pr = progOf(progId || S.profile.program), w = latestWeight();
  const kcal = Math.round((maintenance() * pr.f + (progId ? 0 : num(S.profile.adj))) / 10) * 10;
  const p = Math.round(pr.pk * w), f = Math.round(kcal * 0.27 / 9), c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, p, c, f, water: num(S.settings.water.goal) || 8 };
}

// ---------- foods & day records ----------
function food(id) { return S.foods[id] || { name: 'Deleted food', unit: 'serving', g: 0, kcal: 0, p: 0, c: 0, f: 0 }; }
function addFoodFrom(x) {
  // copy a library/online food into My foods; returns its id
  const id0 = 'f_' + slug(x.name); let id = id0, n = 2;
  while (S.foods[id] && S.foods[id].name !== x.name) id = id0 + '_' + n++;
  if (!S.foods[id]) S.foods[id] = { name: x.name, unit: x.label || x.unit || '1 serving', g: num(x.g), kcal: r1(num(x.kcal)), p: r1(num(x.p)), c: r1(num(x.c)), f: r1(num(x.f)), cat: x.cat || 'Other' };
  return id;
}
const isWeekend = d => (S.settings.weekend || [0, 6]).includes(dow(d));
const planOf = d => S.plans[isWeekend(d) ? 'weekend' : 'weekday'];
function dayRec(d, create) {
  if (!S.days[d] && create) S.days[d] = { items: {}, extras: [], water: 0, doses: {} };
  const r = S.days[d]; if (r) { r.items = r.items || {}; r.extras = r.extras || []; r.doses = r.doses || {}; r.water = r.water || 0; }
  return r || { items: {}, extras: [], water: 0, doses: {} };
}
function touchDay(d) { const r = dayRec(d, true); if (d === today()) r.t = targets(); return r; }
function dayItems(d) {
  // the plan's items for that day, with today's ticks / amounts
  const rec = dayRec(d), out = [];
  for (const m of planOf(d)) m.items.forEach((it, i) => { const key = m.id + ':' + i + ':' + it.food, st = rec.items[key] || {}; out.push({ key, meal: m.id, mealName: m.name, time: m.time, food: it.food, qty: st.qty != null ? st.qty : it.qty, done: !!st.done }); });
  return out;
}
function doseList(d) {
  const out = [], we = isWeekend(d);
  for (const s of S.supps.filter(x => x.active !== false)) for (const ds of s.doses || []) { if (ds.days === 'weekdays' && we) continue; if (ds.days === 'weekends' && !we) continue; out.push({ s, ds, key: s.id + ':' + ds.id }); }
  return out.sort((a, b) => toMin(a.ds.time) - toMin(b.ds.time));
}
const doseUnits = (s, ds) => (ds.unit === 'g' && num(s.unitG) ? num(ds.amt) / num(s.unitG) : num(ds.amt));
function doseMacros(s, ds) { const u = doseUnits(s, ds), m = s.macros || {}; return s.countMacros ? { kcal: u * num(m.kcal), p: u * num(m.p), c: u * num(m.c), f: u * num(m.f) } : { kcal: 0, p: 0, c: 0, f: 0 }; }
function totals(d) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 }, add = (o, q = 1) => { t.kcal += num(o.kcal) * q; t.p += num(o.p) * q; t.c += num(o.c) * q; t.f += num(o.f) * q; };
  for (const it of dayItems(d)) if (it.done) add(food(it.food), it.qty);
  for (const e of dayRec(d).extras) add(e);
  for (const x of doseList(d)) if (dayRec(d).doses[x.key]) add(doseMacros(x.s, x.ds));
  return t;
}
function loggedAnything(d) { const r = S.days[d]; if (!r) return false; return Object.values(r.items || {}).some(x => x.done) || (r.extras || []).length > 0 || Object.values(r.doses || {}).some(Boolean); }
function dayTargets(d) { const r = S.days[d]; return (r && r.t) || targets(); }
// status of a day: 'hit' | 'close' | 'miss' | 'none' (nothing logged) ; mode: all / kcal / p / water
function dayStatus(d, mode = 'all') {
  const T = dayTargets(d), t = totals(d), w = dayRec(d).water;
  if (mode === 'water') return w >= T.water ? 'hit' : w >= T.water * 0.75 ? 'close' : 'miss';
  if (!loggedAnything(d)) return 'none';
  const kd = Math.abs(t.kcal - T.kcal) / T.kcal, pr = t.p / T.p;
  if (mode === 'kcal') return kd <= 0.1 ? 'hit' : kd <= 0.2 ? 'close' : 'miss';
  if (mode === 'p') return pr >= 0.9 ? 'hit' : pr >= 0.8 ? 'close' : 'miss';
  if (kd <= 0.1 && pr >= 0.9) return 'hit';
  if (kd <= 0.2 && pr >= 0.8) return 'close';
  return 'miss';
}
function missSummary(d) {
  const T = dayTargets(d), t = totals(d), w = dayRec(d).water, out = [];
  if (!loggedAnything(d)) return [{ k: 'Food', txt: 'nothing logged', bad: true }];
  const dk = Math.round(t.kcal - T.kcal);
  out.push({ k: 'Calories', txt: `${fmtN(t.kcal)} / ${fmtN(T.kcal)} · ${Math.abs(dk) <= T.kcal * 0.1 ? 'hit' : dk > 0 ? dk + ' over' : -dk + ' under'}`, bad: Math.abs(dk) > T.kcal * 0.1 });
  const dp = Math.round(T.p - t.p);
  out.push({ k: 'Protein', txt: `${r0(t.p)} / ${T.p} g · ${t.p >= T.p * 0.9 ? 'hit' : dp + ' g short'}`, bad: t.p < T.p * 0.9 });
  out.push({ k: 'Water', txt: `${w} / ${T.water} · ${w >= T.water ? 'hit' : 'short'}`, bad: w < T.water });
  return out;
}

// ---------- supplements stock ----------
function suppPerTub(s) { return num(s.perTub) || (num(s.tubSize) && num(s.unitG) ? Math.floor(num(s.tubSize) / num(s.unitG)) : num(s.tubSize)); }
function suppUsed(s) {
  if (!s.tub || !s.tub.opened) return 0; let u = num(s.tub.usedBefore);
  for (const [d, r] of Object.entries(S.days)) if (d >= s.tub.opened) for (const ds of s.doses || []) if (r.doses && r.doses[s.id + ':' + ds.id]) u += doseUnits(s, ds);
  for (const e of s.tub.manual || []) u += num(e);
  return u;
}
function suppDaily(s) { let u = 0; for (const ds of s.doses || []) { const k = ds.days === 'weekdays' ? 5 / 7 : ds.days === 'weekends' ? 2 / 7 : 1; u += doseUnits(s, ds) * k; } return u; }
function suppLeft(s) { const per = suppPerTub(s); return per ? Math.max(0, per - suppUsed(s)) : null; }
function suppDaysLeft(s) { const l = suppLeft(s), dly = suppDaily(s); return l == null || !dly ? null : Math.floor(l / dly); }
const unitName = (s, n) => { const u = s.unit || 'scoop'; return n === 1 ? u : u === 'g' || u === 'ml' ? u : u + 's'; };
const fmtDose = (s, ds) => `${r1(num(ds.amt))} ${ds.unit === 'g' ? 'g' : unitName(s, num(ds.amt))}`;

// ---------- small UI helpers ----------
let toastT = null;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms); }
function openModal(html, cls = '') { const m = $('#modal'), s = $('#sheet'); s.className = 'sheet ' + cls; s.innerHTML = html; m.classList.remove('hidden'); s.scrollTop = 0; }
function closeModal() { $('#modal').classList.add('hidden'); $('#sheet').innerHTML = ''; if (window.onModalClose) { const f = window.onModalClose; window.onModalClose = null; f(); } }
function ring(cx, r, w, pct, color, bg = 'var(--line)') { const C = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct)); return `<circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${bg}" stroke-width="${w}"/><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${cx} ${cx})"/>`; }
function lineChart(pts, opt = {}) {
  if (pts.length < 2) return `<div class="small muted">${opt.empty || 'Log at least two entries to see a chart.'}</div>`;
  const W = 330, H = 130, L = 34, R = 8, T = 10, B = 20, ys = pts.map(p => p.y);
  let mn = Math.min(...ys), mx = Math.max(...ys); if (mx - mn < 1e-6) { mn -= 1; mx += 1; } const padY = (mx - mn) * 0.15; mn -= padY; mx += padY;
  const x = i => L + (i / (pts.length - 1)) * (W - L - R), y = v => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.y).toFixed(1)}`).join(' ');
  const grid = [0, 0.5, 1].map(f => { const v = mn + f * (mx - mn); return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 4}" y="${y(v) + 3}" text-anchor="end" font-size="9" fill="var(--muted)">${r1(v)}</text>`; }).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label || 'chart')}">${grid}<path d="${path}" fill="none" stroke="${opt.color || 'var(--acc)'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.y)}" r="${i === pts.length - 1 ? 4 : 2}" fill="${opt.color || 'var(--acc)'}"/>`).join('')}<text x="${L}" y="${H - 4}" font-size="9" fill="var(--muted)">${fmtD(pts[0].d)}</text><text x="${W - R}" y="${H - 4}" font-size="9" text-anchor="end" fill="var(--muted)">${fmtD(pts[pts.length - 1].d)}</text></svg>`;
}
function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }
const callMe = () => S.profile.callMe || S.profile.name || 'sir';

// ---------- theme ----------
const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = S.settings.theme === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : S.settings.theme;
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#04080F' : '#EEF4F7';
}
if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (S && S.settings.theme === 'auto') applyTheme(); });

// ---------- router ----------
const TABS = [
  { id: 'today', label: 'TODAY', icon: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>' },
  { id: 'plan', label: 'PLAN', icon: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', subs: [['weekday', 'Weekday'], ['weekend', 'Weekend'], ['grocery', 'Groceries'], ['foods', 'My foods']] },
  { id: 'progress', label: 'PROGRESS', icon: '<path d="M4 19l5-6 4 3 7-9"/>', subs: [['month', 'Monthly tracker'], ['trends', 'Trends'], ['body', 'Body record']] },
  { id: 'me', label: 'ME', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', subs: [['profile', 'Profile'], ['supps', 'Supplements'], ['reminders', 'Reminders'], ['settings', 'Settings']] }
];
const ui = { tab: 'today', sub: { plan: 'weekday', progress: 'month', me: 'profile' }, month: null, calMode: 'all', calSel: null };
const VIEWS = {}, A = {}, C = {}, I = {};
function render(keepScroll) {
  const y = window.scrollY, tab = TABS.find(t => t.id === ui.tab);
  $('#topDate').innerHTML = `${DN[new Date().getDay()].toUpperCase()} ${pad(new Date().getDate())} ${MN[new Date().getMonth()].toUpperCase()}`;
  $('#subnav').innerHTML = tab.subs ? tab.subs.map(([k, l]) => `<button class="${ui.sub[tab.id] === k ? 'on' : ''}" data-a="sub" data-s="${k}">${l}</button>`).join('') : '';
  const key = tab.subs ? tab.id + '_' + ui.sub[tab.id] : tab.id;
  $('#view').innerHTML = (VIEWS[key] || VIEWS[tab.id])();
  $('#tabbar').innerHTML = TABS.slice(0, 2).map(tb).join('') + `<button class="fab" data-a="addFood" aria-label="Add food"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>` + TABS.slice(2).map(tb).join('');
  $('#dots').innerHTML = TABS.map(t => `<span class="${t.id === ui.tab ? 'on' : ''}"></span>`).join('');
  window.scrollTo(0, keepScroll ? y : 0);
}
function tb(t) { return `<button class="${ui.tab === t.id ? 'on' : ''}" data-a="tab" data-t="${t.id}" aria-label="${t.label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${t.icon}</svg>${t.label}</button>`; }
function go(tab, sub) { ui.tab = tab; if (sub) ui.sub[tab] = sub; render(); }
A.tab = el => go(el.dataset.t);
A.sub = el => { ui.sub[ui.tab] = el.dataset.s; render(); };
A.close = () => closeModal();

// ---------- swipe between tabs ----------
(() => {
  let sx = 0, sy = 0, st = 0, ok = false;
  document.addEventListener('touchstart', e => {
    if (!S || !S.settings.swipe || e.touches.length !== 1) { ok = false; return; }
    const t = e.target; ok = !t.closest('#modal:not(.hidden),#splash:not(.hidden),input,textarea,select,.noswipe,.subnav');
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!ok) return; ok = false;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - st > 700) return;
    const i = TABS.findIndex(t => t.id === ui.tab), j = i + (dx < 0 ? 1 : -1);
    if (j >= 0 && j < TABS.length) go(TABS[j].id);
  }, { passive: true });
})();

// ---------- events ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) { if (e.target.id === 'modal') closeModal(); return; }
  const f = A[el.dataset.a]; if (f) { e.preventDefault(); try { f(el, e); } catch (err) { console.error(err); toast('Something went wrong: ' + err.message); } }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) C[el.dataset.c](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && I[el.dataset.in]) I[el.dataset.in](el, e); });

// ---------- notifications ----------
function beep() { try { const ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.15, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4); o.start(); o.stop(ac.currentTime + 0.4); } catch (e) {} }
async function note(tag, title, body, opt = {}) {
  if (!S.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return false;
  const o = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/favicon-64.png', vibrate: opt.vibrate || [200, 100, 200], renotify: true, data: opt.data || {}, actions: opt.actions || [] };
  try { const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) { await reg.showNotification(title, o); return true; } } catch (e) {}
  try { delete o.actions; new Notification(title, o); return true; } catch (e) { return false; }
}
async function askNotify() {
  if (!('Notification' in window)) { toast('This browser cannot show notifications.'); return false; }
  let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission();
  S.settings.notify = p === 'granted'; save();
  if (p !== 'granted') toast('Notifications are blocked — allow them in Chrome › ⋮ › Settings › Notifications.', 5000);
  return p === 'granted';
}
function sentGet() { try { const o = JSON.parse(localStorage.getItem('zurich_sent') || '{}'); return o.d === today() ? o : { d: today() }; } catch (e) { return { d: today() }; } }
function sentSet(o) { try { localStorage.setItem('zurich_sent', JSON.stringify(o)); } catch (e) {} }
function waterPace(d = today()) {
  const w = S.settings.water, from = toMin(w.from), to = toMin(w.to), n = nowHM();
  if (n <= from) return 0; if (n >= to) return w.goal;
  return Math.floor(w.goal * (n - from) / (to - from));
}
function reminderTick() {
  if (!S || !S.setupDone) return;
  const st = S.settings, t = today(), n = nowHM(), sent = sentGet(), out = [];
  const T = targets(), tot = totals(t), rec = dayRec(t);
  // morning report
  if (st.morning.on && !sent.morn && n >= toMin(st.morning.at) && n < toMin(st.morning.at) + 180) {
    const y = pendingReasons()[0];
    sent.morn = 1; if (y) out.push(['zf-morning', `Yesterday: target missed, ${callMe()}`, `${missSummary(y).filter(x => x.bad).map(x => x.k + ' ' + x.txt.split('·')[1].trim()).join(', ')}. Tap to log the reason.`]);
  }
  // evening target check
  if (st.evening.on && !sent.eve && n >= toMin(st.evening.at) && n < toMin(st.evening.at) + 180) {
    sent.eve = 1; const pl = Math.round(T.p - tot.p), kl = Math.round(T.kcal - tot.kcal);
    if (pl > 10) out.push(['zf-evening', `${pl} g protein left, ${callMe()}.`, `${fmtN(Math.max(0, kl))} kcal left today. ${proteinIdea(pl, kl)}`]);
    else if (kl < -T.kcal * 0.1) out.push(['zf-evening', `Over budget by ${fmtN(-kl)} kcal`, 'Keep the rest of today light, sir. Water is fine.']);
  }
  // water
  const w = st.water;
  if (w.on && rec.water < w.goal && n >= toMin(w.from) && n < toMin(w.to)) {
    const last = sent.water || 0, due = Date.now() - last >= num(w.every) * 60000;
    if (due && rec.water < waterPace() + 1 && (sent.waterFirst || n >= toMin(w.from) + 30)) {
      sent.water = Date.now(); sent.waterFirst = 1;
      out.push(['zf-water', `Hydration check: ${rec.water} of ${w.goal} glasses`, 'Drink one now, sir. Tap +1 glass to log it.', { actions: [{ action: 'water1', title: '+1 glass' }] }]);
    }
  }
  // supplement & meal doses
  for (const x of doseList(t)) {
    if (!x.s.remind || !x.ds.time || rec.doses[x.key]) continue; const k = 'd_' + x.key;
    if (!sent[k] && n >= toMin(x.ds.time) && n < toMin(x.ds.time) + 120) { sent[k] = 1; out.push(['zf-' + x.key, `${x.s.name}: ${fmtDose(x.s, x.ds)}`, `${x.ds.when || 'Time to take it'}. Tap Taken to tick it off.`, { actions: [{ action: 'dose:' + x.key, title: 'Taken' }] }]); }
  }
  if (st.meals.on) for (const m of planOf(t)) { const k = 'm_' + m.id; if (m.items.length && !sent[k] && n >= toMin(m.time) - 10 && n < toMin(m.time) + 60) { sent[k] = 1; out.push(['zf-meal', `${m.name} time`, m.items.map(i => food(i.food).name).slice(0, 3).join(', ')]); } }
  // low stock (once a day)
  if (!sent.low) { sent.low = 1; for (const s of S.supps) { const dl = suppDaysLeft(s); if (s.active !== false && dl != null && dl <= num(st.lowDays)) out.push(['zf-low-' + s.id, `${s.name} running low`, `About ${dl} day${dl === 1 ? '' : 's'} left. Add a new one to the grocery list?`]); } }
  sentSet(sent);
  for (const [tag, title, body, opt] of out) {
    if (document.visibilityState === 'visible') { toast(title + ' — ' + body, 6000); if (tag !== 'zf-meal') beep(); }
    else note(tag, title, body, opt || {});
  }
  if (out.length && document.visibilityState === 'visible' && ui.tab === 'today' && !$('#modal:not(.hidden)')) render(true);
}
function proteinIdea(pl, kl) {
  const whey = S.supps.find(s => s.countMacros && num((s.macros || {}).p) >= 15);
  if (whey && pl >= 20) return `Suggest 1 ${unitName(whey, 1)} of ${whey.name}${pl > 40 ? ' and 150 g chicken breast' : ''}.`;
  return pl > 35 ? 'Suggest 150 g chicken breast or a can of tuna.' : 'Suggest 2 boiled eggs or a glass of milk.';
}
setInterval(() => { try { reminderTick(); } catch (e) { console.error(e); } }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S) { if (S.lastSplash !== today() && S.setupDone) showSplash(); render(true); setTimeout(reminderTick, 1500); } });
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'zf-action') handleAction(e.data.action); });
function handleAction(a) {
  if (!a || !S) return;
  if (a === 'water1') { const r = touchDay(today()); r.water++; save(); toast(`Water ${r.water} of ${S.settings.water.goal} ✓`); render(true); }
  if (a.startsWith('dose:')) { const r = touchDay(today()); r.doses[a.slice(5)] = true; save(); toast('Taken ✓'); render(true); }
}
function pendingReasons() {
  // past days (up to 7) that missed target with no reason given, newest first
  const out = [], t = today();
  for (let i = 1; i <= 7; i++) { const d = addD(t, -i); if (d < S.created) break; if (S.reasons[d]) continue; const st = dayStatus(d); if (st === 'miss' || st === 'none') out.push(d); }
  return out;
}
