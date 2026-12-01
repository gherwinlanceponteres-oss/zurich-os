// Zurich Nutrition OS — food: search (built-in, online, barcode), add-food sheet, meal calculator, meal plan, groceries, my foods.
'use strict';
const SYN = [['milkfish', 'bangus'], ['pork belly', 'liempo', 'lechon kawali'], ['fried', 'prito', 'crispy'], ['grilled', 'inihaw', 'bbq', 'barbecue'], ['chicken', 'manok'], ['pork', 'baboy'], ['beef', 'baka'], ['fish', 'isda'], ['shrimp', 'hipon', 'prawn'], ['squid', 'pusit', 'calamares'], ['egg', 'itlog'], ['rice', 'kanin'], ['soup', 'sabaw'], ['noodles', 'pancit'], ['banana', 'saging'], ['coffee', 'kape'], ['milk', 'gatas'], ['porridge', 'lugaw', 'congee'], ['sausage', 'longganisa'], ['bread', 'tinapay'], ['dried fish', 'tuyo'], ['vegetable', 'vegetables', 'gulay', 'veggies'], ['eggplant', 'talong'], ['squash', 'kalabasa'], ['cabbage', 'repolyo'], ['bok choy', 'pechay'], ['water spinach', 'kangkong'], ['mung beans', 'monggo', 'munggo']];
const BROAD = { fish: ['tilapia', 'bangus', 'tuna', 'salmon', 'sardines', 'tanigue', 'danggit', 'tuyo'], isda: ['tilapia', 'bangus', 'tuna', 'salmon', 'sardines', 'tanigue', 'danggit', 'tuyo'], soup: ['sinigang', 'tinola', 'nilaga', 'bulalo', 'batchoy', 'mami', 'lomi'], noodles: ['pancit', 'mami', 'lomi', 'bihon', 'canton', 'palabok', 'spaghetti'], stew: ['caldereta', 'kaldereta', 'mechado', 'afritada', 'menudo'], porridge: ['lugaw', 'goto', 'arroz caldo', 'champorado'], pork: ['liempo', 'lechon', 'sisig', 'crispy pata', 'tocino', 'longganisa', 'menudo', 'bicol express', 'dinuguan'], grilled: ['inasal', 'isaw'], gulay: ['pinakbet', 'monggo', 'laing', 'chopsuey', 'upo', 'sayote', 'kangkong', 'pechay', 'sitaw', 'ampalaya'] };
const SYNMAP = (() => { const m = {}; for (const g of SYN) for (const w of g) { m[w] = m[w] || new Set(); g.forEach(x => m[w].add(x)); } for (const [k, v] of Object.entries(BROAD)) { m[k] = m[k] || new Set([k]); v.forEach(x => m[k].add(x)); } return m; })();
function queryTerms(q) {
  const t = norm(q).trim(); if (!t) return [];
  const used = new Set(), terms = [];
  for (const phrase of Object.keys(SYNMAP).filter(k => k.includes(' ')).sort((a, b) => b.length - a.length)) if ((' ' + t + ' ').includes(' ' + phrase + ' ')) { terms.push([...SYNMAP[phrase]]); phrase.split(' ').forEach(w => used.add(w)); }
  for (const w of t.split(/\s+/)) { if (used.has(w)) continue; const base = w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w; terms.push([w, base, ...(SYNMAP[w] || SYNMAP[base] || [])]); }
  return terms;
}
function hayOf(name, cat) { const AL = window.FOOD_ALIASES || {}; return ' ' + norm(name + ' ' + (AL[name] || '') + (cat === 'Filipino' ? ' filipino pinoy' : '') + (cat === 'Vegetables' ? ' gulay vegetable' : '')) + ' '; }
const termHit = (hay, alts) => alts.some(a => hay.includes(a.length <= 3 ? ' ' + a : a));
function lev1(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
function fuzzyScore(hay, terms) { const words = hay.trim().split(/\s+/); let sc = 0; for (const alts of terms) if (termHit(hay, alts)) sc += 2; else if (alts.some(a => a.length >= 4 && words.some(w => lev1(a, w) || (w.length >= 4 && w.startsWith(a.slice(0, 4)))))) sc += 1; return sc; }
function foodSearch(q) {
  const terms = queryTerms(q || '');
  const mine = Object.entries(S.foods).map(([id, f]) => ({ src: 'my', id, name: f.name, label: f.unit, g: f.g, kcal: f.kcal, p: f.p, c: f.c, f: f.f, cat: f.cat }));
  const db = window.FOODDB.map(r => ({ src: 'db', name: r[0], label: r[1], g: r[2], kcal: r[3], p: r[4], c: r[5], f: r[6], cat: r[7] })).filter(x => !mine.some(m => m.name === x.name));
  if (!terms.length) return { mine, db: [], fuzzy: false };
  const ok = x => terms.every(alts => termHit(hayOf(x.name, x.cat), alts));
  let a = mine.filter(ok), b = db.filter(ok), fuzzy = false;
  if (!a.length && !b.length) { fuzzy = true; const need = Math.max(1, terms.length), rank = arr => arr.map(x => ({ x, sc: fuzzyScore(hayOf(x.name, x.cat), terms) })).filter(o => o.sc >= need).sort((p, q2) => q2.sc - p.sc).map(o => o.x); a = rank(mine); b = rank(db).slice(0, 25); }
  if (!fuzzy) { const first = terms.map(t => t[0]), sc = x => { const n = ' ' + norm(x.name) + ' '; let v = 0; for (const alts of terms) if (termHit(n, alts)) v += 3; if (first[0] && n.trim().startsWith(first[0])) v += 2; return v - n.length / 60; }; a.sort((p, q2) => sc(q2) - sc(p)); b.sort((p, q2) => sc(q2) - sc(p)); }
  return { mine: a, db: b.slice(0, 40), fuzzy };
}
function fetchT(url, ms = 9000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); return fetch(url, { signal: c.signal }).finally(() => clearTimeout(t)); }
const titleCase = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());
async function usdaSearch(q) {
  const r = await fetchT(`https://api.nal.usda.gov/fdc/v1/foods/search?api_key=DEMO_KEY&pageSize=20&dataType=${encodeURIComponent('Foundation,SR Legacy,Survey (FNDDS)')}&query=${encodeURIComponent(q)}`);
  if (r.status === 429) throw new Error('busy'); if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json(), val = (f, nums, names) => { const n = (f.foodNutrients || []).find(x => nums.includes(String(x.nutrientNumber)) || names.some(nm => (x.nutrientName || '').startsWith(nm) && (nm !== 'Energy' || /kcal/i.test(x.unitName || '')))); return n ? +n.value || 0 : null; };
  return (j.foods || []).map(f => { const k = val(f, ['208', '957', '958'], ['Energy']); if (k == null) return null; return { src: 'usda', name: titleCase(f.description || 'Food'), label: '100 g', g: 100, kcal: k, p: val(f, ['203'], ['Protein']) || 0, c: val(f, ['205'], ['Carbohydrate']) || 0, f: val(f, ['204'], ['Total lipid']) || 0, cat: 'Online' }; }).filter(Boolean).slice(0, 15);
}
async function offSearch(q) {
  const r = await fetchT(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=product_name,brands,nutriments,serving_quantity,serving_size`);
  if (!r.ok) throw new Error('http ' + r.status); const j = await r.json();
  return (j.products || []).filter(p => p.product_name && p.nutriments && (p.nutriments['energy-kcal_100g'] != null || p.nutriments.energy_100g != null)).slice(0, 12).map(p => {
    const n = p.nutriments, sg = num(p.serving_quantity) || 100, k100 = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : n.energy_100g / 4.184, m = sg / 100;
    return { src: 'off', name: p.product_name + (p.brands ? ` (${p.brands.split(',')[0]})` : ''), label: p.serving_size || '100 g', g: sg, kcal: k100 * m, p: (n.proteins_100g || 0) * m, c: (n.carbohydrates_100g || 0) * m, f: (n.fat_100g || 0) * m, cat: 'Online' };
  });
}
const initials = n => esc((String(n).trim()[0] || '?').toUpperCase());

// ---------- the + Add food sheet ----------
let FL = null; // { mode, q, list, sel, amtMode, amt, meal, target:'day'|'plan', cb }
function defaultMeal() { const n = nowHM(), m = planOf(today()); let best = m[0]; for (const x of m) if (n >= toMin(x.time) - 60) best = x; return best ? best.id : 'extra'; }
function openAdd(opt = {}) {
  FL = { mode: 'search', q: '', list: [], sel: null, amtMode: 'srv', amt: 1, meal: opt.meal || defaultMeal(), date: opt.date || today(), pick: opt.pick || null, title: opt.title || 'Add food', usda: null, off: null, onlineMsg: '' };
  window.onModalClose = stopScan;
  openModal(`<div class="row between"><div><div class="lbl">${FL.pick ? 'Meal plan' : fmtD(FL.date)}</div><h2>${esc(FL.title)}</h2></div><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div>
  ${FL.pick ? '' : `<div class="grid4" style="margin-top:12px">${[['search', 'Search'], ['scan', 'Barcode'], ['quick', 'Quick add'], ['calc', 'Meal calc']].map(([k, l]) => `<button class="chip ${k === 'search' ? 'on' : ''}" data-a="flTab" data-v="${k}" style="min-height:48px">${l}</button>`).join('')}</div>`}
  <div id="flBody" style="margin-top:12px"></div>`);
  flSearchView();
}
A.addFood = () => openAdd();
A.flTab = el => { stopScan(); FL.mode = el.dataset.v; FL.sel = null; $$('[data-a=flTab]').forEach(b => b.classList.toggle('on', b === el)); ({ search: flSearchView, scan: flScan, quick: flQuick, calc: mcView })[FL.mode](); };
function flSearchView() {
  $('#flBody').innerHTML = `<input type="search" id="flQ" data-in="flQ" placeholder="Search: bangus, adobo, itlog, rice…" autocomplete="off" value="${esc(FL.q)}"><div id="flRes" style="margin-top:10px"></div>`;
  flResults(); setTimeout(() => { const q = $('#flQ'); if (q && !('ontouchstart' in window)) q.focus(); }, 60);
}
I.flQ = el => { FL.q = el.value; FL.usda = FL.off = null; FL.onlineMsg = ''; flResults(); };
function fRow(it, i) { return `<button class="fres" data-a="flPick" data-i="${i}"><span class="ic">${initials(it.name)}</span><span class="grow"><b>${esc(it.name)}</b><span class="tiny muted" style="display:block">${esc(it.label || '')}${it.g ? ` · ${r0(it.g)} g` : ''}${it.src === 'my' ? ' · my food' : it.cat === 'Filipino' ? ' · Filipino' : it.src === 'usda' || it.src === 'off' ? ' · online' : ''}</span></span><span class="kc"><b>${r0(it.kcal)}</b>${r1(it.p)} g P</span></button>`; }
function flResults() {
  const box = $('#flRes'); if (!box) return;
  const q = FL.q.trim(); let h = ''; FL.list = [];
  const add = (title, arr) => { if (!arr.length) return; h += `<div class="lbl" style="margin:10px 0 6px">${title}</div>` + arr.map(x => fRow(x, FL.list.push(x) - 1)).join(''); };
  if (!q) {
    const recent = recentFoods(); add('Recent', recent); add('My foods', foodSearch('').mine.filter(x => !recent.some(r => r.name === x.name)).slice(0, 15));
    if (!FL.list.length) h = '<div class="empty">Type a food — the built-in list has 260+ foods, 115+ Filipino.</div>';
  } else {
    const r = foodSearch(q); add('My foods', r.mine); add(r.fuzzy ? 'Closest matches' : 'Food list', r.db);
    if (FL.usda || FL.off) { add('Online · whole foods', FL.usda || []); add('Online · packaged', FL.off || []); }
    h += `<div class="sug">${FL.onlineMsg ? esc(FL.onlineMsg) + '<br>' : ''}${FL.loading ? 'Searching online…' : `<button class="btn sm" data-a="flOnline">Search online for “${esc(q)}”</button>`} <button class="btn sm" data-a="flManual">Enter it myself</button></div>`;
  }
  box.innerHTML = h;
}
function recentFoods() {
  const seen = new Map();
  for (const d of Object.keys(S.days).sort().reverse().slice(0, 14)) for (const e of S.days[d].extras || []) if (!seen.has(e.name)) seen.set(e.name, { src: 'recent', name: e.name, label: e.label || '1 serving', g: e.g1 || 0, kcal: e.kcal / (e.qty || 1), p: e.p / (e.qty || 1), c: e.c / (e.qty || 1), f: e.f / (e.qty || 1), cat: 'Recent' });
  return [...seen.values()].slice(0, 6);
}
A.flOnline = async () => {
  const q = FL.q.trim(); if (!q) return;
  if (!navigator.onLine) { FL.onlineMsg = 'No internet right now — the built-in foods still work offline.'; return flResults(); }
  FL.loading = true; flResults();
  const en = queryTerms(q).map(a => a.find(w => /^[a-z ]+$/.test(w) && !['bangus', 'liempo', 'manok', 'baboy', 'isda', 'prito', 'inihaw', 'itlog', 'kanin', 'gulay'].includes(w)) || a[0]).join(' ');
  const [u, o] = await Promise.allSettled([usdaSearch(en || q), offSearch(q)]);
  FL.loading = false; FL.usda = u.status === 'fulfilled' ? u.value : []; FL.off = o.status === 'fulfilled' ? o.value : [];
  FL.onlineMsg = !FL.usda.length && !FL.off.length ? `Nothing found online for “${q}”${u.status === 'rejected' && u.reason && u.reason.message === 'busy' ? ' (USDA is busy, try again in a minute)' : ''}. You can enter it yourself.` : '';
  flResults();
};
A.flPick = el => { FL.sel = FL.list[+el.dataset.i]; FL.amtMode = 'srv'; FL.amt = 1; flDetail(); };
function flCalc() { const s = FL.sel, q = FL.amtMode === 'g' && s.g ? num(FL.amt) / s.g : num(FL.amt); return { q, kcal: s.kcal * q, p: s.p * q, c: s.c * q, f: s.f * q }; }
function flDetail() {
  const s = FL.sel, v = flCalc(), meals = planOf(FL.date);
  $('#flBody').innerHTML = `<div class="card acc"><div class="row between"><div class="grow"><b style="font-size:18px">${esc(s.name)}</b><div class="tiny muted">${esc(s.label || '')}${s.g ? ' · ' + r0(s.g) + ' g' : ''}</div></div><button class="btn sm" data-a="flBack">‹ Back</button></div>
  ${s.g ? `<div class="seg" style="margin-top:10px"><button class="chip ${FL.amtMode === 'srv' ? 'on' : ''}" data-a="flMode" data-v="srv">Servings</button><button class="chip ${FL.amtMode === 'g' ? 'on' : ''}" data-a="flMode" data-v="g">Grams</button></div>` : ''}
  <div class="row" style="margin-top:10px"><button class="iconbtn" data-a="flStep" data-n="-1" aria-label="Less">−</button><input type="number" inputmode="decimal" id="flAmt" data-in="flAmt" value="${FL.amt}" style="text-align:center;font-family:Orbitron;font-size:22px"><button class="iconbtn" data-a="flStep" data-n="1" aria-label="More">+</button></div>
  <div class="tiny muted" style="text-align:center;margin-top:4px">${FL.amtMode === 'g' ? 'grams' : 'servings of ' + esc(s.label || '1 serving')}</div>
  <div class="grid4" id="flMac" style="margin-top:10px">${macGrid(v)}</div>
  ${FL.pick ? '' : `<div class="lbl" style="margin-top:12px">Add to</div><div class="chips" style="margin-top:6px">${meals.map(m => `<button class="chip ${FL.meal === m.id ? 'on' : ''}" data-a="flMeal" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div>`}
  <label class="small row" style="margin-top:10px"><input type="checkbox" id="flSave" style="width:20px;min-height:0" ${s.src === 'my' ? 'checked disabled' : ''}> Save to My foods for next time</label></div>
  <button class="btn primary block" style="margin-top:6px;min-height:52px" data-a="flLog">${FL.pick ? 'ADD TO PLAN' : 'ADD · ' + fmtN(v.kcal) + ' KCAL'}</button>`;
}
const macGrid = v => `<div class="kpi"><b>${fmtN(v.kcal)}</b><span>kcal</span></div><div class="kpi"><b style="color:var(--p)">${r1(v.p)}</b><span>protein g</span></div><div class="kpi"><b style="color:var(--c)">${r1(v.c)}</b><span>carbs g</span></div><div class="kpi"><b style="color:var(--f)">${r1(v.f)}</b><span>fat g</span></div>`;
I.flAmt = el => { FL.amt = el.value; const m = $('#flMac'); if (m) m.innerHTML = macGrid(flCalc()); const b = $('[data-a=flLog]'); if (b && !FL.pick) b.textContent = 'ADD · ' + fmtN(flCalc().kcal) + ' KCAL'; };
A.flMode = el => { if (FL.amtMode === el.dataset.v) return; FL.amtMode = el.dataset.v; FL.amt = FL.amtMode === 'g' ? r0(FL.sel.g * (num(FL.amt) || 1)) : 1; flDetail(); };
A.flStep = el => { const st = FL.amtMode === 'g' ? 10 : 0.5; FL.amt = Math.max(0, r1(num(FL.amt) + st * +el.dataset.n)); flDetail(); };
A.flMeal = el => { FL.meal = el.dataset.v; $$('[data-a=flMeal]').forEach(b => b.classList.toggle('on', b === el)); };
A.flBack = () => { FL.sel = null; flSearchView(); };
A.flLog = () => {
  const s = FL.sel, v = flCalc(); if (!(v.q > 0)) return toast('Enter an amount.');
  const keep = $('#flSave') && $('#flSave').checked; let id = s.src === 'my' ? s.id : null;
  if (keep && !id) id = addFoodFrom(s);
  if (FL.pick) { if (!id) id = addFoodFrom(s); const cb = FL.pick; save(); closeModal(); cb(id, v.q); return; }
  const r = touchDay(FL.date); r.extras.push({ name: s.name, label: s.label, g1: s.g, qty: v.q, meal: FL.meal, kcal: r1(v.kcal), p: r1(v.p), c: r1(v.c), f: r1(v.f), at: Date.now() });
  save(); closeModal(); render(true); toast(`${s.name} added · ${fmtN(v.kcal)} kcal`);
};
A.flManual = () => flQuick(FL.q);
function flQuick(name = '') {
  FL.mode = 'quick';
  $('#flBody').innerHTML = `<div class="card"><label class="f">Food name</label><input id="qkN" value="${esc(name)}" placeholder="e.g. Tita's pancit">
  <div class="grid2"><div><label class="f">Serving</label><input id="qkU" placeholder="1 plate" value="1 serving"></div><div><label class="f">Grams (optional)</label><input id="qkG" type="number" inputmode="decimal"></div></div>
  <div class="grid4"><div><label class="f">kcal</label><input id="qkK" type="number" inputmode="decimal"></div><div><label class="f">Protein</label><input id="qkP" type="number" inputmode="decimal"></div><div><label class="f">Carbs</label><input id="qkC" type="number" inputmode="decimal"></div><div><label class="f">Fat</label><input id="qkF" type="number" inputmode="decimal"></div></div>
  <label class="small row" style="margin-top:10px"><input type="checkbox" id="qkSave" style="width:20px;min-height:0" checked> Save to My foods</label></div>
  <button class="btn primary block" data-a="qkGo" style="min-height:52px">CONTINUE</button>`;
}
A.qkGo = () => {
  const n = $('#qkN').value.trim(), k = num($('#qkK').value); if (!n) return toast('Give it a name.'); if (!k) return toast('Enter the calories.');
  FL.sel = { src: 'manual', name: n, label: $('#qkU').value.trim() || '1 serving', g: num($('#qkG').value), kcal: k, p: num($('#qkP').value), c: num($('#qkC').value), f: num($('#qkF').value), cat: 'My foods' };
  if ($('#qkSave').checked) { const id = addFoodFrom(FL.sel); FL.sel = { ...FL.sel, src: 'my', id }; save(); }
  FL.amtMode = 'srv'; FL.amt = 1; flDetail();
};

// ---------- barcode ----------
const ZXING_URLS = ['https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js', 'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js'];
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
async function loadZXing() { if (window.ZXing) return window.ZXing; for (const u of ZXING_URLS) { try { await loadScript(u); if (window.ZXing) return window.ZXing; } catch (e) {} } throw new Error('reader'); }
async function nativeDetector() { try { if (!('BarcodeDetector' in window)) return null; const f = await BarcodeDetector.getSupportedFormats(); if (!f.includes('ean_13') && !f.includes('upc_a')) return null; return new BarcodeDetector({ formats: f }); } catch (e) { return null; } }
function stopScan() { if (FL && FL.stream) { FL.stream.getTracks().forEach(t => t.stop()); FL.stream = null; } if (FL && FL.zx) { try { FL.zx.reset(); } catch (e) {} FL.zx = null; } }
async function flScan() {
  $('#flBody').innerHTML = `<video id="scanV" playsinline muted></video><div class="small muted" id="scanMsg" style="margin-top:8px">Starting camera…</div>
  <label class="btn block" style="margin-top:10px">Take a photo of the barcode instead<input type="file" accept="image/*" capture="environment" data-c="scanPhoto" style="display:none"></label>
  <div class="row" style="margin-top:10px"><input type="text" inputmode="numeric" id="scanCode" placeholder="…or type the barcode number"><button class="btn" data-a="flLookup">Look up</button></div>`;
  const say = t => { const m = $('#scanMsg'); if (m) m.textContent = t; };
  if (!navigator.onLine) say('No internet — barcode lookup needs internet. Search the food list instead.');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $('#scanV').style.display = 'none'; return say('Camera not available here — take a photo or type the number.'); }
  try {
    const det = await nativeDetector();
    if (det) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); FL.stream = stream;
      const v = $('#scanV'); v.srcObject = stream; await v.play(); say('Point the back camera at the barcode, 10–20 cm away.');
      const loop = async () => { if (!FL || !FL.stream || !$('#scanV')) return; try { const c = await det.detect(v); if (c.length) return lookupBarcode(c[0].rawValue); } catch (e) {} setTimeout(loop, 250); }; loop();
    } else {
      say('Loading the barcode reader…'); const ZX = await loadZXing(), reader = new ZX.BrowserMultiFormatReader(); FL.zx = reader;
      say('Point the back camera at the barcode, 10–20 cm away.');
      await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, $('#scanV'), res => { if (res && FL && FL.zx) lookupBarcode(res.getText ? res.getText() : res.text); });
    }
  } catch (e) { const v = $('#scanV'); if (v) v.style.display = 'none'; say(e && e.name === 'NotAllowedError' ? 'Camera permission is blocked — allow it in Chrome site settings, or take a photo / type the number.' : 'Camera could not start — take a photo or type the number.'); }
}
C.scanPhoto = async el => {
  const f = el.files[0]; if (!f) return; const say = t => { const m = $('#scanMsg'); if (m) m.textContent = t; }; say('Reading the barcode from the photo…');
  try {
    const det = await nativeDetector(); if (det) { const c = await det.detect(await createImageBitmap(f)); if (c.length) return lookupBarcode(c[0].rawValue); }
    const ZX = await loadZXing(), url = URL.createObjectURL(f), res = await new ZX.BrowserMultiFormatReader().decodeFromImageUrl(url); URL.revokeObjectURL(url);
    lookupBarcode(res.getText ? res.getText() : res.text);
  } catch (e) { say("Couldn't read the barcode — try closer, in good light, or type the number."); }
};
A.flLookup = () => lookupBarcode($('#scanCode').value);
async function lookupBarcode(code) {
  const say = t => { const m = $('#scanMsg'); if (m) m.textContent = t; };
  code = String(code || '').replace(/\D/g, ''); if (code.length < 6) return say('Type the full number under the barcode (8–13 digits).');
  if (!navigator.onLine) return say('Barcode lookup needs internet.');
  stopScan(); say('Found ' + code + ' — looking it up…');
  let p = null;
  try { const r = await fetchT(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,nutriments,serving_quantity,serving_size`), j = await r.json(); if (j && j.product && j.product.product_name) p = j.product; } catch (e) {}
  if (!p) return say(`Barcode ${code} isn't in the free food database. Use Quick add with the label values.`);
  const n = p.nutriments || {}, sg = num(p.serving_quantity) || 100, m = sg / 100, k100 = n['energy-kcal_100g'] != null ? n['energy-kcal_100g'] : n.energy_100g != null ? n.energy_100g / 4.184 : null;
  if (k100 == null) return say(`Found "${p.product_name}" but it has no nutrition info. Use Quick add.`);
  FL.sel = { src: 'off', name: p.product_name + (p.brands ? ` (${String(p.brands).split(',')[0]})` : ''), label: p.serving_size || '100 g', g: sg, kcal: k100 * m, p: (n.proteins_100g || 0) * m, c: (n.carbohydrates_100g || 0) * m, f: (n.fat_100g || 0) * m, cat: 'Online' };
  FL.amtMode = 'srv'; FL.amt = 1; flDetail();
}

// ---------- meal calculator (home-cooked dish) ----------
let MC = { name: '', serv: 4, ings: [] };
function mcView() {
  const tot = MC.ings.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f, g: a.g + x.g }), { kcal: 0, p: 0, c: 0, f: 0, g: 0 }), sv = Math.max(1, num(MC.serv));
  $('#flBody').innerHTML = `<div class="small muted">Add the raw ingredients of a home-cooked dish; get calories and macros per serving.</div>
  <label class="f">Dish name</label><input id="mcN" data-in="mcN" value="${esc(MC.name)}" placeholder="e.g. Mama's chicken adobo">
  <div class="card" style="margin-top:10px">${MC.ings.length ? MC.ings.map((x, i) => `<div class="list-item"><div class="grow"><b>${esc(x.name)}</b><div class="tiny muted">${r0(x.g)} g · ${fmtN(x.kcal)} kcal · ${r1(x.p)} g P</div></div><button class="iconbtn" data-a="mcDel" data-i="${i}" aria-label="Remove">✕</button></div>`).join('') : '<div class="empty">No ingredients yet.</div>'}
  <button class="btn dash block" data-a="mcAdd" style="margin-top:8px">+ Add ingredient</button></div>
  <div class="grid2"><div><label class="f">Servings it makes</label><input type="number" inputmode="decimal" id="mcS" data-in="mcS" value="${MC.serv}"></div><div><label class="f">Total</label><div class="kpi"><b>${fmtN(tot.kcal)}</b><span>kcal · ${r0(tot.g)} g</span></div></div></div>
  <div class="lbl" style="margin-top:10px">Per serving</div><div class="grid4" style="margin-top:6px">${macGrid({ kcal: tot.kcal / sv, p: tot.p / sv, c: tot.c / sv, f: tot.f / sv })}</div>
  <button class="btn primary block" style="margin-top:12px;min-height:52px" data-a="mcSave" ${MC.ings.length ? '' : 'disabled'}>SAVE DISH &amp; LOG 1 SERVING</button>`;
}
I.mcN = el => { MC.name = el.value; };
I.mcS = el => { MC.serv = el.value; };
A.mcDel = el => { MC.ings.splice(+el.dataset.i, 1); mcView(); };
A.mcAdd = () => {
  const back = { ...FL };
  $('#flBody').innerHTML = `<input type="search" id="mcQ" data-in="mcQ" placeholder="Ingredient: chicken thigh, soy sauce, rice…"><div id="mcRes" style="margin-top:8px"></div><button class="btn block" data-a="mcBack" style="margin-top:8px">‹ Back to dish</button>`;
  FL.mcBack = back;
};
I.mcQ = el => { const r = foodSearch(el.value); FL.list = [...r.mine, ...r.db].slice(0, 20); $('#mcRes').innerHTML = FL.list.map((x, i) => `<button class="fres" data-a="mcPick" data-i="${i}"><span class="ic">${initials(x.name)}</span><span class="grow"><b>${esc(x.name)}</b><span class="tiny muted" style="display:block">${esc(x.label)}${x.g ? ' · ' + r0(x.g) + ' g' : ''}</span></span><span class="kc"><b>${r0(x.kcal)}</b>kcal</span></button>`).join(''); };
A.mcPick = el => {
  const x = FL.list[+el.dataset.i];
  $('#mcRes').innerHTML = `<div class="card acc"><b>${esc(x.name)}</b><label class="f">How many grams in the whole pot?</label><input type="number" inputmode="decimal" id="mcG" value="${r0(x.g || 100)}"><button class="btn primary block" style="margin-top:8px" data-a="mcOk">ADD</button></div>`;
  FL.mcSel = x;
};
A.mcOk = () => { const x = FL.mcSel, g = num($('#mcG').value), q = x.g ? g / x.g : 1; MC.ings.push({ name: x.name, g, kcal: x.kcal * q, p: x.p * q, c: x.c * q, f: x.f * q }); mcView(); };
A.mcBack = () => mcView();
A.mcSave = () => {
  const n = (MC.name || '').trim(); if (!n) return toast('Give the dish a name.');
  const tot = MC.ings.reduce((a, x) => ({ kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f, g: a.g + x.g }), { kcal: 0, p: 0, c: 0, f: 0, g: 0 }), sv = Math.max(1, num(MC.serv));
  const it = { src: 'manual', name: n, label: '1 serving', g: tot.g / sv, kcal: tot.kcal / sv, p: tot.p / sv, c: tot.c / sv, f: tot.f / sv, cat: 'My foods' };
  const id = addFoodFrom(it); save(); FL.sel = { ...it, src: 'my', id }; FL.amtMode = 'srv'; FL.amt = 1; MC = { name: '', serv: 4, ings: [] };
  $$('[data-a=flTab]').forEach(b => b.classList.toggle('on', b.dataset.v === 'search')); flDetail(); toast('Saved to My foods ✓');
};

