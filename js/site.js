import { T, CATS, DAYS, DAYS_SHORT, getLang, setLangStore, tr } from './i18n.js';
import { $, $$, esc, money, durText, dkey, addDays, fromKey, dateText, dayHours, toMin, mastersFor, slotsFor, phoneDigits, phoneFmt, telHref, instaHref, instaName, safeUrl, isImg } from './util.js';
import { getStore } from './store.js';
import { renderModel, attachTilt, lookFrom, SHADES, LOOK_TYPES, HAIRSTYLES, shadeName, styleName } from './model.js';
import { createViewer, SKIN_TONES, HAIR_COLORS } from './model3d.js';

const S = {
  lang: getLang(), store: null,
  d: { settings: {}, services: [], masters: [], offers: [], works: [] }, busy: [],
  sel: [], over: {}, cat: 'all', wcat: 'all', trendI: 0, lockHero: 0,
  master: '', day: '', time: '', name: '', phone: '', note: '', err: '', sending: false, done: null,
};
const t = (k) => T[S.lang][k] || T.uz[k] || k;
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const catName = (id) => { const c = CATS.find((x) => x.id === id); return c ? c[S.lang] : id; };
const svcs = () => S.d.services.filter((s) => s.on !== false).sort((a, b) => CATS.findIndex((c) => c.id === a.cat) - CATS.findIndex((c) => c.id === b.cat) || (a.order || 0) - (b.order || 0));
const svcById = (id) => S.d.services.find((s) => s.id === id);
const selSvcs = () => S.sel.map(svcById).filter((s) => s && s.on !== false);
const priceOf = (s) => `${s.from && S.lang === 'ru' ? t('from') + ' ' : ''}${money(s.price)} ${t('sum')}${s.from && S.lang === 'uz' ? t('from') : ''}`;
const today = () => dkey(new Date());
const activeOffers = () => S.d.offers.filter((o) => o.on !== false && (!o.until || o.until >= today()) && (o.svcIds || []).length && o.svcIds.every((id) => { const s = svcById(id); return s && s.on !== false; }));

// ---------- hisob-kitob: jami narx, vaqt, taklif chegirmasi ----------
function totals() {
  const list = selSvcs(); const sub = list.reduce((a, s) => a + (Number(s.price) || 0), 0);
  const dur = list.reduce((a, s) => a + (Number(s.dur) || 0), 0);
  const used = new Set(); let disc = 0; const applied = [];
  activeOffers().map((o) => ({ o, d: o.svcIds.reduce((a, id) => a + (Number(svcById(id).price) || 0), 0) - (Number(o.price) || 0) }))
    .filter((x) => x.d > 0).sort((a, b) => b.d - a.d)
    .forEach(({ o, d }) => { if (o.svcIds.every((id) => S.sel.includes(id) && !used.has(id))) { o.svcIds.forEach((id) => used.add(id)); disc += d; applied.push(o); } });
  return { list, sub, dur, disc, total: sub - disc, from: list.some((s) => s.from), applied };
}
const totalText = (n, from) => `${from && S.lang === 'ru' ? t('from') + ' ' : ''}${money(n)} ${t('sum')}${from && S.lang === 'uz' ? t('from') : ''}`;

