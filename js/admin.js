import { CATS, DAYS, tr } from './i18n.js';
import { $, $$, esc, uid, money, durText, dkey, addDays, dateText, toMin, toHM, phoneFmt, phoneDigits, telHref, shrinkImage, isImg, trendStats, comboSuggestions } from './util.js';
import { getStore } from './store.js';
import { LOOK_TYPES, HAIRSTYLES, SHADES } from './model.js';
import { HAIR_COLORS, SKIN_TONES } from './model3d.js';

const A = { store: null, user: null, owner: false, tab: 'bron', d: { settings: {}, services: [], masters: [], offers: [], works: [] }, bookings: [], bf: 'yangi', seen: null, signup: false, err: '' };
const catName = (id) => (CATS.find((c) => c.id === id) || { uz: id }).uz;
const svcById = (id) => A.d.services.find((s) => s.id === id);
const ST = { yangi: ['Yangi', ''], tasdiq: ['Tasdiqlandi', 'b'], bajarildi: ['Bajarildi', 'g'], bekor: ['Bekor qilindi', 'x'] };
let toastT = 0;
const toast = (m) => { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 3000); };
const fail = (e) => toast(e && e.message && !/permission|firebase/i.test(e.message) ? e.message : 'Saqlab bo‘lmadi. Internetni tekshiring yoki qaytadan kiring.');

// ---------------- kirish ----------------
function renderLogin() {
  $('#tabs').hidden = true; $('#logout').hidden = !A.user;
  if (A.user && !A.owner) {
    $('#app').innerHTML = `<div class="login card"><h1>Ruxsat yo‘q</h1><p class="lead">${esc(A.user.email || '')} hisobi bu salonning admini emas.</p><button class="btn" data-act="logout">Chiqish</button></div>`; return;
  }
  const su = A.signup;
  $('#app').innerHTML = `<form class="login card" id="loginForm"><h1>${su ? 'Admin hisobini yaratish' : 'Admin panelga kirish'}</h1>
    <p class="sub" style="margin:0 0 16px">${su ? 'Bu faqat bir marta qilinadi: shu hisob salonning yagona admini bo‘ladi.' : 'Salon egasi email va parol bilan kiradi.'}</p>
    <div class="field"><label for="lEmail">Email</label><input id="lEmail" type="email" autocomplete="email" required></div>
    <div class="field"><label for="lPw">Parol</label><input id="lPw" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" minlength="6" required></div>
    ${su ? '<div class="field"><label for="lPw2">Parolni takrorlang</label><input id="lPw2" type="password" autocomplete="new-password" minlength="6" required></div>' : ''}
    ${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}
    <button class="btn" type="submit" style="width:100%;margin-top:6px">${su ? 'Hisobni yaratish' : 'Kirish'}</button>
    <p class="sub" style="margin:14px 0 0;text-align:center" id="suLink"></p></form>`;
  A.store.ownerExists().then((ex) => { const l = $('#suLink'); if (!l) return; l.innerHTML = !ex && !su ? '<a href="#" data-act="signup">Birinchi marta: admin hisobini yaratish</a>' : su ? '<a href="#" data-act="signin">Hisobim bor — kirish</a>' : ''; });
}
async function doLogin() {
  const e = $('#lEmail').value.trim(), p = $('#lPw').value; A.err = '';
  if (A.signup && p !== $('#lPw2').value) { A.err = 'Parollar bir xil emas'; return renderLogin(); }
  try { if (A.signup) await A.store.signUp(e, p); else await A.store.signIn(e, p); }
  catch (x) {
    const c = String((x && x.code) || '');
    A.err = /invalid-credential|wrong-password|user-not-found/.test(c) ? 'Email yoki parol noto‘g‘ri' : /email-already/.test(c) ? 'Bu email bilan hisob bor — kirish tugmasidan foydalaning' : /weak-password/.test(c) ? 'Parol kamida 6 belgi bo‘lsin' : /invalid-email/.test(c) ? 'Email noto‘g‘ri yozilgan' : /too-many/.test(c) ? 'Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring' : 'Kirib bo‘lmadi. Internetni tekshiring';
    renderLogin();
  }
}

// ---------------- asosiy ----------------
const TABS = [['bron', 'Bronlar'], ['xizmat', 'Xizmatlar'], ['trend', 'Trend va 3D model'], ['taklif', 'Takliflar'], ['ish', 'Ishlar (rasmlar)'], ['stilist', 'Stilistlar'], ['salon', 'Salon']];
function renderTabs() {
  const n = A.bookings.filter((b) => b.status === 'yangi').length; $('#tabs').hidden = false; $('#logout').hidden = A.store.mode === 'demo';
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}" class="${A.tab === k ? 'on' : ''}">${l}${k === 'bron' && n ? `<span class="badge">${n}</span>` : ''}</button>`).join('');
  document.title = `${n ? `(${n}) ` : ''}${A.d.settings.name || 'Salon'} — admin`;
  $('#abrand').textContent = A.d.settings.name ? `${A.d.settings.name} · admin` : 'Admin panel';
}
function render() {
  if (!A.user || !A.owner) return renderLogin();
  renderTabs();
  ({ bron: vBron, xizmat: vXizmat, trend: vTrend, taklif: vTaklif, ish: vIsh, stilist: vStilist, salon: vSalon })[A.tab]();
  if (A.store.seedStarter && !A.d.services.length && !A.d.settings.hours) {
    $('#app').insertAdjacentHTML('afterbegin', `<div class="card starter"><h2>Sayt hali bo‘sh</h2>
      <p class="sub">Boshlash uchun 15 ta namuna xizmat (narxlari bilan), 4 ta trend obraz, ish vaqti va 2 ta taklif (o‘chiq holda) qo‘shilsinmi? Keyin hammasini o‘zingiz tahrirlaysiz yoki o‘chirasiz. Salon nomi va stilistlarni «Salon» va «Stilistlar» bo‘limida kiritasiz.</p>
      <button class="btn" data-act="starter">Namuna ma’lumotlarni qo‘shish</button></div>`);
  }
}

