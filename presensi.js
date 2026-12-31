/* Studio Kontemplasi — menu Presensi (kartu MIFARE + isian wali kelas). Lisensi MIT.
   Data presensi ada di server sekolah (Apps Script). Alat tap: ESP32 + RC522, lihat docs/PRESENSI-MIFARE.md. */
(() => {
  'use strict';
  const { esc, I, NAV, VIEWS, route, copy, download } = App;
  const $ = (s, r = document) => r.querySelector(s);
  I.presensi = '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h3M6.5 16.5c.6-1.2 1.5-1.8 2.5-1.8s1.9.6 2.5 1.8"/>';
  NAV.splice(NAV.length - 1, 0, ['Siswa', [['presensi', 'Presensi kartu', 'baru']]]);

  const ST = { H: ['Hadir', 'ok'], T: ['Terlambat', 'y'], S: ['Sakit', 'b'], I: ['Izin', 'v'], A: ['Alpa', 'warn'], D: ['Dispensasi', 'b'], '-': ['Belum tercatat', ''] };
  const chip = s => `<span class="chip ${ST[s] ? ST[s][1] : ''}">${esc(ST[s] ? ST[s][0] : s)}</span>`;
  const hariIni = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 10); };
  const awalSemester = t => (+t.slice(5, 7) >= 7 ? t.slice(0, 4) + '-07-01' : t.slice(0, 4) + '-01-01');
  const P = { hak: null, memuat: false, galat: '', tab: 'harian', kelas: '', tanggal: hariIni(), data: null, rekap: null, dari: '', sampai: '', alat: null, kartuKelas: '', kartuData: null, pantau: false, kunciBaru: null, monitorHidup: false, monitorMemuat: false, monitorAwal: null, monitorData: [], monitorGalat: '', monitorJam: '', monitorTerakhir: null };
  let timer = null;
  const api = b => Akun.api(b);

  async function muatHak() {
    P.memuat = true; P.galat = '';
    const r = await api({ aksi: 'presensi', op: 'hak' });
    P.memuat = false;
    if (!r.ok) { P.galat = r.pesan || 'Gagal memuat.'; } else {
      P.hak = r.hak; P.tanggal = r.hariIni || P.tanggal;
      P.kelas = P.kelas || (r.hak.lihat[0] || (r.hak.dampingan ? '@dampingan' : ''));
      P.kartuKelas = P.kartuKelas || r.hak.kartu.find(k => (r.hak.jumlahKartuKelas || {})[k] > 0) || r.hak.kartu[0] || '';
      P.dari = awalSemester(P.tanggal); P.sampai = P.tanggal;
      if (!r.hak.lihat.length && !r.hak.dampingan) P.tab = r.hak.alat ? 'alat' : 'harian';
      if (P.kelas) await muatHarian(false);
    }
    if (location.hash === '#presensi') route();
  }
  async function muatHarian(rr = true) {
    if (!P.kelas) return;
    const r = await api({ aksi: 'presensi', op: 'harian', kelas: P.kelas, tanggal: P.tanggal });
    P.data = r.ok ? r : { galat: r.pesan };
    if (rr && location.hash === '#presensi') route();
  }

  // Polling hanya saat tab monitor dibuka. Pengambilan pertama membuat
  // baseline supaya transaksi lama tidak dianggap sebagai notifikasi baru.
  async function muatMonitor() {
    if (P.monitorMemuat || !Akun.masuk() || Akun.demo()) return;
    P.monitorMemuat = true;
    try {
      const r = await api({ aksi: 'presensi', op: 'pantauTap' });
      if (!r.ok) { P.monitorGalat = r.pesan || 'Monitor tap belum tersedia. Perbarui deployment Apps Script.'; return; }
      P.monitorGalat = '';
      const list = Array.isArray(r.terbaru) ? r.terbaru : [];
      const max = list.reduce((n, a) => Math.max(n, Number(a.urut) || 0), 0);
      if (P.monitorAwal !== null && P.monitorHidup) {
        const newEntries = list.filter(a => Number(a.urut) > P.monitorAwal).sort((a,b) => a.urut - b.urut);
        if (newEntries.length) {
          const item = newEntries[newEntries.length - 1];
          P.monitorTerakhir = item;
          App.toast((newEntries.length > 1 ? newEntries.length + ' tap baru · ' : 'Tap kartu · ') +
            item.nama + ' (' + item.kelas + ') ' + item.jam);
        }
      }
      P.monitorAwal = Math.max(P.monitorAwal || 0, max);
      P.monitorData = list;
      P.monitorJam = new Date().toLocaleTimeString('id-ID', {hour:'2-digit',minute:'2-digit',second:'2-digit'});
    } catch (err) {
      P.monitorGalat = 'Koneksi monitor terputus. Periksa server dan coba lagi.';
    } finally {
      P.monitorMemuat = false;
      if (location.hash === '#presensi' && P.tab === 'monitor') route();
    }
  }

  /* ---------------- tampilan ---------------- */
  const css = `<style>
  .prs .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}.prs .tabs button{border:1px solid var(--line);background:var(--card);border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer}.prs .tabs button.on{background:var(--pri);color:#fff;border-color:var(--pri)}
  .prs .tool{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px}.prs .tool .fld{margin:0}.prs .tool select,.prs .tool input{min-height:40px}
  .prs .sum{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px}.prs .sum .chip{font-size:13px;padding:5px 12px}
  .prs .tbl{width:100%;border-collapse:collapse;font-size:13.5px}.prs .tbl th,.prs .tbl td{border-bottom:1px solid var(--line);padding:7px 8px;text-align:left;vertical-align:top}.prs .tbl th{font-size:12px;color:var(--mute);font-weight:700}
  .prs .tbl td.n{text-align:right;font-variant-numeric:tabular-nums}.prs .scroll{overflow-x:auto}
  .prs .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--line)}.prs .dot.on{background:var(--ok)}
  .stp{display:flex;gap:6px;flex-wrap:wrap}.stp button{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:8px 12px;font-weight:700;cursor:pointer}.stp button.on{outline:2px solid var(--pri)}
  .kfg{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;background:var(--soft);border-radius:10px;padding:10px 12px;white-space:pre-wrap;word-break:break-all}
  .prs .tap-highlight{border:2px solid var(--ok);border-radius:16px;padding:16px;background:var(--soft);margin:10px 0 16px}
  .prs .tap-events{display:grid;gap:8px}.prs .tap-event{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px;border:1px solid var(--line);border-radius:12px}.prs .tap-event b{flex:1}.prs .tap-event small{color:var(--mute)}
  </style>`;

  function vPresensi() {
    const head = `<div class="ph"><div><h1>Presensi kartu</h1><p class="lede">Murid menempelkan kartu MIFARE di alat gerbang (ESP32 + RC522). Jam masuk/pulang tercatat otomatis; wali kelas melengkapi Sakit, Izin, Alpa. Orang tua melihat kehadiran anak di portal.</p></div></div>`;
    if (Akun.demo()) return `${css}<div class="page prs">${head}<section class="card"><p>Presensi membutuhkan <b>server sekolah</b> (Apps Script v0.7) karena datanya datang dari alat tap. Keluar dari mode demo dan masuk dengan akun untuk memakainya.</p><p class="note">Panduan pemasangan alat: <code>docs/PRESENSI-MIFARE.md</code> di repositori.</p></section></div>`;
    if (!Akun.url()) return `${css}<div class="page prs">${head}<section class="card"><p>Alamat server sekolah belum diisi. Buka <a href="#akun">Akun & server</a>.</p></section></div>`;
    if (!P.hak) { if (!P.memuat && !P.galat) muatHak(); return `${css}<div class="page prs">${head}<section class="card">${P.galat ? `<p class="danger">${esc(P.galat)}</p><p class="note">Server mungkin masih versi lama. Perbarui Code.gs ke v0.7 lalu jalankan menu Sekolah → 1. Siapkan / perbarui sistem.</p><button class="btn sm2" id="pul">Coba lagi</button>` : '<p>Memuat…</p>'}</section></div>`; }
    const H = P.hak, bisaLihat = H.lihat.length || H.dampingan;
    const tabs = [bisaLihat && ['harian', 'Harian'], bisaLihat && ['rekap', 'Rekap'], H.kartu.length && ['kartu', 'Kartu murid'], H.alat && ['alat', 'Alat tap'], H.monitorTap && ['monitor', 'Monitor tap · Piket']].filter(Boolean);
    if (!tabs.some(t => t[0] === P.tab)) P.tab = tabs[0] ? tabs[0][0] : 'harian';
    if (!tabs.length) return `${css}<div class="page prs">${head}<section class="card"><p>Akun Anda belum punya akses presensi. Presensi bisa dilihat wali kelas, guru mapel (kelas yang diajar), guru wali, BK, piket, kesiswaan, wakakur, dan kepala sekolah.</p></section></div>`;
    const body = { harian: vHarian, rekap: vRekap, kartu: vKartu, alat: vAlat, monitor: vMonitor }[P.tab]();
    return `${css}<div class="page prs">${head}<div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${P.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
  }
  const opsiKelas = (list, cur, damp) => `${list.map(k => `<option ${k === cur ? 'selected' : ''}>${esc(k)}</option>`).join('')}${damp ? `<option value="@dampingan" ${cur === '@dampingan' ? 'selected' : ''}>Murid dampingan saya</option>` : ''}`;

  function vHarian() {
    const H = P.hak, d = P.data, hari = d && !d.galat ? d.hari : '';
    const tool = `<div class="tool"><div class="fld"><label for="pk">Kelas</label><select id="pk">${opsiKelas(H.lihat, P.kelas, H.dampingan)}</select></div>
      <div class="fld"><label for="pt">Tanggal</label><input type="date" id="pt" value="${esc(P.tanggal)}" max="${hariIni()}"></div>
      <button class="btn sm2" id="pr">Muat ulang</button>
      ${P.tanggal === hariIni() ? `<label class="sm" style="display:flex;gap:6px;align-items:center;min-height:40px"><input type="checkbox" id="pp" ${P.pantau ? 'checked' : ''}> Pantau langsung (30 dtk)</label>` : ''}</div>`;
    if (!d) return tool + '<p>Memuat…</p>';
    if (d.galat) return tool + `<p class="danger">${esc(d.galat)}</p>`;
    const bisaUbahKelas = P.kelas !== '@dampingan' && H.ubah.includes(P.kelas);
    const sum = Object.entries(d.ringkas).filter(([, n]) => n).map(([s, n]) => `<span class="chip ${ST[s][1]}">${ST[s][0]}: ${n}</span>`).join('');
    const info = d.sekolah ? (d.aturan ? `${esc(hari)} · masuk ${esc(d.aturan.masuk)}${d.aturan.toleransi ? ` (+${d.aturan.toleransi} mnt)` : ''} · pulang ${esc(d.aturan.pulang)}` : esc(hari)) : `<b>${esc(hari)}: bukan hari sekolah</b> (libur/akhir pekan)`;
    const rows = d.siswa.map((s, i) => `<tr><td class="n">${s.absen || i + 1}</td><td><b>${esc(s.nama)}</b>${P.kelas === '@dampingan' ? ` <span class="sm">${esc(s.kelas)}</span>` : ''}</td>
      <td title="${s.kartu ? 'Kartu terdaftar' : 'Belum punya kartu'}"><span class="dot ${s.kartu ? 'on' : ''}"></span></td><td>${esc(s.masuk || '–')}${s.terlambat ? ` <span class="sm danger">+${s.terlambat}′</span>` : ''}</td><td>${esc(s.pulang || '–')}</td>
      <td>${chip(s.status)}</td><td class="sm">${esc(s.alasan || '')}</td><td>${s.bolehUbah ? `<button class="btn sm2" data-ubah="${esc(s.id)}">Ubah</button>` : ''}</td></tr>`).join('');
    return `${tool}<p class="sm" style="margin:0 0 6px">${info}</p><div class="sum">${sum}</div>
      ${bisaUbahKelas && d.sekolah && d.ringkas['-'] ? `<div class="row" style="margin-bottom:10px"><button class="btn sm2" id="palpa">Tandai ${d.ringkas['-']} yang belum tercatat sebagai Alpa</button></div>` : ''}
      <div class="scroll"><table class="tbl"><thead><tr><th>No</th><th>Nama</th><th>Kartu</th><th>Masuk</th><th>Pulang</th><th>Status</th><th>Keterangan</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8">Tidak ada murid.</td></tr>'}</tbody></table></div>
      <p class="note">“Belum tercatat” berarti tidak ada tap dan belum ada keterangan; bukan otomatis Alpa. ${bisaUbahKelas ? 'Anda bisa mengisi Sakit/Izin/Alpa/Dispensasi beserta keterangan; semua perubahan tercatat di sheet LOG.' : 'Hanya wali kelas, kesiswaan, dan piket yang bisa mengubah.'}</p>`;
  }
  function vMonitor() {
    const label = { hadir: 'Hadir', terlambat: 'Terlambat', pulang: 'Pulang', pulang_awal: 'Pulang lebih awal' };
    const row = x => '<div class="tap-event"><span class="chip ' + (x.hasil === 'terlambat' ? 'y' : 'ok') + '">' +
      esc(label[x.hasil] || x.hasil) + '</span><b>' + esc(x.nama) + '</b>' +
      '<span>' + esc(x.kelas) + '</span><span>' + esc(x.jam) + '</span>' +
      (x.tertunda ? '<small>Sinkronisasi offline</small>' : '') + '</div>';
    const active = P.monitorHidup;
    const latest = P.monitorTerakhir;
    return '<section class="card"><div class="ch"><div><h2>Monitor tap petugas piket</h2>' +
      '<p class="sm">Semua kelas · dari data Apps Script sekolah, bukan simulasi. Pengecekan setiap 12 detik ketika tab aktif.</p></div>' +
      '<span class="chip ' + (active ? 'ok' : '') + '">' + (active ? '● Memantau' : '○ Dijeda') + '</span></div>' +
      '<div class="row" style="margin:12px 0"><button class="btn pri sm2" id="tapMulai">' +
      (active ? 'Jeda pemantauan' : 'Mulai pemantauan') + '</button>' +
      '<button class="btn sm2" id="tapRefresh">Muat transaksi</button>' +
      '<span class="sm">Pemeriksaan terakhir: ' + esc(P.monitorJam || 'belum ada') + '</span></div>' +
      (P.monitorGalat ? '<p class="danger">' + esc(P.monitorGalat) + '</p>' : '') +
      (latest && active ? '<div class="tap-highlight" role="status" aria-live="polite"><b>🔔 TAP BARU DITERIMA</b>' +
        row(latest) + '</div>' : '') +
      '<h3 style="margin:16px 0 10px">Aktivitas kartu hari ini</h3><div class="tap-events">' +
      (P.monitorData.length ? P.monitorData.map(row).join('') :
        '<p class="sm">Belum ada transaksi tap hari ini. Mulai pemantauan sebelum siswa menempelkan kartu.</p>') +
      '</div><p class="note">Notifikasi hanya muncul untuk tap baru setelah tombol Mulai ditekan. Tidak memerlukan izin notifikasi OS, ' +
      'tidak berjalan ketika halaman ditutup, dan bukan push instan. Pembacaan alat dan server tetap perlu berhasil terlebih dahulu.</p></section>';
  }

  function vRekap() {
    const H = P.hak, r = P.rekap;
    const tool = `<div class="tool"><div class="fld"><label for="rk">Kelas</label><select id="rk">${opsiKelas(H.lihat, P.kelas, H.dampingan)}</select></div>
      <div class="fld"><label for="rd">Dari</label><input type="date" id="rd" value="${esc(P.dari)}"></div><div class="fld"><label for="rs">Sampai</label><input type="date" id="rs" value="${esc(P.sampai)}" max="${hariIni()}"></div>
      <button class="btn pri sm2" id="rgo">Tampilkan</button>${r && !r.galat ? '<button class="btn sm2" id="rcsv">Unduh CSV</button>' : ''}</div>`;
    if (!r) return tool + '<p class="sm">Pilih kelas dan rentang tanggal, lalu Tampilkan. Bawaan: awal semester sampai hari ini.</p>';
    if (r.galat) return tool + `<p class="danger">${esc(r.galat)}</p>`;
    const rows = r.siswa.map((s, i) => `<tr><td class="n">${s.absen || i + 1}</td><td><b>${esc(s.nama)}</b></td>${['H', 'T', 'S', 'I', 'A', 'D', '-'].map(k => `<td class="n">${s.n[k] || ''}</td>`).join('')}<td class="n">${s.efektif}</td><td class="n"><b>${s.persen == null ? '–' : s.persen + '%'}</b></td></tr>`).join('');
    return `${tool}<p class="sm">${esc(r.dari)} s.d. ${esc(r.sampai)} · hari efektif dihitung dari hari sekolah di luar libur kalender.</p>
      <div class="scroll"><table class="tbl"><thead><tr><th>No</th><th>Nama</th><th>Hadir</th><th>Terlambat</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Disp.</th><th>Belum</th><th>Hari efektif</th><th>Kehadiran</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="note">Kehadiran = (Hadir + Terlambat + Dispensasi) ÷ hari efektif.</p>`;
  }
  function vKartu() {
    const H = P.hak, d = P.kartuData;
    const tool = `<div class="tool"><div class="fld"><label for="kk">Kelas</label><select id="kk">${H.kartu.map(k => `<option value="${esc(k)}" ${k === P.kartuKelas ? "selected" : ""}>${esc(k)}${H.jumlahKartuKelas ? ` (${H.jumlahKartuKelas[k] || 0} siswa)` : ""}</option>`).join("")}</select></div><button class="btn sm2" id="kr">Muat ulang</button></div>`;
    if (!d) { if (P.kartuKelas) muatKartu(); return tool + '<p>Memuat…</p>'; }
    if (d.memuat) return tool + '<p>Memuat…</p>';
    if (d.galat) return tool + `<p class="danger">${esc(d.galat)}</p>`;
    if (!d.siswa.length) return tool + '<p>Belum ada murid aktif di kelas ini. Pilih kelas lain atau periksa data siswa.</p>';
    const n = d.siswa.filter(s => s.kartu).length;
    const rows = d.siswa.map((s, i) => `<tr><td class="n">${s.absen || i + 1}</td><td><b>${esc(s.nama)}</b></td><td>${s.kartu ? '<span class="chip ok">Terdaftar</span>' : '<span class="chip">Belum</span>'}</td>
      <td><div class="row" style="gap:6px;margin:0"><button class="btn sm2 ${s.kartu ? '' : 'pri'}" data-tempel="${esc(s.id)}">${s.kartu ? 'Ganti (tempel)' : 'Tempel di alat'}</button><button class="btn sm2" data-uid="${esc(s.id)}">Ketik UID</button>${s.kartu ? `<button class="btn sm2 danger" data-cabut="${esc(s.id)}">Cabut</button>` : ''}</div></td></tr>`).join('');
    return `${tool}<p class="sm">${n} dari ${d.siswa.length} murid sudah punya kartu. <b>Tempel di alat</b>: pilih alat, lalu dalam 90 detik murid menempelkan kartunya di alat itu. UID kartu tidak disimpan; server hanya menyimpan sidiknya (HMAC).</p>
      <div class="scroll"><table class="tbl"><thead><tr><th>No</th><th>Nama</th><th>Kartu</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  async function muatKartu() {
    const pending = P.kartuData = { memuat: true, siswa: [] };
    const kelas = P.kartuKelas;
    const r = await api({ aksi: 'presensi', op: P.hak.jumlahKartuKelas ? 'daftarKartu' : 'harian', kelas, tanggal: hariIni() });
    if (pending !== P.kartuData || kelas !== P.kartuKelas) return;
    if (r.ok && P.hak.jumlahKartuKelas) P.hak.jumlahKartuKelas[kelas] = r.siswa.length;
    P.kartuData = r.ok ? r : { galat: r.pesan };
    if (location.hash === '#presensi') route();
  }
  function vAlat() {
    if (!P.alat) { muatAlat(); return '<p>Memuat…</p>'; }
    if (P.alat.galat) return `<p class="danger">${esc(P.alat.galat)}</p>`;
    const kini = Date.now();
    const rows = P.alat.list.map(a => { const on = a.kontak && kini - new Date(a.kontak) < 12 * 6e4; return `<tr><td><b>${esc(a.nama)}</b><div class="sm"><code>${esc(a.id)}</code> · ${esc(a.titik)}</div></td>
      <td>${a.aktif ? (on ? '<span class="chip ok">Tersambung</span>' : '<span class="chip">Tidak terlihat</span>') : '<span class="chip warn">Nonaktif</span>'}<div class="sm">${a.kontak ? 'kontak ' + new Date(a.kontak).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' }) : 'belum pernah'}</div></td>
      <td class="sm">${esc(a.versi || '–')}${a.antrean ? `<br>antrean ${a.antrean}` : ''}</td>
      <td><div class="row" style="gap:6px;margin:0"><button class="btn sm2" data-kb="${esc(a.id)}">Kunci baru</button><button class="btn sm2" data-akt="${esc(a.id)}" data-v="${a.aktif ? 0 : 1}">${a.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button><button class="btn sm2 danger" data-hap="${esc(a.id)}">Hapus</button></div></td></tr>`; }).join('');
    return `<section class="card"><div class="ch"><h2>Alat tap</h2><button class="btn pri sm2" id="abuat">+ Alat baru</button></div>
      ${P.kunciBaru ? kotakKunci(P.kunciBaru) : ''}
      <div class="scroll"><table class="tbl"><thead><tr><th>Alat</th><th>Status</th><th>Firmware</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="4">Belum ada alat. Tekan “+ Alat baru”.</td></tr>'}</tbody></table></div>
      <p class="note">Alat melapor tiap 5 menit. Kunci alat hanya ditampilkan sekali saat dibuat atau diganti, dan disimpan di Script Properties (tidak terlihat di spreadsheet). Firmware alat tidak termasuk repositori ini; lihat <code>docs/PRESENSI-MIFARE.md</code>.</p></section>`;
  }
  function kotakKunci(k) {
    const cfg = `config server ${Akun.url()}\nconfig anon studio\nconfig id ${k.id}\nconfig key ${k.kunci}`;
    return `<div class="card" style="background:var(--warn2);margin:0 0 14px"><b>Kunci alat ${esc(k.id)} — salin sekarang, tidak bisa dilihat lagi.</b>
      <p class="sm">Isi lewat Serial Monitor (115200) atau mode pengaturan alat (tahan BOOT 3 detik → WiFi <code>Cikaracak-XXXX</code>): alamat server = URL /exec, anon = <code>studio</code> (bebas, tidak dipakai), ID & kunci di bawah.</p>
      <div class="kfg">${esc(cfg)}</div><div class="row" style="margin-top:8px"><button class="btn sm2" id="kcopy">Salin perintah</button><button class="btn sm2" id="ktutup">Sudah saya simpan</button></div></div>`;
  }
  async function muatAlat() {
    P.alat = { list: [], memuat: true };
    const r = await api({ aksi: 'alatPresensi', op: 'daftar' });
    P.alat = r.ok ? { list: r.alat } : { galat: r.pesan };
    if (location.hash === '#presensi') route();
  }

  /* ---------------- aksi ---------------- */
  function bindPresensi() {
    clearInterval(timer);
    const m = $('#main'), on = (s, f, ev = 'onclick') => { const el = $(s, m); if (el) el[ev] = f; };
    on('#pul', () => { P.galat = ''; route(); });
    m.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { P.tab = b.dataset.tab; route(); });
    if (!P.hak) return;
    if (P.tab === 'monitor') {
      on('#tapMulai', () => {
        P.monitorHidup = !P.monitorHidup;
        if (P.monitorHidup) {
          // Reset baseline per sesi: tap lama tidak memicu popup saat baru menyalakan monitor.
          P.monitorAwal = null; P.monitorTerakhir = null;
          void muatMonitor();
        }
        route();
      });
      on('#tapRefresh', () => { void muatMonitor(); });
      if (P.monitorHidup) timer = setInterval(() => {
        if (location.hash === '#presensi' && P.tab === 'monitor' && !document.hidden &&
            !document.querySelector('.ov')) void muatMonitor();
      }, 12000);
    }
    if (P.tab === 'harian') {
      on('#pk', e => { P.kelas = e.target.value; P.data = null; route(); muatHarian(); }, 'onchange');
      on('#pt', e => { P.tanggal = e.target.value || hariIni(); P.data = null; route(); muatHarian(); }, 'onchange');
      on('#pr', () => { P.data = null; route(); muatHarian(); });
      on('#pp', e => { P.pantau = e.target.checked; route(); }, 'onchange');
      if (P.pantau && P.tanggal === hariIni()) timer = setInterval(() => { if (location.hash === '#presensi' && P.tab === 'harian' && !document.querySelector('.ov')) muatHarian(); else clearInterval(timer); }, 30000);
      m.querySelectorAll('[data-ubah]').forEach(b => b.onclick = () => ubah(P.data.siswa.find(s => s.id === b.dataset.ubah)));
      on('#palpa', () => App.dialog('Tandai Alpa?', `<p>${P.data.ringkas['-']} murid ${esc(P.kelas)} yang belum tercatat pada ${esc(P.tanggal)} akan ditandai <b>Alpa</b>. Murid yang datang terlambat tanpa tap sebaiknya diisi Hadir dulu.</p>`, [['Tandai Alpa', async ov => {
        ov.remove(); const r = await api({ aksi: 'presensi', op: 'alpaBelum', kelas: P.kelas, tanggal: P.tanggal });
        App.toast(r.ok ? `${r.jumlah} murid ditandai Alpa` : r.pesan); muatHarian();
      }], ['Batal', ov => ov.remove()]]));
    }
    if (P.tab === 'rekap') {
      on('#rk', e => { P.kelas = e.target.value; }, 'onchange');
      on('#rgo', async () => {
        P.dari = $('#rd').value; P.sampai = $('#rs').value; $('#rgo').disabled = true; $('#rgo').textContent = 'Memuat…';
        const r = await api({ aksi: 'presensi', op: 'rekap', kelas: P.kelas, dari: P.dari, sampai: P.sampai });
        P.rekap = r.ok ? r : { galat: r.pesan }; route();
      });
      on('#rcsv', () => {
        const q = v => `"${String(v).replace(/"/g, '""')}"`;
        const baris = [['No', 'Nama', 'Kelas', 'Hadir', 'Terlambat', 'Sakit', 'Izin', 'Alpa', 'Dispensasi', 'Belum tercatat', 'Hari efektif', 'Kehadiran (%)'].map(q).join(',')]
          .concat(P.rekap.siswa.map((s, i) => [s.absen || i + 1, s.nama, s.kelas, s.n.H, s.n.T, s.n.S, s.n.I, s.n.A, s.n.D, s.n['-'], s.efektif, s.persen == null ? '' : s.persen].map(q).join(',')));
        download(new Blob(['﻿' + baris.join('\r\n')], { type: 'text/csv' }), `rekap-presensi-${P.kelas.replace('@', '')}-${P.rekap.dari}-${P.rekap.sampai}.csv`);
      });
    }
    if (P.tab === 'kartu') {
      on('#kk', e => { P.kartuKelas = e.target.value; P.kartuData = null; route(); }, 'onchange');
      on('#kr', () => { P.kartuData = null; route(); });
      const cari = id => P.kartuData.siswa.find(s => s.id === id);
      m.querySelectorAll('[data-tempel]').forEach(b => b.onclick = () => tempel(cari(b.dataset.tempel)));
      m.querySelectorAll('[data-uid]').forEach(b => b.onclick = () => ketikUid(cari(b.dataset.uid)));
      m.querySelectorAll('[data-cabut]').forEach(b => b.onclick = () => { const s = cari(b.dataset.cabut); App.dialog('Cabut kartu?', `<p>Kartu <b>${esc(s.nama)}</b> tidak akan dikenali lagi oleh alat. Pakai bila kartu hilang atau rusak.</p>`, [['Cabut', async ov => { ov.remove(); const r = await api({ aksi: 'kartuPresensi', op: 'cabut', siswa: s.id }); App.toast(r.ok ? 'Kartu dicabut' : r.pesan); P.kartuData = null; route(); }], ['Batal', ov => ov.remove()]]); });
    }
    if (P.tab === 'alat') {
      on('#abuat', () => {
        const ov = App.dialog('Alat tap baru', `<div class="fld"><label for="an">Nama alat</label><input id="an" value="Gerbang depan" maxlength="40"></div><div class="fld"><label for="at">Titik</label><select id="at"><option>gerbang</option><option>perpustakaan</option><option>kantin</option><option>lainnya</option></select></div>`, [['Buat', async ov => {
          const r = await api({ aksi: 'alatPresensi', op: 'buat', nama: $('#an', ov).value, titik: $('#at', ov).value }); ov.remove();
          if (!r.ok) return App.toast(r.pesan); P.kunciBaru = { id: r.id, kunci: r.kunci }; P.alat = { list: r.alat }; route();
        }]]);
        setTimeout(() => $('#an', ov).select(), 50);
      });
      on('#kcopy', () => copy(`config server ${Akun.url()}\nconfig anon studio\nconfig id ${P.kunciBaru.id}\nconfig key ${P.kunciBaru.kunci}`));
      on('#ktutup', () => { P.kunciBaru = null; route(); });
      m.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => App.dialog('Buat kunci baru?', '<p>Alat ini berhenti tersambung sampai kunci baru diisi ulang di alat. Pakai bila kunci bocor atau lupa.</p>', [['Buat kunci baru', async ov => { ov.remove(); const r = await api({ aksi: 'alatPresensi', op: 'kunciBaru', id: b.dataset.kb }); if (!r.ok) return App.toast(r.pesan); P.kunciBaru = { id: r.id, kunci: r.kunci }; P.alat = { list: r.alat }; route(); }], ['Batal', ov => ov.remove()]]));
      m.querySelectorAll('[data-akt]').forEach(b => b.onclick = async () => { const r = await api({ aksi: 'alatPresensi', op: 'atur', id: b.dataset.akt, aktif: b.dataset.v === '1' }); if (!r.ok) return App.toast(r.pesan); P.alat = { list: r.alat }; route(); });
      m.querySelectorAll('[data-hap]').forEach(b => b.onclick = () => App.dialog('Hapus alat?', '<p>Alat dihapus beserta kuncinya. Riwayat presensi tetap ada.</p>', [['Hapus', async ov => { ov.remove(); const r = await api({ aksi: 'alatPresensi', op: 'hapus', id: b.dataset.hap }); if (!r.ok) return App.toast(r.pesan); P.alat = { list: r.alat }; route(); }], ['Batal', ov => ov.remove()]]));
    }
  }
  function ubah(s) {
    let pilih = s.status === '-' || s.status === 'T' ? '' : s.status;
    const opsi = [['H', 'Hadir'], ['S', 'Sakit'], ['I', 'Izin'], ['A', 'Alpa'], ['D', 'Dispensasi'], ['', 'Ikuti tap']];
    const ov = App.dialog(`Presensi ${s.nama}`, `<p class="sm">${esc(P.tanggal)} · masuk ${esc(s.masuk || '–')} · pulang ${esc(s.pulang || '–')}</p>
      <div class="stp">${opsi.map(([k, l]) => `<button data-st="${k}" class="${pilih === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="fld" style="margin-top:12px"><label for="ua">Keterangan / alasan</label><textarea id="ua" rows="2" maxlength="200" placeholder="mis. Surat dokter, acara keluarga">${esc(s.alasan || '')}</textarea></div>
      <p class="note">“Ikuti tap” menghapus isian manual sehingga status kembali mengikuti kartu.</p>`, [['Simpan', async ov => {
      const r = await api({ aksi: 'presensi', op: 'ubah', tanggal: P.tanggal, siswa: s.id, status: pilih, alasan: $('#ua', ov).value });
      if (!r.ok) return App.toast(r.pesan); ov.remove(); App.toast('Tersimpan'); muatHarian();
    }]]);
    ov.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { pilih = b.dataset.st; ov.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('on', x === b)); });
  }
  async function tempel(s) {
    const r = await api({ aksi: 'kartuPresensi', op: 'alat' });
    if (!r.ok) return App.toast(r.pesan);
    if (!r.alat.length) return App.toast('Belum ada alat aktif. Minta kesiswaan/admin menambah alat.');
    const ov = App.dialog(`Daftarkan kartu ${s.nama}`, `<div class="fld"><label for="ta">Alat</label><select id="ta">${r.alat.map(a => `<option value="${esc(a.id)}">${esc(a.nama)} (${esc(a.id)})</option>`).join('')}</select></div><p id="tst" class="sm">Tekan Mulai, lalu minta murid menempelkan kartunya di alat tersebut dalam 90 detik.</p>`, [['Mulai', async ov => {
      const pilih = $('#ta', ov), alat = pilih.value, st = $('#tst', ov), btn = ov.querySelector('[data-a="0"]');
      pilih.disabled = btn.disabled = true;
      st.textContent = 'Menyiapkan alat. Tunggu petunjuk sebelum menempelkan kartu.';
      const pulih = pesan => { st.textContent = pesan; pilih.disabled = btn.disabled = false; };
      const m = await api({ aksi: 'kartuPresensi', op: 'mulai', alat, siswa: s.id });
      if (!m.ok) return pulih(m.pesan);
      const akhir = Date.now() + m.berlaku * 1000;
      let selesai = false, timer, polling;
      const berhenti = () => { selesai = true; clearInterval(timer); clearTimeout(polling); };
      const hitung = () => {
        if (!document.body.contains(ov)) {
          berhenti();
          api({ aksi: 'kartuPresensi', op: 'batal', alat, sesi: m.sesi });
          return;
        }
        const sisa = Math.ceil((akhir - Date.now()) / 1000);
        st.textContent = sisa > 0 ? 'Tempelkan kartu sekali, lalu angkat. Menunggu konfirmasi (' + sisa + ' dtk).' : 'Memeriksa hasil terakhir…';
      };
      const cek = async () => {
        if (selesai) return;
        const terakhir = Date.now() >= akhir;
        const c = await api({ aksi: 'kartuPresensi', op: 'cek', alat, siswa: s.id, sesi: m.sesi });
        if (selesai || !document.body.contains(ov)) return;
        if (c.ok && c.selesai) {
          berhenti();
          if (c.hasil === 'terdaftar') {
            s.kartu = true;
            ov.remove();
            App.toast('Kartu terdaftar untuk ' + s.nama);
            route();
          } else pulih(c.hasil === 'kartu_terpakai' ? 'Kartu ini sudah dipakai murid lain.' : 'Gagal. ' + c.hasil);
          return;
        }
        if (terakhir || (!c.ok && c.pesan && c.pesan.includes('Sesi berakhir'))) {
          berhenti();
          pulih(c.pesan || 'Waktu habis. Periksa daftar sebelum mencoba lagi.');
          return;
        }
        polling = setTimeout(cek, c.ok ? 800 : 2500);
      };
      timer = setInterval(hitung, 500);
      hitung();
      if (!selesai) polling = setTimeout(cek, 750);
    }]]);
  }
  function ketikUid(s) {
    const ov = App.dialog(`UID kartu ${s.nama}`, `<div class="fld"><label for="tu">UID (heksadesimal 8/14/20 digit)</label><input id="tu" placeholder="04A1B2C3" autocomplete="off" spellcheck="false"></div><p class="note">UID bisa dibaca dengan aplikasi NFC di HP, pembaca USB, atau firmware uji kartu. Pemisah “:” atau spasi boleh.</p>`, [['Simpan', async ov => {
      const r = await api({ aksi: 'kartuPresensi', op: 'manual', siswa: s.id, uid: $('#tu', ov).value });
      if (!r.ok) return App.toast(r.pesan); ov.remove(); App.toast('Kartu terdaftar'); P.kartuData = null; route();
    }]]);
    setTimeout(() => $('#tu', ov).focus(), 50);
  }
  /* akun berganti → muat ulang hak */
  let akunTerakhir = null;
  const asli = vPresensi;
  VIEWS.presensi = [() => { const k = Akun.profil() ? Akun.profil().username : Akun.demo() ? 'demo' : 'kunci'; if (k !== akunTerakhir) { akunTerakhir = k; clearInterval(timer); Object.assign(P, { hak: null, data: null, rekap: null, alat: null, kartuData: null, kelas: '', kartuKelas: '', galat: '', monitorHidup: false, monitorAwal: null, monitorData: [], monitorTerakhir: null, monitorGalat: '' }); } return asli(); }, bindPresensi];
})();
