/* Kanvas Kontemplasi — editor node untuk merakit RPM (gaya ComfyUI, tanpa pustaka) */
{
const A = window.App, esc = A.esc;
const TC = { konteks: '#1f3d8f', cp: '#5b3fb0', murid: '#0d7680', infra: '#6b7a8f', renungan: '#c98a00', tp: '#2f7d32', model: '#c8432f', dpl: '#a3367a', dif: '#00838f', alur: '#3d5afe', asesmen: '#8d6e63', cek: '#d32f2f' };
const CAT = { sumber: '#1f3d8f', renung: '#a86f00', proses: '#0d6e78', kontrol: '#b23a28', keluaran: '#141a24' };
const DIM = {
  'Keimanan dan Ketakwaan': 'Mensyukuri karunia Tuhan dan menjaga adab selama belajar.',
  'Kewargaan': 'Peduli lingkungan dan menghargai kearifan lokal Kuningan.',
  'Penalaran Kritis': 'Menganalisis informasi, memberi alasan berbasis data, dan menarik kesimpulan.',
  'Kreativitas': 'Menghasilkan gagasan, solusi, atau karya yang orisinal.',
  'Kolaborasi': 'Bekerja sama dengan pembagian peran yang jelas dan saling menghargai.',
  'Kemandirian': 'Mengatur diri, tekun, dan bertanggung jawab atas proses belajarnya.',
  'Kesehatan': 'Menjaga kesehatan fisik dan mental serta menerapkan K3.',
  'Komunikasi': 'Menyampaikan gagasan secara jelas, santun, lisan maupun tulisan.'
};
const STEP = (nama, fase, w, guru, murid) => ({ nama, fase, w, guru, murid });
const MODELS = {
  discovery: { nama: 'Discovery Learning', metode: 'pengamatan, diskusi kelompok, gallery walk', sintaks: [
    STEP('Stimulasi', 'Memahami', 2, 'Menyajikan fenomena atau benda nyata tentang {materi} melalui {media}.', 'Mengamati dan mencatat hal yang menarik atau mengherankan.'),
    STEP('Identifikasi masalah', 'Memahami', 1, 'Membimbing murid merumuskan pertanyaan penyelidikan yang terhubung dengan {masalah}.', 'Berdiskusi dan menuliskan 2–3 pertanyaan penyelidikan.'),
    STEP('Pengumpulan data', 'Mengaplikasi', 3, 'Memfasilitasi pengamatan, percobaan, atau penelusuran sumber; berkeliling memberi pertanyaan penuntun.', 'Mengumpulkan data sesuai peran kelompok menggunakan LKPD {vak}.'),
    STEP('Pengolahan data', 'Mengaplikasi', 2, 'Membimbing pengolahan data; memberi bantuan bertahap bagi yang kesulitan dan tantangan bagi yang cepat.', 'Mengolah data menjadi tabel atau peta konsep dan menyusun kesimpulan sementara.'),
    STEP('Pembuktian', 'Mengaplikasi', 2, 'Memfasilitasi presentasi atau gallery walk dan meluruskan miskonsepsi: {miskonsepsi}.', 'Membandingkan hasil antarkelompok dan memeriksa dugaan awal.'),
    STEP('Generalisasi', 'Merefleksi', 1, 'Menuntun penarikan kesimpulan dengan pertanyaan reflektif.', 'Merumuskan kesimpulan dengan kata-kata sendiri dan mengaitkannya dengan kehidupan.')] },
  pbl: { nama: 'Problem Based Learning', metode: 'studi kasus, diskusi kelompok, presentasi solusi', sintaks: [
    STEP('Orientasi pada masalah', 'Memahami', 2, 'Menyajikan masalah nyata: {masalah}.', 'Mencermati masalah dan menghubungkannya dengan pengalaman sendiri.'),
    STEP('Mengorganisasi murid', 'Memahami', 1, 'Membentuk kelompok heterogen dan membagi peran.', 'Merumuskan apa yang diketahui, yang perlu dicari, dan rencana kerja.'),
    STEP('Membimbing penyelidikan', 'Mengaplikasi', 3, 'Mendampingi penyelidikan dan memberi sumber belajar {media}.', 'Mengumpulkan informasi dan menguji alternatif solusi {vak}.'),
    STEP('Menyajikan hasil', 'Mengaplikasi', 2, 'Memfasilitasi presentasi solusi dan tanya jawab.', 'Menyajikan solusi beserta alasan dan buktinya.'),
    STEP('Analisis dan evaluasi', 'Merefleksi', 2, 'Membimbing evaluasi proses dan solusi; meluruskan {miskonsepsi}.', 'Menilai kekuatan dan kelemahan solusi serta proses berpikirnya.')] },
  pjbl: { nama: 'Project Based Learning', metode: 'proyek kelompok, pameran karya', spread: true, sintaks: [
    STEP('Pertanyaan mendasar', 'Memahami', 2, 'Mengajukan pertanyaan mendasar yang berangkat dari {masalah}.', 'Mendiskusikan pertanyaan dan menghubungkannya dengan kebutuhan nyata.'),
    STEP('Mendesain perencanaan proyek', 'Mengaplikasi', 2, 'Membimbing perancangan produk, bahan, alat, dan pembagian peran.', 'Menyusun rancangan proyek {vak}.'),
    STEP('Menyusun jadwal', 'Mengaplikasi', 1, 'Menyepakati tenggat dan tonggak kerja.', 'Membuat linimasa kerja kelompok.'),
    STEP('Memantau kemajuan', 'Mengaplikasi', 3, 'Memantau dan memberi umpan balik pada setiap tonggak.', 'Mengerjakan proyek dan mencatat jurnal kemajuan.'),
    STEP('Menguji hasil', 'Mengaplikasi', 2, 'Memfasilitasi uji coba atau pameran karya.', 'Mempresentasikan dan menguji produk.'),
    STEP('Evaluasi pengalaman', 'Merefleksi', 1, 'Memandu refleksi proses dan hasil proyek.', 'Merefleksikan pembelajaran dan rencana perbaikan.')] },
  inkuiri: { nama: 'Inkuiri Terbimbing', metode: 'percobaan, diskusi, laporan', sintaks: [
    STEP('Orientasi', 'Memahami', 1, 'Menyajikan fenomena tentang {materi} melalui {media}.', 'Mengamati fenomena dengan cermat.'),
    STEP('Merumuskan masalah', 'Memahami', 1, 'Membimbing perumusan pertanyaan yang dapat diselidiki.', 'Merumuskan pertanyaan penyelidikan.'),
    STEP('Merumuskan hipotesis', 'Memahami', 1, 'Meminta dugaan sementara beserta alasannya.', 'Menuliskan hipotesis.'),
    STEP('Mengumpulkan data', 'Mengaplikasi', 3, 'Memfasilitasi percobaan atau penelusuran data.', 'Melakukan percobaan dan mencatat data {vak}.'),
    STEP('Menguji hipotesis', 'Mengaplikasi', 2, 'Membimbing analisis data; meluruskan {miskonsepsi}.', 'Membandingkan data dengan hipotesis.'),
    STEP('Merumuskan kesimpulan', 'Merefleksi', 1, 'Menuntun kesimpulan berbasis bukti.', 'Menyimpulkan dan merefleksikan ketidakpastian data.')] },
  jigsaw: { nama: 'Kooperatif Jigsaw', metode: 'kelompok asal dan kelompok ahli, tutor sebaya', sintaks: [
    STEP('Kelompok asal dan pembagian subtopik', 'Memahami', 1, 'Membagi subtopik {materi} kepada setiap anggota.', 'Menerima subtopik dan bahan bacaan.'),
    STEP('Diskusi kelompok ahli', 'Mengaplikasi', 3, 'Mendampingi kelompok ahli menyusun penjelasan.', 'Mendalami subtopik bersama kelompok ahli {vak}.'),
    STEP('Saling mengajar di kelompok asal', 'Mengaplikasi', 3, 'Memantau tutor sebaya dan meluruskan {miskonsepsi}.', 'Mengajarkan subtopik kepada anggota kelompok asal.'),
    STEP('Kuis dan refleksi', 'Merefleksi', 1, 'Memberi kuis singkat dan memandu refleksi.', 'Mengerjakan kuis dan merefleksikan cara belajar.')] },
  komputasi: { nama: 'Pemecahan Masalah Komputasional', metode: 'teka-teki unplugged, pair programming, diskusi strategi', sintaks: [
    STEP('Tantangan pemantik', 'Memahami', 1, 'Menyajikan tantangan atau teka-teki tentang {materi}.', 'Mencoba tantangan secara spontan.'),
    STEP('Dekomposisi dan pengenalan pola', 'Memahami', 2, 'Membimbing memecah masalah dan mencari pola.', 'Menguraikan masalah menjadi bagian kecil {vak}.'),
    STEP('Merancang algoritma', 'Mengaplikasi', 3, 'Mendampingi perancangan langkah penyelesaian (pseudocode/diagram).', 'Menyusun algoritma secara berpasangan.'),
    STEP('Menguji dan menelusuri', 'Mengaplikasi', 2, 'Meminta penelusuran dengan tabel jejak; meluruskan {miskonsepsi}.', 'Menguji algoritma dan memperbaiki kesalahan.'),
    STEP('Refleksi strategi', 'Merefleksi', 1, 'Memandu perbandingan strategi antarpasangan.', 'Menjelaskan strategi paling efisien dan alasannya.')] }
};
const FPR = { Memahami: 'Berkesadaran', Mengaplikasi: 'Bermakna', Merefleksi: 'Berkesadaran' };

/* ---------- jenis node ---------- */
const opt = (v, cur, l) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l ?? v)}</option>`;
const fld = (l, h) => `<div class="fld"><label>${l}</label>${h}</div>`;
const ck = (k, v, l) => `<label class="ck"><input type="checkbox" data-f="${k}" ${v ? 'checked' : ''}> ${l}</label>`;
const NT = {
  identitas: { t: 'Identitas & Waktu', cat: 'sumber', outs: [['konteks', 'konteks']],
    def: () => { const a = A.ajarGuru(A.S().guru)[0] || { mapel: 'inf', kelas: '9A' }; return { mk: `${a.mapel}|${a.kelas}`, sem: A.semOf(A.todayISO()) || 'ganjil', materi: '', n: 2, jp: 2, lintas: '' }; },
    form: n => { const aj = A.ajarGuru(A.S().guru); return fld('Mapel dan kelas', `<select data-f="mk">${aj.map(a => opt(`${a.mapel}|${a.kelas}`, n.f.mk, `${A.MAP[a.mapel].nama} · ${a.kelas}`)).join('') || opt(n.f.mk, n.f.mk)}</select>`) + fld('Materi / topik', `<input data-f="materi" value="${esc(n.f.materi)}" placeholder="Misalnya: Mengenal serealia dan umbi">`) + `<div class="row">${fld('Pertemuan', `<input type="number" min="1" max="12" data-f="n" value="${n.f.n}" style="width:80px">`)}${fld('JP per pertemuan', `<input type="number" min="1" max="4" data-f="jp" value="${n.f.jp}" style="width:80px">`)}${fld('Semester', `<select data-f="sem">${opt('ganjil', n.f.sem, 'Ganjil')}${opt('genap', n.f.sem, 'Genap')}</select>`)}</div>` + fld('Lintas disiplin ilmu (satu per baris)', `<textarea data-f="lintas" placeholder="IPA: kandungan pati&#10;Matematika: persentase">${esc(n.f.lintas)}</textarea>`); },
    run: (i, f) => { const [mapel, kelas] = f.mk.split('|'); const S = A.S(); const td = A.todayISO(); const sem = f.sem; const from = A.semOf(td) === sem ? A.addD(td, 1) : null;
      const mt = A.meetings(S.guru, kelas, mapel, sem, from); const g = A.GURU[S.guru];
      return { konteks: { guru: g.nama, kode: S.guru, mapel, mapelNama: A.MAP[mapel].nama, cpId: A.MAP[mapel].cp, kelas, grade: A.grade(kelas), sem, materi: f.materi.trim(), n: Math.max(1, +f.n || 1), jp: Math.max(1, +f.jp || 1), menit: (Math.max(1, +f.jp || 1)) * A.D.menitJP, tanggal: mt.slice(0, +f.n || 1).map(m => m.ds), tersedia: mt.length, lintas: f.lintas.split('\n').map(s => s.trim()).filter(Boolean) } }; },
    sum: o => { const k = o.konteks; return `<b>${k.kelas} · ${k.n} × ${k.jp} JP (${k.menit} menit)</b>${k.tanggal.map((d, i) => `<span>P${i + 1}: ${A.tglP(d)}</span>`).join('')}${k.tanggal.length < k.n ? `<span style="color:var(--coral)">Hanya ${k.tanggal.length} pertemuan tersisa di semester ini.</span>` : ''}`; } },
  cp: { t: 'Capaian Pembelajaran', cat: 'sumber', ins: [['konteks', 'konteks']], outs: [['cp', 'cp']],
    def: () => ({ m: '', fase: 'D', sel: {} }),
    fk: i => (i.konteks?.cpId || '') + (A.CP() ? A.CP().length : 0),
    form: (n, i) => { const CP = A.CP(); if (!CP) return '<span class="sm">Memuat CP…</span>'; const m = n.f.m || i.konteks?.cpId || 'inf';
      const ms = [...new Map(CP.map(r => [r.m, r.mapel])).entries()]; const rows = CP.filter(r => r.m === m && r.fase === n.f.fase);
      return `<div class="row">${fld('Mapel CP', `<select data-f="m">${ms.map(([id, nm]) => opt(id, m, nm)).join('')}</select>`)}${fld('Fase', `<select data-f="fase">${'ABCDEF'.split('').map(x => opt(x, n.f.fase)).join('')}</select>`)}</div>` + (rows.map(r => `<label class="ck" title="${esc(r.cp)}"><input type="checkbox" data-sel="${r.id}" ${n.f.sel[r.id] ? 'checked' : ''}><span><b>${esc(r.elemen)}</b><br>${esc(r.cp.slice(0, 150))}${r.cp.length > 150 ? '…' : ''}</span></label>`).join('') || '<span class="sm">Tidak ada CP untuk pilihan ini.</span>'); },
    run: (i, f) => { const CP = A.CP() || []; return { cp: CP.filter(r => f.sel[r.id]).map(r => ({ id: r.id, elemen: r.elemen, cp: r.cp, hal: r.hal, mapel: r.mapel, fase: r.fase })) }; },
    sum: o => o.cp.length ? `<b>${o.cp.length} elemen dipilih</b>${o.cp.map(c => `<span>${esc(c.elemen)}</span>`).join('')}` : '<span style="color:var(--coral)">Belum ada elemen CP dipilih.</span>' },
  murid: { t: 'Profil Kelas', cat: 'sumber', outs: [['murid', 'murid']],
    def: () => ({ v: 40, a: 25, k: 35, kesiapan: 'sedang', khusus: 0, minat: '', awal: '' }),
    form: n => ['v', 'a', 'k'].map(x => `<div class="sc"><label>${{ v: 'Visual', a: 'Auditori', k: 'Kinestetik' }[x]}</label><input type="range" min="0" max="100" step="5" data-f="${x}" value="${n.f[x]}" style="min-height:auto"><b>${n.f[x]}</b></div>`).join('') + `<div class="row">${fld('Kesiapan', `<select data-f="kesiapan">${['rendah', 'sedang', 'tinggi'].map(x => opt(x, n.f.kesiapan)).join('')}</select>`)}${fld('Murid perlu pendampingan', `<input type="number" min="0" data-f="khusus" value="${n.f.khusus}" style="width:90px">`)}</div>` + fld('Pengetahuan awal', `<textarea data-f="awal" placeholder="Apa yang sudah mereka ketahui?">${esc(n.f.awal)}</textarea>`) + fld('Minat dan latar', `<input data-f="minat" value="${esc(n.f.minat)}" placeholder="Misalnya: gim, kuliner lokal, sepak bola">`) + '<span class="sm">Tanpa nama murid; cukup gambaran kelas.</span>',
    run: (i, f) => ({ murid: { v: +f.v, a: +f.a, k: +f.k, kesiapan: f.kesiapan, khusus: +f.khusus || 0, minat: f.minat, awal: f.awal } }),
    sum: o => { const m = o.murid, s = m.v + m.a + m.k; return `<span>V ${m.v}% · A ${m.a}% · K ${m.k}%${s !== 100 ? ` <b style="color:var(--coral)">(jumlah ${s}%)</b>` : ''}</span><span>Kesiapan ${m.kesiapan}${m.khusus ? ` · ${m.khusus} murid perlu pendampingan` : ''}</span>`; } },
  infra: { t: 'Infrastruktur & Kemitraan', cat: 'sumber', outs: [['infra', 'infra']],
    def: () => ({ lab: false, proyektor: true, internet: false, hp: true, luar: true, praktik: true, kemitraan: 'Orang tua: berdiskusi di rumah tentang materi\nGuru mapel serumpun: validasi konsep' }),
    form: n => ck('lab', n.f.lab, 'Laboratorium komputer tersedia di jam ini') + ck('proyektor', n.f.proyektor, 'Proyektor / layar') + ck('internet', n.f.internet, 'Internet stabil di kelas') + ck('hp', n.f.hp, 'Murid boleh memakai ponsel (berkelompok)') + ck('luar', n.f.luar, 'Ruang luar / kebun sekolah') + ck('praktik', n.f.praktik, 'Alat dan bahan praktik') + fld('Kemitraan (satu per baris)', `<textarea data-f="kemitraan">${esc(n.f.kemitraan)}</textarea>`),
    run: (i, f) => ({ infra: { ...f, kemitraan: f.kemitraan.split('\n').map(s => s.trim()).filter(Boolean) } }),
    sum: o => `<span>${['lab', 'proyektor', 'internet', 'hp', 'luar', 'praktik'].filter(k => o.infra[k]).map(k => ({ lab: 'Lab komputer', proyektor: 'Proyektor', internet: 'Internet', hp: 'Ponsel', luar: 'Ruang luar', praktik: 'Alat praktik' }[k])).join(' · ') || 'Tanpa sarana khusus (unplugged)'}</span>` },
  renung: { t: 'Renungan Guru', cat: 'renung', outs: [['renungan', 'renungan']],
    def: () => ({ penting: '', masalah: '', miskonsepsi: '', sukses: '', pemantik: '' }),
    Q: [['penting', 'Mengapa materi ini penting bagi murid saya di daerah ini hari ini?'], ['masalah', 'Masalah nyata apa di sekitar murid yang bisa menjadi pintu masuk?'], ['miskonsepsi', 'Miskonsepsi atau kesulitan apa yang mungkin muncul?'], ['sukses', 'Seperti apa tanda murid sudah benar-benar paham, bukan sekadar hafal?'], ['pemantik', 'Pertanyaan pemantik yang ingin saya ajukan']],
    form: n => NT.renung.Q.map(([k, q]) => fld(q, `<textarea data-f="${k}">${esc(n.f[k])}</textarea>`)).join(''),
    run: (i, f) => ({ renungan: { ...f, terisi: NT.renung.Q.filter(([k]) => (f[k] || '').trim().length > 10).length } }),
    sum: o => `<b>${o.renungan.terisi} dari 5 renungan terjawab</b><span>Jawaban ini mengalir ke pemantik, topik kontekstual, prinsip bermakna, dan kriteria asesmen.</span>` },
  tp: { t: 'Tujuan Pembelajaran', cat: 'proses', ins: [['cp', 'cp'], ['konteks', 'konteks']], outs: [['tp', 'tp']],
    def: () => ({ teks: '' }),
    form: n => fld('Satu TP per baris; awali dengan P1:, P2: untuk pertemuan', `<textarea data-f="teks" style="min-height:110px" placeholder="P1: Murid mampu mengidentifikasi …">${esc(n.f.teks)}</textarea>`) + '<button class="btn sm2" data-act="draf">Susun draf dari CP</button>',
    run: (i, f) => { const n = i.konteks?.n || 1; const lines = f.teks.split('\n').map(s => s.trim()).filter(Boolean); const per = Array.from({ length: n }, () => []); const free = [];
      lines.forEach(l => { const m = l.match(/^P(\d+)\s*[:.)-]\s*(.*)$/i); if (m && +m[1] >= 1 && +m[1] <= n) per[+m[1] - 1].push(m[2]); else free.push(l.replace(/^P\d+\s*[:.)-]\s*/i, '')); });
      free.forEach((l, j) => per[Math.min(n - 1, Math.floor(j * n / Math.max(1, free.length)))].push(l));
      return { tp: { per, all: per.flat() } }; },
    sum: o => o.tp.all.length ? o.tp.per.map((p, i) => `<span><b>P${i + 1}</b> ${p.length} TP</span>`).join('') : '<span style="color:var(--coral)">Belum ada TP. Tekan “Susun draf dari CP”.</span>' },
  model: { t: 'Model Pembelajaran', cat: 'proses', ins: [['murid', 'murid'], ['infra', 'infra'], ['konteks', 'konteks'], ['renungan', 'renungan']], outs: [['model', 'model']],
    def: () => ({ pilih: 'auto' }),
    form: n => fld('Model', `<select data-f="pilih">${opt('auto', n.f.pilih, 'Otomatis (skor tertinggi)')}${Object.entries(MODELS).map(([k, m]) => opt(k, n.f.pilih, m.nama)).join('')}</select>`),
    run: (i, f) => { const sc = scoreModels(i); const id = f.pilih === 'auto' ? sc[0].id : f.pilih; return { model: { id, ...MODELS[id], skor: sc, alasan: sc.find(s => s.id === id).why } }; },
    sum: o => o.model.skor.map(s => `<div class="sc"><span style="${s.id === o.model.id ? 'color:var(--ink);font-weight:800' : ''}">${MODELS[s.id].nama.split(' ').slice(0, 2).join(' ')}</span><div class="bar"><i style="width:${s.s}%;${s.id === o.model.id ? '' : 'opacity:.35'}"></i></div><span>${s.s}</span></div>`).join('') + (o.model.alasan.length ? `<span>${esc(o.model.alasan.join('; '))}</span>` : '') },
  dpl: { t: 'Dimensi Profil Lulusan', cat: 'proses', ins: [['cp', 'cp'], ['model', 'model'], ['renungan', 'renungan']], outs: [['dpl', 'dpl']],
    def: () => ({ sel: {} }), fk: i => suggestDPL(i).join('|'),
    form: (n, i) => { const sg = suggestDPL(i); return Object.keys(DIM).map(d => `<label class="ck"><input type="checkbox" data-sel="${esc(d)}" ${n.f.sel[d] ? 'checked' : ''}> ${esc(d)}${sg.includes(d) ? ' <span class="chip y">disarankan</span>' : ''}</label>`).join('') + '<span class="sm">Pilih 1–3. Bila kosong, tiga saran teratas dipakai.</span>'; },
    run: (i, f) => { const sel = Object.keys(DIM).filter(d => f.sel[d]); const list = sel.length ? sel : suggestDPL(i); return { dpl: list.map(d => ({ dim: d, wujud: DIM[d] })) }; },
    sum: o => o.dpl.map(d => `<span><b>${esc(d.dim)}</b></span>`).join('') },
  dif: { t: 'Diferensiasi', cat: 'proses', ins: [['murid', 'murid'], ['infra', 'infra']], outs: [['dif', 'dif']],
    def: () => ({ catatan: '' }),
    form: n => fld('Catatan tambahan (opsional)', `<textarea data-f="catatan">${esc(n.f.catatan)}</textarea>`),
    run: (i, f) => ({ dif: diferensiasi(i, f) }),
    sum: o => `<span><b>Konten</b> ${esc(o.dif.konten)}</span><span><b>Proses</b> ${esc(o.dif.proses)}</span><span><b>Produk</b> ${esc(o.dif.produk)}</span>` },
  alur: { t: 'Pengalaman Belajar & Waktu', cat: 'proses', ins: [['konteks', 'konteks'], ['model', 'model'], ['tp', 'tp'], ['dif', 'dif'], ['renungan', 'renungan']], outs: [['alur', 'alur']],
    def: () => ({ awal: 10, penutup: 10 }),
    form: n => `<div class="row">${fld('Kegiatan awal (menit)', `<input type="number" min="5" max="30" step="5" data-f="awal" value="${n.f.awal}" style="width:90px">`)}${fld('Penutup (menit)', `<input type="number" min="5" max="30" step="5" data-f="penutup" value="${n.f.penutup}" style="width:90px">`)}</div><span class="sm">Inti dibagi otomatis ke sintaks model dan ditandai Memahami, Mengaplikasi, Merefleksi.</span>`,
    run: (i, f) => ({ alur: buildAlur(i, f) }),
    sum: o => o.alur.map((m, k) => `<span><b>P${k + 1}</b> ${m.rows.length} tahap · ${m.total} menit${m.total !== m.target ? ` <b style="color:var(--coral)">(target ${m.target})</b>` : ''}</span>`).join('') },
  asesmen: { t: 'Asesmen', cat: 'proses', ins: [['tp', 'tp'], ['model', 'model'], ['dpl', 'dpl'], ['konteks', 'konteks']], outs: [['asesmen', 'asesmen']],
    def: () => ({ akhir: 'auto' }),
    form: n => fld('Bentuk asesmen akhir', `<select data-f="akhir">${[['auto', 'Sesuai model'], ['tes', 'Tes tertulis'], ['produk', 'Produk / karya'], ['proyek', 'Proyek'], ['kinerja', 'Kinerja / presentasi'], ['portofolio', 'Portofolio']].map(([v, l]) => opt(v, n.f.akhir, l)).join('')}</select>`),
    run: (i, f) => ({ asesmen: buildAsesmen(i, f) }),
    sum: o => `<span><b>Awal</b> ${o.asesmen.awal.length} · <b>Proses</b> ${o.asesmen.proses.length} · <b>Akhir</b> ${esc(o.asesmen.bentuk)}</span><span>Rubrik ${o.asesmen.rubrik.length} kriteria</span>` },
  validator: { t: 'Validator', cat: 'kontrol', ins: [['konteks', 'konteks'], ['cp', 'cp'], ['tp', 'tp'], ['model', 'model'], ['dpl', 'dpl'], ['alur', 'alur'], ['infra', 'infra'], ['renungan', 'renungan'], ['murid', 'murid']], outs: [['cek', 'cek']],
    def: () => ({}), form: () => '<span class="sm">Memeriksa kelengkapan dan konsistensi sebelum dokumen dibuat.</span>',
    run: i => ({ cek: validate(i) }),
    sum: o => o.cek.map(c => `<span style="color:${c.ok ? 'var(--ok)' : c.warn ? '#a86f00' : 'var(--coral)'}">${c.ok ? '✓' : c.warn ? '!' : '✕'} ${esc(c.t)}</span>`).join('') },
  rpm: { t: 'Dokumen RPM', cat: 'keluaran', ins: [['konteks', 'konteks'], ['cp', 'cp'], ['murid', 'murid'], ['infra', 'infra'], ['renungan', 'renungan'], ['tp', 'tp'], ['model', 'model'], ['dpl', 'dpl'], ['dif', 'dif'], ['alur', 'alur'], ['asesmen', 'asesmen'], ['cek', 'cek']], outs: [],
    def: () => ({}), form: () => '<button class="btn pri sm2" data-act="buka">Pratinjau dan ekspor Word</button>',
    run: i => ({ _doc: i.konteks ? compile(i) : '' }),
    sum: (o, n, i) => { const bad = (i.cek || []).filter(c => !c.ok && !c.warn).length; return i.konteks ? `<span>${bad ? `<b style="color:var(--coral)">${bad} masalah dari validator</b>` : '<b style="color:var(--ok)">Siap diekspor</b>'}</span>` : '<span>Hubungkan minimal node Identitas.</span>'; } }
};

/* ---------- logika ---------- */
function scoreModels(i) {
  const m = i.murid || { v: 34, a: 33, k: 33, kesiapan: 'sedang', khusus: 0 }, inf = i.infra || {}, k = i.konteks || { mapel: '', n: 2 }, r = i.renungan || {};
  const out = Object.keys(MODELS).map(id => ({ id, s: 50, why: [] }));
  const add = (id, d, w) => { const o = out.find(x => x.id === id); o.s += d; if (w) o.why.push(w); };
  if (m.v + m.k >= 60) add('discovery', 12, 'banyak murid visual/kinestetik');
  if (m.kesiapan !== 'tinggi') add('discovery', 8, 'kesiapan belum tinggi, perlu penemuan terbimbing');
  if ((r.masalah || '').trim().length > 10) { add('pbl', 16, 'ada masalah nyata dari renungan'); add('pjbl', 6); }
  if (m.kesiapan === 'rendah') { add('pbl', -12, 'kesiapan rendah'); add('inkuiri', -8); }
  if (m.kesiapan === 'tinggi') { add('pbl', 8); add('inkuiri', 8, 'kesiapan tinggi'); }
  if (k.n >= 4) add('pjbl', 22, `${k.n} pertemuan cukup untuk proyek`); else add('pjbl', -24, 'pertemuan terlalu sedikit untuk proyek');
  if (m.k >= 35) add('pjbl', 8);
  if (['ipa', 'ips'].includes(k.mapel)) add('inkuiri', 16, 'mapel berbasis penyelidikan');
  if (m.a >= 35) add('jigsaw', 14, 'banyak murid auditori');
  if (m.khusus > 0) add('jigsaw', 6, 'tutor sebaya membantu murid yang perlu pendampingan');
  if (k.mapel === 'inf') add('komputasi', 26, 'Informatika: berpikir komputasional'); else add('komputasi', -18);
  if (k.mapel === 'inf' && !inf.lab) add('komputasi', 6, 'tanpa lab: unplugged');
  if (k.mapel === 'pkr' && inf.praktik) { add('pjbl', 8, 'Prakarya dengan alat praktik'); add('discovery', 4); }
  out.forEach(o => o.s = Math.max(5, Math.min(100, o.s)));
  return out.sort((a, b) => b.s - a.s);
}
function suggestDPL(i) {
  const txt = ((i.cp || []).map(c => c.cp).join(' ') + ' ' + (i.renungan?.penting || '')).toLowerCase(); const sc = Object.fromEntries(Object.keys(DIM).map(d => [d, 0]));
  const kw = { 'Penalaran Kritis': ['menganalisis', 'mengevaluasi', 'berpikir', 'data', 'membedakan', 'mengidentifikasi'], 'Kreativitas': ['membuat', 'merancang', 'modifikasi', 'karya', 'kreatif', 'menciptakan'], 'Komunikasi': ['mengomunikasikan', 'menyajikan', 'mempresentasikan', 'menulis', 'berbicara'], 'Kesehatan': ['k3', 'kesehatan', 'gizi', 'aman', 'bugar'], 'Kewargaan': ['lingkungan', 'kearifan lokal', 'budaya', 'masyarakat', 'potensi lingkungan'], 'Kolaborasi': ['kelompok', 'bekerja sama', 'kolaborasi'], 'Kemandirian': ['mandiri', 'merefleksi'], 'Keimanan dan Ketakwaan': ['allah', 'tuhan', 'iman', 'ibadah'] };
  Object.entries(kw).forEach(([d, ws]) => ws.forEach(w => { if (txt.includes(w)) sc[d] += 2; }));
  const mid = i.model?.id; if (mid === 'pjbl' || mid === 'jigsaw' || mid === 'pbl') sc['Kolaborasi'] += 3; if (mid === 'inkuiri' || mid === 'komputasi' || mid === 'discovery') sc['Penalaran Kritis'] += 3; if (mid === 'pjbl') sc['Kreativitas'] += 2;
  return Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
}
function diferensiasi(i, f) {
  const m = i.murid || { v: 34, a: 33, k: 33, kesiapan: 'sedang', khusus: 0 }, inf = i.infra || {};
  const konten = `Materi dalam teks ringkas, infografis${inf.proyektor ? ', video pendek' : ''}, dan benda atau contoh konkret${inf.internet ? '; tautan sumber daring untuk pengayaan' : ''}.`;
  const proses = `${m.kesiapan === 'rendah' ? 'Langkah kerja bertahap dan contoh terbimbing' : m.kesiapan === 'tinggi' ? 'Tantangan terbuka dan peran ketua penyelidikan' : 'Kelompok heterogen dengan bantuan bertahap'}${m.khusus ? `; pendampingan khusus dan teman sebaya untuk ${m.khusus} murid` : ''}; tantangan pengayaan bagi yang selesai lebih cepat.`;
  const produk = `Murid memilih bentuk laporan: tabel/peta konsep, penjelasan lisan${inf.hp ? ' atau rekaman/foto' : ''}, atau model/peragaan.`;
  const vak = [['Visual', m.v, `peta konsep, gambar, ${inf.proyektor ? 'tayangan, ' : ''}tabel berwarna`], ['Auditori', m.a, 'pertanyaan pemantik, diskusi, penjelasan teman, presentasi'], ['Kinestetik', m.k, `${inf.praktik ? 'praktik dengan alat dan bahan, ' : ''}${inf.luar ? 'pengamatan di luar kelas, ' : ''}stasiun belajar dan gallery walk`]];
  return { konten, proses, produk, vak, catatan: f.catatan || '' };
}
function fill(t, i) {
  const k = i.konteks || {}, r = i.renungan || {}, inf = i.infra || {};
  const media = inf.proyektor ? 'gambar, video, atau benda nyata' : 'gambar cetak atau benda nyata';
  const vak = '([V] kartu gambar, [A] diskusi, [K] praktik langsung)';
  return t.replace('{materi}', k.materi || 'materi').replace('{masalah}', (r.masalah || 'masalah di sekitar murid').trim()).replace('{miskonsepsi}', (r.miskonsepsi || 'kesalahan konsep yang muncul').trim()).replace('{media}', media).replace('{vak}', vak);
}
function buildAlur(i, f) {
  const k = i.konteks; if (!k || !i.model) return [];
  const m = i.model, r = i.renungan || {}, tps = i.tp?.per || [];
  const steps = m.sintaks; const n = k.n;
  const chunks = m.spread ? Array.from({ length: n }, (_, j) => steps.slice(Math.floor(j * steps.length / n), Math.floor((j + 1) * steps.length / n))).map(c => c.length ? c : [steps[steps.length - 1]]) : Array.from({ length: n }, () => steps);
  return chunks.map((st, j) => {
    const target = k.menit, inti = Math.max(10, target - (+f.awal) - (+f.penutup));
    const wsum = st.reduce((s, x) => s + x.w, 0); let mins = st.map(x => Math.max(5, Math.round(x.w / wsum * inti / 5) * 5));
    let diff = inti - mins.reduce((a, b) => a + b, 0); let idx = mins.indexOf(Math.max(...mins)); mins[idx] += diff;
    const tp = (tps[j] || []).join('; ');
    const rows = [
      { tahap: 'Pembukaan', fase: 'Awal', menit: Math.min(5, +f.awal - 3), guru: 'Salam, doa, presensi, menanyakan kabar, dan menyepakati aturan kelas.', murid: 'Menjawab salam, berdoa, dan menyampaikan kesiapan belajar.', tag: 'Berkesadaran' },
      { tahap: 'Apersepsi dan pemantik', fase: 'Awal', menit: +f.awal - Math.min(5, +f.awal - 3), guru: `Mengaitkan dengan pengalaman murid${r.penting ? ` (${r.penting.trim()})` : ''} dan mengajukan pertanyaan pemantik: “${(r.pemantik || 'Apa yang kalian ketahui tentang ' + (k.materi || 'materi ini') + '?').trim()}” Menyampaikan tujuan: ${tp || 'tujuan pembelajaran pertemuan ini'}.`, murid: 'Menjawab berdasarkan pengalaman dan menuliskan dugaan awal.', tag: 'Bermakna' },
      ...st.map((s, q) => ({ tahap: s.nama, fase: s.fase, menit: mins[q], guru: fill(s.guru, i), murid: fill(s.murid, i), tag: FPR[s.fase] + (s.fase === 'Mengaplikasi' ? ' · Menggembirakan' : '') })),
      { tahap: 'Refleksi dan umpan balik', fase: 'Penutup', menit: +f.penutup, guru: `Memandu refleksi pemahaman (bukan hafalan): ${r.sukses ? `“${r.sukses.trim()}”` : 'murid menjelaskan kembali dengan kata-kata sendiri'}; memberi umpan balik deskriptif dan menyampaikan tindak lanjut.`, murid: 'Mengisi exit ticket 3-2-1 dan menyimpulkan pembelajaran.', tag: 'Berkesadaran' }
    ];
    return { judul: `Pertemuan ${j + 1}`, tanggal: k.tanggal[j] || null, tp: tps[j] || [], rows, total: rows.reduce((s, x) => s + x.menit, 0), target };
  });
}
function buildAsesmen(i, f) {
  const k = i.konteks || {}, m = i.model || {}, tps = (i.tp?.all || []).slice(0, 4), dpl = i.dpl || [];
  const bentuk = f.akhir !== 'auto' ? ({ tes: 'Tes tertulis', produk: 'Produk / karya', proyek: 'Proyek', kinerja: 'Kinerja / presentasi', portofolio: 'Portofolio' })[f.akhir] : ({ pjbl: 'Proyek', pbl: 'Kinerja / presentasi', discovery: 'Kinerja / presentasi dan tes tertulis', inkuiri: 'Laporan penyelidikan', jigsaw: 'Tes tertulis', komputasi: 'Produk algoritma dan tes tertulis' })[m.id] || 'Tes tertulis';
  return { bentuk,
    awal: [`Pertanyaan diagnostik tentang pengetahuan prasyarat ${k.materi || ''}`.trim(), 'Pemetaan gaya belajar dan kesiapan untuk pembentukan kelompok'],
    proses: ['Observasi diskusi dan kerja kelompok dengan rubrik', 'Umpan balik pada LKPD dan draf karya', 'Exit ticket 3-2-1 setiap akhir pertemuan', ...dpl.map(d => `Observasi dimensi ${d.dim}`)],
    akhir: [`${bentuk} yang mengukur seluruh tujuan pembelajaran`, 'Rubrik penilaian 4 tingkat; kriteria ketercapaian sesuai KKTP sekolah'],
    rubrik: (tps.length ? tps : ['Ketepatan konsep']).map(t => ({ kriteria: t.replace(/^murid mampu /i, '').replace(/\.$/, ''), l4: 'Tepat, lengkap, disertai alasan dan contoh sendiri', l3: 'Tepat dan cukup lengkap', l2: 'Sebagian tepat, perlu bantuan', l1: 'Belum tepat, perlu bimbingan ulang' })) };
}
const LEMAH = ['memahami', 'mengetahui', 'mengerti', 'menguasai', 'menghayati'];
function validate(i) {
  const c = [], add = (ok, t, warn) => c.push({ ok, t, warn: !ok && warn });
  const k = i.konteks;
  add(!!k, 'Identitas terhubung'); if (!k) return c;
  add(!!k.materi, 'Materi/topik diisi');
  add(k.tanggal.length >= k.n, k.tanggal.length >= k.n ? `${k.n} pertemuan terjadwal (mulai ${A.tglP(k.tanggal[0])})` : `Hanya ${k.tanggal.length} pertemuan tersisa di semester ${k.sem}`, true);
  add((i.cp || []).length > 0, 'CP dipilih dari dokumen resmi (dikutip apa adanya)');
  const all = i.tp?.all || [];
  add(all.length > 0 && (i.tp.per || []).every(p => p.length), all.length ? 'Setiap pertemuan punya TP' : 'TP belum diisi');
  const lemah = all.filter(t => LEMAH.some(w => t.toLowerCase().includes(w)));
  if (all.length) add(!lemah.length, lemah.length ? `${lemah.length} TP memakai kata kerja sulit diukur (memahami/mengetahui)` : 'Kata kerja TP terukur', true);
  const d = i.dpl || []; add(d.length >= 1 && d.length <= 3, `Dimensi profil lulusan: ${d.length} (ideal 1–3)`);
  const al = i.alur || []; add(al.length && al.every(m => m.total === m.target), al.length ? (al.every(m => m.total === m.target) ? `Alokasi waktu tepat ${k.menit} menit per pertemuan` : 'Alokasi waktu tidak sama dengan durasi pertemuan') : 'Pengalaman belajar belum tersusun');
  const r = i.renungan; add(r && r.terisi >= 3, r ? `Kontemplasi guru: ${r.terisi}/5 terjawab` : 'Renungan guru belum terhubung', true);
  const mu = i.murid; if (mu) add(mu.v + mu.a + mu.k === 100, 'Persentase gaya belajar berjumlah 100%', true);
  const inf = i.infra || {};
  if (k.mapel === 'inf' && !inf.lab) add(false, 'Tanpa lab komputer: pastikan aktivitas unplugged', true);
  if (i.model?.id === 'pjbl' && k.n < 3) add(false, 'Proyek dengan kurang dari 3 pertemuan terlalu padat', true);
  return c;
}
function compile(i) {
  const k = i.konteks, cp = i.cp || [], mu = i.murid, inf = i.infra || {}, r = i.renungan || {}, tp = i.tp || { per: [], all: [] }, m = i.model, dpl = i.dpl || [], dif = i.dif, al = i.alur || [], as = i.asesmen;
  const T = (rows, head) => `<table>${head ? `<tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  let h = A.kop() + `<h1>RENCANA PEMBELAJARAN MENDALAM (RPM)</h1><p style="text-align:center"><b>${esc(k.mapelNama)} · ${esc(k.materi || '-')}</b></p>`;
  h += `<h2>A. IDENTITAS</h2>` + T([['Satuan pendidikan', esc(A.D.sekolah.nama)], ['Penyusun', esc(k.guru)], ['Mata pelajaran', esc(k.mapelNama)], ['Fase / Kelas / Semester', `D / ${k.kelas} / ${k.sem === 'ganjil' ? 'Ganjil' : 'Genap'}`], ['Materi', esc(k.materi || '-')], ['Alokasi waktu', `${k.n} pertemuan × ${k.jp} JP × ${A.D.menitJP} menit`], ['Jadwal pertemuan', k.tanggal.map((d, j) => `P${j + 1}: ${A.tglP(d)} ${A.P(d).getFullYear()}`).join('<br>') || '-'], ['Tahun pelajaran', A.D.sekolah.tp]]);
  h += `<h2>B. IDENTIFIKASI</h2><p><b>1. Murid</b></p>` + (mu ? `<p>Kesiapan belajar: ${mu.kesiapan}.${mu.awal ? ' Pengetahuan awal: ' + esc(mu.awal) : ''}${mu.minat ? ' Minat: ' + esc(mu.minat) + '.' : ''}${mu.khusus ? ` Terdapat ${mu.khusus} murid yang memerlukan pendampingan.` : ''}</p>` + (dif ? T(dif.vak.map(v => [v[0], v[1] + '%', esc(v[2])]), ['Gaya belajar', 'Perkiraan', 'Layanan']) : '') : '<p>-</p>');
  h += `<p><b>2. Materi pelajaran</b></p>` + T([['Relevansi', esc(r.penting || '-')], ['Masalah nyata', esc(r.masalah || '-')], ['Potensi kesulitan', esc(r.miskonsepsi || '-')]]);
  h += `<p><b>3. Dimensi profil lulusan</b></p>` + T(dpl.map(d => [esc(d.dim), esc(d.wujud)]), ['Dimensi', 'Wujud dalam pembelajaran']);
  h += `<h2>C. DESAIN PEMBELAJARAN</h2><p><b>1. Capaian pembelajaran</b> (Keputusan Kepala BSKAP No. 046/H/KR/2025)</p>` + T(cp.map(c => [esc(c.elemen), esc(c.cp)]), ['Elemen', 'Capaian Fase ' + (cp[0]?.fase || 'D')]);
  h += `<p><b>2. Lintas disiplin ilmu</b></p>${k.lintas.length ? ul(k.lintas) : '<p>-</p>'}<p><b>3. Tujuan pembelajaran</b></p>` + T(tp.per.map((p, j) => [`Pertemuan ${j + 1}`, p.map(esc).join('<br>') || '-']), ['Pertemuan', 'Murid mampu …']);
  h += `<p><b>4. Topik pembelajaran</b></p><p>${esc(k.materi || '-')}${r.masalah ? ', dikaitkan dengan masalah nyata: ' + esc(r.masalah) : ''}.</p>`;
  h += `<p><b>5. Praktik pedagogis</b></p>` + (m ? T([['Model', esc(m.nama)], ['Sintaks', m.sintaks.map(s => esc(s.nama)).join(' → ')], ['Metode', esc(m.metode)], ['Alasan pemilihan', esc(m.alasan.join('; ') || 'pilihan guru')], ['Diferensiasi', dif ? `Konten: ${esc(dif.konten)}<br>Proses: ${esc(dif.proses)}<br>Produk: ${esc(dif.produk)}${dif.catatan ? '<br>' + esc(dif.catatan) : ''}` : '-']]) : '<p>-</p>');
  h += `<p><b>6. Kemitraan pembelajaran</b></p>${(inf.kemitraan || []).length ? ul(inf.kemitraan) : '<p>-</p>'}`;
  h += `<p><b>7. Lingkungan pembelajaran</b></p>` + T([['Ruang fisik', `Tempat duduk berkelompok${inf.luar ? ', ruang luar/kebun sekolah' : ''}${inf.lab ? ', laboratorium komputer' : ''}${inf.praktik ? ', meja praktik' : ''}.`], ['Ruang virtual', inf.internet ? 'Kelas daring sekolah untuk materi, unggah hasil, dan diskusi.' : 'Tidak bergantung internet; materi cetak dan berkas luring.'], ['Budaya belajar', 'Aman bertanya, salah adalah bagian dari belajar, saling menghargai pendapat.']]);
  h += `<p><b>8. Pemanfaatan digital</b></p>${ul([inf.proyektor ? 'Tayangan dan video pendek melalui proyektor' : 'Media cetak dan kartu gambar', inf.hp ? 'Ponsel berkelompok untuk dokumentasi dan penelusuran' : 'Dokumentasi oleh guru', inf.lab ? 'Laboratorium komputer untuk praktik' : 'Aktivitas unplugged', inf.internet ? 'Kuis daring sebagai asesmen formatif' : 'Kuis kartu A-B-C-D sebagai asesmen formatif'])}`;
  h += `<p><b>9. Prinsip pembelajaran mendalam</b></p>` + T([['Berkesadaran', 'Tujuan disampaikan sejak awal; murid menelusuri proses berpikirnya lewat refleksi dan exit ticket.'], ['Bermakna', esc(r.penting || 'Materi dikaitkan dengan kehidupan murid.')], ['Menggembirakan', `Aktivitas ${esc(m ? m.metode : 'kolaboratif')} dengan pilihan cara melapor.`]]);
  h += `<h2>D. PENGALAMAN BELAJAR</h2>` + al.map(mt => `<p><b>${mt.judul}${mt.tanggal ? ' — ' + A.tglP(mt.tanggal) : ''}</b> (${mt.total} menit)</p>` + T(mt.rows.map(x => [`<b>${esc(x.tahap)}</b><br><i>${x.fase}</i>`, `<b>Guru:</b> ${esc(x.guru)}<br><b>Murid:</b> ${esc(x.murid)}<br><i>${esc(x.tag)}</i>`, `${x.menit} menit`]), ['Tahap', 'Kegiatan guru dan murid', 'Waktu'])).join('');
  if (as) h += `<h2>E. ASESMEN</h2><p><b>Asesmen awal</b></p>${ul(as.awal)}<p><b>Asesmen proses</b></p>${ul(as.proses)}<p><b>Asesmen akhir: ${esc(as.bentuk)}</b></p>${ul(as.akhir)}` + T(as.rubrik.map(x => [esc(x.kriteria), x.l4, x.l3, x.l2, x.l1]), ['Kriteria', 'Sangat baik (4)', 'Baik (3)', 'Cukup (2)', 'Perlu bimbingan (1)']);
  h += `<h2>F. PENGESAHAN</h2>` + A.sahHTML();
  if (r.terisi) h += `<h2 style="page-break-before:always">Lampiran: Catatan kontemplasi guru</h2>` + T(NT.renung.Q.filter(([q]) => r[q]).map(([q, l]) => [esc(l), esc(r[q])]));
  return h;
}

/* ---------- graf ---------- */
const uid = () => Math.random().toString(36).slice(2, 8);
const SEED = {
  16: { materi: 'Mengenal Serealia dan Umbi-Umbian', lintas: 'IPA: kandungan pati dan uji iodin\nIPS: nilai tambah produk olahan', renung: { penting: 'Murid tumbuh di daerah penghasil singkong, ubi, dan padi, tetapi belum melihatnya sebagai bahan olahan bernilai jual.', masalah: 'Harga singkong di desa sekitar sekolah jatuh saat panen raya sehingga petani merugi.', miskonsepsi: 'Menganggap semua tepung berasal dari gandum; tidak tahu singkong mentah mengandung asam sianida.', sukses: 'Murid dapat menjelaskan mengapa umbi cepat rusak dan mengusulkan olahan yang aman dan layak jual.', pemantik: 'Kalau beras mahal, apakah kita tetap bisa kenyang? Pakai apa?' } },
  26: { materi: 'Berpikir Komputasional: Graf dan Pohon', lintas: 'Matematika: logika dan teori graf\nIPS: rute antardesa di kecamatan', renung: { penting: 'Murid setiap hari memakai aplikasi peta dan ojek daring tanpa tahu cara rute dihitung.', masalah: 'Kurir paket harus mengantar ke beberapa desa di kecamatan dengan waktu terbatas.', miskonsepsi: 'Mengira rute terdekat selalu didapat dengan memilih jalan terpendek di setiap langkah.', sukses: 'Murid dapat memodelkan rute menjadi graf dan menjelaskan strategi penelusurannya.', pemantik: 'Bagaimana aplikasi peta tahu rute tercepat ke rumah teman?' } }
};
function preset(model) {
  const S = A.S(), sd = SEED[S.guru] || {};
  const N = (type, x, y, f = {}) => ({ id: uid(), type, x, y, f: { ...NT[type].def(), ...f } });
  const idn = N('identitas', 40, 40, { materi: sd.materi || '', lintas: sd.lintas || '', n: model === 'pjbl' ? 4 : 2 }),
    cpn = N('cp', 40, 560), mu = N('murid', 400, 40, { kesiapan: 'sedang' }), inf = N('infra', 400, 560, { lab: false }),
    re = N('renung', 760, 40, sd.renung || {}), tp = N('tp', 760, 760), mo = N('model', 1120, 40, { pilih: model === 'auto' ? 'auto' : model }), dp = N('dpl', 1120, 420),
    df = N('dif', 1120, 800), al = N('alur', 1480, 40), as = N('asesmen', 1480, 330), va = N('validator', 1480, 620), rp = N('rpm', 1840, 220);
  const nodes = [idn, cpn, mu, inf, re, tp, mo, dp, df, al, as, va, rp];
  const W = []; const w = (a, p, b, q) => W.push({ id: uid(), from: [a.id, p], to: [b.id, q || p] });
  [cpn, tp, mo, al, as, va, rp].forEach(n => w(idn, 'konteks', n)); [tp, dp, va, rp].forEach(n => w(cpn, 'cp', n)); [mo, df, va, rp].forEach(n => w(mu, 'murid', n)); [mo, df, va, rp].forEach(n => w(inf, 'infra', n));
  [mo, dp, al, va, rp].forEach(n => w(re, 'renungan', n)); [al, as, va, rp].forEach(n => w(tp, 'tp', n)); [dp, al, as, va, rp].forEach(n => w(mo, 'model', n)); [as, va, rp].forEach(n => w(dp, 'dpl', n));
  [al, rp].forEach(n => w(df, 'dif', n)); [va, rp].forEach(n => w(al, 'alur', n)); w(as, 'asesmen', rp); w(va, 'cek', rp);
  const g = { id: uid(), nama: `${sd.materi || 'RPM baru'} · ${MODELS[model]?.nama || 'otomatis'}`, nodes, wires: W, view: { x: 20, y: 20, z: 0.62 }, upd: Date.now() };
  return g;
}
function graphsOf() { const S = A.S(); return (S.graphs[S.guru] ||= []); }
function current() { const gs = graphsOf(); const S = A.S(); let g = gs.find(x => x.id === S.active); if (!g) { g = gs[0]; if (!g) { g = preset('auto'); gs.push(g); autoCP(g); } S.active = g.id; A.save(); } return g; }
function autoCP(g) { A.loadCP().then(CP => { const S = A.S(); const idn = g.nodes.find(n => n.type === 'identitas'); const cpn = g.nodes.find(n => n.type === 'cp'); if (!idn || !cpn || Object.keys(cpn.f.sel).length) return; const m = A.MAP[idn.f.mk.split('|')[0]].cp; CP.filter(r => r.m === m && r.fase === 'D').slice(0, 2).forEach(r => cpn.f.sel[r.id] = true); const tp = g.nodes.find(n => n.type === 'tp'); A.save(); if (V.g === g) { evaluate(); if (tp && !tp.f.teks) { draftTP(tp); evaluate(); A.save(); } renderAll(); } }); }

/* ---------- evaluasi ---------- */
function inputsOf(g, n) { const o = {}; (NT[n.type].ins || []).forEach(([p]) => { const w = g.wires.find(w => w.to[0] === n.id && w.to[1] === p); if (w) { const src = g.nodes.find(x => x.id === w.from[0]); if (src && src._out) o[p] = src._out[w.from[1]]; } }); return o; }
function evaluate() {
  const g = V.g, done = new Set(), busy = new Set();
  const run = n => { if (done.has(n.id) || busy.has(n.id)) return; busy.add(n.id); g.wires.filter(w => w.to[0] === n.id).forEach(w => { const s = g.nodes.find(x => x.id === w.from[0]); if (s) run(s); }); try { n._in = inputsOf(g, n); n._out = NT[n.type].run(n._in, n.f) || {}; } catch (e) { n._out = {}; n._err = String(e); console.error(e); } busy.delete(n.id); done.add(n.id); };
  g.nodes.forEach(run);
}

/* ---------- tampilan kanvas ---------- */
const V = { g: null, el: null, world: null, svg: null, pend: null, wrap: null, mobile: null, mode: null, fokus: null };
function mount(main) {
  V.g = current();
  if (!V.mode) V.mode = window.matchMedia('(max-width: 700px)').matches ? 'list' : 'graph';
  if (!V.g.nodes.some(n => n.id === V.fokus)) V.fokus = V.g.nodes[0]?.id || null;
  const S = A.S(), gs = graphsOf();
  main.innerHTML = `<div class="cvwrap ${V.mode === 'list' ? 'cv-list-mode' : ''}"><div class="cvbar">
   <select id="gsel" aria-label="Kanvas">${gs.map(g => opt(g.id, V.g.id, g.nama)).join('')}</select>
   <select id="gnew" aria-label="Kanvas baru"><option value="">+ Kanvas baru dari preset…</option>${opt('auto', '', 'Otomatis (model dipilih dari kondisi)')}${Object.entries(MODELS).map(([k, m]) => opt(k, '', m.nama)).join('')}</select>
   <input id="gname" value="${esc(V.g.nama)}" aria-label="Nama kanvas" style="flex:1;min-width:160px;min-height:38px">
   <button type="button" class="btn sm2" id="gmode" aria-pressed="${V.mode === 'list'}">${V.mode === 'list' ? '↗ Kanvas bebas' : '☷ Mode daftar'}</button><button class="btn sm2" id="gadd">+ Node</button><button class="btn sm2" id="gfit">Pas layar</button><button class="btn sm2" id="gdel">Hapus kanvas</button><button class="btn pri sm2" id="gdoc">Dokumen RPM</button></div>
   <div class="cv" id="cv"><div class="world" id="world"><svg class="wires" id="wires" width="4000" height="3000"></svg></div>
   <div class="pal" id="pal">${Object.entries(NT).map(([k, t]) => `<button data-add="${k}"><i style="background:${CAT[t.cat]}"></i>${esc(t.t)}</button>`).join('')}</div>
   <div class="zoom"><button id="zo" aria-label="Perkecil">−</button><button id="zi" aria-label="Perbesar">+</button></div></div><div class="cvmobile" id="cvmobile" aria-label="Editor RPM mode daftar"></div></div>`;
  V.wrap = main.querySelector('.cvwrap'); V.mobile = document.getElementById('cvmobile');
  V.el = document.getElementById('cv'); V.world = document.getElementById('world'); V.svg = document.getElementById('wires');
  evaluate(); renderAll(); renderMobile(); bindBar(); bindCanvas(); bindMobile();
  if (!A.CP()) A.loadCP().then(() => { if (V.g) { evaluate(); renderAll(); } });
}
// Mobile: tampilkan SATU node utuh, bukan mengecilkan seluruh graf ke 25%.
// Model dan kabel yang sama tetap menjadi sumber kebenaran pada desktop & HP.
function mobileSummary(n) {
  const t=NT[n.type];
  return n._err ? '<span class="danger">'+esc(n._err)+'</span>'
    : (t.sum ? t.sum(n._out||{},n,n._in||{}) : '<span>Siap disunting</span>');
}
function renderMobile() {
  if(!V.mobile || !V.g)return;
  const nodes=V.g.nodes;
  if(!nodes.some(n=>n.id===V.fokus))V.fokus=nodes[0]?.id||null;
  const index=nodes.findIndex(n=>n.id===V.fokus),n=nodes[index];
  if(!n){V.mobile.innerHTML='<p class="note">Belum ada node. Tambahkan di Kanvas bebas.</p>';return;}
  const t=NT[n.type];
  const incoming=V.g.wires.filter(w=>w.to[0]===n.id).map(w=>{
    const origin=nodes.find(x=>x.id===w.from[0]);
    return (origin?NT[origin.type].t:'Node')+' → '+w.to[1];
  });
  n._mfk=t.fk?t.fk(n._in||{}):'';
  const nav=nodes.map((item,i)=>
    '<button type="button" class="cv-step '+(item.id===n.id?'active':'')+
    '" data-cv-focus="'+esc(item.id)+'" aria-current="'+(item.id===n.id?'step':'false')+
    '"><small>'+String(i+1).padStart(2,'0')+'</small>'+esc(NT[item.type].t)+'</button>'
  ).join('');
  V.mobile.innerHTML=
    '<header class="cv-mobile-head"><div><span class="note">MODE DAFTAR · EDITOR RPM</span>'+
    '<h2>Susun tiap bagian dengan nyaman</h2>'+
    '<p class="note">Pilih bagian, isi formulir, lalu lanjut. Data tetap disimpan pada kanvas RPM yang sama.</p>'+
    '</div><span class="chip">'+(index+1)+' dari '+nodes.length+'</span></header>'+
    '<nav class="cv-mobile-steps" aria-label="Pilih bagian RPM">'+nav+'</nav>'+
    '<section class="cv-mobile-card"><div class="cv-mobile-card-head" style="border-color:'+CAT[t.cat]+'">'+
    '<div><span class="note">Bagian '+(index+1)+' / '+nodes.length+'</span><h3>'+esc(t.t)+'</h3></div>'+
    '<span class="chip">Masukan: '+incoming.length+'</span></div>'+
    '<div class="cv-mobile-form nb" data-cv-editor="'+esc(n.id)+'">'+t.form(n,n._in||{})+'</div>'+
    '<div class="cv-mobile-summary" data-cv-summary="'+esc(n.id)+'" aria-live="polite">'+mobileSummary(n)+'</div>'+
    (incoming.length?'<p class="note">Terhubung dari: '+incoming.map(esc).join(', ')+'</p>':
      '<p class="note">Belum ada kabel masukan. Sambungan dapat dikelola di Kanvas bebas.</p>')+
    '<div class="cv-mobile-actions"><button type="button" class="btn sm2" id="cvprev" '+(index===0?'disabled':'')+
    '>← Sebelumnya</button><button type="button" class="btn pri sm2" id="cvnext" '+
    (index===nodes.length-1?'disabled':'')+'>Berikutnya →</button></div></section>'+
    '<section class="cv-mobile-add"><label for="cvadd">Tambah bagian</label>'+
    '<select id="cvadd"><option value="">+ Pilih jenis node…</option>'+
    Object.entries(NT).map(([key,item])=>'<option value="'+esc(key)+'">'+esc(item.t)+'</option>').join('')+
    '</select><p class="note">Untuk mengatur posisi dan kabel, gunakan <b>Kanvas bebas</b>.</p></section>';
}
function refreshMobile() {
  if(!V.mobile||V.mode!=='list')return;
  const n=V.g.nodes.find(x=>x.id===V.fokus);if(!n)return;
  const summary=V.mobile.querySelector('[data-cv-summary]');
  if(summary)summary.innerHTML=mobileSummary(n);
  const t=NT[n.type],fk=t.fk?t.fk(n._in||{}):'';
  const editor=V.mobile.querySelector('[data-cv-editor]');
  if(editor&&fk!==n._mfk&&!editor.contains(document.activeElement)){
    n._mfk=fk;editor.innerHTML=t.form(n,n._in||{});
  }
}
function setMode(mode) {
  V.mode=mode;
  V.wrap.classList.toggle('cv-list-mode',mode==='list');
  const btn=document.getElementById('gmode');
  btn.textContent=mode==='list'?'↗ Kanvas bebas':'☷ Mode daftar';
  btn.setAttribute('aria-pressed',String(mode==='list'));
  if(mode==='list')renderMobile();
  else requestAnimationFrame(()=>{if(!V.g._fitted){V.g._fitted=true;fit();}else{applyView();drawWires();}});
}
function simpanField(n,t,nodeEl) {
  if(t.dataset.f){
    const k=t.dataset.f;
    n.f[k]=t.type==='checkbox'?t.checked:(t.type==='number'||t.type==='range')?+t.value:t.value;
    if(t.type==='range'&&t.nextElementSibling)t.nextElementSibling.textContent=t.value;
    if(n.type==='cp'&&(k==='m'||k==='fase')){
      n.f.sel={};
      const body=nodeEl.querySelector('.nb')||nodeEl;
      body.innerHTML=NT.cp.form(n,n._in||{});
    }
  }else if(t.dataset.sel)n.f.sel={...n.f.sel,[t.dataset.sel]:t.checked};
  else return;
  change(n);
}
function bindMobile() {
  const el=V.mobile;
  const fokus=id=>{
    if(!V.g.nodes.some(n=>n.id===id))return;
    V.fokus=id;renderMobile();el.scrollTop=0;
  };
  el.addEventListener('click',e=>{
    const b=e.target.closest('[data-cv-focus]');if(b){fokus(b.dataset.cvFocus);return;}
    const i=V.g.nodes.findIndex(n=>n.id===V.fokus);
    if(e.target.closest('#cvprev')&&i>0){fokus(V.g.nodes[i-1].id);return;}
    if(e.target.closest('#cvnext')&&i<V.g.nodes.length-1){fokus(V.g.nodes[i+1].id);return;}
    const act=e.target.closest('[data-act]');if(!act)return;
    const n=V.g.nodes.find(n=>n.id===V.fokus);if(!n)return;
    if(act.dataset.act==='draf'){
      draftTP(n);
      const field=el.querySelector('[data-f="teks"]');if(field)field.value=n.f.teks;
      change(n);
    }
    if(act.dataset.act==='buka')openDoc();
  });
  el.addEventListener('change',e=>{
    if(e.target.id==='cvadd'){
      const type=e.target.value;if(!NT[type])return;
      const y=Math.max(0,...V.g.nodes.map(n=>n.y))+560;
      const n={id:uid(),type,x:40,y,f:NT[type].def()};
      V.g.nodes.push(n);V.fokus=n.id;
      V.g.upd=Date.now();evaluate();renderAll();renderMobile();A.save();
      return;
    }
    const editor=e.target.closest('[data-cv-editor]');
    const n=editor&&V.g.nodes.find(n=>n.id===editor.dataset.cvEditor);
    if(n)simpanField(n,e.target,editor);
  });
  el.addEventListener('input',e=>{
    if(!e.target.matches('input[type=range],textarea,input:not([type])'))return;
    const editor=e.target.closest('[data-cv-editor]');
    const n=editor&&V.g.nodes.find(n=>n.id===editor.dataset.cvEditor);
    if(n)simpanField(n,e.target,editor);
  });
}
function applyView() { const v = V.g.view; V.world.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.z})`; }
function nodeHTML(n) {
  const t = NT[n.type];
  return `<div class="nh" style="background:${CAT[t.cat]}" data-drag="${n.id}">${esc(t.t)}<button class="x" data-rm="${n.id}" aria-label="Hapus node">×</button></div>
  <div class="ports"><div class="pin">${(t.ins || []).map(([p, ty]) => `<div class="pt"><span class="dot" data-n="${n.id}" data-p="${p}" data-io="in" data-t="${ty}" style="background:${TC[ty]}"></span>${p}</div>`).join('')}</div><div class="pout">${(t.outs || []).map(([p, ty]) => `<div class="pt">${p}<span class="dot" data-n="${n.id}" data-p="${p}" data-io="out" data-t="${ty}" style="background:${TC[ty]}"></span></div>`).join('')}</div></div>
  <div class="nb" data-body="${n.id}">${t.form(n, n._in || {})}</div><div class="nsum" data-sum="${n.id}"></div>`;
}
function renderAll() {
  applyView();
  [...V.world.querySelectorAll('.node')].forEach(e => e.remove());
  V.g.nodes.forEach(n => { const d = document.createElement('div'); d.className = 'node'; d.dataset.id = n.id; d.style.left = n.x + 'px'; d.style.top = n.y + 'px'; d.innerHTML = nodeHTML(n); n._fk = NT[n.type].fk ? NT[n.type].fk(n._in || {}) : ''; V.world.appendChild(d); });
  refresh(true);
}
function refresh(all) {
  V.g.nodes.forEach(n => {
    const t = NT[n.type]; const el = V.world.querySelector(`.node[data-id="${n.id}"]`); if (!el) return;
    if (t.fk) { const fk = t.fk(n._in || {}); if (fk !== n._fk && !el.contains(document.activeElement)) { n._fk = fk; el.querySelector('.nb').innerHTML = t.form(n, n._in || {}); } }
    el.querySelector('.nsum').innerHTML = n._err ? `<span style="color:var(--coral)">${esc(n._err)}</span>` : (t.sum ? t.sum(n._out || {}, n, n._in || {}) : '');
  });
  requestAnimationFrame(drawWires);
  refreshMobile();
}
function portXY(nid, p, io) { const d = V.world.querySelector(`.dot[data-n="${nid}"][data-p="${p}"][data-io="${io}"]`); if (!d) return null; const r = d.getBoundingClientRect(), w = V.world.getBoundingClientRect(), z = V.g.view.z; return [(r.left + r.width / 2 - w.left) / z, (r.top + r.height / 2 - w.top) / z]; }
const curve = (a, b) => { const dx = Math.max(60, Math.abs(b[0] - a[0]) / 2); return `M${a[0]},${a[1]} C${a[0] + dx},${a[1]} ${b[0] - dx},${b[1]} ${b[0]},${b[1]}`; };
function drawWires(tmp) {
  let h = '';
  V.g.wires.forEach(w => { const a = portXY(w.from[0], w.from[1], 'out'), b = portXY(w.to[0], w.to[1], 'in'); if (!a || !b) return; const ty = NT[V.g.nodes.find(n => n.id === w.from[0]).type].outs.find(o => o[0] === w.from[1])[1]; h += `<path d="${curve(a, b)}" stroke="${TC[ty]}" stroke-opacity=".75" data-w="${w.id}"><title>${w.from[1]} → ${w.to[1]} (klik untuk melepas)</title></path>`; });
  if (tmp && tmp.a) h += `<path d="${curve(tmp.a, tmp.b)}" stroke="${TC[tmp.t]}" stroke-dasharray="6 5" style="pointer-events:none"/>`;
  V.svg.innerHTML = h;
}
function change(n) { V.g.upd = Date.now(); evaluate(); refresh(); A.save(); }
function draftTP(n) {
  const i = n._in || {}; const cps = i.cp || []; const k = i.konteks || { n: 2, materi: '' }; const cl = [];
  const VB = [[/^memahami\b/i, 'menjelaskan'], [/^mengetahui\b/i, 'mengidentifikasi'], [/^mengenal\b/i, 'mengidentifikasi'], [/^mengerti\b/i, 'menjelaskan']];
  cps.forEach(c => c.cp.split(/;|\.\s|•/).map(s => s.trim().replace(/\.$/, '').replace(/^(serta|dan|atau)\s+/i, '').replace(/^[A-Za-z ]+:\s*/, '')).filter(s => s.length > 12).forEach(s => { VB.forEach(([re, v]) => { s = s.replace(re, v); }); cl.push(s); }));
  const per = Math.max(1, Math.ceil(Math.min(cl.length, k.n * 2) / k.n)); const lines = [];
  for (let j = 0; j < k.n; j++) { cl.slice(j * per, j * per + per).forEach(s => lines.push(`P${j + 1}: Murid mampu ${s.charAt(0).toLowerCase() + s.slice(1)}${k.materi ? ` pada materi ${k.materi.toLowerCase()}` : ''}.`)); }
  lines.push(`P${k.n}: Murid mampu merefleksikan proses dan hasil belajarnya tentang ${k.materi ? k.materi.toLowerCase() : 'materi ini'}.`);
  n.f.teks = lines.join('\n');
}
function bindBar() {
  const S = A.S();
  document.getElementById('gsel').onchange = e => { S.active = e.target.value; A.save(); mount(document.getElementById('main')); };
  document.getElementById('gnew').onchange = e => { if (!e.target.value) return; const g = preset(e.target.value); graphsOf().unshift(g); S.active = g.id; A.save(); autoCP(g); mount(document.getElementById('main')); A.toast('Kanvas baru dibuat dari preset'); };
  document.getElementById('gname').onchange = e => { V.g.nama = e.target.value; A.save(); };
  document.getElementById('gmode').onclick = () => setMode(V.mode === 'list' ? 'graph' : 'list');
  document.getElementById('gadd').onclick = () => { if (V.mode === 'list') setMode('graph'); document.getElementById('pal').classList.toggle('open'); };
  document.getElementById('gfit').onclick = fit;
  document.getElementById('gdel').onclick = () => A.dialog('Hapus kanvas ini?', `<p>${esc(V.g.nama)} akan dihapus dari perangkat ini.</p>`, [['Hapus', ov => { const gs = graphsOf(); gs.splice(gs.indexOf(V.g), 1); S.active = null; A.save(); ov.remove(); mount(document.getElementById('main')); }]]);
  document.getElementById('gdoc').onclick = openDoc;
  document.getElementById('zi').onclick = () => zoomAt(1.15); document.getElementById('zo').onclick = () => zoomAt(1 / 1.15);
  document.getElementById('pal').onclick = e => { const b = e.target.closest('[data-add]'); if (!b) return; const v = V.g.view, r = V.el.getBoundingClientRect(); const t = b.dataset.add; V.g.nodes.push({ id: uid(), type: t, x: (r.width / 2 - v.x) / v.z - 150, y: (r.height / 3 - v.y) / v.z, f: NT[t].def() }); document.getElementById('pal').classList.remove('open'); evaluate(); renderAll(); A.save(); };
}
function fit() { const xs = V.g.nodes.map(n => n.x), ys = V.g.nodes.map(n => n.y); if (!xs.length) return; const r = V.el.getBoundingClientRect(); const w = Math.max(...xs) + 340 - Math.min(...xs), h = Math.max(...ys) + 520 - Math.min(...ys); let z = Math.max(.25, Math.min(1, Math.min(r.width / w, r.height / h))); if (z < .5 && r.width > 700) z = .5; V.g.view = { z, x: -Math.min(...xs) * z + 12, y: -Math.min(...ys) * z + 12 }; applyView(); drawWires(); A.save(); }
function zoomAt(f, cx, cy) { const v = V.g.view, r = V.el.getBoundingClientRect(); cx ??= r.width / 2; cy ??= r.height / 2; const z = Math.max(.25, Math.min(1.6, v.z * f)); v.x = cx - (cx - v.x) * z / v.z; v.y = cy - (cy - v.y) * z / v.z; v.z = z; applyView(); A.save(); }
function connect(from, to) {
  const g = V.g; if (from.n === to.n) return;
  const reach = (a, b) => a === b || g.wires.some(w => w.from[0] === a && reach(w.to[0], b)); if (reach(to.n, from.n)) { A.toast('Sambungan itu akan membuat putaran'); return; }
  g.wires = g.wires.filter(w => !(w.to[0] === to.n && w.to[1] === to.p)); g.wires.push({ id: uid(), from: [from.n, from.p], to: [to.n, to.p] }); change();
}
function clearPend() { V.pend = null; V.world.querySelectorAll('.dot.pend,.dot.can').forEach(d => d.classList.remove('pend', 'can')); drawWires(); }
function bindCanvas() {
  const el = V.el; let drag = null;
  const local = e => { const r = el.getBoundingClientRect(), v = V.g.view; return [(e.clientX - r.left - v.x) / v.z, (e.clientY - r.top - v.y) / v.z]; };
  el.addEventListener('wheel', e => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  el.addEventListener('pointerdown', e => {
    const dot = e.target.closest('.dot');
    if (dot && dot.dataset.io === 'out') { e.preventDefault(); V.pend = { n: dot.dataset.n, p: dot.dataset.p, t: dot.dataset.t }; dot.classList.add('pend'); V.world.querySelectorAll(`.dot[data-io="in"][data-t="${dot.dataset.t}"]`).forEach(d => { if (d.dataset.n !== dot.dataset.n) d.classList.add('can'); }); drag = { kind: 'wire', a: portXY(dot.dataset.n, dot.dataset.p, 'out') }; el.setPointerCapture(e.pointerId); return; }
    if (dot && dot.dataset.io === 'in') { e.preventDefault(); if (V.pend) { if (dot.dataset.t === V.pend.t) { connect(V.pend, { n: dot.dataset.n, p: dot.dataset.p }); } else A.toast(`Port ${dot.dataset.p} hanya menerima ${dot.dataset.t}`); clearPend(); } else { const w = V.g.wires.find(w => w.to[0] === dot.dataset.n && w.to[1] === dot.dataset.p); if (w) { V.g.wires = V.g.wires.filter(x => x !== w); change(); A.toast('Kabel dilepas'); } } return; }
    const head = e.target.closest('[data-drag]');
    if (head && !e.target.closest('button')) { const n = V.g.nodes.find(x => x.id === head.dataset.drag); drag = { kind: 'node', n, sx: e.clientX, sy: e.clientY, x: n.x, y: n.y, el: head.parentElement }; V.world.querySelectorAll('.node.sel').forEach(x => x.classList.remove('sel')); head.parentElement.classList.add('sel'); el.setPointerCapture(e.pointerId); return; }
    if (e.target === el || e.target === V.world || e.target === V.svg) { if (V.pend) clearPend(); document.getElementById('pal').classList.remove('open'); drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, x: V.g.view.x, y: V.g.view.y }; el.style.cursor = 'grabbing'; el.setPointerCapture(e.pointerId); }
  });
  el.addEventListener('pointermove', e => {
    if (!drag) return; const z = V.g.view.z;
    if (drag.kind === 'node') { drag.n.x = Math.round(drag.x + (e.clientX - drag.sx) / z); drag.n.y = Math.round(drag.y + (e.clientY - drag.sy) / z); drag.el.style.left = drag.n.x + 'px'; drag.el.style.top = drag.n.y + 'px'; drawWires(); }
    else if (drag.kind === 'pan') { V.g.view.x = drag.x + e.clientX - drag.sx; V.g.view.y = drag.y + e.clientY - drag.sy; applyView(); }
    else if (drag.kind === 'wire') drawWires({ a: drag.a, b: local(e), t: V.pend.t });
  });
  el.addEventListener('pointerup', e => {
    if (drag && drag.kind === 'wire') { const t = document.elementFromPoint(e.clientX, e.clientY); const dot = t && t.closest('.dot[data-io="in"]'); if (dot && V.pend && dot.dataset.t === V.pend.t) { connect(V.pend, { n: dot.dataset.n, p: dot.dataset.p }); clearPend(); } else { drawWires(); A.toast('Ketuk port masuk berwarna sama untuk menyambung'); } }
    if (drag && drag.kind !== 'wire') A.save(); drag = null; el.style.cursor = '';
  });
  V.svg.addEventListener('click', e => { const p = e.target.closest('[data-w]'); if (!p) return; V.g.wires = V.g.wires.filter(w => w.id !== p.dataset.w); change(); A.toast('Kabel dilepas'); });
  el.addEventListener('click', e => {
    const rm = e.target.closest('[data-rm]'); if (rm) { V.g.nodes = V.g.nodes.filter(n => n.id !== rm.dataset.rm); V.g.wires = V.g.wires.filter(w => w.from[0] !== rm.dataset.rm && w.to[0] !== rm.dataset.rm); evaluate(); renderAll(); A.save(); return; }
    const act = e.target.closest('[data-act]'); if (!act) return; const n = V.g.nodes.find(x => x.id === act.closest('.node').dataset.id);
    if (act.dataset.act === 'draf') { draftTP(n); act.closest('.nb').querySelector('[data-f="teks"]').value = n.f.teks; change(n); }
    if (act.dataset.act === 'buka') openDoc();
  });
  const onField = e => {
    const nodeEl=e.target.closest('.node');if(!nodeEl)return;
    const n=V.g.nodes.find(x=>x.id===nodeEl.dataset.id);
    if(n) simpanField(n,e.target,nodeEl);
  };
  el.addEventListener('input', e => { if (e.target.matches('input[type=range],textarea,input:not([type])')) onField(e); });
  el.addEventListener('change', onField);
  requestAnimationFrame(() => { if (V.mode === 'graph' && V.g.view.z === 0.62 && !V.g._fitted) { V.g._fitted = true; fit(); } });
}
function openDoc() {
  const r = V.g.nodes.find(n => n.type === 'rpm'); if (!r) { A.toast('Tambahkan node Dokumen RPM'); return; }
  evaluate(); const html = r._out._doc; if (!html) { A.toast('Hubungkan node Identitas ke Dokumen RPM'); return; }
  const k = r._in.konteks; const bad = (r._in.cek || []).filter(c => !c.ok && !c.warn);
  A.dialog(`RPM ${k.mapelNama} ${k.kelas}`, `${bad.length ? `<p class="chip warn" style="white-space:normal">Validator: ${bad.map(c => esc(c.t)).join('; ')}</p>` : ''}<div class="doc">${html}</div>`, [['Unduh Word (.doc)', () => A.exportDoc(`RPM_${A.MAP[k.mapel].singkat}_${k.kelas}_${(k.materi || 'materi').replace(/\W+/g, '_').slice(0, 40)}`, `RPM ${k.mapelNama} ${k.kelas}`, html)], ['Salin', () => A.copy(html)]]);
}
window.Kanvas = { mount, NT, MODELS };
}