// ---------------- bronlar ----------------
function vBron() {
  const td = dkey(new Date()), tm = dkey(addDays(new Date(), 1));
  const all = A.bookings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const F = {
    yangi: ['Yangi', (b) => b.status === 'yangi'], bugun: ['Bugun', (b) => b.date === td && b.status !== 'bekor'], ertaga: ['Ertaga', (b) => b.date === tm && b.status !== 'bekor'],
    kelgusi: ['Kelgusi', (b) => b.date >= td && b.status !== 'bekor'], otgan: ['O‘tgan', (b) => b.date < td && b.status !== 'bekor'], bekor: ['Bekor', (b) => b.status === 'bekor'],
  };
  const list = all.filter(F[A.bf][1]); if (A.bf === 'otgan') list.reverse();
  const todayList = all.filter(F.bugun[1]); const sumToday = todayList.reduce((a, b) => a + (Number(b.total) || 0), 0);
  const byDate = {}; list.forEach((b) => (byDate[b.date] = byDate[b.date] || []).push(b));
  $('#app').innerHTML = `<div class="ahead"><h1>Bronlar</h1></div>
    <div class="stats"><div class="stat"><b>${A.bookings.filter((b) => b.status === 'yangi').length}</b><span>yangi, tasdiq kutmoqda</span></div>
      <div class="stat"><b>${todayList.length}</b><span>bugungi mijoz</span></div><div class="stat"><b>${money(sumToday)}</b><span>bugun kutilgan tushum, so‘m</span></div></div>
    <div class="chips">${Object.entries(F).map(([k, [l, fn]]) => `<button type="button" class="chip ${A.bf === k ? 'on' : ''}" data-bf="${k}">${l}<small>${all.filter(fn).length}</small></button>`).join('')}</div>
    ${list.length ? Object.entries(byDate).map(([d, arr]) => `<h2 class="grp">${esc(d === td ? 'Bugun, ' + dateText(d, 'uz', false) : d === tm ? 'Ertaga, ' + dateText(d, 'uz', false) : dateText(d, 'uz'))}</h2><div class="list">${arr.map(bkCard).join('')}</div>`).join('')
      : `<div class="empty-box card">${A.bf === 'yangi' ? 'Yangi bron yo‘q. Mijoz saytda yozilsa, shu yerda darhol chiqadi.' : 'Bu bo‘limda bron yo‘q.'}</div>`}`;
}
function bkCard(b) {
  const [sl, sc] = ST[b.status] || ST.yangi; const end = toHM(toMin(b.time) + (Number(b.dur) || 30)); const tel = telHref(b.phone);
  const items = (b.items || []).map((i) => i.name).join(', ') || (b.svcIds || []).map((id) => (svcById(id) ? tr(svcById(id).name, 'uz') : '')).filter(Boolean).join(', ');
  const acts = b.status === 'yangi' ? `<button class="btn" data-st="tasdiq" data-id="${esc(b.id)}">Tasdiqlash</button><button class="btn btn-danger" data-st="bekor" data-id="${esc(b.id)}">Bekor qilish</button>`
    : b.status === 'tasdiq' ? `<button class="btn btn-soft" data-st="bajarildi" data-id="${esc(b.id)}">Bajarildi</button><button class="btn btn-danger" data-st="bekor" data-id="${esc(b.id)}">Bekor qilish</button>`
    : b.status === 'bekor' ? `<button class="btn btn-soft" data-st="yangi" data-id="${esc(b.id)}">Tiklash</button>` : '';
  return `<div class="card bk"><div class="bk-top"><span class="bk-time">${esc(b.time)}–${esc(end)}</span><span class="bk-name">${esc(b.name)}</span><span class="tag ${sc}">${sl}</span></div>
    <div class="bk-line">${tel ? `<a href="${tel}"><b>${esc(phoneFmt(b.phone))}</b></a>` : esc(b.phone)} · ${b.lang === 'ru' ? 'ruscha' : 'o‘zbekcha'} yozgan</div>
    <div class="bk-line"><b>${esc(items)}</b></div>
    <div class="bk-line">Stilist: <b>${esc(b.masterName || 'farqi yo‘q')}</b> · Jami: <b>${money(b.total)} so‘m</b>${b.disc ? ` (chegirma ${money(b.disc)})` : ''}</div>
    ${b.look ? `<div class="bk-line">Obraz: ${esc(b.look)}</div>` : ''}${b.note ? `<div class="bk-line">Izoh: ${esc(b.note)}</div>` : ''}
    ${acts ? `<div class="bk-acts">${tel ? `<a class="btn btn-soft" href="${tel}">Qo‘ng‘iroq</a>` : ''}${acts}</div>` : ''}</div>`;
}