// ---------- meal plan ----------
function planView(which) {
  const P = S.plans[which], T = targets(); let tot = { kcal: 0, p: 0 };
  P.forEach(m => m.items.forEach(it => { const f = food(it.food); tot.kcal += f.kcal * it.qty; tot.p += f.p * it.qty; }));
  const dsup = doseList(which === 'weekend' ? nextDay(true) : nextDay(false)); dsup.forEach(x => { const m = doseMacros(x.s, x.ds); tot.kcal += m.kcal; tot.p += m.p; });
  const diff = tot.kcal - T.kcal;
  return `<div class="card acc"><div class="row between"><div><div class="lbl">Plan total ${dsup.length ? '· incl. supplements' : ''}</div><div class="hud" style="font-size:22px;font-weight:900;color:var(--bright)">${fmtN(tot.kcal)} <span class="small muted">/ ${fmtN(T.kcal)} kcal</span></div></div>
  <div style="text-align:right" class="small"><b style="color:var(--p)">${r0(tot.p)} g</b> / ${T.p} g protein<br><span class="${Math.abs(diff) <= T.kcal * 0.1 && tot.p >= T.p * 0.9 ? 'good-t' : 'warn-t'}">${Math.abs(diff) <= T.kcal * 0.1 ? (tot.p >= T.p * 0.9 ? 'On target' : 'Protein low') : diff > 0 ? fmtN(diff) + ' over' : fmtN(-diff) + ' under'}</span></div></div></div>
  <div class="small muted" style="margin:0 2px 8px">${which === 'weekday' ? 'Used Monday–Friday' : 'Used on Saturday & Sunday'}. It appears on Today to tick off; amounts can be changed per day.</div>
  ${P.map((m, mi) => `<div class="meal"><div class="meal-h"><div class="lbl">${esc(m.name)} · ${esc(m.time)}</div><button class="btn sm" data-a="mealEdit" data-w="${which}" data-m="${mi}">Edit</button></div>
    ${m.items.map((it, ii) => { const f = food(it.food); return `<div class="item"><div class="grow"><b>${esc(f.name)}</b><div class="tiny muted">${esc(f.unit)} · ${fmtN(f.kcal * it.qty)} kcal · ${r1(f.p * it.qty)} g P</div></div><div class="qty"><button data-a="pQty" data-w="${which}" data-m="${mi}" data-i="${ii}" data-n="-1" aria-label="Less">−</button><span>${it.qty}</span><button data-a="pQty" data-w="${which}" data-m="${mi}" data-i="${ii}" data-n="1" aria-label="More">+</button></div><button class="iconbtn" data-a="pDel" data-w="${which}" data-m="${mi}" data-i="${ii}" aria-label="Remove" style="width:36px;height:36px">✕</button></div>`; }).join('') || '<div class="tiny muted" style="padding:6px 0">Nothing planned yet.</div>'}
    <button class="btn dash sm" data-a="pAdd" data-w="${which}" data-m="${mi}" style="margin-top:4px">+ Add food</button></div>`).join('')}
  <div class="row" style="gap:8px"><button class="btn grow" data-a="mealNew" data-w="${which}">+ Add a meal</button><button class="btn grow" data-a="planCopy" data-w="${which}">Copy from ${which === 'weekday' ? 'weekend' : 'weekday'}</button></div>`;
}
function nextDay(weekend) { let d = today(); for (let i = 0; i < 7; i++) { if (isWeekend(d) === weekend) return d; d = addD(d, 1); } return today(); }
VIEWS.plan_weekday = () => planView('weekday');
VIEWS.plan_weekend = () => planView('weekend');
A.pQty = el => { const it = S.plans[el.dataset.w][+el.dataset.m].items[+el.dataset.i]; it.qty = Math.max(0.5, r1(it.qty + 0.5 * +el.dataset.n)); save(); render(true); };
A.pDel = el => { S.plans[el.dataset.w][+el.dataset.m].items.splice(+el.dataset.i, 1); save(); render(true); };
A.pAdd = el => { const w = el.dataset.w, m = +el.dataset.m; openAdd({ pick: (id, q) => { S.plans[w][m].items.push({ food: id, qty: r1(q) || 1 }); save(); render(true); toast('Added to ' + S.plans[w][m].name); }, title: 'Add to ' + S.plans[w][m].name }); };
A.mealEdit = el => {
  const w = el.dataset.w, mi = +el.dataset.m, m = S.plans[w][mi];
  openModal(`<div class="row between"><h2>Edit meal</h2><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div><label class="f">Name</label><input id="meN" value="${esc(m.name)}"><label class="f">Time</label><input id="meT" type="time" value="${esc(m.time)}">
  <button class="btn primary block" style="margin-top:12px" data-a="mealSave" data-w="${w}" data-m="${mi}">SAVE</button><button class="btn danger block" style="margin-top:8px" data-a="mealDel" data-w="${w}" data-m="${mi}">Delete this meal</button>`);
};
A.mealSave = el => { const m = S.plans[el.dataset.w][+el.dataset.m]; m.name = $('#meN').value.trim() || m.name; m.time = $('#meT').value || m.time; S.plans[el.dataset.w].sort((a, b) => toMin(a.time) - toMin(b.time)); save(); closeModal(); render(true); };
A.mealDel = el => { const P = S.plans[el.dataset.w]; if (!confirm(`Delete ${P[+el.dataset.m].name} and its foods?`)) return; P.splice(+el.dataset.m, 1); save(); closeModal(); render(true); };
A.mealNew = el => { const P = S.plans[el.dataset.w]; P.push({ id: 'm' + uid(), name: 'Meal ' + (P.length + 1), time: '15:00', items: [] }); P.sort((a, b) => toMin(a.time) - toMin(b.time)); save(); render(true); };
A.planCopy = el => { const w = el.dataset.w, o = w === 'weekday' ? 'weekend' : 'weekday'; if (!confirm(`Replace the ${w} plan with a copy of the ${o} plan?`)) return; S.plans[w] = JSON.parse(JSON.stringify(S.plans[o])); save(); render(true); };

