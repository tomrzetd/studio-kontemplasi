/**
 * Studio Kontemplasi · CBT (Computer Based Test) — backend Google Apps Script
 * ---------------------------------------------------------------------------
 * Pasang pada SPREADSHEET BARU milik sekolah/guru (Extensions → Apps Script),
 * tempel berkas ini sebagai Code.gs, lalu jalankan menu CBT → 1. Siapkan sistem.
 * Setelah itu: Deploy → New deployment → Web app → Execute as: Me,
 * Who has access: Anyone. Salin URL /exec ke Studio (menu Bank Soal & CBT → Server).
 *
 * Data peserta bawaan (PESERTA_DEMO) sepenuhnya FIKTIF untuk uji coba.
 * Ganti isi sheet PESERTA dengan data sekolah sebelum ujian sungguhan.
 *
 * Lisensi MIT — bagian dari https://github.com/tomrzetd/studio-kontemplasi
 */
const VERSI = '0.4.0';
const SH = {
  peserta: 'PESERTA', paket: 'PAKET', soal: 'SOAL', sesi: 'SESI',
  jawaban: 'JAWABAN', hasil: 'HASIL', log: 'LOG', analisis: 'ANALISIS'
};
const HEAD = {
  PESERTA: ['ID peserta', 'Nama', 'Kelas', 'No. absen'],
  PAKET: ['ID paket', 'Judul', 'Mapel', 'Kelas', 'Durasi (menit)', 'Dibuka', 'Ditutup', 'Acak soal', 'Acak opsi',
    'Maks. pelanggaran', 'Tampilkan nilai', 'Aktif', 'Token', 'Token sebelumnya', 'Token diganti', 'Jumlah soal',
    'Maks. objektif', 'Maks. uraian', 'File soal lengkap', 'File soal murid', 'Diperbarui', 'Guru'],
  SOAL: ['ID paket', 'No', 'ID soal', 'Jenis', 'Skor', 'Kunci', 'Teks (ringkas)'],
  SESI: ['ID sesi', 'ID paket', 'ID peserta', 'Nama', 'Kelas', 'Status', 'Mulai', 'Terakhir aktif', 'Batas waktu',
    'Pelanggaran', 'Kode buka', 'Alasan kunci', 'Terjawab', 'Jumlah soal', 'Perangkat', 'Masuk ke-', 'Selesai'],
  JAWABAN: ['ID sesi', 'ID paket', 'ID peserta', 'Jawaban (JSON)', 'Ragu (JSON)', 'Diperbarui'],
  HASIL: ['Waktu', 'ID paket', 'ID peserta', 'Nama', 'Kelas', 'Skor objektif', 'Maks. objektif',
    'Skor uraian (isi guru)', 'Maks. uraian', 'Nilai', 'Benar', 'Salah', 'Kosong', 'Pelanggaran', 'Rincian (JSON)', 'ID sesi'],
  LOG: ['Waktu', 'ID sesi', 'ID peserta', 'Kelas', 'ID paket', 'Kejadian', 'Rincian']
};
const ROTASI_MENIT_BAWAAN = 15;   // token berganti tiap 15 menit (1, 5, 10, 15, atau 30)
const MASA_TENGGANG_TOKEN = 5;    // token lama masih diterima 5 menit setelah diganti
const ABJAD_TOKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PESERTA_DEMO = [
['8A-01','Amara Arunika Ramadani','8A',1], ['8A-02','Anara Ananta Arimbawa','8A',2], ['8A-03','Anara Mutiara Ningsih','8A',3],
['8A-04','Arka Aditama Mardika','8A',4], ['8A-05','Aruna Wicaksana Ramadani','8A',5], ['8A-06','Banyu Mandala Nawasena','8A',6],
['8A-07','Bima Raharja Widyatama','8A',7], ['8A-08','Biru Raharja Santosa','8A',8], ['8A-09','Cakra Ardiansyah Sembada','8A',9],
['8A-10','Dimas Mutiara Permana','8A',10], ['8A-11','Elora Bahari Utama','8A',11], ['8A-12','Evan Cendana Yudhistira','8A',12],
['8A-13','Evan Setia Wisesa','8A',13], ['8A-14','Fara Hidayat Iskandar','8A',14], ['8A-15','Farrel Cendekia Suryana','8A',15],
['8A-16','Indira Wiratama Arimbawa','8A',16], ['8A-17','Laras Pertiwi Rahayu','8A',17], ['8A-18','Maira Pradana Maheswari','8A',18],
['8A-19','Mira Mahesa Rahmat','8A',19], ['8A-20','Naufal Mandala Permana','8A',20], ['8A-21','Niko Ananta Wening','8A',21],
['8A-22','Nila Nirmala Larasati','8A',22], ['8A-23','Rania Azmi Reswara','8A',23], ['8A-24','Safira Bahari Rahayu','8A',24],
['8A-25','Satria Mahardika Fadillah','8A',25], ['8A-26','Tara Wiratama Prawira','8A',26], ['8A-27','Vania Sasmita Kurnia','8A',27],
['8A-28','Wulan Surya Mahendra','8A',28], ['8A-29','Yudha Harsa Buana','8A',29], ['8A-30','Yudha Pradana Widyatama','8A',30],
['8B-01','Aksa Mutiara Rahayu','8B',1], ['8B-02','Aksa Purnama Mahendra','8B',2], ['8B-03','Alana Bahari Adikara','8B',3],
['8B-04','Arka Raharja Maheswari','8B',4], ['8B-05','Bayu Althaf Permana','8B',5], ['8B-06','Candra Cahaya Jayanata','8B',6],
['8B-07','Candra Pradana Arimbawa','8B',7], ['8B-08','Dinda Setia Satriya','8B',8], ['8B-09','Dirga Raharja Wisesa','8B',9],
['8B-10','Elang Sucipta Yudhistira','8B',10], ['8B-11','Fara Arunika Mardika','8B',11], ['8B-12','Gania Purnama Widyatama','8B',12],
['8B-13','Jihan Cahaya Satriya','8B',13], ['8B-14','Kaila Bintang Larasati','8B',14], ['8B-15','Kalila Arunika Reswara','8B',15],
['8B-16','Keira Sucipta Padma','8B',16], ['8B-17','Kirana Manggala Wibawa','8B',17], ['8B-18','Lazuardi Kencana Rahmat','8B',18],
['8B-19','Maira Wijaya Naratama','8B',19], ['8B-20','Malik Adinata Atmaja','8B',20], ['8B-21','Pijar Baskara Wisesa','8B',21],
['8B-22','Rama Sasmita Sembada','8B',22], ['8B-23','Rangga Nirmala Darmawan','8B',23], ['8B-24','Rania Althaf Permana','8B',24],
['8B-25','Rania Pertiwi Rahmat','8B',25], ['8B-26','Rania Rengganis Ningsih','8B',26], ['8B-27','Rendra Mutiara Adikara','8B',27],
['8B-28','Rian Raharja Ardianto','8B',28], ['8B-29','Satria Harsa Ningsih','8B',29], ['8B-30','Sinta Mandala Rahayu','8B',30],
['8C-01','Alana Wiratama Mahendra','8C',1], ['8C-02','Bayu Surya Ardianto','8C',2], ['8C-03','Bima Cendekia Saputri','8C',3],
['8C-04','Cakra Cendana Wibawa','8C',4], ['8C-05','Daffa Nugraha Cahyadi','8C',5], ['8C-06','Dania Kencana Ardianto','8C',6],
['8C-07','Dinda Hidayat Padma','8C',7], ['8C-08','Dirga Purnama Haris','8C',8], ['8C-09','Dirga Ramadhan Nawasena','8C',9],
['8C-10','Elina Mahardika Prawira','8C',10], ['8C-11','Farrel Ardiansyah Mahendra','8C',11], ['8C-12','Iqbal Adinata Wibawa','8C',12],
['8C-13','Iqbal Pranata Utama','8C',13], ['8C-14','Kalila Prasetya Suryana','8C',14], ['8C-15','Mira Azmi Ardianto','8C',15],
['8C-16','Nara Nirmala Darmawan','8C',16], ['8C-17','Naya Arunika Kurnia','8C',17], ['8C-18','Nuri Nugraha Fadillah','8C',18],
['8C-19','Pijar Senja Wibawa','8C',19], ['8C-20','Raka Ananta Anugraha','8C',20], ['8C-21','Rivan Althaf Iskandar','8C',21],
['8C-22','Saka Bintang Anugraha','8C',22], ['8C-23','Sari Aulia Sembada','8C',23], ['8C-24','Satria Mahardika Gunawan','8C',24],
['8C-25','Tara Bintang Hartana','8C',25], ['8C-26','Tiara Purnama Suryana','8C',26], ['8C-27','Vania Nirmala Gunawan','8C',27],
['8C-28','Wulan Cendekia Rahmat','8C',28], ['8C-29','Yudha Azmi Larasati','8C',29], ['8C-30','Zidan Mahardika Atmaja','8C',30],
['9A-01','Arya Gemilang Sembada','9A',1], ['9A-02','Biru Sasmita Mahendra','9A',2], ['9A-03','Dimas Ramadhan Rahmat','9A',3],
['9A-04','Elina Nirmala Prawira','9A',4], ['9A-05','Elora Ananta Putranto','9A',5], ['9A-06','Fara Sucipta Naratama','9A',6],
['9A-07','Genta Nirmala Padma','9A',7], ['9A-08','Genta Sucipta Naratama','9A',8], ['9A-09','Iqbal Aulia Saputri','9A',9],
['9A-10','Jihan Azmi Gunawan','9A',10], ['9A-11','Jihan Harsa Jayanata','9A',11], ['9A-12','Kafi Gemilang Padma','9A',12],
['9A-13','Kaila Surya Naratama','9A',13], ['9A-14','Kayana Purnama Permana','9A',14], ['9A-15','Kenan Kusuma Maheswari','9A',15],
['9A-16','Kirana Adinata Permana','9A',16], ['9A-17','Naya Hidayat Gunawan','9A',17], ['9A-18','Nila Azmi Arimbawa','9A',18],
['9A-19','Pijar Adinata Gunawan','9A',19], ['9A-20','Rangga Wiratama Gunawan','9A',20], ['9A-21','Raya Aulia Padma','9A',21],
['9A-22','Rena Akmal Prawira','9A',22], ['9A-23','Rena Baskara Nawasena','9A',23], ['9A-24','Rena Harsa Atmaja','9A',24],
['9A-25','Safira Pertiwi Adikara','9A',25], ['9A-26','Salma Rengganis Putranto','9A',26], ['9A-27','Tegar Manggala Prawira','9A',27],
['9A-28','Tio Cendana Saputri','9A',28], ['9A-29','Vania Nabila Kurnia','9A',29], ['9A-30','Wahyu Pramesti Kurnia','9A',30],
['9B-01','Aditya Harsa Larasati','9B',1], ['9B-02','Aksa Hidayat Nawasena','9B',2], ['9B-03','Aksa Surya Fadillah','9B',3],
['9B-04','Alden Cahaya Rahayu','9B',4], ['9B-05','Alika Kencana Larasati','9B',5], ['9B-06','Ayana Ananta Santosa','9B',6],
['9B-07','Banyu Cendekia Mardika','9B',7], ['9B-08','Binar Purnama Rahmat','9B',8], ['9B-09','Biru Arunika Wibawa','9B',9],
['9B-10','Daffa Fadhil Wibawa','9B',10], ['9B-11','Daffa Ramadhan Arimbawa','9B',11], ['9B-12','Danu Mutiara Padma','9B',12],
['9B-13','Dimas Wijaya Anugraha','9B',13], ['9B-14','Dirga Senja Utama','9B',14], ['9B-15','Elang Kencana Atmaja','9B',15],
['9B-16','Elina Rengganis Widyatama','9B',16], ['9B-17','Galang Sucipta Reswara','9B',17], ['9B-18','Iqbal Pranata Hartana','9B',18],
['9B-19','Kenan Surya Adikara','9B',19], ['9B-20','Livia Baskara Wisesa','9B',20], ['9B-21','Mira Cahaya Naratama','9B',21],
['9B-22','Naya Pranata Yudhistira','9B',22], ['9B-23','Salma Aulia Santosa','9B',23], ['9B-24','Shana Akmal Santosa','9B',24],
['9B-25','Shana Mandala Ardianto','9B',25], ['9B-26','Tiara Nugraha Maheswari','9B',26], ['9B-27','Wulan Pertiwi Kurnia','9B',27],
['9B-28','Yara Jatmika Padma','9B',28], ['9B-29','Yara Kencana Padma','9B',29], ['9B-30','Zidan Purnama Rahayu','9B',30],
['9C-01','Aditya Gemilang Arimbawa','9C',1], ['9C-02','Alika Adinata Putranto','9C',2], ['9C-03','Anara Ardiansyah Jayanata','9C',3],
['9C-04','Andika Sucipta Wibawa','9C',4], ['9C-05','Arga Ramadhan Mardika','9C',5], ['9C-06','Arya Wiratama Mahendra','9C',6],
['9C-07','Bayu Fadhil Gunawan','9C',7], ['9C-08','Biru Rengganis Darmawan','9C',8], ['9C-09','Damar Ardiansyah Ardianto','9C',9],
['9C-10','Damar Wiratama Wibawa','9C',10], ['9C-11','Dinda Mahesa Permana','9C',11], ['9C-12','Dipa Cendana Suryana','9C',12],
['9C-13','Elang Sasmita Wening','9C',13], ['9C-14','Hana Akmal Adikara','9C',14], ['9C-15','Iqbal Rengganis Anugraha','9C',15],
['9C-16','Jihan Dewantara Ningsih','9C',16], ['9C-17','Kalila Raharja Anugraha','9C',17], ['9C-18','Keira Surya Anugraha','9C',18],
['9C-19','Kirana Nirmala Permana','9C',19], ['9C-20','Lazuardi Mandala Yudhistira','9C',20], ['9C-21','Maya Rengganis Padma','9C',21],
['9C-22','Nuri Raharja Nawasena','9C',22], ['9C-23','Oka Senja Reswara','9C',23], ['9C-24','Raka Pertiwi Gunawan','9C',24],
['9C-25','Rena Wicaksana Permana','9C',25], ['9C-26','Safira Rengganis Fadillah','9C',26], ['9C-27','Tio Purnama Anugraha','9C',27],
['9C-28','Yara Akmal Sembada','9C',28], ['9C-29','Yara Raharja Utama','9C',29], ['9C-30','Zara Aulia Saputri','9C',30],
['9D-01','Aditya Nugraha Wening','9D',1], ['9D-02','Alana Purnama Atmaja','9D',2], ['9D-03','Arian Ramadhan Utama','9D',3],
['9D-04','Bagas Hidayat Haris','9D',4], ['9D-05','Fathan Manggala Suryana','9D',5], ['9D-06','Genta Baskara Arimbawa','9D',6],
['9D-07','Genta Ramadhan Nawasena','9D',7], ['9D-08','Imani Pranata Wisesa','9D',8], ['9D-09','Kaila Pertiwi Wibawa','9D',9],
['9D-10','Kaila Wijaya Anugraha','9D',10], ['9D-11','Kayana Hidayat Darmawan','9D',11], ['9D-12','Kenan Aditama Yudhistira','9D',12],
['9D-13','Kenan Hidayat Prawira','9D',13], ['9D-14','Kirana Aulia Kurnia','9D',14], ['9D-15','Livia Rengganis Yudhistira','9D',15],
['9D-16','Nara Rengganis Nawasena','9D',16], ['9D-17','Niko Bintang Ningsih','9D',17], ['9D-18','Nila Rengganis Santosa','9D',18],
['9D-19','Nisa Kencana Mardika','9D',19], ['9D-20','Oka Gemilang Satriya','9D',20], ['9D-21','Rama Mahesa Hartana','9D',21],
['9D-22','Rama Nirmala Saputri','9D',22], ['9D-23','Rendra Prasetya Darmawan','9D',23], ['9D-24','Riana Ardiansyah Iskandar','9D',24],
['9D-25','Safira Surya Mardika','9D',25], ['9D-26','Sari Mahardika Fadillah','9D',26], ['9D-27','Tara Kusuma Sembada','9D',27],
['9D-28','Wahyu Ananta Fadillah','9D',28], ['9D-29','Wahyu Wiratama Padma','9D',29], ['9D-30','Yudha Sucipta Wening','9D',30],
['9E-01','Alden Manggala Ningsih','9E',1], ['9E-02','Alden Sucipta Wening','9E',2], ['9E-03','Ardan Raharja Arimbawa','9E',3],
['9E-04','Arga Kusuma Darmawan','9E',4], ['9E-05','Bayu Mutiara Suryana','9E',5], ['9E-06','Cakra Purnama Widyatama','9E',6],
['9E-07','Citra Pradana Iskandar','9E',7], ['9E-08','Danar Adinata Satriya','9E',8], ['9E-09','Danu Ardiansyah Buana','9E',9],
['9E-10','Dipa Setia Putranto','9E',10], ['9E-11','Galang Nabila Larasati','9E',11], ['9E-12','Galang Surya Buana','9E',12],
['9E-13','Kayana Kencana Haris','9E',13], ['9E-14','Keira Cendana Mahendra','9E',14], ['9E-15','Kirana Pramesti Hartana','9E',15],
['9E-16','Malik Prasetya Rahayu','9E',16], ['9E-17','Maya Surya Iskandar','9E',17], ['9E-18','Mira Manggala Mahendra','9E',18],
['9E-19','Nara Akmal Putranto','9E',19], ['9E-20','Niko Mutiara Prawira','9E',20], ['9E-21','Nisa Sasmita Rahmat','9E',21],
['9E-22','Oka Cahaya Haris','9E',22], ['9E-23','Rasyid Sasmita Anugraha','9E',23], ['9E-24','Rasyid Wijaya Darmawan','9E',24],
['9E-25','Salma Hidayat Widyatama','9E',25], ['9E-26','Vania Dewantara Mahendra','9E',26], ['9E-27','Yara Pramesti Rahmat','9E',27],
['9E-28','Yudha Cahaya Cahyadi','9E',28], ['9E-29','Yudha Pramesti Nawasena','9E',29], ['9F-01','Amara Harsa Suryana','9F',1],
['9F-02','Anara Dewantara Gunawan','9F',2], ['9F-03','Anara Wiratama Sembada','9F',3], ['9F-04','Arian Gemilang Nawasena','9F',4],
['9F-05','Arka Samudra Padma','9F',5], ['9F-06','Arka Sasmita Mardika','9F',6], ['9F-07','Aruna Kusuma Wisesa','9F',7],
['9F-08','Arya Cendekia Wening','9F',8], ['9F-09','Arya Purnama Satriya','9F',9], ['9F-10','Cakra Aditama Wening','9F',10],
['9F-11','Damar Prasetya Darmawan','9F',11], ['9F-12','Fara Pranata Satriya','9F',12], ['9F-13','Gania Cendana Iskandar','9F',13],
['9F-14','Gania Wijaya Rahayu','9F',14], ['9F-15','Kenan Mahesa Widyatama','9F',15], ['9F-16','Lazuardi Nugraha Haris','9F',16],
['9F-17','Livia Mutiara Santosa','9F',17], ['9F-18','Maira Purnama Rahayu','9F',18], ['9F-19','Maya Kencana Atmaja','9F',19],
['9F-20','Naufal Sasmita Putranto','9F',20], ['9F-21','Rania Senja Satriya','9F',21], ['9F-22','Riana Wijaya Utama','9F',22],
['9F-23','Safira Sasmita Mardika','9F',23], ['9F-24','Saka Bahari Wisesa','9F',24], ['9F-25','Sari Bahari Wisesa','9F',25],
['9F-26','Tara Samudra Iskandar','9F',26], ['9F-27','Tiara Aulia Jayanata','9F',27], ['9F-28','Yara Ardiansyah Mahendra','9F',28],
['9F-29','Zara Nirmala Arimbawa','9F',29]
];