// ---------------- xizmatlar ----------------
function vXizmat() {
  const list = A.d.services;
  $('#app').innerHTML = `<div class="ahead"><h1>Xizmatlar va narxlar</h1><button class="btn" data-act="newSvc">Yangi xizmat</button></div>
    ${list.length ? CATS.filter((c) => list.some((s) => s.cat === c.id)).map((c) => `<h2 class="grp">${esc(c.uz)}</h2><div class="list">${list.filter((s) => s.cat === c.id).map((s) => `<button type="button" class="row ${s.on === false ? 'off' : ''}" data-svc="${esc(s.id)}">
      <span><b>${esc(tr(s.name, 'uz'))}</b><small>${esc(tr(s.name, 'ru'))} · ${esc(durText(s.dur, 'uz'))}${s.look && s.look.type ? ' · modelda: ' + esc((LOOK_TYPES.find((x) => x.id === s.look.type) || {}).uz || '') : ''}${s.on === false ? ' · yashirilgan' : ''}</small></span>
      <b>${money(s.price)} so‘m${s.from ? 'dan' : ''}</b></button>`).join('')}</div>`).join('') : '<div class="empty-box card">Hali xizmat yo‘q. “Yangi xizmat” tugmasini bosing.</div>'}`;
}
function svcForm(s) {
  const n = !s; s = s || { id: uid(), cat: 'soch', name: { uz: '', ru: '' }, price: '', dur: 60, on: true, look: null };
  const lk = s.look || {}; const durs = []; for (let m = 15; m <= 360; m += 15) durs.push(m);
  openSheet(`<form id="svcForm" data-id="${esc(s.id)}" data-new="${n ? 1 : ''}"><h2>${n ? 'Yangi xizmat' : 'Xizmatni tahrirlash'}</h2>
    <div class="field"><label for="sCat">Yo‘nalish</label><select id="sCat">${CATS.map((c) => `<option value="${c.id}" ${s.cat === c.id ? 'selected' : ''}>${esc(c.uz)}</option>`).join('')}</select></div>
    <div class="two"><div class="field"><label for="sUz">Nomi (o‘zbekcha)</label><input id="sUz" required maxlength="80" value="${esc(tr(s.name, 'uz'))}"></div>
    <div class="field"><label for="sRu">Nomi (ruscha)</label><input id="sRu" maxlength="80" value="${esc(s.name && s.name.ru || '')}" placeholder="bo‘sh qolsa o‘zbekchasi chiqadi"></div></div>
    <div class="two"><div class="field"><label for="sPrice">Narxi, so‘m</label><input id="sPrice" inputmode="numeric" required value="${s.price ? money(s.price) : ''}"></div>
    <div class="field"><label for="sDur">Davomiyligi</label><select id="sDur">${durs.map((m) => `<option value="${m}" ${Number(s.dur) === m ? 'selected' : ''}>${esc(durText(m, 'uz'))}</option>`).join('')}</select></div></div>
    <label class="chk"><input type="checkbox" id="sFrom" ${s.from ? 'checked' : ''}> Narx “…dan” deb ko‘rsatilsin (aniq narx keyin kelishiladi)</label>
    <div class="field" style="margin-top:10px"><label for="sLook">Modelda ko‘rinishi</label><select id="sLook"><option value="">Ko‘rinmaydi</option>${LOOK_TYPES.map((x) => `<option value="${x.id}" ${lk.type === x.id ? 'selected' : ''}>${esc(x.uz)}</option>`).join('')}</select></div>
    <div id="lookExtra"></div>
    <label class="chk"><input type="checkbox" id="sOn" ${s.on !== false ? 'checked' : ''}> Saytda ko‘rinsin</label>
    <div class="foot2">${n ? '' : '<button type="button" class="btn btn-danger" data-act="delSvc">O‘chirish</button>'}<div class="r"><button type="button" class="btn btn-ghost" data-act="close">Bekor</button><button class="btn" type="submit">Saqlash</button></div></div></form>`);
  lookExtra(lk);
}
function lookExtra(lk) {
  const ty = $('#sLook').value; const box = $('#lookExtra'); const t = LOOK_TYPES.find((x) => x.id === ty);
  if (!t) { box.innerHTML = ''; return; }
  if (t.values) { box.innerHTML = `<div class="field"><label for="sStyle">Turmak</label><select id="sStyle">${HAIRSTYLES.map((h) => `<option value="${h.id}" ${lk.value === h.id ? 'selected' : ''}>${esc(h.uz)}</option>`).join('')}</select></div>`; return; }
  if (!t.color) { box.innerHTML = '<p class="sub">Modelda avtomatik ko‘rsatiladi.</p>'; return; }
  const cur = (lk.type === ty && lk.color) || SHADES[ty][0][0];
  box.innerHTML = `<div class="field"><label>Rang</label><div class="swp">${SHADES[ty].map(([h, n]) => `<button type="button" data-sw="${h}" title="${esc(n)}" aria-label="${esc(n)}" style="background:${h}" class="${cur.toLowerCase() === h.toLowerCase() ? 'on' : ''}"></button>`).join('')}<input type="color" id="sColor" value="${esc(cur)}" aria-label="Boshqa rang"></div></div>`;
}
async function saveSvc(f) {
  const price = Number(String($('#sPrice').value).replace(/\D/g, ''));
  if (!$('#sUz').value.trim()) return toast('Xizmat nomini yozing');
  if (!price) return toast('Narxni yozing');
  const ty = $('#sLook').value; let look = null;
  if (ty) look = ty === 'hairstyle' ? { type: ty, value: $('#sStyle').value } : $('#sColor') ? { type: ty, color: $('#sColor').value } : { type: ty };
  const old = svcById(f.dataset.id) || {};
  const s = { ...old, cat: $('#sCat').value, name: { uz: $('#sUz').value.trim(), ru: $('#sRu').value.trim() }, price, dur: Number($('#sDur').value), from: $('#sFrom').checked, look, on: $('#sOn').checked, order: old.order || Date.now() };
  try { await A.store.save('services', f.dataset.id, s); closeSheet(); toast('Xizmat saqlandi'); } catch (e) { fail(e); }
}