// ---------- groceries ----------
function weekKey() { const d = pd(today()), back = (d.getDay() + 7) % 7; d.setDate(d.getDate() - back); return ymd(d); } // week starting Sunday (shopping day)
VIEWS.plan_grocery = () => {
  const need = {}, wk = weekKey();
  for (let i = 0; i < 7; i++) { const d = addD(wk, i); for (const m of planOf(d)) for (const it of m.items) { const f = food(it.food), k = it.food; need[k] = need[k] || { name: f.name, unit: f.unit, g: 0, n: 0 }; need[k].n += it.qty; need[k].g += (f.g || 0) * it.qty; } }
  const ck = S.grocery.checked[wk] || {}, rows = Object.entries(need).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const amt = x => x.g >= 1000 ? r1(x.g / 1000) + ' kg' : x.g ? r0(x.g) + ' g' : '';
  return `<div class="small muted" style="margin:0 2px 8px">For the week of ${fmtD(wk)}, from your weekday and weekend plans. Tick items as you shop.</div>
  <div class="card">${rows.length ? rows.map(([k, x]) => `<label class="list-item"><input type="checkbox" data-c="gk" data-k="${esc(k)}" ${ck[k] ? 'checked' : ''} style="width:22px;min-height:0"><div class="grow" style="${ck[k] ? 'text-decoration:line-through;opacity:.6' : ''}"><b>${esc(x.name)}</b><div class="tiny muted">${r1(x.n)} × ${esc(x.unit)}${amt(x) ? ' · about ' + amt(x) : ''}</div></div></label>`).join('') : '<div class="empty">Plan some meals first and the list fills itself.</div>'}</div>
  <div class="card"><h3>Extra items</h3>${S.grocery.extra.map((x, i) => `<div class="list-item"><input type="checkbox" data-c="gx" data-i="${i}" ${x.done ? 'checked' : ''} style="width:22px;min-height:0"><div class="grow" style="${x.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(x.name)}</div><button class="iconbtn" data-a="gxDel" data-i="${i}" aria-label="Remove" style="width:36px;height:36px">✕</button></div>`).join('') || '<div class="tiny muted">Supplements running low are added here too.</div>'}
  <div class="row" style="margin-top:8px"><input id="gxN" placeholder="Add an item"><button class="btn" data-a="gxAdd">Add</button></div></div>`;
};
C.gk = el => { const wk = weekKey(); S.grocery.checked[wk] = S.grocery.checked[wk] || {}; S.grocery.checked[wk][el.dataset.k] = el.checked; save(); render(true); };
C.gx = el => { S.grocery.extra[+el.dataset.i].done = el.checked; save(); render(true); };
A.gxAdd = () => { const n = $('#gxN').value.trim(); if (!n) return; S.grocery.extra.push({ name: n, done: false }); save(); render(true); };
A.gxDel = el => { S.grocery.extra.splice(+el.dataset.i, 1); save(); render(true); };
function addGrocery(name) { if (!S.grocery.extra.some(x => x.name === name && !x.done)) S.grocery.extra.push({ name, done: false }); save(); }

// ---------- my foods ----------
VIEWS.plan_foods = () => {
  const rows = Object.entries(S.foods).sort((a, b) => a[1].name.localeCompare(b[1].name));
  return `<div class="small muted" style="margin:0 2px 8px">Foods you saved or used in your plan. Tap to edit; the delete button also removes it from your plans.</div>
  <button class="btn dash block" data-a="foodNew" style="margin-bottom:10px">+ Create a food</button>
  <div class="card">${rows.length ? rows.map(([id, f]) => `<div class="list-item"><button class="grow" data-a="foodEdit" data-id="${esc(id)}" style="background:none;border:none;text-align:left;padding:0"><b>${esc(f.name)}</b><div class="tiny muted">${esc(f.unit)}${f.g ? ' · ' + r0(f.g) + ' g' : ''} · ${fmtN(f.kcal)} kcal · ${r1(f.p)} P · ${r1(f.c)} C · ${r1(f.f)} F</div></button><button class="iconbtn" data-a="foodDel" data-id="${esc(id)}" aria-label="Delete" style="width:36px;height:36px">✕</button></div>`).join('') : '<div class="empty">No saved foods yet.</div>'}</div>`;
};
A.foodNew = () => { openAdd({ title: 'Create a food' }); A.flTab({ dataset: { v: 'quick' } }); };
A.foodEdit = el => {
  const id = el.dataset.id, f = S.foods[id];
  openModal(`<div class="row between"><h2>Edit food</h2><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div>
  <label class="f">Name</label><input id="feN" value="${esc(f.name)}"><div class="grid2"><div><label class="f">Serving</label><input id="feU" value="${esc(f.unit)}"></div><div><label class="f">Grams per serving</label><input id="feG" type="number" inputmode="decimal" value="${f.g || ''}"></div></div>
  <div class="grid4"><div><label class="f">kcal</label><input id="feK" type="number" inputmode="decimal" value="${f.kcal}"></div><div><label class="f">Protein</label><input id="feP" type="number" inputmode="decimal" value="${f.p}"></div><div><label class="f">Carbs</label><input id="feC" type="number" inputmode="decimal" value="${f.c}"></div><div><label class="f">Fat</label><input id="feF" type="number" inputmode="decimal" value="${f.f}"></div></div>
  <button class="btn primary block" style="margin-top:12px" data-a="foodSave" data-id="${esc(id)}">SAVE</button>`);
};
A.foodSave = el => { const f = S.foods[el.dataset.id]; Object.assign(f, { name: $('#feN').value.trim() || f.name, unit: $('#feU').value.trim() || f.unit, g: num($('#feG').value), kcal: num($('#feK').value), p: num($('#feP').value), c: num($('#feC').value), f: num($('#feF').value) }); save(); closeModal(); render(true); toast('Saved ✓'); };
A.foodDel = el => {
  const id = el.dataset.id, used = ['weekday', 'weekend'].some(w => S.plans[w].some(m => m.items.some(i => i.food === id)));
  if (!confirm(`Delete ${S.foods[id].name}?${used ? ' It will also be removed from your meal plan.' : ''}`)) return;
  for (const w of ['weekday', 'weekend']) for (const m of S.plans[w]) m.items = m.items.filter(i => i.food !== id);
  delete S.foods[id]; save(); render(true);
};