/* ============================ MENU & PENYIAPAN ============================ */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('CBT')
    .addItem('1. Siapkan sistem', 'siapkanSistem')
    .addItem('2. Tampilkan kunci admin & pengawas', 'tampilkanKunci')
    .addSeparator()
    .addItem('Ganti token semua paket aktif sekarang', 'rotasiTokenSekarang')
    .addItem('Analisis butir (pilih paket)', 'menuAnalisis')
    .addItem('Selesaikan sesi yang lewat waktu', 'tutupSesiKedaluwarsa')
    .addSeparator()
    .addItem('Buat kunci baru (kunci lama tidak berlaku)', 'buatKunciBaru')
    .addToUi();
}

function siapkanSistem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    for (const [name, headers] of Object.entries(HEAD)) {
      const sh = ss.getSheetByName(name);
      if (sh && sh.getLastRow() > 0) {
        const cur = sh.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
        if (headers.some((h, i) => h !== cur[i])) throw new Error('Sheet ' + name + ' sudah ada dengan kolom berbeda. Pakai spreadsheet baru atau ganti nama sheet lama.');
      }
    }
    for (const [name, headers] of Object.entries(HEAD)) {
      let sh = ss.getSheetByName(name); if (!sh) sh = ss.insertSheet(name);
      if (sh.getLastRow() === 0) {
        sh.getRange(1, 1, 1, headers.length).setValues([headers]).setBackground('#1f3d8f').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
        sh.setFrozenRows(1);
      }
    }
    const p = ss.getSheetByName(SH.peserta);
    if (p.getLastRow() === 1) p.getRange(2, 1, PESERTA_DEMO.length, 4).setValues(PESERTA_DEMO);
    const h = ss.getSheetByName(SH.hasil); h.getRange('H:H').setBackground('#fff7d6');
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('KUNCI_ADMIN')) props.setProperty('KUNCI_ADMIN', acak_(20));
    if (!props.getProperty('KUNCI_PENGAWAS')) props.setProperty('KUNCI_PENGAWAS', acak_(12));
    if (!props.getProperty('ROTASI_MENIT')) props.setProperty('ROTASI_MENIT', String(ROTASI_MENIT_BAWAAN));
    if (!props.getProperty('FOLDER_ID')) props.setProperty('FOLDER_ID', DriveApp.createFolder('CBT Studio Kontemplasi · ' + ss.getName()).getId());
    if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'rotasiToken')) {
      ScriptApp.newTrigger('rotasiToken').timeBased().everyMinutes(+props.getProperty('ROTASI_MENIT')).create();
    }
    const sheet1 = ss.getSheetByName('Sheet1'); if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sheet1);
  } finally { lock.releaseLock(); }
  SpreadsheetApp.getUi().alert('Sistem CBT siap.\n\nLangkah berikutnya: Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone). Lalu buka menu CBT → 2 untuk melihat kunci admin & pengawas.');
}

