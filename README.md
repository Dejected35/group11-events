# GroUp11 Events — Local Starter (Static frontend + Node backend)

**Özet:** Bu paket, QR kodlu biletleme, e-posta doğrulama (token link), ve admin doğrulama işlevlerini **yerel olarak** çalıştırman için hazır bir başlangıç projesidir.

İçerik:
- `server.js` — Express tabanlı basit backend (API'ler: signup, verify-email, login, events, create-ticket, send-ticket-email, verify-ticket, invalidate-ticket). Veriler `data/db.json` içinde saklanır.
- `public/` — Statik frontend (HTML/CSS/JS). Tarayıcıda görsel arayüz.
- `package.json` — Node bağımlılıkları.
- `data/db.json` — Başlangıç veritabanı (otomatik oluşturulur).
- `group11-events.zip` — (Bu dosya zaten oluşturuldu; içindekiler aynı.)

---

## Hızlı Başlangıç (Tavsiye) — Tam özelliklerle (Node server)

1. Bilgisayarında Node.js (>=16) yüklü olduğundan emin ol.
2. Terminal aç ve proje dizinine git:
   ```bash
   cd group11-events
   ```
3. Paketleri yükle:
   ```bash
   npm install
   ```
4. Ortam değişkenleri (opsiyonel — e-posta göndermek istiyorsan SMTP bilgilerini ayarla):
   - `SMTP_HOST` (örn. smtp.sendgrid.net veya SMTP sağlayıcın)
   - `SMTP_PORT` (465 veya 587)
   - `SMTP_USER`
   - `SMTP_PASS`
   Eğer ayarlamazsan, server nodemailer'ın "test account" modunda deneme e-postası oluşturur ve sunucu konsoluna bir preview URL'si yazdırır (internet bağlantısı gerektirebilir).

5. Sunucuyu başlat:
   ```bash
   node server.js
   ```
6. Tarayıcıda aç: `http://localhost:3000`
   - Kayıt ol, e-posta doğrulama linkini takip et (veya test preview linkini kullan), sonra etkinlikten bilet al.
   - Bilet alındığında QR kod sayfada görünecek ve e-posta gönderilmeye çalışılacak.
   - Admin sayfası: `http://localhost:3000/admin.html` — QR payload'ı yapıştırarak doğrulayabilir veya iptal/invalid yapabilirsin.

---

## Hızlı Demo (Live Server ile, sınırlı özellik)
Eğer yalnızca **Live Server** ile açmak istersen (VS Code Live Server eklentisi):
1. `public/` klasörünü VS Code'a aç.
2. `public/index.html`'i Live Server ile aç.
3. **Not:** Live Server modunda **backend çalışmıyor**, yani e-posta gönderimi, kalıcı kullanıcı verisi, ve QR doğrulama API çağrıları çalışmayacak. Frontend URL'leri backend'e bağlanırsa hata alırsın. Bu mod yalnızca görünümü test etmek içindir.

---

## GitHub'a Push Etme (adımlar)
1. Yeni repo oluştur veya mevcut bir repo klonla.
2. Proje dizininde:
   ```bash
   git init
   git add .
   git commit -m "Initial GroUp11 Events starter"
   git branch -M main
   git remote add origin https://github.com/<kullaniciadi>/<repo>.git
   git push -u origin main
   ```
3. (Opsiyonel) Vercel / Render / Heroku gibi platformlara deploy etmek istersen, repo'yu bağlayıp `node server.js` veya build talimatlarını kullan.

---

## Güvenlik Notları
- Bu starter, eğitim amaçlıdır. Parolalar dosyada **hashlenmemiş** şekilde saklanmaktadır — üretimde **bcrypt** gibi bir şifreleme kullan ve HTTPS ile deploy et.
- SMTP kimlik bilgilerini `.env` veya deploy ortamına gir; kod içine koyma.
- Yüksek trafikli dağıtımlar için atomik transaction gereklidir (burada basit dosya tabanlı DB kullanıldı).

---

## Sorun Yaşarsan
Buraya yaz ya da cevap ver; adım adım yardımcı olurum.

Have fun! 🚀