// Ikki til: o‘zbekcha (lotin) va ruscha
export const CATS = [
  { id: 'soch', uz: 'Soch', ru: 'Волосы' },
  { id: 'tirnoq', uz: 'Tirnoq', ru: 'Ногти' },
  { id: 'yuz', uz: 'Yuz parvarishi', ru: 'Уход за лицом' },
  { id: 'qosh', uz: 'Qosh va kiprik', ru: 'Брови и ресницы' },
  { id: 'makiyaj', uz: 'Makiyaj', ru: 'Макияж' },
  { id: 'spa', uz: 'Massaj va spa', ru: 'Массаж и спа' },
  { id: 'boshqa', uz: 'Boshqa', ru: 'Другое' },
];

export const DAYS = {
  uz: ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'],
  ru: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
};
export const DAYS_SHORT = {
  uz: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
};
export const MONTHS = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};

export const T = {
  uz: {
    navServices: 'Xizmatlar', navTeam: 'Stilistlar', navWorks: 'Ishlarimiz', navContact: 'Aloqa',
    book: 'Yozilish', bookOnline: 'Onlayn yozilish', call: 'Qo‘ng‘iroq qilish',
    openToday: 'Bugun ochiq', closedToday: 'Bugun dam olish kuni', openNow: 'Hozir ochiq', closedNow: 'Hozir yopiq',
    servicesTitle: 'Xizmatlar va narxlar', all: 'Hammasi', sum: 'so‘m', from: 'dan', min: 'daq', hour: 'soat',
    bookThis: 'Yozilish', noServices: 'Xizmatlar hali qo‘shilmagan.',
    teamTitle: 'Stilistlarimiz', worksTitle: 'Ishlarimiz',
    bookTitle: 'Onlayn yozilish', bookLead: 'Xizmat, stilist va qulay vaqtni tanlang. Administrator qo‘ng‘iroq qilib tasdiqlaydi.',
    stService: 'Xizmat', stMaster: 'Stilist', stDay: 'Kun', stTime: 'Vaqt', stYou: 'Ma’lumotlaringiz',
    pickService: 'Xizmatni tanlang', anyMaster: 'Farqi yo‘q', anyMasterSub: 'bo‘sh stilist',
    pickDayFirst: 'Avval kunni tanlang', noSlots: 'Bu kunda bo‘sh vaqt qolmagan. Boshqa kunni tanlang.',
    closed: 'dam', today: 'Bugun', tomorrow: 'Ertaga',
    name: 'Ismingiz', phone: 'Telefon raqamingiz', note: 'Izoh (ixtiyoriy)', notePh: 'Masalan: soch uzunligi, istaklar',
    send: 'Yozilishni yuborish', sending: 'Yuborilmoqda…',
    summary: 'Sizning yozilishingiz', price: 'Narxi', duration: 'Davomiyligi', notChosen: 'tanlanmagan',
    errService: 'Xizmatni tanlang', errDay: 'Kunni tanlang', errTime: 'Vaqtni tanlang', errName: 'Ismingizni yozing',
    errPhone: 'Telefon raqamini to‘liq yozing: +998 90 123 45 67', errTaken: 'Bu vaqtni hozirgina boshqa mijoz band qildi. Boshqa vaqtni tanlang.',
    errSend: 'Yuborib bo‘lmadi. Internetni tekshirib, qaytadan urinib ko‘ring.',
    okTitle: 'Rahmat, yozilishingiz qabul qilindi!', okText: 'Administrator tez orada qo‘ng‘iroq qilib vaqtni tasdiqlaydi.',
    again: 'Yana yozilish',
    contactTitle: 'Bizni toping', address: 'Manzil', hours: 'Ish vaqti', dayOff: 'Dam olish kuni',
    openMap: 'Xaritada ochish', instagram: 'Instagram', telegram: 'Telegram', phoneL: 'Telefon',
    demo: 'Sayt sinov rejimida: yozilishlar hali salonga yetib bormaydi.',
    loading: 'Yuklanmoqda…', admin: 'Admin',
    trendsTitle: 'Hozir ko‘p tanlanayotgan obrazlar', trendsLead: 'Mijozlarimiz eng ko‘p yozilayotgan obrazlar. Bosing — model shu obrazga kiradi.',
    trendPct: 'mijozlarning {p}% tanladi', trendTry: 'Modelda ko‘rish', trendPick: 'Shu obrazni tanlash', trendNow: 'Trend',
    weekly: 'Bu oy ko‘p tanlanmoqda', modelLoading: '3D model yuklanmoqda…', rotateHint: 'Barmoq bilan aylantiring',
    styleT: 'Soch turmagi', hairT: 'Soch rangi', skinT: 'Teri rangi', nailsT: 'Tirnoq', reset: 'Asl holiga',
    makeLook: 'Obrazingizni yarating', credit: '3D modellar: Microsoft Rocketbox (MIT)',
    offersTitle: 'Takliflar', offerPick: 'Tanlash', offerPicked: 'Tanlandi', until: 'gacha', saveX: 'tejaysiz',
    catalogTitle: 'Narxlar katalogi', catalogLead: 'Xizmatlarni belgilang: jami narx va vaqt o‘zi hisoblanadi, ko‘rinish esa modelda chiqadi.',
    choose: 'Tanlash', chosen: 'Tanlandi', calcTitle: 'Sizning obrazingiz', calcEmpty: 'Xizmatlarni belgilang — natija shu yerda ko‘rinadi.',
    totalTime: 'Jami vaqt', subtotal: 'Xizmatlar', discount: 'Taklif chegirmasi', total: 'Jami', goBook: 'Shu xizmatlarga yozilish',
    tryColor: 'Rangni sinab ko‘ring', modelNote: 'Modeldagi ko‘rinish taxminiy: natija sizning yuzingiz va istagingizga moslab qilinadi.',
    servicesN: 'ta xizmat', addMore: 'Xizmat qo‘shish', remove: 'Olib tashlash', close: 'Yopish', prev: 'Oldingi', next: 'Keyingi',
    seeModel: 'Ko‘rinish', noneChosen: 'Hali xizmat tanlanmagan', look: 'Obraz', pickFromList: 'Ro‘yxatdan xizmat tanlang',
  },
  ru: {
    navServices: 'Услуги', navTeam: 'Стилисты', navWorks: 'Наши работы', navContact: 'Контакты',
    book: 'Записаться', bookOnline: 'Онлайн-запись', call: 'Позвонить',
    openToday: 'Сегодня открыто', closedToday: 'Сегодня выходной', openNow: 'Сейчас открыто', closedNow: 'Сейчас закрыто',
    servicesTitle: 'Услуги и цены', all: 'Все', sum: 'сум', from: 'от', min: 'мин', hour: 'ч',
    bookThis: 'Записаться', noServices: 'Услуги пока не добавлены.',
    teamTitle: 'Наши стилисты', worksTitle: 'Наши работы',
    bookTitle: 'Онлайн-запись', bookLead: 'Выберите услугу, стилиста и удобное время. Администратор перезвонит для подтверждения.',
    stService: 'Услуга', stMaster: 'Стилист', stDay: 'День', stTime: 'Время', stYou: 'Ваши данные',
    pickService: 'Выберите услугу', anyMaster: 'Любой', anyMasterSub: 'свободный стилист',
    pickDayFirst: 'Сначала выберите день', noSlots: 'На этот день свободного времени нет. Выберите другой день.',
    closed: 'вых', today: 'Сегодня', tomorrow: 'Завтра',
    name: 'Ваше имя', phone: 'Номер телефона', note: 'Комментарий (необязательно)', notePh: 'Например: длина волос, пожелания',
    send: 'Отправить запись', sending: 'Отправляем…',
    summary: 'Ваша запись', price: 'Цена', duration: 'Длительность', notChosen: 'не выбрано',
    errService: 'Выберите услугу', errDay: 'Выберите день', errTime: 'Выберите время', errName: 'Напишите ваше имя',
    errPhone: 'Введите номер полностью: +998 90 123 45 67', errTaken: 'Это время только что занял другой клиент. Выберите другое время.',
    errSend: 'Не удалось отправить. Проверьте интернет и попробуйте ещё раз.',
    okTitle: 'Спасибо, вы записаны!', okText: 'Администратор скоро позвонит и подтвердит время.',
    again: 'Записаться ещё',
    contactTitle: 'Как нас найти', address: 'Адрес', hours: 'Часы работы', dayOff: 'Выходной',
    openMap: 'Открыть на карте', instagram: 'Instagram', telegram: 'Telegram', phoneL: 'Телефон',
    demo: 'Сайт в тестовом режиме: записи пока не доходят до салона.',
    loading: 'Загрузка…', admin: 'Админ',
    trendsTitle: 'Самые популярные образы сейчас', trendsLead: 'На эти образы клиенты записываются чаще всего. Нажмите — модель примерит образ.',
    trendPct: 'выбрали {p}% клиентов', trendTry: 'Показать на модели', trendPick: 'Выбрать этот образ', trendNow: 'Тренд',
    weekly: 'Популярно в этом месяце', modelLoading: 'Загружаем 3D-модель…', rotateHint: 'Поверните пальцем',
    styleT: 'Причёска', hairT: 'Цвет волос', skinT: 'Тон кожи', nailsT: 'Ногти', reset: 'Сбросить',
    makeLook: 'Создайте свой образ', credit: '3D-модели: Microsoft Rocketbox (MIT)',
    offersTitle: 'Предложения', offerPick: 'Выбрать', offerPicked: 'Выбрано', until: 'до', saveX: 'экономия',
    catalogTitle: 'Каталог цен', catalogLead: 'Отметьте услуги: итоговая цена и время посчитаются сами, а результат появится на модели.',
    choose: 'Выбрать', chosen: 'Выбрано', calcTitle: 'Ваш образ', calcEmpty: 'Отметьте услуги — результат появится здесь.',
    totalTime: 'Общее время', subtotal: 'Услуги', discount: 'Скидка по предложению', total: 'Итого', goBook: 'Записаться на эти услуги',
    tryColor: 'Примерьте цвет', modelNote: 'Образ на модели примерный: результат подбирается под ваше лицо и пожелания.',
    servicesN: 'услуг', addMore: 'Добавить услугу', remove: 'Убрать', close: 'Закрыть', prev: 'Назад', next: 'Вперёд',
    seeModel: 'Образ', noneChosen: 'Услуги пока не выбраны', look: 'Образ', pickFromList: 'Выберите услугу из списка',
  },
};

export const getLang = () => {
  try { const l = localStorage.getItem('salon-lang'); if (l === 'uz' || l === 'ru') return l; } catch (e) {}
  return (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'uz';
};
export const setLangStore = (l) => { try { localStorage.setItem('salon-lang', l); } catch (e) {} };
// Ikki tilli maydondan kerakli tilni olish (ruschasi bo‘sh bo‘lsa — o‘zbekchasi)
export const tr = (v, lang) => (v && typeof v === 'object' ? (v[lang] || v.uz || v.ru || '') : (v || ''));
