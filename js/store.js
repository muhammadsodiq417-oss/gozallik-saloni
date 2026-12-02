// Ma’lumot qatlami: Firebase (haqiqiy) yoki DEMO (shu brauzerda, localStorage)
import { FIREBASE_CONFIG } from './config.js';
import { uid, dkey, addDays, trendStats } from './util.js';

const KEY = 'salon-demo-v2';
const PUBLIC = ['services', 'masters', 'offers', 'works'];

// ---------------- Namuna ma’lumot (faqat DEMO rejim uchun) ----------------
const H = (open, close, off = false) => ({ open, close, off });
export function demoSeed() {
  const s = (cat, uz, ru, price, dur, look, extra = {}) => ({ id: uid(), cat, name: { uz, ru }, price, dur, on: true, look: look || null, ...extra });
  const services = [
    s('soch', 'Ayollar soch turmagi', 'Женская стрижка', 120000, 60, { type: 'hairstyle', value: 'bob' }),
    s('soch', 'Soch bo‘yash (bir rang)', 'Окрашивание в один тон', 350000, 120, { type: 'hair', color: '#7a3b2a' }, { from: true }),
    s('soch', 'Pricheska (to‘y, bayram)', 'Вечерняя причёска', 250000, 90, { type: 'hairstyle', value: 'updo' }),
    s('soch', 'Soch yotqizish (ukladka)', 'Укладка', 90000, 45, { type: 'hairstyle', value: 'waves' }),
    s('tirnoq', 'Manikyur + gel-lak', 'Маникюр + гель-лак', 110000, 90, { type: 'nails', color: '#b0123f' }),
    s('tirnoq', 'Pedikyur', 'Педикюр', 150000, 90, null),
    s('yuz', 'Yuzni tozalash', 'Чистка лица', 220000, 75, { type: 'skin', color: '#ffd9cf' }),
    s('yuz', 'Namlantiruvchi niqob', 'Увлажняющая маска', 120000, 40, { type: 'skin', color: '#ffe3da' }),
    s('qosh', 'Qosh shakli va bo‘yash', 'Коррекция и окрашивание бровей', 70000, 40, { type: 'brows', color: '#3b2418' }),
    s('qosh', 'Kiprik o‘stirish (klassika)', 'Наращивание ресниц (классика)', 200000, 120, { type: 'lashes', color: '#1a1214' }),
    s('makiyaj', 'Kunduzgi makiyaj', 'Дневной макияж', 180000, 60, { type: 'eyes', color: '#c99a86' }),
    s('makiyaj', 'Kechki makiyaj', 'Вечерний макияж', 280000, 90, { type: 'eyes', color: '#7d4a63' }),
    s('makiyaj', 'Lab bo‘yog‘i (lab makiyaji)', 'Макияж губ', 60000, 20, { type: 'lips', color: '#b3264b' }),
    s('makiyaj', 'Upa-rumyana (konturing)', 'Скульптурирование и румяна', 80000, 30, { type: 'blush', color: '#ee8f9b' }),
    s('spa', 'Yuz va bo‘yin massaji', 'Массаж лица и шеи', 130000, 45, { type: 'skin', color: '#ffe0d6' }),
  ];
  const id = (i) => services[i].id;
  // namuna trendlar va o‘tgan bronlar (faqat DEMO — foizlar shu bronlardan hisoblanadi)
  const trends = [
    { id: uid(), title: { uz: 'Kechki obraz', ru: 'Вечерний образ' }, svcIds: [id(11), id(2), id(12)], hairstyle: 'updo', hair: '', skinTone: '', on: true },
    { id: uid(), title: { uz: 'Tabiiy nafosat', ru: 'Естественная красота' }, svcIds: [id(10), id(3), id(8)], hairstyle: 'waves', hair: '#a87a52', skinTone: '', on: true },
    { id: uid(), title: { uz: 'Yorqin nigoh', ru: 'Выразительный взгляд' }, svcIds: [id(9), id(8), id(13)], hairstyle: 'long', hair: '', skinTone: '', on: true },
    { id: uid(), title: { uz: 'Yangi rang', ru: 'Новый цвет' }, svcIds: [id(1), id(0)], hairstyle: 'bob', hair: '#6b2236', skinTone: '', on: true },
  ];
  const combos = [[11, 2, 12], [11, 2, 12], [11, 2, 12, 4], [10, 3, 8], [10, 3, 8], [9, 8, 13], [9, 8], [1, 0], [4], [6], [5], [9, 8, 13], [11, 12], [10, 3, 8, 4], [1, 0, 3]];
  const names = ['Malika', 'Nilufar', 'Zebo', 'Kamola', 'Dildora', 'Sabina', 'Feruza', 'Gulnoza', 'Shahlo', 'Mohira'];
  const bookings = []; let k = 0;
  for (let d = 2; d <= 40; d += 1) {
    const c = combos[(d * 7) % combos.length]; if (d % 3 === 0) continue;
    const list = c.map((i) => services[i]); const bid = uid();
    bookings.push({ id: bid, svcIds: list.map((x) => x.id), items: list.map((x) => ({ id: x.id, name: x.name.uz, price: x.price })), master: '', masterName: '',
      date: dkey(addDays(new Date(), -d)), time: ['10:00', '12:30', '15:00', '17:30'][d % 4], dur: list.reduce((a, x) => a + x.dur, 0), sub: 0, disc: 0,
      total: list.reduce((a, x) => a + x.price, 0), name: names[k++ % names.length], phone: '+998900000000', note: '', look: '', lang: 'uz', status: 'bajarildi', at: Date.now() - d * 864e5 });
  }
  return {
    settings: {
      name: 'Nafosat', tagline: { uz: 'Go‘zallik saloni', ru: 'Салон красоты' },
      about: { uz: 'Soch, tirnoq, yuz parvarishi va makiyaj — bir joyda, bir tashrifda.', ru: 'Волосы, ногти, уход за лицом и макияж — в одном месте, за один визит.' },
      address: { uz: 'Farg‘ona shahri', ru: 'г. Фергана' }, phone: '', instagram: '', mapUrl: '',
      hours: [H('10:00', '18:00', true), H('09:00', '20:00'), H('09:00', '20:00'), H('09:00', '20:00'), H('09:00', '20:00'), H('09:00', '20:00'), H('10:00', '19:00')],
      step: 30, horizon: 14,
      model: { hero3d: true, style: 'long', slide: 6 },
      trends: trendStats(bookings, trends),
    },
    services,
    masters: [
      { id: uid(), name: 'Dilnoza', role: { uz: 'Soch stilisti', ru: 'Стилист по волосам' }, cats: ['soch'], on: true, photo: '' },
      { id: uid(), name: 'Madina', role: { uz: 'Makiyaj va qosh stilisti', ru: 'Визажист, бровист' }, cats: ['makiyaj', 'qosh', 'yuz'], on: true, photo: '' },
      { id: uid(), name: 'Sevara', role: { uz: 'Tirnoq stilisti', ru: 'Мастер ногтевого сервиса' }, cats: ['tirnoq', 'spa'], on: true, photo: '' },
    ],
    offers: [
      { id: uid(), title: { uz: 'Kelin obrazi', ru: 'Образ невесты' }, text: { uz: 'Pricheska, kechki makiyaj va manikyur bitta tashrifda.', ru: 'Причёска, вечерний макияж и маникюр за один визит.' }, svcIds: [id(2), id(11), id(4)], price: 560000, until: dkey(addDays(new Date(), 30)), on: true },
      { id: uid(), title: { uz: 'Nigoh', ru: 'Выразительный взгляд' }, text: { uz: 'Qosh shakli va kiprik o‘stirish birga — arzonroq.', ru: 'Брови и наращивание ресниц вместе — выгоднее.' }, svcIds: [id(8), id(9)], price: 235000, until: '', on: true },
    ],
    works: [], bookings, busy: [],
  };
}