// ---------- umumiy ----------
let toastT = 0;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 3200); }
function applyStatic() {
  document.documentElement.lang = S.lang;
  $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  $$('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.lang === S.lang));
}

// ---------- bosh qism ----------
function hoursToday() {
  const st = S.d.settings; const now = new Date(); const h = dayHours(st, now);
  if (h.off) return { open: false, status: t('closedToday'), hours: '' };
  const m = now.getHours() * 60 + now.getMinutes(), on = m >= toMin(h.open) && m < toMin(h.close);
  return { open: on, status: on ? t('openNow') : t('closedNow'), hours: `${h.open}–${h.close}` };
}
function renderHero() {
  const st = S.d.settings; const name = st.name || t('bookOnline');
  $('#brand').textContent = st.name || '';
  $('#heroName').textContent = st.name || '';
  $('#heroTag').textContent = tr(st.tagline, S.lang);
  $('#heroAbout').textContent = tr(st.about, S.lang);
  $('#footName').textContent = `© ${new Date().getFullYear()} ${st.name || ''}`;
  document.title = [st.name, tr(st.tagline, S.lang)].filter(Boolean).join(' — ') || name;
  const tel = telHref(st.phone); const call = $('#heroCall');
  call.href = tel || '#aloqa';
  const ht = hoursToday(); const items = [`<div class="info"><b><span class="dot ${ht.open ? '' : 'off'}"></span>${esc(ht.status)}</b><span>${esc(ht.hours ? t('today') + ' ' + ht.hours : t('hours'))}</span></div>`];
  if (st.phone) items.push(`<div class="info"><a href="${esc(tel || '#aloqa')}"><b>${esc(phoneFmt(st.phone))}</b></a><span>${esc(t('phoneL'))}</span></div>`);
  if (tr(st.address, S.lang)) items.push(`<div class="info"><b>${esc(tr(st.address, S.lang))}</b><span>${esc(t('address'))}</span></div>`);
  if (st.instagram) items.push(`<div class="info"><a href="${esc(instaHref(st.instagram))}" target="_blank" rel="noopener"><b>${esc(instaName(st.instagram))}</b></a><span>Instagram</span></div>`);
  $('#heroL').innerHTML = items.filter((_, i) => i % 2 === 0).join('');
  $('#heroR').innerHTML = items.filter((_, i) => i % 2 === 1).join('');
}
function bulbs() {
  const host = $('#bulbs'); const rTop = 41.7; const pts = [];
  const nArc = 15; for (let i = 0; i <= nArc; i++) { const a = Math.PI - (Math.PI * i) / nArc; pts.push([50 + 50 * Math.cos(a), rTop * (1 - Math.sin(a))]); }
  const side = [52, 63, 74, 85, 95]; const left = side.map((y) => [0, y]).reverse(); const right = side.map((y) => [100, y]);
  const all = [...left, ...pts, ...right];
  host.innerHTML = all.map(([x, y], i) => `<i class="bulb" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--i:${i}"></i>`).join('');
  requestAnimationFrame(() => setTimeout(() => $('#mirror').classList.add('lit'), 250));
}

// ---------- takliflar ----------
function renderOffers() {
  const list = activeOffers(); $('#takliflar').hidden = !list.length; if (!list.length) return;
  $('#offers').innerHTML = list.map((o) => {
    const items = o.svcIds.map(svcById); const sum = items.reduce((a, s) => a + (Number(s.price) || 0), 0);
    const on = o.svcIds.every((id) => S.sel.includes(id));
    return `<article class="offer"><h3>${esc(tr(o.title, S.lang))}</h3>${tr(o.text, S.lang) ? `<p>${esc(tr(o.text, S.lang))}</p>` : ''}
      <ul>${items.map((s) => `<li>${esc(tr(s.name, S.lang))}</li>`).join('')}</ul>
      <div class="price"><b>${money(o.price)} ${esc(t('sum'))}</b>${sum > o.price ? `<s>${money(sum)}</s>` : ''}</div>
      ${o.until ? `<span class="until">${esc(S.lang === 'ru' ? t('until') + ' ' + dateText(o.until, 'ru', false) : dateText(o.until, 'uz', false) + ' ' + t('until'))}</span>` : ''}
      <button type="button" class="btn ${on ? 'on' : ''}" data-offer="${esc(o.id)}">${esc(on ? t('offerPicked') : t('offerPick'))}</button></article>`;
  }).join('');
}

// ---------- katalog ----------
function renderCatalog() {
  const list = svcs(); const used = CATS.filter((c) => list.some((s) => s.cat === c.id));
  if (S.cat !== 'all' && !used.some((c) => c.id === S.cat)) S.cat = 'all';
  $('#catTabs').innerHTML = [`<button type="button" class="chip ${S.cat === 'all' ? 'on' : ''}" data-cat="all">${esc(t('all'))}</button>`]
    .concat(used.map((c) => `<button type="button" class="chip ${S.cat === c.id ? 'on' : ''}" data-cat="${c.id}">${esc(c[S.lang])}<small>${list.filter((s) => s.cat === c.id).length}</small></button>`)).join('');
  if (!list.length) { $('#catalog').innerHTML = `<p class="empty">${esc(t('noServices'))}</p>`; return; }
  const groups = used.filter((c) => S.cat === 'all' || c.id === S.cat);
  const star = '<svg class="lk-i" style="margin:0 2px" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6z" fill="#a3244f"/></svg>';
  $('#catalog').innerHTML = (list.some((s) => s.look && s.look.type) ? `<p class="legend">${star} ${esc(S.lang === 'ru' ? '— результат этой услуги виден на модели' : '— bu xizmat natijasi modelda ko‘rinadi')}</p>` : '') + groups.map((c) => `<div><h3 class="cat-h">${esc(c[S.lang])}</h3>${list.filter((s) => s.cat === c.id).map((s) => {
    const on = S.sel.includes(s.id); const lk = s.look && s.look.type ? `<svg class="lk-i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1l1.6 4.4L14 7l-4.4 1.6L8 13l-1.6-4.4L2 7l4.4-1.6z" fill="#a3244f"/></svg><span class="sr">${esc(lookLabel(s.look))}</span>` : '';
    return `<button type="button" class="svc ${on ? 'on' : ''}" data-svc="${esc(s.id)}" aria-pressed="${on}"><span class="tick">${CHECK}</span>
      <span><span class="svc-name">${esc(tr(s.name, S.lang))}${lk}</span><span class="svc-meta">${esc(durText(s.dur, S.lang))}</span></span>
      <span class="svc-price">${esc(priceOf(s))}</span></button>`;
  }).join('')}</div>`).join('');
}
const lookLabel = (lk) => { const ty = LOOK_TYPES.find((x) => x.id === lk.type); return ty ? (S.lang === 'ru' ? 'видно на модели' : 'modelda ko‘rinadi') : ''; };

// ---------- model va kalkulyator ----------
let lastLook = '';
function renderCalc() {
  const tt = totals(); const L = lookFrom(tt.list, S.over); const key = JSON.stringify(L);
  $('#calc').classList.toggle('empty', !tt.list.length && !Object.keys(S.over).length);
  if (key !== lastLook) { lastLook = key; if (V) { if (where === 'calc') V.setLook(L); } else renderModel($('#model'), L); }
  renderLookCtl(L);
  const types = [...new Set(tt.list.map((s) => s.look && s.look.type).filter((x) => x && SHADES[x]))];
  const sw = types.map((ty) => { const cur = (L[ty] || '').toLowerCase(); const lt = LOOK_TYPES.find((x) => x.id === ty);
    return `<div class="swrow"><span>${esc(lt ? lt[S.lang] : ty)}</span><div class="sw">${SHADES[ty].map(([hex, uz, ru]) => `<button type="button" data-shade="${ty}" data-hex="${hex}" class="${cur === hex.toLowerCase() ? 'on' : ''}" style="background:${hex}" aria-label="${esc(S.lang === 'ru' ? ru : uz)}" title="${esc(S.lang === 'ru' ? ru : uz)}"></button>`).join('')}</div></div>`; }).join('');
  $('#calcBody').innerHTML = `<h3>${esc(t('calcTitle'))}</h3>
    ${tt.list.length ? `<div class="picked">${tt.list.map((s) => `<span class="pick">${esc(tr(s.name, S.lang))}<button type="button" data-unsel="${esc(s.id)}" aria-label="${esc(t('remove'))}">×</button></span>`).join('')}</div>` : `<p class="note">${esc(t('calcEmpty'))}</p>`}
    ${sw ? `<div class="swrow" style="gap:10px"><span style="color:var(--ink);font-weight:600">${esc(t('tryColor'))}</span>${sw}</div>` : ''}
    ${L.nails ? `<div class="swrow"><span>${esc(t('nailsT'))}</span><div class="nails" style="--n:${esc(L.nails)}"><i></i><i></i><i></i><i></i><i></i></div></div>` : ''}
    <div class="sums">
      <div><span>${esc(t('subtotal'))} (${tt.list.length})</span><b>${esc(totalText(tt.sub, tt.from))}</b></div>
      <div><span>${esc(t('totalTime'))}</span><b>${esc(tt.dur ? durText(tt.dur, S.lang) : '—')}</b></div>
      ${tt.disc ? `<div class="disc"><span>${esc(t('discount'))}</span><b>−${money(tt.disc)} ${esc(t('sum'))}</b></div>` : ''}
      <div class="tot"><span>${esc(t('total'))}</span><b>${esc(totalText(tt.total, tt.from))}</b></div>
    </div>
    <a class="btn" href="#yozilish" ${tt.list.length ? '' : 'aria-disabled="true"'}>${esc(t('goBook'))}</a>
    ${tt.list.some((s) => s.look && s.look.type) ? `<p class="note">${esc(t('modelNote'))}</p>` : ''}`;
  // telefon uchun pastki panel
  const bar = $('#bar'); bar.hidden = !tt.list.length || !!S.done;
  if (tt.list.length) bar.innerHTML = `<div class="t">${tt.list.length} ${esc(t('servicesN'))}<b>${esc(totalText(tt.total, tt.from))}</b></div><a class="btn ghost" href="#katalog">${esc(t('seeModel'))}</a><a class="btn" href="#yozilish">${esc(t('book'))}</a>`;
}

// ---------- galereya ----------
let lbList = [], lbI = 0;
function renderWorks() {
  const all = S.d.works.filter((w) => isImg(w.img)).sort((a, b) => (b.at || 0) - (a.at || 0));
  $('#ishlar').hidden = !all.length; if (!all.length) return;
  const used = CATS.filter((c) => all.some((w) => w.cat === c.id));
  if (S.wcat !== 'all' && !used.some((c) => c.id === S.wcat)) S.wcat = 'all';
  $('#workTabs').innerHTML = used.length > 1 ? [`<button type="button" class="chip ${S.wcat === 'all' ? 'on' : ''}" data-wcat="all">${esc(t('all'))}</button>`]
    .concat(used.map((c) => `<button type="button" class="chip ${S.wcat === c.id ? 'on' : ''}" data-wcat="${c.id}">${esc(c[S.lang])}</button>`)).join('') : '';
  lbList = all.filter((w) => S.wcat === 'all' || w.cat === S.wcat);
  $('#works').innerHTML = lbList.map((w, i) => `<button type="button" class="work" data-work="${i}"><img src="${w.img}" alt="${esc(tr(w.caption, S.lang) || catName(w.cat))}" loading="lazy">${tr(w.caption, S.lang) ? `<span>${esc(tr(w.caption, S.lang))}</span>` : ''}</button>`).join('');
}
function openLb(i) {
  lbI = (i + lbList.length) % lbList.length; const w = lbList[lbI]; const d = $('#lightbox');
  d.innerHTML = `<div class="lb"><img src="${w.img}" alt="${esc(tr(w.caption, S.lang) || catName(w.cat))}"><div class="lb-bar">
    ${lbList.length > 1 ? `<button type="button" data-lb="-1">${esc(t('prev'))}</button>` : ''}<p>${esc(tr(w.caption, S.lang) || catName(w.cat))}</p>
    ${lbList.length > 1 ? `<button type="button" data-lb="1">${esc(t('next'))}</button>` : ''}<button type="button" data-lbx>${esc(t('close'))}</button></div></div>`;
  if (!d.open) d.showModal();
}

// ---------- stilistlar ----------
function renderTeam() {
  const list = S.d.masters.filter((m) => m.on !== false); $('#stilistlar').hidden = !list.length; if (!list.length) return;
  $('#team').innerHTML = list.map((m) => `<div class="mate"><div class="ph">${isImg(m.photo) ? `<img src="${m.photo}" alt="${esc(m.name)}" loading="lazy">` : `<b>${esc((m.name || '?').trim().charAt(0).toUpperCase())}</b>`}</div>
    <h3>${esc(m.name)}</h3><p>${esc(tr(m.role, S.lang))}</p></div>`).join('');
}

// ---------- yozilish ----------
function bookMasters(list) {
  const act = S.d.masters.filter((m) => m.on !== false);
  if (!list.length) return act;
  const all = act.filter((m) => list.every((s) => !m.cats || !m.cats.length || m.cats.includes(s.cat)));
  return all.length ? all : act;
}
function days() {
  const st = S.d.settings; const n = Math.min(60, Number(st.horizon) || 14); const out = [];
  for (let i = 0; i < n; i++) { const d = addDays(new Date(), i); out.push({ k: dkey(d), d, off: dayHours(st, d).off }); }
  return out;
}
function curSlots(tt) {
  if (!S.day || !tt.list.length) return [];
  const pseudo = { cat: tt.list[0].cat, dur: Math.max(Number(S.d.settings.step) || 30, tt.dur) };
  const pool = bookMasters(tt.list);
  return slotsFor({ settings: S.d.settings, svc: pseudo, masterId: S.master, dateKey: S.day, busy: S.busy, masters: S.master ? S.d.masters : pool });
}
function renderBook() {
  const f = $('#bookForm'); const tt = totals();
  if (S.done) {
    f.innerHTML = `<div class="ok"><div class="ring">${CHECK.replace('viewBox="0 0 16 16"', 'viewBox="0 0 16 16" width="34" height="34"')}</div><h3>${esc(t('okTitle'))}</h3><p>${esc(t('okText'))}</p>
      <p><b>${esc(dateText(S.done.date, S.lang))}, ${esc(S.done.time)}</b></p><button type="button" class="btn btn-ghost" data-again>${esc(t('again'))}</button></div>`;
    renderSum(tt); return;
  }
  const ms = bookMasters(tt.list); if (S.master && !ms.some((m) => m.id === S.master)) S.master = '';
  const dl = days(); if (S.day && !dl.some((x) => x.k === S.day && !x.off)) S.day = '';
  const sl = curSlots(tt); if (S.time && !sl.some((x) => x.t === S.time && x.free)) S.time = '';
  const opts = svcs();
  const addSel = `<select id="addSvc" aria-label="${esc(t('addMore'))}"><option value="">${esc(tt.list.length ? '+ ' + t('addMore') : t('pickFromList'))}</option>${CATS.filter((c) => opts.some((s) => s.cat === c.id)).map((c) => `<optgroup label="${esc(c[S.lang])}">${opts.filter((s) => s.cat === c.id && !S.sel.includes(s.id)).map((s) => `<option value="${esc(s.id)}">${esc(tr(s.name, S.lang))} — ${esc(priceOf(s))}</option>`).join('')}</optgroup>`).join('')}</select>`;
  f.innerHTML = `
  <fieldset class="step"><legend><i>1</i>${esc(t('stService'))}</legend>
    ${tt.list.length ? `<div class="picked" style="margin-bottom:10px">${tt.list.map((s) => `<span class="pick">${esc(tr(s.name, S.lang))} · ${esc(priceOf(s))}<button type="button" data-unsel="${esc(s.id)}" aria-label="${esc(t('remove'))}">×</button></span>`).join('')}</div>` : ''}
    <div class="field" style="margin:0">${addSel}</div></fieldset>
  <fieldset class="step"><legend><i>2</i>${esc(t('stMaster'))}</legend><div class="opts">
    <button type="button" class="opt ${!S.master ? 'on' : ''}" data-master=""><b>${esc(t('anyMaster'))}</b><small>${esc(t('anyMasterSub'))}</small></button>
    ${ms.map((m) => `<button type="button" class="opt ${S.master === m.id ? 'on' : ''}" data-master="${esc(m.id)}"><b>${esc(m.name)}</b><small>${esc(tr(m.role, S.lang))}</small></button>`).join('')}
  </div></fieldset>
  <fieldset class="step"><legend><i>3</i>${esc(t('stDay'))}</legend><div class="days">
    ${dl.map((x, i) => `<button type="button" class="day ${S.day === x.k ? 'on' : ''}" data-day="${x.k}" ${x.off ? 'disabled' : ''}><small>${esc(i === 0 ? t('today') : i === 1 ? t('tomorrow') : DAYS_SHORT[S.lang][x.d.getDay()])}</small><b>${x.d.getDate()}</b><small>${esc(x.off ? t('closed') : dateText(x.k, S.lang, false).replace(/^\d+[- ]/, '').slice(0, 3))}</small></button>`).join('')}
  </div></fieldset>
  <fieldset class="step"><legend><i>4</i>${esc(t('stTime'))}</legend>
    ${!tt.list.length ? `<p class="hint">${esc(t('errService'))}</p>` : !S.day ? `<p class="hint">${esc(t('pickDayFirst'))}</p>` : sl.some((x) => x.free) ? `<div class="slots">${sl.map((x) => `<button type="button" class="slot ${S.time === x.t ? 'on' : ''}" data-time="${x.t}" ${x.free ? '' : 'disabled'}>${x.t}</button>`).join('')}</div>` : `<p class="hint">${esc(t('noSlots'))}</p>`}
  </fieldset>
  <fieldset class="step"><legend><i>5</i>${esc(t('stYou'))}</legend>
    <div class="two"><div class="field"><label for="fName">${esc(t('name'))}</label><input id="fName" autocomplete="name" maxlength="60" value="${esc(S.name)}"></div>
    <div class="field"><label for="fPhone">${esc(t('phone'))}</label><input id="fPhone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(S.phone || '+998 ')}"></div></div>
    <div class="field"><label for="fNote">${esc(t('note'))}</label><textarea id="fNote" maxlength="300" placeholder="${esc(t('notePh'))}">${esc(S.note)}</textarea></div>
  </fieldset>
  ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}
  <button type="submit" class="btn" ${S.sending ? 'disabled' : ''}>${esc(S.sending ? t('sending') : t('send'))}</button>`;
  renderSum(tt);
}
function lookText(tt) {
  const L = lookFrom(tt.list, S.over); const out = [];
  Object.keys(L).forEach((k) => {
    if (k === 'hairstyle') out.push(`${LOOK_TYPES.find((x) => x.id === k)[S.lang]}: ${styleName(L[k], S.lang)}`);
    else if (k === 'skinTone') { const st = SKIN_TONES.find((x) => x.id === L[k]); if (st) out.push(`${t('skinT')}: ${st[S.lang]}`); }
    else if (k === 'hair' && HAIR_COLORS.some((h) => h.hex === L[k])) out.push(`${t('hairT')}: ${HAIR_COLORS.find((h) => h.hex === L[k])[S.lang]}`);
    else if (SHADES[k] && shadeName(k, L[k], S.lang)) out.push(`${LOOK_TYPES.find((x) => x.id === k)[S.lang]}: ${shadeName(k, L[k], S.lang)}`);
  });
  return out.join('; ');
}
function renderSum(tt) {
  const m = S.d.masters.find((x) => x.id === S.master); const lk = lookText(tt);
  $('#bookSum').innerHTML = `<h3>${esc(t('summary'))}</h3><dl>
    <div><dt>${esc(t('stService'))}</dt><dd>${tt.list.length ? tt.list.map((s) => esc(tr(s.name, S.lang))).join(', ') : esc(t('notChosen'))}</dd></div>
    <div><dt>${esc(t('stMaster'))}</dt><dd>${esc(m ? m.name : t('anyMaster'))}</dd></div>
    <div><dt>${esc(t('stDay'))}</dt><dd>${esc(S.day ? dateText(S.day, S.lang) : t('notChosen'))}</dd></div>
    <div><dt>${esc(t('stTime'))}</dt><dd>${esc(S.time || t('notChosen'))}</dd></div>
    ${lk ? `<div><dt>${esc(t('look'))}</dt><dd>${esc(lk)}</dd></div>` : ''}
    <div><dt>${esc(t('duration'))}</dt><dd>${esc(tt.dur ? durText(tt.dur, S.lang) : '—')}</dd></div>
    ${tt.disc ? `<div><dt>${esc(t('discount'))}</dt><dd style="color:#2f8a5b">−${money(tt.disc)} ${esc(t('sum'))}</dd></div>` : ''}
    <div><dt>${esc(t('total'))}</dt><dd style="font:400 24px/1.1 var(--serif)">${esc(totalText(tt.total, tt.from))}</dd></div></dl>`;
}
async function submit() {
  const tt = totals(); const pd = phoneDigits(S.phone);
  const e = !tt.list.length ? t('errService') : !S.day ? t('errDay') : !S.time ? t('errTime') : !S.name.trim() ? t('errName') : pd.length !== 9 ? t('errPhone') : '';
  S.err = e; if (e) { renderBook(); const el = $('#bookForm .err'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  const free = curSlots(tt).some((x) => x.t === S.time && x.free); if (!free) { S.time = ''; S.err = t('errTaken'); renderBook(); return; }
  const m = S.d.masters.find((x) => x.id === S.master);
  const b = { svcIds: tt.list.map((s) => s.id), items: tt.list.map((s) => ({ id: s.id, name: tr(s.name, 'uz'), price: Number(s.price) || 0 })),
    master: S.master || '', masterName: m ? m.name : '', date: S.day, time: S.time, dur: Math.max(Number(S.d.settings.step) || 30, tt.dur),
    sub: tt.sub, disc: tt.disc, total: tt.total, name: S.name.trim().slice(0, 60), phone: '+998' + pd, note: S.note.trim().slice(0, 300), look: lookText({ list: tt.list }).slice(0, 300), lang: S.lang, at: Date.now() };
  S.sending = true; S.err = ''; renderBook();
  try { await S.store.book(b); S.done = { date: b.date, time: b.time }; S.sel = []; S.over = {}; S.master = ''; S.day = ''; S.time = ''; S.note = ''; renderAll(); $('#yozilish').scrollIntoView({ behavior: 'smooth' }); }
  catch (x) { S.err = t('errSend'); }
  finally { S.sending = false; if (!S.done) renderBook(); }
}

// ---------- aloqa ----------
function renderContact() {
  const st = S.d.settings; const tel = telHref(st.phone); const map = safeUrl(st.mapUrl); const wd = new Date().getDay();
  const order = [1, 2, 3, 4, 5, 6, 0];
  $('#contact').innerHTML = `<div><h3>${esc(t('address'))}</h3><p>${esc(tr(st.address, S.lang) || '—')}</p>${map ? `<a class="btn btn-ghost btn-sm" href="${esc(map)}" target="_blank" rel="noopener">${esc(t('openMap'))}</a>` : ''}</div>
    <div><h3>${esc(t('phoneL'))}</h3>${st.phone ? `<p><a class="big" href="${esc(tel || '#')}">${esc(phoneFmt(st.phone))}</a></p>` : '<p>—</p>'}
      ${st.instagram ? `<p><a href="${esc(instaHref(st.instagram))}" target="_blank" rel="noopener">Instagram ${esc(instaName(st.instagram))}</a></p>` : ''}</div>
    <div><h3>${esc(t('hours'))}</h3><table class="hours"><tbody>${order.map((d) => { const h = (st.hours || [])[d] || {}; return `<tr class="${d === wd ? 'now' : ''}"><td>${esc(DAYS[S.lang][d])}</td><td>${h.off ? esc(t('dayOff')) : esc((h.open || '09:00') + '–' + (h.close || '20:00'))}</td></tr>`; }).join('')}</tbody></table></div>`;
}

function renderAll() { applyStatic(); if (S.store && S.store.mode === 'demo') $('#demo').textContent = t('demo'); renderHero(); renderTrends(); renderOffers(); renderCatalog(); renderCalc(); renderWorks(); renderTeam(); renderBook(); renderContact(); }

// ---------- trend obrazlar ----------
const trends = () => ((S.d.settings.trends || []).filter((x) => x && x.on !== false && (x.svcIds || []).some((id) => { const s = svcById(id); return s && s.on !== false; })).slice().sort((a, b) => (b.pct || 0) - (a.pct || 0)));
const trendSvcs = (tr) => (tr.svcIds || []).map(svcById).filter((s) => s && s.on !== false);
const trendLook = (tr) => lookFrom(trendSvcs(tr), { hairstyle: tr.hairstyle || '', hairColor: tr.hair || '', skinTone: tr.skinTone || '' });
const pctText = (p) => t('trendPct').replace('{p}', Math.round(p));
function renderTrends() {
  const list = trends(); $('#trendlar').hidden = !list.length; $('#ticker').hidden = !list.length;
  if (!list.length) { $('#trendChip').hidden = true; return; }
  $('#trends').innerHTML = list.map((tr, i) => {
    const sv = trendSvcs(tr); const sum = sv.reduce((a, x) => a + (Number(x.price) || 0), 0); const L = trendLook(tr);
    const dots = ['hair', 'lips', 'eyes', 'blush', 'nails'].filter((k) => L[k]).map((k) => `<i style="background:${esc(L[k])}"></i>`).join('');
    return `<article class="trend ${S.trendI % list.length === i ? 'on' : ''}"><span class="rank" aria-hidden="true">${i + 1}</span>
      <h3>${esc(tr2(tr.title) || sv.map((x) => tr2(x.name)).join(' + '))}</h3>
      <p class="sv">${sv.map((x) => esc(tr2(x.name))).join(' · ')}${L.hairstyle ? ' · ' + esc(styleName(L.hairstyle, S.lang)) : ''}</p>
      ${dots ? `<div class="dots">${dots}</div>` : ''}
      ${tr.pct ? `<div class="pct"><small>${esc(pctText(tr.pct))}</small><div class="meter"><i style="--w:${Math.min(100, Math.max(4, tr.pct))}%"></i></div></div>` : ''}
      <span class="tp">${esc(totalText(sum, sv.some((x) => x.from)))}</span>
      <div class="acts"><button type="button" class="btn btn-ghost" data-ttry="${i}">${esc(t('trendTry'))}</button><button type="button" class="btn" data-tpick="${i}">${esc(t('trendPick'))}</button></div></article>`;
  }).join('');
  const items = list.map((tr) => `<span>${esc(tr2(tr.title) || trendSvcs(tr).map((x) => tr2(x.name)).join(' + '))}${tr.pct ? `<i>${Math.round(tr.pct)}%</i>` : ''}</span>`).join('');
  $('#tkTrack').innerHTML = `<span>${esc(t('weekly'))}</span>` + items + `<span>${esc(t('weekly'))}</span>` + items;
  heroTrend(false);
}
const tr2 = (v) => tr(v, S.lang);
function heroTrend(animate = true) {
  const list = trends(); const chip = $('#trendChip');
  if (!list.length || !V || (S.d.settings.model || {}).hero3d === false) { chip.hidden = true; return; }
  const i = S.trendI % list.length, x = list[i];
  chip.hidden = false; chip.innerHTML = `<b>${esc(t('trendNow'))} ${i + 1}</b><span>${esc(tr2(x.title) || trendSvcs(x).map((s) => tr2(s.name)).join(' + '))}${x.pct ? ' · ' + Math.round(x.pct) + '%' : ''}</span>`;
  if (animate) { chip.classList.remove('in'); void chip.offsetWidth; chip.classList.add('in'); }
  $$('.trend').forEach((el, k) => el.classList.toggle('on', k === i));
  if (where === 'hero') V.setLook(trendLook(x));
}
function applyTrend(i, pick) {
  const x = trends()[i]; if (!x) return;
  if (pick) { x.svcIds.forEach((id) => { if (!S.sel.includes(id) && svcById(id)) S.sel.push(id); }); }
  S.over = { ...S.over, hairstyle: x.hairstyle || '', hairColor: x.hair || '', skinTone: x.skinTone || '' };
  Object.keys(S.over).forEach((k) => { if (!S.over[k]) delete S.over[k]; });
  S.done = null; renderOffers(); renderCatalog(); renderCalc(); renderBook();
  if (!pick) { S.trendI = i; S.lockHero = Date.now() + 12000; heroTrend(); }
}

// ---------- obraz boshqaruvi (soch turmagi, soch va teri rangi) ----------
function renderLookCtl(L) {
  const box = $('#lookCtl'); box.hidden = false;
  const cur = L.hairstyle || (S.d.settings.model || {}).style || 'long';
  box.innerHTML = `<h3>${esc(t('makeLook'))}${Object.keys(S.over).length ? `<button type="button" data-lreset>${esc(t('reset'))}</button>` : ''}</h3>
    <div class="ctl-row"><span>${esc(t('styleT'))}</span><div class="styles">${HAIRSTYLES.map((h) => `<button type="button" data-lstyle="${h.id}" class="${cur === h.id ? 'on' : ''}">${esc(h[S.lang])}</button>`).join('')}</div></div>
    <div class="ctl-row"><span>${esc(t('hairT'))}</span><div class="sw">${HAIR_COLORS.map((h) => `<button type="button" data-lhair="${h.hex}" class="${(S.over.hairColor || '') === h.hex ? 'on' : ''} ${h.hex ? '' : 'none'}" style="background:${h.hex || '#fff'}" title="${esc(h[S.lang])}" aria-label="${esc(h[S.lang])}"></button>`).join('')}</div></div>
    <div class="ctl-row"><span>${esc(t('skinT'))}</span><div class="sw">${SKIN_TONES.map((x) => `<button type="button" data-lskin="${x.id}" class="${(S.over.skinTone || '') === x.id ? 'on' : ''}" style="background:${x.hex}" title="${esc(x[S.lang])}" aria-label="${esc(x[S.lang])}"></button>`).join('')}</div></div>`;
}

// ---------- 3D model boshqaruvchisi: kanvas bosh qism va katalog oynasi orasida ko‘chadi ----------
let V = null, where = '';
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vis = { hero: 0, calc: 0 };
function placeViewer() {
  if (!V) return; const heroOn = (S.d.settings.model || {}).hero3d !== false;
  const want = vis.calc > 0.15 || !heroOn ? 'calc' : vis.hero > 0.05 ? 'hero' : vis.calc > 0 ? 'calc' : where;
  if (!want || want === where) return; where = want;
  V.attach(want === 'hero' ? $('#heroModel') : $('#calcStage'));
  if (want === 'hero') { const list = trends(); V.setLook(list.length ? trendLook(list[S.trendI % list.length]) : {}); }
  else { lastLook = ''; renderCalc(); }
}
async function init3d() {
  V = await createViewer({ reduce: REDUCE, defaultStyle: (S.d.settings.model || {}).style || 'long',
    onLoading: (on) => { const el = $('#m3load'); el.textContent = t('modelLoading'); el.hidden = !on || where !== 'calc'; } });
  if (!V) { $('#mirror').classList.add('no3d'); return; }
  $('#calcMirror').classList.add('is3d'); const hint = $('#rotHint'); hint.textContent = t('rotateHint'); hint.hidden = false;
  V.canvas.addEventListener('pointerdown', () => $('#calcMirror').classList.add('used'), { once: false });
  const io = new IntersectionObserver((es) => { es.forEach((e) => { vis[e.target.id === 'heroModel' ? 'hero' : 'calc'] = e.isIntersecting ? e.intersectionRatio : 0; }); placeViewer(); }, { threshold: [0, 0.05, 0.15, 0.3, 0.6] });
  io.observe($('#heroModel')); io.observe($('#calcStage'));
  if ((S.d.settings.model || {}).hero3d === false) $('#mirror').classList.add('no3d');
  heroTrend(false); placeViewer();
  setTimeout(() => V.preload(['waves', 'updo', 'bob']), 6000);
}
setInterval(() => {
  const list = trends(); if (!V || where !== 'hero' || list.length < 2 || Date.now() < S.lockHero || document.hidden) return;
  S.trendI = (S.trendI + 1) % list.length; heroTrend();
}, Math.max(3, Number((S.d.settings.model || {}).slide) || 6) * 1000);
const trendsIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); trendsIO.unobserve(e.target); } }), { threshold: 0.25 });
trendsIO.observe(document.getElementById('trendlar'));