// ---------------- trendlar va 3D model ----------------
const styleName = (id) => (HAIRSTYLES.find((h) => h.id === id) || {}).uz || '';
const hairName = (hex) => (HAIR_COLORS.find((h) => h.hex === hex) || {}).uz || hex;
function vTrend() {
  const st = A.d.settings; const m = st.model || {}; const list = trendStats(A.bookings, st.trends || []);
  const sug = comboSuggestions(A.bookings).filter((c) => !(st.trends || []).some((x) => [...(x.svcIds || [])].sort().join('|') === c.svcIds.join('|')) && c.svcIds.every((id) => svcById(id)));
  $('#app').innerHTML = `<div class="ahead"><h1>Trend obrazlar va 3D model</h1><button class="btn" data-act="newTrend">Yangi trend</button></div>
    <p class="sub" style="margin:-6px 0 16px">Trendlar saytning bosh qismida 3D modelda navbat bilan ko‘rsatiladi, “Hozir ko‘p tanlanayotgan obrazlar” bo‘limida va yugurib turuvchi lentada chiqadi. Foizlar oxirgi 60 kundagi bronlardan avtomatik hisoblanadi.</p>
    ${list.length ? `<div class="list">${list.map((x) => `<button type="button" class="row ${x.on === false ? 'off' : ''}" data-trend="${esc(x.id)}"><span><b>${esc(tr(x.title) || 'Nomsiz trend')}</b>
      <small>${(x.svcIds || []).map((id) => esc(tr((svcById(id) || {}).name))).filter(Boolean).join(' + ')}${x.hairstyle ? ' · ' + esc(styleName(x.hairstyle)) : ''}${x.hair ? ' · ' + esc(hairName(x.hair)) : ''}${x.on === false ? ' · yashirilgan' : ''}</small></span>
      <b>${x.total ? `${x.pct}%<small style="display:block;text-align:right">${x.count} / ${x.total} bron</small>` : '—'}</b></button>`).join('')}</div>`
      : '<div class="empty-box card">Hali trend yo‘q. “Yangi trend” tugmasini bosing yoki pastdagi tavsiyalardan qo‘shing.</div>'}
    ${list.length ? '<p style="margin:12px 0 0"><button class="btn btn-soft btn-sm" data-act="recalc">Foizlarni bronlardan qayta hisoblash</button></p>' : ''}
    <h2 class="grp" style="margin-top:28px">Bronlar asosida tavsiya</h2>
    ${sug.length ? `<div class="list">${sug.map((c, i) => `<div class="row" style="cursor:default"><span><b>${c.svcIds.map((id) => esc(tr(svcById(id).name))).join(' + ')}</b><small>${c.count} marta birga tanlangan</small></span><button type="button" class="btn btn-sm" data-sug="${i}">Trend qilish</button></div>`).join('')}</div>`
      : '<p class="sub">Hozircha takrorlanadigan xizmatlar to‘plami yo‘q. Bronlar ko‘paygan sari bu yerda tavsiyalar chiqadi.</p>'}
    <form id="modelForm" class="card" style="margin-top:28px;display:grid;gap:6px"><h2 class="grp" style="margin:0 0 6px">3D model sozlamalari</h2>
      <label class="chk"><input type="checkbox" id="mdHero" ${m.hero3d !== false ? 'checked' : ''}> Bosh qismda 3D model va trendlar animatsiyasi ko‘rinsin</label>
      <div class="two"><div class="field"><label for="mdStyle">Boshlang‘ich soch turmagi</label><select id="mdStyle">${HAIRSTYLES.map((h) => `<option value="${h.id}" ${(m.style || 'long') === h.id ? 'selected' : ''}>${esc(h.uz)}</option>`).join('')}</select></div>
      <div class="field"><label for="mdSlide">Trend almashish tezligi</label><select id="mdSlide">${[4, 6, 8, 10].map((x) => `<option value="${x}" ${Number(m.slide || 6) === x ? 'selected' : ''}>har ${x} soniyada</option>`).join('')}</select></div></div>
      <div><button class="btn" type="submit">Saqlash</button></div></form>`;
  A.sug = sug;
}
function trendForm(x, pre) {
  const n = !x; x = x || { id: uid(), title: { uz: '', ru: '' }, svcIds: pre || [], hairstyle: '', hair: '', skinTone: '', on: true };
  openSheet(`<form id="trendForm" data-id="${esc(x.id)}" data-new="${n ? 1 : ''}"><h2>${n ? 'Yangi trend' : 'Trendni tahrirlash'}</h2>
    <div class="two"><div class="field"><label for="tUz">Nomi (o‘zbekcha)</label><input id="tUz" maxlength="50" value="${esc(tr(x.title))}" placeholder="Masalan: Kechki obraz"></div><div class="field"><label for="tRu">Nomi (ruscha)</label><input id="tRu" maxlength="50" value="${esc(x.title && x.title.ru || '')}"></div></div>
    <div class="field"><label>Obrazga kiradigan xizmatlar</label><div class="checks">${A.d.services.map((s) => `<label class="chk"><input type="checkbox" name="tSvc" value="${esc(s.id)}" ${(x.svcIds || []).includes(s.id) ? 'checked' : ''}> ${esc(tr(s.name))}</label>`).join('')}</div></div>
    <div class="two"><div class="field"><label for="tStyle">Modeldagi soch turmagi</label><select id="tStyle"><option value="">Xizmatga qarab</option>${HAIRSTYLES.map((h) => `<option value="${h.id}" ${x.hairstyle === h.id ? 'selected' : ''}>${esc(h.uz)}</option>`).join('')}</select></div>
    <div class="field"><label for="tSkin">Teri rangi</label><select id="tSkin">${SKIN_TONES.map((k) => `<option value="${k.id}" ${(x.skinTone || '') === k.id ? 'selected' : ''}>${esc(k.uz)}</option>`).join('')}</select></div></div>
    <div class="field"><label>Soch rangi</label><div class="swp">${HAIR_COLORS.map((h) => `<button type="button" data-thair="${h.hex}" title="${esc(h.uz)}" aria-label="${esc(h.uz)}" style="background:${h.hex || 'conic-gradient(#2c1a14 0 25%,#a87a52 0 50%,#d6bd92 0 75%,#6b2236 0)'}" class="${(x.hair || '') === h.hex ? 'on' : ''}"></button>`).join('')}</div><input type="hidden" id="tHair" value="${esc(x.hair || '')}"></div>
    <label class="chk"><input type="checkbox" id="tOn" ${x.on !== false ? 'checked' : ''}> Saytda ko‘rinsin</label>
    <div class="foot2">${n ? '' : '<button type="button" class="btn btn-danger" data-act="delTrend">O‘chirish</button>'}<div class="r"><button type="button" class="btn btn-ghost" data-act="close">Bekor</button><button class="btn" type="submit">Saqlash</button></div></div></form>`);
}
async function saveTrends(list) { await A.store.saveSettings({ trends: trendStats(A.bookings, list).map(({ count, total, ...r }) => r) }); }
async function saveTrend(f) {
  const ids = $$('input[name=tSvc]:checked').map((i) => i.value); if (!ids.length) return toast('Kamida bitta xizmat belgilang');
  const x = { id: f.dataset.id, title: { uz: $('#tUz').value.trim(), ru: $('#tRu').value.trim() }, svcIds: ids, hairstyle: $('#tStyle').value, hair: $('#tHair').value, skinTone: $('#tSkin').value, on: $('#tOn').checked };
  const list = (A.d.settings.trends || []).filter((t) => t.id !== x.id); const i = (A.d.settings.trends || []).findIndex((t) => t.id === x.id);
  if (i >= 0) list.splice(i, 0, x); else list.push(x);
  try { await saveTrends(list); closeSheet(); toast('Trend saqlandi — saytda yangilandi'); } catch (e) { fail(e); }
}