// Bo‘sh Firebase bazasi uchun boshlang‘ich namuna: xizmatlar, trendlar, ish vaqti, takliflar (o‘chiq).
// Salon nomi va stilistlarni admin o‘zi kiritadi; soxta bronlar qo‘shilmaydi.
export function starterData() {
  const d = demoSeed();
  const { name, ...settings } = d.settings;
  settings.trends = (settings.trends || []).map(({ count, total, ...t }) => ({ ...t, pct: 0 }));
  return { settings, services: d.services, offers: d.offers.map((o) => ({ ...o, on: false })) };
}

// ---------------- DEMO ----------------
function demoStore() {
  let state, canStore = true;
  try { localStorage.setItem(KEY + '-t', '1'); localStorage.removeItem(KEY + '-t'); } catch (e) { canStore = false; } // xotira yopiq bo‘lsa — faqat shu sahifada
  try { state = canStore ? JSON.parse(localStorage.getItem(KEY) || 'null') : null; } catch (e) { state = null; }
  if (!state || !state.settings) { state = demoSeed(); persist(); }
  const L = { pub: new Set(), busy: new Set(), book: new Set(), auth: new Set() };
  function persist() {
    if (!canStore) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { throw new Error('Brauzer xotirasi to‘ldi: rasmlar juda ko‘p. Bir nechtasini o‘chiring.'); }
  }
  const pub = () => ({ settings: state.settings, services: state.services, masters: state.masters, offers: state.offers, works: state.works });
  const emit = () => { L.pub.forEach((f) => f(pub())); L.busy.forEach((f) => f(state.busy)); L.book.forEach((f) => f(state.bookings)); };
  addEventListener('storage', (e) => { if (e.key !== KEY) return; try { state = JSON.parse(e.newValue) || demoSeed(); } catch (x) {} emit(); });
  const commit = () => { persist(); emit(); };
  return {
    mode: 'demo',
    onPublic(cb) { L.pub.add(cb); cb(pub()); return () => L.pub.delete(cb); },
    onBusy(from, cb) { L.busy.add(cb); cb(state.busy); return () => L.busy.delete(cb); },
    async book(b) {
      const id = uid();
      state.bookings.push({ ...b, id, status: 'yangi', at: Date.now() });
      state.busy.push({ id, date: b.date, time: b.time, dur: b.dur, master: b.master || '' });
      commit(); return id;
    },
    // admin
    onAuth(cb) { cb({ email: 'demo' }, true); return () => {}; },
    async ownerExists() { return true; }, async signIn() {}, async signUp() {}, async signOut() {},
    onBookings(cb) { L.book.add(cb); cb(state.bookings); return () => L.book.delete(cb); },
    async setStatus(id, st) {
      const b = state.bookings.find((x) => x.id === id); if (!b) return;
      b.status = st; state.busy = state.busy.filter((x) => x.id !== id);
      if (st !== 'bekor') state.busy.push({ id, date: b.date, time: b.time, dur: b.dur, master: b.master || '' });
      commit();
    },
    async saveSettings(s) { state.settings = { ...state.settings, ...s }; commit(); },
    async save(col, id, data) {
      const arr = state[col]; const i = arr.findIndex((x) => x.id === id);
      const prev = i >= 0 ? arr[i] : null;
      if (i >= 0) arr[i] = { ...data, id }; else arr.push({ ...data, id });
      try { commit(); } catch (e) { if (i >= 0) arr[i] = prev; else arr.pop(); throw e; }
    },
    async remove(col, id) { state[col] = state[col].filter((x) => x.id !== id); commit(); },
    async reset() { state = demoSeed(); commit(); },
  };
}