function tampilkanKunci() {
  const p = PropertiesService.getScriptProperties();
  SpreadsheetApp.getUi().alert('Kunci CBT',
    'Kunci ADMIN (untuk Studio, rahasiakan):\n' + p.getProperty('KUNCI_ADMIN') +
    '\n\nKunci PENGAWAS (untuk halaman pengawas):\n' + p.getProperty('KUNCI_PENGAWAS') +
    '\n\nURL web app: ' + (ScriptApp.getService().getUrl() || '(belum di-deploy)'), SpreadsheetApp.getUi().ButtonSet.OK);
}

function buatKunciBaru() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Buat kunci baru?', 'Studio dan halaman pengawas harus memakai kunci baru.', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const p = PropertiesService.getScriptProperties();
  p.setProperty('KUNCI_ADMIN', acak_(20)); p.setProperty('KUNCI_PENGAWAS', acak_(12));
  tampilkanKunci();
}

/* ============================ UTIL ============================ */
function acak_(n, abjad) { const a = abjad || 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; }
function tokenBaru_() { return acak_(6, ABJAD_TOKEN); }
function kodeBuka_() { return String(Math.floor(1000 + Math.random() * 9000)); }
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(n) { const s = ss_().getSheetByName(n); if (!s) throw new Error('Sheet ' + n + ' belum ada. Jalankan menu CBT → Siapkan sistem.'); return s; }
function idx_(name) { const o = {}; HEAD[name].forEach((h, i) => o[h] = i); return o; }
function rows_(n) { const s = sheet_(n); const last = s.getLastRow(); return last < 2 ? [] : s.getRange(2, 1, last - 1, HEAD[n].length).getValues(); }
function teks_(x) { const s = String(x == null ? '' : x); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function bool_(v) { return v === true || String(v).toUpperCase() === 'TRUE' || v === 1 || v === '1'; }
function tgl_(v) { if (v instanceof Date) return v; if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d; }
function cache_() { return CacheService.getScriptCache(); }
function kunciCocok_(jenis, k) {
  const p = PropertiesService.getScriptProperties();
  const admin = p.getProperty('KUNCI_ADMIN'), pengawas = p.getProperty('KUNCI_PENGAWAS');
  if (!k) return false;
  if (k === admin) return true;
  return jenis === 'pengawas' && k === pengawas;
}
function denganKunci_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, sibuk: true, pesan: 'Server sedang sibuk. Coba lagi beberapa detik lagi.' };
  try { return fn(); } finally { lock.releaseLock(); }
}
function log_(sesi, peserta, kelas, paket, kejadian, rincian) {
  sheet_(SH.log).appendRow([new Date(), sesi || '', teks_(peserta || ''), kelas || '', paket || '', teks_(kejadian), teks_(typeof rincian === 'string' ? rincian : JSON.stringify(rincian || ''))]);
}

