/* Studio Kontemplasi — menu Bank Soal & CBT (sisi guru). Lisensi MIT.
   Bank soal & paket tersimpan di perangkat (IndexedDB). Publikasi ke server Apps Script milik sekolah. */
(() => {
  'use strict';
  const { D, esc, I, NAV, VIEWS, Store, download, copy, route } = App;
  const $ = (s, r = document) => r.querySelector(s);
  I.cbt = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h5M8 16h3M15 15l1.5 1.5L19 14"/>';
  NAV[1][1].push(['cbt', 'Bank Soal & CBT', 'baru']);
  let CB = null, tab = 'bank', F = { m: '', t: '', q: '' }, pilih = new Set(), loading = false;
  const uid = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const simpan = () => Store.set('cbt', CB);
  async function muat() { loading = true; while (!App.S()) await new Promise(r => setTimeout(r, 40)); CB = (await Store.get('cbt')) || { bank: [], paket: [], server: { url: '', key: '' } }; loading = false; if ((location.hash || '').slice(1) === 'cbt' && App.S()) route(); }
  const JN = { pg: 'Pilihan ganda', pgk: 'PG kompleks', bs: 'Benar–salah', isian: 'Isian', uraian: 'Uraian' };
  const g = () => App.GURU[App.S().guru];
  const mapelGuru = () => { const a = g() && g().ajar[0]; return a ? a.mapel : (D.mapel[0] || {}).id; };
  const tingkatGuru = () => { const a = g() && g().ajar[0]; return a && a.kelas[0] ? a.kelas[0][0] : '7'; };
  const MN = id => (App.MAP[id] || {}).nama || id || '—';
  const apiUrl = () => (CB.server.url || '').trim();
  const depId = () => { const m = apiUrl().match(/\/macros\/s\/([^/]+)\/exec/); return m ? m[1] : ''; };
  const base = () => location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '');
  const linkUjian = () => base() + 'ujian/' + (depId() ? '?s=' + depId() : '?api=' + encodeURIComponent(apiUrl()));
  const linkPengawas = () => base() + 'ujian/pengawas.html' + (depId() ? '?s=' + depId() : '?api=' + encodeURIComponent(apiUrl()));
  const prof = () => CB.server.profil || null;
  const peranku = (...r) => { const p = prof(); if (!p) return !!CB.server.key && !CB.server.token; return p.peran.includes('admin') || r.some(x => p.peran.includes(x)); };
  const pemutus = () => peranku('wakakur');
  async function api(body) {
    if (!apiUrl()) return { ok: false, pesan: 'Alamat server belum diisi (tab ③ Server & akun).' };
    if (body.aksi !== 'ping' && body.aksi !== 'login' && !body.token && !body.kunci) { if (CB.server.token) body.token = CB.server.token; else if (CB.server.key) body.kunci = CB.server.key; }
    try {
      const r = await fetch(apiUrl(), { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' } }); const j = await r.json();
      if (j && j.perluLogin) { CB.server.token = ''; CB.server.profil = null; simpan(); }
      return j;
    } catch (e) { return { ok: false, pesan: 'Tidak bisa menghubungi server: ' + e.message }; }
  }
  const JU = { formatif: 'Formatif', slm: 'Sumatif lingkup materi', sas: 'Sumatif akhir semester (SAS)', sat: 'Sumatif akhir tahun (SAT)', saj: 'Sumatif akhir jenjang (SAJ)' };
  const AKHIR = ['sas', 'sat', 'saj'];
  const STC = { TERBIT: 'background:var(--ok2);color:var(--ok)', DIAJUKAN: 'background:#fff1d6;color:#a15c00', DIKEMBALIKAN: 'background:#fde4e1;color:#b42318' };
  const css = `<style>
  .cbt .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}.cbt .tabs button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer}.cbt .tabs button.on{background:var(--pri);color:var(--on-pri,#fff);border-color:var(--pri)}
  .cbt .hint{margin:-4px 0 14px;padding:10px 14px;border-radius:12px;background:var(--soft);font-size:14px;line-height:1.5}
  .cbt .tool{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}.cbt .tool select,.cbt .tool input[type=search]{min-height:40px}
  .qc{border:1px solid var(--line);border-radius:14px;padding:14px;background:var(--card);margin-bottom:10px}.qc.sel{outline:2px solid var(--pri);outline-offset:1px}
  .qc .hd{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;font-size:13px}.qc .hd b{font-size:14px}
  .qb{line-height:1.6}.qb p{margin:.3em 0}.qb img{max-width:min(100%,420px);height:auto}.qb table.tb{border-collapse:collapse}.qb table.tb td{border:1px solid var(--line);padding:4px 8px}.qb math{font-size:1.1em;math-style:normal}
  .qo{display:grid;gap:4px;margin:8px 0 0;padding:0;list-style:none}.qo li{display:flex;gap:8px;align-items:flex-start;padding:4px 8px;border-radius:8px}.qo li.k{background:var(--ok2);color:var(--ok);font-weight:700}.qo li span:first-child{font-weight:800;min-width:18px}
  .qw{color:var(--bad);font-size:13px;margin-top:6px}.qk{font-size:13px;margin-top:6px;color:var(--mute)}
  .ed{border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-height:44px;background:var(--input,var(--card))}.ed:focus{outline:2px solid var(--pri)}
  .etb{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:12px;position:sticky;top:-18px;z-index:2;background:var(--card);padding:6px 0}.etb button{min-width:36px;height:34px;border:1px solid var(--line);background:var(--card);border-radius:8px;cursor:pointer;font-size:14px;padding:0 8px}.etb .sep{width:1px;height:22px;background:var(--line);margin:0 4px}
  .ed img{cursor:pointer}.ed img.pilih{outline:3px solid var(--pri);outline-offset:2px}
  .imgbar{position:absolute;z-index:30;display:flex;gap:4px;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px;box-shadow:0 8px 24px rgb(0 0 0/.18)}.imgbar button{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:4px 8px;cursor:pointer;font-size:13px;font-weight:600}
  .pk{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
  .lnk{display:flex;gap:6px;align-items:center}.lnk input{flex:1;min-height:40px;font-size:13px}
  .tbl{width:100%;border-collapse:collapse;font-size:13.5px}.tbl th,.tbl td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left}
  </style>`;

  /* ---------------- render ---------------- */
  function vCBT() {
    if (!CB) { if (!loading) muat(); return `<div class="page"><p>Memuat bank soal…</p></div>`; }
    const tabs = [['bank', `① Bank soal (${CB.bank.length})`], ['paket', `② Paket ujian (${CB.paket.length})`], ['server', '③ Server & akun'], ['panduan', 'Panduan']];
    const hint = { bank: '<b>Bank soal</b> = gudang semua soal Anda, tersimpan di perangkat ini. Soal masuk ke sini lewat <b>Impor dari Word</b> atau <b>+ Soal baru</b>. Centang soal yang mau diujikan, lalu tekan <b>Buat paket</b>.', paket: '<b>Paket ujian</b> = satu ujian (mis. PSAJ IPA IX) berisi soal pilihan dari bank, kelas peserta, durasi, dan jadwal. Tekan <b>Terbitkan</b> agar murid bisa mengerjakan.', server: 'Hubungkan Studio dengan <b>server sekolah</b> (Google Spreadsheet = database induk), <b>masuk dengan akun Anda</b>, sinkronkan data sekolah, lalu bagikan tautan ujian, pengawas, dan portal orang tua.', panduan: 'Cara menulis soal di Word dan cara memasang server ujian.' }[tab];
    return `${css}<div class="page cbt"><div class="ph"><div><h1>Bank Soal & CBT</h1><p class="lede">Ujian berbasis komputer dalam tiga langkah: <b>① kumpulkan soal</b> → <b>② susun paket ujian</b> → <b>③ terbitkan ke server</b> dan bagikan tautannya.</p></div></div>
      <div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="hint">${hint}</p>
      <div id="cbtb">${({ bank: vBank, paket: vPaket, server: vServer, panduan: vPanduan })[tab]()}</div></div>`;
  }
  function rq(q, opt = {}) {
    const k = q.kunci, isK = id => Array.isArray(k) ? k.includes(id) : k === id;
    return `<div class="qb">${q.teks || '<i class="danger">(teks kosong)</i>'}</div>
      ${q.opsi && q.opsi.length ? `<ul class="qo">${q.opsi.map(o => `<li class="${isK(o.id) ? 'k' : ''}"><span>${esc(o.id)}.</span><span>${o.html}</span></li>`).join('')}</ul>` : ''}
      ${q.jenis === 'isian' ? `<div class="qk">Kunci: <b>${esc((k || []).join(' | '))}</b></div>` : ''}
      ${q.jenis === 'uraian' ? `<div class="qk">Uraian · dinilai guru</div>` : ''}
      ${opt.bahas && q.pembahasan ? `<details class="qk"><summary>Pembahasan</summary><div class="qb">${q.pembahasan}</div></details>` : ''}
      ${(q.peringatan || []).length ? `<div class="qw">⚠ ${q.peringatan.map(esc).join(' · ')}</div>` : ''}`;
  }
  const sidik = q => (q.teks + '|' + (q.opsi || []).map(o => o.html).join('|')).replace(/data:[^"]{40}[^"]*/g, m => m.slice(0, 60) + m.length).replace(/\s+/g, ' ').trim();
  function kembar() {
    const best = {}, has = q => Array.isArray(q.kunci) ? q.kunci.length > 0 : !!q.kunci;
    CB.bank.forEach(q => { const k = q.mapel + '#' + sidik(q); if (!best[k] || (!has(best[k]) && has(q))) best[k] = q; });
    const keep = new Set(Object.values(best).map(q => q.id)); return CB.bank.filter(q => !keep.has(q.id)).map(q => q.id);
  }
  function filtered() {
    return CB.bank.filter(q => (!F.m || q.mapel === F.m) && (!F.t || q.tingkat === F.t) && (!F.q || (q.bab + ' ' + q.teks).toLowerCase().includes(F.q.toLowerCase())));
  }
  function vBank() {
    const list = filtered();
    return `<div class="tool"><label class="btn pri sm2" for="impw">${App.icon('up')}Impor dari Word</label><input type="file" id="impw" accept=".docx" hidden>
      <button class="btn sm2" id="qnew">+ Soal baru</button>
      <select id="fm"><option value="">Semua mapel</option>${D.mapel.map(m => `<option value="${m.id}" ${F.m === m.id ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select>
      <select id="ft"><option value="">Semua kelas</option>${['7', '8', '9'].map(t => `<option ${F.t === t ? 'selected' : ''} value="${t}">Kelas ${App.ROMAWI ? App.ROMAWI[t] || t : t}</option>`).join('')}</select>
      <input type="search" id="fq" placeholder="Cari soal/bab" value="${esc(F.q)}">
      <span style="flex:1"></span>
      ${pilih.size ? `<button class="btn pri sm2" id="mkp">Buat paket dari ${pilih.size} soal</button><button class="btn sm2 danger" id="delp">Hapus ${pilih.size} terpilih</button><button class="btn sm2" id="unp">Batal pilih</button>` : `<button class="btn sm2" id="all">Pilih semua (${list.length})</button>`}
      ${kembar().length ? `<button class="btn sm2 danger" id="dup">Hapus ${kembar().length} soal kembar</button>` : ''}
      ${list.some(q => q.jenis !== 'uraian' && (Array.isArray(q.kunci) ? !q.kunci.length : !q.kunci)) ? `<button class="btn sm2" id="km" style="border-color:var(--yel)">Isi kunci massal</button>` : ''}
      <button class="btn sm2" id="bx">Ekspor bank</button><label class="btn sm2" for="bi">Impor bank</label><input type="file" id="bi" accept=".json" hidden></div>
      ${list.length ? list.map((q, i) => `<div class="qc ${pilih.has(q.id) ? 'sel' : ''}"><div class="hd"><input type="checkbox" data-pick="${q.id}" ${pilih.has(q.id) ? 'checked' : ''} aria-label="Pilih soal"><b>#${i + 1}</b><span class="chip">${JN[q.jenis]}</span><span class="chip">${esc(MN(q.mapel))} · ${esc(q.tingkat)}</span>${q.bab ? `<span class="chip">${esc(q.bab)}</span>` : ''}<span class="chip">skor ${q.skor}</span><span style="flex:1"></span><button class="btn sm2" data-ed="${q.id}">Ubah</button><button class="btn sm2 danger" data-del="${q.id}">Hapus</button></div>${rq(q, { bahas: true })}</div>`).join('')
        : `<div class="card"><p>Belum ada soal${F.m || F.t || F.q ? ' yang cocok dengan saringan' : ''}. Mulai dengan <b>Impor dari Word</b> — lihat tab <b>Panduan format</b> dan unduh contoh dokumennya.</p></div>`}`;
  }
  function vPaket() {
    return `<div class="tool"><button class="btn pri sm2" id="pnew">+ Paket baru</button><span class="note" style="margin:0">Pilih soal di tab Bank soal lalu tekan “Buat paket”, atau buat paket kosong di sini.</span></div>
      ${CB.paket.length ? `<div class="pk">${CB.paket.map(p => `<div class="card"><div class="row" style="justify-content:space-between"><span class="chip">${esc(MN(p.mapel))} · ${esc(JU[p.jenis || 'formatif'].replace(/ \(.*\)/, ''))}</span>${p.terbit ? `<span class="chip" style="${STC[p.terbit.status || 'TERBIT'] || ''}">${esc(p.terbit.status === 'DIAJUKAN' ? 'Diajukan' : p.terbit.status === 'DIKEMBALIKAN' ? 'Dikembalikan' : 'Terbit')} · ${esc(p.terbit.id)}</span>` : '<span class="chip">Draf</span>'}</div>
        <h3 style="margin:8px 0 4px">${esc(p.judul)}</h3><p class="sm" style="margin:0">Kelas ${esc(p.kelas.join(', ') || '—')} · ${p.soal.length} soal · ${p.durasi} menit</p>
        ${p.tp ? `<p class="sm" style="margin:4px 0 0">TP: ${esc(p.tp)}</p>` : ''}
        <p class="sm" style="margin:4px 0 0">${p.dibuka ? 'Dibuka ' + new Date(p.dibuka).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Dibuka saat diterbitkan'}${p.ditutup ? ' · ditutup ' + new Date(p.ditutup).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}</p>
        ${p.terbit && p.terbit.status !== 'DIAJUKAN' && p.terbit.token ? `<p class="sm" style="margin:6px 0 0">Token awal: <b style="font-family:monospace;font-size:16px;letter-spacing:.1em">${esc(p.terbit.token)}</b> <span class="note">(berganti otomatis; lihat halaman pengawas)</span></p>` : ''}
        <div class="row" style="margin-top:12px"><button class="btn sm2" data-pe="${p.id}">Ubah</button><button class="btn sm2" data-pv="${p.id}">Pratinjau</button><button class="btn pri sm2" data-pub="${p.id}">${labelTerbit(p)}</button><button class="btn sm2 danger" data-pd="${p.id}">Hapus</button></div></div>`).join('')}</div>`
        : '<div class="card"><p>Belum ada paket di perangkat ini.</p></div>'}
      <section class="card" style="margin-top:16px"><div class="ch"><h2>Paket di server sekolah</h2><button class="btn sm2" id="srf">${apiUrl() ? 'Muat' : 'Atur server dulu'}</button></div>
      <div id="slist" class="note">${pemutus() ? 'Sebagai wakakur/admin, Anda memeriksa dan menerbitkan sumatif akhir yang <b>diajukan</b> tim mapel di sini.' : 'Paket yang Anda terbitkan atau ajukan, beserta status dan hasilnya.'}</div></section>`;
  }
  const labelTerbit = p => (AKHIR.includes(p.jenis) && !pemutus()) ? (p.terbit ? 'Ajukan ulang' : 'Ajukan ke wakakur') : (p.terbit ? 'Terbitkan ulang' : 'Terbitkan');
  function vServer() {
    const s = CB.server, p = prof();
    const PL = { admin: 'Admin', kepsek: 'Kepala sekolah', wakakur: 'Wakakur', guru: 'Guru mapel', bk: 'Guru BK', walikelas: 'Wali kelas', guruwali: 'Guru wali' };
    const akun = p ? `<div class="row" style="align-items:center"><div class="av" style="width:44px;height:44px;border-radius:50%;background:var(--pri);color:#fff;display:grid;place-items:center;font-weight:800">${esc(App.initials ? App.initials(p.nama) : p.nama.slice(0, 2))}</div><div style="flex:1"><b>${esc(p.nama)}</b><br><span class="note">${esc(p.username)}</span></div><button class="btn sm2" id="gs">Ganti sandi</button><button class="btn sm2" id="lo">Keluar</button></div>
        <div class="row" style="margin-top:10px">${p.peran.map(r => `<span class="chip">${esc(PL[r] || r)}</span>`).join('')}</div>
        ${p.ajar.length ? `<p class="sm" style="margin:10px 0 0"><b>Mengajar:</b> ${p.ajar.map(a => `${esc(MN(a.mapel))} (${esc(a.kelas.join(', '))})`).join(' · ')}</p>` : ''}
        ${p.kelasWali.length ? `<p class="sm" style="margin:4px 0 0"><b>Wali kelas:</b> ${esc(p.kelasWali.join(', '))}</p>` : ''}${p.dampingan ? `<p class="sm" style="margin:4px 0 0"><b>Guru wali:</b> ${p.dampingan} murid dampingan</p>` : ''}
        <p class="note">Hak Anda: ${hakTeks(p)}</p>`
      : `<p class="sm">Masuk dengan akun dari admin sekolah (nama pengguna + kata sandi).</p>
        <div class="fld"><label for="lu">Nama pengguna</label><input id="lu" autocomplete="username"></div>
        <div class="fld" style="margin-top:8px"><label for="lp">Kata sandi</label><input id="lp" type="password" autocomplete="current-password"></div>
        <button class="btn pri sm2" id="li" style="margin-top:10px">Masuk</button>
        <details style="margin-top:12px"><summary class="note">Admin tanpa akun (kunci admin)</summary><div class="fld" style="margin-top:8px"><label for="sk">Kunci admin</label><input id="sk" type="password" value="${esc(s.key || '')}" placeholder="dari menu Sekolah → Tampilkan kunci"></div><button class="btn sm2" id="skb" style="margin-top:8px">Simpan kunci</button></details>`;
    return `<div class="cols2"><section class="card"><div class="ch"><h2>Server sekolah</h2></div>
      <div class="fld"><label for="su">URL web app Apps Script (berakhiran /exec)</label><input id="su" value="${esc(s.url)}" placeholder="https://script.google.com/macros/s/…/exec"></div>
      <div class="row" style="margin-top:12px"><button class="btn pri sm2" id="sv">Simpan & tes</button><a class="btn sm2" href="apps-script/Code.gs" download>Unduh Code.gs</a></div><div id="sres" class="note"></div>
      <p class="note">Belum punya server? Lihat <b>Memasang server</b> di tab Panduan.</p></section>
      <section class="card"><div class="ch"><h2>Akun saya</h2></div>${apiUrl() ? akun : '<p class="note">Isi URL server dulu.</p>'}</section></div>
      ${apiUrl() && (p || s.key) ? `<section class="card" style="margin-top:16px"><div class="ch"><h2>Data sekolah (database induk)</h2></div>
      <p class="sm">Database induk di Spreadsheet sekolah menyimpan guru, mapel, kelas, jadwal, kalender, siswa, dan akun. Studio di perangkat ini bisa mengambil data terbaru darinya.</p>
      <div class="row"><button class="btn pri sm2" id="tarik">Ambil data dari database</button>${peranku('admin') ? '<button class="btn sm2" id="kirim">Kirim data Studio ke database</button>' : ''}</div>
      <p class="note">${peranku('admin') ? '“Kirim” mengganti tabel GURU, MAPEL, KELAS, MENGAJAR, JADWAL, KALENDER di spreadsheet dengan data Studio ini (peran guru, wali kelas, siswa, dan akun tidak diubah). Pakai sekali saat awal, selanjutnya edit langsung di spreadsheet.' : 'Mengambil data mengganti data guru, jadwal, dan kalender di Studio perangkat ini.'}</p></section>` : ''}
      <section class="card" style="margin-top:16px"><div class="ch"><h2>Tautan untuk dibagikan</h2></div>${apiUrl() ? `
      ${[['Halaman ujian murid', linkUjian()], ['Halaman pengawas', linkPengawas()], ['Portal orang tua', linkOrtu()]].map(([l, u]) => `<div class="fld" style="margin-top:8px"><label>${l}</label><div class="lnk"><input readonly value="${esc(u)}"><button class="btn sm2" data-cp="${esc(u)}">Salin</button><a class="btn sm2" href="${esc(u)}" target="_blank" rel="noopener">Buka</a></div></div>`).join('')}
      <p class="note">Murid: nomor peserta/NISN + token. Pengawas: akun guru atau kunci pengawas. Orang tua: NISN anak + PIN (dibuat admin lewat menu Sekolah → Buat PIN orang tua).</p>` : '<p class="note">Isi URL server dulu.</p>'}</section>`;
  }
  function hakTeks(p) {
    const h = [];
    if (p.peran.includes('admin')) h.push('semua data dan pengaturan');
    if (p.peran.includes('kepsek')) h.push('melihat semua paket & hasil');
    if (p.peran.includes('wakakur')) h.push('memeriksa & menerbitkan sumatif akhir, melihat semua hasil');
    if (p.peran.includes('guru')) h.push('membuat formatif/sumatif lingkup materi untuk mapel & kelas yang diampu, menyusun sumatif akhir bersama tim mapel');
    if (p.peran.includes('walikelas')) h.push('melihat hasil semua mapel di kelas perwalian');
    if (p.peran.includes('guruwali')) h.push('melihat hasil murid dampingan');
    h.push('mengawasi ujian'); return h.join('; ') + '.';
  }
  const linkOrtu = () => base() + 'ortu/' + (depId() ? '?s=' + depId() : '?api=' + encodeURIComponent(apiUrl()));
  function vPanduan() {
    return `<div class="cols2"><section class="card"><div class="ch"><h2>Format soal di Word</h2><a class="btn pri sm2" href="cbt/contoh-format-soal.docx" download>Unduh contoh .docx</a></div>
      <ol class="sm" style="line-height:1.7"><li>Setiap soal diawali nomor: <code>1.</code> <code>2.</code> … (atau penomoran otomatis Word).</li>
      <li>Pilihan diawali huruf: <code>A.</code> <code>B.</code> … satu per baris, atau sebaris dipisah Tab.</li>
      <li>Di bawah pilihan tulis <code>Kunci: B</code>. PG kompleks: <code>Kunci: A, C</code>. Kunci juga boleh dikumpulkan di akhir dokumen di bawah judul <code>KUNCI JAWABAN</code> (daftar atau tabel <code>1 A, 2 C, …</code>), atau ditempel di kolom <b>Kunci massal</b> saat impor.</li>
      <li>Benar–salah: tanpa pilihan, <code>Kunci: Benar</code> atau <code>Kunci: Salah</code>.</li>
      <li>Isian singkat: tanpa pilihan, <code>Kunci: 25 | dua puluh lima</code> (beberapa jawaban benar dipisah <code>|</code>).</li>
      <li>Uraian: tanpa pilihan dan tanpa kunci, atau tulis <code>Jenis: uraian</code>; isi <code>Kunci:</code> menjadi rubrik untuk guru.</li>
      <li>Opsional: <code>Skor: 2</code> dan <code>Pembahasan: …</code> (tidak dikirim ke murid).</li>
      <li>Judul bagian seperti <code>I. PILIHAN GANDA</code>, <code>II. URAIAN</code> boleh ada; nomor boleh mulai dari 1 lagi.</li>
      <li><b>Gambar</b>: sisipkan biasa (PNG/JPG). Gambar berposisi bebas (<i>floating</i>) dipasang otomatis ke soal terdekat — periksa di layar review. Gambar yang dirangkai dari Shapes/Text Box sebaiknya diganti satu gambar utuh.</li>
      <li><b>Rumus</b>: pakai Insert → Equation. Rumus MathType lama hanya terbaca sebagai gambar.</li>
      <li>Format lembar soal sekolah biasa (kop, petunjuk, penomoran otomatis, pilihan dua kolom “A. … C. …”) sudah dikenali; petunjuk sebelum soal nomor 1 diabaikan.</li></ol></section>
      <section class="card"><div class="ch"><h2>Memasang server sekolah (sekali saja)</h2></div><ol class="sm" style="line-height:1.7">
      <li>Buat Google Spreadsheet baru → <b>Extensions → Apps Script</b>. Tempel isi <a href="apps-script/Code.gs" download>Code.gs</a>, simpan.</li>
      <li>Muat ulang spreadsheet → menu <b>Sekolah → 1. Siapkan / perbarui sistem</b> → beri izin.</li>
      <li><b>Deploy → New deployment → Web app</b>: Execute as <i>Me</i>, Who has access <i>Anyone</i>. Salin URL /exec ke tab ③.</li>
      <li>Admin: di tab ③ buka “Admin tanpa akun”, isi <b>kunci admin</b> (menu Sekolah → 2), lalu <b>Kirim data Studio ke database</b>.</li>
      <li>Di spreadsheet: lengkapi <b>GURU.Peran</b> (admin, kepsek, wakakur, guru, bk), <b>KELAS.Wali kelas</b>, <b>SISWA</b> (NISN, guru wali) — atau menu <b>Isi otomatis wali kelas & guru wali</b> untuk awal.</li>
      <li>Menu <b>Buat akun guru & staf</b> (sheet CETAK_AKUN) dan <b>Buat PIN orang tua</b> (sheet CETAK_PIN). Bagikan, lalu hapus sheet cetaknya.</li>
      <li>Guru masuk di tab ③ dengan akunnya; orang tua membuka <b>Portal orang tua</b>.</li></ol>
      <p class="note">Token tiap paket berganti otomatis setiap 15 menit. Murid yang meninggalkan halaman ujian terkunci sampai pengawas memberi kode buka.</p></section></div>`;
  }

  /* ---------------- bind ---------------- */
  function bindCBT() {
    if (!CB) return;
    const m = $('#main');
    m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; route(); });
    if (tab === 'bank') bindBank(m); else if (tab === 'paket') bindPaket(m); else if (tab === 'server') bindServer(m);
  }
  function bindBank(m) {
    $('#impw').onchange = e => { const f = e.target.files[0]; if (f) imporWord(f); e.target.value = ''; };
    $('#qnew').onclick = () => editSoal({ id: uid(), jenis: 'pg', teks: '', opsi: ['A', 'B', 'C', 'D'].map(id => ({ id, html: '' })), kunci: '', skor: 1, mapel: F.m || mapelGuru(), tingkat: F.t || tingkatGuru(), bab: '', pembahasan: '' }, true);
    $('#fm').onchange = e => { F.m = e.target.value; route(); }; $('#ft').onchange = e => { F.t = e.target.value; route(); };
    $('#fq').oninput = e => { F.q = e.target.value; clearTimeout(bindBank.t); bindBank.t = setTimeout(() => { route(); const q = $('#fq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 350); };
    m.querySelectorAll('[data-pick]').forEach(c => c.onchange = () => { c.checked ? pilih.add(c.dataset.pick) : pilih.delete(c.dataset.pick); route(); });
    m.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editSoal(JSON.parse(JSON.stringify(CB.bank.find(q => q.id === b.dataset.ed)))));
    m.querySelectorAll('[data-del]').forEach(b => b.onclick = () => App.dialog('Hapus soal?', '<p>Soal dihapus dari bank di perangkat ini. Paket yang sudah memakai soal ini tetap menyimpan salinannya.</p>', [['Hapus', ov => { CB.bank = CB.bank.filter(q => q.id !== b.dataset.del); pilih.delete(b.dataset.del); simpan(); ov.remove(); route(); }]]));
    const km = $('#km'); if (km) km.onclick = () => {
      const list = filtered();
      const ov = App.dialog('Isi kunci massal', `<p class="sm">Berlaku untuk <b>${list.length} soal yang sedang tampil</b> (saringan ${esc(MN(F.m) || 'semua mapel')}${F.t ? ', kelas ' + esc(F.t) : ''}${F.q ? ', cari “' + esc(F.q) + '”' : ''}). Nomor 1 = soal berpilihan pertama dalam daftar ini.</p>
        <div class="fld"><label for="kmi">Kunci</label><textarea id="kmi" rows="4" placeholder="1A 2C 3B 4D …  atau  ACBDA…  (PG kompleks: 5 A,C)"></textarea></div>`, [['Terapkan', ov => {
        const n = DocxSoal.terapkanKunci(list, $('#kmi', ov).value); simpan(); ov.remove(); route(); App.toast(n ? `${n} kunci diisi` : 'Tidak ada kunci yang cocok');
      }]]);
      setTimeout(() => $('#kmi', ov).focus(), 50);
    };
    const dp = $('#delp'); if (dp) dp.onclick = () => App.dialog(`Hapus ${pilih.size} soal?`, '<p>Soal terpilih dihapus dari bank di perangkat ini.</p>', [['Hapus', ov => { CB.bank = CB.bank.filter(q => !pilih.has(q.id)); pilih.clear(); simpan(); ov.remove(); route(); }]]);
    const du = $('#dup'); if (du) du.onclick = () => { const d = new Set(kembar()); CB.bank = CB.bank.filter(q => !d.has(q.id)); d.forEach(id => pilih.delete(id)); simpan(); route(); App.toast(`${d.size} soal kembar dihapus`); };
    const all = $('#all'); if (all) all.onclick = () => { filtered().forEach(q => pilih.add(q.id)); route(); };
    const unp = $('#unp'); if (unp) unp.onclick = () => { pilih.clear(); route(); };
    const mkp = $('#mkp'); if (mkp) mkp.onclick = () => { const qs = CB.bank.filter(q => pilih.has(q.id)); editPaket(paketBaru(qs), true); };
    $('#bx').onclick = () => download(new Blob([JSON.stringify({ format: 'studio-kontemplasi-bank-soal', versi: 1, bank: CB.bank }, null, 1)], { type: 'application/json' }), `Bank_Soal_${App.todayISO()}.json`);
    $('#bi').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); const ids = new Set(CB.bank.map(q => q.id)); const add = (j.bank || []).filter(q => q.id && !ids.has(q.id)); CB.bank = CB.bank.concat(add); simpan(); App.toast(`${add.length} soal ditambahkan`); route(); } catch (x) { App.toast('Berkas bank soal tidak valid'); } };
  }
  function paketBaru(qs = []) {
    const p = prof(), a = p && p.ajar[0] ? p.ajar[0] : (g() && g().ajar[0]);
    const mapel = qs[0] ? qs[0].mapel : (a ? a.mapel : mapelGuru());
    return { id: 'pk' + Date.now().toString(36), judul: '', jenis: 'formatif', elemen: '', tp: '', tampilOrtu: true, mapel, kelas: a && a.mapel === mapel ? a.kelas.slice() : [], durasi: 60, dibuka: '', ditutup: '', acakSoal: true, acakOpsi: true, maksPelanggaran: 3, tampilkanNilai: false, soal: qs.map(q => JSON.parse(JSON.stringify(q))), terbit: null };
  }
  function bindPaket(m) {
    $('#pnew').onclick = () => editPaket(paketBaru(), true);
    const P = id => CB.paket.find(p => p.id === id);
    m.querySelectorAll('[data-pe]').forEach(b => b.onclick = () => editPaket(JSON.parse(JSON.stringify(P(b.dataset.pe)))));
    m.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => App.dialog('Hapus paket?', '<p>Paket dihapus dari perangkat ini. Paket yang sudah terbit tetap ada di server sampai dinonaktifkan.</p>', [['Hapus', ov => { CB.paket = CB.paket.filter(p => p.id !== b.dataset.pd); simpan(); ov.remove(); route(); }]]));
    m.querySelectorAll('[data-pv]').forEach(b => b.onclick = () => pratinjau(P(b.dataset.pv)));
    m.querySelectorAll('[data-pub]').forEach(b => b.onclick = () => terbitkan(P(b.dataset.pub)));
    $('#srf').onclick = () => apiUrl() ? muatServer() : (tab = 'server', route());
  }
  function pratinjau(p) { try { localStorage.setItem('cbt:preview', JSON.stringify({ paket: { ...p, mapel: MN(p.mapel) }, soal: p.soal })); } catch (e) { return App.toast('Soal terlalu besar untuk pratinjau'); } window.open('ujian/?preview=1', '_blank'); }
  async function terbitkan(p, paksa) {
    if (!p.soal.length) return App.toast('Paket belum berisi soal');
    if (!p.judul || !p.kelas.length) return App.toast('Isi judul dan kelas paket dulu');
    if (!apiUrl() || (!CB.server.token && !CB.server.key)) { tab = 'server'; route(); return App.toast('Atur server dan masuk dengan akun Anda dulu'); }
    const bad = p.soal.filter(q => (q.jenis === 'pg' || q.jenis === 'bs') && !q.kunci || q.jenis === 'pgk' && !(q.kunci || []).length || q.jenis === 'isian' && !(q.kunci || []).length);
    if (bad.length && !paksa) return App.dialog('Ada soal tanpa kunci', `<p>${bad.length} soal belum punya kunci jawaban, sehingga akan selalu dinilai salah.</p>`, [['Tetap lanjut', ov => { ov.remove(); terbitkan(p, 'kunci'); }]]);
    App.toast('Mengirim ke server…');
    const body = { aksi: 'publikasi', paksa: paksa === true, paket: { id: p.terbit ? p.terbit.id : undefined, judul: p.judul, jenis: p.jenis || 'formatif', mapel: MN(p.mapel), kodeMapel: p.mapel, elemen: p.elemen || '', tp: p.tp || '', tampilOrtu: p.tampilOrtu !== false, kelas: p.kelas, durasi: p.durasi, dibuka: p.dibuka ? new Date(p.dibuka).toISOString() : undefined, ditutup: p.ditutup ? new Date(p.ditutup).toISOString() : undefined, acakSoal: p.acakSoal, acakOpsi: p.acakOpsi, maksPelanggaran: p.maksPelanggaran, tampilkanNilai: p.tampilkanNilai, guru: prof() ? prof().nama : (g() ? g().nama : '') }, soal: p.soal.map(q => ({ id: q.id, jenis: q.jenis, teks: q.teks, opsi: q.opsi, kunci: q.kunci, skor: q.skor, pembahasan: q.pembahasan })) };
    const r = await api(body);
    if (r.perluPaksa) return App.dialog('Paket sudah dikerjakan murid', `<p>${esc(r.pesan)}</p>`, [['Tetap kirim ulang', ov => { ov.remove(); terbitkan(p, true); }]]);
    if (!r.ok) return App.dialog('Belum bisa dikirim', `<p>${esc(r.pesan || 'Gagal')}</p>${r.perluLogin ? '<p class="note">Masuk lagi di tab ③ Server & akun.</p>' : ''}`);
    p.terbit = { id: r.id, token: r.token, status: r.status, waktu: new Date().toISOString() }; simpan(); route();
    if (r.status === 'DIAJUKAN') return App.dialog('Paket diajukan', `<p><b>${esc(p.judul)}</b> (${r.jumlah} soal) sudah dikirim ke server dan menunggu <b>wakakur</b> memeriksa serta menerbitkannya. Murid belum bisa mengerjakan.</p><p class="note">Selama belum diterbitkan, Anda masih bisa mengubah dan mengajukan ulang.</p>`);
    App.dialog('Paket terbit', `<p><b>${esc(p.judul)}</b> sudah ada di server (${r.jumlah} soal).</p><p>ID paket: <code>${esc(r.id)}</code><br>Token awal: <b style="font:700 22px monospace;letter-spacing:.15em">${esc(r.token)}</b></p><p class="note">Token berganti otomatis. Pengawas melihat token terbaru di halaman pengawas.</p><div class="lnk"><input readonly value="${esc(linkUjian())}"><button class="btn sm2" data-cp="${esc(linkUjian())}">Salin tautan ujian</button></div>`);
  }
  function bindServer(m) {
    $('#sv').onclick = async () => {
      CB.server.url = $('#su').value.trim(); simpan();
      const r = await api({ aksi: 'ping' });
      const t = r.ok ? `<span style="color:var(--ok)">✓ Tersambung ke <b>${esc(r.sekolah)}</b> (server v${esc(r.versi)})${/^0\.4/.test(r.versi) ? ' — perbarui Code.gs ke versi terbaru untuk akun & database induk' : ''}</span>` : `<span class="danger">${esc(r.pesan)}</span>`;
      route(); $('#sres').innerHTML = t;
    };
    const li = $('#li'); if (li) { const go = async () => {
      li.disabled = true; const r = await api({ aksi: 'login', username: $('#lu').value.trim(), password: $('#lp').value });
      li.disabled = false; if (!r.ok) return App.toast(r.pesan || 'Gagal masuk');
      CB.server.token = r.token; CB.server.profil = r.profil; simpan();
      const S = App.S(); if (S && (S.gl || []).some(x => String(x.kode) === String(r.profil.kode))) { S.guru = S.gl.find(x => String(x.kode) === String(r.profil.kode)).kode; App.save(); }
      route(); App.toast('Selamat datang, ' + r.profil.nama);
      if (r.profil.wajibGanti) gantiSandi(true);
    }; li.onclick = go; $('#lp').onkeydown = e => { if (e.key === 'Enter') go(); }; }
    const skb = $('#skb'); if (skb) skb.onclick = () => { CB.server.key = $('#sk').value.trim(); simpan(); route(); App.toast('Kunci admin disimpan'); };
    const lo = $('#lo'); if (lo) lo.onclick = async () => { await api({ aksi: 'logout' }); CB.server.token = ''; CB.server.profil = null; simpan(); route(); };
    const gs = $('#gs'); if (gs) gs.onclick = () => gantiSandi(false);
    const tr = $('#tarik'); if (tr) tr.onclick = tarikData;
    const ki = $('#kirim'); if (ki) ki.onclick = kirimData;
  }
  function gantiSandi(wajib) {
    const ov = App.dialog(wajib ? 'Ganti sandi awal' : 'Ganti kata sandi', `${wajib ? '<p>Ini sandi awal dari admin. Ganti dengan sandi milik Anda sendiri (minimal 8 karakter).</p>' : ''}
      <div class="fld"><label>Sandi lama</label><input id="g1" type="password" autocomplete="current-password"></div><div class="fld" style="margin-top:8px"><label>Sandi baru</label><input id="g2" type="password" autocomplete="new-password"></div><div class="fld" style="margin-top:8px"><label>Ulangi sandi baru</label><input id="g3" type="password" autocomplete="new-password"></div>`,
      [['Simpan', async ov => { if ($('#g2', ov).value !== $('#g3', ov).value) return App.toast('Sandi baru tidak sama'); const r = await api({ aksi: 'gantiSandi', lama: $('#g1', ov).value, baru: $('#g2', ov).value }); if (!r.ok) return App.toast(r.pesan); CB.server.profil.wajibGanti = false; simpan(); ov.remove(); App.toast('Sandi diganti'); }]]);
  }
  function dataStudio() {
    const S = App.S(), gl = S.gl || D.guru;
    const jadwal = D.jadwal.map(s => s.jenis === 'kbm' ? { ...s, isi: Object.fromEntries(D.kelas.map(k => [k, App.cell(s, k) || [0, '']]).filter(([, v]) => v && v[0])) } : { ...s });
    return { sekolah: D.sekolah, mapel: D.mapel, kelas: D.kelas, hari: D.hari, guru: gl.map(g => ({ kode: g.kode, nama: g.nama, gol: g.gol, tugas: g.tugas, nip: g.nip || '', ajar: g.ajar })), jadwal, events: S.events || D.events };
  }
  function kirimData() {
    const d = dataStudio();
    App.dialog('Kirim data ke database induk?', `<p>${d.guru.length} guru, ${d.mapel.length} mapel, ${d.kelas.length} kelas, ${d.jadwal.length} slot jadwal, dan ${d.events.length} agenda kalender dari Studio ini akan <b>menggantikan</b> tabel yang sama di spreadsheet sekolah.</p><p class="note">Peran guru, wali kelas, data siswa, dan akun tidak berubah.</p>`, [['Kirim', async ov => {
      ov.remove(); App.toast('Mengirim…'); const r = await api({ aksi: 'kirimDataSekolah', data: d });
      App.toast(r.ok ? `Terkirim: ${r.guru} guru, ${r.mengajar} penugasan, ${r.jadwal} baris jadwal` : r.pesan);
    }]]);
  }
  async function tarikData(konfirm) {
    const r = await api({ aksi: 'dataSekolah' }); if (!r.ok) return App.toast(r.pesan);
    const d = r.data;
    if (!d.guru.length) return App.toast('Database induk belum berisi data guru. Admin perlu “Kirim data Studio ke database” dulu.');
    App.dialog('Ambil data dari database?', `<p>Data Studio di perangkat ini akan diganti dengan data sekolah: ${d.guru.length} guru, ${d.mapel.length} mapel, ${d.kelas.length} kelas, ${d.jadwal.length} slot jadwal, ${d.events.length} agenda.</p><p class="note">Perubahan jadwal/guru yang hanya ada di perangkat ini akan tertimpa. Bank soal & paket tidak berubah. Halaman dimuat ulang.</p>`, [['Ambil & terapkan', ov => {
      const S = App.S(), lama = Object.fromEntries((S.gl || []).map(g => [String(g.kode), g]));
      S.gl = d.guru.map(g => { const o = lama[String(g.kode)] || {}; return { ...g, libur: o.libur || [], pref: o.pref || [], maxHari: o.maxHari || 0, nip: g.nip || o.nip || '' }; });
      S.jedit = {}; S.jgen = null; S.jgenMeta = null; S.events = d.events;
      const me = prof(); if (me && S.gl.some(x => String(x.kode) === String(me.kode))) S.guru = S.gl.find(x => String(x.kode) === String(me.kode)).kode;
      App.save();
      try { localStorage.setItem('sk-induk', JSON.stringify({ sekolah: d.sekolah, mapel: d.mapel.map(m => ({ ...(D.mapel.find(x => x.id === m.id) || {}), ...m, kktp: (D.mapel.find(x => x.id === m.id) || {}).kktp })), kelas: d.kelas, guru: d.guru, jadwal: d.jadwal, events: d.events, ...(d.hari ? { hari: d.hari } : {}), sinkron: new Date().toISOString() })); } catch (e) { return App.toast('Penyimpanan browser penuh'); }
      ov.remove(); setTimeout(() => location.reload(), 300);
    }]]);
  }
  async function muatServer() {
    const el = $('#slist'); el.textContent = 'Memuat…';
    const r = await api({ aksi: 'daftarPaket' });
    if (!r.ok) { el.innerHTML = `<span class="danger">${esc(r.pesan)}</span>`; return; }
    const urut = { DIAJUKAN: 0, DIKEMBALIKAN: 1, TERBIT: 2 };
    const ps = r.paket.sort((a, b) => (urut[a.status] ?? 3) - (urut[b.status] ?? 3));
    el.innerHTML = ps.length ? `<table class="tbl"><tr><th>Paket</th><th>Kelas</th><th>Status</th><th>Murid</th><th></th></tr>${ps.map(p => `<tr><td><b>${esc(p.judul)}</b><br><span class="note">${esc(p.jenisLabel || '')} · ${esc(p.mapel)} · ${p.jumlah} soal · oleh ${esc(p.guru || p.pembuat || '—')}${p.tp ? ' · TP: ' + esc(p.tp) : ''}</span></td><td>${esc(p.kelas.join(', '))}</td>
      <td><span class="chip" style="${STC[p.status] || ''}">${esc(p.status === 'TERBIT' ? (p.aktif ? (p.dibukaSekarang ? 'Dibuka' : 'Terjadwal/ditutup') : 'Nonaktif') : p.status === 'DIAJUKAN' ? 'Menunggu wakakur' : 'Dikembalikan')}</span>${p.token ? `<br><span class="note">token ${esc(p.token)}</span>` : ''}</td>
      <td>${p.sesi.aktif} mengerjakan · ${p.sesi.terkunci} terkunci · ${p.sesi.selesai} selesai</td>
      <td style="white-space:nowrap">${p.status === 'DIAJUKAN' && pemutus() ? `<button class="btn sm2" data-cek="${esc(p.id)}">Periksa</button> <button class="btn pri sm2" data-ok="${esc(p.id)}">Setujui & terbitkan</button> <button class="btn sm2 danger" data-no="${esc(p.id)}">Kembalikan</button>` : ''}
      ${p.status === 'TERBIT' ? `<button class="btn sm2" data-tg="${esc(p.id)}" data-on="${p.aktif ? 0 : 1}">${p.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button> ` : ''}<button class="btn sm2" data-hs="${esc(p.id)}">Hasil</button></td></tr>`).join('')}</table>` : 'Belum ada paket yang bisa Anda lihat di server.';
    el.querySelectorAll('[data-tg]').forEach(b => b.onclick = async () => { const x = await api({ aksi: 'aturPaket', id: b.dataset.tg, aktif: b.dataset.on === '1' }); if (!x.ok) App.toast(x.pesan); muatServer(); });
    el.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => hasil(b.dataset.hs));
    el.querySelectorAll('[data-cek]').forEach(b => b.onclick = async () => { const x = await api({ aksi: 'paketDetail', id: b.dataset.cek }); if (!x.ok) return App.toast(x.pesan); pratinjau({ ...x.paket, mapel: x.paket.kodeMapel || '', soal: x.soal, kelas: x.paket.kelas }); });
    el.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => {
      const p = ps.find(x => x.id === b.dataset.ok); const loc = v => v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
      App.dialog('Setujui & terbitkan', `<p><b>${esc(p.judul)}</b> · ${esc(p.kelas.join(', '))}</p><div class="row"><div class="fld"><label>Dibuka</label><input id="ad" type="datetime-local" value="${loc(p.dibuka)}"></div><div class="fld"><label>Ditutup</label><input id="at" type="datetime-local" value="${loc(p.ditutup)}"></div><div class="fld"><label>Durasi (menit)</label><input id="adu" type="number" value="${p.durasi}" style="width:90px"></div></div>`,
        [['Terbitkan', async ov => { const x = await api({ aksi: 'setujui', id: p.id, dibuka: $('#ad', ov).value ? new Date($('#ad', ov).value).toISOString() : undefined, ditutup: $('#at', ov).value ? new Date($('#at', ov).value).toISOString() : undefined, durasi: +$('#adu', ov).value || p.durasi }); if (!x.ok) return App.toast(x.pesan); ov.remove(); App.toast('Terbit · token ' + x.token); muatServer(); }]]);
    });
    el.querySelectorAll('[data-no]').forEach(b => b.onclick = () => App.dialog('Kembalikan ke tim mapel', '<div class="fld"><label>Catatan perbaikan</label><textarea id="cat" rows="3"></textarea></div>', [['Kembalikan', async ov => { const x = await api({ aksi: 'setujui', id: b.dataset.no, tolak: true, catatan: $('#cat', ov).value }); if (!x.ok) return App.toast(x.pesan); ov.remove(); muatServer(); }]]));
  }
  async function hasil(id) {
    const r = await api({ aksi: 'hasil', id });
    if (!r.ok) return App.toast(r.pesan);
    const hs = r.hasil.sort((a, b) => String(a.kelas).localeCompare(b.kelas) || String(a.nama).localeCompare(b.nama));
    const nilaiObj = h => h.maksObj ? Math.round(h.obj / h.maksObj * 10000) / 100 : 0;
    const rata = hs.length ? Math.round(hs.reduce((s, h) => s + nilaiObj(h), 0) / hs.length * 100) / 100 : 0;
    return App.dialog(`Hasil ${id}`, `<p class="sm">${hs.length} murid yang boleh Anda lihat · rata-rata nilai objektif <b>${rata}</b>. Skor uraian diisi di sheet HASIL (kolom H); nilai akhir dihitung otomatis.</p>
      <table class="tbl"><tr><th>Kelas</th><th>Nama</th><th>Nilai objektif</th><th>Benar</th><th>Salah</th><th>Kosong</th><th>Pelanggaran</th></tr>${hs.map(h => `<tr><td>${esc(h.kelas)}</td><td>${esc(h.nama)}</td><td><b>${nilaiObj(h)}</b></td><td>${h.benar}</td><td>${h.salah}</td><td>${h.kosong}</td><td>${h.pelanggaran}</td></tr>`).join('')}</table>`,
      [['Unduh Excel', () => download(XL.writeXlsx({ Hasil: [['Kelas', 'ID', 'Nama', 'Skor objektif', 'Maks objektif', 'Nilai objektif', 'Benar', 'Salah', 'Kosong', 'Pelanggaran']].concat(hs.map(h => [h.kelas, h.id, h.nama, h.obj, h.maksObj, nilaiObj(h), h.benar, h.salah, h.kosong, h.pelanggaran])) }), `Hasil_${id}.xlsx`)]], 'wide');
  }

  /* ---------------- impor Word ---------------- */
  async function imporWord(f) {
    App.toast('Membaca ' + f.name + '…');
    let r; try { r = await DocxSoal.parse(f); } catch (e) { return App.dialog('Gagal membaca berkas', `<p>${esc(e.message)}</p>`); }
    const meta = { mapel: F.m || mapelGuru(), tingkat: F.t || tingkatGuru(), bab: f.name.replace(/\.docx$/i, '') };
    const qs = r.soal;
    const draw = () => `<div class="row" style="align-items:flex-end;margin-bottom:12px">
        <div class="fld"><label>Mapel</label><select id="im">${D.mapel.map(m => `<option value="${m.id}" ${m.id === meta.mapel ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select></div>
        <div class="fld"><label>Kelas</label><select id="it">${['7', '8', '9'].map(t => `<option ${t === meta.tingkat ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="fld" style="flex:1;min-width:200px"><label>Bab / topik</label><input id="ib" value="${esc(meta.bab)}"></div></div>
      <p class="sm">${qs.length} soal terbaca${r.abaikan ? ` · ${r.abaikan} baris pembuka/petunjuk diabaikan` : ''}. Periksa jenis dan kunci; soal bertanda ⚠ perlu dicek.</p>
      ${(() => { const tanpa = qs.filter(q => !q._skip && q.jenis !== 'uraian' && (Array.isArray(q.kunci) ? !q.kunci.length : !q.kunci)).length; return `<div class="card" style="padding:12px;margin:8px 0;${tanpa ? 'border-color:var(--yel)' : ''}"><div class="fld"><label for="ikm">Kunci massal ${tanpa ? `<span class="danger">· ${tanpa} soal belum berkunci</span>` : '<span style="color:var(--ok)">· semua soal objektif sudah berkunci</span>'}</label>
        <div class="row" style="margin-top:0"><input id="ikm" style="flex:1;min-width:220px" placeholder="mis. 1A 2C 3B 4D …  atau  ACBDA…  (PG kompleks: 5 A,C)" value="${esc(r.kunciMassal || '')}"><button class="btn sm2" id="ikb">Terapkan</button></div>
        <span class="note" style="margin-top:4px">Nomor = urutan soal berpilihan di dokumen (1 = soal pilihan ganda pertama).</span></div></div>`; })()}
      ${r.peringatan.map(w => `<p class="qw">⚠ ${esc(w)}</p>`).join('')}
      ${qs.map((q, i) => `<div class="qc"><div class="hd"><b>${q.no}.</b><select data-j="${i}">${Object.entries(JN).map(([k, l]) => `<option value="${k}" ${q.jenis === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <label class="sm">Kunci <input data-k="${i}" value="${esc(Array.isArray(q.kunci) ? q.kunci.join(q.jenis === 'isian' ? ' | ' : ',') : q.kunci)}" style="width:120px;min-height:32px" ${q.jenis === 'uraian' ? 'disabled' : ''}></label>
        <label class="sm">Skor <input data-s="${i}" type="number" min="0" step="0.5" value="${q.skor}" style="width:70px;min-height:32px"></label>
        <span style="flex:1"></span><label class="sm"><input type="checkbox" data-x="${i}" ${q._skip ? '' : 'checked'}> simpan</label></div>${rq(q, { bahas: true })}</div>`).join('')}`;
    const ov = App.dialog(`Impor: ${f.name}`, `<div id="iw">${draw()}</div>`, [[`Simpan ke bank`, ov => {
      const now = new Date().toISOString(); let n = 0, lewat = 0; const ada = new Set(CB.bank.map(q => q.mapel + '#' + sidik(q)));
      qs.forEach(q => { if (q._skip) return; if (ada.has(meta.mapel + '#' + sidik(q))) { lewat++; return; } n++; CB.bank.push({ id: uid(), jenis: q.jenis, teks: q.teks, opsi: q.opsi, kunci: q.kunci, skor: q.skor, pembahasan: q.pembahasan, peringatan: q.peringatan, mapel: meta.mapel, tingkat: meta.tingkat, bab: meta.bab, sumber: f.name, dibuat: now }); });
      simpan(); ov.remove(); tab = 'bank'; F.m = meta.mapel; F.t = meta.tingkat; route(); App.toast(`${n} soal masuk bank` + (lewat ? ` · ${lewat} sudah ada, dilewati` : ''));
    }]], 'wide');
    const w = $('#iw', ov);
    const rebind = () => {
      $('#im', w).onchange = e => meta.mapel = e.target.value; $('#it', w).onchange = e => meta.tingkat = e.target.value; $('#ib', w).oninput = e => meta.bab = e.target.value;
      w.querySelectorAll('[data-j]').forEach(s => s.onchange = () => { const q = qs[+s.dataset.j]; ubahJenis(q, s.value); w.innerHTML = draw(); rebind(); });
      w.querySelectorAll('[data-k]').forEach(s => s.onchange = () => { const q = qs[+s.dataset.k]; aturKunci(q, s.value); w.innerHTML = draw(); rebind(); });
      w.querySelectorAll('[data-s]').forEach(s => s.onchange = () => qs[+s.dataset.s].skor = +s.value || 1);
      w.querySelectorAll('[data-x]').forEach(s => s.onchange = () => qs[+s.dataset.x]._skip = !s.checked);
      $('#ikb', w).onclick = () => { r.kunciMassal = $('#ikm', w).value; const n = DocxSoal.terapkanKunci(qs, r.kunciMassal); w.innerHTML = draw(); rebind(); App.toast(n ? `${n} kunci diterapkan` : 'Tidak ada kunci yang cocok'); };
    };
    rebind();
  }
  function ubahJenis(q, j) {
    if (j === 'bs') { q.opsi = [{ id: 'B', html: 'Benar' }, { id: 'S', html: 'Salah' }]; q.kunci = ''; }
    else if (j === 'isian' || j === 'uraian') { q.opsi = []; q.kunci = j === 'isian' ? [] : ''; }
    else { if (!q.opsi.length || q.jenis === 'bs') q.opsi = ['A', 'B', 'C', 'D'].map(id => ({ id, html: '' })); q.kunci = j === 'pgk' ? (Array.isArray(q.kunci) ? q.kunci : q.kunci ? [q.kunci] : []) : (Array.isArray(q.kunci) ? q.kunci[0] || '' : q.kunci); }
    q.jenis = j; q.peringatan = [];
  }
  function aturKunci(q, v) {
    v = String(v || '').trim();
    if (q.jenis === 'isian') q.kunci = v.split(/\s*\|\s*/).filter(Boolean);
    else if (q.jenis === 'pgk') q.kunci = (v.toUpperCase().match(/[A-H]/g) || []);
    else if (q.jenis === 'bs') q.kunci = /^b/i.test(v) ? 'B' : /^s/i.test(v) ? 'S' : '';
    else q.kunci = (v.toUpperCase().match(/[A-H]/) || [''])[0];
    q.peringatan = (q.peringatan || []).filter(w => !/kunci/i.test(w));
  }

  /* ---------------- ubah soal ---------------- */
  function editSoal(q, baru) {
    const draw = () => `<div class="row" style="align-items:flex-end">
      <div class="fld"><label>Jenis</label><select id="ej">${Object.entries(JN).map(([k, l]) => `<option value="${k}" ${q.jenis === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="fld"><label>Mapel</label><select id="em">${D.mapel.map(m => `<option value="${m.id}" ${m.id === q.mapel ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select></div>
      <div class="fld"><label>Kelas</label><select id="et">${['7', '8', '9'].map(t => `<option ${t === q.tingkat ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="fld"><label>Skor</label><input id="es" type="number" min="0" step="0.5" value="${q.skor}" style="width:80px"></div>
      <div class="fld" style="flex:1;min-width:160px"><label>Bab / topik</label><input id="eb" value="${esc(q.bab || '')}"></div></div>
      <div class="etb" role="toolbar" aria-label="Format teks"><button type="button" data-cmd="bold" title="Tebal"><b>B</b></button><button type="button" data-cmd="italic" title="Miring"><i>I</i></button><button type="button" data-cmd="underline" title="Garis bawah"><u>U</u></button><button type="button" data-cmd="superscript" title="Pangkat">x²</button><button type="button" data-cmd="subscript" title="Indeks">x₂</button><span class="sep"></span><button type="button" data-img title="Sisipkan gambar di posisi kursor">🖼 Sisipkan gambar</button><span class="note" style="margin:0">Klik gambar untuk mengganti, mengubah ukuran, atau menghapus. Gambar juga bisa ditempel (Ctrl+V) atau diseret ke kotak.</span></div>
      <div class="fld" style="margin-top:6px"><label>Teks soal</label><div class="ed qb" id="etx" contenteditable="true">${q.teks}</div></div>
      ${q.jenis === 'pg' || q.jenis === 'pgk' ? `<div class="fld" style="margin-top:12px"><label>Pilihan & kunci (${q.jenis === 'pgk' ? 'centang semua yang benar' : 'pilih satu yang benar'})</label>
        ${q.opsi.map((o, i) => `<div class="row" style="align-items:flex-start;margin-top:6px"><input type="${q.jenis === 'pgk' ? 'checkbox' : 'radio'}" name="ek" data-ok="${o.id}" ${(Array.isArray(q.kunci) ? q.kunci.includes(o.id) : q.kunci === o.id) ? 'checked' : ''} style="margin-top:12px" aria-label="Kunci ${o.id}"><b style="margin-top:10px">${o.id}.</b><div class="ed qb" data-oh="${i}" contenteditable="true" style="flex:1">${o.html}</div><button class="btn sm2" data-or="${i}" aria-label="Hapus pilihan">✕</button></div>`).join('')}
        <button class="btn sm2" id="eao" style="margin-top:8px;align-self:flex-start">+ Pilihan</button></div>` : ''}
      ${q.jenis === 'bs' ? `<div class="fld" style="margin-top:12px"><label>Kunci</label><select id="ebs"><option value="">—</option><option value="B" ${q.kunci === 'B' ? 'selected' : ''}>Benar</option><option value="S" ${q.kunci === 'S' ? 'selected' : ''}>Salah</option></select></div>` : ''}
      ${q.jenis === 'isian' ? `<div class="fld" style="margin-top:12px"><label>Jawaban benar (pisahkan dengan |)</label><input id="eis" value="${esc((q.kunci || []).join(' | '))}"></div>` : ''}
      <div class="fld" style="margin-top:12px"><label>${q.jenis === 'uraian' ? 'Kunci / rubrik untuk guru' : 'Pembahasan (tidak dikirim ke murid)'}</label><div class="ed qb" id="ebh" contenteditable="true">${q.pembahasan || ''}</div></div>`;
    const ov = App.dialog(baru ? 'Soal baru' : 'Ubah soal', `<div id="ew">${draw()}</div>`, [['Simpan', ov => {
      ambil();
      q.opsi.forEach(o => o.id = o.id); if (!q.teks.trim()) return App.toast('Teks soal masih kosong');
      q.peringatan = [];
      const i = CB.bank.findIndex(x => x.id === q.id); if (i >= 0) CB.bank[i] = q; else CB.bank.unshift(q);
      simpan(); ov.remove(); route(); App.toast('Soal disimpan');
    }]], 'wide');
    const w = $('#ew', ov);
    pasangEditor(w, ov);
    const ambil = () => {
      w.querySelectorAll('img.pilih').forEach(i => i.classList.remove('pilih'));
      q.teks = $('#etx', w).innerHTML.trim(); q.pembahasan = $('#ebh', w).innerHTML.trim(); q.skor = +$('#es', w).value || 1; q.bab = $('#eb', w).value; q.mapel = $('#em', w).value; q.tingkat = $('#et', w).value;
      w.querySelectorAll('[data-oh]').forEach(d => q.opsi[+d.dataset.oh].html = d.innerHTML.trim());
      const ks = [...w.querySelectorAll('[data-ok]:checked')].map(c => c.dataset.ok);
      if (q.jenis === 'pg') q.kunci = ks[0] || ''; else if (q.jenis === 'pgk') q.kunci = ks;
      if ($('#ebs', w)) q.kunci = $('#ebs', w).value; if ($('#eis', w)) q.kunci = $('#eis', w).value.split(/\s*\|\s*/).filter(Boolean);
    };
    const rebind = () => {
      $('#ej', w).onchange = e => { ambil(); ubahJenis(q, e.target.value); w.innerHTML = draw(); rebind(); };
      const ao = $('#eao', w); if (ao) ao.onclick = () => { ambil(); q.opsi.push({ id: 'ABCDEFGH'[q.opsi.length] || 'H', html: '' }); w.innerHTML = draw(); rebind(); };
      w.querySelectorAll('[data-or]').forEach(b => b.onclick = () => { ambil(); q.opsi.splice(+b.dataset.or, 1); q.opsi.forEach((o, i) => o.id = 'ABCDEFGH'[i]); q.kunci = q.jenis === 'pgk' ? [] : ''; w.innerHTML = draw(); rebind(); });
    };
    rebind();
  }

  /* ---------------- editor: format & gambar ---------------- */
  async function bacaGambar(file) {
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
    if (/svg|gif/.test(file.type)) return url;
    try {
      const img = new Image(); img.src = url; await img.decode();
      const w = Math.min(img.naturalWidth, 1000), h = Math.round(img.naturalHeight * w / img.naturalWidth);
      if (img.naturalWidth <= 1000 && file.size < 250000) return url;
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      const out = c.toDataURL('image/webp', 0.85); return out.length < url.length ? out : url;
    } catch (e) { return url; }
  }
  function pilihFile(cb) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }
  function pasangEditor(w, ov) {
    let lastEd = null, range = null, bar = null, sel = null;
    const simpanPosisi = () => { const s = getSelection(); if (s.rangeCount && w.contains(s.anchorNode)) { range = s.getRangeAt(0).cloneRange(); lastEd = s.anchorNode.nodeType === 1 ? s.anchorNode.closest('.ed') : s.anchorNode.parentElement.closest('.ed'); } };
    const sisip = async (file, ed) => {
      const src = await bacaGambar(file); const html = `<img src="${src}" alt="" style="max-width:100%">`;
      ed = ed || lastEd || $('#etx', w); ed.focus();
      if (range && ed.contains(range.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); document.execCommand('insertHTML', false, html); }
      else ed.insertAdjacentHTML('beforeend', `<p style="text-align:center">${html}</p>`);
      simpanPosisi();
    };
    const tutupBar = () => { if (bar) bar.remove(); bar = null; if (sel) sel.classList.remove('pilih'); sel = null; };
    const bukaBar = img => {
      tutupBar(); sel = img; img.classList.add('pilih');
      bar = document.createElement('div'); bar.className = 'imgbar';
      bar.innerHTML = '<button data-ia="ganti">Ganti gambar</button><button data-ia="kecil">− Perkecil</button><button data-ia="besar">+ Perbesar</button><button data-ia="tengah">Rata tengah</button><button data-ia="kiri">Rata kiri</button><button data-ia="hapus" style="color:var(--bad)">Hapus</button>';
      const body = ov.querySelector('.body'); body.style.position = 'relative'; body.appendChild(bar);
      const r = img.getBoundingClientRect(), b = body.getBoundingClientRect();
      bar.style.top = (r.top - b.top + body.scrollTop - bar.offsetHeight - 6 < 0 ? r.bottom - b.top + body.scrollTop + 6 : r.top - b.top + body.scrollTop - bar.offsetHeight - 6) + 'px';
      bar.style.left = Math.max(8, r.left - b.left) + 'px';
      bar.onclick = e => {
        const a = e.target.dataset.ia; if (!a) return; e.preventDefault(); e.stopPropagation();
        const wNow = img.getBoundingClientRect().width;
        if (a === 'ganti') pilihFile(async f => { img.src = await bacaGambar(f); img.removeAttribute('width'); tutupBar(); });
        if (a === 'kecil' || a === 'besar') { img.setAttribute('width', Math.max(40, Math.round(wNow * (a === 'kecil' ? 0.8 : 1.25)))); img.style.maxWidth = '100%'; bukaBar(img); }
        if (a === 'tengah' || a === 'kiri') { const p = img.closest('p,div.ed > *') || img.parentElement; if (p && !p.classList.contains('ed')) p.style.textAlign = a === 'tengah' ? 'center' : 'left'; else img.outerHTML = `<p style="text-align:${a === 'tengah' ? 'center' : 'left'}">${img.outerHTML}</p>`; tutupBar(); }
        if (a === 'hapus') { img.remove(); tutupBar(); }
      };
    };
    w.addEventListener('keyup', simpanPosisi); w.addEventListener('mouseup', simpanPosisi);
    w.addEventListener('click', e => {
      const img = e.target.closest('.ed img'); if (img) { e.preventDefault(); bukaBar(img); return; }
      if (!e.target.closest('.imgbar')) tutupBar();
      const c = e.target.closest('[data-cmd]'); if (c) { if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } document.execCommand(c.dataset.cmd); simpanPosisi(); }
      if (e.target.closest('[data-img]')) pilihFile(f => sisip(f));
    });
    w.addEventListener('mousedown', e => { if (e.target.closest('.etb button')) e.preventDefault(); });
    w.addEventListener('paste', e => {
      const ed = e.target.closest('.ed'); if (!ed) return;
      const f = [...(e.clipboardData.files || [])].find(x => /^image\//.test(x.type));
      e.preventDefault();
      if (f) { simpanPosisi(); sisip(f, ed); return; }
      const t = e.clipboardData.getData('text/plain'); document.execCommand('insertText', false, t);
    });
    w.addEventListener('dragover', e => { if (e.target.closest('.ed')) e.preventDefault(); });
    w.addEventListener('drop', e => {
      const ed = e.target.closest('.ed'); const f = [...(e.dataTransfer.files || [])].find(x => /^image\//.test(x.type)); if (!ed || !f) return;
      e.preventDefault(); const r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null; if (r) { range = r; lastEd = ed; } sisip(f, ed);
    });
  }

  /* ---------------- ubah paket ---------------- */
  function editPaket(p, baru) {
    p.jenis = p.jenis || 'formatif'; if (p.tampilOrtu == null) p.tampilOrtu = true;
    const loc = v => v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    let elemen = [];
    const me = prof(), batasi = me && !pemutus();
    const mapelBoleh = () => batasi ? D.mapel.filter(m => me.ajar.some(a => a.mapel === m.id)) : D.mapel;
    const kelasBoleh = () => { if (!batasi) return D.kelas; const a = me.ajar.filter(x => x.mapel === p.mapel); if (AKHIR.includes(p.jenis)) { const t = new Set(a.flatMap(x => x.kelas.map(k => k[0]))); return D.kelas.filter(k => t.has(k[0])); } return D.kelas.filter(k => a.some(x => x.kelas.includes(k))); };
    const muatElemen = async () => { const cp = await App.loadCP(); const m = D.mapel.find(x => x.id === p.mapel); elemen = [...new Set(cp.filter(c => c.m === (m && m.cp || p.mapel) && c.fase === 'D').map(c => c.elemen))]; const sel = $('#pel', ov); if (sel) sel.innerHTML = `<option value="">— pilih elemen —</option>` + elemen.map(e => `<option ${e === p.elemen ? 'selected' : ''}>${esc(e)}</option>`).join(''); };
    if (batasi && !mapelBoleh().some(m => m.id === p.mapel) && mapelBoleh()[0]) p.mapel = mapelBoleh()[0].id;
    const draw = () => `<div class="row" style="align-items:flex-end">
      <div class="fld" style="flex:2;min-width:220px"><label>Judul</label><input id="pj" value="${esc(p.judul)}" placeholder="mis. Formatif TP 2.1 Getaran & Gelombang"></div>
      <div class="fld"><label>Jenis ujian</label><select id="pjn">${Object.entries(JU).map(([k, l]) => `<option value="${k}" ${p.jenis === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      ${AKHIR.includes(p.jenis) ? `<p class="note" style="margin-top:6px">Sumatif akhir disusun tim guru mapel di tingkat ini, lalu ${pemutus() ? 'Anda (wakakur/admin) menerbitkannya.' : '<b>diajukan ke wakakur</b> yang memeriksa dan menerbitkannya.'}</p>` : ''}
      <div class="row" style="align-items:flex-end;margin-top:10px">
      <div class="fld"><label>Mapel</label><select id="pm">${mapelBoleh().map(m => `<option value="${m.id}" ${m.id === p.mapel ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select></div>
      <div class="fld" style="flex:1;min-width:200px"><label>Elemen CP (fase D)</label><select id="pel"><option value="">${p.elemen ? esc(p.elemen) : 'memuat…'}</option></select></div>
      <div class="fld"><label>Durasi (menit)</label><input id="pdu" type="number" min="5" value="${p.durasi}" style="width:100px"></div></div>
      <div class="fld" style="margin-top:10px"><label>Tujuan pembelajaran (TP) yang diukur</label><input id="ptp" value="${esc(p.tp || '')}" placeholder="mis. 2.1 Peserta didik dapat menjelaskan ciri-ciri getaran"></div>
      <div class="fld" style="margin-top:10px"><label>Kelas peserta${batasi ? ' <span class="note">(hanya kelas yang Anda ampu untuk mapel ini)</span>' : ''}</label><div class="kpills">${kelasBoleh().map(k => `<label><input type="checkbox" data-kl="${k}" ${p.kelas.includes(k) ? 'checked' : ''}>${k}</label>`).join('') || '<span class="note">Anda tidak mengampu mapel ini.</span>'}</div></div>
      <div class="row" style="margin-top:10px;align-items:flex-end"><div class="fld"><label>Dibuka</label><input id="pdb" type="datetime-local" value="${loc(p.dibuka)}"></div><div class="fld"><label>Ditutup</label><input id="pdt" type="datetime-local" value="${loc(p.ditutup)}"></div>
      <div class="fld"><label>Batas pelanggaran</label><input id="pmx" type="number" min="0" value="${p.maksPelanggaran}" style="width:90px"></div></div>
      <div class="row" style="margin-top:10px"><label><input type="checkbox" id="pas" ${p.acakSoal ? 'checked' : ''}> Acak urutan soal</label><label><input type="checkbox" id="pao" ${p.acakOpsi ? 'checked' : ''}> Acak urutan pilihan</label><label><input type="checkbox" id="ptn" ${p.tampilkanNilai ? 'checked' : ''}> Tampilkan nilai ke murid setelah selesai</label><label><input type="checkbox" id="pto" ${p.tampilOrtu !== false ? 'checked' : ''}> Tampilkan hasil di portal orang tua</label></div>
      <p class="note">Batas pelanggaran 0 = tidak pernah dikumpulkan paksa (tetap terkunci tiap pelanggaran). Kosongkan jadwal untuk membuka sejak diterbitkan selama 7 hari.</p>
      <div class="ch" style="margin-top:14px"><h3 style="margin:0">Soal (${p.soal.length}) · skor maks ${p.soal.reduce((s, q) => s + (+q.skor || 1), 0)}</h3><button class="btn sm2" id="padd">+ Tambah dari bank</button></div>
      ${p.soal.map((q, i) => `<div class="qc"><div class="hd"><b>${i + 1}.</b><span class="chip">${JN[q.jenis]}</span><span class="chip">skor ${q.skor}</span><span style="flex:1"></span><button class="btn sm2" data-up="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn sm2" data-dn="${i}" ${i < p.soal.length - 1 ? '' : 'disabled'}>↓</button><button class="btn sm2 danger" data-rm="${i}">Keluarkan</button></div>${rq(q)}</div>`).join('') || '<p class="note">Belum ada soal.</p>'}`;
    const ov = App.dialog(baru ? 'Paket baru' : 'Ubah paket', `<div id="pw">${draw()}</div>`, [['Simpan paket', ov => {
      ambil(); if (!p.judul) return App.toast('Isi judul paket');
      const i = CB.paket.findIndex(x => x.id === p.id); if (i >= 0) CB.paket[i] = p; else CB.paket.unshift(p);
      pilih.clear(); simpan(); ov.remove(); tab = 'paket'; route(); App.toast('Paket disimpan');
    }]], 'wide');
    const w = $('#pw', ov);
    const ambil = () => {
      p.judul = $('#pj', w).value.trim(); p.mapel = $('#pm', w).value; p.durasi = +$('#pdu', w).value || 60; p.jenis = $('#pjn', w).value; p.tp = $('#ptp', w).value.trim(); p.elemen = $('#pel', w).value || p.elemen || ''; p.tampilOrtu = $('#pto', w).checked;
      p.kelas = [...w.querySelectorAll('[data-kl]:checked')].map(c => c.dataset.kl);
      p.dibuka = $('#pdb', w).value ? new Date($('#pdb', w).value).toISOString() : ''; p.ditutup = $('#pdt', w).value ? new Date($('#pdt', w).value).toISOString() : '';
      p.maksPelanggaran = +$('#pmx', w).value || 0; p.acakSoal = $('#pas', w).checked; p.acakOpsi = $('#pao', w).checked; p.tampilkanNilai = $('#ptn', w).checked;
    };
    const rebind = () => {
      $('#pjn', w).onchange = () => { ambil(); w.innerHTML = draw(); rebind(); muatElemen(); };
      $('#pm', w).onchange = () => { ambil(); p.elemen = ''; const kb = kelasBoleh(); p.kelas = p.kelas.filter(k => kb.includes(k)); w.innerHTML = draw(); rebind(); muatElemen(); };
      w.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { ambil(); const i = +b.dataset.up; [p.soal[i - 1], p.soal[i]] = [p.soal[i], p.soal[i - 1]]; w.innerHTML = draw(); rebind(); });
      w.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { ambil(); const i = +b.dataset.dn; [p.soal[i + 1], p.soal[i]] = [p.soal[i], p.soal[i + 1]]; w.innerHTML = draw(); rebind(); });
      w.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { ambil(); p.soal.splice(+b.dataset.rm, 1); w.innerHTML = draw(); rebind(); });
      $('#padd', w).onclick = () => {
        ambil(); const ada = new Set(p.soal.map(q => q.id));
        const cand = CB.bank.filter(q => !ada.has(q.id) && (!p.mapel || q.mapel === p.mapel));
        const sel = new Set();
        const o2 = App.dialog('Tambah soal dari bank', cand.length ? cand.map(q => `<label class="qc" style="display:block;cursor:pointer"><div class="hd"><input type="checkbox" data-c="${q.id}"><span class="chip">${JN[q.jenis]}</span>${q.bab ? `<span class="chip">${esc(q.bab)}</span>` : ''}<span class="chip">kelas ${esc(q.tingkat)}</span></div>${rq(q)}</label>`).join('') : '<p>Tidak ada soal lain untuk mapel ini di bank.</p>', [['Tambahkan', o2 => { cand.filter(q => sel.has(q.id)).forEach(q => p.soal.push(JSON.parse(JSON.stringify(q)))); o2.remove(); w.innerHTML = draw(); rebind(); }]], 'wide');
        o2.querySelectorAll('[data-c]').forEach(c => c.onchange = () => c.checked ? sel.add(c.dataset.c) : sel.delete(c.dataset.c));
      };
    };
    rebind(); muatElemen();
  }

  document.addEventListener('click', e => { const b = e.target.closest('[data-cp]'); if (b) { copy(b.dataset.cp); } });
  VIEWS.cbt = [vCBT, bindCBT];
  muat();
})();
