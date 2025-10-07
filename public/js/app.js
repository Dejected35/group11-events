// frontend minimal JS (works with the included Express backend)
async function api(path, opts={}) {
  const res = await fetch(path, opts);
  try { return await res.json(); } catch(e) { return await res.text(); }
}

document.addEventListener('DOMContentLoaded', () => {
  // signup page
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const gender = document.getElementById('gender').value;
      const res = await api('/api/signup', { method: 'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({email,password,gender})});
      document.getElementById('msg').textContent = res.error || res.message || 'Kayıt oluşturuldu.';
    });
  }

  // events page
  const eventsDiv = document.getElementById('events');
  if (eventsDiv) {
    (async () => {
      const events = await api('/api/events');
      eventsDiv.innerHTML = '';
      events.forEach(ev => {
        const el = document.createElement('div');
        el.className = 'event-card';
        el.innerHTML = `<h4>${ev.title}</h4>
                        <p>${ev.description||''}</p>
                        <p>Tarih: ${new Date(ev.date).toLocaleString()}</p>
                        <p>Erkek: ${ev.availableMale} — Kadın: ${ev.availableFemale}</p>
                        <button data-id="${ev.id}">Bilet Al</button>`;
        const btn = el.querySelector('button');
        btn.addEventListener('click', async () => {
          const userId = localStorage.getItem('userId');
          if (!userId) return alert('Önce giriş yapın veya kayıt olun.');
          const res = await api('/api/create-ticket', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ eventId: ev.id, userId }) });
          if (res.error) return alert('Hata: ' + res.error);
          // show QR
          const ta = document.getElementById('ticketArea');
          ta.innerHTML = `<h3>Biletiniz</h3>
                          <p>ID: ${res.ticket.id}</p>
                          <p>Durum: ${res.ticket.status}</p>
                          <img class="qr-img" src="${res.ticket.qrDataUrl}" alt="QR Kod" />
                          <p>QR payload: <code>${res.ticket.qrPayload}</code></p>
                          <p>Mail gönderimi denendi (Sunucu loglarına bakın veya test preview URL'si konsolda çıkmış olabilir).</p>`;
        });
        eventsDiv.appendChild(el);
      });
    })();

    // login
    document.getElementById('btnLogin').addEventListener('click', async () => {
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const res = await api('/api/login', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({email,password})});
      if (res.error) return alert(res.error);
      localStorage.setItem('userId', res.userId);
      localStorage.setItem('userEmail', res.email);
      localStorage.setItem('userGender', res.gender);
      document.getElementById('userInfo').textContent = `Girişli: ${res.email} (${res.gender})`;
      document.getElementById('loginForm').style.display = 'none';
    });

    // show stored user if any
    const storedEmail = localStorage.getItem('userEmail');
    if (storedEmail) {
      document.getElementById('userInfo').textContent = `Girişli: ${storedEmail} (${localStorage.getItem('userGender')})`;
      document.getElementById('loginForm').style.display = 'none';
    }
  }

  // admin page
  const btnVerify = document.getElementById('btnVerify');
  if (btnVerify) {
    btnVerify.addEventListener('click', async () => {
      const payload = document.getElementById('qrPayload').value.trim();
      if (!payload) return alert('QR payload girin');
      const res = await api('/api/verify-ticket', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ qrPayload: payload })});
      document.getElementById('result').textContent = JSON.stringify(res);
    });

    document.getElementById('btnList').addEventListener('click', async () => {
      const list = await api('/api/admin/list-tickets');
      const el = document.getElementById('ticketsList');
      if (!Array.isArray(list)) { el.textContent = JSON.stringify(list); return; }
      el.innerHTML = '<h4>Tüm Biletler</h4>';
      list.forEach(t => {
        const div = document.createElement('div');
        div.innerHTML = `<p><strong>${t.id}</strong> | ${t.buyerEmail} | ${t.buyerGender} | ${t.status} 
                         <button data-id="${t.id}" class="inv">İptal Et</button>
                         <br>QR: <code>${t.qrPayload}</code></p>`;
        el.appendChild(div);
      });
      document.querySelectorAll('.inv').forEach(b => {
        b.addEventListener('click', async (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          await api('/api/invalidate-ticket', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ ticketId: id })});
          alert('İptal edildi, listeyi yenileyin.');
        });
      });
    });
  }
});