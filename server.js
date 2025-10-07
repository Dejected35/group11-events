/**
 * GroUp11 Events - Express backend (Gmail SMTP + QR)
 * Run: node server.js
 */

require('dotenv').config(); // .env dosyasını oku

const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function loadDB() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const init = {
      users: [],
      events: [
        {
          id: 'event-1',
          title: 'GroUp11 Welcome Party',
          description: 'Üniversite öğrencileri için hoş geldin etkinliği.',
          date: '2025-10-01T20:00:00Z',
          totalQuota: 100,
          availableMale: 50,
          availableFemale: 50,
          createdAt: new Date().toISOString()
        }
      ],
      tickets: []
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2));
    return init;
  } else {
    const raw = fs.readFileSync(DB_FILE);
    return JSON.parse(raw);
  }
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Gmail SMTP transporter
async function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 465,
    secure: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
}

// GET events
app.get('/api/events', (req, res) => {
  const db = loadDB();
  res.json(db.events);
});

// POST signup
app.post('/api/signup', async (req, res) => {
  const { email, password, gender } = req.body;
  if (!email || !password || !gender) return res.status(400).json({ error: 'email, password ve gender gerekli' });

  const db = loadDB();
  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) return res.status(400).json({ error: 'Bu e-posta zaten kayıtlı' });

  const id = uuidv4();
  const verifyToken = uuidv4();
  const user = { id, email, password, gender, isVerified: false, verifyToken, createdAt: new Date().toISOString() };
  db.users.push(user);
  saveDB(db);

  try {
    const transporter = await createTransporter();
    const verifyLink = `http://localhost:3000/verify.html?token=${verifyToken}`;
    await transporter.sendMail({
      from: process.env.SMTP_SENDER || 'no-reply@groupp11.local',
      to: email,
      subject: 'GroUp11 — E-posta doğrulama',
      html: `<p>Merhaba,</p>
             <p>Hesabınızı doğrulamak için şu linke tıklayın:</p>
             <p><a href="${verifyLink}">${verifyLink}</a></p>`
    });
  } catch (err) {
    console.error('Email gönderim hatası:', err);
  }

  res.json({ ok: true, userId: id, message: 'Kayıt oluşturuldu. E-posta ile doğrulama gönderildi.' });
});

// GET verify-email
app.get('/api/verify-email', (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('token gerekli');
  const db = loadDB();
  const user = db.users.find(u => u.verifyToken === token);
  if (!user) return res.status(400).send('Token bulunamadı veya geçersiz');
  user.isVerified = true;
  delete user.verifyToken;
  saveDB(db);
  res.send('<h3>Doğrulama başarılı. Artık bilet alabilirsiniz.</h3><p><a href="/index.html">Ana sayfa</a></p>');
});

// POST login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const db = loadDB();
  const user = db.users.find(u => u.email.toLowerCase() === (email||'').toLowerCase() && u.password === password);
  if (!user) return res.status(400).json({ error: 'Geçersiz giriş' });
  if (!user.isVerified) return res.status(400).json({ error: 'E-posta doğrulanmamış' });
  res.json({ ok: true, userId: user.id, email: user.email, gender: user.gender });
});

// POST create-ticket
app.post('/api/create-ticket', async (req, res) => {
  const { eventId, userId } = req.body;
  if (!eventId || !userId) return res.status(400).json({ error: 'eventId ve userId gerekli' });

  const db = loadDB();
  const event = db.events.find(e => e.id === eventId);
  if (!event) return res.status(404).json({ error: 'Etkinlik bulunamadı' });

  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
  if (!user.isVerified) return res.status(400).json({ error: 'E-posta doğrulanmamış' });

  const buyerGender = user.gender === 'male' ? 'male' : 'female';

  if (buyerGender === 'male' && event.availableMale <= 0) return res.status(400).json({ error: 'Erkek kotası dolu' });
  if (buyerGender === 'female' && event.availableFemale <= 0) return res.status(400).json({ error: 'Kadın kotası dolu' });

  const ticketId = uuidv4();
  const qrPayload = uuidv4();
  const ticket = {
    id: ticketId,
    eventId: event.id,
    userId: user.id,
    buyerEmail: user.email,
    buyerGender,
    status: 'active',
    qrPayload,
    createdAt: new Date().toISOString()
  };
  db.tickets.push(ticket);

  if (buyerGender === 'male') {
    event.availableMale = Math.max(0, event.availableMale - 1);
    event.availableFemale += 1;
  } else {
    event.availableFemale = Math.max(0, event.availableFemale - 1);
    event.availableMale += 1;
  }

  saveDB(db);

  let qrDataUrl = '';
  try {
    qrDataUrl = await QRCode.toDataURL(qrPayload);
  } catch (err) {
    console.error('QR oluşturma hatası', err);
  }

  (async () => {
    try {
      const transporter = await createTransporter();
      await transporter.sendMail({
        from: process.env.SMTP_SENDER || 'no-reply@groupp11.local',
        to: user.email,
        subject: `GroUp11 — ${event.title} Biletiniz`,
        html: `<p>Merhaba,</p><p>Biletiniz ektedir. Lütfen girişte QR kodu gösterin.</p><img src="${qrDataUrl}" />`
      });
    } catch (err) {
      console.error('Ticket email gönderilemedi', err);
    }
  })();

  res.json({ ok: true, ticket: {...ticket, qrDataUrl} });
});

// POST verify-ticket
app.post('/api/verify-ticket', (req, res) => {
  const { qrPayload } = req.body;
  if (!qrPayload) return res.status(400).json({ error: 'qrPayload gerekli' });
  const db = loadDB();
  const ticket = db.tickets.find(t => t.qrPayload === qrPayload);
  if (!ticket) return res.json({ status: 'not_found' });
  if (ticket.status === 'used') return res.json({ status: 'used' });
  if (ticket.status === 'invalid') return res.json({ status: 'invalid' });

  ticket.status = 'used';
  saveDB(db);
  return res.json({ status: 'ok', ticket });
});

// POST invalidate-ticket
app.post('/api/invalidate-ticket', (req, res) => {
  const { ticketId } = req.body;
  if (!ticketId) return res.status(400).json({ error: 'ticketId gerekli' });
  const db = loadDB();
  const ticket = db.tickets.find(t => t.id === ticketId);
  if (!ticket) return res.status(404).json({ error: 'Ticket bulunamadı' });
  ticket.status = 'invalid';
  saveDB(db);
  res.json({ ok: true });
});

// GET list tickets for admin
app.get('/api/admin/list-tickets', (req, res) => {
  const db = loadDB();
  res.json(db.tickets);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0' , () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
