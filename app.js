/* Studio Kontemplasi Guru — inti aplikasi (offline-first, data di browser) · v0.2 */
{
const D = window.DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const P = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addD = (ds, n) => { const d = P(ds); d.setDate(d.getDate() + n); return iso(d); };
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HR = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tgl = ds => { const d = P(ds); return `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}`; };
const tglP = ds => { const d = P(ds); return `${HR[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()].slice(0, 3)}`; };
const todayISO = () => iso(new Date());
const MAP = Object.fromEntries(D.mapel.map(m => [m.id, m]));
const grade = k => +String(k)[0];
const ROMAWI = { 7: 'VII', 8: 'VIII', 9: 'IX' };
const ic = (p, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${p}</svg>`;
const I = {
  beranda: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  kalender: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  jadwal: '<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M3.5 9h17M3.5 14h17M9 4v16"/>',
  auto: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  guru: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.7.8 2.7 2.5 3 5.2"/>',
  cp: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 19h4"/>',
  prota: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  kanvas: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 6h7M18 8.5v7"/>',
  data: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  week: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 14h3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/>',
  node: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 11l7.4-4M8.3 13l7.4 4"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', up: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>', pin: '<path d="M12 21v-6M8 4h8l-1 6 3 3H6l3-3z"/>', bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>'
};

/* ---------------- penyimpanan: IndexedDB → localStorage → memori ---------------- */
const Store = {
  db: null, mem: {},
  open() { return new Promise(res => { try { const rq = indexedDB.open('studio-kontemplasi', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('kv'); rq.onsuccess = () => { this.db = rq.result; res(); }; rq.onerror = () => res(); } catch (e) { res(); } }); },
  get(k) { return new Promise(res => { if (this.db) { try { const t = this.db.transaction('kv').objectStore('kv').get(k); t.onsuccess = () => res(t.result); t.onerror = () => res(null); return; } catch (e) { } } try { const v = localStorage.getItem('sk:' + k); return res(v ? JSON.parse(v) : null); } catch (e) { } res(this.mem[k] ?? null); }); },
  set(k, v) { if (this.db) { try { this.db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); return; } catch (e) { } } try { localStorage.setItem('sk:' + k, JSON.stringify(v)); return; } catch (e) { } this.mem[k] = v; }
};

/* ---------------- state ---------------- */
const SAMPLE_PROTA = {
  '16|pkr|9A|ganjil': [
    { el: 'Observasi dan Eksplorasi', tp: 'Mengidentifikasi karakteristik serealia dan umbi sebagai bahan olahan pangan lokal.', jp: 6 },
    { el: 'Observasi dan Eksplorasi', tp: 'Mengomunikasikan teknik pengolahan, pengemasan, dan penyajian olahan serealia/umbi khas Kuningan.', jp: 6 },
    { el: 'Perencanaan', tp: 'Merancang modifikasi bahan atau teknik olahan pangan berbahan serealia/umbi.', jp: 6 },
    { el: 'Produksi', tp: 'Membuat, mengemas, dan menyajikan produk olahan hasil modifikasi dengan menerapkan K3.', jp: 10 },
    { el: 'Refleksi dan Evaluasi', tp: 'Mengevaluasi dan merefleksi setiap tahapan produksi olahan pangan.', jp: 4 }],
  '26|inf|9A|ganjil': [
    { el: 'Literasi Digital', tp: 'Bab 1 Informatika SMP: merefleksikan keterhubungan elemen Informatika dan menyusun rencana belajar.', jp: 2 },
    { el: 'Berpikir Komputasional', tp: 'Bab 2 Berpikir Komputasional: graf, pohon, ekspresi logika, dan algoritma perulangan.', jp: 4 },
    { el: 'Literasi Digital', tp: 'Bab 3 TIK: memanfaatkan perangkat lunak pengolah dokumen, lembar kerja, dan presentasi.', jp: 8 },
    { el: 'Literasi Digital', tp: 'Bab 4 Sistem Komputer: komponen, fungsi, dan cara kerja komputer.', jp: 8 },
    { el: 'Literasi Digital', tp: 'Bab 5 Jaringan Komputer dan Internet: konektivitas kabel dan nirkabel.', jp: 8 }]
};
// jam libur guru dari Master_Database_Jadwal.xlsx sekolah
const LIBUR = { 16: ['Senin'], 26: ['Senin'], 6: ['Rabu'], 18: ['Rabu'], 25: ['Rabu'], 24: ['Selasa'], 33: ['Selasa'], 10: ['Selasa'] };
const baseGuru = () => D.guru.map(g => ({ ...JSON.parse(JSON.stringify(g)), libur: LIBUR[g.kode] || [], pref: [], maxHari: 0, nip: '' }));
let S = null, GURU = {};
const defaults = () => ({ v: 2, guru: null, gl: baseGuru(), events: JSON.parse(JSON.stringify(D.events)), threshold: 3, wov: {}, jedit: {}, jgen: null, jgenMeta: null, prota: JSON.parse(JSON.stringify(SAMPLE_PROTA)), graphs: {}, active: null, tglSah: '2026-11-17', ajOpt: { attempts: 60, blok: 2, maxHari: 7, lintasIstirahat: true, hormatiLibur: true, waktu: 10 }, ajPins: {}, ajLast: null, theme: null });
const rebuild = () => { GURU = Object.fromEntries(S.gl.map(g => [g.kode, g])); };
let saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => Store.set('state', JSON.parse(JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v))), 300); };

/* ---------------- kalender ---------------- */
const semOf = ds => ds >= D.semester.ganjil[0] && ds <= D.semester.ganjil[1] ? 'ganjil' : ds >= D.semester.genap[0] && ds <= D.semester.genap[1] ? 'genap' : null;
const evOn = (ds, g) => S.events.filter(e => ds >= e.mulai && ds <= e.selesai && (!g || e.kelas.includes(g)));
const kbmDay = (ds, g) => { const w = P(ds).getDay(); if (w === 0 || w === 6 || !semOf(ds)) return false; return !evOn(ds, g).length; };
function weeks(sem) {
  const [a, b] = D.semester[sem]; let d = P(a); while (d.getDay() !== 1) d.setDate(d.getDate() - 1);
  const out = []; let mon = iso(d);
  while (mon <= b) {
    const days = [0, 1, 2, 3, 4].map(i => addD(mon, i)).filter(x => x >= a && x <= b);
    const mk = (mon >= a ? mon : days[0]).slice(0, 7);
    const k = {}; [7, 8, 9].forEach(g => k[g] = days.filter(x => kbmDay(x, g)).length);
    out.push({ mon, days, mk, k, eff: g => k[g] >= S.threshold });
    mon = addD(mon, 7);
  }
  return out;
}
function monthSummary(sem, g) {
  const ws = weeks(sem), by = {};
  ws.forEach(w => { (by[w.mk] ||= { mk: w.mk, n: 0, e: 0, ev: new Set() }); by[w.mk].n++; if (w.eff(g)) by[w.mk].e++; w.days.forEach(d => evOn(d, g).forEach(e => by[w.mk].ev.add(e.ket))); });
  return Object.values(by).map(r => { const o = S.wov[`${g}|${r.mk}`]; return { ...r, ev: [...r.ev], auto: r.e, e: o === undefined || o === '' ? r.e : +o, ov: o }; });
}
const effWeeks = (sem, g) => monthSummary(sem, g).reduce((s, r) => s + r.e, 0);

/* ---------------- jadwal ---------------- */
const keyOf = (h, j, k) => `${h}|${j}|${k}`;
const cell = (s, k) => S.jedit[keyOf(s.hari, s.jam, k)] || (S.jgen && S.jgen[keyOf(s.hari, s.jam, k)]) || s.isi[k];
const kbmSlots = () => D.jadwal.filter(s => s.jenis === 'kbm');
function setCellKey(key, val) { const [h, j, k] = key.split('|'); const slot = D.jadwal.find(x => x.hari === h && String(x.jam) === j); if (!slot) return; const base = (S.jgen && S.jgen[key]) || slot.isi[k]; if (base[0] === val[0] && base[1] === val[1]) delete S.jedit[key]; else S.jedit[key] = [val[0], val[1]]; }
const stamp = () => { const d = new Date(); return `${d.getDate()} ${BLN[d.getMonth()].slice(0, 3)} ${pad(d.getHours())}.${pad(d.getMinutes())}`; };
function clearAll() { const g = {}; kbmSlots().forEach(s => D.kelas.forEach(k => g[keyOf(s.hari, s.jam, k)] = [0, ''])); S.jgen = g; S.jgenMeta = { tgl: stamp(), manual: true }; S.jedit = {}; save(); }
function slotsGuru(code) { const out = []; kbmSlots().forEach(s => D.kelas.forEach(k => { const c = cell(s, k); if (c[0] === code) out.push({ ...s, kelas: k, mapel: c[1] }); })); return out; }
function ajarGuru(code) { const g = GURU[code]; if (!g) return []; return g.ajar.flatMap(a => a.kelas.map(k => ({ mapel: a.mapel, kelas: k }))).sort((x, y) => grade(y.kelas) - grade(x.kelas) || x.kelas.localeCompare(y.kelas)); }
function meetings(code, kelas, mapel, sem, from) {
  const [a, b] = D.semester[sem]; const out = []; const g = grade(kelas);
  const sl = kbmSlots().filter(s => { const c = cell(s, kelas); return c[0] === code && c[1] === mapel; });
  for (let ds = from && from > a ? from : a; ds <= b; ds = addD(ds, 1)) {
    const h = HR[P(ds).getDay()]; const today = sl.filter(s => s.hari === h);
    if (today.length && kbmDay(ds, g)) out.push({ ds, jp: today.length, mulai: today[0].mulai, jam: today.map(s => s.jam) });
  }
  return out;
}
function clashes() { const out = []; kbmSlots().forEach(s => { const by = {}; D.kelas.forEach(k => { const c = cell(s, k)[0]; if (c) (by[c] ||= []).push(k); }); Object.entries(by).forEach(([c, ks]) => { if (ks.length > 1) out.push({ hari: s.hari, jam: s.jam, kode: +c, kelas: ks }); }); }); return out; }
function jpCheck(k) { const cnt = {}; kbmSlots().forEach(s => { const m = cell(s, k)[1]; if (m) cnt[m] = (cnt[m] || 0) + 1; }); return D.mapel.map(m => ({ m, ada: cnt[m.id] || 0, harus: m.jpTM })).filter(r => r.ada !== r.harus); }

/* ---------------- data guru: cakupan, impor, ekspor ---------------- */
const MNAMA = [['agama', 'pai'], ['pai', 'pai'], ['ppkn', 'ppkn'], ['pancasila', 'ppkn'], ['indonesia', 'bindo'], ['b.ind', 'bindo'], ['matematika', 'mtk'], ['mtk', 'mtk'], ['alam', 'ipa'], ['ipa', 'ipa'], ['sosial', 'ips'], ['ips', 'ips'], ['inggris', 'bing'], ['b.ing', 'bing'], ['penjas', 'pjok'], ['pjok', 'pjok'], ['jasmani', 'pjok'], ['informatika', 'inf'], ['koding', 'inf'], ['inf', 'inf'], ['prakarya', 'pkr'], ['pkr', 'pkr'], ['sunda', 'bsunda'], ['mulok', 'mulok'], ['ciremai', 'mulok'], ['bimbingan', 'bk'], ['bk', 'bk']];
const mapelId = s => { s = String(s || '').toLowerCase().trim(); if (MAP[s]) return s; const hit = MNAMA.find(([k]) => k.length > 3 ? s.includes(k) : s === k || s.split(/[\s/]+/).includes(k)); return hit ? hit[1] : null; };
const RM = { VII: 7, VIII: 8, IX: 9 };
const parseKelas = s => { const m = String(s).toUpperCase().replace(/[\s.-]+/g, '').match(/^(VIII|VII|IX|7|8|9)([A-G])$/); return m ? `${RM[m[1]] || m[1]}${m[2]}` : null; };
const splitList = v => String(v ?? '').split(/[;,]/).map(x => x.trim()).filter(Boolean);
const coreName = n => String(n || '').toLowerCase().replace(/\b(dr|dra|drs|hj|h|n)\.?\s/g, ' ').split(',')[0].replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
const lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
const sameName = (a, b) => { const x = coreName(a), y = coreName(b); return x && y && (x === y || 1 - lev(x, y) / Math.max(x.length, y.length) >= .8); };
function kelasRange(ks) {
  const by = {}; [...ks].sort().forEach(k => (by[k[0]] ||= []).push(k.slice(1)));
  return Object.entries(by).map(([g, ls]) => { const parts = []; let s = ls[0], p = ls[0]; for (let i = 1; i <= ls.length; i++) { const c = ls[i]; if (c && c.charCodeAt(0) === p.charCodeAt(0) + 1) { p = c; continue; } parts.push(s === p ? g + s : `${g}${s}–${p}`); s = p = c; } return parts.join(', '); }).join(', ');
}
function coverage(list = S.gl) {
  const cells = {}; list.forEach(g => g.ajar.forEach(a => a.kelas.forEach(k => (cells[`${k}|${a.mapel}`] ||= []).push(g.kode))));
  const kosong = [], ganda = [];
  D.kelas.forEach(k => D.mapel.filter(m => m.jpTM > 0).forEach(m => { const c = cells[`${k}|${m.id}`] || []; if (!c.length) kosong.push(`${k} ${m.singkat}`); else if (c.length > 1) ganda.push(`${k} ${m.singkat} (${c.join(', ')})`); }));
  const need = D.kelas.length * D.mapel.filter(m => m.jpTM > 0).length;
  return { cells, kosong, ganda, need, ok: need - kosong.length - ganda.length };
}
const jpGuru = g => g.ajar.reduce((s, a) => s + a.kelas.length * (MAP[a.mapel]?.jpTM || 0), 0);
function parseGuruSheets(sheets) {
  const names = Object.keys(sheets), notes = [];
  const find = re => names.find(n => re.test(n.toLowerCase()));
  const pen = find(/penugasan/), gs = find(/guru|master/) || names[0], set = find(/pengaturan|config/);
  const out = [];
  const byCode = c => out.find(g => g.kode === c);
  const match = (kode, nama) => { if (kode && GURU[kode]) return kode; const ex = S.gl.find(g => sameName(g.nama, nama)); return ex ? ex.kode : null; };
  let next = Math.max(0, ...S.gl.map(g => g.kode)) + 1;
  const ensure = (kode, nama) => { let g = (kode && byCode(kode)) || out.find(x => sameName(x.nama, nama)); if (g) return g; const k = match(kode, nama) || kode || next++; const old = GURU[k]; g = { kode: k, nama: nama || old?.nama || `Guru ${k}`, gol: old?.gol || '', tugas: old?.tugas || '', ajar: [], libur: [], pref: [], maxHari: 0, nip: old?.nip || '' }; out.push(g); return g; };
  const addAjar = (g, m, ks) => { if (!m || !ks.length) return; let a = g.ajar.find(x => x.mapel === m); if (!a) g.ajar.push(a = { mapel: m, kelas: [] }); ks.forEach(k => { if (!a.kelas.includes(k)) a.kelas.push(k); }); a.kelas.sort(); };
  const rowsG = XL.toObjects(sheets[gs]);
  if (pen) {
    rowsG.forEach(r => { const g = ensure(+r.kode || null, String(r.nama || '').trim()); g.nip = String(r.nip || g.nip || ''); g.tugas = String(r.tugas || g.tugas || ''); g.libur = splitList(r.jam_libur); g.pref = splitList(r.preferensi_jam); g.maxHari = +r.maks_jp_hari || 0; });
    XL.toObjects(sheets[pen]).forEach(r => { const g = ensure(+r.kode || null, String(r.nama || '').trim()); const m = mapelId(r.mapel_id || r.mapel); const ks = splitList(r.kelas).map(parseKelas).filter(Boolean); if (!m) notes.push(`Mapel tidak dikenal: “${r.mapel}” (${g.nama}).`); addAjar(g, m, ks); });
    notes.push(`Format Studio: sheet “${gs}” dan “${pen}”.`);
  } else {
    rowsG.forEach(r => {
      const nama = String(r.nama_guru || r.nama || '').trim(); if (!nama) return;
      const g = ensure(+r.kode_guru || +r.kode || null, nama);
      const mm = String(r.mata_pelajaran || r.mapel || ''); const m = mapelId(mm); const ks = splitList(r.kelas_diajar || r.kelas).map(parseKelas).filter(Boolean);
      if (!m && mm && ks.length) notes.push(`Mapel tidak dikenal: “${mm}” (${nama}).`);
      if (!m && mm && !ks.length && !g.tugas) g.tugas = mm;
      addAjar(g, m, ks);
      g.libur = [...new Set([...g.libur, ...splitList(r.jam_libur)])]; g.pref = [...new Set([...g.pref, ...splitList(r.preferensi_jam)])];
    });
    notes.push(`Format Master_Database lama (satu baris per guru-mapel): sheet “${gs}”. Guru yang sama di beberapa baris digabung otomatis.`);
  }
  if (set) {
    XL.toObjects(sheets[set]).forEach(r => {
      const t = String(r.tipe_pengaturan || '').trim(), k = String(r.kunci || '').trim(), v = r.nilai;
      if (t === 'Batas Mapel') { const m = mapelId(k); if (m && +v !== MAP[m].jpTM) notes.push(`Batas ${k} = ${v} JP di berkas; engine memakai JP tatap muka ${MAP[m].jpTM}${+v === MAP[m].jp ? ` (JP struktur ${MAP[m].jp}, 1 JP dialihkan ke kokurikuler)` : ''}.`); }
      if (t === 'Umum' && /max jp guru hari/i.test(k) && +v) { S.ajOpt.maxHari = +v; notes.push(`Maks JP guru per hari diatur ${v} dari berkas.`); }
      if (t === 'Slot Kegiatan') notes._slot = true;
    });
    if (notes._slot) notes.push('Slot kegiatan dan “Total Slot” di berkas tidak dipakai: engine mengikuti struktur jam nyata sekolah (Senin 7, Selasa 8, Rabu 7, Kamis 8, Jumat 3 jam KBM).');
  }
  return { list: out.sort((a, b) => a.kode - b.kode), notes };
}
function guruDiff(next) {
  const lines = [];
  const all = [...new Set([...S.gl.map(g => g.kode), ...next.map(g => g.kode)])].sort((a, b) => a - b);
  const sig = g => g ? g.ajar.map(a => `${MAP[a.mapel].singkat} ${kelasRange(a.kelas)}`).sort().join(' · ') || '—' : null;
  all.forEach(k => { const a = GURU[k], b = next.find(g => g.kode === k); const sa = sig(a), sb = sig(b); if (!a) lines.push(['baru', b.nama, sb]); else if (!b) lines.push(['hilang', a.nama, sa]); else if (sa !== sb) lines.push(['ubah', b.nama, `${sa} → ${sb}`]); });
  return lines;
}
async function importGuru(file) {
  let sheets; try { sheets = await XL.readFile(file); } catch (e) { toast('Berkas tidak dapat dibaca: ' + e.message); return; }
  const { list, notes } = parseGuruSheets(sheets);
  if (!list.length) { toast('Tidak ada data guru di berkas'); return; }
  const cov = coverage(list), diff = guruDiff(list);
  dialog(`Pratinjau impor: ${file.name}`, `<div class="stats" style="margin-bottom:12px"><div class="card stat" style="padding:14px"><div class="num">${list.length}</div><div class="lbl">guru terbaca</div></div><div class="card stat" style="padding:14px"><div class="num">${cov.ok}/${cov.need}</div><div class="lbl">kelas-mapel tercakup</div></div><div class="card stat" style="padding:14px"><div class="num">${diff.length}</div><div class="lbl">perubahan</div></div></div>
  ${cov.kosong.length ? `<p><span class="chip warn">${cov.kosong.length} kelas-mapel tanpa guru</span> <span class="sm">${esc(cov.kosong.slice(0, 30).join(', '))}${cov.kosong.length > 30 ? '…' : ''}</span></p>` : '<p><span class="chip ok">Semua kelas-mapel punya guru</span></p>'}
  ${cov.ganda.length ? `<p><span class="chip y">${cov.ganda.length} kelas-mapel bergurukan ganda</span> <span class="sm">${esc(cov.ganda.join(', '))}</span></p>` : ''}
  <h3 style="margin-top:14px">Catatan pembacaan</h3><ul class="sm">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
  <h3 style="margin-top:14px">Perubahan dibanding data aktif</h3><div class="scroll"><table class="stack"><thead><tr><th>Status</th><th>Guru</th><th>Penugasan</th></tr></thead><tbody>${diff.map(d => `<tr><td><span class="chip ${d[0] === 'baru' ? 'ok' : d[0] === 'hilang' ? 'warn' : 'y'}">${d[0]}</span></td><td>${esc(d[1])}</td><td class="sm">${esc(d[2])}</td></tr>`).join('') || '<tr><td colspan="3">Tidak ada perubahan penugasan.</td></tr>'}</tbody></table></div>`,
    [['Terapkan data ini', ov => { S.gl = list; rebuild(); save(); ov.remove(); route(); toast('Data guru diperbarui dari berkas'); }]]);
}
function download(blob, name) {
  try { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); toast(`Mengunduh ${name}`); } catch (e) { toast('Unduhan diblokir di jendela ini; buka versi terpasang'); }
}
function exportGuruStudio(template) {
  const list = template ? [{ kode: 1, nama: 'Contoh Guru, S.Pd.', nip: '', tugas: '', libur: ['Senin'], pref: [], maxHari: 6, ajar: [{ mapel: 'mtk', kelas: ['7A', '7B'] }, { mapel: 'ipa', kelas: ['8C'] }] }] : S.gl;
  const guru = [['kode', 'nama', 'nip', 'tugas', 'jam_libur', 'preferensi_jam', 'maks_jp_hari', 'jp_tatap_muka']].concat(list.map(g => [g.kode, g.nama, g.nip || '', g.tugas || '', (g.libur || []).join(', '), (g.pref || []).join(', '), g.maxHari || '', jpGuru(g)]));
  const pen = [['kode', 'nama', 'mapel', 'mapel_id', 'kelas', 'jp_per_kelas', 'jp_total']].concat(list.flatMap(g => g.ajar.map(a => [g.kode, g.nama, MAP[a.mapel].nama, a.mapel, a.kelas.join(', '), MAP[a.mapel].jpTM, a.kelas.length * MAP[a.mapel].jpTM])));
  const str = [['mapel_id', 'mapel', 'jp_struktur', 'jp_tatap_muka', 'kktp_ganjil_VII', 'kktp_ganjil_VIII', 'kktp_ganjil_IX']].concat(D.mapel.map(m => [m.id, m.nama, m.jp, m.jpTM, ...(m.kktp?.ganjil || ['', '', ''])]));
  const help = [['Petunjuk'], ['Satu guru boleh punya beberapa baris di sheet Penugasan (satu baris per mapel).'], ['Kolom kelas: daftar dipisah koma, misalnya 9A, 9B atau IX A, IX B.'], ['jam_libur: Senin (sehari penuh), Senin-3 (jam ke-3 hari Senin), atau 3 (jam ke-3 setiap hari).'], ['Impor kembali berkas ini dari menu Data Guru > Impor.']];
  download(XL.writeXlsx({ Guru: guru, Penugasan: pen, 'Struktur Mapel': str, Petunjuk: help }), template ? 'Templat_Data_Guru.xlsx' : `Data_Guru_${todayISO()}.xlsx`);
}
function exportGuruMaster() {
  const RO = { 7: 'VII', 8: 'VIII', 9: 'IX' }; const kname = k => `${RO[grade(k)]} ${k.slice(1)}`;
  const rows = [['kode_guru', 'nama_guru', 'mata_pelajaran', 'kelas_diajar', 'beban_per_minggu', 'jam_libur', 'preferensi_jam', 'min_urut', 'max_urut']];
  S.gl.forEach(g => { if (!g.ajar.length) rows.push([g.kode, g.nama, g.tugas || '', '', 0, (g.libur || []).join(', '), (g.pref || []).join(', '), 1, 3]); g.ajar.forEach(a => rows.push([g.kode, g.nama, MAP[a.mapel].nama, a.kelas.map(kname).join(', '), a.kelas.length * MAP[a.mapel].jpTM, (g.libur || []).join(', '), (g.pref || []).join(', '), 1, 2])); });
  const set = [['tipe_pengaturan', 'kunci', 'nilai', 'keterangan'], ['Umum', 'Jam Mulai', '06:30', 'Format HH:MM'], ['Umum', 'Durasi JP', 40, 'Menit per JP'], ['Umum', 'Total Slot', 8, 'Jam pelajaran maksimal per hari'], ['Umum', 'Default Max JP Mapel', 2, ''], ['Umum', 'Max JP Guru Hari', S.ajOpt.maxHari, '']].concat(D.mapel.map(m => ['Batas Mapel', m.nama, m.jpTM, 'JP tatap muka per kelas per minggu']));
  download(XL.writeXlsx({ 'Data Master Guru': rows, 'Pengaturan Sistem': set }), 'Master_Database_Jadwal_v3.xlsx');
}

/* ---------------- dokumen Word ---------------- */
const kop = () => `<table style="border:0;width:100%;border-bottom:3px double #000;margin-bottom:10px"><tr><td style="border:0;text-align:center"><div style="font-size:13px">PEMERINTAH KABUPATEN KUNINGAN · DINAS PENDIDIKAN</div><div style="font-size:18px;font-weight:bold">${esc(D.sekolah.nama.toUpperCase())}</div><div style="font-size:12px">${esc(D.sekolah.alamat)} · Telp. ${esc(D.sekolah.telp)} · ${esc(D.sekolah.email)}</div></td></tr></table>`;
function sahHTML() {
  const g = GURU[S.guru] || { nama: '' };
  return `<table style="border:0;width:100%;margin-top:28px;page-break-inside:avoid"><tr><td style="border:0;width:50%">Mengetahui,<br>Kepala ${esc(D.sekolah.nama)}<br><br><br><br><br><b><u>${esc(D.sekolah.kepsek.nama)}</u></b><br>NIP. ${esc(D.sekolah.kepsek.nip)}</td><td style="border:0">${esc(D.sekolah.kota)}, ${tgl(S.tglSah)}<br>Guru Mata Pelajaran<br><br><br><br><br><b><u>${esc(g.nama)}</u></b><br>NIP. ${esc(g.nip || '....................................')}</td></tr></table>`;
}
const wordHTML = (title, body) => `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:"Times New Roman";font-size:12pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;padding:4px 6px;vertical-align:top;font-size:11pt}th{background:#e6ecfa}h1{font-size:15pt;text-align:center}h2{font-size:13pt}</style></head><body>${body}</body></html>`;
function exportDoc(name, title, body) {
  const html = wordHTML(title, body);
  download(new Blob(['﻿', html], { type: 'application/msword' }), name + '.doc');
  dialog(title, `<div class="doc">${body}</div>`, [['Salin HTML', () => copy(html)]]);
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Tersalin'); } catch (e) { toast('Salin tidak diizinkan di jendela ini'); } }

/* ---------------- UI umum ---------------- */
function toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 3400); }
function dialog(title, html, actions = [], cls = '') {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="dlg ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3>${actions.map((a, i) => `<button class="btn sm2 ${i === 0 ? 'pri' : ''}" data-a="${i}">${esc(a[0])}</button>`).join('')}<button class="btn sm2" data-close>Tutup</button></header><div class="body">${html}</div></div>`;
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) ov.remove(); const b = e.target.closest('[data-a]'); if (b) actions[+b.dataset.a][1](ov); });
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', k); } });
  document.body.appendChild(ov); return ov;
}
const NAV = [['Menu', [['beranda', 'Beranda'], ['kalender', 'Kalender & minggu efektif'], ['jadwal', 'Jadwal'], ['auto', 'Auto Jadwal', 'baru'], ['guru', 'Data Guru', 'baru']]], ['Perangkat ajar', [['cp', 'CP 2025'], ['prota', 'Prota & Promes'], ['kanvas', 'Kanvas RPM']]], ['Akun', [['akun', 'Akun & server'], ['data', 'Data & cadangan']]]];
const initials = n => coreName(n).split(' ').map(w => w[0] || '').join('').toUpperCase().slice(0, 2) || 'G';
function renderNav() {
  const cur = (location.hash || '#beranda').slice(1);
  const ok = k => !window.Akun || !Akun.state || (Akun.masuk() && Akun.boleh(k));
  $('#nav').innerHTML = NAV.map(([g, items]) => [g, items.filter(([k]) => ok(k))]).filter(([, items]) => items.length).map(([g, items]) => `<div class="grp">${g}</div><div class="nav">${items.map(([k, l, n]) => `<a href="#${k}" class="${cur === k ? 'on' : ''}">${ic(I[k])}${l}${n ? `<span class="new">${n}</span>` : ''}</a>`).join('')}</div>`).join('');
  const g = GURU[S.guru], ak = window.Akun && Akun.state && !Akun.demo() ? Akun.siapa() : null;
  const who = ak ? `<div class="av">${esc(ak.inisial)}</div><div><b>${esc(ak.nama)}</b><span>${esc(ak.sub)}</span></div>`
    : window.Akun && Akun.state && !Akun.demo() ? `<div class="av">?</div><div><b>Belum masuk</b><span>Masuk dengan akun</span></div>`
    : g ? `<div class="av">${initials(g.nama)}</div><div><b>${esc(g.nama)}</b><span>${esc(g.ajar.map(a => MAP[a.mapel].singkat).join(', ') || g.tugas || 'Guru')}${window.Akun ? ' · demo' : ''}</span></div>` : '';
  $('#me').innerHTML = who; $('#uchip').innerHTML = who;
}
function pickGuru() {
  const ov = dialog(window.Akun ? 'Mode demo: pilih guru contoh' : 'Siapa yang memakai aplikasi ini?', `<p class="sm">${window.Akun ? 'Mode demo memakai data contoh fiktif tanpa server. Untuk memakai akun sekolah, buka menu <b>Akun & server</b> → Keluar dari demo.' : 'Pilihan ini menentukan jadwal, kelas, dan nama di lembar pengesahan. Data tersimpan hanya di browser ini.'}</p><input id="qg" placeholder="Cari nama atau kode" style="width:100%;margin-bottom:8px"><div class="pick" id="pg"></div>`);
  const draw = q => { $('#pg', ov).innerHTML = S.gl.filter(g => !q || (g.nama + ' ' + g.kode).toLowerCase().includes(q.toLowerCase())).map(g => `<button data-k="${g.kode}" class="${g.kode === S.guru ? 'on' : ''}"><b>${g.kode}. ${esc(g.nama)}</b><br><span class="sm">${esc(g.ajar.map(a => MAP[a.mapel].singkat + ' ' + kelasRange(a.kelas)).join(' · ') || g.tugas || '—')}</span></button>`).join(''); };
  draw(''); $('#qg', ov).oninput = e => draw(e.target.value); setTimeout(() => $('#qg', ov).focus(), 50);
  $('#pg', ov).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.guru = +b.dataset.k; save(); ov.remove(); route(); };
}
function palette() {
  const items = [
    ...NAV.flatMap(([, it]) => it.filter(([k]) => !window.Akun || Akun.boleh(k)).map(([k, l]) => ({ t: l, s: 'Halaman', go: () => location.hash = '#' + k }))),
    ...S.gl.map(g => ({ t: g.nama, s: `Jadwal guru · kode ${g.kode}`, go: () => { jMode = 'guru'; jGuru = g.kode; location.hash = '#jadwal'; route(); } })),
    ...D.kelas.map(k => ({ t: `Kelas ${k}`, s: 'Jadwal kelas', go: () => { jMode = 'kelas'; jKelas = k; location.hash = '#jadwal'; route(); } })),
    ...D.mapel.filter(m => m.cp).map(m => ({ t: `CP ${m.nama}`, s: 'Capaian pembelajaran', go: () => { cpF.m = m.cp; location.hash = '#cp'; route(); } }))
  ];
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="dlg cmd" role="dialog" aria-modal="true" aria-label="Cari"><input id="cq2" placeholder="Ketik halaman, nama guru, kelas, atau mapel…" autocomplete="off"><ul id="cl2"></ul></div>`;
  document.body.appendChild(ov); let sel = 0, list = [];
  const draw = () => { const q = $('#cq2', ov).value.toLowerCase(); list = items.filter(x => !q || (x.t + ' ' + x.s).toLowerCase().includes(q)).slice(0, 40); sel = Math.min(sel, Math.max(0, list.length - 1)); $('#cl2', ov).innerHTML = list.map((x, i) => `<li data-i="${i}" class="${i === sel ? 'on' : ''}">${esc(x.t)}<small>${esc(x.s)}</small></li>`).join('') || '<li>Tidak ada hasil</li>'; };
  const go = i => { const x = list[i]; ov.remove(); if (x) x.go(); };
  $('#cq2', ov).oninput = () => { sel = 0; draw(); };
  $('#cq2', ov).onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } if (e.key === 'Enter') go(sel); if (e.key === 'Escape') ov.remove(); };
  ov.onclick = e => { const li = e.target.closest('[data-i]'); if (li) go(+li.dataset.i); else if (e.target === ov) ov.remove(); };
  draw(); setTimeout(() => $('#cq2', ov).focus(), 30);
}
const applyTheme = () => { if (S.theme) document.documentElement.dataset.theme = S.theme; else delete document.documentElement.dataset.theme; };
const ring = (pct, color, label, sub) => { const r = 44, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct)); return `<div class="ring"><svg viewBox="0 0 112 112" role="img" aria-label="${esc(label)} ${Math.round(p)}%"><circle cx="56" cy="56" r="${r}" fill="none" stroke="var(--soft)" stroke-width="10"/><circle cx="56" cy="56" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * p / 100} ${c}" transform="rotate(-90 56 56)"/><text x="56" y="62" text-anchor="middle" font-size="22" font-weight="800" fill="var(--ink)" font-family="inherit">${Math.round(p)}%</text></svg><b>${esc(label)}</b><span>${esc(sub)}</span></div>`; };
const stat = (disc, icon, num, lbl, pct, meter, foot) => `<div class="card stat"><div class="disc ${disc}">${ic(I[icon])}</div><div class="num">${num}</div><div class="lbl">${lbl}</div>${pct != null ? `<div class="meter ${meter || ''}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>` : ''}${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;