/* baris berdasarkan kunci di kolom pertama, dengan cache nomor baris */
function cariBaris_(n, key) {
  const c = cache_(), ck = 'row:' + n + ':' + key, s = sheet_(n);
  const hit = c.get(ck);
  if (hit) { const r = +hit; if (r <= s.getLastRow() && String(s.getRange(r, 1).getValue()) === key) return r; }
  const last = s.getLastRow(); if (last < 2) return 0;
  const col = s.getRange(2, 1, last - 1, 1).getValues();
  for (let i = col.length - 1; i >= 0; i--) if (String(col[i][0]) === key) { c.put(ck, String(i + 2), 21600); return i + 2; }
  return 0;
}
function bacaBaris_(n, r) { return sheet_(n).getRange(r, 1, 1, HEAD[n].length).getValues()[0]; }
function tulisBaris_(n, r, row) { sheet_(n).getRange(r, 1, 1, HEAD[n].length).setValues([row]); }
function tambahBaris_(n, row) { const s = sheet_(n); s.appendRow(row); const r = s.getLastRow(); cache_().put('row:' + n + ':' + row[0], String(r), 21600); return r; }

/* cache besar dipecah (nilai CacheService maks. 100 KB) */
function cacheTaruh_(key, str) {
  if (str.length > 1000000) return;
  const n = Math.ceil(str.length / 45000), obj = {};
  for (let i = 0; i < n; i++) obj[key + ':' + i] = str.slice(i * 45000, (i + 1) * 45000);
  obj[key + ':n'] = String(n);
  try { cache_().putAll(obj, 21600); } catch (e) { }
}
function cacheAmbil_(key) {
  const c = cache_(), n = +(c.get(key + ':n') || 0); if (!n) return null;
  const keys = []; for (let i = 0; i < n; i++) keys.push(key + ':' + i);
  const got = c.getAll(keys); let s = '';
  for (const k of keys) { if (got[k] == null) return null; s += got[k]; }
  return s;
}
function cacheHapus_(key) { const c = cache_(), n = +(c.get(key + ':n') || 0); const ks = [key + ':n']; for (let i = 0; i < n; i++) ks.push(key + ':' + i); c.removeAll(ks); }