// ---------- hodisalar ----------
function toggle(id) {
  const i = S.sel.indexOf(id); if (i >= 0) S.sel.splice(i, 1); else S.sel.push(id);
  S.done = null; renderOffers(); renderCatalog(); renderCalc(); renderBook();
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button, a'); if (!el) return; const d = el.dataset;
  if (d.lang) { S.lang = d.lang; setLangStore(S.lang); lastLook = ''; renderAll(); return; }
  if (d.svc) return toggle(d.svc);
  if (d.unsel) return toggle(d.unsel);
  if (d.cat) { S.cat = d.cat; renderCatalog(); return; }
  if (d.wcat) { S.wcat = d.wcat; renderWorks(); return; }
  if (d.work) return openLb(Number(d.work));
  if (d.lb) return openLb(lbI + Number(d.lb));
  if ('lbx' in d) return $('#lightbox').close();
  if (d.shade) { S.over[d.shade] = d.hex; renderCalc(); renderSum(totals()); return; }
  if (d.lstyle) { S.over.hairstyle = d.lstyle; renderCalc(); renderSum(totals()); return; }
  if ('lhair' in d) { if (d.lhair) S.over.hairColor = d.lhair; else delete S.over.hairColor; renderCalc(); renderSum(totals()); return; }
  if ('lskin' in d) { if (d.lskin) S.over.skinTone = d.lskin; else delete S.over.skinTone; renderCalc(); renderSum(totals()); return; }
  if ('lreset' in d) { S.over = {}; renderCalc(); renderSum(totals()); return; }
  if (d.ttry) { applyTrend(Number(d.ttry), false); $('#hero').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }); return; }
  if (d.tpick) { applyTrend(Number(d.tpick), true); $('#katalog').scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }); toast(t('offerPicked')); return; }
  if (d.offer) {
    const o = S.d.offers.find((x) => x.id === d.offer); if (!o) return;
    const on = o.svcIds.every((id) => S.sel.includes(id));
    if (on) S.sel = S.sel.filter((id) => !o.svcIds.includes(id)); else o.svcIds.forEach((id) => { if (!S.sel.includes(id)) S.sel.push(id); });
    S.done = null; renderOffers(); renderCatalog(); renderCalc(); renderBook();
    if (!on) toast(`${tr(o.title, S.lang)}: ${t('offerPicked').toLowerCase()}`); return;
  }
  if ('master' in d) { S.master = d.master; S.time = ''; S.err = ''; renderBook(); return; }
  if (d.day) { S.day = d.day; S.time = ''; S.err = ''; renderBook(); return; }
  if (d.time) { S.time = d.time; S.err = ''; renderBook(); return; }
  if ('again' in d) { S.done = null; renderBook(); renderCalc(); $('#katalog').scrollIntoView({ behavior: 'smooth' }); return; }
  if (el.getAttribute('aria-disabled') === 'true') { e.preventDefault(); toast(t('calcEmpty')); }
});
document.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'fName') S.name = e.target.value;
  else if (id === 'fNote') S.note = e.target.value;
  else if (id === 'fPhone') { const v = phoneFmt(e.target.value); e.target.value = v; S.phone = v; }
});
document.addEventListener('change', (e) => { if (e.target.id === 'addSvc' && e.target.value) toggle(e.target.value); });
document.addEventListener('submit', (e) => { if (e.target.id === 'bookForm') { e.preventDefault(); submit(); } });
$('#lightbox').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
document.addEventListener('keydown', (e) => { const d = $('#lightbox'); if (!d.open) return; if (e.key === 'ArrowRight') openLb(lbI + 1); if (e.key === 'ArrowLeft') openLb(lbI - 1); });

// ---------- ishga tushirish ----------
applyStatic(); bulbs(); renderModel($('#model'), {}); attachTilt($('#calcMirror'));
getStore().then((st) => {
  S.store = st;
  if (st.mode === 'demo') { const dm = $('#demo'); dm.hidden = false; dm.textContent = t('demo'); }
  let first = true;
  st.onPublic((d) => { S.d = { settings: d.settings || {}, services: d.services || [], masters: d.masters || [], offers: d.offers || [], works: d.works || [] }; S.sel = S.sel.filter((id) => svcById(id)); renderAll(); if (st.mode === 'demo') $('#demo').textContent = t('demo'); if (first) { first = false; init3d(); } });
  st.onBusy(today(), (b) => { S.busy = b || []; renderBook(); });
}).catch(() => { toast(t('errSend')); });
setInterval(() => { renderHero(); }, 60000);