/* ---------------- Beranda ---------------- */
function ribbon(sem, g) {
  const ws = weeks(sem), td = todayISO();
  const months = []; ws.forEach(w => { const l = months[months.length - 1]; if (l && l.mk === w.mk) l.n++; else months.push({ mk: w.mk, n: 1 }); });
  return `<div><div class="row" style="justify-content:space-between"><b>Kelas ${ROMAWI[g]}</b><span class="sm">${effWeeks(sem, g)} minggu efektif</span></div>
  <div class="rib">${ws.map(w => { const cls = w.eff(g) ? '' : w.k[g] ? 'part' : 'off'; const now = td >= w.mon && td <= addD(w.mon, 6) ? ' now' : ''; const ev = [...new Set(w.days.flatMap(d => evOn(d, g).map(e => e.ket)))].join('; '); return `<i class="${cls}${now}" title="Minggu ${tgl(w.mon)}: ${w.k[g]} hari KBM${ev ? ' — ' + esc(ev) : ''}"></i>`; }).join('')}</div>
  <div class="ribm">${months.map(m => `<span style="--w:${m.n}">${BLN[+m.mk.slice(5) - 1].slice(0, 3)}</span>`).join('')}</div></div>`;
}
function vBeranda() {
  const g = GURU[S.guru], td = todayISO(), sem = semOf(td) || 'ganjil';
  const aj = ajarGuru(S.guru), grades = [...new Set(aj.map(a => grade(a.kelas)))].sort();
  const mg = grades[grades.length - 1] || 9;
  const h = HR[P(td).getDay()];
  const todays = slotsGuru(S.guru).filter(s => s.hari === h).sort((a, b) => a.jam - b.jam);
  const jpMinggu = slotsGuru(S.guru).length;
  const sisa = aj.map(a => { const m = meetings(S.guru, a.kelas, a.mapel, sem, addD(td, 1)); return { ...a, n: m.length, jp: m.reduce((s, x) => s + x.jp, 0), next: m[0] }; });
  const ws = weeks(sem); const eff = ws.filter(w => w.eff(mg)); const lewat = eff.filter(w => w.mon <= td).length;
  const [sa, sb] = D.semester[sem]; const semPct = (P(td) - P(sa)) / (P(sb) - P(sa)) * 100;
  const prota = aj.length ? (() => { const a = aj[0]; const k = `${S.guru}|${a.mapel}|${a.kelas}|${sem}`; const list = S.prota[k] || []; const used = list.reduce((s, t) => s + (+t.jp || 0), 0); const avail = meetings(S.guru, a.kelas, a.mapel, sem).reduce((s, m) => s + m.jp, 0); return { pct: avail ? used / avail * 100 : 0, lbl: `${MAP[a.mapel].singkat} ${a.kelas}: ${used}/${avail} JP` }; })() : { pct: 0, lbl: 'tanpa penugasan' };
  const cov = coverage();
  const ev = S.events.filter(e => e.selesai >= td).sort((a, b) => a.mulai.localeCompare(b.mulai)).slice(0, 6);
  const rel = ds => { const n = Math.round((P(ds) - P(td)) / 864e5); return n <= 0 ? 'sedang berlangsung' : n === 1 ? 'besok' : `${n} hari lagi`; };
  const graphs = (S.graphs[S.guru] || []).length;
  const jam = new Date().getHours(); const sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
  return `<div class="page">
  <div class="ph"><div><h1>${sapa}, ${esc(g.nama.split(',')[0])}</h1><p class="lede">${tglP(td)} ${P(td).getFullYear()} · Semester ${sem} ${D.sekolah.tp}${S.jgen ? ' · jadwal hasil Auto Jadwal aktif' : ''}</p></div><a class="btn pri" href="#kanvas">${ic(I.plus)}Rakit RPM</a></div>
  <div class="stats">
   ${stat('b', 'week', `${eff.length - lewat}`, `minggu efektif tersisa (kelas ${ROMAWI[mg]})`, eff.length ? lewat / eff.length * 100 : 0, '', `${lewat} dari ${eff.length} minggu sudah berjalan`)}
   ${stat('v', 'clock', jpMinggu, 'JP tatap muka per minggu', jpMinggu / 24 * 100, 'v', `${new Set(aj.map(a => a.kelas)).size} kelas · ${new Set(aj.map(a => a.mapel)).size} mapel`)}
   ${stat('g', 'flag', sisa.reduce((s, r) => s + r.n, 0), 'pertemuan tersisa semester ini', null, '', `${sisa.reduce((s, r) => s + r.jp, 0)} JP sebelum akhir semester`)}
   ${stat('o', 'node', graphs, 'kanvas RPM tersimpan', null, '', graphs ? 'Lanjutkan di Kanvas RPM' : 'Belum ada; mulai dari preset')}
  </div>
  <div class="cols">
   <section class="card"><div class="ch"><h2>Semester ${sem}</h2><a href="#kalender">Lihat kalender →</a></div>
    <div style="display:grid;gap:16px">${(grades.length ? grades : [9]).map(x => ribbon(sem, x)).join('')}</div>
    <div class="legend"><span><i style="background:var(--pri)"></i>Efektif</span><span><i style="background:color-mix(in srgb,var(--pri) 40%,var(--card))"></i>Sebagian</span><span><i style="background:var(--lib)"></i>Tidak efektif</span><span><i style="outline:3px solid var(--yel)"></i>Minggu ini</span></div>
    <div class="rings">${ring(semPct, 'var(--pri)', 'Semester berjalan', `${tgl(sa).slice(0, -5)} – ${tgl(sb).slice(0, -5)}`)}${ring(prota.pct, 'var(--vio)', 'Prota tersusun', prota.lbl)}${ring(cov.ok / cov.need * 100, 'var(--ok)', 'Penugasan guru', `${cov.ok}/${cov.need} kelas-mapel`)}</div>
   </section>
   <section class="card"><div class="ch"><h2>Agenda terdekat</h2><a href="#kalender">Semua →</a></div>
    <ul class="feed">${ev.map(e => `<li><span class="ic ${e.jenis === 'libur' ? 'lib' : e.jenis === 'asesmen' ? 'ase' : ''}">${ic(I[e.jenis === 'asesmen' ? 'flag' : 'kalender'])}</span><span><b>${esc(e.ket)}</b><small>${tglP(e.mulai)}${e.selesai !== e.mulai ? ' – ' + tglP(e.selesai) : ''} · kelas ${e.kelas.map(x => ROMAWI[x]).join(', ')}</small></span><span class="t">${rel(e.mulai)}</span></li>`).join('') || '<li>Tidak ada agenda.</li>'}</ul>
   </section>
  </div>
  <div class="cols2" style="margin-top:18px">
   <section class="card today"><div class="ch"><h2>Jadwal hari ini</h2><a href="#jadwal">Jadwal lengkap →</a></div>${todays.length ? `<ul class="feed">${todays.map(s => { const evs = evOn(td, grade(s.kelas)); return `<li><span class="ic">${ic(I.clock)}</span><span><b>${s.kelas} · ${esc(MAP[s.mapel]?.nama || s.mapel)}</b><small><span class="t2">${s.mulai}–${s.selesai}</span> · jam ke-${s.jam}</small></span>${evs.length ? `<span class="chip warn">${esc(evs[0].ket)}</span>` : '<span class="chip ok">KBM</span>'}</li>`; }).join('')}</ul>` : `<p class="sm">Tidak ada jam mengajar ${h === 'Minggu' || h === 'Sabtu' ? 'di akhir pekan' : 'hari ini'}.</p>`}</section>
   <section class="card"><div class="ch"><h2>Sisa pertemuan per kelas</h2><a href="#prota">Prota & Promes →</a></div><div class="scroll"><table class="stack"><thead><tr><th>Kelas</th><th>Mapel</th><th class="n">Pertemuan</th><th class="n">JP</th><th>Berikutnya</th></tr></thead><tbody>${sisa.map(r => `<tr><td><b>${r.kelas}</b></td><td>${MAP[r.mapel].singkat}</td><td class="n">${r.n}</td><td class="n">${r.jp}</td><td>${r.next ? tglP(r.next.ds) : '—'}</td></tr>`).join('') || '<tr><td colspan="5">Tidak ada penugasan mengajar.</td></tr>'}</tbody></table></div></section>
  </div></div>`;
}