/* ============================ DATA ============================ */
function peserta_() {
  const c = cache_().get('peserta');
  if (c) return JSON.parse(c);
  const m = {};
  rows_(SH.peserta).forEach(r => { if (r[0]) m[String(r[0]).trim().toUpperCase()] = { id: String(r[0]).trim(), nama: String(r[1]).trim(), kelas: String(r[2]).trim().toUpperCase() }; });
  try { cache_().put('peserta', JSON.stringify(m), 600); } catch (e) { }
  return m;
}
function paketSemua_() {
  const I = idx_('PAKET');
  return rows_(SH.paket).map((r, i) => ({
    row: i + 2, id: String(r[I['ID paket']]), judul: r[I['Judul']], mapel: r[I['Mapel']],
    kelas: String(r[I['Kelas']]).split(',').map(x => x.trim().toUpperCase()).filter(Boolean),
    durasi: +r[I['Durasi (menit)']] || 60, dibuka: tgl_(r[I['Dibuka']]), ditutup: tgl_(r[I['Ditutup']]),
    acakSoal: bool_(r[I['Acak soal']]), acakOpsi: bool_(r[I['Acak opsi']]), maksPelanggaran: r[I['Maks. pelanggaran']] === '' ? 3 : +r[I['Maks. pelanggaran']],
    tampilkanNilai: bool_(r[I['Tampilkan nilai']]), aktif: bool_(r[I['Aktif']]),
    token: String(r[I['Token']] || ''), tokenLama: String(r[I['Token sebelumnya']] || ''), tokenGanti: tgl_(r[I['Token diganti']]),
    jumlah: +r[I['Jumlah soal']] || 0, maksObj: +r[I['Maks. objektif']] || 0, maksUraian: +r[I['Maks. uraian']] || 0,
    fileLengkap: String(r[I['File soal lengkap']] || ''), fileMurid: String(r[I['File soal murid']] || ''), guru: r[I['Guru']]
  })).filter(p => p.id);
}
function paketById_(id) { return paketSemua_().find(p => p.id === id) || null; }
function dibukaSekarang_(p, now) { return p.aktif && (!p.dibuka || now >= p.dibuka) && (!p.ditutup || now <= p.ditutup); }
function tokenSah_(p, token, now) {
  token = String(token || '').trim().toUpperCase(); if (!token) return false;
  if (token === p.token.toUpperCase()) return true;
  return !!(p.tokenLama && token === p.tokenLama.toUpperCase() && p.tokenGanti && (now - p.tokenGanti) < MASA_TENGGANG_TOKEN * 60000);
}
function bacaFile_(id) { return DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'); }
function soalMurid_(p) {
  const key = 'murid:' + p.id + ':' + (p.fileMurid || '');
  let s = cacheAmbil_(key);
  if (!s) { s = bacaFile_(p.fileMurid); cacheTaruh_(key, s); }
  return JSON.parse(s);
}
function soalLengkap_(p) { return JSON.parse(bacaFile_(p.fileLengkap)); }
function hitungTerjawab_(jaw) { return Object.values(jaw || {}).filter(v => !kosong_(v)).length; }
function kosong_(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }

/* ============================ PENILAIAN ============================ */
function normIsian_(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '').trim(); }
function angka_(s) { const t = String(s).trim().replace(/\s/g, ''); if (!/^-?\d+([.,]\d+)?$/.test(t)) return null; return parseFloat(t.replace(',', '.')); }
function nilaiButir_(q, jaw) {
  const skor = +q.skor || 1;
  if (q.jenis === 'uraian') return { skor: 0, maks: skor, status: kosong_(jaw) ? 'kosong' : 'manual' };
  if (kosong_(jaw)) return { skor: 0, maks: skor, status: 'kosong' };
  if (q.jenis === 'pg' || q.jenis === 'bs') { const ok = String(jaw) === String(q.kunci); return { skor: ok ? skor : 0, maks: skor, status: ok ? 'benar' : 'salah' }; }
  if (q.jenis === 'pgk') {
    const k = (Array.isArray(q.kunci) ? q.kunci : String(q.kunci).split(',')).map(String), j = (Array.isArray(jaw) ? jaw : [jaw]).map(String);
    const b = j.filter(x => k.includes(x)).length, s = j.filter(x => !k.includes(x)).length;
    if (b === k.length && s === 0) return { skor: skor, maks: skor, status: 'benar' };
    const part = Math.max(0, (b - s) / k.length) * skor;
    return { skor: Math.round(part * 100) / 100, maks: skor, status: part > 0 ? 'sebagian' : 'salah' };
  }
  if (q.jenis === 'isian') {
    const vs = (Array.isArray(q.kunci) ? q.kunci : String(q.kunci).split('|')).map(normIsian_).filter(Boolean);
    const a = normIsian_(jaw), na = angka_(a);
    const ok = vs.some(v => v === a || (na !== null && angka_(v) !== null && Math.abs(angka_(v) - na) < 1e-9));
    return { skor: ok ? skor : 0, maks: skor, status: ok ? 'benar' : 'salah' };
  }
  return { skor: 0, maks: skor, status: 'salah' };
}
function koreksi_(soal, jaw) {
  let obj = 0, maksObj = 0, maksUr = 0, benar = 0, salah = 0, kosong = 0; const rinci = {};
  soal.forEach(q => {
    const r = nilaiButir_(q, jaw[q.id]);
    rinci[q.id] = { j: jaw[q.id] == null ? null : jaw[q.id], s: r.skor, m: r.maks, st: r.status };
    if (q.jenis === 'uraian') { maksUr += r.maks; if (r.status === 'kosong') kosong++; return; }
    obj += r.skor; maksObj += r.maks;
    if (r.status === 'benar') benar++; else if (r.status === 'kosong') kosong++; else salah++;
  });
  return { obj: Math.round(obj * 100) / 100, maksObj, maksUr, benar, salah, kosong, rinci };
}

/* ============================ WEB APP ============================ */
function doGet(e) {
  return keluar_({ ok: true, aplikasi: 'Studio Kontemplasi CBT', versi: VERSI, sekolah: ss_().getName(), waktu: new Date().toISOString() });
}
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e && e.postData && e.postData.contents || '{}'); } catch (err) { return keluar_({ ok: false, pesan: 'Permintaan tidak valid.' }); }
  try {
    const f = AKSI[body.aksi];
    if (!f) return keluar_({ ok: false, pesan: 'Aksi tidak dikenal.' });
    return keluar_(f(body));
  } catch (err) {
    return keluar_({ ok: false, pesan: String(err && err.message || err) });
  }
}
function keluar_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const AKSI = {
  ping: () => ({ ok: true, versi: VERSI, sekolah: ss_().getName(), waktu: new Date().toISOString() }),
  masuk: aksiMasuk_, simpan: aksiSimpan_, lapor: aksiLapor_, buka: aksiBuka_, selesai: aksiSelesai_, status: aksiStatus_,
  publikasi: aksiPublikasi_, daftarPaket: aksiDaftarPaket_, aturPaket: aksiAturPaket_, tokenBaru: aksiTokenBaru_,
  monitor: aksiMonitor_, hasil: aksiHasil_
};

/* ---------- murid ---------- */
function ringkasPaket_(p) { return { id: p.id, judul: p.judul, mapel: p.mapel, durasi: p.durasi, acakSoal: p.acakSoal, acakOpsi: p.acakOpsi, maksPelanggaran: p.maksPelanggaran, jumlah: p.jumlah }; }
function sisaDetik_(batas, now) { return Math.max(0, Math.floor((batas - now) / 1000)); }

function aksiMasuk_(b) {
  const id = String(b.id_peserta || '').trim().toUpperCase(), token = String(b.token || '').trim().toUpperCase(), perangkat = String(b.perangkat || '').slice(0, 64);
  if (!id || !token) return { ok: false, pesan: 'Isi nomor peserta dan token.' };
  const ps = peserta_()[id];
  if (!ps) return { ok: false, pesan: 'Nomor peserta tidak dikenal. Periksa lagi atau tanya pengawas.' };
  const now = new Date();
  const p = paketSemua_().find(x => x.kelas.includes(ps.kelas) && dibukaSekarang_(x, now) && tokenSah_(x, token, now));
  if (!p) return { ok: false, pesan: 'Token salah, sudah kedaluwarsa, atau ujian untuk kelasmu belum dibuka.' };
  const soal = soalMurid_(p);
  return denganKunci_(() => {
    const I = idx_('SESI'); const sesiRows = rows_(SH.sesi);
    let ri = -1; for (let i = sesiRows.length - 1; i >= 0; i--) if (sesiRows[i][I['ID paket']] === p.id && String(sesiRows[i][I['ID peserta']]).toUpperCase() === id) { ri = i; break; }
    let row, r, jawaban = {}, ragu = [];
    if (ri >= 0) {
      r = ri + 2; row = sesiRows[ri];
      if (row[I['Status']] === 'SELESAI') return { ok: false, pesan: 'Kamu sudah menyelesaikan ujian ini.' };
      row[I['Masuk ke-']] = (+row[I['Masuk ke-']] || 1) + 1; row[I['Terakhir aktif']] = now;
      if (row[I['Perangkat']] && perangkat && row[I['Perangkat']] !== perangkat) {
        row[I['Pelanggaran']] = (+row[I['Pelanggaran']] || 0) + 1;
        row[I['Status']] = 'TERKUNCI'; row[I['Kode buka']] = kodeBuka_(); row[I['Alasan kunci']] = 'Masuk dari perangkat lain';
        log_(row[0], id, ps.kelas, p.id, 'pelanggaran', 'Masuk dari perangkat lain');
      } else log_(row[0], id, ps.kelas, p.id, 'masuk ulang', 'ke-' + row[I['Masuk ke-']]);
      row[I['Perangkat']] = perangkat || row[I['Perangkat']];
      tulisBaris_(SH.sesi, r, row);
      const jr = cariBaris_(SH.jawaban, row[0]);
      if (jr) { const jrow = bacaBaris_(SH.jawaban, jr); try { jawaban = JSON.parse(jrow[3] || '{}'); ragu = JSON.parse(jrow[4] || '[]'); } catch (e) { } }
    } else {
      const sid = Utilities.getUuid();
      const batas = new Date(Math.min(now.getTime() + p.durasi * 60000, p.ditutup ? p.ditutup.getTime() : Infinity));
      row = [sid, p.id, ps.id, ps.nama, ps.kelas, 'AKTIF', now, now, batas, 0, '', '', 0, soal.length, perangkat, 1, ''];
      r = tambahBaris_(SH.sesi, row);
      tambahBaris_(SH.jawaban, [sid, p.id, ps.id, '{}', '[]', now]);
      log_(sid, id, ps.kelas, p.id, 'mulai', perangkat);
    }
    return {
      ok: true, sesi: row[0], peserta: { id: ps.id, nama: ps.nama, kelas: ps.kelas }, paket: ringkasPaket_(p), soal: soal,
      jawaban: jawaban, ragu: ragu, status: row[I['Status']], pelanggaran: +row[I['Pelanggaran']] || 0,
      alasan: row[I['Alasan kunci']] || '', sisa: sisaDetik_(tgl_(row[I['Batas waktu']]), now), waktuServer: now.toISOString()
    };
  });
}

