// Zurich Nutrition OS — screens: welcome, setup, today, progress, me, supplements, reminders, settings.
'use strict';
// ---------- welcome splash ----------
function showSplash() {
  S.lastSplash = today(); save();
  const T = targets(), w = S.weights.slice().sort((a, b) => (a.d < b.d ? -1 : 1)), wk = w.filter(x => x.d >= addD(today(), -7));
  const trend = wk.length >= 2 ? r1(wk[wk.length - 1].kg - wk[0].kg) : null, pend = pendingReasons(), m = planOf(today()).find(x => toMin(x.time) > nowHM() && x.items.length);
  const low = S.supps.filter(s => { const d = suppDaysLeft(s); return s.active !== false && d != null && d <= num(S.settings.lowDays); });
  const el = $('#splash'); el.classList.remove('hidden');
  el.innerHTML = `<div class="lbl" style="align-self:stretch;display:flex;justify-content:space-between"><span>ZURICH · NUTRITION OS</span><span>${pad(new Date().getHours())}:${pad(new Date().getMinutes())}</span></div>
  <svg width="220" height="220" viewBox="0 0 260 260" style="margin-top:18px" role="img" aria-label="Systems online"><circle cx="130" cy="130" r="124" fill="none" stroke="var(--line)" stroke-width="1"/><circle cx="130" cy="130" r="112" fill="none" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 10" opacity=".7"/><circle cx="130" cy="130" r="96" fill="none" stroke="var(--acc)" stroke-width="6" stroke-dasharray="150 52"><animateTransform attributeName="transform" type="rotate" from="0 130 130" to="360 130 130" dur="14s" repeatCount="indefinite"/></circle><circle cx="130" cy="130" r="64" fill="var(--panel2)" stroke="var(--acc)" stroke-width="2"/><text x="130" y="148" text-anchor="middle" font-family="Orbitron, Rajdhani, sans-serif" font-weight="900" font-size="52" fill="var(--bright)">Z</text></svg>
  <div class="lbl" style="margin-top:14px;letter-spacing:3px">SYSTEMS ONLINE</div>
  <h1 style="font-size:24px;text-align:center;margin:10px 0 18px;line-height:1.25">${greeting()},<br>${esc(callMe())}.</h1>
  <div class="brief"><div class="lbl" style="margin-bottom:4px">DAILY BRIEFING</div>
  <div>▸ Fuel budget today: <b class="acc-t">${fmtN(T.kcal)} kcal</b></div><div>▸ Protein target: <b class="acc-t">${T.p} g</b> · ${esc(progOf(S.profile.program).name)}</div>
  ${trend != null ? `<div>▸ Weight this week: <b class="acc-t">${trend > 0 ? '+' : ''}${trend} kg</b>.</div>` : ''}
  ${pend.length ? `<div>▸ Yesterday's target was missed. I need a reason, sir.</div>` : ''}
  ${low.map(s => `<div>▸ ${esc(s.name)} runs out in about ${suppDaysLeft(s)} days.</div>`).join('')}
  ${m ? `<div>▸ ${esc(m.name)} is planned for ${esc(m.time)}.</div>` : ''}</div>
  <button class="btn primary block" style="max-width:440px;margin-top:22px;min-height:54px;font-size:14px;letter-spacing:3px" data-a="enter">ENTER</button>`;
}
A.enter = () => { $('#splash').classList.add('hidden'); render(); const p = pendingReasons(); if (p.length) setTimeout(() => reasonSheet(p[0]), 250); };

// ---------- first-time setup ----------
function setupView() {
  const p = S.profile, el = $('#splash'); el.classList.remove('hidden');
  el.innerHTML = `<div style="width:100%;max-width:520px"><div class="row" style="gap:10px"><div class="logo">Z</div><div><h2>Welcome, ${esc(p.name)}</h2><div class="small muted">Set up once. Change anything later in Me.</div></div></div>
  <div class="card" style="margin-top:14px"><h3>1 · About you</h3>
  <div class="grid2"><div><label class="f">Your name</label><input id="suName" value="${esc(p.name)}"></div><div><label class="f">Call me</label><input id="suCall" value="${esc(p.callMe)}" placeholder="Mr. Zurich"></div></div>
  <div class="grid3"><div><label class="f">Sex</label><select id="suSex"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Male</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Female</option></select></div><div><label class="f">Age</label><input id="suAge" type="number" inputmode="numeric" value="${p.age}" data-in="suCalc"></div><div><label class="f">Height (cm)</label><input id="suH" type="number" inputmode="decimal" value="${p.height}" data-in="suCalc"></div></div>
  <div class="grid3"><div><label class="f">Weight (kg)</label><input id="suW" type="number" inputmode="decimal" value="${latestWeight()}" data-in="suCalc"></div><div><label class="f">Body fat %</label><input id="suBf" type="number" inputmode="decimal" value="${p.bf}" placeholder="optional" data-in="suCalc"></div><div><label class="f">Waist (cm)</label><input id="suWaist" type="number" inputmode="decimal" value="${p.waist}" placeholder="optional"></div></div>
  <label class="f">How active?</label><select id="suAct" data-c="suCalc">${ACT.map(([v, l]) => `<option value="${v}" ${num(p.act) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="card"><h3>2 · Choose a program</h3><div id="suProgs"></div></div>
  <div class="card acc" id="suT"></div>
  <button class="btn primary block" data-a="setupDone" style="min-height:54px;font-size:14px">START TRACKING</button>
  <div class="tiny muted" style="text-align:center;margin-top:10px">Everything stays on this phone and works offline.</div></div>`;
  suCalc();
}
function readSetup() {
  const p = S.profile; p.name = $('#suName').value.trim() || 'Zurich'; p.callMe = $('#suCall').value.trim() || p.name; p.sex = $('#suSex').value; p.age = num($('#suAge').value) || 25; p.height = num($('#suH').value) || 170;
  p.weight = num($('#suW').value) || 70; p.bf = $('#suBf').value; p.act = num($('#suAct').value) || 1.55;
}
function suCalc() {
  readSetup(); const saveW = S.weights; S.weights = []; // preview uses the typed weight
  $('#suProgs').innerHTML = PROGRAMS.map(pr => `<button class="prog ${S.profile.program === pr.id ? 'on' : ''}" data-a="suProg" data-p="${pr.id}"><span class="radio"></span><span class="grow"><b>${pr.name}</b><span class="small muted" style="display:block">${pr.note}</span></span><b class="hud">${fmtN(targets(pr.id).kcal)}</b></button>`).join('');
  const T = targets(); S.weights = saveW;
  $('#suT').innerHTML = `<div class="lbl">Your daily targets · calculated automatically</div><div class="grid4" style="margin-top:8px">${macGrid(T)}</div><div class="tiny muted" style="margin-top:8px">BMI ${r1(num(S.profile.weight) / Math.pow(num(S.profile.height) / 100, 2))} · maintenance about ${fmtN(maintenance())} kcal</div>`;
}
I.suCalc = () => suCalc(); C.suCalc = () => suCalc();
A.suProg = el => { S.profile.program = el.dataset.p; suCalc(); };
A.setupDone = () => {
  readSetup(); const p = S.profile; p.waist = $('#suWaist').value;
  S.weights = [{ d: today(), kg: num(p.weight), waist: num(p.waist) || null }];
  S.setupDone = true; S.created = today(); S.lastSplash = today(); touchDay(today()); save();
  $('#splash').classList.add('hidden'); render(); toast(`Systems ready, ${callMe()}.`);
};

// ---------- today ----------
function assistantLine(t, T) {
  const n = nowHM(), pl = Math.round(T.p - t.p), kl = Math.round(T.kcal - t.kcal), rec = dayRec(today()), pace = waterPace();
  const nextMeal = planOf(today()).find(m => toMin(m.time) > n && m.items.length);
  if (kl < -T.kcal * 0.1) return `You are ${fmtN(-kl)} kcal over budget, ${callMe()}. Keep the rest of today light and drink water.`;
  if (n >= 15 * 60 && pl > 15) return `${callMe()}, you are ${pl} g short on protein. ${proteinIdea(pl, kl)}`;
  if (rec.water + 1 < pace) return `Hydration is behind: ${rec.water} of ${S.settings.water.goal} glasses. Drink one now, sir.`;
  const dueDose = doseList(today()).find(x => !rec.doses[x.key] && x.ds.time && toMin(x.ds.time) <= n);
  if (dueDose) return `${dueDose.s.name} (${fmtDose(dueDose.s, dueDose.ds)}) is due. Tap it below once taken.`;
  if (t.kcal >= T.kcal * 0.9 && t.p >= T.p * 0.9) return `Targets reached for today. Excellent work, ${callMe()}.`;
  if (nextMeal) return `${nextMeal.name} is planned for ${nextMeal.time}. ${fmtN(Math.max(0, kl))} kcal and ${Math.max(0, pl)} g protein to go.`;
  return `${fmtN(Math.max(0, kl))} kcal and ${Math.max(0, pl)} g protein left today. On course, sir.`;
}
VIEWS.today = () => {
  const d = today(), T = targets(), t = totals(d), rec = dayRec(d), items = dayItems(d), left = Math.round(T.kcal - t.kcal), pend = pendingReasons();
  let h = `<div class="row between" style="margin-bottom:8px"><div><div class="lbl">${fmtD(d).toUpperCase()}</div><h2 style="margin-top:2px">${greeting()}, ${esc(callMe())}</h2></div><span class="pill">${esc(progOf(S.profile.program).name)}</span></div>`;
  if (pend.length) h += `<div class="card bad"><div class="row between"><div><div class="lbl" style="color:var(--bad)">Target missed · ${fmtD(pend[0])}</div><b>What happened, sir?</b><div class="tiny muted">${pend.length > 1 ? pend.length + ' days need a reason' : missSummary(pend[0]).filter(x => x.bad).map(x => x.k).join(', ') + ' missed'}</div></div><button class="btn" data-a="reasonOpen" data-d="${pend[0]}">Give reason</button></div></div>`;
  h += `<div class="hero"><svg width="170" height="170" viewBox="0 0 190 190" role="img" aria-label="${fmtN(left)} kcal left">${ring(95, 86, 6, t.kcal / T.kcal, t.kcal > T.kcal * 1.1 ? 'var(--bad)' : 'var(--acc)')}${ring(95, 74, 5, t.p / T.p, 'var(--p)')}${ring(95, 63, 5, t.c / T.c, 'var(--c)')}${ring(95, 52, 5, t.f / T.f, 'var(--f)')}<circle cx="95" cy="95" r="42" fill="var(--panel2)" stroke="var(--acc)" stroke-width="1"/><text x="95" y="96" text-anchor="middle" font-family="Orbitron, Rajdhani, sans-serif" font-weight="900" font-size="20" fill="var(--bright)">${fmtN(Math.abs(left))}</text><text x="95" y="113" text-anchor="middle" font-family="Rajdhani, sans-serif" font-weight="700" font-size="12" fill="var(--acc-text)">${left >= 0 ? 'KCAL LEFT' : 'KCAL OVER'}</text></svg>
  <div class="macros"><div><div class="lbl">Fuel</div><b class="acc-t">${fmtN(t.kcal)}</b> / ${fmtN(T.kcal)} kcal</div><div><div class="lbl" style="color:var(--p)">Protein</div><b>${r0(t.p)}</b> / ${T.p} g</div><div><div class="lbl" style="color:var(--c)">Carbs</div><b>${r0(t.c)}</b> / ${T.c} g</div><div><div class="lbl" style="color:var(--f)">Fat</div><b>${r0(t.f)}</b> / ${T.f} g</div></div></div>`;
  if (S.settings.tips) h += `<div class="assist"><span class="lbl">Assistant</span>${esc(assistantLine(t, T))}</div>`;
  h += `<div class="card" style="padding:10px 12px"><div class="row"><span class="lbl" style="color:var(--water);width:84px">Hydration</span><div class="waterbar">${Array.from({ length: S.settings.water.goal }, (_, i) => `<i class="${i < rec.water ? 'on' : ''}"></i>`).join('')}</div><b>${rec.water}/${S.settings.water.goal}</b></div>
  <div class="row" style="margin-top:8px"><button class="btn sm" data-a="water" data-n="-1" aria-label="Remove a glass">−</button><button class="btn sm grow" data-a="water" data-n="1">+1 glass (${S.settings.water.ml} ml)</button></div></div>`;
  const doses = doseList(d);
  if (doses.length) h += `<div class="lbl" style="margin:12px 2px 6px">Supplements</div><div class="grid3">${doses.map(x => `<button class="supbtn ${x.s.type === 'med' || x.s.type === 'other' ? 'med' : ''} ${rec.doses[x.key] ? 'on' : ''}" data-a="dose" data-k="${x.key}">${rec.doses[x.key] ? '✓ ' : ''}${esc(shortName(x.s.name))}<small>${fmtDose(x.s, x.ds)}${x.ds.time ? ' · ' + x.ds.time : ''}</small></button>`).join('')}</div>`;
  h += `<div class="lbl" style="margin:14px 2px 6px">Meal log</div>`;
  const meals = planOf(d), extrasBy = m => rec.extras.map((e, i) => ({ e, i })).filter(o => o.e.meal === m);
  for (const m of meals) {
    const its = items.filter(x => x.meal === m.id), ex = extrasBy(m.id); if (!its.length && !ex.length) continue;
    const k = its.reduce((a, x) => a + food(x.food).kcal * x.qty, 0) + ex.reduce((a, o) => a + o.e.kcal, 0), done = its.every(x => x.done);
    h += `<div class="meal ${done ? '' : 'planned'}"><div class="meal-h"><span class="lbl">${esc(m.name)} · ${esc(m.time)}</span><span class="small muted">${fmtN(k)} kcal</span></div>
    ${its.map(x => { const f = food(x.food); return `<div class="item"><button class="tick ${x.done ? 'on' : ''}" data-a="tick" data-k="${esc(x.key)}" aria-label="Ate ${esc(f.name)}">✓</button><div class="grow"><b>${esc(f.name)}</b><div class="tiny muted">${esc(f.unit)} · ${fmtN(f.kcal * x.qty)} kcal · ${r1(f.p * x.qty)} g P</div></div><div class="qty"><button data-a="dq" data-k="${esc(x.key)}" data-n="-1" aria-label="Less">−</button><span>${x.qty}</span><button data-a="dq" data-k="${esc(x.key)}" data-n="1" aria-label="More">+</button></div></div>`; }).join('')}
    ${ex.map(o => extraRow(o.e, o.i)).join('')}
    ${its.length > 1 && !done ? `<button class="btn sm" data-a="tickAll" data-m="${m.id}" style="margin-top:4px">Ate all of ${esc(m.name)}</button>` : ''}</div>`;
  }
  const other = rec.extras.map((e, i) => ({ e, i })).filter(o => !meals.some(m => m.id === o.e.meal));
  if (other.length) h += `<div class="meal"><div class="meal-h"><span class="lbl">Other</span></div>${other.map(o => extraRow(o.e, o.i)).join('')}</div>`;
  if (!items.length && !rec.extras.length) h += `<div class="card"><div class="empty">No meals planned yet. Tap <b>+</b> to log food, or set up your usual day in <b>Plan</b>.</div><button class="btn block" data-a="tab" data-t="plan">Open meal plan</button></div>`;
  return h;
};
const shortName = n => { n = String(n).split(',')[0].trim(); return n.length <= 13 ? n : n.split(/\s+/)[0].slice(0, 13); };
const extraRow = (e, i) => `<div class="item"><span class="tick on" aria-hidden="true">✓</span><div class="grow"><b>${esc(e.name)}</b><div class="tiny muted">${r1(e.qty)} × ${esc(e.label || 'serving')} · ${fmtN(e.kcal)} kcal · ${r1(e.p)} g P</div></div><button class="iconbtn" data-a="exDel" data-i="${i}" aria-label="Remove" style="width:36px;height:36px">✕</button></div>`;
A.tick = el => { const r = touchDay(today()), it = dayItems(today()).find(x => x.key === el.dataset.k); r.items[it.key] = { qty: it.qty, done: !it.done }; save(); render(true); };
A.tickAll = el => { const r = touchDay(today()); for (const it of dayItems(today()).filter(x => x.meal === el.dataset.m)) r.items[it.key] = { qty: it.qty, done: true }; save(); render(true); };
A.dq = el => { const r = touchDay(today()), it = dayItems(today()).find(x => x.key === el.dataset.k); r.items[it.key] = { qty: Math.max(0, r1(it.qty + 0.5 * +el.dataset.n)), done: it.done }; save(); render(true); };
A.exDel = el => { const r = touchDay(today()); r.extras.splice(+el.dataset.i, 1); save(); render(true); };
A.water = el => { const r = touchDay(today()); r.water = Math.max(0, r.water + +el.dataset.n); save(); render(true); if (r.water === S.settings.water.goal && +el.dataset.n > 0) toast('Hydration goal reached ✓'); };
A.dose = el => { const r = touchDay(today()), k = el.dataset.k; r.doses[k] = !r.doses[k]; save(); render(true); const s = S.supps.find(x => x.id === k.split(':')[0]); if (r.doses[k] && s) { const dl = suppDaysLeft(s); if (dl != null && dl <= num(S.settings.lowDays)) toast(`${s.name}: about ${dl} days left — see Me › Supplements.`, 4000); } };

// ---------- missed target: reason ----------
const REASONS = ['Ate out / party', 'Busy, no time', 'Cravings', 'Not hungry', 'No food prepared', 'Sick / unwell', 'Forgot to log', 'Other'];
function reasonSheet(d) {
  const ms = missSummary(d);
  openModal(`<div class="lbl" style="color:var(--bad)">REPORT · ${fmtD(d).toUpperCase()}</div><h2 style="margin:6px 0 10px;line-height:1.3">Target missed, ${esc(callMe())}.<br>What happened?</h2>
  <div class="card" style="padding:4px 12px">${ms.map(x => `<div class="switch"><span>${x.k}</span><span>${esc(x.txt.split('·')[0])}${x.txt.includes('·') ? '· <b class="' + (x.bad ? 'bad-t' : 'good-t') + '">' + esc(x.txt.split('·')[1].trim()) + '</b>' : ''}</span></div>`).join('')}</div>
  <div class="lbl" style="margin:10px 0 6px">Pick a reason</div><div class="grid2">${REASONS.map(r => `<button class="chip" data-a="rsPick" data-v="${esc(r)}" style="min-height:44px">${esc(r)}</button>`).join('')}</div>
  <label class="f">Note (optional)</label><input id="rsNote" placeholder="e.g. team dinner">
  <div class="row" style="margin-top:12px"><button class="btn grow" data-a="rsSkip" data-d="${d}">Skip</button><button class="btn primary" style="flex:2" data-a="rsSave" data-d="${d}">SAVE REASON</button></div>`, 'warn');
}
A.reasonOpen = el => reasonSheet(el.dataset.d);
A.rsPick = el => { $$('[data-a=rsPick]').forEach(b => b.classList.toggle('on', b === el)); };
A.rsSave = el => {
  const on = $('[data-a=rsPick].on'); if (!on) return toast('Pick a reason first, sir.');
  S.reasons[el.dataset.d] = { reason: on.dataset.v, note: $('#rsNote').value.trim(), at: Date.now() }; save(); closeModal();
  const T = targets(), ms = missSummary(el.dataset.d), over = ms.find(x => x.k === 'Calories' && /over/.test(x.txt)), short = ms.find(x => x.k === 'Protein' && x.bad);
  toast(`Noted. ${over ? 'Keep dinner a little lighter today. ' : ''}${short ? 'Extra protein today will help.' : ''}`.trim() || 'Noted.', 4000);
  const p = pendingReasons(); if (p.length) setTimeout(() => reasonSheet(p[0]), 300); else render(true);
};
A.rsSkip = el => { S.reasons[el.dataset.d] = { reason: 'No reason given', skipped: true, at: Date.now() }; save(); closeModal(); const p = pendingReasons(); if (p.length) setTimeout(() => reasonSheet(p[0]), 300); else render(true); };

// ---------- progress: monthly tracker ----------
VIEWS.progress_month = () => {
  const m0 = ui.month || today().slice(0, 7), [y, mo] = m0.split('-').map(Number), first = new Date(y, mo - 1, 1), days = new Date(y, mo, 0).getDate(), lead = (first.getDay() + 6) % 7, t = today();
  const cnt = { hit: 0, close: 0, miss: 0 }, why = {}; let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let n = 1; n <= days; n++) {
    const d = `${y}-${pad(mo)}-${pad(n)}`; let st = '';
    if (d < t && d >= S.created) { st = dayStatus(d, ui.calMode); if (st === 'none') st = 'miss'; cnt[st]++; const r = S.reasons[d]; if (st === 'miss' && r && !r.skipped && ui.calMode === 'all') why[r.reason] = (why[r.reason] || 0) + 1; }
    else if (d === t) st = loggedAnything(d) && dayStatus(d, ui.calMode) === 'hit' ? 'hit' : '';
    cells += `<button class="${st === 'none' ? '' : st} ${d === ui.calSel ? 'sel' : ''} ${d === t ? 'today' : ''}" data-a="calDay" data-d="${d}" aria-label="${fmtD(d)} ${st || 'no data'}">${n}</button>`;
  }
  const sel = ui.calSel, selSt = sel && sel < t && sel >= S.created ? dayStatus(sel) : sel === t ? 'in progress' : null, rs = sel && S.reasons[sel];
  const missDays = Object.keys(S.reasons).filter(d => d.startsWith(m0) && !S.reasons[d].skipped), wkend = missDays.filter(d => isWeekend(d)).length;
  return `<div class="row between" style="margin-bottom:10px"><h2>${MFULL[mo - 1]} ${y}</h2><div class="row"><button class="iconbtn" data-a="calMove" data-n="-1" aria-label="Previous month">‹</button><button class="iconbtn" data-a="calMove" data-n="1" aria-label="Next month">›</button></div></div>
  <div class="chips noswipe" style="margin-bottom:10px">${[['all', 'All targets'], ['kcal', 'Calories'], ['p', 'Protein'], ['water', 'Water']].map(([k, l]) => `<button class="chip ${ui.calMode === k ? 'on' : ''}" data-a="calMode" data-v="${k}">${l}</button>`).join('')}</div>
  <div class="cal">${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(x => `<span class="dh">${x}</span>`).join('')}${cells}</div>
  <div class="legend"><span><i style="background:var(--hit-bg);border-color:var(--hit-bd)"></i>Hit</span><span><i style="border-color:var(--close-bd)"></i>Close (within 10%)</span><span><i style="background:var(--miss-bg);border-color:var(--miss-bd)"></i>Missed</span></div>
  <div class="grid3" style="margin-top:12px"><div class="kpi"><b class="acc-t">${cnt.hit}</b><span>days hit</span></div><div class="kpi"><b class="warn-t">${cnt.close}</b><span>close</span></div><div class="kpi"><b class="bad-t">${cnt.miss}</b><span>missed</span></div></div>
  ${sel ? `<div class="assist" style="margin-top:10px;border-left-color:${selSt === 'hit' ? 'var(--good)' : selSt === 'close' ? 'var(--warn)' : 'var(--bad)'}"><b>${fmtD(sel)} · ${selSt === 'none' ? 'nothing logged' : selSt || 'no data yet'}</b><br>${loggedAnything(sel) ? missSummary(sel).map(x => x.k + ' ' + x.txt.split('·')[0].trim()).join(' · ') : ''}${rs ? `<br><span class="${rs.skipped ? 'muted' : 'bad-t'}">Reason: ${esc(rs.reason)}${rs.note ? ', “' + esc(rs.note) + '”' : ''}</span>` : selSt === 'miss' || selSt === 'none' ? `<br><button class="btn sm" data-a="reasonOpen" data-d="${sel}" style="margin-top:6px">Give a reason</button>` : ''}</div>` : '<div class="tiny muted" style="margin-top:8px">Tap a day to see its numbers and reason.</div>'}
  ${Object.keys(why).length ? `<div class="card" style="margin-top:10px"><h3>Why you missed</h3>${Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(k)} ×${v}`).join(' · ')}${missDays.length >= 3 && wkend / missDays.length >= 0.5 ? `<div class="small muted" style="margin-top:4px">${wkend} of ${missDays.length} misses were on weekends. Plan weekend meals ahead, sir.</div>` : ''}</div>` : ''}`;
};
A.calMove = el => { const m0 = ui.month || today().slice(0, 7), [y, m] = m0.split('-').map(Number), d = new Date(y, m - 1 + +el.dataset.n, 1); ui.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; ui.calSel = null; render(true); };
A.calMode = el => { ui.calMode = el.dataset.v; render(true); };
A.calDay = el => { ui.calSel = ui.calSel === el.dataset.d ? null : el.dataset.d; render(true); };

// ---------- progress: trends ----------
VIEWS.progress_trends = () => {
  const t = today(), T = targets(), w = S.weights.slice().sort((a, b) => (a.d < b.d ? -1 : 1));
  const last7 = Array.from({ length: 7 }, (_, i) => addD(t, i - 6)), k7 = last7.map(d => (d >= S.created ? totals(d).kcal : 0)), mx = Math.max(T.kcal * 1.3, ...k7);
  const logged = last7.filter(d => loggedAnything(d) && d < t), avg = logged.length ? logged.reduce((a, d) => a + totals(d).kcal, 0) / logged.length : 0;
  const pHit = last7.filter(d => d < t && totals(d).p >= dayTargets(d).p * 0.9).length;
  const ch = w.length >= 2 ? r1(w[w.length - 1].kg - w[0].kg) : null;
  let sugg = '';
  const w28 = w.filter(x => x.d >= addD(t, -28));
  if (w28.length >= 3 && diffD(w28[0].d, w28[w28.length - 1].d) >= 21) {
    const perWk = (w28[w28.length - 1].kg - w28[0].kg) / (diffD(w28[0].d, w28[w28.length - 1].d) / 7), pg = S.profile.program;
    if ((pg === 'cut' && perWk > -0.2) || (pg === 'recomp' && perWk > 0.15)) sugg = `Weight is changing ${r1(perWk)} kg a week. Lower calories by 100?`;
    else if ((pg === 'lean' || pg === 'bulk') && perWk < 0.1) sugg = `Weight is changing ${r1(perWk)} kg a week. Raise calories by 100?`;
    else if (pg === 'cut' && perWk < -0.9) sugg = `Losing ${r1(-perWk)} kg a week is fast. Raise calories by 100 to protect muscle?`;
  }
  return `<div class="grid3"><div class="kpi"><b>${ch == null ? '—' : (ch > 0 ? '+' : '') + ch + ' kg'}</b><span>weight change</span></div><div class="kpi"><b>${avg ? fmtN(avg) : '—'}</b><span>avg kcal / day</span></div><div class="kpi"><b>${pHit} / 6</b><span>protein days hit</span></div></div>
  ${sugg ? `<div class="card warn" style="margin-top:10px"><b>Monthly check-in</b><div class="small">${sugg}</div><div class="row" style="margin-top:8px"><button class="btn sm" data-a="adj" data-n="${/Lower/.test(sugg) ? -100 : 100}">Yes, adjust</button><button class="btn sm" data-a="tab" data-t="today">Not now</button></div></div>` : ''}
  <div class="card" style="margin-top:10px"><div class="row between"><h3>Weight</h3><span class="small muted">${w.length ? w[0].kg + ' → ' + w[w.length - 1].kg + ' kg' : ''}</span></div>${lineChart(w.map(x => ({ d: x.d, y: x.kg })), { label: 'weight', empty: 'Log your weight in Body record to see the trend.' })}</div>
  <div class="card"><div class="row between"><h3>Calories · last 7 days</h3><span class="small muted">line = ${fmtN(T.kcal)}</span></div>
  <div style="position:relative;display:flex;align-items:flex-end;gap:8px;height:120px;margin-top:6px"><div style="position:absolute;left:0;right:0;bottom:${(T.kcal / mx) * 100}%;border-top:2px dashed var(--warn)"></div>
  ${last7.map((d, i) => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><div style="width:100%;height:${Math.max(2, (k7[i] / mx) * 100)}%;background:${k7[i] > T.kcal * 1.1 ? 'var(--bad)' : d === t ? 'var(--line2)' : 'var(--acc)'};border-radius:3px 3px 0 0"></div><span class="tiny ${d === t ? 'acc-t' : 'muted'}">${DN[dow(d)][0]}</span></div>`).join('')}</div></div>
  <div class="card"><h3>Waist</h3>${lineChart(w.filter(x => x.waist).map(x => ({ d: x.d, y: x.waist })), { label: 'waist', color: 'var(--f)', empty: 'Add your waist when you log weight — it is the best fat-loss check.' })}</div>`;
};
A.adj = el => { S.profile.adj = num(S.profile.adj) + +el.dataset.n; save(); render(true); toast(`Calories now ${fmtN(targets().kcal)} a day.`); };

// ---------- progress: body record ----------
function bmiCard(kg) {
  const b = bmi(kg), pos = Math.max(0, Math.min(100, ((b - 15) / 25) * 100));
  const cat = b < 18.5 ? 'Under' : b < 25 ? 'Healthy' : b < 30 ? 'Over' : 'Obese';
  return `<div class="card"><div class="row between"><h3 style="margin:0">BMI</h3><b class="hud" style="font-size:22px">${r1(b)}</b></div>
  <div class="bmi" style="margin-top:8px"><span style="flex:3.5;background:#7DD3FC"></span><span style="flex:6.5;background:#86EFAC"></span><span style="flex:5;background:#FDE68A"></span><span style="flex:10;background:#FCA5A5"></span></div>
  <div class="bmi-m"><span style="left:${pos}%"></span></div><div class="row between tiny muted"><span>Under 18.5</span><span>Healthy</span><span>Over 25</span><span>30+</span></div>
  <div class="small muted" style="margin-top:6px">${cat} range. BMI can't tell muscle from fat, so your waist is the better fat-loss check.</div></div>`;
}
VIEWS.progress_body = () => {
  const w = S.weights.slice().sort((a, b) => (a.d < b.d ? 1 : -1)), kg = latestWeight();
  return `<div class="card acc"><h3>Log today</h3><div class="grid2"><div><label class="f">Weight (kg)</label><input id="bwKg" type="number" inputmode="decimal" placeholder="${kg}"></div><div><label class="f">Waist (cm, optional)</label><input id="bwWaist" type="number" inputmode="decimal"></div></div><button class="btn primary block" style="margin-top:10px" data-a="logWeight">SAVE</button><div class="tiny muted" style="margin-top:6px">Weigh in the morning, after the toilet, before eating — same time each week.</div></div>
  ${bmiCard(kg)}
  <div class="card"><h3>Body record</h3>${w.length ? `<table class="tbl"><tr><th>Date</th><th>Weight</th><th>Waist</th><th>BMI</th><th></th></tr>${w.map(x => `<tr><td>${fmtD(x.d)}</td><td><b>${x.kg}</b></td><td>${x.waist ? x.waist + ' cm' : '—'}</td><td>${r1(bmi(x.kg))}</td><td class="r"><button class="iconbtn" data-a="wDel" data-d="${x.d}" aria-label="Delete" style="width:32px;height:32px">✕</button></td></tr>`).join('')}</table>` : '<div class="empty">No entries yet.</div>'}</div>`;
};
A.logWeight = () => {
  const kg = num($('#bwKg').value), wa = num($('#bwWaist').value); if (!kg) return toast('Enter your weight.');
  S.weights = S.weights.filter(x => x.d !== today()); S.weights.push({ d: today(), kg, waist: wa || null }); S.profile.weight = kg; if (wa) S.profile.waist = wa;
  save(); render(true); toast(`Logged ${kg} kg · targets updated (${fmtN(targets().kcal)} kcal).`);
};
A.wDel = el => { if (!confirm('Delete this entry?')) return; S.weights = S.weights.filter(x => x.d !== el.dataset.d); save(); render(true); };

// ---------- me: profile & program ----------
VIEWS.me_profile = () => {
  const p = S.profile, T = targets(), kg = latestWeight();
  return `<div class="row between" style="margin-bottom:10px"><div><div class="lbl">Profile</div><h2>${esc(callMe())}</h2><div class="small muted">${esc(p.name)}</div></div><button class="btn" data-a="editProfile">Edit</button></div>
  <div class="grid4"><div class="kpi"><b>${kg}</b><span>kg</span></div><div class="kpi"><b>${p.height}</b><span>cm</span></div><div class="kpi"><b>${p.age}</b><span>age</span></div><div class="kpi"><b class="warn-t">${r1(bmi(kg))}</b><span>BMI</span></div></div>
  <div class="card" style="margin-top:10px"><h3>Program</h3>${PROGRAMS.map(pr => `<button class="prog ${p.program === pr.id ? 'on' : ''}" data-a="setProg" data-p="${pr.id}"><span class="radio"></span><span class="grow"><b>${pr.name}</b><span class="small muted" style="display:block">${pr.note}</span></span><b class="hud">${fmtN(targets(pr.id).kcal + num(p.adj))}</b></button>`).join('')}</div>
  <div class="card acc"><div class="lbl">Daily targets · automatic</div><div class="grid4" style="margin-top:8px">${macGrid(T)}</div>
  <div class="row between small" style="margin-top:10px"><span class="muted">Maintenance ~${fmtN(maintenance())} kcal${num(p.adj) ? ` · adjusted ${p.adj > 0 ? '+' : ''}${p.adj}` : ''}</span><span class="row"><button class="btn sm" data-a="adj" data-n="-100">−100</button><button class="btn sm" data-a="adj" data-n="100">+100</button></span></div></div>
  <button class="btn block" data-a="sub2" data-t="progress" data-s="body">Body record &amp; weight log ›</button>`;
};
A.setProg = el => { S.profile.program = el.dataset.p; S.profile.adj = 0; save(); render(true); toast(`${progOf(el.dataset.p).name}: ${fmtN(targets().kcal)} kcal, ${targets().p} g protein.`); };
A.sub2 = el => go(el.dataset.t, el.dataset.s);
A.editProfile = () => {
  const p = S.profile;
  openModal(`<div class="row between"><h2>Edit profile</h2><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div>
  <div class="grid2"><div><label class="f">Name</label><input id="epN" value="${esc(p.name)}"></div><div><label class="f">Call me</label><input id="epC" value="${esc(p.callMe)}"></div></div>
  <div class="grid3"><div><label class="f">Sex</label><select id="epS"><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Male</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Female</option></select></div><div><label class="f">Age</label><input id="epA" type="number" value="${p.age}"></div><div><label class="f">Height cm</label><input id="epH" type="number" value="${p.height}"></div></div>
  <div class="grid2"><div><label class="f">Body fat % (optional)</label><input id="epB" type="number" value="${p.bf}"></div><div><label class="f">Activity</label><select id="epAct">${ACT.map(([v, l]) => `<option value="${v}" ${num(p.act) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <button class="btn primary block" style="margin-top:12px" data-a="saveProfile">SAVE</button>`);
};
A.saveProfile = () => { const p = S.profile; p.name = $('#epN').value.trim() || p.name; p.callMe = $('#epC').value.trim() || p.name; p.sex = $('#epS').value; p.age = num($('#epA').value) || p.age; p.height = num($('#epH').value) || p.height; p.bf = $('#epB').value; p.act = num($('#epAct').value); save(); closeModal(); render(true); toast('Saved ✓ · targets updated'); };

// ---------- me: supplements ----------
const STYPES = [['protein', 'Protein'], ['creatine', 'Creatine'], ['med', 'Vitamin / med'], ['other', 'Other']];
VIEWS.me_supps = () => {
  const list = S.supps.filter(s => s.active !== false), low = list.filter(s => { const d = suppDaysLeft(s); return d != null && d <= num(S.settings.lowDays); });
  let h = low.map(s => `<div class="card warn"><div class="lbl" style="color:var(--warn)">Low stock alert</div><b>${esc(s.name)} running low, ${esc(callMe())}.</b> ${r1(suppLeft(s))} ${unitName(s, 2)} left, about ${suppDaysLeft(s)} days.
  <div class="row" style="margin-top:8px"><button class="btn grow" data-a="sGroc" data-id="${s.id}">+ Grocery list</button><button class="btn primary grow" data-a="sNewTub" data-id="${s.id}">OPEN NEW TUB</button></div></div>`).join('');
  h += list.map(s => {
    const per = suppPerTub(s), left = suppLeft(s), pct = per ? left / per : 0, dl = suppDaysLeft(s), col = dl != null && dl <= num(S.settings.lowDays) ? 'var(--warn)' : s.type === 'med' || s.type === 'other' ? 'var(--med)' : 'var(--acc)';
    return `<button class="card row" data-a="sEdit" data-id="${s.id}" style="width:100%;text-align:left;gap:12px">${per ? `<svg width="72" height="72" viewBox="0 0 78 78" role="img" aria-label="${Math.round(pct * 100)}% left">${ring(39, 33, 7, pct, col)}<text x="39" y="44" text-anchor="middle" font-family="Orbitron, Rajdhani, sans-serif" font-weight="700" font-size="14" fill="var(--bright)">${Math.round(pct * 100)}%</text></svg>` : ''}
    <span class="grow small" style="line-height:1.45"><b style="font-size:17px">${esc(s.name)}</b><br>${(s.doses || []).map(ds => fmtDose(s, ds) + (ds.when ? ' ' + esc(ds.when.toLowerCase()) : '')).join(' + ') || 'no doses set'}<br>${per ? `<b style="color:${col}">${r1(left)} of ${per} ${unitName(s, 2)} left</b>${dl != null ? ` · runs out ~${fmtD(addD(today(), dl))}` : ''}` : '<span class="muted">stock not tracked</span>'}${s.countMacros ? `<br><span class="muted">${fmtN(s.macros.kcal)} kcal · ${r1(s.macros.p)} g protein per ${esc(s.unit)}</span>` : ''}</span></button>`;
  }).join('');
  if (!list.length) h += `<div class="card"><div class="empty">No supplements yet. Add whey, creatine, vitamins or medication — each gets tick buttons on Today and a stock counter.</div></div>`;
  h += `<div class="grid2"><button class="btn dash" data-a="sNew" data-t="protein">+ Whey / protein</button><button class="btn dash" data-a="sNew" data-t="creatine">+ Creatine</button></div><button class="btn dash block" style="margin-top:8px" data-a="sNew" data-t="med">+ Add other (medication, vitamin, anything)</button>`;
  const hist = S.supps.flatMap(s => (s.history || []).map(x => ({ ...x, name: s.name }))).sort((a, b) => (a.finished < b.finished ? 1 : -1)).slice(0, 5);
  if (hist.length) h += `<div class="card" style="margin-top:10px"><h3>Finished tubs</h3>${hist.map(x => `<div class="small">${esc(x.name)}: lasted <b>${x.days} days</b> (${fmtD(x.opened)} – ${fmtD(x.finished)})</div>`).join('')}</div>`;
  return h;
};
function suppForm(s) {
  const doses = s.doses.map((ds, i) => `<div class="card" style="padding:8px 10px;margin-bottom:6px"><div class="grid3"><div><label class="f" style="margin-top:0">Amount</label><input type="number" inputmode="decimal" data-in="sfD" data-i="${i}" data-k="amt" value="${ds.amt}"></div><div><label class="f" style="margin-top:0">In</label><select data-c="sfDc" data-i="${i}" data-k="unit"><option value="unit" ${ds.unit !== 'g' ? 'selected' : ''}>${esc(unitName(s, 2))}</option>${num(s.unitG) || s.unit === 'scoop' ? `<option value="g" ${ds.unit === 'g' ? 'selected' : ''}>grams</option>` : ''}</select></div><div><label class="f" style="margin-top:0">Time</label><input type="time" data-in="sfD" data-i="${i}" data-k="time" value="${esc(ds.time || '')}"></div></div>
  <div class="grid2"><div><label class="f">When</label><input data-in="sfD" data-i="${i}" data-k="when" value="${esc(ds.when || '')}" placeholder="After workout"></div><div><label class="f">Days</label><select data-c="sfDc" data-i="${i}" data-k="days"><option value="all" ${ds.days === 'all' ? 'selected' : ''}>Every day</option><option value="weekdays" ${ds.days === 'weekdays' ? 'selected' : ''}>Weekdays</option><option value="weekends" ${ds.days === 'weekends' ? 'selected' : ''}>Weekends</option></select></div></div>
  <button class="btn sm danger" data-a="sfDDel" data-i="${i}" style="margin-top:6px">Remove this dose</button></div>`).join('');
  const per = suppPerTub(s), dly = suppDaily(s);
  return `<div class="row between"><div><div class="lbl">Supplements › set up</div><h2>${s.name ? esc(s.name) : 'New supplement'}</h2></div><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div>
  <div class="lbl" style="margin-top:12px">Type</div><div class="seg" style="margin-top:6px">${STYPES.map(([k, l]) => `<button class="chip ${s.type === k ? 'on' : ''}" data-a="sfType" data-v="${k}">${l}</button>`).join('')}</div>
  <label class="f">Name</label><input data-in="sf" data-k="name" value="${esc(s.name)}" placeholder="${s.type === 'protein' ? 'Whey protein, chocolate' : s.type === 'creatine' ? 'Creatine monohydrate' : 'e.g. Vitamin D, Metformin'}">
  <div class="lbl" style="margin-top:12px">${s.type === 'med' || s.type === 'other' ? 'Pack' : 'Tub'}</div>
  <div class="grid3"><div><label class="f">Counted in</label><select data-c="sfc" data-k="unit">${['scoop', 'g', 'tablet', 'capsule', 'ml', 'serving'].map(u => `<option ${s.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
  ${s.unit === 'scoop' ? `<div><label class="f">Tub size (g)</label><input type="number" inputmode="decimal" data-in="sf" data-k="tubSize" value="${s.tubSize || ''}"></div><div><label class="f">1 scoop (g)</label><input type="number" inputmode="decimal" data-in="sf" data-k="unitG" value="${s.unitG || ''}"></div>` : `<div><label class="f">${s.unit === 'g' || s.unit === 'ml' ? 'Pack size (' + s.unit + ')' : 'How many in the pack'}</label><input type="number" inputmode="decimal" data-in="sf" data-k="tubSize" value="${s.tubSize || ''}"></div><div></div>`}</div>
  <label class="f">${unitName(s, 2)} per ${s.type === 'med' || s.type === 'other' ? 'pack' : 'tub'} <span class="tiny">(auto — change it if the label says otherwise)</span></label><input type="number" inputmode="decimal" data-in="sf" data-k="perTub" value="${s.perTub || ''}" placeholder="${per || ''}">
  <label class="small row" style="margin-top:12px"><input type="checkbox" data-c="sfc" data-k="countMacros" ${s.countMacros ? 'checked' : ''} style="width:20px;min-height:0"> Counts toward calories &amp; protein</label>
  ${s.countMacros ? `<div class="lbl" style="margin-top:10px">In one ${esc(s.unit)} · from the label</div><div class="grid4">${[['kcal', 'kcal'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g']].map(([k, l]) => `<div><label class="f">${l}</label><input type="number" inputmode="decimal" data-in="sfM" data-k="${k}" value="${s.macros[k] || ''}"></div>`).join('')}</div>` : ''}
  <div class="lbl" style="margin-top:14px">Doses per day</div><div style="margin-top:6px">${doses}</div><button class="btn dash block" data-a="sfDAdd">+ Add another dose</button>
  <label class="small row" style="margin-top:12px"><input type="checkbox" data-c="sfc" data-k="remind" ${s.remind ? 'checked' : ''} style="width:20px;min-height:0"> Remind me at dose times</label>
  <div class="assist" style="margin-top:12px" id="sfCalc">${sfCalcHtml(s)}</div>
  <button class="btn primary block" style="min-height:52px" data-a="sfSave">SAVE SUPPLEMENT</button>
  ${S.supps.some(x => x.id === s.id) ? `<div class="grid2" style="margin-top:8px"><button class="btn" data-a="sNewTub" data-id="${s.id}">Open new ${s.type === 'med' || s.type === 'other' ? 'pack' : 'tub'}</button><button class="btn danger" data-a="sDel" data-id="${s.id}">Remove</button></div>` : ''}`;
}
function sfCalcHtml(s) {
  const per = suppPerTub(s), dly = suppDaily(s), m = s.macros || {}, perDay = s.countMacros ? s.doses.reduce((a, ds) => a + doseUnits(s, ds), 0) : 0;
  const allG = s.doses.length && s.doses.every(ds => ds.unit === 'g'), gDay = s.doses.reduce((a, ds) => a + num(ds.amt), 0);
  return `<span class="lbl">Calculated</span><b>${allG ? r1(gDay) + ' g a day' : r1(dly) + ' ' + unitName(s, dly) + ' a day'}</b>${s.doses.length > 1 ? ' (' + s.doses.map(ds => fmtDose(s, ds)).join(' + ') + ')' : ''}${allG && num(s.unitG) ? ' ≈ ' + r1(dly) + ' ' + unitName(s, dly) : ''}${s.countMacros && perDay ? ` · +${fmtN(perDay * num(m.kcal))} kcal, +${r1(perDay * num(m.p))} g protein to your day` : ''}<br>${per ? `${per} ${unitName(s, per)} per ${s.type === 'med' || s.type === 'other' ? 'pack' : 'tub'} · lasts about <b>${dly ? Math.floor(per / dly) : '—'} days</b> · alert when ${S.settings.lowDays} days are left` : 'Enter the tub or pack size to track stock.'}`;
}
let SF = null;
function newSupp(type) {
  const base = { id: 's' + uid(), type, name: '', unit: 'scoop', tubSize: '', unitG: '', perTub: '', countMacros: false, macros: { kcal: '', p: '', c: '', f: '' }, doses: [{ id: uid(), amt: 1, unit: 'unit', when: 'Morning', time: '08:00', days: 'all' }], remind: true, active: true, tub: { opened: today(), usedBefore: 0 }, history: [] };
  if (type === 'protein') Object.assign(base, { name: 'Whey protein', tubSize: 2270, unitG: 30, countMacros: true, macros: { kcal: 120, p: 24, c: 3, f: 1.5 }, doses: [{ id: uid(), amt: 1, unit: 'unit', when: 'After workout', time: '18:30', days: 'all' }] });
  if (type === 'creatine') Object.assign(base, { name: 'Creatine monohydrate', tubSize: 300, unitG: 5, doses: [{ id: uid(), amt: 5, unit: 'g', when: 'Morning', time: '08:00', days: 'all' }] });
  if (type === 'med') Object.assign(base, { unit: 'tablet', tubSize: 30, unitG: '', doses: [{ id: uid(), amt: 1, unit: 'unit', when: 'Morning', time: '08:00', days: 'all' }] });
  return base;
}
function openSF(s) { SF = JSON.parse(JSON.stringify(s)); openModal(suppForm(SF)); }
const sfRefresh = () => { const y = $('#sheet').scrollTop; $('#sheet').innerHTML = suppForm(SF); $('#sheet').scrollTop = y; };
A.sNew = el => openSF(newSupp(el.dataset.t));
A.sEdit = el => openSF(S.supps.find(s => s.id === el.dataset.id));
A.sfType = el => { SF.type = el.dataset.v; if (SF.type === 'med' && SF.unit === 'scoop') SF.unit = 'tablet'; if ((SF.type === 'protein' || SF.type === 'creatine') && SF.unit === 'tablet') SF.unit = 'scoop'; if (SF.type === 'protein') SF.countMacros = true; sfRefresh(); };
I.sf = el => { SF[el.dataset.k] = el.value; $('#sfCalc').innerHTML = sfCalcHtml(SF); };
I.sfM = el => { SF.macros[el.dataset.k] = el.value; $('#sfCalc').innerHTML = sfCalcHtml(SF); };
C.sfc = el => { SF[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; sfRefresh(); };
I.sfD = el => { SF.doses[+el.dataset.i][el.dataset.k] = el.value; $('#sfCalc').innerHTML = sfCalcHtml(SF); };
C.sfDc = el => { SF.doses[+el.dataset.i][el.dataset.k] = el.value; sfRefresh(); };
A.sfDAdd = () => { SF.doses.push({ id: uid(), amt: 1, unit: 'unit', when: '', time: '', days: 'all' }); sfRefresh(); };
A.sfDDel = el => { SF.doses.splice(+el.dataset.i, 1); sfRefresh(); };
A.sfSave = () => {
  if (!SF.name.trim()) return toast('Give it a name.'); if (!SF.doses.length) return toast('Add at least one dose.');
  SF.name = SF.name.trim(); SF.doses.forEach(d => { d.amt = num(d.amt) || 1; });
  const i = S.supps.findIndex(x => x.id === SF.id); if (i >= 0) S.supps[i] = SF; else S.supps.push(SF);
  save(); closeModal(); render(true); toast(`${SF.name} saved ✓ — tick it on Today.`);
};
A.sDel = el => { const s = S.supps.find(x => x.id === el.dataset.id); if (!confirm(`Remove ${s.name}? Past ticks stay in your history.`)) return; s.active = false; save(); closeModal(); render(true); };
A.sGroc = el => { const s = S.supps.find(x => x.id === el.dataset.id); addGrocery(s.name + ' (new ' + (s.type === 'med' || s.type === 'other' ? 'pack' : 'tub') + ')'); toast('Added to your grocery list ✓'); };
A.sNewTub = el => {
  const s = S.supps.find(x => x.id === el.dataset.id);
  openModal(`<div class="row between"><div><div class="lbl">Supplements › ${esc(s.name)}</div><h2>Open a new ${s.type === 'med' || s.type === 'other' ? 'pack' : 'tub'}</h2></div><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div>
  <div class="assist" style="margin-top:12px;border-left-color:var(--good)">The current one will be marked finished: it lasted <b>${Math.max(1, diffD(s.tub.opened, today()))} days</b>.</div>
  <label class="f">Product name</label><input id="ntN" value="${esc(s.name)}">
  <div class="grid2">${s.unit === 'scoop' ? `<div><label class="f">Tub size (g)</label><input id="ntT" type="number" inputmode="decimal" value="${s.tubSize}"></div><div><label class="f">1 scoop (g)</label><input id="ntG" type="number" inputmode="decimal" value="${s.unitG}"></div>` : `<div><label class="f">How many in it</label><input id="ntT" type="number" inputmode="decimal" value="${s.tubSize}"></div><div></div>`}</div>
  ${s.countMacros ? `<div class="grid2"><div><label class="f">kcal per ${esc(s.unit)}</label><input id="ntK" type="number" inputmode="decimal" value="${s.macros.kcal}"></div><div><label class="f">Protein per ${esc(s.unit)} (g)</label><input id="ntP" type="number" inputmode="decimal" value="${s.macros.p}"></div></div>` : ''}
  <div class="tiny muted" style="margin-top:6px">New brand or flavor? Change the numbers above — the old tub's numbers stay in your history.</div>
  <button class="btn primary block" style="margin-top:12px;min-height:52px" data-a="ntGo" data-id="${s.id}">START NEW ${s.type === 'med' || s.type === 'other' ? 'PACK' : 'TUB'}</button>`);
};
A.ntGo = el => {
  const s = S.supps.find(x => x.id === el.dataset.id);
  s.history = s.history || []; s.history.push({ opened: s.tub.opened, finished: today(), days: Math.max(1, diffD(s.tub.opened, today())) });
  s.name = $('#ntN').value.trim() || s.name; s.tubSize = num($('#ntT').value) || s.tubSize; if ($('#ntG')) s.unitG = num($('#ntG').value) || s.unitG; s.perTub = '';
  if ($('#ntK')) { s.macros.kcal = num($('#ntK').value); s.macros.p = num($('#ntP').value); }
  // today's ticks count against the new tub
  s.tub = { opened: today(), usedBefore: 0 };
  S.grocery.extra = S.grocery.extra.filter(x => !(x.name.startsWith(s.name) && !x.done));
  save(); closeModal(); render(true); toast(`New ${s.name} started · lasts about ${suppDaysLeft(s) || '—'} days.`);
};

// ---------- me: reminders ----------
VIEWS.me_reminders = () => {
  const st = S.settings, w = st.water, perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `${perm !== 'granted' || !st.notify ? `<div class="card warn"><b>Notifications are off.</b><div class="small">Allow them so reminders can pop up like a message, with sound.</div><button class="btn primary block" style="margin-top:8px" data-a="notifyOn">ALLOW NOTIFICATIONS</button></div>` : ''}
  <div class="card"><h3>Targets</h3>
  <label class="switch"><span>Evening target check<div class="tiny muted">what's left + a food suggestion</div></span><span class="row"><input type="time" data-c="rmT" data-k="evening" value="${st.evening.at}"><input type="checkbox" data-c="rmOn" data-k="evening" ${st.evening.on ? 'checked' : ''}></span></label>
  <label class="switch"><span>Morning report<div class="tiny muted">asks for a reason if yesterday was missed</div></span><span class="row"><input type="time" data-c="rmT" data-k="morning" value="${st.morning.at}"><input type="checkbox" data-c="rmOn" data-k="morning" ${st.morning.on ? 'checked' : ''}></span></label>
  <label class="switch"><span>Before each planned meal</span><input type="checkbox" data-c="rmOn" data-k="meals" ${st.meals.on ? 'checked' : ''}></label>
  <label class="switch"><span>Supplement low-stock alert</span><span class="row"><select data-c="rmLow">${[3, 5, 7, 10, 14].map(n => `<option value="${n}" ${num(st.lowDays) === n ? 'selected' : ''}>${n} days left</option>`).join('')}</select></span></label></div>
  <div class="card"><h3 style="color:var(--water)">Water</h3>
  <label class="switch"><span>Water reminders<div class="tiny muted">skipped when you're already on pace</div></span><input type="checkbox" data-c="rmOn" data-k="water" ${w.on ? 'checked' : ''}></label>
  <div class="switch"><span>Every</span><span class="chips">${[60, 90, 120].map(n => `<button class="chip ${num(w.every) === n ? 'on' : ''}" data-a="rmEvery" data-n="${n}">${n === 120 ? '2 h' : n + ' min'}</button>`).join('')}</span></div>
  <div class="switch"><span>Active hours</span><span class="row"><input type="time" data-c="rmW" data-k="from" value="${w.from}"><span>–</span><input type="time" data-c="rmW" data-k="to" value="${w.to}"></span></div>
  <div class="switch"><span>Daily goal</span><span class="row"><input type="number" inputmode="numeric" data-c="rmW" data-k="goal" value="${w.goal}" style="width:70px"><span class="small">glasses of</span><input type="number" inputmode="numeric" data-c="rmW" data-k="ml" value="${w.ml}" style="width:80px"><span class="small">ml</span></span></div></div>
  <div class="grid2"><button class="btn" data-a="rmTest">Test notification</button><button class="btn" data-a="rmCal">Add to calendar</button></div>
  <div class="small muted" style="margin-top:10px">Reminders pop up while the app is open or was used recently. Android may stop them when the app has been closed a long time — the calendar file is a backup that always rings. Supplement dose reminders are set on each supplement.</div>`;
};
A.notifyOn = async () => { if (await askNotify()) { toast('Notifications on ✓'); render(true); } };
C.rmOn = el => { S.settings[el.dataset.k].on = el.checked; save(); if (el.checked && !S.settings.notify) askNotify(); };
C.rmT = el => { if (el.value) S.settings[el.dataset.k].at = el.value; save(); };
C.rmW = el => { const k = el.dataset.k; S.settings.water[k] = k === 'goal' || k === 'ml' ? Math.max(1, num(el.value)) : el.value; save(); };
C.rmLow = el => { S.settings.lowDays = num(el.value); save(); };
A.rmEvery = el => { S.settings.water.every = +el.dataset.n; save(); render(true); };
A.rmTest = async () => { if (!S.settings.notify && !(await askNotify())) return; const r = dayRec(today()); const ok = await note('zf-test', `Hydration check: ${r.water} of ${S.settings.water.goal} glasses`, 'This is how reminders look, sir. Tap +1 glass to log one.', { actions: [{ action: 'water1', title: '+1 glass' }] }); beep(); toast(ok ? 'Test sent — check your notifications.' : 'Could not show a notification on this device.'); };
A.rmCal = () => {
  const st = S.settings, w = st.water, ev = [], d0 = today().replace(/-/g, ''), BY = 'MO,TU,WE,TH,FR,SA,SU';
  const add = (uidv, hm, title, desc) => { const [h, m] = hm.split(':'); ev.push(`BEGIN:VEVENT\r\nUID:${uidv}@zurich-os\r\nDTSTAMP:${d0}T000000Z\r\nDTSTART:${d0}T${pad(h)}${pad(m)}00\r\nDURATION:PT5M\r\nRRULE:FREQ=WEEKLY;BYDAY=${BY}\r\nSUMMARY:${title}\r\nDESCRIPTION:${desc}\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${title}\r\nTRIGGER:PT0M\r\nEND:VALARM\r\nEND:VEVENT\r\n`); };
  if (w.on) for (let t = toMin(w.from) + num(w.every); t < toMin(w.to); t += num(w.every)) add('water-' + t, `${Math.floor(t / 60)}:${t % 60}`, 'Drink water', 'Zurich OS: log it with +1 glass.');
  if (st.evening.on) add('evening', st.evening.at, 'Check today\'s targets', 'Zurich OS: protein and calories left.');
  if (st.morning.on) add('morning', st.morning.at, 'Zurich OS morning report', 'Log yesterday\'s reason if you missed.');
  for (const x of doseList(today())) if (x.s.remind && x.ds.time) add('dose-' + x.key, x.ds.time, `${x.s.name} ${fmtDose(x.s, x.ds)}`.replace(/[,;]/g, ' '), 'Zurich OS: tick it on Today.');
  if (!ev.length) return toast('Turn on at least one reminder first.');
  const blob = new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zurich OS//EN\r\n${ev.join('')}END:VCALENDAR\r\n`], { type: 'text/calendar' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'Zurich-reminders.ics'; document.body.appendChild(a); a.click(); a.remove();
  openModal(`<div class="row between"><h2>Add to calendar</h2><button class="iconbtn" data-a="close" aria-label="Close">✕</button></div><div class="small" style="margin-top:8px">Downloaded <b>Zurich-reminders.ics</b> with ${ev.length} daily reminders.</div><ol class="small" style="padding-left:18px;line-height:1.7"><li>Open <b>Files › Downloads</b> and tap the file.</li><li>Choose your <b>Calendar</b> app and tap <b>Import / Save</b>.</li><li>If you change the times later, delete the old events and import the new file.</li></ol><button class="btn primary block" data-a="close">OK</button>`);
};

// ---------- me: settings ----------
VIEWS.me_settings = () => {
  const st = S.settings, th = st.theme;
  const thumb = (bg, ring2, half) => half ? `<div style="height:54px;border-radius:3px;overflow:hidden;display:flex;border:1px solid var(--line)"><span style="flex:1;background:#EEF4F7"></span><span style="flex:1;background:#04080F"></span></div>` : `<div style="height:54px;border-radius:3px;background:${bg};border:1px solid var(--line);display:flex;align-items:center;justify-content:center"><span style="width:26px;height:26px;border-radius:50%;border:3px solid ${ring2}"></span></div>`;
  return `<div class="card"><h3>Appearance</h3><div class="grid3">
  <button class="chip ${th === 'light' ? 'on' : ''}" data-a="theme" data-v="light" style="padding:8px">${thumb('#EEF4F7', '#0891B2')}<div style="margin-top:6px">Light</div></button>
  <button class="chip ${th === 'dark' ? 'on' : ''}" data-a="theme" data-v="dark" style="padding:8px">${thumb('#04080F', '#22D3EE')}<div style="margin-top:6px">Dark</div></button>
  <button class="chip ${th === 'auto' ? 'on' : ''}" data-a="theme" data-v="auto" style="padding:8px">${thumb('', '', true)}<div style="margin-top:6px">Auto</div></button></div>
  <div class="small muted" style="margin-top:8px">Auto follows your phone: light by day, dark at night.</div></div>
  <div class="card"><h3>System</h3>
  <label class="switch"><span>Call me</span><input data-c="setCall" value="${esc(S.profile.callMe)}" style="max-width:160px"></label>
  <label class="switch"><span>Assistant tips on Today</span><input type="checkbox" data-c="setFlag" data-k="tips" ${st.tips ? 'checked' : ''}></label>
  <label class="switch"><span>Swipe between tabs</span><input type="checkbox" data-c="setFlag" data-k="swipe" ${st.swipe ? 'checked' : ''}></label>
  <label class="switch"><span>Weekend days (weekend plan)</span><span class="chips">${[5, 6, 0].map(n => `<button class="chip ${(st.weekend || []).includes(n) ? 'on' : ''}" data-a="setWkend" data-n="${n}">${DN[n]}</button>`).join('')}</span></label></div>
  <div class="card"><h3>Backup</h3><div class="small muted">Everything is saved on this phone. Export a backup now and then (or before changing phones), and import it to restore.</div>
  <div class="grid2" style="margin-top:8px"><button class="btn" data-a="exportJ">Export backup</button><label class="btn">Import backup<input type="file" accept=".json,application/json" data-c="importJ" style="display:none"></label></div></div>
  <div class="card"><h3>About</h3><div class="small muted">Zurich Nutrition OS · works offline · food list: 260+ foods incl. 115+ Filipino · online search by USDA and Open Food Facts.</div>
  <button class="btn danger sm" data-a="resetAll" style="margin-top:10px">Erase everything</button></div>`;
};
A.theme = el => { S.settings.theme = el.dataset.v; save(); applyTheme(); render(true); };
C.setFlag = el => { S.settings[el.dataset.k] = el.checked; save(); };
C.setCall = el => { S.profile.callMe = el.value.trim() || S.profile.name; save(); };
A.setWkend = el => { const n = +el.dataset.n, w = S.settings.weekend || []; S.settings.weekend = w.includes(n) ? w.filter(x => x !== n) : [...w, n]; save(); render(true); };
A.exportJ = () => { const blob = new Blob([JSON.stringify(S)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `Zurich-backup-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Backup downloaded ✓'); };
C.importJ = async el => {
  const f = el.files[0]; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (!o || !o.profile || !o.days) throw new Error('not a Zurich backup'); if (!confirm(`Replace everything on this phone with the backup from ${o.days ? Object.keys(o.days).sort().pop() || '' : ''}?`)) return; localStorage.setItem(KEY, JSON.stringify(o)); load(); applyTheme(); render(); toast('Backup restored ✓'); }
  catch (e) { toast('That file is not a Zurich backup.'); }
};
A.resetAll = () => { if (!confirm('Erase ALL data on this phone? Export a backup first if you want to keep it.')) return; if (!confirm('Really erase everything?')) return; localStorage.removeItem(KEY); location.reload(); };

// ---------- boot ----------
function boot() {
  load(); applyTheme(); render();
  if (!S.setupDone) setupView(); else if (S.lastSplash !== today()) showSplash();
  const act = new URLSearchParams(location.search).get('action'); if (act) { handleAction(act); history.replaceState(null, '', location.pathname); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  setTimeout(() => { try { reminderTick(); } catch (e) {} }, 3000);
}
window.__zf = { get S() { return S; }, targets, totals, dayStatus, pendingReasons, suppLeft, suppDaysLeft, reminderTick, foodSearch, save, load, render };
boot();
