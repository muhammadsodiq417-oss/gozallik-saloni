# Go‘zallik saloni sayti va admin panel

O‘zbek va rus tilidagi sayt. Ichida:
- narxlar katalogi: xizmatlar yo‘nalishlar bo‘yicha guruhlangan, mijoz bir nechtasini belgilaydi;
- jami narx, vaqt va taklif chegirmasini avtomatik hisoblovchi kalkulyator;
- realistik 3D model (aylantiriladi): tanlangan xizmat natijasi (lab, ko‘z soyasi, qosh, kiprik, upa), 6 xil soch turmagi, soch va teri rangi;
- trend obrazlar: bosh qismdagi ko‘zguda navbat bilan ko‘rsatiladi, foizlari bronlardan hisoblanadi;
- takliflar;
- qilingan ishlar galereyasi;
- stilistlar ro‘yxati;
- onlayn yozilish: stilist, kun va bo‘sh vaqt tanlanadi.

## Fayllar
- `index.html`: mijozlar uchun sayt.
- `admin.html`: salon egasi uchun panel. Bo‘limlari: bronlar, xizmatlar, takliflar, ishlar rasmlari, stilistlar, salon ma’lumotlari.
- `js/config.js`: Firebase sozlamasi. Hozir `null`, shuning uchun sayt **demo rejimda**: ma’lumotlar faqat shu brauzerda saqlanadi.
- `firestore.rules`: server xavfsizlik qoidalari.

## Haqiqiy ishga tushirish (Firebase, bepul Spark tarifi)
1. console.firebase.google.com saytida yangi loyiha oching.
2. **Firestore Database** bo‘limida bazani yarating (joylashuv: eur3).
3. **Authentication → Sign-in method** bo‘limida **Email/Password** usulini yoqing.
4. **Project settings → Web app** bo‘limida web ilova qo‘shing va `firebaseConfig` obyektini `js/config.js` faylidagi `FIREBASE_CONFIG` ga qo‘ying.
5. **Firestore → Rules** bo‘limiga `firestore.rules` faylini joylab, Publish bosing.
6. `admin.html` sahifasini oching va “Birinchi marta: admin hisobini yaratish” orqali hisob yarating. Shu hisob salonning yagona admini bo‘ladi.
7. Saytni GitHub Pages (yoki Firebase Hosting) ga joylang.
8. Authentication → Settings → Authorized domains ro‘yxatiga sayt domenini qo‘shing.

Rasmlar Firestore'ga kichraytirilgan holda yoziladi, shuning uchun pullik Storage kerak emas.

## 3D modellar
`models/` papkasidagi boshlar Microsoft Rocketbox kutubxonasidan olingan (MIT litsenziya, `models/LICENSE-ROCKETBOX.txt`). Tijoratda bepul ishlatish mumkin.