function muatSesi_(sid) {
  const r = cariBaris_(SH.sesi, String(sid || ''));
  if (!r) throw new Error('Sesi tidak ditemukan. Masuk ulang dengan token.');
  return { r, row: bacaBaris_(SH.sesi, r), I: idx_('SESI') };
}
function simpanJawaban_(row, jaw, ragu, now) {
  const jr = cariBaris_(SH.jawaban, row[0]);
  const data = [row[0], row[1], row[2], JSON.stringify(jaw || {}), JSON.stringify(ragu || []), now];
  if (jr) tulisBaris_(SH.jawaban, jr, data); else tambahBaris_(SH.jawaban, data);
}

function aksiSimpan_(b) {
  return denganKunci_(() => {
    const now = new Date(); const { r, row, I } = muatSesi_(b.sesi);
    if (row[I['Status']] === 'SELESAI') return { ok: true, status: 'SELESAI', sisa: 0 };
    const jaw = b.jawaban || {};
    simpanJawaban_(row, jaw, b.ragu, now);
    row[I['Terakhir aktif']] = now; row[I['Terjawab']] = hitungTerjawab_(jaw);
    const batas = tgl_(row[I['Batas waktu']]);
    tulisBaris_(SH.sesi, r, row);
    if (now - batas > 60000) return selesaikan_(r, row, jaw, b.ragu, 'waktu habis', now);
    return { ok: true, status: row[I['Status']], sisa: sisaDetik_(batas, now), pelanggaran: +row[I['Pelanggaran']] || 0, alasan: row[I['Alasan kunci']] || '' };
  });
}

function aksiStatus_(b) {
  const now = new Date(); const { row, I } = muatSesi_(b.sesi);
  return { ok: true, status: row[I['Status']], sisa: sisaDetik_(tgl_(row[I['Batas waktu']]), now), pelanggaran: +row[I['Pelanggaran']] || 0, alasan: row[I['Alasan kunci']] || '' };
}

function aksiLapor_(b) {
  return denganKunci_(() => {
    const now = new Date(); const { r, row, I } = muatSesi_(b.sesi);
    const kejadian = String(b.kejadian || 'tidak diketahui').slice(0, 120), jenis = b.jenis === 'info' ? 'info' : 'pelanggaran';
    log_(row[0], row[2], row[4], row[1], jenis, kejadian + (b.rincian ? ' · ' + String(b.rincian).slice(0, 300) : ''));
    if (jenis === 'info' || row[I['Status']] === 'SELESAI') return { ok: true, status: row[I['Status']], pelanggaran: +row[I['Pelanggaran']] || 0 };
    const p = paketById_(row[1]); const maks = p ? p.maksPelanggaran : 3;
    row[I['Pelanggaran']] = (+row[I['Pelanggaran']] || 0) + 1; row[I['Terakhir aktif']] = now;
    if (b.jawaban) { simpanJawaban_(row, b.jawaban, b.ragu, now); row[I['Terjawab']] = hitungTerjawab_(b.jawaban); }
    if (maks > 0 && row[I['Pelanggaran']] > maks) {
      tulisBaris_(SH.sesi, r, row);
      const jaw = b.jawaban || ambilJawaban_(row[0]);
      return selesaikan_(r, row, jaw, b.ragu, 'melebihi batas pelanggaran (' + maks + ')', now);
    }
    if (row[I['Status']] !== 'TERKUNCI') { row[I['Status']] = 'TERKUNCI'; row[I['Kode buka']] = kodeBuka_(); }
    row[I['Alasan kunci']] = kejadian;
    tulisBaris_(SH.sesi, r, row);
    return { ok: true, status: 'TERKUNCI', pelanggaran: row[I['Pelanggaran']], maks: maks, alasan: kejadian };
  });
}

function aksiBuka_(b) {
  return denganKunci_(() => {
    const now = new Date(); const { r, row, I } = muatSesi_(b.sesi);
    if (row[I['Status']] !== 'TERKUNCI') return { ok: true, status: row[I['Status']], sisa: sisaDetik_(tgl_(row[I['Batas waktu']]), now) };
    if (String(b.kode || '').trim() !== String(row[I['Kode buka']])) { log_(row[0], row[2], row[4], row[1], 'info', 'kode buka salah'); return { ok: false, pesan: 'Kode buka salah. Minta kode ke pengawas.' }; }
    row[I['Status']] = 'AKTIF'; row[I['Kode buka']] = ''; row[I['Alasan kunci']] = ''; row[I['Terakhir aktif']] = now;
    tulisBaris_(SH.sesi, r, row);
    log_(row[0], row[2], row[4], row[1], 'dibuka pengawas', '');
    return { ok: true, status: 'AKTIF', sisa: sisaDetik_(tgl_(row[I['Batas waktu']]), now), pelanggaran: +row[I['Pelanggaran']] || 0 };
  });
}

function ambilJawaban_(sid) {
  const jr = cariBaris_(SH.jawaban, sid); if (!jr) return {};
  try { return JSON.parse(bacaBaris_(SH.jawaban, jr)[3] || '{}'); } catch (e) { return {}; }
}

function aksiSelesai_(b) {
  return denganKunci_(() => {
    const now = new Date(); const { r, row, I } = muatSesi_(b.sesi);
    if (row[I['Status']] === 'SELESAI') return { ok: true, status: 'SELESAI' };
    const jaw = b.jawaban || ambilJawaban_(row[0]);
    return selesaikan_(r, row, jaw, b.ragu, b.alasan || 'dikumpulkan murid', now);
  });
}

/* dipanggil di dalam kunci */
function selesaikan_(r, row, jaw, ragu, alasan, now) {
  const I = idx_('SESI');
  const p = paketById_(row[1]); if (!p) throw new Error('Paket tidak ditemukan.');
  const full = soalLengkap_(p); const k = koreksi_(full.soal, jaw || {});
  simpanJawaban_(row, jaw, ragu, now);
  row[I['Status']] = 'SELESAI'; row[I['Selesai']] = now; row[I['Terjawab']] = hitungTerjawab_(jaw); row[I['Kode buka']] = ''; row[I['Terakhir aktif']] = now;
  if (alasan !== 'dikumpulkan murid') row[I['Alasan kunci']] = alasan;
  tulisBaris_(SH.sesi, r, row);
  const hs = sheet_(SH.hasil);
  hs.appendRow([now, row[1], teks_(row[2]), teks_(row[3]), row[4], k.obj, k.maksObj, '', k.maksUr, '', k.benar, k.salah, k.kosong, +row[I['Pelanggaran']] || 0, JSON.stringify(k.rinci), row[0]]);
  const hr = hs.getLastRow();
  hs.getRange(hr, 10).setFormula('=IFERROR(ROUND((F' + hr + '+N(H' + hr + '))/(G' + hr + '+I' + hr + ')*100,2),0)');
  log_(row[0], row[2], row[4], row[1], 'selesai', alasan);
  const out = { ok: true, status: 'SELESAI', alasan: alasan };
  if (p.tampilkanNilai) { out.nilai = k.maksObj ? Math.round(k.obj / k.maksObj * 10000) / 100 : null; out.benar = k.benar; out.salah = k.salah; out.kosong = k.kosong; out.adaUraian = k.maksUr > 0; }
  return out;
}