// ---------------- takliflar ----------------
function vTaklif() {
  const td = dkey(new Date());
  $('#app').innerHTML = `<div class="ahead"><h1>Takliflar</h1><button class="btn" data-act="newOffer">Yangi taklif</button></div>
    <p class="sub" style="margin:-6px 0 16px">Taklif — bir nechta xizmat birga arzonroq. Mijoz shu xizmatlarni tanlasa, chegirma narxga o‘zi qo‘shiladi.</p>
    ${A.d.offers.length ? `<div class="list">${A.d.offers.map((o) => { const sum = (o.svcIds || []).reduce((a, id) => a + (Number((svcById(id) || {}).price) || 0), 0); const exp = o.until && o.until < td;
      return `<button type="button" class="row ${o.on === false || exp ? 'off' : ''}" data-offer="${esc(o.id)}"><span><b>${esc(tr(o.title, 'uz'))}</b><small>${(o.svcIds || []).map((id) => esc(tr((svcById(id) || {}).name, 'uz'))).filter(Boolean).join(' + ')}${o.until ? ` · ${exp ? 'muddati tugagan' : dateText(o.until, 'uz', false) + ' gacha'}` : ''}${o.on === false ? ' · yashirilgan' : ''}</small></span>
      <b>${money(o.price)} so‘m${sum > o.price ? `<small style="display:block;text-align:right">−${money(sum - o.price)}</small>` : ''}</b></button>`; }).join('')}</div>`
      : '<div class="empty-box card">Hali taklif yo‘q.</div>'}`;
}
function offerForm(o) {
  const n = !o; o = o || { id: uid(), title: { uz: '', ru: '' }, text: { uz: '', ru: '' }, svcIds: [], price: '', until: '', on: true };
  openSheet(`<form id="offerForm" data-id="${esc(o.id)}"><h2>${n ? 'Yangi taklif' : 'Taklifni tahrirlash'}</h2>
    <div class="two"><div class="field"><label for="oUz">Nomi (o‘zbekcha)</label><input id="oUz" required maxlength="60" value="${esc(tr(o.title, 'uz'))}"></div><div class="field"><label for="oRu">Nomi (ruscha)</label><input id="oRu" maxlength="60" value="${esc(o.title && o.title.ru || '')}"></div></div>
    <div class="two"><div class="field"><label for="oTUz">Qisqa matn (o‘zbekcha)</label><textarea id="oTUz" maxlength="200">${esc(tr(o.text, 'uz'))}</textarea></div><div class="field"><label for="oTRu">Qisqa matn (ruscha)</label><textarea id="oTRu" maxlength="200">${esc(o.text && o.text.ru || '')}</textarea></div></div>
    <div class="field"><label>Taklifga kiradigan xizmatlar</label><div class="checks">${A.d.services.map((s) => `<label class="chk"><input type="checkbox" name="oSvc" value="${esc(s.id)}" ${(o.svcIds || []).includes(s.id) ? 'checked' : ''}> ${esc(tr(s.name, 'uz'))} <small style="color:var(--mauve)">${money(s.price)}</small></label>`).join('')}</div></div>
    <div class="two"><div class="field"><label for="oPrice">Taklif narxi, so‘m</label><input id="oPrice" inputmode="numeric" value="${o.price ? money(o.price) : ''}"></div><div class="field"><label for="oUntil">Amal qilish muddati (ixtiyoriy)</label><input id="oUntil" type="date" value="${esc(o.until || '')}"></div></div>
    <p class="calcline" id="oCalc"></p>
    <label class="chk"><input type="checkbox" id="oOn" ${o.on !== false ? 'checked' : ''}> Saytda ko‘rinsin</label>
    <div class="foot2">${n ? '' : '<button type="button" class="btn btn-danger" data-act="delOffer">O‘chirish</button>'}<div class="r"><button type="button" class="btn btn-ghost" data-act="close">Bekor</button><button class="btn" type="submit">Saqlash</button></div></div></form>`);
  offerCalc();
}
function offerCalc() {
  const el = $('#oCalc'); if (!el) return; const ids = $$('input[name=oSvc]:checked').map((i) => i.value);
  const sum = ids.reduce((a, id) => a + (Number((svcById(id) || {}).price) || 0), 0); const p = Number(String($('#oPrice').value).replace(/\D/g, ''));
  el.textContent = ids.length ? `Alohida olinsa: ${money(sum)} so‘m${p ? ` · taklifda: ${money(p)} so‘m · mijoz tejaydi: ${money(Math.max(0, sum - p))} so‘m` : ''}` : 'Kamida 2 ta xizmat belgilang.';
}
async function saveOffer(f) {
  const ids = $$('input[name=oSvc]:checked').map((i) => i.value); const price = Number(String($('#oPrice').value).replace(/\D/g, ''));
  if (!$('#oUz').value.trim()) return toast('Taklif nomini yozing'); if (ids.length < 1) return toast('Xizmatlarni belgilang'); if (!price) return toast('Taklif narxini yozing');
  const o = { title: { uz: $('#oUz').value.trim(), ru: $('#oRu').value.trim() }, text: { uz: $('#oTUz').value.trim(), ru: $('#oTRu').value.trim() }, svcIds: ids, price, until: $('#oUntil').value || '', on: $('#oOn').checked };
  try { await A.store.save('offers', f.dataset.id, o); closeSheet(); toast('Taklif saqlandi'); } catch (e) { fail(e); }
}

