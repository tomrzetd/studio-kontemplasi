/* Studio Kontemplasi — akun, login/logout, dan hak akses menu. Lisensi MIT.
   Mode akun : masuk dengan akun dari database induk sekolah (server Apps Script); menu & fitur sesuai peran.
   Mode demo : tanpa server, memilih guru contoh (untuk mencoba repo publik). */
window.Akun = (() => {
  'use strict';
  const { esc } = App;
  const $ = (s, r = document) => r.querySelector(s);
  let A = null;                     // { url, token, profil, key, demo }
  let siap = null;
  const simpan = () => App.Store.set('akun', A);
  const Q = new URLSearchParams(location.search);

  let pemeriksaan = 0;
  function statusLisensi(aktif) {
    const kredit = $('#studio-credit');
    if (kredit) kredit.hidden = aktif === true && !!A.token && !A.demo;
    clearTimeout(pemeriksaan);
    if (A.token && A.url && !A.demo) pemeriksaan = setTimeout(() => periksaProfil(false), 300000);
  }
  async function periksaProfil(awal) {
    const token = A.token, server = A.url;
    const r = await api({ aksi: 'saya' });
    if (token !== A.token || server !== A.url) return;
    statusLisensi(r.ok && r.registered);
    if (awal && r.ok && r.profil) {
      A.profil = r.profil; simpan(); terapkanIdentitas(); App.route();
    }
  }
  async function muat() {
    while (!App.S()) await new Promise(r => setTimeout(r, 30));
    A = await App.Store.get('akun');
    if (!A) {                       // pindahan dari versi 0.5.0 (tersimpan di bank soal)
      const cb = await App.Store.get('cbt');
      A = { url: cb && cb.server ? cb.server.url || '' : '', token: cb && cb.server ? cb.server.token || '' : '', profil: cb && cb.server ? cb.server.profil || null : null, key: cb && cb.server ? cb.server.key || '' : '', demo: false };
      simpan();
    }
    const s = Q.get('s'), u = Q.get('api');
    if (s || u) {
      const target = u || `https://script.google.com/macros/s/${s}/exec`;
      if (target !== A.url) {
        A = { url: target, token: '', key: '', profil: null, demo: false };
        simpan();
      }
    }
    if (A.token && A.url && !A.demo) periksaProfil(true);
  }
  const ready = () => siap || (siap = muat());

  /* ---------------- server ---------------- */
  const url = () => (A && A.url || '').trim();
  async function api(body) {
    if (!url()) return { ok: false, pesan: 'Alamat server sekolah belum diisi (menu Akun & server).' };
    if (!['ping', 'login'].includes(body.aksi) && !body.token && !body.kunci) { if (A.token) body.token = A.token; else if (A.key) body.kunci = A.key; }
    try {
      const r = await fetch(url(), { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
      const j = await r.json();
      if (j && j.perluLogin && A.token) { A.token = ''; A.profil = null; statusLisensi(false); simpan(); App.toast('Sesi berakhir. Silakan masuk lagi.'); App.route(); }
      return j;
    } catch (e) { return { ok: false, offline: true, pesan: 'Tidak bisa menghubungi server: ' + e.message }; }
  }
  const depId = () => { const m = url().match(/\/macros\/s\/([^/]+)\/exec/); return m ? m[1] : ''; };
  const base = () => location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '');
  const link = jenis => base() + ({ ujian: 'ujian/', pengawas: 'ujian/pengawas.html', ortu: 'ortu/' })[jenis] + (depId() ? '?s=' + depId() : '?api=' + encodeURIComponent(url()));

  /* ---------------- status & hak ---------------- */
  const profil = () => (A && A.token && A.profil) || null;
  const demo = () => !!(A && A.demo);
  const masuk = () => demo() || !!profil() || !!(A && A.key && !A.token && A.adminKunci);
  const adminKunci = () => !!(A && A.key && A.adminKunci && !A.token);
  function peran(...r) {
    if (demo() || adminKunci()) return true;
    const p = profil(); if (!p) return false;
    return p.peran.includes('admin') || r.some(x => p.peran.includes(x));
  }
  /* menu → peran yang boleh membuka (kosong = semua staf) */
  const HAK = { auto: ['wakakur'], guru: ['wakakur', 'kepsek'] };
  const boleh = k => !HAK[k] || peran(...HAK[k]);
  const PL = { admin: 'Admin', kepsek: 'Kepala sekolah', wakakur: 'Wakakur', guru: 'Guru mapel', bk: 'Guru BK', walikelas: 'Wali kelas', guruwali: 'Guru wali', kesiswaan: 'Kesiswaan', piket: 'Guru piket' };

  function infoAkses(halaman) {
    const p=profil(), peranDimiliki=p?.peran||[];
    const butuh=HAK[halaman]||[];
    return {
      roleLabels: peranDimiliki.map(r=>PL[r]||r),
      requiredLabels: [...butuh.map(r=>PL[r]||r),'Admin'],
      username: p?.username||'',
      allowed: boleh(halaman)
    };
  }

  /* identitas Studio (jadwal, pengesahan) mengikuti akun yang masuk */
  let sudahCek = false;
  function terapkanIdentitas() {
    const p = profil(), S = App.S(); if (!p || !S) return;
    if (p.wajibGanti && !sudahCek) { sudahCek = true; setTimeout(() => gantiSandi(true), 400); }
    let g = (S.gl || []).find(x => String(x.kode) === String(p.kode));
    if (!g) { g = { kode: /^\d+$/.test(p.kode) ? +p.kode : p.kode, nama: p.nama, gol: '', tugas: p.tugas || '', ajar: p.ajar.map(a => ({ mapel: a.mapel, kelas: a.kelas.slice() })), libur: [], pref: [], maxHari: 0, nip: '' }; S.gl.push(g); App.rebuild(); }
    if (S.guru !== g.kode) { S.guru = g.kode; App.save(); }
  }
  function siapa() {
    if (demo()) return null;
    const p = profil();
    if (p) { const mp = p.ajar.map(a => (App.MAP[a.mapel] || {}).singkat || a.mapel); const pr = p.peran.filter(r => r !== 'guru').map(r => PL[r] || r); return { inisial: App.initials(p.nama), nama: p.nama, sub: [...pr.slice(0, 1), ...mp, ...pr.slice(1)].slice(0, 3).join(' · ') || 'Guru' }; }
    if (adminKunci()) return { inisial: 'AD', nama: 'Admin (kunci)', sub: 'tanpa akun' };
    return null;
  }

  /* ---------------- layar masuk ---------------- */
  function layarMasuk(msg) {
    const main = $('#main');
    main.innerHTML = `<div class="page" style="max-width:460px;margin:4vh auto 0">
      <div class="card"><div class="ch"><h1 style="margin:0">Masuk</h1></div>
      <p class="lede" style="margin-top:0">${esc(App.D.sekolah.nama || 'Studio Kontemplasi')} · gunakan akun dari admin sekolah.</p>
      ${msg ? `<p class="danger">${esc(msg)}</p>` : ''}
      <form id="fm" autocomplete="on">
        <div class="fld" ${url() ? 'style="display:none"' : ''}><label for="mu">Alamat server sekolah</label><input id="mu" value="${esc(url())}" placeholder="https://script.google.com/macros/s/…/exec"></div>
        <div class="fld" style="margin-top:10px"><label for="mn">Nama pengguna</label><input id="mn" autocomplete="username" required></div>
        <div class="fld" style="margin-top:10px"><label for="mp">Kata sandi</label><input id="mp" type="password" autocomplete="current-password" required></div>
        <button class="btn pri" id="mb" style="width:100%;margin-top:14px">Masuk</button>
      </form>
      ${url() ? `<p class="note" style="margin-top:10px">Server: ${esc(url().replace(/^https:\/\/script\.google\.com\/macros\/s\/(.{10}).*$/, 'Apps Script …$1…'))} · <a href="#" id="gu">ganti</a></p>` : ''}
      <details style="margin-top:12px"><summary class="note">Admin pemasangan (kunci admin, tanpa akun)</summary>
        <div class="fld" style="margin-top:8px"><label for="mk">Kunci admin</label><input id="mk" type="password" value="${esc(A.key || '')}"></div><button class="btn sm2" id="mkb" style="margin-top:8px">Masuk dengan kunci</button></details></div>
      <div class="card" style="margin-top:14px"><p class="sm" style="margin:0">Orang tua dan murid tidak masuk di sini:</p>
        <div class="row" style="margin-top:8px">${url() ? `<a class="btn sm2" href="${esc(link('ortu'))}">Portal orang tua</a><a class="btn sm2" href="${esc(link('ujian'))}">Halaman ujian murid</a>` : '<span class="note">isi alamat server dulu</span>'}</div>
        <p class="note" style="margin-top:12px">Hanya ingin mencoba aplikasi? <a href="#" id="dm">Buka mode demo</a> (tanpa server, data contoh fiktif).</p></div></div>`;
    $('#fm').onsubmit = async e => {
      e.preventDefault();
      const u = $('#mu').value.trim(); if (u) A.url = u;
      if (!url()) return layarMasuk('Isi alamat server sekolah dulu.');
      $('#mb').disabled = true; $('#mb').textContent = 'Memeriksa…';
      const r = await api({ aksi: 'login', username: $('#mn').value.trim(), password: $('#mp').value });
      if (!r.ok) return layarMasuk(r.pesan || 'Gagal masuk.');
      A.token = r.token; A.profil = r.profil; A.demo = false; A.adminKunci = false; simpan();
      statusLisensi(r.registered);
      setelahMasuk(r.profil);
    };
    const gu = $('#gu'); if (gu) gu.onclick = e => { e.preventDefault(); A.url = ''; simpan(); layarMasuk(); };
    $('#mkb').onclick = async () => {
      const u = $('#mu').value.trim(); if (u) A.url = u;
      A.key = $('#mk').value.trim(); const r = await api({ aksi: 'daftarPaket', kunci: A.key });
      if (!r.ok) return layarMasuk(r.pesan || 'Kunci admin salah.');
      A.adminKunci = true; A.token = ''; A.profil = null; statusLisensi(false); A.demo = false; simpan(); location.hash = '#akun'; App.route();
    };
    $('#dm').onclick = e => { e.preventDefault(); A.demo = true; simpan(); App.S().guru = null; App.save(); App.route(); };
  }
  async function setelahMasuk(p) {
    App.toast('Selamat datang, ' + p.nama);
    // ambil data sekolah terbaru agar identitas, jadwal, dan penugasan sama dengan database
    const r = await api({ aksi: 'dataSekolah' });
    if (r.ok && r.data.guru.length) {
      const terakhir = (() => { try { return JSON.parse(localStorage.getItem('sk-induk') || 'null'); } catch (e) { return null; } })();
      const beda = !terakhir || JSON.stringify([terakhir.guru, terakhir.jadwal, terakhir.events]) !== JSON.stringify([r.data.guru, r.data.jadwal, r.data.events]);
      if (beda && !(p.peran.includes('admin') && !terakhir)) { terapkanData(r.data, true); return; }
    }
    App.route();
  }

  /* ---------------- data sekolah ---------------- */
  function terapkanData(d, muatUlang) {
    const S = App.S(), D = App.D, lama = Object.fromEntries((S.gl || []).map(g => [String(g.kode), g]));
    S.gl = d.guru.map(g => { const o = lama[String(g.kode)] || {}; return { ...g, libur: o.libur || [], pref: o.pref || [], maxHari: o.maxHari || 0, nip: g.nip || o.nip || '' }; });
    S.jedit = {}; S.jgen = null; S.jgenMeta = null; S.events = d.events;
    const p = profil(); if (p) { const g = S.gl.find(x => String(x.kode) === String(p.kode)); if (g) S.guru = g.kode; }
    App.save();
    try { localStorage.setItem('sk-induk', JSON.stringify({ sekolah: d.sekolah, mapel: d.mapel.map(m => ({ ...(D.mapel.find(x => x.id === m.id) || {}), ...m, kktp: (D.mapel.find(x => x.id === m.id) || {}).kktp })), kelas: d.kelas, guru: d.guru, jadwal: d.jadwal, events: d.events, ...(d.hari ? { hari: d.hari } : {}), sinkron: new Date().toISOString() })); } catch (e) { App.toast('Penyimpanan browser penuh'); return; }
    if (muatUlang) setTimeout(() => location.reload(), 250);
  }
  async function tarikData() {
    const r = await api({ aksi: 'dataSekolah' }); if (!r.ok) return App.toast(r.pesan);
    const d = r.data; if (!d.guru.length) return App.toast('Database induk belum berisi data guru. Admin perlu “Kirim data Studio ke database” dulu.');
    App.dialog('Ambil data dari database?', `<p>Data di perangkat ini diganti dengan data sekolah: ${d.guru.length} guru, ${d.mapel.length} mapel, ${d.kelas.length} kelas, ${d.jadwal.length} slot jadwal, ${d.events.length} agenda.</p><p class="note">Bank soal & paket tidak berubah. Halaman dimuat ulang.</p>`, [['Ambil & terapkan', ov => { ov.remove(); terapkanData(d, true); }]]);
  }
  function dataStudio() {
    const S = App.S(), D = App.D, gl = S.gl || D.guru;
    const jadwal = D.jadwal.map(s => s.jenis === 'kbm' ? { ...s, isi: Object.fromEntries(D.kelas.map(k => [k, App.cell(s, k) || [0, '']]).filter(([, v]) => v && v[0])) } : { ...s });
    return { sekolah: D.sekolah, mapel: D.mapel, kelas: D.kelas, hari: D.hari, guru: gl.map(g => ({ kode: g.kode, nama: g.nama, gol: g.gol, tugas: g.tugas, nip: g.nip || '', ajar: g.ajar })), jadwal, events: S.events || D.events };
  }
  function kirimData() {
    const d = dataStudio();
    App.dialog('Kirim data ke database induk?', `<p>${d.guru.length} guru, ${d.mapel.length} mapel, ${d.kelas.length} kelas, ${d.jadwal.length} slot jadwal, dan ${d.events.length} agenda dari perangkat ini akan <b>menggantikan</b> tabel yang sama di spreadsheet sekolah.</p><p class="note">Peran guru, wali kelas, data siswa, dan akun tidak berubah.</p>`, [['Kirim', async ov => {
      ov.remove(); App.toast('Mengirim…'); const r = await api({ aksi: 'kirimDataSekolah', data: d });
      if (r.ok) { try { localStorage.setItem('sk-induk', JSON.stringify({ ...d, sinkron: new Date().toISOString() })); } catch (e) { } }
      App.toast(r.ok ? `Terkirim: ${r.guru} guru, ${r.mengajar} penugasan, ${r.jadwal} baris jadwal` : r.pesan);
    }]]);
  }
  function gantiSandi(wajib) {
    App.dialog(wajib ? 'Ganti sandi awal' : 'Ganti kata sandi', `${wajib ? '<p>Ini sandi awal dari admin. Ganti dengan sandi milik Anda sendiri (minimal 8 karakter).</p>' : ''}
      <div class="fld"><label>Sandi lama</label><input id="g1" type="password" autocomplete="current-password"></div><div class="fld" style="margin-top:8px"><label>Sandi baru</label><input id="g2" type="password" autocomplete="new-password"></div><div class="fld" style="margin-top:8px"><label>Ulangi sandi baru</label><input id="g3" type="password" autocomplete="new-password"></div>`,
      [['Simpan', async ov => { if ($('#g2', ov).value !== $('#g3', ov).value) return App.toast('Sandi baru tidak sama'); const r = await api({ aksi: 'gantiSandi', lama: $('#g1', ov).value, baru: $('#g2', ov).value }); if (!r.ok) return App.toast(r.pesan); A.profil.wajibGanti = false; simpan(); ov.remove(); App.toast('Sandi diganti'); }]]);
  }
  async function keluar() {
    if (A.token) api({ aksi: 'logout' });
    A.token = ''; A.profil = null; statusLisensi(false); A.adminKunci = false; A.demo = false; simpan(); location.hash = '#beranda'; App.route();
  }

  /* ---------------- halaman Akun & server ---------------- */
  function hakTeks(p) {
    const h = [];
    if (p.peran.includes('admin')) h.push('semua data dan pengaturan, termasuk mengirim data induk');
    if (p.peran.includes('kepsek')) h.push('melihat semua paket ujian & hasil, data guru');
    if (p.peran.includes('wakakur')) h.push('memeriksa & menerbitkan sumatif akhir, Auto Jadwal, data guru, semua hasil');
    if (p.peran.includes('guru')) h.push('membuat formatif/sumatif lingkup materi untuk mapel & kelas yang diampu, menyusun sumatif akhir bersama tim mapel');
    if (p.peran.includes('walikelas')) h.push('melihat hasil semua mapel di kelas perwalian; mengisi presensi (S/I/A) dan mendaftarkan kartu murid kelas perwalian');
    if (p.peran.includes('kesiswaan')) h.push('presensi semua kelas, kartu murid, dan alat presensi');
    if (p.peran.includes('piket')) h.push('melihat & mengisi presensi semua kelas');
    if (p.peran.includes('guruwali')) h.push('melihat kehadiran murid dampingan');
    if (p.peran.includes('guruwali')) h.push('melihat hasil murid dampingan');
    h.push('mengawasi ujian'); return h.join('; ') + '.';
  }
  function vAkun() {
    const p = profil(), MN = id => (App.MAP[id] || {}).nama || id;
    const akun = demo() ? `<p>Anda memakai <b>mode demo</b> (tanpa server, data contoh). Semua menu terbuka.</p><div class="row"><button class="btn pri sm2" id="kd">Keluar dari demo & masuk dengan akun</button></div>`
      : p ? `<div class="row" style="align-items:center"><div style="width:44px;height:44px;border-radius:50%;background:var(--pri);color:#fff;display:grid;place-items:center;font-weight:800">${esc(App.initials(p.nama))}</div><div style="flex:1"><b>${esc(p.nama)}</b><br><span class="note">${esc(p.username)}</span></div><button class="btn sm2" id="gs">Ganti sandi</button><button class="btn sm2" id="lo">Keluar</button></div>
        <div class="row" style="margin-top:10px">${p.peran.map(r => `<span class="chip">${esc(PL[r] || r)}</span>`).join('')}</div>
        ${p.ajar.length ? `<p class="sm" style="margin:10px 0 0"><b>Mengajar:</b> ${p.ajar.map(a => `${esc(MN(a.mapel))} (${esc(a.kelas.join(', '))})`).join(' · ')}</p>` : ''}
        ${p.kelasWali.length ? `<p class="sm" style="margin:4px 0 0"><b>Wali kelas:</b> ${esc(p.kelasWali.join(', '))}</p>` : ''}${p.dampingan ? `<p class="sm" style="margin:4px 0 0"><b>Guru wali:</b> ${p.dampingan} murid dampingan</p>` : ''}
        <p class="note">Hak Anda: ${hakTeks(p)}</p>`
      : `<p>Masuk sebagai <b>admin dengan kunci</b> (tanpa akun). Buat akun lewat menu Sekolah di spreadsheet, lalu masuk dengan akun.</p><div class="row"><button class="btn sm2" id="lo">Keluar</button></div>`;
    return `<div class="page"><div class="ph"><div><h1>Akun & server</h1><p class="lede">Akun Anda, sambungan ke server sekolah (database induk), dan tautan untuk murid, pengawas, serta orang tua.</p></div></div>
      <div class="cols2"><section class="card"><div class="ch"><h2>Akun saya</h2></div>${akun}</section>
      <section class="card"><div class="ch"><h2>Server sekolah</h2></div>
        <div class="fld"><label for="su">URL web app Apps Script (berakhiran /exec)</label><input id="su" value="${esc(url())}" placeholder="https://script.google.com/macros/s/…/exec" ${peran('admin') ? '' : 'readonly'}></div>
        <div class="row" style="margin-top:12px">${peran('admin') ? '<button class="btn pri sm2" id="sv">Simpan & tes</button><a class="btn sm2" href="apps-script/Code.gs" download>Unduh Code.gs</a>' : '<button class="btn sm2" id="sv">Tes sambungan</button>'}</div><div id="sres" class="note"></div></section></div>
      ${url() && !demo() ? `<section class="card" style="margin-top:16px"><div class="ch"><h2>Data sekolah (database induk)</h2></div>
        <p class="sm">Guru, mapel, kelas, jadwal, dan kalender di Studio diambil dari database induk. ${(() => { try { const o = JSON.parse(localStorage.getItem('sk-induk') || 'null'); return o && o.sinkron ? 'Terakhir disinkronkan ' + new Date(o.sinkron).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + '.' : 'Belum pernah disinkronkan di perangkat ini.'; } catch (e) { return ''; } })()}</p>
        <div class="row"><button class="btn pri sm2" id="tarik">Ambil data terbaru</button>${peran('admin') ? '<button class="btn sm2" id="kirim">Kirim data Studio ke database</button>' : ''}</div>
        ${peran('admin') ? '<p class="note">“Kirim” mengganti tabel GURU, MAPEL, KELAS, MENGAJAR, JADWAL, KALENDER di spreadsheet dengan data di perangkat ini (peran, wali kelas, siswa, akun tidak berubah). Pakai saat awal; selanjutnya edit langsung di spreadsheet.</p>' : ''}</section>
      <section class="card" style="margin-top:16px"><div class="ch"><h2>Tautan untuk dibagikan</h2></div>
        ${[['Halaman ujian murid', link('ujian')], ['Halaman pengawas', link('pengawas')], ['Portal orang tua', link('ortu')]].map(([l, u]) => `<div class="fld" style="margin-top:8px"><label>${l}</label><div class="lnk" style="display:flex;gap:6px"><input readonly value="${esc(u)}" style="flex:1"><button class="btn sm2" data-cp="${esc(u)}">Salin</button><a class="btn sm2" href="${esc(u)}" target="_blank" rel="noopener">Buka</a></div></div>`).join('')}
        <p class="note">Murid: nomor peserta/NISN + token. Pengawas: akun guru atau kunci pengawas. Orang tua: NISN anak + PIN.</p></section>` : ''}</div>`;
  }
  function bindAkun() {
    const on = (id, f) => { const el = $(id); if (el) el.onclick = f; };
    on('#sv', async () => {
      if (peran('admin')) { const next = $('#su').value.trim(); if (next !== A.url) { A.token = ''; A.key = ''; A.profil = null; A.adminKunci = false; statusLisensi(false); } A.url = next; simpan(); }
      const r = await api({ aksi: 'ping' });
      const t = r.ok ? `<span style="color:var(--ok)">✓ Tersambung ke <b>${esc(r.sekolah)}</b> (server v${esc(r.versi)})${/^0\.4/.test(r.versi) ? ' — perbarui Code.gs untuk akun & database induk' : ''}</span>` : `<span class="danger">${esc(r.pesan)}</span>`;
      App.route(); $('#sres').innerHTML = t;
    });
    on('#lo', keluar); on('#gs', () => gantiSandi(false)); on('#tarik', tarikData); on('#kirim', kirimData);
    on('#kd', () => { A.demo = false; simpan(); App.route(); });
    document.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => App.copy(b.dataset.cp));
  }

  App.I.akun = '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>';
  App.VIEWS.akun = [vAkun, bindAkun];
  return { ready, api, url, link, profil, demo, masuk, peran, boleh, infoAkses, siapa, layarMasuk, keluar, terapkanIdentitas, gantiSandi, get state() { return A; } };
})();
