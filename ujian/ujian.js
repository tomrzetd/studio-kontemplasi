/* Studio Kontemplasi CBT — halaman ujian murid. Lisensi MIT.
   Alamat server: ?s=<ID deployment Apps Script> atau ?api=<URL lengkap /exec>.
   Mode pratinjau guru: ?preview=1 (soal diambil dari Studio di perangkat yang sama, tanpa server). */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app');
  const Q = new URLSearchParams(location.search);
  const LS = { get: k => { try { return JSON.parse(localStorage.getItem('cbt:' + k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem('cbt:' + k, JSON.stringify(v)); } catch (e) { } }, del: k => { try { localStorage.removeItem('cbt:' + k); } catch (e) { } } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PREVIEW = Q.has('preview');
  let API = Q.get('api') || (Q.get('s') ? `https://script.google.com/macros/s/${Q.get('s')}/exec` : LS.get('api'));
  if (API && !PREVIEW) LS.set('api', API);
  let dev = LS.get('dev'); if (!dev) { dev = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); LS.set('dev', dev); }
  const native = window.CBTNative || null;   // jembatan aplikasi Android CBT (bila ada)

  /* ---------- server ---------- */
  async function api(body, tries = 3) {
    if (PREVIEW) return previewApi(body);
    let last;
    for (let i = 0; i < tries; i++) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
        const res = await fetch(API, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ctl.signal });
        clearTimeout(t);
        const j = await res.json();
        if (j && j.sibuk) { last = j; await sleep(1500 + Math.random() * 2500); continue; }
        net(true); return j;
      } catch (e) { last = { ok: false, offline: true, pesan: 'Tidak ada koneksi ke server.' }; await sleep(1000 + i * 1500); }
    }
    net(false); return last;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let online = true;
  function net(v) { online = v; const d = $('#net'); if (d) { d.className = 'dot ' + (v ? (S && S.dirty ? 'warn' : 'ok') : 'bad'); d.title = v ? 'Tersambung' : 'Offline — jawaban tetap tersimpan di perangkat'; } }

  /* ---------- mode pratinjau (tanpa server) ---------- */
  function previewApi(b) {
    const pv = LS.get('preview') || {};
    if (b.aksi === 'masuk') return { ok: true, sesi: 'preview', peserta: { id: 'PRATINJAU', nama: 'Pratinjau Guru', kelas: (pv.paket && pv.paket.kelas || []).join(', ') }, paket: { id: 'preview', judul: pv.paket ? pv.paket.judul : 'Pratinjau', mapel: pv.paket ? pv.paket.mapel : '', durasi: pv.paket ? pv.paket.durasi : 60, acakSoal: false, acakOpsi: false, maksPelanggaran: pv.paket ? pv.paket.maksPelanggaran : 3, jumlah: (pv.soal || []).length }, soal: (pv.soal || []).map(q => ({ id: q.id, jenis: q.jenis, teks: q.teks, opsi: q.opsi, skor: q.skor })), jawaban: {}, ragu: [], status: 'AKTIF', pelanggaran: 0, sisa: (pv.paket ? pv.paket.durasi : 60) * 60 };
    if (b.aksi === 'lapor') return { ok: true, status: 'TERKUNCI', pelanggaran: (S.pelanggaran || 0) + 1, maks: S.paket.maksPelanggaran, alasan: b.kejadian };
    if (b.aksi === 'buka') return b.kode === '1234' ? { ok: true, status: 'AKTIF' } : { ok: false, pesan: 'Di pratinjau, kode buka = 1234' };
    if (b.aksi === 'selesai') return { ok: true, status: 'SELESAI', alasan: 'pratinjau' };
    return { ok: true, status: S ? S.status : 'AKTIF', sisa: S ? Math.max(0, Math.round((S.deadline - Date.now()) / 1000)) : 0 };
  }

  /* ---------- keadaan ---------- */
  let S = PREVIEW ? null : LS.get('state');   // {sesi, peserta, paket, soal, order, optOrder, jawaban, ragu, idx, deadline, status, pelanggaran, alasan, dirty, mulaiSah}
  const save = () => { if (!PREVIEW) LS.set('state', S); };
  function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function sanitize(html) {
    const d = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
    d.querySelectorAll('script,iframe,object,embed,link,style,form,input,button').forEach(n => n.remove());
    d.querySelectorAll('*').forEach(n => { for (const a of Array.from(n.attributes)) { if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name); } });
    return d.body.firstChild.innerHTML;
  }
  function terima(r) {
    const seed = rng(r.sesi);
    const ids = r.soal.map(q => q.id);
    S = {
      sesi: r.sesi, peserta: r.peserta, paket: r.paket,
      soal: Object.fromEntries(r.soal.map(q => [q.id, { ...q, teks: sanitize(q.teks), opsi: (q.opsi || []).map(o => ({ id: o.id, html: sanitize(o.html) })) }])),
      order: r.paket.acakSoal ? shuffle(ids, seed) : ids,
      optOrder: Object.fromEntries(r.soal.map(q => [q.id, (r.paket.acakOpsi && (q.jenis === 'pg' || q.jenis === 'pgk')) ? shuffle((q.opsi || []).map(o => o.id), seed) : (q.opsi || []).map(o => o.id)])),
      jawaban: r.jawaban || {}, ragu: r.ragu || [], idx: 0, deadline: Date.now() + r.sisa * 1000,
      status: r.status, pelanggaran: r.pelanggaran || 0, alasan: r.alasan || '', dirty: false, mulai: false, fs: 0
    };
    save();
  }

  /* ---------- tampilan: masuk ---------- */
  function brand() { return `<div class="brand"><div class="lg">CBT</div><div><b>Ujian Berbasis Komputer</b><span class="mute sm" id="skl">${esc(LS.get('sekolah') || 'Studio Kontemplasi')}</span></div></div>`; }
  function vMasuk(msg) {
    exitExamMode();
    const needApi = !API && !PREVIEW;
    app.innerHTML = `<div class="wrap" style="max-width:480px">${brand()}
      <div class="card"><h1>Masuk ujian</h1><p class="mute sm">Ketik nomor peserta dan token yang diberikan pengawas.</p>
      ${msg ? `<div class="err" role="alert">${esc(msg)}</div>` : ''}
      <form id="f" autocomplete="off">
        ${needApi ? `<div class="fld"><label for="ap">Alamat server ujian</label><input class="inp" id="ap" placeholder="https://script.google.com/macros/s/…/exec" required></div>` : ''}
        <div class="fld"><label for="np">Nomor peserta</label><input class="inp" id="np" inputmode="text" autocapitalize="characters" placeholder="contoh: 9A-07" value="${esc(LS.get('np') || '')}" required ${PREVIEW ? 'value="PRATINJAU" readonly' : ''}></div>
        <div class="fld"><label for="tk">Token</label><input class="inp token" id="tk" maxlength="6" autocapitalize="characters" placeholder="••••••" ${PREVIEW ? 'value="PREVIEW" readonly' : 'required'}></div>
        <button class="btn pri full" id="go">Masuk</button>
      </form></div>
      <p class="mute sm" style="text-align:center;margin-top:14px"><span class="dot ok" id="net"></span> ${PREVIEW ? 'Mode pratinjau guru — tidak tersambung ke server' : 'Jawaban otomatis tersimpan, termasuk saat sinyal putus.'}</p></div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault();
      if (needApi) { API = $('#ap').value.trim(); LS.set('api', API); }
      const np = $('#np').value.trim().toUpperCase(), tk = $('#tk').value.trim().toUpperCase();
      LS.set('np', PREVIEW ? '' : np);
      const b = $('#go'); b.disabled = true; b.textContent = 'Memeriksa…';
      const r = await api({ aksi: 'masuk', id_peserta: np, token: tk, perangkat: dev });
      if (!r || !r.ok) { vMasuk(r ? r.pesan : 'Gagal masuk.'); return; }
      terima(r); vKonfirmasi();
    };
    if (!PREVIEW && API && !LS.get('sekolah')) api({ aksi: 'ping' }, 1).then(r => { if (r && r.ok && r.sekolah) { LS.set('sekolah', r.sekolah); const el = $('#skl'); if (el) el.textContent = r.sekolah; } });
    if (PREVIEW) setTimeout(() => $('#f').requestSubmit(), 50);
  }

  /* ---------- tampilan: konfirmasi ---------- */
  function vKonfirmasi() {
    const p = S.paket, menit = Math.round((S.deadline - Date.now()) / 60000);
    const lanjut = Object.keys(S.jawaban).length > 0;
    app.innerHTML = `<div class="wrap" style="max-width:560px">${brand()}<div class="card">
      <span class="chip">${esc(p.mapel || 'Ujian')}</span><h1 style="margin-top:8px">${esc(p.judul)}</h1>
      <div class="kv"><span class="mute">Nama</span><b>${esc(S.peserta.nama)}</b><span class="mute">Kelas</span><b>${esc(S.peserta.kelas)}</b><span class="mute">Jumlah soal</span><b>${p.jumlah || S.order.length}</b><span class="mute">Sisa waktu</span><b>${menit} menit</b></div>
      <h2>Aturan</h2><ol class="rules sm">
        <li>Ujian berjalan di layar penuh. <b>Jangan pindah aplikasi, membuka tab lain, atau menutup layar penuh.</b></li>
        <li>Setiap pelanggaran mengunci ujian sampai pengawas memberi <b>kode buka</b>.</li>
        ${p.maksPelanggaran > 0 ? `<li>Jika pelanggaran lebih dari <b>${p.maksPelanggaran} kali</b>, ujian otomatis dikumpulkan.</li>` : ''}
        <li>Jawaban tersimpan otomatis. Jika sinyal putus, teruskan saja; jawaban dikirim saat tersambung lagi.</li>
        <li>Masuk dari HP lain akan mengunci ujian.</li></ol>
      <label style="display:flex;gap:10px;align-items:flex-start;margin:14px 0"><input type="checkbox" id="ck" style="width:22px;height:22px"> <span>Saya <b>${esc(S.peserta.nama)}</b> dan saya memahami aturan di atas.</span></label>
      <button class="btn pri full" id="st" disabled>${lanjut ? 'Lanjutkan ujian' : 'Mulai ujian'}</button>
      <button class="btn ghost full" id="bk" style="margin-top:8px">Bukan saya</button></div></div>`;
    $('#ck').onchange = e => $('#st').disabled = !e.target.checked;
    $('#bk').onclick = () => { LS.del('state'); S = null; vMasuk(); };
    $('#st').onclick = () => { fullscreen(); S.mulai = true; save(); vUjian(); };
  }

  /* ---------- layar penuh & deteksi ---------- */
  let fsRequested = false;
  function fullscreen() {
    fsRequested = true;
    const el = document.documentElement;
    try { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { const pr = f.call(el, { navigationUI: 'hide' }); if (pr && pr.catch) pr.catch(() => { }); } } catch (e) { }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => { }); } catch (e) { }
  }
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) && !native;
  let armedAt = 0, baseW = 0, guard = false;
  function arm(ms = 1800) { armedAt = Date.now() + ms; baseW = window.innerWidth; }
  function armed() { return S && S.status === 'AKTIF' && S.mulai && !guard && Date.now() > armedAt && $('.exam'); }
  function pelanggaran(kejadian) {
    if (!armed()) return;
    if (PREVIEW) { toast('Pratinjau: terdeteksi "' + kejadian + '". Kode buka pratinjau: 1234'); }
    S.status = 'TERKUNCI'; S.alasan = kejadian; S.pelanggaran++; S.pendingLapor = (S.pendingLapor || []).concat([{ kejadian, t: Date.now() }]); save();
    showLock(); kirimLapor();
  }
  async function kirimLapor() {
    while (S && S.pendingLapor && S.pendingLapor.length) {
      const ev = S.pendingLapor[0];
      const r = await api({ aksi: 'lapor', sesi: S.sesi, kejadian: ev.kejadian, rincian: 'terdeteksi ' + new Date(ev.t).toLocaleTimeString('id-ID'), jawaban: S.jawaban, ragu: S.ragu });
      if (!r || r.offline) { showLock(); await sleep(5000); continue; }
      S.pendingLapor.shift();
      if (r.status === 'SELESAI') { S.status = 'SELESAI'; save(); return vSelesai(r); }
      if (r.ok) { S.status = r.status; S.pelanggaran = r.pelanggaran; save(); }
      showLock();
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') pelanggaran('Meninggalkan halaman ujian (pindah aplikasi/tab atau layar dimatikan)'); });
  window.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus() && document.visibilityState === 'visible') pelanggaran('Fokus pindah ke jendela atau aplikasi lain'); }, 400));
  const onFs = () => { if (S && S.mulai) { if (isFs()) S.fs = 1; else if (S.fs && fsSupported()) pelanggaran('Keluar dari layar penuh'); } };
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
  window.addEventListener('resize', () => { if (baseW && window.innerWidth < baseW * 0.7) pelanggaran('Layar dibagi atau jendela diperkecil'); else if (window.innerWidth > baseW) baseW = window.innerWidth; });
  ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'].forEach(ev => document.addEventListener(ev, e => { if ($('.exam') && !(ev === 'paste' && e.target.matches('textarea'))) e.preventDefault(); }));
  document.addEventListener('keydown', e => { if ($('.exam') && (e.ctrlKey || e.metaKey) && /^[cvxpsua]$/i.test(e.key) && !e.target.matches('input,textarea')) e.preventDefault(); });
  window.CBT_native = (jenis, rincian) => { if (jenis === 'pelanggaran') pelanggaran(String(rincian || 'Aplikasi Android melaporkan pelanggaran')); };
  function enterExamMode() { if (native && native.kunci) try { native.kunci(true); } catch (e) { } }
  function exitExamMode() { if (native && native.kunci) try { native.kunci(false); } catch (e) { } }

  /* ---------- tampilan: ujian ---------- */
  function terjawab(id) { const v = S.jawaban[id]; return !(v == null || v === '' || (Array.isArray(v) && !v.length)); }
  function vUjian() {
    if (S.status === 'SELESAI') return vSelesai({});
    enterExamMode();
    document.body.style.setProperty('--fs', (LS.get('fs') || 1.05) + 'rem');
    app.innerHTML = `<div class="exam">${PREVIEW ? '<div class="preview-tag">PRATINJAU</div>' : ''}
      <div class="top"><div class="ttl"><b>${esc(S.paket.judul)}</b><span>${esc(S.peserta.nama)} · ${esc(S.peserta.kelas)}</span></div>
      <span class="dot ok" id="net"></span><div class="timer" id="tm">--:--</div><button class="ib" id="nv" aria-label="Daftar soal">☰</button></div>
      <div class="qwrap" id="qw"></div>
      <div class="bar"><button class="btn" id="pv">‹ Kembali</button><button class="btn ragu" id="rg">Ragu</button><button class="btn pri" id="nx">Lanjut ›</button></div></div>`;
    $('#pv').onclick = () => go(S.idx - 1); $('#nx').onclick = () => S.idx === S.order.length - 1 ? daftar(true) : go(S.idx + 1);
    $('#rg').onclick = () => { const id = S.order[S.idx]; S.ragu = S.ragu.includes(id) ? S.ragu.filter(x => x !== id) : S.ragu.concat(id); S.dirty = true; save(); render(); };
    $('#nv').onclick = () => daftar(false);
    arm(); render(); tick(); if (S.status === 'TERKUNCI') showLock();
    if (fsSupported() && !isFs() && !fsRequested && S.status === 'AKTIF') {
      S.fs = 0; const ov = document.createElement('div'); ov.className = 'sheet';
      ov.innerHTML = `<div class="pane" style="text-align:center"><h2>Lanjutkan ujian</h2><p class="mute">Ujian harus dikerjakan dalam layar penuh.</p><button class="btn pri full" id="lfs">Masuk layar penuh</button></div>`;
      document.body.appendChild(ov); guard = true;
      $('#lfs', ov).onclick = () => { fullscreen(); ov.remove(); setTimeout(() => { guard = false; arm(1500); }, 400); };
    }
    if (S.pendingLapor && S.pendingLapor.length) kirimLapor();
  }
  function go(i) { if (i < 0 || i >= S.order.length) return; S.idx = i; save(); render(); window.scrollTo(0, 0); }
  function render() {
    const id = S.order[S.idx], q = S.soal[id], v = S.jawaban[id];
    const label = { pg: 'Pilihan ganda', pgk: 'Pilih semua jawaban yang benar', bs: 'Benar atau salah', isian: 'Isian singkat', uraian: 'Uraian' }[q.jenis] || '';
    let body = '';
    if (q.jenis === 'pg' || q.jenis === 'pgk') {
      const multi = q.jenis === 'pgk', ord = S.optOrder[id] || q.opsi.map(o => o.id), byId = Object.fromEntries(q.opsi.map(o => [o.id, o]));
      body = `<div class="opts" role="${multi ? 'group' : 'radiogroup'}">${ord.map((oid, i) => { const o = byId[oid]; const on = multi ? (Array.isArray(v) && v.includes(oid)) : v === oid; return `<button class="opt ${multi ? 'multi' : ''} ${on ? 'on' : ''}" data-o="${esc(oid)}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on}"><span class="L">${multi ? (on ? '✓' : '') : 'ABCDEFGH'[i]}</span><span class="tx">${o.html}</span></button>`; }).join('')}</div>`;
    } else if (q.jenis === 'bs') {
      body = `<div class="bsrow">${[['B', 'Benar'], ['S', 'Salah']].map(([k, t]) => `<button class="opt ${v === k ? 'on' : ''}" data-o="${k}" role="radio" aria-checked="${v === k}"><span class="L">${k}</span><span class="tx">${t}</span></button>`).join('')}</div>`;
    } else if (q.jenis === 'isian') body = `<input class="ans-in" id="ai" placeholder="Ketik jawaban singkat" value="${esc(v || '')}" autocomplete="off">`;
    else body = `<textarea class="ans-in" id="ai" placeholder="Tulis jawabanmu di sini">${esc(v || '')}</textarea>`;
    $('#qw').innerHTML = `<div class="qhead"><span class="qno">Soal ${S.idx + 1} dari ${S.order.length}</span><span class="chip ${q.jenis === 'pgk' ? 'warn' : ''}">${label}</span><span style="flex:1"></span><button class="btn ghost" id="fm" style="min-height:36px;padding:0 10px" aria-label="Perkecil huruf">A−</button><button class="btn ghost" id="fp" style="min-height:36px;padding:0 10px" aria-label="Perbesar huruf">A+</button></div>
      <div class="prog" aria-hidden="true"><i style="width:${Math.round(S.order.filter(terjawab).length / S.order.length * 100)}%"></i></div>
      <div class="card" style="margin-top:12px"><div class="qbody">${q.teks}</div>${body}</div>`;
    $('#qw').querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const o = b.dataset.o;
      if (q.jenis === 'pgk') { const a = Array.isArray(S.jawaban[id]) ? S.jawaban[id].slice() : []; S.jawaban[id] = a.includes(o) ? a.filter(x => x !== o) : a.concat(o).sort(); }
      else S.jawaban[id] = S.jawaban[id] === o ? '' : o;
      S.dirty = true; save(); render();
    });
    const ai = $('#ai'); if (ai) ai.oninput = () => { S.jawaban[id] = ai.value; S.dirty = true; save(); };
    const fs = d => { const n = Math.min(1.6, Math.max(.9, (LS.get('fs') || 1.05) + d)); LS.set('fs', n); document.body.style.setProperty('--fs', n + 'rem'); };
    $('#fm').onclick = () => fs(-.1); $('#fp').onclick = () => fs(.1);
    $('#pv').disabled = S.idx === 0;
    $('#nx').textContent = S.idx === S.order.length - 1 ? 'Selesai ✓' : 'Lanjut ›';
    $('#rg').classList.toggle('on', S.ragu.includes(id));
    net(online);
  }
  function daftar(akhir) {
    const n = S.order.length, sudah = S.order.filter(terjawab).length, rg = S.ragu.length;
    const ov = document.createElement('div'); ov.className = 'sheet';
    ov.innerHTML = `<div class="pane" role="dialog" aria-label="Daftar soal"><h2>${akhir ? 'Kumpulkan jawaban?' : 'Daftar soal'}</h2>
      <p class="sm mute">${sudah} dari ${n} soal terjawab${rg ? ` · ${rg} ragu-ragu` : ''}.${akhir && sudah < n ? ` <b style="color:var(--bad)">${n - sudah} soal belum dijawab.</b>` : ''}</p>
      <div class="legend"><span><i style="background:var(--ok-soft);border-color:var(--ok)"></i>Terjawab</span><span><i style="background:var(--warn-soft);border-color:var(--warn)"></i>Ragu-ragu</span><span><i></i>Belum</span></div>
      <div class="grid">${S.order.map((id, i) => `<button data-i="${i}" class="${S.ragu.includes(id) ? 'rg' : terjawab(id) ? 'ans' : ''} ${i === S.idx ? 'cur' : ''}">${i + 1}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="tt" style="flex:1">Kembali mengerjakan</button><button class="btn pri" id="kp" style="flex:1">Kumpulkan</button></div></div>`;
    document.body.appendChild(ov);
    ov.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { ov.remove(); go(+b.dataset.i); } else if (e.target === ov || e.target.id === 'tt') ov.remove(); };
    $('#kp', ov).onclick = () => { ov.remove(); konfirmasiKumpul(); };
  }
  function konfirmasiKumpul() {
    const ov = document.createElement('div'); ov.className = 'sheet';
    const kosong = S.order.length - S.order.filter(terjawab).length;
    ov.innerHTML = `<div class="pane"><h2>Yakin mengumpulkan?</h2><p>${kosong ? `Masih ada <b>${kosong}</b> soal kosong. ` : ''}Setelah dikumpulkan, jawaban tidak bisa diubah.</p><div style="display:flex;gap:8px"><button class="btn" id="no" style="flex:1">Batal</button><button class="btn pri" id="ya" style="flex:1">Ya, kumpulkan</button></div></div>`;
    document.body.appendChild(ov);
    $('#no', ov).onclick = () => ov.remove();
    $('#ya', ov).onclick = async () => { $('#ya', ov).disabled = true; $('#ya', ov).textContent = 'Mengirim…'; guard = true; await kumpul('dikumpulkan murid'); ov.remove(); };
  }
  async function kumpul(alasan) {
    S.selesaiDiminta = alasan; save();
    for (let i = 0; i < 30; i++) {
      const r = await api({ aksi: 'selesai', sesi: S.sesi, jawaban: S.jawaban, ragu: S.ragu, alasan });
      if (r && r.ok) { S.status = 'SELESAI'; save(); return vSelesai(r); }
      if (r && !r.offline && r.pesan) { toast(r.pesan); break; }
      toast('Menunggu koneksi untuk mengirim jawaban…'); await sleep(4000);
    }
    guard = false;
  }

  /* ---------- kunci ---------- */
  function showLock() {
    let el = $('.lock');
    if (S.status !== 'TERKUNCI') { if (el) el.remove(); return; }
    const pending = S.pendingLapor && S.pendingLapor.length;
    const html = `<div class="box"><div class="big">🔒</div><h1 style="margin:10px 0 6px">Ujian terkunci</h1>
      <p style="opacity:.9">${esc(S.alasan || 'Terdeteksi meninggalkan halaman ujian.')}</p>
      <p class="sm" style="opacity:.8">Pelanggaran ke-${S.pelanggaran}${S.paket.maksPelanggaran > 0 ? ` dari batas ${S.paket.maksPelanggaran}` : ''}. ${pending ? 'Mengirim laporan ke pengawas…' : 'Minta <b>kode buka</b> kepada pengawas.'}</p>
      <input class="inp" id="kb" inputmode="numeric" maxlength="4" placeholder="····" autocomplete="off" ${pending ? 'disabled' : ''}>
      <button class="btn full" id="kbb" ${pending ? 'disabled' : ''}>Buka</button><p class="sm" id="kbm" style="min-height:1.4em"></p></div>`;
    if (!el) { el = document.createElement('div'); el.className = 'lock'; el.setAttribute('role', 'alertdialog'); document.body.appendChild(el); }
    el.innerHTML = html;
    const go = async () => {
      const kode = $('#kb', el).value.trim(); if (kode.length !== 4) return;
      guard = true; fullscreen();
      $('#kbb', el).disabled = true; $('#kbm', el).textContent = 'Memeriksa…';
      const r = await api({ aksi: 'buka', sesi: S.sesi, kode });
      if (r && r.ok && r.status === 'AKTIF') { S.status = 'AKTIF'; S.alasan = ''; if (r.sisa != null) S.deadline = Date.now() + r.sisa * 1000; save(); el.remove(); setTimeout(() => { guard = false; arm(1500); }, 300); toast('Ujian dibuka. Lanjutkan.'); }
      else if (r && r.status === 'SELESAI') { vSelesai(r); }
      else { guard = false; $('#kbb', el).disabled = false; $('#kbm', el).textContent = r ? r.pesan || 'Gagal.' : 'Tidak ada koneksi.'; }
    };
    $('#kbb', el).onclick = go; $('#kb', el).onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  /* ---------- waktu & sinkron ---------- */
  let tickT = 0, nextSync = Date.now() + 20000;
  function tick() {
    clearTimeout(tickT);
    if (!S || S.status === 'SELESAI') return;
    const left = Math.max(0, Math.round((S.deadline - Date.now()) / 1000));
    const tm = $('#tm'); if (tm) { const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = left % 60; tm.textContent = (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); tm.classList.toggle('low', left <= 300); }
    if (left === 0 && S.status !== 'SELESAI' && !S.selesaiDiminta) { guard = true; toast('Waktu habis. Jawaban dikumpulkan.'); kumpul('waktu habis'); return; }
    if (Date.now() >= nextSync) sync();
    tickT = setTimeout(tick, 1000);
  }
  let syncing = false;
  async function sync(force) {
    if (syncing || !S || PREVIEW) return; syncing = true; nextSync = Date.now() + 30000 + Math.random() * 20000;
    try {
      if (!S.dirty && !force) { const r = await api({ aksi: 'status', sesi: S.sesi }, 1); apply(r); return; }
      const snap = JSON.stringify(S.jawaban);
      const r = await api({ aksi: 'simpan', sesi: S.sesi, jawaban: S.jawaban, ragu: S.ragu }, 2);
      if (r && r.ok && JSON.stringify(S.jawaban) === snap) { S.dirty = false; save(); }
      apply(r);
    } finally { syncing = false; net(online); }
  }
  function apply(r) {
    if (!r || !r.ok) return;
    if (r.sisa != null && r.status !== 'SELESAI') S.deadline = Date.now() + r.sisa * 1000;
    if (r.status === 'SELESAI' && S.status !== 'SELESAI') { S.status = 'SELESAI'; save(); return vSelesai(r); }
    if (r.status === 'TERKUNCI' && S.status !== 'TERKUNCI') { S.status = 'TERKUNCI'; S.alasan = r.alasan || 'Dikunci oleh server'; S.pelanggaran = r.pelanggaran; save(); showLock(); }
    if (r.status === 'AKTIF' && S.status === 'TERKUNCI' && !(S.pendingLapor && S.pendingLapor.length)) { S.status = 'AKTIF'; save(); showLock(); }
    save();
  }
  window.addEventListener('online', () => { net(true); if (S && S.mulai) sync(true); });
  window.addEventListener('offline', () => net(false));

  /* ---------- selesai ---------- */
  function vSelesai(r) {
    exitExamMode(); clearTimeout(tickT);
    try { document.exitFullscreen && isFs() && document.exitFullscreen(); } catch (e) { }
    const nama = S ? S.peserta.nama : '', judul = S ? S.paket.judul : '';
    LS.del('state');
    $('.lock') && $('.lock').remove();
    app.innerHTML = `<div class="wrap done"><div class="ring">✓</div><h1>Jawaban sudah dikumpulkan</h1>
      <p class="mute">${esc(nama)} · ${esc(judul)}</p>
      ${r && r.nilai != null ? `<div class="card" style="max-width:360px;margin:16px auto"><div class="mute sm">Nilai ${r.adaUraian ? 'soal objektif' : ''}</div><div class="score">${r.nilai}</div><div class="sm mute">Benar ${r.benar} · Salah ${r.salah} · Kosong ${r.kosong}</div>${r.adaUraian ? '<p class="sm">Soal uraian akan dinilai guru.</p>' : ''}</div>` : ''}
      ${r && r.alasan && r.alasan !== 'dikumpulkan murid' && r.alasan !== 'pratinjau' ? `<p class="chip warn">${esc(r.alasan)}</p>` : ''}
      <p class="mute sm" style="margin-top:20px">Terima kasih. Halaman ini boleh ditutup.</p>
      ${PREVIEW ? '<button class="btn" onclick="location.reload()">Ulangi pratinjau</button>' : ''}</div>`;
    S = null;
  }

  function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 3500); }

  /* ---------- mulai ---------- */
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !PREVIEW) navigator.serviceWorker.register('sw.js').catch(() => { });
  if (S && S.sesi && S.status !== 'SELESAI') {
    if (S.mulai) { vUjian(); api({ aksi: 'status', sesi: S.sesi }, 1).then(apply); }
    else vKonfirmasi();
  } else vMasuk();
})();