// ---------------- ishlar (galereya) ----------------
function vIsh() {
  const w = A.d.works.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  $('#app').innerHTML = `<div class="ahead"><h1>Qilingan ishlar</h1></div>
    <div class="card" style="margin-bottom:18px"><div class="two"><div class="field"><label for="wCat">Yo‘nalish</label><select id="wCat">${CATS.map((c) => `<option value="${c.id}">${esc(c.uz)}</option>`).join('')}</select></div>
      <div class="field"><label for="wCapUz">Izoh (ixtiyoriy)</label><input id="wCapUz" maxlength="80" placeholder="Masalan: kelin pricheskasi"></div></div>
      <label class="drop" id="drop" for="wFile"><b>Rasm yuklash</b><span>Rasmlarni tanlang yoki shu yerga tashlang. Bir nechta bo‘lishi mumkin.</span></label>
      <input type="file" id="wFile" accept="image/*" multiple hidden></div>
    ${w.length ? `<div class="gal">${w.map((x) => `<div class="gi"><img src="${x.img}" alt="${esc(tr(x.caption, 'uz') || catName(x.cat))}"><div><b>${esc(catName(x.cat))}</b><span>${esc(tr(x.caption, 'uz') || '—')}</span></div>
      <div class="acts"><button type="button" data-wedit="${esc(x.id)}">Tahrirlash</button><button type="button" class="del" data-wdel="${esc(x.id)}">O‘chirish</button></div></div>`).join('')}</div>`
      : '<div class="empty-box card">Hali rasm yo‘q. Yuklangan ishlar saytdagi “Ishlarimiz” bo‘limida chiqadi.</div>'}`;
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => upload([...e.dataTransfer.files]));
}
async function upload(files) {
  files = files.filter((f) => /^image\//.test(f.type)); if (!files.length) return;
  const cat = $('#wCat').value, cap = $('#wCapUz').value.trim(); let ok = 0;
  for (const f of files) {
    toast(`Yuklanmoqda: ${ok + 1} / ${files.length}`);
    try { const img = await shrinkImage(f, 1100, 0.8); await A.store.save('works', uid(), { img, cat, caption: { uz: cap, ru: '' }, at: Date.now() }); ok++; }
    catch (e) { fail(e); break; }
  }
  if (ok) toast(`${ok} ta rasm joylandi`);
}
function workForm(w) {
  openSheet(`<form id="workForm" data-id="${esc(w.id)}"><h2>Rasmni tahrirlash</h2><img src="${w.img}" alt="" style="max-height:220px;width:auto;border-radius:12px;margin-bottom:12px">
    <div class="field"><label for="weCat">Yo‘nalish</label><select id="weCat">${CATS.map((c) => `<option value="${c.id}" ${w.cat === c.id ? 'selected' : ''}>${esc(c.uz)}</option>`).join('')}</select></div>
    <div class="two"><div class="field"><label for="weUz">Izoh (o‘zbekcha)</label><input id="weUz" maxlength="80" value="${esc(tr(w.caption, 'uz'))}"></div><div class="field"><label for="weRu">Izoh (ruscha)</label><input id="weRu" maxlength="80" value="${esc(w.caption && w.caption.ru || '')}"></div></div>
    <div class="foot2"><div class="r"><button type="button" class="btn btn-ghost" data-act="close">Bekor</button><button class="btn" type="submit">Saqlash</button></div></div></form>`);
}

// ---------------- stilistlar ----------------
function vStilist() {
  $('#app').innerHTML = `<div class="ahead"><h1>Stilistlar</h1><button class="btn" data-act="newMaster">Yangi stilist</button></div>
    ${A.d.masters.length ? `<div class="list">${A.d.masters.map((m) => `<button type="button" class="row ${m.on === false ? 'off' : ''}" data-master="${esc(m.id)}"><span style="display:flex;gap:12px;align-items:center">
      <span class="ph-prev" style="width:46px;border-radius:23px 23px 8px 8px">${isImg(m.photo) ? `<img src="${m.photo}" alt="">` : `<b style="font:400 22px var(--serif);color:var(--berry)">${esc((m.name || '?').charAt(0))}</b>`}</span>
      <span><b>${esc(m.name)}</b><small>${esc(tr(m.role, 'uz'))} · ${(m.cats || []).map(catName).join(', ') || 'hamma yo‘nalish'}${m.on === false ? ' · yashirilgan' : ''}</small></span></span><span class="tag">Tahrirlash</span></button>`).join('')}</div>`
      : '<div class="empty-box card">Hali stilist qo‘shilmagan.</div>'}`;
}
function masterForm(m) {
  const n = !m; m = m || { id: uid(), name: '', role: { uz: '', ru: '' }, cats: [], photo: '', on: true };
  openSheet(`<form id="masterForm" data-id="${esc(m.id)}"><h2>${n ? 'Yangi stilist' : 'Stilistni tahrirlash'}</h2>
    <div style="display:flex;gap:16px;align-items:center;margin-bottom:12px"><div class="ph-prev" id="mPrev">${isImg(m.photo) ? `<img src="${m.photo}" alt="">` : '<span class="sub" style="margin:0">rasm yo‘q</span>'}</div>
      <div style="display:grid;gap:8px"><label class="btn btn-soft btn-sm" for="mFile">Rasm tanlash</label><input type="file" id="mFile" accept="image/*" hidden>${isImg(m.photo) ? '<button type="button" class="btn btn-ghost btn-sm" data-act="mNoPhoto">Rasmni olib tashlash</button>' : ''}</div></div>
    <input type="hidden" id="mPhoto" value="${esc(m.photo || '')}">
    <div class="field"><label for="mName">Ismi</label><input id="mName" required maxlength="40" value="${esc(m.name)}"></div>
    <div class="two"><div class="field"><label for="mUz">Lavozimi (o‘zbekcha)</label><input id="mUz" maxlength="60" value="${esc(tr(m.role, 'uz'))}" placeholder="Masalan: soch stilisti"></div><div class="field"><label for="mRu">Lavozimi (ruscha)</label><input id="mRu" maxlength="60" value="${esc(m.role && m.role.ru || '')}"></div></div>
    <div class="field"><label>Qaysi yo‘nalishlarda ishlaydi</label><p class="sub">Yozilishda mijozga faqat shu xizmatlar uchun taklif qilinadi.</p><div class="checks">${CATS.map((c) => `<label class="chk"><input type="checkbox" name="mCat" value="${c.id}" ${(m.cats || []).includes(c.id) ? 'checked' : ''}> ${esc(c.uz)}</label>`).join('')}</div></div>
    <label class="chk"><input type="checkbox" id="mOn" ${m.on !== false ? 'checked' : ''}> Saytda ko‘rinsin va yozilish qabul qilsin</label>
    <div class="foot2">${n ? '' : '<button type="button" class="btn btn-danger" data-act="delMaster">O‘chirish</button>'}<div class="r"><button type="button" class="btn btn-ghost" data-act="close">Bekor</button><button class="btn" type="submit">Saqlash</button></div></div></form>`);
}
async function saveMaster(f) {
  if (!$('#mName').value.trim()) return toast('Ismini yozing');
  const m = { name: $('#mName').value.trim(), role: { uz: $('#mUz').value.trim(), ru: $('#mRu').value.trim() }, cats: $$('input[name=mCat]:checked').map((i) => i.value), photo: $('#mPhoto').value, on: $('#mOn').checked };
  try { await A.store.save('masters', f.dataset.id, m); closeSheet(); toast('Stilist saqlandi'); } catch (e) { fail(e); }
}

// ---------------- salon ma’lumotlari ----------------
function vSalon() {
  const s = A.d.settings; const hrs = s.hours || []; const order = [1, 2, 3, 4, 5, 6, 0];
  $('#app').innerHTML = `<form id="salonForm"><div class="ahead"><h1>Salon ma’lumotlari</h1><button class="btn" type="submit">Saqlash</button></div>
    <div class="card" style="display:grid;gap:4px;margin-bottom:16px">
      <div class="field"><label for="zName">Salon nomi</label><input id="zName" required maxlength="40" value="${esc(s.name || '')}" placeholder="Saytda katta harflar bilan chiqadi"></div>
      <div class="two"><div class="field"><label for="zTagUz">Qisqa shior (o‘zbekcha)</label><input id="zTagUz" maxlength="60" value="${esc(tr(s.tagline, 'uz'))}" placeholder="Go‘zallik saloni"></div><div class="field"><label for="zTagRu">Qisqa shior (ruscha)</label><input id="zTagRu" maxlength="60" value="${esc(s.tagline && s.tagline.ru || '')}" placeholder="Салон красоты"></div></div>
      <div class="two"><div class="field"><label for="zAbUz">Salon haqida bir jumla (o‘zbekcha)</label><textarea id="zAbUz" maxlength="160">${esc(tr(s.about, 'uz'))}</textarea></div><div class="field"><label for="zAbRu">Salon haqida (ruscha)</label><textarea id="zAbRu" maxlength="160">${esc(s.about && s.about.ru || '')}</textarea></div></div>
    </div>
    <div class="card" style="display:grid;gap:4px;margin-bottom:16px"><h2 class="grp" style="margin:0 0 8px">Aloqa</h2>
      <div class="two"><div class="field"><label for="zAdUz">Manzil (o‘zbekcha)</label><input id="zAdUz" maxlength="120" value="${esc(tr(s.address, 'uz'))}"></div><div class="field"><label for="zAdRu">Manzil (ruscha)</label><input id="zAdRu" maxlength="120" value="${esc(s.address && s.address.ru || '')}"></div></div>
      <div class="two"><div class="field"><label for="zPhone">Telefon</label><input id="zPhone" type="tel" inputmode="tel" value="${esc(s.phone ? phoneFmt(s.phone) : '+998 ')}"></div><div class="field"><label for="zInsta">Instagram</label><input id="zInsta" maxlength="80" value="${esc(s.instagram || '')}" placeholder="@salon_nomi"></div></div>
      <div class="field"><label for="zMap">Xarita havolasi (Google yoki Yandex xarita)</label><input id="zMap" maxlength="400" value="${esc(s.mapUrl || '')}" placeholder="https://yandex.uz/maps/..."></div>
    </div>
    <div class="card" style="margin-bottom:16px"><h2 class="grp" style="margin:0 0 8px">Ish vaqti</h2><div class="hrs">${order.map((d) => { const h = hrs[d] || {}; return `<div class="hr"><span>${DAYS.uz[d]}</span>
      <input type="time" id="zO${d}" value="${esc(h.open || '09:00')}" aria-label="${DAYS.uz[d]} ochilish"><input type="time" id="zC${d}" value="${esc(h.close || '20:00')}" aria-label="${DAYS.uz[d]} yopilish">
      <label class="chk"><input type="checkbox" id="zX${d}" ${h.off ? 'checked' : ''}> Dam</label></div>`; }).join('')}</div>
      <div class="two" style="margin-top:14px"><div class="field"><label for="zStep">Yozilish vaqtlari oralig‘i</label><select id="zStep">${[15, 30, 60].map((m) => `<option value="${m}" ${Number(s.step || 30) === m ? 'selected' : ''}>har ${m} daqiqada</option>`).join('')}</select></div>
      <div class="field"><label for="zHor">Necha kun oldinga yozilish mumkin</label><select id="zHor">${[7, 14, 30].map((m) => `<option value="${m}" ${Number(s.horizon || 14) === m ? 'selected' : ''}>${m} kun</option>`).join('')}</select></div></div></div>
    <button class="btn" type="submit">Saqlash</button>
    ${A.store.mode === 'demo' ? '<button type="button" class="btn btn-ghost" data-act="reset" style="margin-left:8px">Namuna ma’lumotlarni tiklash</button>' : ''}</form>`;
}
async function saveSalon() {
  const name = $('#zName').value.trim(); if (!name) return toast('Salon nomini yozing');
  const pd = phoneDigits($('#zPhone').value); if (pd.length && pd.length !== 9) return toast('Telefonni to‘liq yozing: +998 90 123 45 67');
  const map = $('#zMap').value.trim(); if (map && !/^https:\/\//i.test(map)) return toast('Xarita havolasi https:// bilan boshlansin');
  const hours = []; for (let d = 0; d < 7; d++) hours[d] = { open: $('#zO' + d).value || '09:00', close: $('#zC' + d).value || '20:00', off: $('#zX' + d).checked };
  if (hours.some((h) => !h.off && toMin(h.close) <= toMin(h.open))) return toast('Yopilish vaqti ochilishdan keyin bo‘lsin');
  const s = { name, tagline: { uz: $('#zTagUz').value.trim(), ru: $('#zTagRu').value.trim() }, about: { uz: $('#zAbUz').value.trim(), ru: $('#zAbRu').value.trim() },
    address: { uz: $('#zAdUz').value.trim(), ru: $('#zAdRu').value.trim() }, phone: pd.length === 9 ? '+998' + pd : '', instagram: $('#zInsta').value.trim(), mapUrl: map,
    hours, step: Number($('#zStep').value), horizon: Number($('#zHor').value) };
  try { await A.store.saveSettings(s); toast('Saqlandi — saytda yangilandi'); } catch (e) { fail(e); }
}

// ---------------- oyna ----------------
function openSheet(html) { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); const f = d.querySelector('input:not([type=hidden]):not([type=checkbox]), select'); if (f && matchMedia('(hover: hover)').matches) f.focus(); }
function closeSheet() { const d = $('#sheet'); if (d.open) d.close(); }
$('#sheet').addEventListener('close', () => { if (A.user && A.owner) render(); });

// ---------------- hodisalar ----------------
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button, a'); if (!el) return; const d = el.dataset;
  if (d.tab) { A.tab = d.tab; render(); scrollTo(0, 0); return; }
  if (d.bf) { A.bf = d.bf; vBron(); return; }
  if (d.st) { try { await A.store.setStatus(d.id, d.st); toast(d.st === 'tasdiq' ? 'Tasdiqlandi' : d.st === 'bekor' ? 'Bekor qilindi — vaqt bo‘shadi' : d.st === 'bajarildi' ? 'Bajarildi' : 'Tiklandi'); } catch (x) { fail(x); } return; }
  if (d.svc) return svcForm(svcById(d.svc));
  if (d.offer) return offerForm(A.d.offers.find((o) => o.id === d.offer));
  if (d.master) return masterForm(A.d.masters.find((m) => m.id === d.master));
  if (d.wedit) return workForm(A.d.works.find((w) => w.id === d.wedit));
  if (d.trend) return trendForm((A.d.settings.trends || []).find((x) => x.id === d.trend));
  if (d.sug) { const c = (A.sug || [])[Number(d.sug)]; if (c) trendForm(null, c.svcIds); return; }
  if ('thair' in d) { $$('[data-thair]').forEach((b) => b.classList.toggle('on', b === el)); $('#tHair').value = d.thair; return; }
  if (d.wdel) { if (confirmIn(el, 'Rasm o‘chirilsinmi?')) { try { await A.store.remove('works', d.wdel); toast('Rasm o‘chirildi'); } catch (x) { fail(x); } } return; }
  if (d.sw) { $$('.swp button').forEach((b) => b.classList.toggle('on', b === el)); $('#sColor').value = d.sw; return; }
  const act = d.act; if (!act) return;
  if (act === 'signup' || act === 'signin') { e.preventDefault(); A.signup = act === 'signup'; A.err = ''; return renderLogin(); }
  if (act === 'logout') { await A.store.signOut(); return; }
  if (act === 'close') return closeSheet();
  if (act === 'newSvc') return svcForm(null);
  if (act === 'newOffer') return offerForm(null);
  if (act === 'newMaster') return masterForm(null);
  if (act === 'newTrend') return trendForm(null);
  if (act === 'recalc') { try { await saveTrends(A.d.settings.trends || []); toast('Foizlar yangilandi'); } catch (x) { fail(x); } return; }
  if (act === 'delTrend') { if (!confirmIn(el, 'Rostdan o‘chirilsinmi?')) return; try { await saveTrends((A.d.settings.trends || []).filter((x) => x.id !== el.closest('form').dataset.id)); closeSheet(); toast('Trend o‘chirildi'); } catch (x) { fail(x); } return; }
  if (act === 'mNoPhoto') { $('#mPhoto').value = ''; $('#mPrev').innerHTML = '<span class="sub" style="margin:0">rasm yo‘q</span>'; el.remove(); return; }
  const del = { delSvc: ['services', 'Xizmat o‘chirildi'], delOffer: ['offers', 'Taklif o‘chirildi'], delMaster: ['masters', 'Stilist o‘chirildi'] }[act];
  if (del) { if (!confirmIn(el, 'Rostdan o‘chirilsinmi?')) return; try { await A.store.remove(del[0], el.closest('form').dataset.id); closeSheet(); toast(del[1]); } catch (x) { fail(x); } return; }
  if (act === 'starter') { el.disabled = true; try { await A.store.seedStarter(); toast('Namuna qo‘shildi — endi salon nomini kiriting'); A.tab = 'salon'; render(); } catch (x) { el.disabled = false; fail(x); } return; }
  if (act === 'reset') { if (!confirmIn(el, 'Hammasi namuna holatiga qaytsinmi?')) return; await A.store.reset(); toast('Namuna ma’lumotlar tiklandi'); }
});
// Ikki marta bosib tasdiqlash (brauzer oynasisiz)
function confirmIn(el, msg) {
  if (el.dataset.armed) return true;
  el.dataset.armed = '1'; const old = el.textContent; el.textContent = 'Yana bosing: ' + msg.replace(/\?$/, '');
  setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = old; } }, 3500); return false;
}
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'loginForm') doLogin(); else if (f.id === 'svcForm') saveSvc(f); else if (f.id === 'offerForm') saveOffer(f);
  else if (f.id === 'masterForm') saveMaster(f); else if (f.id === 'salonForm') saveSalon();
  else if (f.id === 'trendForm') saveTrend(f);
  else if (f.id === 'modelForm') A.store.saveSettings({ model: { hero3d: $('#mdHero').checked, style: $('#mdStyle').value, slide: Number($('#mdSlide').value) } }).then(() => toast('Saqlandi — saytda yangilandi'), fail);
  else if (f.id === 'workForm') { const w = A.d.works.find((x) => x.id === f.dataset.id); A.store.save('works', w.id, { ...w, cat: $('#weCat').value, caption: { uz: $('#weUz').value.trim(), ru: $('#weRu').value.trim() } }).then(() => { closeSheet(); toast('Saqlandi'); }, fail); }
});
document.addEventListener('change', async (e) => {
  const id = e.target.id;
  if (id === 'sLook') lookExtra({});
  if (id === 'wFile') { await upload([...e.target.files]); e.target.value = ''; }
  if (id === 'mFile' && e.target.files[0]) { try { const img = await shrinkImage(e.target.files[0], 700, 0.82); $('#mPhoto').value = img; $('#mPrev').innerHTML = `<img src="${img}" alt="">`; } catch (x) { fail(x); } }
  if (e.target.name === 'oSvc') offerCalc();
});
document.addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'sPrice' || id === 'oPrice') { const v = String(e.target.value).replace(/\D/g, ''); e.target.value = v ? money(v) : ''; if (id === 'oPrice') offerCalc(); }
  if (id === 'zPhone') e.target.value = phoneFmt(e.target.value);
});