/* ---------------- Kalender ---------------- */
let calG = 9;
function monthGrid(y, m, g) {
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, td = todayISO();
  let h = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map(x => `<b>${x}</b>`).join('') + '<span></span>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m + 1)}-${pad(d)}`, w = P(ds).getDay(); const ev = evOn(ds, g);
    const c = w === 0 || w === 6 || !semOf(ds) ? 'wk' : ev.length ? ({ libur: 'lib', asesmen: 'ase', kegiatan: 'keg' })[(ev.find(e => e.jenis === 'asesmen') || ev.find(e => e.jenis === 'libur') || ev[0]).jenis] : 'kbm';
    h += `<span class="${c}${ds === td ? ' td' : ''}" data-d="${ds}" title="${esc(ev.map(e => e.ket).join('; '))}">${d}</span>`;
  }
  return `<div class="mon"><h3>${BLN[m]} ${y}</h3><div class="dg">${h}</div></div>`;
}
function vKalender() {
  const months = []; for (let i = 0; i < 12; i++) { const d = new Date(2026, 6 + i, 1); months.push([d.getFullYear(), d.getMonth()]); }
  const sumT = sem => { const rows = monthSummary(sem, calG); const n = rows.reduce((s, r) => s + r.n, 0), e = rows.reduce((s, r) => s + r.e, 0);
    return `<div class="scroll"><table class="stack"><thead><tr><th>Bulan</th><th class="n">Minggu</th><th class="n">Tidak efektif</th><th class="n">Efektif</th><th>Koreksi manual</th></tr></thead><tbody>${rows.map(r => `<tr><td>${BLN[+r.mk.slice(5) - 1]} ${r.mk.slice(0, 4)}</td><td class="n">${r.n}</td><td class="n">${r.n - r.e}</td><td class="n"><b>${r.e}</b>${r.ov !== undefined && r.ov !== '' ? ` <span class="chip y">manual</span>` : ''}</td><td><input type="number" min="0" max="${r.n}" style="width:96px;min-height:38px" placeholder="auto ${r.auto}" data-ov="${calG}|${r.mk}" value="${r.ov ?? ''}" aria-label="Koreksi ${BLN[+r.mk.slice(5) - 1]}"></td></tr>`).join('')}<tr><td><b>Jumlah</b></td><td class="n"><b>${n}</b></td><td class="n"><b>${n - e}</b></td><td class="n"><b>${e}</b></td><td></td></tr></tbody></table></div>`; };
  return `<div class="page"><div class="ph"><div><h1>Kalender & minggu efektif</h1><p class="lede">Hari biru adalah hari KBM untuk kelas terpilih. Minggu efektif bila memuat sedikitnya ${S.threshold} hari KBM; minggu dimasukkan ke bulan hari Seninnya.</p></div>
  <div class="row"><button class="btn" id="mex">${ic(I.dl)}Minggu efektif (.xlsx)</button><button class="btn pri" id="mdoc">${ic(I.dl)}Minggu efektif (.doc)</button></div></div>
  <div class="card" style="margin-bottom:18px"><div class="row"><label for="cg">Kelas</label><select id="cg">${[7, 8, 9].map(g => `<option value="${g}" ${g === calG ? 'selected' : ''}>Kelas ${ROMAWI[g]}</option>`).join('')}</select>
  <label for="th">Ambang minggu efektif</label><select id="th">${[1, 2, 3, 4, 5].map(n => `<option ${n === S.threshold ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="sm">hari KBM</span></div>
  <div class="legend"><span><i style="background:var(--pri2)"></i>KBM</span><span><i style="background:var(--lib)"></i>Libur</span><span><i style="background:var(--keg)"></i>Kegiatan sekolah</span><span><i style="background:var(--ase)"></i>Asesmen</span></div></div>
  <div class="months" id="months">${months.map(([y, m]) => monthGrid(y, m, calG)).join('')}</div>
  <div class="cols2" style="margin-top:18px"><section class="card"><div class="ch"><h2>Semester ganjil · kelas ${ROMAWI[calG]}</h2></div>${sumT('ganjil')}</section><section class="card"><div class="ch"><h2>Semester genap · kelas ${ROMAWI[calG]}</h2></div>${sumT('genap')}</section></div>
  <p class="note">Hitungan otomatis dapat berbeda ±1 minggu per bulan dari tabel manual sekolah karena cara membagi minggu yang melintasi dua bulan; jumlah semester ganjil kelas IX = 19, sama dengan dokumen kaldik.</p>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Daftar acara (tidak ada KBM)</h2><div class="row"><button class="btn sm2 pri" id="addev">${ic(I.plus)}Tambah acara</button><button class="btn sm2" id="resetev">Kembalikan ke kaldik sekolah</button></div></div>
  <div class="scroll"><table id="evt" class="stack"><thead><tr><th>Mulai</th><th>Selesai</th><th>Keterangan</th><th>Jenis</th><th>Kelas terdampak</th><th></th></tr></thead><tbody>${S.events.slice().sort((a, b) => a.mulai.localeCompare(b.mulai)).map(e => `<tr data-id="${e.id}"><td><input type="date" data-k="mulai" value="${e.mulai}" aria-label="Mulai"></td><td><input type="date" data-k="selesai" value="${e.selesai}" aria-label="Selesai"></td><td><input data-k="ket" value="${esc(e.ket)}" style="width:100%;min-width:180px" aria-label="Keterangan"></td><td><select data-k="jenis" aria-label="Jenis">${['libur', 'kegiatan', 'asesmen'].map(j => `<option ${j === e.jenis ? 'selected' : ''}>${j}</option>`).join('')}</select></td><td style="white-space:nowrap">${[7, 8, 9].map(g => `<label style="margin-right:8px;color:var(--ink)"><input type="checkbox" data-g="${g}" ${e.kelas.includes(g) ? 'checked' : ''} style="min-height:auto"> ${ROMAWI[g]}</label>`).join('')}</td><td><button class="btn sm2 danger" data-del>Hapus</button></td></tr>`).join('')}</tbody></table></div></section></div>`;
}
function mingguRows(sem) { return [7, 8, 9].map(g => ({ g, rows: monthSummary(sem, g) })); }
function exportMingguXlsx() {
  const sheets = {};
  ['ganjil', 'genap'].forEach(sem => {
    const per = mingguRows(sem); const rows = [['Bulan', 'Minggu', 'Tdk efektif VII', 'Efektif VII', 'Tdk efektif VIII', 'Efektif VIII', 'Tdk efektif IX', 'Efektif IX', 'Keterangan']];
    per[0].rows.forEach((r, i) => rows.push([`${BLN[+r.mk.slice(5) - 1]} ${r.mk.slice(0, 4)}`, r.n, ...per.flatMap(p => [p.rows[i].n - p.rows[i].e, p.rows[i].e]), [...new Set(per.flatMap(p => p.rows[i].ev))].join('; ')]));
    rows.push(['Jumlah', per[0].rows.reduce((s, r) => s + r.n, 0), ...per.flatMap(p => { const n = p.rows.reduce((s, r) => s + r.n, 0), e = p.rows.reduce((s, r) => s + r.e, 0); return [n - e, e]; }), '']);
    sheets[`Semester ${sem}`] = rows;
  });
  sheets['Acara Kaldik'] = [['Mulai', 'Selesai', 'Keterangan', 'Jenis', 'Kelas']].concat(S.events.slice().sort((a, b) => a.mulai.localeCompare(b.mulai)).map(e => [e.mulai, e.selesai, e.ket, e.jenis, e.kelas.map(g => ROMAWI[g]).join(', ')]));
  download(XL.writeXlsx(sheets), `Minggu_Efektif_${D.sekolah.tp.replace('/', '-')}.xlsx`);
}
function exportMingguDoc() {
  const tbl = sem => { const per = mingguRows(sem); return `<h2>Semester ${sem === 'ganjil' ? 'Ganjil' : 'Genap'}</h2><table><tr><th rowspan="2">Bulan</th><th rowspan="2">Jumlah minggu</th><th colspan="2">Kelas VII</th><th colspan="2">Kelas VIII</th><th colspan="2">Kelas IX</th><th rowspan="2">Keterangan</th></tr><tr><th>Tidak efektif</th><th>Efektif</th><th>Tidak efektif</th><th>Efektif</th><th>Tidak efektif</th><th>Efektif</th></tr>${per[0].rows.map((r, i) => `<tr><td>${BLN[+r.mk.slice(5) - 1]} ${r.mk.slice(0, 4)}</td><td style="text-align:center">${r.n}</td>${per.map(p => `<td style="text-align:center">${p.rows[i].n - p.rows[i].e}</td><td style="text-align:center"><b>${p.rows[i].e}</b></td>`).join('')}<td style="font-size:9pt">${esc([...new Set(per.flatMap(p => p.rows[i].ev))].join('; '))}</td></tr>`).join('')}<tr><td><b>Jumlah</b></td><td style="text-align:center"><b>${per[0].rows.reduce((s, r) => s + r.n, 0)}</b></td>${per.map(p => { const n = p.rows.reduce((s, r) => s + r.n, 0), e = p.rows.reduce((s, r) => s + r.e, 0); return `<td style="text-align:center"><b>${n - e}</b></td><td style="text-align:center"><b>${e}</b></td>`; }).join('')}<td></td></tr></table>`; };
  exportDoc(`Minggu_Efektif_${D.sekolah.tp.replace('/', '-')}`, 'Rincian Minggu Efektif', kop() + `<h1>RINCIAN MINGGU EFEKTIF DAN TIDAK EFEKTIF<br>TAHUN PELAJARAN ${D.sekolah.tp}</h1><p>Minggu dihitung efektif bila memuat sedikitnya ${S.threshold} hari KBM.</p>` + tbl('ganjil') + tbl('genap') + sahHTML());
}
function bindKalender() {
  $('#cg').onchange = e => { calG = +e.target.value; route(); };
  $('#th').onchange = e => { S.threshold = +e.target.value; save(); route(); };
  $('#mex').onclick = exportMingguXlsx; $('#mdoc').onclick = exportMingguDoc;
  $$('[data-ov]').forEach(i => i.onchange = () => { S.wov[i.dataset.ov] = i.value; save(); route(); });
  $('#months').onclick = e => { const d = e.target.closest('[data-d]'); if (!d) return; const ev = evOn(d.dataset.d); toast(`${tglP(d.dataset.d)}: ${ev.length ? ev.map(x => x.ket + ' (' + x.kelas.map(g => ROMAWI[g]).join(',') + ')').join('; ') : (kbmDay(d.dataset.d, calG) ? 'KBM' : 'bukan hari sekolah')}`); };
  $('#evt').onchange = e => { const tr = e.target.closest('tr'); const ev = S.events.find(x => x.id === tr.dataset.id); if (!ev) return; if (e.target.dataset.k) ev[e.target.dataset.k] = e.target.value; if (e.target.dataset.g) { const g = +e.target.dataset.g; ev.kelas = e.target.checked ? [...new Set([...ev.kelas, g])].sort() : ev.kelas.filter(x => x !== g); } if (ev.selesai < ev.mulai) ev.selesai = ev.mulai; save(); route(); };
  $('#evt').onclick = e => { if (!e.target.closest('[data-del]')) return; const id = e.target.closest('tr').dataset.id; S.events = S.events.filter(x => x.id !== id); save(); route(); };
  $('#addev').onclick = () => { const td = todayISO(); S.events.push({ id: 'u' + Date.now(), mulai: td, selesai: td, ket: 'Acara baru', jenis: 'kegiatan', kelas: [7, 8, 9] }); save(); route(); };
  $('#resetev').onclick = () => { S.events = JSON.parse(JSON.stringify(D.events)); S.wov = {}; save(); route(); toast('Acara dikembalikan sesuai kaldik sekolah'); };
}

/* ---------------- Jadwal ---------------- */
let jMode = 'matriks', jKelas = null, jGuru = null;
const short = n => String(n).replace(/^(Dr\.|Dra\.?|H\.|Hj\.|N\.)\s*/g, '').replace(/^(H\.|Hj\.)\s*/, '').split(',')[0].split(' ').slice(0, 2).join(' ');
function vJadwal() {
  const cl = clashes(); const myK = [...new Set(ajarGuru(S.guru).map(a => a.kelas))];
  jKelas ||= myK[0] || '9A'; jGuru ||= S.guru;
  const days = D.hari.map(h => ({ h, s: D.jadwal.filter(s => s.hari === h) }));
  let body = '';
  if (jMode === 'matriks') body = Matrix.view();
  else if (jMode === 'guru') {
    const mine = slotsGuru(jGuru);
    body = `<div class="jw">${days.map(({ h, s }) => `<div class="jday"><h3>${h}</h3>${s.map(x => { if (x.jenis !== 'kbm') return `<div class="js rest"><span class="tm">${x.mulai}</span><span>${esc(x.label || '')}</span></div>`; const m = mine.find(y => y.hari === h && y.jam === x.jam); const off = (GURU[jGuru]?.libur || []).some(t => t === h || t === `${h}-${x.jam}`); return m ? `<div class="js mine"><span class="tm">${x.mulai}</span><span>${m.kelas} · ${MAP[m.mapel]?.singkat || ''}</span></div>` : `<div class="js"><span class="tm">${x.mulai}</span><span class="sm">${off ? 'libur' : '—'}</span></div>`; }).join('')}</div>`).join('')}</div><p class="note">${mine.length} JP tatap muka per minggu. Baris kuning adalah jam mengajar.</p>`;
  } else {
    const opts = S.gl.flatMap(g => g.ajar.filter(a => a.kelas.includes(jKelas)).map(a => [g.kode, a.mapel]));
    body = `<div class="jw">${days.map(({ h, s }) => `<div class="jday"><h3>${h}</h3>${s.map(x => { if (x.jenis !== 'kbm') return `<div class="js rest"><span class="tm">${x.mulai}</span><span>${esc(x.label || '')}</span></div>`; const c = cell(x, jKelas); const bad = c[0] && cl.some(z => z.hari === h && z.jam === x.jam && z.kode === c[0]); const has = opts.some(([k, m]) => k === c[0] && m === c[1]); return `<div class="js${c[0] === S.guru ? ' mine' : ''}${bad ? ' clash' : ''}"><span class="tm">${x.mulai}</span><select data-s="${h}|${x.jam}|${jKelas}" aria-label="${h} jam ${x.jam}"><option value="0|">— kosong —</option>${!has && c[0] ? `<option value="${c[0]}|${c[1]}" selected>${MAP[c[1]]?.singkat || c[1]} · ${c[0]} (di luar penugasan)</option>` : ''}${opts.map(([k, m]) => `<option value="${k}|${m}" ${k === c[0] && m === c[1] ? 'selected' : ''}>${MAP[m].singkat} · ${k} ${esc(short(GURU[k].nama))}</option>`).join('')}</select></div>`; }).join('')}</div>`).join('')}</div>`;
    const jc = jpCheck(jKelas);
    body += `<div class="card" style="margin-top:16px"><h3>Pemeriksaan kelas ${jKelas}</h3>${jc.length ? jc.map(r => `<div style="margin:4px 0"><span class="chip warn">${r.m.singkat}</span> terjadwal ${r.ada} JP, seharusnya ${r.harus} JP tatap muka</div>`).join('') : '<span class="chip ok">Semua mapel sesuai JP tatap muka</span>'}
    ${cl.length ? '<div style="margin-top:8px">' + cl.slice(0, 20).map(z => `<div class="sm">Bentrok: ${z.hari} jam ke-${z.jam}, kode ${z.kode} (${esc(short(GURU[z.kode]?.nama || '?'))}) di ${z.kelas.join(' & ')}</div>`).join('') + '</div>' : ''}</div>`;
  }
  return `<div class="page"><div class="ph"><div><h1>Jadwal pelajaran</h1><p class="lede">${S.jgen ? 'Jadwal aktif berasal dari Auto Jadwal atau susunan manual.' : 'Jadwal resmi semester ganjil (berlaku 7 September 2026).'} Susun lewat matriks: seret guru ke sel, geser, tukar, atau hapus; konstrain anti-bentrok diperiksa setiap langkah.</p></div><a class="btn pri" href="#auto">${ic(I.bolt)}Auto Jadwal</a></div>
  ${S.jgen ? `<div class="banner">${ic(I.bolt)}<span style="flex:1">${S.jgenMeta?.manual ? 'Jadwal susunan manual/editor' : 'Jadwal hasil Auto Jadwal'} aktif sejak ${esc(S.jgenMeta?.tgl || '')}.</span><button class="btn sm2" id="jofficial">Kembali ke jadwal resmi</button></div>` : ''}
  <div class="card" style="margin-bottom:16px"><div class="row"><label for="jm">Tampilan</label><select id="jm"><option value="matriks" ${jMode === 'matriks' ? 'selected' : ''}>Matriks semua kelas (editor)</option><option value="guru" ${jMode === 'guru' ? 'selected' : ''}>Per guru</option><option value="kelas" ${jMode === 'kelas' ? 'selected' : ''}>Per kelas (bisa diedit)</option></select>${jMode === 'matriks' ? '' : jMode === 'kelas' ? `<select id="jk" aria-label="Kelas">${D.kelas.map(k => `<option ${k === jKelas ? 'selected' : ''}>${k}</option>`).join('')}</select>` : `<select id="jg" aria-label="Guru">${S.gl.filter(g => g.ajar.length).map(g => `<option value="${g.kode}" ${g.kode === jGuru ? 'selected' : ''}>${g.kode}. ${esc(g.nama)}</option>`).join('')}</select>`}
  ${jMode === 'matriks' ? '' : cl.length ? `<span class="chip warn">${cl.length} bentrok guru</span>` : '<span class="chip ok">Tidak ada bentrok guru</span>'}${jMode !== 'matriks' && Object.keys(S.jedit).length ? `<button class="btn sm2" id="jreset">Batalkan ${Object.keys(S.jedit).length} perubahan</button>` : ''}</div></div>
  ${body}
  <details style="margin-top:16px"><summary><b>Catatan pembacaan jadwal</b></summary><ul class="sm"><li>Struktur kurikulum sekolah 43 JP; di jadwal, 10 mapel terjadwal 1 JP lebih sedikit (PAI 2, PPKn 2, B. Indonesia 5, MTK 4, IPA 4, IPS 3, B. Inggris 3, PJOK 2, Informatika 2, Prakarya 2). Selisih ini dianggap dialihkan ke sesi kokurikuler K1–K5. Mohon konfirmasi ke Wakasek Kurikulum.</li>${D.catatanJadwal.map(x => `<li>${esc(x.replace('catatan: ', ''))}</li>`).join('')}<li>Baris Selasa jam ke-7 tertulis 12.50–12.30 di berkas; dibaca 12.50–13.30.</li></ul></details></div>`;
}
function bindJadwal() {
  $('#jm').onchange = e => { jMode = e.target.value; route(); };
  const k = $('#jk'); if (k) k.onchange = e => { jKelas = e.target.value; route(); };
  const g = $('#jg'); if (g) g.onchange = e => { jGuru = +e.target.value; route(); };
  const o = $('#jofficial'); if (o) o.onclick = () => { S.jgen = null; S.jgenMeta = null; S.jedit = {}; save(); route(); toast('Kembali ke jadwal resmi'); };
  $$('[data-s]').forEach(s => s.onchange = () => { const [c, m] = s.value.split('|'); const [h, j, kl] = s.dataset.s.split('|'); const slot = D.jadwal.find(x => x.hari === h && String(x.jam) === j); const base = (S.jgen && S.jgen[s.dataset.s]) || slot.isi[kl]; if (base[0] === +c && base[1] === m) delete S.jedit[s.dataset.s]; else S.jedit[s.dataset.s] = [+c, m]; save(); route(); });
  const r = $('#jreset'); if (r) r.onclick = () => { S.jedit = {}; save(); route(); };
  if (jMode === 'matriks') Matrix.bind();
}

/* ---------------- Data Guru ---------------- */
let gQ = '';
function vGuru() {
  const cov = coverage(); const mp = D.mapel.filter(m => m.jpTM > 0);
  const totJP = S.gl.reduce((s, g) => s + jpGuru(g), 0), paket = S.gl.reduce((s, g) => s + g.ajar.reduce((x, a) => x + a.kelas.length, 0), 0);
  const list = S.gl.filter(g => !gQ || (g.nama + ' ' + g.kode + ' ' + g.ajar.map(a => MAP[a.mapel].nama + ' ' + a.kelas.join(' ')).join(' ')).toLowerCase().includes(gQ.toLowerCase()));
  return `<div class="page"><div class="ph"><div><h1>Data guru</h1><p class="lede">Penugasan guru adalah masukan utama Auto Jadwal. Satu guru boleh mengajar lebih dari satu mapel. Impor dari Excel/CSV (format Studio atau Master_Database lama), lalu unduh kembali.</p></div>
   <div class="row"><label class="btn pri" for="gimp">${ic(I.up)}Impor Excel/CSV</label><input type="file" id="gimp" accept=".xlsx,.csv" hidden><button class="btn" id="gexp">${ic(I.dl)}Unduh data guru</button></div></div>
  <div class="stats">${stat('b', 'users', S.gl.length, 'guru terdaftar', null, '', `${S.gl.filter(g => g.ajar.length).length} mengajar · ${S.gl.filter(g => !g.ajar.length).length} tugas lain`)}${stat('v', 'jadwal', paket, 'paket guru × kelas × mapel', null, '', `${totJP} JP tatap muka per minggu`)}${stat('g', 'check', `${cov.ok}/${cov.need}`, 'kelas-mapel tercakup tepat satu guru', cov.ok / cov.need * 100, 'g', cov.kosong.length || cov.ganda.length ? `${cov.kosong.length} kosong · ${cov.ganda.length} ganda` : 'Lengkap')}${stat('o', 'clock', `${totJP}/${D.kelas.length * 33}`, 'JP dibutuhkan / kapasitas 33 jam × 19 kelas', totJP / (D.kelas.length * 33) * 100, 'o', '')}</div>
  <section class="card"><div class="ch"><h2>Cakupan kelas × mapel</h2><span class="sm">Angka = kode guru. Merah = belum ada guru, kuning = lebih dari satu guru.</span></div>
   <div class="scroll"><table class="mx"><thead><tr><th class="k">Kelas</th>${mp.map(m => `<th title="${esc(m.nama)}">${m.singkat}</th>`).join('')}</tr></thead><tbody>${D.kelas.map(k => `<tr><td class="k">${k}</td>${mp.map(m => { const c = cov.cells[`${k}|${m.id}`] || []; return `<td class="${!c.length ? 'e' : c.length > 1 ? 'd' : 'o'}" title="${esc(c.map(x => GURU[x]?.nama).join(', '))}">${c.length ? c.join(',') : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Daftar guru</h2><div class="row"><input id="gq" placeholder="Cari nama, mapel, kelas" value="${esc(gQ)}" style="min-width:220px" aria-label="Cari guru"><button class="btn sm2 pri" id="gadd">${ic(I.plus)}Tambah guru</button></div></div>
   <div class="scroll"><table class="stack"><thead><tr><th class="n">Kode</th><th>Nama</th><th>Mengajar</th><th class="n">JP/minggu</th><th>Libur</th><th></th></tr></thead><tbody>${list.map(g => `<tr><td class="n"><b>${g.kode}</b></td><td><b>${esc(g.nama)}</b>${g.tugas ? `<br><span class="sm">${esc(g.tugas)}</span>` : ''}</td><td>${g.ajar.map(a => `<span class="chip b" style="margin:2px">${MAP[a.mapel].singkat} ${kelasRange(a.kelas)}</span>`).join('') || '<span class="sm">—</span>'}</td><td class="n">${jpGuru(g)}</td><td>${(g.libur || []).map(x => `<span class="chip y">${esc(x)}</span>`).join(' ') || '<span class="sm">—</span>'}</td><td><button class="btn sm2" data-edit="${g.kode}">Ubah</button></td></tr>`).join('')}</tbody></table></div></section>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Unduhan lain</h2></div><div class="row"><button class="btn" id="gtpl">${ic(I.dl)}Templat kosong</button><button class="btn" id="gmaster">${ic(I.dl)}Format Master_Database (kompatibel AutoJadwal lama)</button><button class="btn danger" id="greset">Kembalikan ke data resmi sekolah</button></div>
   <p class="note">Format Studio memisahkan sheet Guru dan Penugasan sehingga guru dengan dua mapel tidak hilang. Format master lama kini ditulis satu baris per guru-mapel dengan kolom kode_guru; tool AutoJadwal lama akan membacanya sebagai guru terpisah, jadi bentrok lintas mapel guru yang sama tidak terdeteksi di sana.</p></section></div>`;
}
function editGuru(kode) {
  const g = kode ? JSON.parse(JSON.stringify(GURU[kode])) : { kode: Math.max(...S.gl.map(x => x.kode)) + 1, nama: '', nip: '', tugas: '', gol: '', ajar: [], libur: [], pref: [], maxHari: 0 };
  const rowH = (a, i) => `<div class="card" style="padding:12px;margin-bottom:10px" data-r="${i}"><div class="row" style="margin-bottom:8px"><select data-m aria-label="Mapel">${D.mapel.map(m => `<option value="${m.id}" ${m.id === a.mapel ? 'selected' : ''}>${esc(m.nama)}</option>`).join('')}</select><button class="btn sm2 danger" data-rm type="button">Hapus mapel</button></div><div class="kpills">${D.kelas.map(k => `<label><input type="checkbox" value="${k}" ${a.kelas.includes(k) ? 'checked' : ''}>${k}</label>`).join('')}</div></div>`;
  const ov = dialog(kode ? `Ubah guru ${kode}` : 'Tambah guru', `<div class="cols2"><div class="fld"><label for="en">Nama lengkap dan gelar</label><input id="en" value="${esc(g.nama)}"></div><div class="fld"><label for="ep">NIP</label><input id="ep" value="${esc(g.nip || '')}"></div><div class="fld"><label for="et">Tugas tambahan</label><input id="et" value="${esc(g.tugas || '')}"></div><div class="fld"><label for="el">Jam libur (pisahkan koma: Senin, Selasa-1, 8)</label><input id="el" value="${esc((g.libur || []).join(', '))}"></div><div class="fld"><label for="epr">Preferensi jam (opsional)</label><input id="epr" value="${esc((g.pref || []).join(', '))}"></div><div class="fld"><label for="emx">Maks JP per hari (0 = ikut aturan engine)</label><input id="emx" type="number" min="0" max="10" value="${g.maxHari || 0}"></div></div>
  <h3 style="margin-top:16px">Penugasan</h3><div id="eaj">${g.ajar.map(rowH).join('')}</div><button class="btn sm2" id="eadd" type="button">${ic(I.plus)}Tambah mapel</button>`,
    [['Simpan', o => {
      const nama = $('#en', o).value.trim(); if (!nama) { toast('Nama wajib diisi'); return; }
      g.nama = nama; g.nip = $('#ep', o).value.trim(); g.tugas = $('#et', o).value.trim(); g.libur = splitList($('#el', o).value); g.pref = splitList($('#epr', o).value); g.maxHari = +$('#emx', o).value || 0;
      g.ajar = $$('[data-r]', o).map(r => ({ mapel: $('[data-m]', r).value, kelas: $$('input:checked', r).map(x => x.value) })).filter(a => a.kelas.length);
      const merged = []; g.ajar.forEach(a => { const ex = merged.find(x => x.mapel === a.mapel); if (ex) ex.kelas = [...new Set([...ex.kelas, ...a.kelas])].sort(); else merged.push(a); }); g.ajar = merged;
      const i = S.gl.findIndex(x => x.kode === g.kode); if (i >= 0) S.gl[i] = g; else S.gl.push(g);
      rebuild(); save(); o.remove(); route(); toast('Data guru disimpan');
    }], ...(kode ? [['Hapus guru', o => { if (kode === S.guru) { toast('Tidak bisa menghapus guru yang sedang dipakai'); return; } S.gl = S.gl.filter(x => x.kode !== kode); rebuild(); save(); o.remove(); route(); toast('Guru dihapus'); }]] : [])]);
  $('#eadd', ov).onclick = () => { const d = document.createElement('div'); d.innerHTML = rowH({ mapel: 'mtk', kelas: [] }, $$('[data-r]', ov).length); $('#eaj', ov).appendChild(d.firstChild); };
  $('#eaj', ov).onclick = e => { if (e.target.closest('[data-rm]')) e.target.closest('[data-r]').remove(); };
}
function bindGuru() {
  $('#gimp').onchange = e => { const f = e.target.files[0]; if (f) importGuru(f); e.target.value = ''; };
  $('#gexp').onclick = () => exportGuruStudio(false); $('#gtpl').onclick = () => exportGuruStudio(true); $('#gmaster').onclick = exportGuruMaster;
  $('#greset').onclick = () => dialog('Kembalikan data guru?', '<p>Data guru dan penugasan kembali seperti berkas Pembagian Tugas resmi semester ganjil 2026/2027, termasuk jam libur dari Master_Database.</p>', [['Kembalikan', o => { S.gl = baseGuru(); rebuild(); save(); o.remove(); route(); }]]);
  $('#gadd').onclick = () => editGuru(null);
  let t; $('#gq').oninput = e => { clearTimeout(t); t = setTimeout(() => { gQ = e.target.value; route(); const q = $('#gq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
  $('main').onclick = e => { const b = e.target.closest('[data-edit]'); if (b) editGuru(+b.dataset.edit); };
}

/* ---------------- Auto Jadwal ---------------- */
let ajRun = null;
function ajSlots() { const out = []; D.hari.forEach((h, d) => { let seg = 0, pos = 0, prev = false; D.jadwal.filter(s => s.hari === h).forEach(s => { if (s.jenis !== 'kbm') { if (prev) seg++; prev = false; return; } out.push({ d, hari: h, jam: s.jam, mulai: s.mulai, selesai: s.selesai, pos: pos++, seg: d * 10 + seg }); prev = true; }); }); return out; }
function ajInput(lockOverride) {
  const slots = ajSlots(); const idx = Object.fromEntries(slots.map((s, i) => [`${s.hari}|${s.jam}`, i]));
  const reqs = []; S.gl.forEach(g => g.ajar.forEach(a => a.kelas.forEach(k => { const jp = MAP[a.mapel]?.jpTM || 0; if (jp > 0) reqs.push({ t: g.kode, m: a.mapel, k, jp }); })));
  const teachers = Object.fromEntries(S.gl.map(g => [g.kode, { off: g.libur || [], pref: g.pref || [], maxDay: g.maxHari || 0 }]));
  const locks = lockOverride || Object.entries(S.ajPins).map(([key, [t, m]]) => { const [h, j, k] = key.split('|'); return { i: idx[`${h}|${j}`], k, t, m }; }).filter(l => l.i !== undefined);
  return { slots, classes: D.kelas, reqs, teachers, locks, opt: { ...S.ajOpt } };
}
function preflight() {
  const inp = ajInput(), cov = coverage(), err = [], warn = [], info = [];
  cov.kosong.length && err.push(`${cov.kosong.length} kelas-mapel belum punya guru: ${cov.kosong.slice(0, 12).join(', ')}${cov.kosong.length > 12 ? '…' : ''}`);
  cov.ganda.length && err.push(`${cov.ganda.length} kelas-mapel punya lebih dari satu guru: ${cov.ganda.slice(0, 8).join(', ')}`);
  const perK = {}; inp.reqs.forEach(r => perK[r.k] = (perK[r.k] || 0) + r.jp);
  D.kelas.forEach(k => { const n = perK[k] || 0; if (n > inp.slots.length) err.push(`${k}: butuh ${n} JP, kapasitas ${inp.slots.length} jam.`); else if (n < inp.slots.length) warn.push(`${k}: hanya ${n} dari ${inp.slots.length} jam terisi (sisa jam kosong).`); });
  S.gl.forEach(g => { const need = jpGuru(g); if (!need) return; const free = inp.slots.filter(s => !(S.ajOpt.hormatiLibur && (g.libur || []).some(t => t === s.hari || t === `${s.hari}-${s.jam}` || t === String(s.jam)))).length; const days = new Set(inp.slots.filter(s => !(g.libur || []).includes(s.hari)).map(s => s.hari)).size; const mx = g.maxHari || S.ajOpt.maxHari; if (need > free) err.push(`${g.nama}: ${need} JP, hanya ${free} jam di luar libur.`); else if (need > days * mx) err.push(`${g.nama}: ${need} JP > ${days} hari × maks ${mx} JP/hari.`); else if (need > free * .85) warn.push(`${g.nama}: ${need} JP dari ${free} jam tersedia (sangat padat).`); });
  inp.locks.forEach(l => { const g = GURU[l.t]; const s = inp.slots[l.i]; if (g && (g.libur || []).includes(s.hari)) warn.push(`Sel terkunci ${s.hari} jam ${s.jam} ${l.k} jatuh pada hari libur ${g.nama}.`); });
  let conf = 0; kbmSlots().forEach(s => D.kelas.forEach(k => { const c = s.isi[k]; const g = GURU[c[0]]; if (g && (g.libur || []).includes(s.hari)) conf++; })); if (conf) info.push(`Jadwal resmi menempatkan ${conf} JP pada hari libur guru (data libur dari Master_Database mungkin lebih baru).`);
  return { err, warn, info, inp };
}
function vAuto() {
  const pf = preflight(), L = S.ajLast, inp = pf.inp, o = S.ajOpt;
  const target = inp.reqs.reduce((s, r) => s + r.jp, 0);
  const src = L ? L.cells : null;
  const getC = (h, j, k) => src ? src[keyOf(h, j, k)] : (() => { const s = D.jadwal.find(x => x.hari === h && x.jam === j); return s ? cell(s, k) : null; })();
  const pins = Object.keys(S.ajPins).length;
  const mx = Matrix.readonly(key => { const [h, j, k] = key.split('|'); return getC(h, +j, k) || [0, '']; }, S.ajPins);

  const changed = L ? kbmSlots().reduce((n, s) => n + D.kelas.filter(k => { const a = L.cells[keyOf(s.hari, s.jam, k)] || [0, '']; const b = cell(s, k); return a[0] !== b[0] || a[1] !== b[1]; }).length, 0) : 0;
  return `<div class="page"><div class="ph"><div><h1>Auto Jadwal</h1><p class="lede">Engine penyusun jadwal dari penugasan guru: struktur jam nyata sekolah, blok 2 JP, satu blok mapel per hari per kelas, hari libur guru, dan perbaikan konflik berantai. Hasilnya bisa ditinjau, dikunci sebagian, lalu diterapkan sebagai jadwal aktif.</p></div>
   <div class="row"><button class="btn" id="apf">${ic(I.check)}Cek kelayakan</button><button class="btn pri" id="arun">${ic(I.bolt)}Jalankan engine</button></div></div>
  <div class="stats">${stat('b', 'users', S.gl.filter(g => g.ajar.length).length, 'guru mengajar', null, '', `<a href="#guru">Kelola data guru →</a>`)}${stat('v', 'jadwal', inp.reqs.length, 'paket guru × mapel × kelas', null, '', `${target} JP dari kapasitas ${inp.slots.length * D.kelas.length}`)}${stat(pf.err.length ? 'o' : 'g', pf.err.length ? 'alert' : 'check', pf.err.length || 'Layak', pf.err.length ? 'masalah kelayakan' : 'data siap dijadwalkan', null, '', `${pf.warn.length} peringatan`)}${stat('g', 'bolt', L ? `${L.stats.placed}/${L.stats.target}` : '—', L ? 'JP terjadwal pada hasil terakhir' : 'belum dijalankan', L ? L.stats.placed / L.stats.target * 100 : 0, 'g', L ? `${(L.stats.ms / 1000).toFixed(1)} detik · ${L.stats.attempts} percobaan` : '')}</div>
  <div class="cols">
   <section class="card"><div class="ch"><h2>Laporan engine</h2>${L ? `<span class="chip ${L.missing.length ? 'y' : 'ok'}">${L.missing.length ? 'parsial' : 'lengkap'}</span>` : ''}</div>
    <div class="prog" aria-label="Kemajuan engine"><i id="aprog" style="width:${L ? 100 : 0}%"></i></div><p class="sm" id="amsg" style="margin:6px 0 12px">${L ? `Hasil ${esc(L.tgl)} · ${changed} sel berbeda dari jadwal aktif` : 'Tekan Jalankan engine.'}</p>
    ${pf.err.length ? `<h3>Masalah kelayakan</h3><ul class="sm">${pf.err.map(x => `<li style="color:var(--bad)">${esc(x)}</li>`).join('')}</ul>` : ''}
    ${L ? `<div class="scroll"><table class="stack"><thead><tr><th>Ukuran mutu</th><th class="n">Nilai</th></tr></thead><tbody><tr><td>Mapel sama dua kali di hari yang sama</td><td class="n">${L.stats.dup}</td></tr><tr><td>Blok melintasi istirahat</td><td class="n">${L.stats.cross}</td></tr><tr><td>JP di luar preferensi guru</td><td class="n">${L.stats.prefMiss}</td></tr><tr><td>Perpindahan pada fase poles</td><td class="n">${L.stats.moved}</td></tr><tr><td>Sel terkunci dipertahankan</td><td class="n">${L.stats.locks}</td></tr></tbody></table></div>
    ${L.missing.length ? `<h3 style="margin-top:12px">Belum terjadwal</h3><ul class="sm">${L.missing.map(m => `<li><b>${esc(GURU[m.t]?.nama || m.t)} · ${MAP[m.m]?.singkat} ${m.k} (${m.jp} JP)</b>: ${esc(m.why)}</li>`).join('')}</ul>` : '<p><span class="chip ok">Semua kebutuhan JP terpenuhi tanpa bentrok</span></p>'}
    <div class="row" style="margin-top:12px"><button class="btn pri" id="aapply">${ic(I.check)}Terapkan sebagai jadwal aktif</button><button class="btn" id="aexp">${ic(I.dl)}Ekspor hasil (.xlsx)</button><button class="btn" id="aclear">Buang hasil</button></div>` : ''}
    ${pf.warn.length || pf.info.length ? `<details style="margin-top:12px"><summary class="sm"><b>${pf.warn.length + pf.info.length} catatan</b></summary><ul class="sm">${[...pf.warn, ...pf.info].map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
   </section>
   <section class="card"><div class="ch"><h2>Aturan engine</h2></div>
    <div style="display:grid;gap:12px">
     <div class="row"><div class="fld"><label for="oa">Percobaan</label><input id="oa" type="number" min="1" max="500" value="${o.attempts}" style="width:110px"></div><div class="fld"><label for="ow">Batas waktu (detik)</label><input id="ow" type="number" min="2" max="60" value="${o.waktu}" style="width:110px"></div></div>
     <div class="row"><div class="fld"><label for="ob">Blok JP ideal</label><select id="ob">${[1, 2, 3].map(n => `<option ${n === o.blok ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="fld"><label for="om">Maks JP guru per hari</label><input id="om" type="number" min="2" max="8" value="${o.maxHari}" style="width:110px"></div></div>
     <label class="row" style="color:var(--ink);font-weight:600"><input type="checkbox" id="ol" ${o.hormatiLibur ? 'checked' : ''} style="min-height:auto"> Hormati jam libur guru</label>
     <label class="row" style="color:var(--ink);font-weight:600"><input type="checkbox" id="oi" ${o.lintasIstirahat ? 'checked' : ''} style="min-height:auto"> Blok boleh melintasi istirahat (diberi penalti)</label>
     <p class="sm" style="margin:0">Aturan keras tetap: tidak ada bentrok guru, JP tiap kelas-mapel tepat sesuai JP tatap muka, satu blok mapel per hari per kelas (dilonggarkan hanya pada 30% percobaan terakhir bila perlu).</p>
     <div class="row"><span class="chip v">${ic(I.pin)} ${pins} sel terkunci</span>${pins ? '<button class="btn sm2" id="aunpin">Buka semua kunci</button>' : ''}</div>
    </div></section>
  </div>
  <section class="card" style="margin-top:18px" id="aprev"><div class="ch"><h2>${L ? 'Matriks hasil engine' : 'Matriks jadwal aktif'}</h2><div class="row">${L ? `<button class="btn sm2 pri" id="aedit">${ic(I.jadwal)}Terapkan & buka editor matriks</button>` : '<a class="btn sm2" href="#jadwal">Buka editor matriks</a>'}</div></div>
   <p class="sm" style="margin-top:-6px">Arahkan kursor ke chip guru: semua jam guru yang sama menyala. Klik sel untuk mengunci posisinya pada percobaan berikutnya.${mx.iss.length ? ` <span class="chip warn">${mx.iss.length} isu konstrain</span>` : ''}</p>${mx.html}</section></div>`;
}
function bindAuto() {
  const rd = () => { const o = S.ajOpt; o.attempts = +$('#oa').value || 60; o.waktu = +$('#ow').value || 10; o.blok = +$('#ob').value || 2; o.maxHari = +$('#om').value || 7; o.hormatiLibur = $('#ol').checked; o.lintasIstirahat = $('#oi').checked; save(); };
  ['#oa', '#ow', '#ob', '#om', '#ol', '#oi'].forEach(s => $(s).onchange = () => { rd(); route(); });
  Matrix.bindReadonly();
  const ae = $('#aedit'); if (ae) ae.onclick = () => { applyResult(); jMode = 'matriks'; location.hash = '#jadwal'; };
  $('#apf').onclick = () => { const pf = preflight(); toast(pf.err.length ? `${pf.err.length} masalah kelayakan; lihat laporan` : `Data layak dijadwalkan · ${pf.warn.length} peringatan`); route(); };
  $('#arun').onclick = () => { rd(); runEngine(); };
  const un = $('#aunpin'); if (un) un.onclick = () => { S.ajPins = {}; save(); route(); };
  const ap = $('#aapply'); if (ap) ap.onclick = () => dialog('Terapkan hasil Auto Jadwal?', `<p>Jadwal aktif di seluruh aplikasi (Beranda, Jadwal, Prota, Kanvas) akan memakai hasil ini. Perubahan manual di halaman Jadwal dikosongkan. Jadwal resmi tetap tersimpan dan bisa dikembalikan kapan saja.</p>`, [['Terapkan', ov => { applyResult(); ov.remove(); route(); toast('Jadwal hasil engine kini aktif'); }]]);
  const ex = $('#aexp'); if (ex) ex.onclick = () => exportJadwalXlsx(false);
  const cl = $('#aclear'); if (cl) cl.onclick = () => { S.ajLast = null; save(); route(); };
  $('main').onclick = e => { const c = e.target.closest('[data-pin]'); if (!c) return; const k = c.dataset.pin; if (S.ajPins[k]) delete S.ajPins[k]; else { const [t, m] = c.dataset.c.split('|'); if (+t) S.ajPins[k] = [+t, m]; else { toast('Sel kosong tidak bisa dikunci'); return; } } save(); route(); };
}
function applyResult() { const g = {}; kbmSlots().forEach(s => D.kelas.forEach(k => { const key = keyOf(s.hari, s.jam, k); g[key] = S.ajLast.cells[key] ? [S.ajLast.cells[key][0], S.ajLast.cells[key][1]] : [0, '']; })); S.jgen = g; S.jgenMeta = { tgl: S.ajLast.tgl }; S.jedit = {}; save(); }
function engineRun(inp, prog, done) {
  let busy = true;
  const fin = res => { if (!busy) return; busy = false; ajRun = null; done(res); };
  const fallback = () => { ajRun = 1; setTimeout(() => { try { fin(window.AJengine().run(inp, prog)); } catch (x) { ajRun = null; toast('Engine gagal: ' + x.message); } }, 30); };
  try {
    const src = `const E=(${window.AJengine.toString()})();onmessage=e=>{const r=E.run(e.data,p=>postMessage({p}));postMessage({r})}`;
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    ajRun = w; w.onmessage = e => { if (e.data.p) prog(e.data.p); if (e.data.r) { w.terminate(); fin(e.data.r); } };
    w.onerror = ev => { ev.preventDefault?.(); w.terminate(); fallback(); };
    w.postMessage(inp);
  } catch (e) { fallback(); }
}
const toCells = (inp, res) => { const cells = {}; res.cells.forEach(c => { const s = inp.slots[c.i]; cells[keyOf(s.hari, s.jam, c.k)] = [c.t, c.m, c.lock ? 1 : 0]; }); return cells; };
function runEngine() {
  if (ajRun) return; const inp = ajInput(); const btn = $('#arun'); if (btn) btn.disabled = true;
  const prog = p => { const bar = $('#aprog'), msg = $('#amsg'); if (bar) bar.style.width = `${Math.round(p.at / p.attempts * 100)}%`; if (msg) msg.textContent = `Percobaan ${p.at}/${p.attempts} · terbaik ${p.best}/${p.target} JP`; };
  engineRun(inp, prog, res => {
    S.ajLast = { cells: toCells(inp, res), missing: res.missing, stats: res.stats, tgl: stamp() }; save(); route();
    toast(res.missing.length ? `Engine selesai: ${res.stats.placed}/${res.stats.target} JP; ${res.missing.length} paket perlu ditinjau` : `Engine selesai: ${res.stats.placed}/${res.stats.target} JP terjadwal tanpa bentrok`);
    setTimeout(() => $('#aprev')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  });
}
function fillRest(done) {
  const inp = ajInput([]); const idx = Object.fromEntries(inp.slots.map((s, i) => [`${s.hari}|${s.jam}`, i])); const busy = {}, cnt = {}, locks = [];
  kbmSlots().forEach(s => D.kelas.forEach(k => { const c = cell(s, k); if (!c[0]) return; const g = GURU[c[0]]; const a = g?.ajar.find(x => x.mapel === c[1]); if (!a || !a.kelas.includes(k)) return;
    const bk = `${s.hari}|${s.jam}|${c[0]}`, ck = `${k}|${c[1]}`; if (busy[bk] || (cnt[ck] || 0) >= MAP[c[1]].jpTM) return; busy[bk] = 1; cnt[ck] = (cnt[ck] || 0) + 1; locks.push({ i: idx[`${s.hari}|${s.jam}`], k, t: c[0], m: c[1] }); }));
  inp.locks = locks;
  engineRun(inp, () => { }, res => { const cells = toCells(inp, res); const g = {}; kbmSlots().forEach(s => D.kelas.forEach(k => { const key = keyOf(s.hari, s.jam, k); g[key] = cells[key] ? [cells[key][0], cells[key][1]] : [0, '']; })); S.jgen = g; S.jgenMeta = { tgl: stamp(), manual: true }; S.jedit = {}; save(); done(res); });
}
function exportJadwalXlsx(active) {
  const L = active === true ? null : S.ajLast; const get = (s, k) => L ? (L.cells[keyOf(s.hari, s.jam, k)] || [0, '']) : cell(s, k);
  const mat = [['Hari', 'Jam ke', 'Waktu', ...D.kelas]];
  D.jadwal.forEach(s => mat.push([s.hari, s.jam, `${s.mulai}-${s.selesai}`, ...D.kelas.map(k => { if (s.jenis !== 'kbm') return s.label || ''; const c = get(s, k); return c[0] ? `${c[0]} ${MAP[c[1]]?.singkat || ''}` : ''; })]));
  const per = [['Kode', 'Nama', ...D.hari, 'JP']];
  S.gl.filter(g => g.ajar.length).forEach(g => { let n = 0; per.push([g.kode, g.nama, ...D.hari.map(h => kbmSlots().filter(s => s.hari === h).map(s => { const k = D.kelas.find(k => get(s, k)[0] === g.kode); if (k) { n++; return `${s.jam}:${k}`; } return null; }).filter(Boolean).join(' ')), n]); per[per.length - 1][7] = n; });
  const rekap = [['Kode', 'Nama', 'Target JP', 'Terjadwal', 'Selisih']].concat(S.gl.filter(g => g.ajar.length).map(g => { const t = jpGuru(g); const n = kbmSlots().reduce((x, s) => x + D.kelas.filter(k => get(s, k)[0] === g.kode).length, 0); return [g.kode, g.nama, t, n, n - t]; }));
  const lap = [['Laporan']].concat(L ? [[`Terjadwal ${L.stats.placed}/${L.stats.target} JP dalam ${(L.stats.ms / 1000).toFixed(1)} detik`], [`Mapel ganda per hari: ${L.stats.dup} · lintas istirahat: ${L.stats.cross} · luar preferensi: ${L.stats.prefMiss}`], ...L.missing.map(m => [`Belum terjadwal: ${GURU[m.t]?.nama} ${MAP[m.m]?.singkat} ${m.k} ${m.jp} JP — ${m.why}`])] : [['Jadwal aktif']]);
  const legend = [['Kode', 'Nama guru']].concat(S.gl.map(g => [g.kode, g.nama]));
  download(XL.writeXlsx({ 'Jadwal Matriks': mat, 'Per Guru': per, 'Rekap Guru': rekap, 'Kode Guru': legend, Laporan: lap }), `Hasil_AutoJadwal_${todayISO()}.xlsx`);
}

/* ---------------- CP ---------------- */
let CP = null, cpF = { fase: 'D', m: '', q: '' };
async function loadCP() { if (CP) return CP; if (window.CPDATA) return CP = window.CPDATA; try { const r = await fetch('cp.json'); CP = await r.json(); } catch (e) { CP = []; } return CP; }
function vCP() {
  if (!CP) { loadCP().then(route); return `<div class="page"><h1>Capaian Pembelajaran 2025</h1><p>Memuat 532 rumusan CP…</p></div>`; }
  if (!CP.length) return `<div class="page"><h1>Capaian Pembelajaran 2025</h1><p>Berkas cp.json tidak dapat dibaca. Buka aplikasi melalui alamat web (bukan file://).</p></div>`;
  const myCp = ajarGuru(S.guru).map(a => MAP[a.mapel].cp).find(Boolean); if (!cpF.m) cpF.m = myCp || 'inf';
  const mapels = [...new Map(CP.map(r => [r.m, r.mapel])).entries()];
  const rows = CP.filter(r => (!cpF.fase || r.fase === cpF.fase) && (!cpF.m || r.m === cpF.m) && (!cpF.q || (r.elemen + ' ' + r.cp + ' ' + r.mapel).toLowerCase().includes(cpF.q.toLowerCase())));
  return `<div class="page"><div class="ph"><div><h1>Capaian Pembelajaran 2025</h1><p class="lede">Rujukan Keputusan Kepala BSKAP No. 046/H/KR/2025, dikutip apa adanya. Kanvas RPM mengambil CP dari daftar ini.</p></div></div>
  <div class="card" style="margin-bottom:16px"><div class="row"><select id="cf" aria-label="Fase"><option value="">Semua fase</option>${'ABCDEF'.split('').map(f => `<option ${f === cpF.fase ? 'selected' : ''}>${f}</option>`).join('')}</select>
  <select id="cm" aria-label="Mata pelajaran"><option value="">Semua mapel</option>${mapels.map(([id, n]) => `<option value="${id}" ${id === cpF.m ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
  <input id="cq" placeholder="Cari kata, misalnya pangan" value="${esc(cpF.q)}" style="flex:1;min-width:200px" aria-label="Cari CP"><span class="chip b">${rows.length} rumusan</span></div></div>
  <div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">${rows.slice(0, 120).map(r => `<article class="cpc"><div class="row" style="justify-content:space-between"><span class="el">${esc(r.elemen)}</span><span class="chip">Fase ${r.fase} · ${esc(r.kelas)}</span></div><p style="white-space:pre-line;margin:8px 0">${esc(r.cp) || '<i>Tidak ada capaian tertulis untuk fase ini.</i>'}</p><div class="row" style="justify-content:space-between"><span class="sm">${esc(r.mapel)} · hlm. ${esc(r.hal)}</span><button class="btn sm2" data-cp="${r.id}">Salin</button></div></article>`).join('')}</div>
  ${rows.length > 120 ? '<p class="note">Menampilkan 120 pertama; persempit dengan filter.</p>' : ''}</div>`;
}
function bindCP() {
  if (!$('#cf')) return;
  $('#cf').onchange = e => { cpF.fase = e.target.value; route(); };
  $('#cm').onchange = e => { cpF.m = e.target.value; route(); };
  let t; $('#cq').oninput = e => { clearTimeout(t); t = setTimeout(() => { cpF.q = e.target.value; route(); const q = $('#cq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
  $('main').onclick = e => { const b = e.target.closest('[data-cp]'); if (!b) return; const r = CP.find(x => x.id === b.dataset.cp); copy(`${r.mapel} Fase ${r.fase} — ${r.elemen}: ${r.cp}`); };
}

/* ---------------- Prota & Promes ---------------- */
let pSel = null, pSem = null;
function protaData(code, mapel, kelas, sem) {
  const key = `${code}|${mapel}|${kelas}|${sem}`; const list = S.prota[key] || [];
  const mt = meetings(code, kelas, mapel, sem); const ws = weeks(sem); const g = grade(kelas);
  const cap = ws.map(w => mt.filter(m => m.ds >= w.mon && m.ds <= addD(w.mon, 6)).reduce((s, m) => s + m.jp, 0));
  const alloc = list.map(() => ws.map(() => 0)); let wi = 0; const left = cap.slice(); const sisa = [];
  list.forEach((t, i) => { let need = +t.jp || 0; while (need > 0 && wi < ws.length) { const take = Math.min(need, left[wi]); alloc[i][wi] += take; left[wi] -= take; need -= take; if (left[wi] === 0) wi++; } sisa[i] = need; });
  return { key, list, mt, ws, cap, alloc, sisa, g, avail: cap.reduce((a, b) => a + b, 0), used: list.reduce((s, t) => s + (+t.jp || 0), 0) };
}
function vProta() {
  const aj = ajarGuru(S.guru);
  if (!aj.length) return `<div class="page"><h1>Prota & Promes</h1><p>Guru ini tidak memiliki penugasan mengajar.</p></div>`;
  if (!pSel || !aj.some(a => `${a.mapel}|${a.kelas}` === pSel)) pSel = `${aj[0].mapel}|${aj[0].kelas}`;
  pSem ||= semOf(todayISO()) || 'ganjil';
  const [mapel, kelas] = pSel.split('|'); const d = protaData(S.guru, mapel, kelas, pSem);
  const cpEl = CP ? [...new Set(CP.filter(r => r.m === MAP[mapel].cp && r.fase === 'D').map(r => r.elemen))] : [];
  if (!CP) loadCP().then(() => { if (location.hash === '#prota') route(); });
  const months = []; d.ws.forEach(w => { const l = months[months.length - 1]; if (l && l.mk === w.mk) l.n++; else months.push({ mk: w.mk, n: 1 }); });
  const pct = d.avail ? Math.min(100, d.used / d.avail * 100) : 0;
  const isSample = SAMPLE_PROTA[d.key] && JSON.stringify((S.prota[d.key] || []).map(({ el, tp, jp }) => ({ el, tp, jp }))) === JSON.stringify(SAMPLE_PROTA[d.key]);
  return `<div class="page"><div class="ph"><div><h1>Prota & Promes</h1><p class="lede">JP tersedia dihitung dari pertemuan nyata kelas ini: hari jadwal × hari KBM di kaldik. TP diisi berurutan lalu disebar otomatis ke minggu efektif.</p></div><button class="btn pri" id="pexp">${ic(I.dl)}Ekspor Prota & Promes (.doc)</button></div>
  <div class="card" style="margin-bottom:16px"><div class="row"><select id="ps" aria-label="Mapel dan kelas">${aj.map(a => `<option value="${a.mapel}|${a.kelas}" ${`${a.mapel}|${a.kelas}` === pSel ? 'selected' : ''}>${MAP[a.mapel].singkat} · ${a.kelas}</option>`).join('')}</select>
  <select id="pm" aria-label="Semester"><option value="ganjil" ${pSem === 'ganjil' ? 'selected' : ''}>Semester ganjil</option><option value="genap" ${pSem === 'genap' ? 'selected' : ''}>Semester genap</option></select>
  <button class="btn sm2" id="pcopy">Salin TP ke semua kelas ${ROMAWI[d.g]} saya</button></div></div>
  <div class="stats">${stat('b', 'clock', d.avail, 'JP tersedia', null, '', `${d.mt.length} pertemuan · ${effWeeks(pSem, d.g)} minggu efektif`)}${stat(d.used > d.avail ? 'o' : 'v', 'prota', d.used, 'JP terpakai oleh TP', pct, d.used > d.avail ? 'o' : 'v', d.used > d.avail ? `Kelebihan ${d.used - d.avail} JP` : `Sisa ${d.avail - d.used} JP untuk asesmen dan cadangan`)}${stat('g', 'flag', MAP[mapel].kktp?.[pSem] ? MAP[mapel].kktp[pSem][d.g - 7] : '—', `KKTP ${MAP[mapel].singkat} kelas ${ROMAWI[d.g]}`, null, '', 'Nilai rapor, dokumen kurikulum sekolah')}</div>
  <section class="card"><div class="ch"><h2>Tujuan pembelajaran (Prota)</h2>${isSample ? '<span class="chip y">contoh isian, silakan ubah</span>' : ''}</div>
  <div id="tpl">${d.list.map((t, i) => `<div class="tpr" data-i="${i}"><b style="padding-top:10px">${i + 1}</b><select class="el" data-k="el" aria-label="Elemen CP">${[...new Set([t.el, ...cpEl])].filter(Boolean).map(e => `<option ${e === t.el ? 'selected' : ''}>${esc(e)}</option>`).join('') || '<option>—</option>'}</select><textarea data-k="tp" aria-label="Tujuan pembelajaran">${esc(t.tp)}</textarea><input type="number" min="0" data-k="jp" value="${t.jp}" aria-label="JP"><button class="btn sm2 danger" data-del aria-label="Hapus TP">✕</button></div>`).join('')}</div>
  <button class="btn sm2" id="tpadd">${ic(I.plus)}Tambah TP</button></section>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Program semester (Promes)</h2></div>
  <div class="scroll"><table class="pm"><thead><tr><th rowspan="2">No</th><th rowspan="2">Tujuan pembelajaran</th><th rowspan="2">JP</th>${months.map(m => `<th colspan="${m.n}">${BLN[+m.mk.slice(5) - 1].slice(0, 3)}</th>`).join('')}</tr><tr>${d.ws.map((w, i) => `<th>${i + 1}</th>`).join('')}</tr></thead>
  <tbody>${d.list.map((t, i) => `<tr><td>${i + 1}</td><td class="tp">${esc(t.tp)}${d.sisa[i] ? ` <span class="chip warn">${d.sisa[i]} JP tidak muat</span>` : ''}</td><td>${t.jp}</td>${d.alloc[i].map((v, w) => `<td class="${v ? 'f' : d.cap[w] ? '' : 'x'}">${v || ''}</td>`).join('')}</tr>`).join('')}
  <tr><td></td><td class="tp"><b>JP tersedia per minggu</b></td><td><b>${d.avail}</b></td>${d.cap.map(c => `<td class="${c ? '' : 'x'}">${c}</td>`).join('')}</tr></tbody></table></div>
  <p class="note">Kolom merah muda: minggu tanpa pertemuan (libur, asesmen, atau kegiatan).</p></section></div>`;
}
function bindProta() {
  if (!$('#ps')) return;
  const [mapel, kelas] = pSel.split('|'); const key = `${S.guru}|${mapel}|${kelas}|${pSem}`;
  $('#ps').onchange = e => { pSel = e.target.value; route(); };
  $('#pm').onchange = e => { pSem = e.target.value; route(); };
  $('#tpl').onchange = e => { const r = e.target.closest('[data-i]'); const k = e.target.dataset.k; if (!r || !k) return; S.prota[key][+r.dataset.i][k] = k === 'jp' ? +e.target.value : e.target.value; save(); route(); };
  $('#tpl').onclick = e => { if (!e.target.closest('[data-del]')) return; S.prota[key].splice(+e.target.closest('[data-i]').dataset.i, 1); save(); route(); };
  $('#tpadd').onclick = () => { (S.prota[key] ||= []).push({ el: '', tp: 'Tujuan pembelajaran baru', jp: 2 }); save(); route(); };
  $('#pcopy').onclick = () => { const src = S.prota[key] || []; ajarGuru(S.guru).filter(a => a.mapel === mapel && grade(a.kelas) === grade(kelas) && a.kelas !== kelas).forEach(a => { S.prota[`${S.guru}|${mapel}|${a.kelas}|${pSem}`] = JSON.parse(JSON.stringify(src)); }); save(); toast('TP disalin ke kelas paralel'); };
  $('#pexp').onclick = () => {
    const d = protaData(S.guru, mapel, kelas, pSem); const g = GURU[S.guru];
    const months = []; d.ws.forEach(w => { const l = months[months.length - 1]; if (l && l.mk === w.mk) l.n++; else months.push({ mk: w.mk, n: 1 }); });
    const id = `<table style="border:0"><tr><td style="border:0">Mata pelajaran</td><td style="border:0">: ${esc(MAP[mapel].nama)}</td></tr><tr><td style="border:0">Kelas / Semester</td><td style="border:0">: ${kelas} / ${pSem === 'ganjil' ? 'Ganjil' : 'Genap'}</td></tr><tr><td style="border:0">Tahun pelajaran</td><td style="border:0">: ${D.sekolah.tp}</td></tr><tr><td style="border:0">Guru</td><td style="border:0">: ${esc(g.nama)}</td></tr></table>`;
    const prota = `<h1>PROGRAM TAHUNAN (PROTA)</h1>${id}<table><tr><th>No</th><th>Elemen CP</th><th>Tujuan pembelajaran</th><th>JP</th></tr>${d.list.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t.el)}</td><td>${esc(t.tp)}</td><td>${t.jp}</td></tr>`).join('')}<tr><td colspan="3"><b>Jumlah (tersedia ${d.avail} JP)</b></td><td><b>${d.used}</b></td></tr></table>`;
    const promes = `<h1 style="page-break-before:always">PROGRAM SEMESTER (PROMES)</h1>${id}<table><tr><th rowspan="2">No</th><th rowspan="2">Tujuan pembelajaran</th><th rowspan="2">JP</th>${months.map(m => `<th colspan="${m.n}">${BLN[+m.mk.slice(5) - 1].slice(0, 3)}</th>`).join('')}</tr><tr>${d.ws.map((w, i) => `<th>${i + 1}</th>`).join('')}</tr>${d.list.map((t, i) => `<tr><td>${i + 1}</td><td>${esc(t.tp)}</td><td>${t.jp}</td>${d.alloc[i].map((v, w) => `<td style="text-align:center;${v ? 'background:#c9d5f2' : d.cap[w] ? '' : 'background:#f3d1c9'}">${v || ''}</td>`).join('')}</tr>`).join('')}</table>`;
    exportDoc(`Prota-Promes_${MAP[mapel].singkat}_${kelas}_${pSem}`, `Prota & Promes ${MAP[mapel].singkat} ${kelas}`, kop() + prota + sahHTML() + promes + sahHTML());
  };
}

/* ---------------- Data & cadangan ---------------- */
function vData() {
  const g = GURU[S.guru];
  return `<div class="page"><div class="ph"><div><h1>Data & cadangan</h1><p class="lede">Semua isian tersimpan di browser perangkat ini saja (IndexedDB), tanpa server. Buat cadangan berkala, terutama sebelum membersihkan riwayat browser atau berpindah perangkat.</p></div></div>
  <div class="cols2"><section class="card"><div class="ch"><h2>Profil penyusun</h2></div><div class="fld"><label>Nama</label><input value="${esc(g.nama)}" disabled></div><div class="fld" style="margin-top:10px"><label for="nip">NIP (untuk lembar pengesahan)</label><input id="nip" value="${esc(g.nip || '')}" placeholder="18 digit"></div><div class="fld" style="margin-top:10px"><label for="tgs">Tanggal pengesahan</label><input id="tgs" type="date" value="${S.tglSah}"></div></section>
  <section class="card"><div class="ch"><h2>Cadangan</h2></div><p class="sm">Berkas JSON berisi data guru, kaldik, jadwal, hasil Auto Jadwal, prota, dan semua kanvas RPM.</p><div class="row"><button class="btn pri" id="bx">${ic(I.dl)}Unduh cadangan</button><button class="btn" id="bc">Salin cadangan</button><label class="btn" for="bi">${ic(I.up)}Pulihkan dari berkas</label><input id="bi" type="file" accept=".json,application/json" hidden></div><button class="btn danger" id="br" style="margin-top:12px">Hapus semua data di perangkat ini</button></section>
  <section class="card"><div class="ch"><h2>Sekolah</h2></div><p class="sm" style="margin:0">${esc(D.sekolah.nama)}<br>${esc(D.sekolah.alamat)}<br>Kepala sekolah: ${esc(D.sekolah.kepsek.nama)}<br>NIP ${esc(D.sekolah.kepsek.nip)}</p></section></div>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Visi dan misi</h2></div><p>${esc(D.sekolah.visi)}</p><ol class="sm">${D.sekolah.misi.map(m => `<li>${esc(m)}</li>`).join('')}</ol></section>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Struktur kurikulum dan KKTP</h2></div><div class="scroll"><table class="stack"><thead><tr><th>Mapel</th><th class="n">JP struktur</th><th class="n">JP tatap muka</th><th class="n">KKTP VII</th><th class="n">KKTP VIII</th><th class="n">KKTP IX</th></tr></thead><tbody>${D.mapel.map(m => `<tr><td>${esc(m.nama)}</td><td class="n">${m.jp}</td><td class="n">${m.jpTM}</td>${[0, 1, 2].map(i => `<td class="n">${m.kktp?.ganjil ? m.kktp.ganjil[i] + ' / ' + m.kktp.genap[i] : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">KKTP ditulis ganjil / genap (nilai rapor).</p></section>
  <section class="card" style="margin-top:18px"><div class="ch"><h2>Sumber data</h2></div><ul class="sm">${D.sumber.map(s => `<li>${esc(s)}</li>`).join('')}<li>Master_Database_Jadwal.xlsx (jam libur guru, batas mapel)</li></ul><p class="sm">Versi 0.2 alpha. Data murid tidak pernah diminta per nama.</p></section></div>`;
}
function bindData() {
  $('#nip').onchange = e => { GURU[S.guru].nip = e.target.value; save(); toast('NIP disimpan'); };
  $('#tgs').onchange = e => { S.tglSah = e.target.value; save(); };
  const dump = () => JSON.stringify({ app: 'studio-kontemplasi', saved: new Date().toISOString(), state: JSON.parse(JSON.stringify(S, (k, v) => k[0] === '_' ? undefined : v)) }, null, 1);
  $('#bx').onclick = () => download(new Blob([dump()], { type: 'application/json' }), `cadangan-studio-${todayISO()}.json`);
  $('#bc').onclick = () => copy(dump());
  $('#bi').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (!j.state) throw 0; S = Object.assign(defaults(), j.state); rebuild(); save(); toast('Data dipulihkan'); route(); } catch (x) { toast('Berkas bukan cadangan yang valid'); } };
  $('#br').onclick = () => { dialog('Hapus semua data?', '<p>Data guru, kaldik, jadwal, prota, dan kanvas kembali ke awal. Tindakan ini tidak bisa dibatalkan kecuali Anda punya cadangan.</p>', [['Ya, hapus', ov => { const gk = S.guru; S = defaults(); S.guru = gk; rebuild(); save(); ov.remove(); route(); toast('Data direset'); }]]); };
}

/* ---------------- router ---------------- */
const VIEWS = { beranda: [vBeranda], kalender: [vKalender, bindKalender], jadwal: [vJadwal, bindJadwal], auto: [vAuto, bindAuto], guru: [vGuru, bindGuru], cp: [vCP, bindCP], prota: [vProta, bindProta], data: [vData, bindData] };
function closeDrawer() { $('#side').classList.remove('open'); $('#scrim').classList.remove('open'); }
function route() {
  applyTheme();
  const main = $('#main'); main.onclick = null;
  if (window.Akun) {
    if (!Akun.state) { Akun.ready().then(route); return; }
    if (!Akun.masuk()) { renderNav(); closeDrawer(); Akun.layarMasuk(); return; }
    if (!Akun.demo()) { Akun.terapkanIdentitas(); if (!S.guru || !GURU[S.guru]) { const op = S.gl.find(g => /operator/i.test(g.tugas || '')) || S.gl[0]; if (op) S.guru = op.kode; } }
  }
  if (!S.guru || !GURU[S.guru]) { S.guru = null; renderNav(); pickGuru(); return; }
  renderNav(); closeDrawer();
  const k = (location.hash || '#beranda').slice(1);
  if (window.Akun && !Akun.boleh(k)) {
    const hak=Akun.infoAkses(k);
    const judul=NAV.flatMap(([,items])=>items).find(([key])=>key===k)?.[1]||'Halaman ini';
    const kembali=['beranda','jadwal','kanvas','prota','akun'].filter(x=>x!==k&&Akun.boleh(x))
      .map(x=>{const teks=NAV.flatMap(([,items])=>items).find(([key])=>key===x)?.[1]||x;
        return '<a class="btn sm2" href="#'+x+'">'+esc(teks)+'</a>';}).join('');
    main.innerHTML='<div class="page"><section class="card" style="max-width:620px;margin:auto">'+
      '<span class="chip warn">Akses dibatasi sesuai peran</span><h2 style="margin-top:14px">Halaman '+esc(judul)+' belum tersedia untuk akun ini</h2>'+
      '<p>Anda masuk sebagai <b>'+esc(hak.username)+'</b> dengan peran: <b>'+
      esc(hak.roleLabels.join(', ')||'Belum ditugaskan')+'</b>.</p>'+
      '<p>Untuk membuka halaman ini diperlukan salah satu peran: <b>'+
      esc(hak.requiredLabels.join(' / '))+'</b>.</p>'+
      '<p class="note">Ini pembatasan akses yang disengaja, bukan kegagalan login. Jika tugas Anda memang membutuhkan halaman ini, hubungi operator sekolah untuk memeriksa penugasan akun.</p>'+
      '<div class="row" style="margin-top:18px">'+kembali+'</div></section></div>';
    return;
  }
  if (k === 'kanvas' && window.Kanvas) { Kanvas.mount(main); return; }
  const v = VIEWS[k] || VIEWS.beranda;
  main.innerHTML = v[0](); if (v[1]) v[1]();
}
window.addEventListener('hashchange', () => { route(); $('#main').scrollTop = 0; });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); } });

window.App = { D, S: () => S, save, route, I, NAV, VIEWS, Store, download, rebuild, initials, esc, P, iso, addD, tgl, tglP, todayISO, BLN, HR, MAP, get GURU() { return GURU; }, ROMAWI, grade, ajarGuru, meetings, semOf, loadCP, CP: () => CP, exportDoc, kop, sahHTML, dialog, toast, copy, effWeeks, evOn, kbmDay, short, kelasRange, keyOf, cell, kbmSlots, setCellKey, fillRest, clearAll, exportJadwalXlsx, icon: k => ic(I[k]) };

(async () => {
  await Store.open();
  const st = await Store.get('state');
  S = st ? Object.assign(defaults(), st) : defaults();
  if (!S.gl || !S.gl.length) S.gl = baseGuru();
  if (st && st.nip) Object.entries(st.nip).forEach(([k, v]) => { const g = S.gl.find(x => x.kode === +k); if (g && !g.nip) g.nip = v; });
  rebuild();
  $('#burger').onclick = () => { $('#side').classList.add('open'); $('#scrim').classList.add('open'); };
  $('#scrim').onclick = closeDrawer;
  $('#search').onclick = palette;
  $('#theme').onclick = () => { const dark = S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; S.theme = dark ? 'light' : 'dark'; applyTheme(); save(); };
  const whoClick = () => { if (window.Akun && Akun.state && !Akun.demo()) { location.hash = '#akun'; route(); } else pickGuru(); };
  $('#me').onclick = whoClick; $('#uchip').onclick = whoClick;
  route();
  loadCP();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol) && !window.ONEFILE) { try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { } }
})();
}