// ---------------- FIREBASE ----------------
const V = '10.12.2';
async function fbStore(cfg) {
  const [{ initializeApp }, F, A] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
  ]);
  const app = initializeApp(cfg);
  const db = F.getFirestore(app);
  const auth = A.getAuth(app);
  const strip = (o) => JSON.parse(JSON.stringify(o)); // undefined maydonlarni olib tashlash
  const docs = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  let ownerUid = null;
  return {
    mode: 'fb',
    onPublic(cb) {
      const st = { settings: null, services: [], masters: [], offers: [], works: [] }; const ready = new Set();
      const fire = () => { if (ready.size >= 5) cb({ ...st, settings: st.settings || {} }); };
      const un = [F.onSnapshot(F.doc(db, 'settings', 'main'), (s) => { st.settings = s.exists() ? s.data() : {}; ready.add('settings'); fire(); }, () => { ready.add('settings'); fire(); })];
      PUBLIC.forEach((c) => un.push(F.onSnapshot(F.collection(db, c), (s) => { st[c] = docs(s); ready.add(c); fire(); }, () => { ready.add(c); fire(); })));
      return () => un.forEach((f) => f());
    },
    onBusy(from, cb) { return F.onSnapshot(F.query(F.collection(db, 'busy'), F.where('date', '>=', from)), (s) => cb(docs(s)), () => cb([])); },
    async book(b) {
      const id = uid(); const batch = F.writeBatch(db);
      batch.set(F.doc(db, 'bookings', id), strip({ ...b, status: 'yangi' }));
      batch.set(F.doc(db, 'busy', id), { date: b.date, time: b.time, dur: b.dur, master: b.master || '' });
      await batch.commit(); return id;
    },
    onAuth(cb) {
      return A.onAuthStateChanged(auth, async (u) => {
        if (!u) return cb(null, false);
        try { const o = await F.getDoc(F.doc(db, 'meta', 'owner')); ownerUid = o.exists() ? o.data().uid : null; } catch (e) { ownerUid = null; }
        cb(u, ownerUid === u.uid);
      });
    },
    async ownerExists() { try { return (await F.getDoc(F.doc(db, 'meta', 'owner'))).exists(); } catch (e) { return true; } },
    async signIn(email, pw) { await A.signInWithEmailAndPassword(auth, email, pw); },
    async signUp(email, pw) {
      const c = await A.createUserWithEmailAndPassword(auth, email, pw);
      await F.setDoc(F.doc(db, 'meta', 'owner'), { uid: c.user.uid, at: Date.now() });
      ownerUid = c.user.uid;
    },
    async signOut() { await A.signOut(auth); },
    onBookings(cb) {
      const from = dkey(addDays(new Date(), -90));
      return F.onSnapshot(F.query(F.collection(db, 'bookings'), F.where('date', '>=', from)), (s) => cb(docs(s)), () => cb([]));
    },
    async setStatus(id, st) {
      const ref = F.doc(db, 'bookings', id); const b = (await F.getDoc(ref)).data(); if (!b) return;
      const batch = F.writeBatch(db); batch.update(ref, { status: st });
      if (st === 'bekor') batch.delete(F.doc(db, 'busy', id));
      else batch.set(F.doc(db, 'busy', id), { date: b.date, time: b.time, dur: b.dur, master: b.master || '' });
      await batch.commit();
    },
    async saveSettings(s) { await F.setDoc(F.doc(db, 'settings', 'main'), strip(s), { merge: true }); },
    async save(col, id, data) { const d = strip({ ...data }); delete d.id; await F.setDoc(F.doc(db, col, id), d); },
    async remove(col, id) { await F.deleteDoc(F.doc(db, col, id)); },
    async seedStarter() {
      // alohida yozuvlar: qoidalardagi get()/exists() chegarasi (batchda 20 ta) oshib ketmasin
      const s = starterData();
      const jobs = [];
      [['services', s.services], ['offers', s.offers]].forEach(([c, list]) => list.forEach((x) => { const d = strip(x); delete d.id; jobs.push(F.setDoc(F.doc(db, c, x.id), d)); }));
      await Promise.all(jobs);
      await F.setDoc(F.doc(db, 'settings', 'main'), strip(s.settings), { merge: true });
    },
  };
}

let storeP = null;
export function getStore() {
  if (!storeP) storeP = (FIREBASE_CONFIG ? fbStore(FIREBASE_CONFIG) : Promise.resolve(demoStore()));
  return storeP;
}