// ---------------- ishga tushirish ----------------
let beep = null;
function ding() { try { beep = beep || new (window.AudioContext || window.webkitAudioContext)(); const o = beep.createOscillator(), g = beep.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.12, beep.currentTime); g.gain.exponentialRampToValueAtTime(0.001, beep.currentTime + 0.6); o.connect(g).connect(beep.destination); o.start(); o.stop(beep.currentTime + 0.6); } catch (e) {} }
getStore().then((st) => {
  A.store = st; if (st.mode === 'demo') $('#demo').hidden = false;
  let unB = null, unP = null;
  st.onAuth((u, own) => {
    A.user = u; A.owner = own; if (unB) { unB(); unB = null; } if (unP) { unP(); unP = null; }
    if (u && own) {
      unP = st.onPublic((d) => { A.d = { settings: d.settings || {}, services: d.services || [], masters: d.masters || [], offers: d.offers || [], works: d.works || [] }; if (!$('#sheet').open && A.tab !== 'salon') render(); else renderTabs(); });
      // kirishda bir marta: trend foizlarini bronlar bo‘yicha yangilash
      setTimeout(() => { const tl = A.d.settings.trends || []; if (!tl.length) return; const fresh = trendStats(A.bookings, tl); if (fresh.some((x, i) => Math.abs((x.pct || 0) - (tl[i].pct || 0)) >= 1)) saveTrends(tl).catch(() => {}); }, 4000);
      unB = st.onBookings((list) => {
        const ids = new Set(list.map((b) => b.id));
        if (A.seen) { const fresh = list.filter((b) => !A.seen.has(b.id) && b.status === 'yangi'); if (fresh.length) { toast(`Yangi bron: ${fresh[0].name}, ${dateText(fresh[0].date, 'uz', false)} ${fresh[0].time}`); ding(); } }
        A.seen = ids; A.bookings = list; if (A.tab === 'bron' && !$('#sheet').open) vBron(); renderTabs();
      });
    }
    render();
  });
}).catch(() => { $('#app').innerHTML = '<div class="empty-box card">Ulanib bo‘lmadi. Internetni tekshirib, sahifani yangilang.</div>'; });