/* ---------- guru / admin ---------- */
function aksiPublikasi_(b) {
  if (!kunciCocok_('admin', b.kunci)) return { ok: false, pesan: 'Kunci admin salah.' };
  const m = b.paket || {}, soal = b.soal || [];
  if (!soal.length) return { ok: false, pesan: 'Paket belum berisi soal.' };
  if (!m.judul || !m.kelas || !m.kelas.length) return { ok: false, pesan: 'Judul dan kelas wajib diisi.' };
  soal.forEach((q, i) => { if (!q.id) q.id = 'q' + (i + 1); if (!['pg', 'pgk', 'bs', 'isian', 'uraian'].includes(q.jenis)) throw new Error('Jenis soal no ' + (i + 1) + ' tidak dikenal: ' + q.jenis); });
  return denganKunci_(() => {
    const now = new Date();
    const id = String(m.id || ('P' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyMMdd') + '-' + acak_(4, ABJAD_TOKEN)));
    const lama = paketById_(id);
    if (lama && !b.paksa && rows_(SH.sesi).some(r => r[1] === id)) return { ok: false, perluPaksa: true, pesan: 'Paket ini sudah dikerjakan murid. Publikasi ulang akan mengganti soal untuk sesi yang masih berjalan.' };
    const maksObj = soal.filter(q => q.jenis !== 'uraian').reduce((s, q) => s + (+q.skor || 1), 0);
    const maksUr = soal.filter(q => q.jenis === 'uraian').reduce((s, q) => s + (+q.skor || 1), 0);
    const murid = soal.map(q => ({ id: q.id, jenis: q.jenis, teks: q.teks, opsi: (q.opsi || []).map(o => ({ id: o.id, html: o.html })), skor: +q.skor || 1 }));
    const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_ID'));
    const tulis = (fid, name, content) => { if (fid) { try { const f = DriveApp.getFileById(fid); f.setContent(content); return fid; } catch (e) { } } return folder.createFile(name, content, 'application/json').getId(); };
    const fl = tulis(lama && lama.fileLengkap, 'paket_' + id + '_lengkap.json', JSON.stringify({ id, soal }));
    const fm = tulis(lama && lama.fileMurid, 'paket_' + id + '_murid.json', JSON.stringify(murid));
    if (lama) cacheHapus_('murid:' + id + ':' + lama.fileMurid);
    const I = idx_('PAKET');
    const row = lama ? bacaBaris_(SH.paket, lama.row) : new Array(HEAD.PAKET.length).fill('');
    row[I['ID paket']] = id; row[I['Judul']] = teks_(m.judul); row[I['Mapel']] = teks_(m.mapel || ''); row[I['Kelas']] = m.kelas.join(',');
    row[I['Durasi (menit)']] = +m.durasi || 60; row[I['Dibuka']] = tgl_(m.dibuka) || now; row[I['Ditutup']] = tgl_(m.ditutup) || new Date(now.getTime() + 7 * 864e5);
    row[I['Acak soal']] = !!m.acakSoal; row[I['Acak opsi']] = !!m.acakOpsi; row[I['Maks. pelanggaran']] = m.maksPelanggaran == null ? 3 : +m.maksPelanggaran;
    row[I['Tampilkan nilai']] = !!m.tampilkanNilai; row[I['Aktif']] = m.aktif !== false;
    if (!row[I['Token']]) { row[I['Token']] = tokenBaru_(); row[I['Token diganti']] = now; }
    row[I['Jumlah soal']] = soal.length; row[I['Maks. objektif']] = maksObj; row[I['Maks. uraian']] = maksUr;
    row[I['File soal lengkap']] = fl; row[I['File soal murid']] = fm; row[I['Diperbarui']] = now; row[I['Guru']] = teks_(m.guru || '');
    if (lama) tulisBaris_(SH.paket, lama.row, row); else sheet_(SH.paket).appendRow(row);
    // ringkasan soal untuk diperiksa di sheet
    const ssoal = sheet_(SH.soal); const ada = rows_(SH.soal);
    for (let i = ada.length - 1; i >= 0; i--) if (String(ada[i][0]) === id) ssoal.deleteRow(i + 2);
    const ring = soal.map((q, i) => [id, i + 1, q.id, q.jenis, +q.skor || 1, teks_(Array.isArray(q.kunci) ? q.kunci.join(q.jenis === 'isian' ? ' | ' : ',') : (q.kunci || '')), teks_(polos_(q.teks).slice(0, 300))]);
    if (ring.length) ssoal.getRange(ssoal.getLastRow() + 1, 1, ring.length, ring[0].length).setValues(ring);
    return { ok: true, id: id, token: row[I['Token']], jumlah: soal.length, maksObj, maksUr };
  });
}
function polos_(html) { return String(html || '').replace(/<math[\s\S]*?<\/math>/g, '[rumus]').replace(/<img[^>]*>/g, '[gambar]').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }

function hitungSesi_(id) {
  const o = { aktif: 0, terkunci: 0, selesai: 0 };
  rows_(SH.sesi).forEach(r => { if (r[1] !== id) return; if (r[5] === 'SELESAI') o.selesai++; else if (r[5] === 'TERKUNCI') o.terkunci++; else o.aktif++; });
  return o;
}
function aksiDaftarPaket_(b) {
  if (!kunciCocok_('admin', b.kunci)) return { ok: false, pesan: 'Kunci admin salah.' };
  const now = new Date(), sesi = rows_(SH.sesi);
  return { ok: true, paket: paketSemua_().map(p => {
    const c = { aktif: 0, terkunci: 0, selesai: 0 }; sesi.forEach(r => { if (r[1] !== p.id) return; c[r[5] === 'SELESAI' ? 'selesai' : r[5] === 'TERKUNCI' ? 'terkunci' : 'aktif']++; });
    return { id: p.id, judul: p.judul, mapel: p.mapel, kelas: p.kelas, durasi: p.durasi, dibuka: p.dibuka, ditutup: p.ditutup, aktif: p.aktif, dibukaSekarang: dibukaSekarang_(p, now), token: p.token, jumlah: p.jumlah, sesi: c };
  }) };
}
function aksiAturPaket_(b) {
  if (!kunciCocok_('admin', b.kunci)) return { ok: false, pesan: 'Kunci admin salah.' };
  return denganKunci_(() => {
    const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' };
    const I = idx_('PAKET'); const row = bacaBaris_(SH.paket, p.row);
    if (b.aktif != null) row[I['Aktif']] = !!b.aktif;
    if (b.dibuka) row[I['Dibuka']] = tgl_(b.dibuka);
    if (b.ditutup) row[I['Ditutup']] = tgl_(b.ditutup);
    if (b.durasi) row[I['Durasi (menit)']] = +b.durasi;
    tulisBaris_(SH.paket, p.row, row);
    return { ok: true };
  });
}
function gantiToken_(p, now) {
  const I = idx_('PAKET'); const row = bacaBaris_(SH.paket, p.row);
  row[I['Token sebelumnya']] = row[I['Token']]; row[I['Token']] = tokenBaru_(); row[I['Token diganti']] = now;
  tulisBaris_(SH.paket, p.row, row); return row[I['Token']];
}
function aksiTokenBaru_(b) {
  if (!kunciCocok_('pengawas', b.kunci)) return { ok: false, pesan: 'Kunci salah.' };
  return denganKunci_(() => { const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' }; return { ok: true, token: gantiToken_(p, new Date()) }; });
}
function aksiMonitor_(b) {
  if (!kunciCocok_('pengawas', b.kunci)) return { ok: false, pesan: 'Kunci pengawas salah.' };
  const now = new Date(), rot = +PropertiesService.getScriptProperties().getProperty('ROTASI_MENIT') || ROTASI_MENIT_BAWAAN;
  const ps = paketSemua_().filter(p => b.id ? p.id === b.id : dibukaSekarang_(p, now));
  const ids = ps.map(p => p.id); const I = idx_('SESI');
  const sesi = rows_(SH.sesi).filter(r => ids.includes(r[1]) && (!b.kelas || r[4] === b.kelas)).map(r => ({
    sesi: String(r[0]).slice(0, 8), paket: r[1], id: r[2], nama: r[3], kelas: r[4], status: r[5], pelanggaran: +r[I['Pelanggaran']] || 0,
    kode: r[5] === 'TERKUNCI' ? String(r[I['Kode buka']]) : '', alasan: r[I['Alasan kunci']] || '', terjawab: +r[I['Terjawab']] || 0, jumlah: +r[I['Jumlah soal']] || 0,
    terakhir: tgl_(r[I['Terakhir aktif']]), sisa: r[5] === 'SELESAI' ? 0 : sisaDetik_(tgl_(r[I['Batas waktu']]), now)
  }));
  return { ok: true, waktu: now, rotasiMenit: rot, paket: ps.map(p => ({ id: p.id, judul: p.judul, mapel: p.mapel, kelas: p.kelas, token: p.token, tokenGanti: p.tokenGanti, ditutup: p.ditutup, jumlah: p.jumlah })), sesi };
}
function aksiHasil_(b) {
  if (!kunciCocok_('admin', b.kunci)) return { ok: false, pesan: 'Kunci admin salah.' };
  const s = sheet_(SH.hasil), last = s.getLastRow(); if (last < 2) return { ok: true, hasil: [] };
  const vals = s.getRange(2, 1, last - 1, HEAD.HASIL.length).getValues();
  return { ok: true, hasil: vals.filter(r => !b.id || r[1] === b.id).map(r => ({ waktu: r[0], paket: r[1], id: r[2], nama: r[3], kelas: r[4], obj: r[5], maksObj: r[6], uraian: r[7], maksUr: r[8], nilai: r[9], benar: r[10], salah: r[11], kosong: r[12], pelanggaran: r[13], rinci: r[14] })) };
}

/* ============================ PEMICU WAKTU ============================ */
function rotasiToken() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  try {
    const now = new Date();
    paketSemua_().filter(p => dibukaSekarang_(p, now)).forEach(p => gantiToken_(p, now));
    tutupKedaluwarsa_(now);
  } finally { lock.releaseLock(); }
}
function rotasiTokenSekarang() { rotasiToken(); SpreadsheetApp.getActiveSpreadsheet().toast('Token paket aktif sudah diganti.', 'CBT', 5); }
function tutupKedaluwarsa_(now) {
  const I = idx_('SESI'); const rs = rows_(SH.sesi); let n = 0;
  rs.forEach((row, i) => {
    if (row[I['Status']] === 'SELESAI') return;
    const batas = tgl_(row[I['Batas waktu']]); if (!batas || now - batas < 120000) return;
    try { selesaikan_(i + 2, row, ambilJawaban_(row[0]), null, 'waktu habis (ditutup otomatis)', now); n++; } catch (e) { }
  });
  return n;
}
function tutupSesiKedaluwarsa() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  let n = 0; try { n = tutupKedaluwarsa_(new Date()); } finally { lock.releaseLock(); }
  SpreadsheetApp.getActiveSpreadsheet().toast(n + ' sesi diselesaikan.', 'CBT', 5);
}

/* ============================ ANALISIS BUTIR ============================ */
function menuAnalisis() {
  const ui = SpreadsheetApp.getUi();
  const ids = paketSemua_().map(p => p.id + ' — ' + p.judul).join('\n');
  const a = ui.prompt('Analisis butir', 'Ketik ID paket:\n' + ids, ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  const r = analisis_(a.getResponseText().trim());
  ui.alert(r.pesan);
}
function analisis_(id) {
  const p = paketById_(id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' };
  const soal = soalLengkap_(p).soal.filter(q => q.jenis !== 'uraian');
  const hasil = rows_(SH.hasil).filter(r => r[1] === id).map(r => { let d = {}; try { d = JSON.parse(r[14] || '{}'); } catch (e) { } return { total: +r[5] || 0, d }; });
  if (hasil.length < 2) return { ok: false, pesan: 'Butuh minimal 2 hasil untuk analisis.' };
  hasil.sort((a, b) => b.total - a.total);
  const k = Math.max(1, Math.round(hasil.length * 0.27)), atas = hasil.slice(0, k), bawah = hasil.slice(-k);
  const out = [['No', 'ID soal', 'Jenis', 'Kunci', 'Tingkat kesukaran (p)', 'Kategori', 'Daya beda (D)', 'Kategori D', 'Sebaran jawaban', 'Ringkas soal']];
  soal.forEach((q, i) => {
    const ss = hasil.map(h => (h.d[q.id] ? +h.d[q.id].s : 0) / (+q.skor || 1));
    const pv = ss.reduce((a, b) => a + b, 0) / ss.length;
    const avg = arr => arr.reduce((a, h) => a + (h.d[q.id] ? +h.d[q.id].s : 0) / (+q.skor || 1), 0) / arr.length;
    const D = avg(atas) - avg(bawah);
    const seb = {}; hasil.forEach(h => { const j = h.d[q.id] ? h.d[q.id].j : null; const key = j == null || j === '' ? '(kosong)' : Array.isArray(j) ? j.join('+') : String(j).slice(0, 20); seb[key] = (seb[key] || 0) + 1; });
    out.push([i + 1, q.id, q.jenis, Array.isArray(q.kunci) ? q.kunci.join(',') : q.kunci, Math.round(pv * 100) / 100,
      pv > 0.7 ? 'mudah' : pv >= 0.3 ? 'sedang' : 'sukar', Math.round(D * 100) / 100,
      D >= 0.4 ? 'baik sekali' : D >= 0.3 ? 'baik' : D >= 0.2 ? 'cukup, perlu diperbaiki' : 'jelek, sebaiknya diganti',
      Object.entries(seb).sort().map(([a, b]) => a + ': ' + b).join(' · '), polos_(q.teks).slice(0, 120)]);
  });
  let s = ss_().getSheetByName(SH.analisis); if (!s) s = ss_().insertSheet(SH.analisis); s.clear();
  s.getRange(1, 1).setValue('Analisis butir paket ' + id + ' — ' + p.judul + ' · ' + hasil.length + ' peserta · kelompok atas/bawah 27% (' + k + ' orang)').setFontWeight('bold');
  s.getRange(3, 1, out.length, out[0].length).setValues(out);
  s.getRange(3, 1, 1, out[0].length).setFontWeight('bold').setBackground('#1f3d8f').setFontColor('#ffffff');
  return { ok: true, pesan: 'Analisis selesai: lihat sheet ' + SH.analisis + '.' };
}
