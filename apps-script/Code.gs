/**
 * Studio Kontemplasi · SERVER SEKOLAH (database induk + CBT) — Google Apps Script
 * -------------------------------------------------------------------------------
 * Satu Google Spreadsheet menjadi database induk sekolah:
 *   SEKOLAH · GURU · MAPEL · KELAS · SISWA · MENGAJAR · JADWAL · KALENDER · AKUN · PENGUMUMAN
 *   + ujian CBT: PAKET · SOAL · SESI · JAWABAN · HASIL · LOG
 *   + presensi kartu MIFARE: ALAT · KARTU · PRESENSI · TAP (alat ESP32 + RC522, lihat docs/PRESENSI-MIFARE.md)
 *
 * Pasang pada SPREADSHEET BARU (Extensions → Apps Script), tempel berkas ini sebagai Code.gs,
 * lalu menu Sekolah → 1. Siapkan / perbarui sistem. Deploy → Web app (Execute as: Me, Who has access: Anyone).
 * Spreadsheet server CBT versi 0.4 bisa langsung ditingkatkan: tempel kode baru lalu jalankan menu 1 lagi.
 *
 * Data siswa bawaan (SISWA_DEMO) sepenuhnya FIKTIF untuk uji coba.
 * Lisensi MIT — https://github.com/tomrzetd/studio-kontemplasi
 */
const VERSI = '0.7.4';
const SH = {
  sekolah: 'SEKOLAH', guru: 'GURU', mapel: 'MAPEL', kelas: 'KELAS', siswa: 'SISWA', mengajar: 'MENGAJAR',
  jadwal: 'JADWAL', kalender: 'KALENDER', akun: 'AKUN', pengumuman: 'PENGUMUMAN',
  paket: 'PAKET', soal: 'SOAL', sesi: 'SESI', jawaban: 'JAWABAN', hasil: 'HASIL', log: 'LOG', analisis: 'ANALISIS',
  alat: 'ALAT', kartu: 'KARTU', presensi: 'PRESENSI', tap: 'TAP'
};
const HEAD = {
  SEKOLAH: ['Kunci', 'Nilai', 'Keterangan'],
  GURU: ['Kode', 'Nama', 'NIP', 'Golongan', 'Tugas tambahan', 'Peran', 'Aktif'],
  MAPEL: ['ID', 'Nama', 'Singkat', 'JP/minggu', 'Kode CP'],
  KELAS: ['Kelas', 'Tingkat', 'Wali kelas (kode guru)'],
  SISWA: ['ID siswa', 'NISN', 'Nama', 'L/P', 'Kelas', 'No. absen', 'Guru wali (kode guru)', 'Aktif'],
  MENGAJAR: ['Kode guru', 'Mapel', 'Kelas'],
  JADWAL: ['Hari', 'Jam ke', 'Mulai', 'Selesai', 'Jenis', 'Kelas', 'Mapel', 'Kode guru', 'Label'],
  KALENDER: ['ID', 'Mulai', 'Selesai', 'Jenis', 'Keterangan', 'Tingkat'],
  AKUN: ['Username', 'Jenis akun', 'Ref', 'Hash', 'Salt', 'Wajib ganti', 'Aktif', 'Terakhir masuk'],
  PENGUMUMAN: ['Tanggal', 'Judul', 'Isi', 'Untuk', 'Oleh', 'Aktif'],
  PAKET: ['ID paket', 'Judul', 'Mapel', 'Kelas', 'Durasi (menit)', 'Dibuka', 'Ditutup', 'Acak soal', 'Acak opsi',
    'Maks. pelanggaran', 'Tampilkan nilai', 'Aktif', 'Token', 'Token sebelumnya', 'Token diganti', 'Jumlah soal',
    'Maks. objektif', 'Maks. uraian', 'File soal lengkap', 'File soal murid', 'Diperbarui', 'Guru',
    'Jenis', 'Kode mapel', 'Elemen CP', 'TP', 'Status', 'Pembuat', 'Disetujui oleh', 'Tampil ke ortu'],
  SOAL: ['ID paket', 'No', 'ID soal', 'Jenis', 'Skor', 'Kunci', 'Teks (ringkas)'],
  SESI: ['ID sesi', 'ID paket', 'ID peserta', 'Nama', 'Kelas', 'Status', 'Mulai', 'Terakhir aktif', 'Batas waktu',
    'Pelanggaran', 'Kode buka', 'Alasan kunci', 'Terjawab', 'Jumlah soal', 'Perangkat', 'Masuk ke-', 'Selesai'],
  JAWABAN: ['ID sesi', 'ID paket', 'ID peserta', 'Jawaban (JSON)', 'Ragu (JSON)', 'Diperbarui'],
  HASIL: ['Waktu', 'ID paket', 'ID peserta', 'Nama', 'Kelas', 'Skor objektif', 'Maks. objektif',
    'Skor uraian (isi guru)', 'Maks. uraian', 'Nilai', 'Benar', 'Salah', 'Kosong', 'Pelanggaran', 'Rincian (JSON)', 'ID sesi'],
  LOG: ['Waktu', 'ID sesi', 'ID peserta', 'Kelas', 'ID paket', 'Kejadian', 'Rincian'],
  ALAT: ['ID alat', 'Nama', 'Titik', 'Aktif', 'Versi', 'Antrean', 'Terakhir kontak', 'Dibuat'],
  KARTU: ['Sidik kartu', 'ID siswa', 'Aktif', 'Didaftarkan', 'Oleh', 'Cara'],
  PRESENSI: ['Kunci', 'Tanggal', 'ID siswa', 'Kelas', 'Masuk', 'Pulang', 'Terlambat (menit)', 'Status', 'Alasan', 'Diubah oleh', 'Diubah'],
  TAP: ['Alat:nonce', 'Waktu', 'Diterima', 'Alat', 'Offline', 'ID siswa', 'Hasil', 'Jawaban (JSON)']
};
/* Jenis ujian. Sumatif akhir (SAS/SAT/SAJ) disusun tim mapel dan diterbitkan wakakur/admin. */
const JENIS_UJIAN = { formatif: 'Formatif', slm: 'Sumatif lingkup materi', sas: 'Sumatif akhir semester', sat: 'Sumatif akhir tahun', saj: 'Sumatif akhir jenjang' };
const SUMATIF_AKHIR = ['sas', 'sat', 'saj'];
/* Peran staf (kolom GURU.Peran, boleh lebih dari satu, pisahkan koma). Wali kelas & guru wali dibaca dari KELAS dan SISWA. */
const PERAN = ['admin', 'kepsek', 'wakakur', 'kesiswaan', 'piket', 'guru', 'bk'];
const ROTASI_MENIT_BAWAAN = 15;   // token berganti tiap 15 menit (1, 5, 10, 15, atau 30)
const MASA_TENGGANG_TOKEN = 5;    // token lama masih diterima 5 menit setelah diganti
const ABJAD_TOKEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SISWA_DEMO = [ // [ID siswa, Nama, Kelas, No. absen] — fiktif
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
  SpreadsheetApp.getUi().createMenu('Sekolah')
    .addItem('1. Siapkan / perbarui sistem', 'siapkanSistem')
    .addItem('2. Tampilkan kunci admin & pengawas', 'tampilkanKunci')
    .addSeparator()
    .addItem('Buat akun guru & staf yang belum punya', 'buatAkunGuru')
    .addItem('Buat PIN orang tua (semua siswa yang belum punya)', 'buatPinOrtu')
    .addItem('Reset sandi/PIN baris AKUN terpilih', 'resetAkunTerpilih')
    .addItem('Isi otomatis wali kelas & guru wali yang kosong', 'isiWaliOtomatis')
    .addSeparator()
    .addItem('CBT: ganti token paket aktif sekarang', 'rotasiTokenSekarang')
    .addItem('CBT: analisis butir (pilih paket)', 'menuAnalisis')
    .addItem('CBT: selesaikan sesi yang lewat waktu', 'tutupSesiKedaluwarsa')
    .addSeparator()
    .addItem('Presensi: tandai Alpa (belum tercatat) hari ini', 'tandaiAlpaHariIni')
    .addSeparator()
    .addItem('Buat kunci admin/pengawas baru', 'buatKunciBaru')
    .addToUi();
}

/* NISN fiktif untuk data contoh: 009 + tingkat + urut kelas + absen + 1 */
function nisnDemo_(id) { const m = String(id).match(/^(\d)([A-Z])-(\d+)$/); if (!m) return ''; return '009' + m[1] + String(m[2].charCodeAt(0) - 64).padStart(2, '0') + String(+m[3]).padStart(3, '0') + '1'; }

function siapkanSistem() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  const catatan = [];
  try {
    // periksa struktur; sheet versi lama (kolom lebih sedikit) diperluas otomatis
    for (const [name, headers] of Object.entries(HEAD)) {
      const sh = ss.getSheetByName(name);
      if (sh && sh.getLastRow() > 0) {
        const cur = sh.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
        const n = cur.filter(Boolean).length;
        if (headers.slice(0, n).some((h, i) => h !== cur[i])) throw new Error('Sheet ' + name + ' sudah ada dengan kolom berbeda. Ganti nama sheet lama itu dulu.');
        if (n < headers.length) { sh.getRange(1, n + 1, 1, headers.length - n).setValues([headers.slice(n)]).setBackground('#1f3d8f').setFontColor('#ffffff').setFontWeight('bold'); catatan.push(name + ': kolom baru ditambahkan'); }
      }
    }
    for (const [name, headers] of Object.entries(HEAD)) {
      let sh = ss.getSheetByName(name); if (!sh) sh = ss.insertSheet(name);
      if (sh.getLastRow() === 0) {
        sh.getRange(1, 1, 1, headers.length).setValues([headers]).setBackground('#1f3d8f').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
        sh.setFrozenRows(1);
      }
    }
    // pindahkan PESERTA (server CBT 0.4) → SISWA
    const lama = ss.getSheetByName('PESERTA'), siswa = ss.getSheetByName(SH.siswa);
    if (lama && lama.getLastRow() > 1 && siswa.getLastRow() === 1) {
      const v = lama.getRange(2, 1, lama.getLastRow() - 1, 4).getValues().filter(r => r[0]);
      siswa.getRange(2, 1, v.length, 8).setValues(v.map(r => [String(r[0]), nisnDemo_(r[0]), r[1], '', String(r[2]).toUpperCase(), r[3], '', true]));
      lama.setName('PESERTA_LAMA'); catatan.push(v.length + ' peserta dipindah ke SISWA');
    }
    if (siswa.getLastRow() === 1) {
      siswa.getRange(2, 1, SISWA_DEMO.length, 8).setValues(SISWA_DEMO.map(r => [r[0], nisnDemo_(r[0]), r[1], '', r[2], r[3], '', true]));
      catatan.push(SISWA_DEMO.length + ' siswa contoh (fiktif) dimasukkan');
    }
    siswa.getRange('B:B').setNumberFormat('@');
    const sek = ss.getSheetByName(SH.sekolah);
    if (sek.getLastRow() === 1) sek.getRange(2, 1, 11, 3).setValues([
      ['nama', ss.getName(), 'Nama sekolah'], ['npsn', '', ''], ['alamat', '', ''], ['kota', '', 'Untuk tanda tangan'], ['telp', '', ''], ['email', '', ''],
      ['dinas', '', 'Baris kop surat'], ['kepala_nama', '', ''], ['kepala_nip', '', ''], ['tahun_ajaran', '2026/2027', ''], ['semester', 'Ganjil', 'Ganjil / Genap']]);
    ss.getSheetByName(SH.hasil).getRange('H:H').setBackground('#fff7d6');
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('KUNCI_ADMIN')) props.setProperty('KUNCI_ADMIN', acak_(20));
    if (!props.getProperty('KUNCI_PENGAWAS')) props.setProperty('KUNCI_PENGAWAS', acak_(12));
    if (!props.getProperty('PEPPER_KARTU')) props.setProperty('PEPPER_KARTU', acakHex_(64));
    ss.getSheetByName(SH.presensi).getRange('A:F').setNumberFormat('@');
    ss.getSheetByName(SH.alat).getRange('A:A').setNumberFormat('@');
    ss.getSheetByName(SH.jadwal).getRange('C:D').setNumberFormat('@');
    if (!props.getProperty('ROTASI_MENIT')) props.setProperty('ROTASI_MENIT', String(ROTASI_MENIT_BAWAAN));
    if (!props.getProperty('FOLDER_ID')) props.setProperty('FOLDER_ID', DriveApp.createFolder('CBT Studio Kontemplasi · ' + ss.getName()).getId());
    if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'rotasiToken')) {
      ScriptApp.newTrigger('rotasiToken').timeBased().everyMinutes(+props.getProperty('ROTASI_MENIT')).create();
    }
    const sheet1 = ss.getSheetByName('Sheet1'); if (sheet1 && sheet1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(sheet1);
    cache_().remove('peserta'); cache_().remove('master');
  } finally { lock.releaseLock(); }
  SpreadsheetApp.getUi().alert('Sistem siap (server v' + VERSI + ').\n' + (catatan.length ? '\n• ' + catatan.join('\n• ') + '\n' : '') +
    '\nLangkah berikutnya:\n1. Dari Studio (admin): Bank Soal & CBT → Server & akun → "Kirim data Studio ke database".\n2. Menu Sekolah → Buat akun guru & staf, lalu Buat PIN orang tua.\n3. Deploy → Manage deployments → Edit → Version: New version (jika kode diperbarui).');
}

function tampilkanKunci() {
  const p = PropertiesService.getScriptProperties();
  SpreadsheetApp.getUi().alert('Kunci server',
    'Kunci ADMIN (darurat/pemasangan, rahasiakan):\n' + p.getProperty('KUNCI_ADMIN') +
    '\n\nKunci PENGAWAS (halaman pengawas tanpa akun):\n' + p.getProperty('KUNCI_PENGAWAS') +
    '\n\nURL web app: salin dari Deploy → Manage deployments (URL berakhiran /exec, tanpa /a/nama-domain/).', SpreadsheetApp.getUi().ButtonSet.OK);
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
  rows_(SH.siswa).forEach(r => {
    if (!r[0] || (r[7] !== '' && !bool_(r[7]))) return;
    const o = { id: String(r[0]).trim(), nisn: String(r[1] || '').trim(), nama: String(r[2]).trim(), kelas: String(r[4]).trim().toUpperCase(), wali: String(r[6] || '') };
    m[o.id.toUpperCase()] = o; if (o.nisn) m[o.nisn] = o;
  });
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
    fileLengkap: String(r[I['File soal lengkap']] || ''), fileMurid: String(r[I['File soal murid']] || ''), guru: r[I['Guru']],
    jenis: String(r[I['Jenis']] || 'formatif'), kodeMapel: String(r[I['Kode mapel']] || ''), elemen: r[I['Elemen CP']] || '', tp: r[I['TP']] || '',
    status: String(r[I['Status']] || 'TERBIT'), pembuat: String(r[I['Pembuat']] || ''), disetujui: String(r[I['Disetujui oleh']] || ''), tampilOrtu: r[I['Tampil ke ortu']] === '' ? true : bool_(r[I['Tampil ke ortu']])
  })).filter(p => p.id);
}
function paketById_(id) { return paketSemua_().find(p => p.id === id) || null; }
function dibukaSekarang_(p, now) { return p.aktif && p.status === 'TERBIT' && (!p.dibuka || now >= p.dibuka) && (!p.ditutup || now <= p.ditutup); }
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
  if (e && e.pathInfo) return keluar_({ ok: true, waktu_server: Math.floor(Date.now() / 1000) });   // alat presensi meminta jam
  return keluar_({ ok: true, aplikasi: 'Studio Kontemplasi CBT', versi: VERSI, sekolah: ss_().getName(), waktu: new Date().toISOString(), waktu_server: Math.floor(Date.now() / 1000) });
}
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e && e.postData && e.postData.contents || '{}'); } catch (err) { return keluar_({ ok: false, pesan: 'Permintaan tidak valid.' }); }
  const rpc = String(e && e.pathInfo || '').match(/rpc\/(catat_tap|lapor_alat)$/);
  if (rpc) { try { return keluar_(rpc[1] === 'catat_tap' ? alatTap_(body) : alatLapor_(body)); } catch (err) { return keluar_({ hasil: 'gangguan', pesan: String(err && err.message || err) }); } }
  try {
    const f = AKSI[body.aksi];
    if (!f) return keluar_({ ok: false, pesan: 'Aksi tidak dikenal.' });
    return keluar_(f(body));
  } catch (err) {
    const msg = String(err && err.message || err);
    if (msg === 'PERLU_LOGIN') return keluar_({ ok: false, perluLogin: true, pesan: 'Sesi berakhir. Silakan masuk lagi.' });
    return keluar_({ ok: false, pesan: msg });
  }
}
function keluar_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const AKSI = {
  ping: () => ({ ok: true, versi: VERSI, sekolah: sekolahKV_().nama || ss_().getName(), waktu: new Date().toISOString() }),
  // murid (CBT)
  masuk: aksiMasuk_, simpan: aksiSimpan_, lapor: aksiLapor_, buka: aksiBuka_, selesai: aksiSelesai_, status: aksiStatus_,
  // akun
  login: aksiLogin_, loginOrtu: aksiLoginOrtu_, saya: aksiSaya_, logout: aksiLogout_, gantiSandi: aksiGantiSandi_,
  // data induk
  dataSekolah: aksiDataSekolah_, kirimDataSekolah: aksiKirimDataSekolah_,
  // guru / wakakur / pengawas
  publikasi: aksiPublikasi_, daftarPaket: aksiDaftarPaket_, paketDetail: aksiPaketDetail_, setujui: aksiSetujui_, aturPaket: aksiAturPaket_,
  tokenBaru: aksiTokenBaru_, monitor: aksiMonitor_, hasil: aksiHasil_,
  // presensi kartu: endpoint dasar /exec untuk ESP32-C3/S3. 
  // Operasi publik alat hanya bisa berhasil bila HMAC alat terdaftar benar.
  // pathInfo /exec/rest/v1/rpc/... tetap diterima untuk kompatibilitas lama.
  catat_tap: alatTap_, lapor_alat: alatLapor_,
  presensi: aksiPresensi_, alatPresensi: aksiAlatPresensi_, kartuPresensi: aksiKartuPresensi_,
  // orang tua
  ortu: aksiOrtu_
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
function polos_(html) { return String(html || '').replace(/<math[\s\S]*?<\/math>/g, '[rumus]').replace(/<img[^>]*>/g, '[gambar]').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }

function gantiToken_(p, now) {
  const I = idx_('PAKET'); const row = bacaBaris_(SH.paket, p.row);
  row[I['Token sebelumnya']] = row[I['Token']]; row[I['Token']] = tokenBaru_(); row[I['Token diganti']] = now;
  tulisBaris_(SH.paket, p.row, row); return row[I['Token']];
}

/* ============================ AKUN & PERAN ============================ */
function hash_(pw, salt) {
  let h = '';
  for (let i = 0; i < 100; i++) h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + h + pw, Utilities.Charset.UTF_8));
  return h;
}
function akun_() {
  const I = idx_('AKUN');
  return rows_(SH.akun).map((r, i) => ({ row: i + 2, username: String(r[I['Username']]).trim(), jenis: String(r[I['Jenis akun']]), ref: String(r[I['Ref']]), hash: String(r[I['Hash']]), salt: String(r[I['Salt']]), wajibGanti: bool_(r[I['Wajib ganti']]), aktif: r[I['Aktif']] === '' || bool_(r[I['Aktif']]) })).filter(a => a.username);
}
function master_() {
  const c = cache_().get('master'); if (c) return JSON.parse(c);
  const guru = rows_(SH.guru).filter(r => r[0] !== '').map(r => ({ kode: String(r[0]), nama: String(r[1]), nip: String(r[2] || ''), gol: String(r[3] || ''), tugas: String(r[4] || ''), peran: String(r[5] || 'guru').split(',').map(x => x.trim().toLowerCase()).filter(Boolean), aktif: r[6] === '' || bool_(r[6]) }));
  const mapel = rows_(SH.mapel).filter(r => r[0]).map(r => ({ id: String(r[0]), nama: String(r[1]), singkat: String(r[2] || ''), jp: +r[3] || 0, cp: String(r[4] || r[0]) }));
  const kelas = rows_(SH.kelas).filter(r => r[0]).map(r => ({ kelas: String(r[0]).toUpperCase(), tingkat: String(r[1] || String(r[0])[0]), wali: String(r[2] || '') }));
  const mengajar = rows_(SH.mengajar).filter(r => r[0] !== '').map(r => ({ kode: String(r[0]), mapel: String(r[1]), kelas: String(r[2]).toUpperCase() }));
  const m = { guru, mapel, kelas, mengajar };
  try { cache_().put('master', JSON.stringify(m), 300); } catch (e) { }
  return m;
}
function profilStaf_(akun) {
  const M = master_(), g = M.guru.find(x => x.kode === akun.ref);
  if (!g) return null;
  const peran = new Set(g.peran);
  const mengajar = M.mengajar.filter(x => x.kode === g.kode);
  if (mengajar.length) peran.add('guru');
  const kelasWali = M.kelas.filter(k => k.wali === g.kode).map(k => k.kelas);
  if (kelasWali.length) peran.add('walikelas');
  const dampingan = rows_(SH.siswa).filter(r => String(r[6]) === g.kode).length;
  if (dampingan) peran.add('guruwali');
  const ajar = {}; mengajar.forEach(x => (ajar[x.mapel] = ajar[x.mapel] || []).push(x.kelas));
  return { jenis: 'staf', username: akun.username, kode: g.kode, nama: g.nama, tugas: g.tugas, peran: [...peran], ajar: Object.entries(ajar).map(([mapel, kelas]) => ({ mapel, kelas: kelas.sort() })), kelasWali, dampingan, wajibGanti: akun.wajibGanti };
}
function profilOrtu_(akun) {
  const ps = peserta_()[String(akun.ref).toUpperCase()]; if (!ps) return null;
  return { jenis: 'ortu', username: akun.username, siswa: ps.id, nama: ps.nama, kelas: ps.kelas, wajibGanti: akun.wajibGanti, peran: ['ortu'] };
}
function bukaSesiLogin_(akun) {
  const token = acak_(40);
  cache_().put('login:' + token, JSON.stringify({ u: akun.username, j: akun.jenis, r: akun.ref }), 21600);
  try { sheet_(SH.akun).getRange(akun.row, idx_('AKUN')['Terakhir masuk'] + 1).setValue(new Date()); } catch (e) { }
  return token;
}
function cekGagal_(key) { const n = +(cache_().get('gagal:' + key) || 0); if (n >= 5) throw new Error('Terlalu banyak percobaan salah. Coba lagi 10 menit lagi.'); return n; }
function catatGagal_(key, n) { cache_().put('gagal:' + key, String(n + 1), 600); }
function aksiLogin_(b) {
  const u = String(b.username || '').trim().toLowerCase(), pw = String(b.password || '');
  if (!u || !pw) return { ok: false, pesan: 'Isi nama pengguna dan kata sandi.' };
  const n = cekGagal_('s:' + u);
  const a = akun_().find(x => x.jenis === 'staf' && x.username.toLowerCase() === u && x.aktif);
  if (!a || hash_(pw, a.salt) !== a.hash) { catatGagal_('s:' + u, n); return { ok: false, pesan: 'Nama pengguna atau kata sandi salah.' }; }
  const prof = profilStaf_(a); if (!prof) return { ok: false, pesan: 'Akun ini tidak tertaut ke data guru yang aktif.' };
  return { ok: true, token: bukaSesiLogin_(a), profil: prof };
}
function aksiLoginOrtu_(b) {
  const nisn = String(b.nisn || '').replace(/\D/g, ''), pin = String(b.pin || '').trim();
  if (!nisn || !pin) return { ok: false, pesan: 'Isi NISN anak dan PIN.' };
  const n = cekGagal_('o:' + nisn);
  const a = akun_().find(x => x.jenis === 'ortu' && x.username === nisn && x.aktif);
  if (!a || hash_(pin, a.salt) !== a.hash) { catatGagal_('o:' + nisn, n); return { ok: false, pesan: 'NISN atau PIN salah. Minta PIN ke wali kelas.' }; }
  const prof = profilOrtu_(a); if (!prof) return { ok: false, pesan: 'Data siswa tidak ditemukan/aktif.' };
  return { ok: true, token: bukaSesiLogin_(a), profil: prof };
}
/* konteks pemanggil: kunci admin, atau token login */
function ctx_(b, wajib) {
  if (b.kunci && kunciCocok_('admin', b.kunci)) return { jenis: 'kunci', username: 'admin-kunci', nama: 'Admin (kunci)', peran: ['admin'], ajar: [], kelasWali: [] };
  if (b.token) {
    const raw = cache_().get('login:' + b.token);
    if (raw) {
      const s = JSON.parse(raw); cache_().put('login:' + b.token, raw, 21600);
      const a = akun_().find(x => x.username === s.u && x.jenis === s.j && x.aktif);
      const p = a && (a.jenis === 'ortu' ? profilOrtu_(a) : profilStaf_(a));
      if (p) return p;
    }
  }
  if (wajib) throw new Error('PERLU_LOGIN');
  return null;
}
const punya_ = (c, ...peran) => !!c && (c.peran.includes('admin') || peran.some(p => c.peran.includes(p)));
function aksiSaya_(b) { const c = ctx_(b, true); return { ok: true, profil: c }; }
function aksiLogout_(b) { if (b.token) cache_().remove('login:' + b.token); return { ok: true }; }
function aksiGantiSandi_(b) {
  const c = ctx_(b, true); if (c.jenis === 'kunci') return { ok: false, pesan: 'Masuk dengan akun dulu.' };
  const a = akun_().find(x => x.username === c.username && x.jenis === c.jenis);
  if (!a || hash_(String(b.lama || ''), a.salt) !== a.hash) return { ok: false, pesan: 'Sandi/PIN lama salah.' };
  const baru = String(b.baru || '');
  if (c.jenis === 'ortu' ? !/^\d{6}$/.test(baru) : baru.length < 8) return { ok: false, pesan: c.jenis === 'ortu' ? 'PIN baru harus 6 angka.' : 'Sandi baru minimal 8 karakter.' };
  return denganKunci_(() => {
    const salt = acak_(16), I = idx_('AKUN'), row = bacaBaris_(SH.akun, a.row);
    row[I['Hash']] = hash_(baru, salt); row[I['Salt']] = salt; row[I['Wajib ganti']] = false;
    tulisBaris_(SH.akun, a.row, row); return { ok: true };
  });
}

/* ---------- menu pembuatan akun ---------- */
function tulisCetak_(nama, header, rows, catatan) {
  const ss = ss_(); let sh = ss.getSheetByName(nama); if (!sh) sh = ss.insertSheet(nama); sh.clear();
  sh.getRange(1, 1).setValue(catatan).setFontWeight('bold').setFontColor('#b42318');
  sh.getRange(3, 1, 1, header.length).setValues([header]).setFontWeight('bold').setBackground('#1f3d8f').setFontColor('#ffffff');
  if (rows.length) sh.getRange(4, 1, rows.length, header.length).setNumberFormat('@').setValues(rows);
  ss.setActiveSheet(sh);
}
function buatAkunGuru() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000); let out = [];
  try {
    const M = master_(), ada = akun_(), dipakai = new Set(ada.map(a => a.username.toLowerCase()));
    const sudah = new Set(ada.filter(a => a.jenis === 'staf').map(a => a.ref));
    M.guru.filter(g => g.aktif && !sudah.has(g.kode)).forEach(g => {
      let u = g.nip.replace(/\D/g, '').length >= 9 ? g.nip.replace(/\D/g, '') : 'guru' + String(g.kode).padStart(2, '0');
      while (dipakai.has(u.toLowerCase())) u += 'x'; dipakai.add(u.toLowerCase());
      const pw = acak_(8, 'abcdefghjkmnpqrstuvwxyz23456789'), salt = acak_(16);
      sheet_(SH.akun).appendRow([u, 'staf', g.kode, hash_(pw, salt), salt, true, true, '']);
      out.push([g.kode, g.nama, u, pw]);
    });
  } finally { lock.releaseLock(); }
  tulisCetak_('CETAK_AKUN', ['Kode', 'Nama', 'Nama pengguna', 'Sandi awal'], out, 'Bagikan ke masing-masing guru, lalu HAPUS sheet ini. Sandi wajib diganti saat masuk pertama.');
  SpreadsheetApp.getUi().alert(out.length + ' akun dibuat. Lihat sheet CETAK_AKUN.');
}
function buatPinOrtu() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000); let out = [];
  try {
    const ada = akun_(), sudah = new Set(ada.filter(a => a.jenis === 'ortu').map(a => a.username));
    const sis = rows_(SH.siswa).filter(r => r[0] && r[1] && (r[7] === '' || bool_(r[7]))).sort((a, b) => String(a[4]).localeCompare(String(b[4])) || (+a[5]) - (+b[5]));
    const add = [];
    sis.forEach(r => {
      const nisn = String(r[1]).replace(/\D/g, ''); if (!nisn || sudah.has(nisn)) return;
      const pin = String(Math.floor(100000 + Math.random() * 900000)), salt = acak_(16);
      add.push([nisn, 'ortu', String(r[0]), hash_(pin, salt), salt, false, true, '']); out.push([r[4], r[5], r[2], nisn, pin]);
    });
    if (add.length) { const s = sheet_(SH.akun); s.getRange(s.getLastRow() + 1, 1, add.length, add[0].length).setValues(add); }
  } finally { lock.releaseLock(); }
  tulisCetak_('CETAK_PIN', ['Kelas', 'No', 'Nama siswa', 'NISN', 'PIN orang tua'], out, 'Cetak/bagikan per kelas lewat wali kelas, lalu HAPUS sheet ini. Orang tua masuk di halaman ortu/ dengan NISN + PIN.');
  SpreadsheetApp.getUi().alert(out.length + ' PIN orang tua dibuat. Lihat sheet CETAK_PIN.');
}
function resetAkunTerpilih() {
  const ui = SpreadsheetApp.getUi(), sh = ss_().getActiveSheet(), r = ss_().getActiveRange().getRow();
  if (sh.getName() !== SH.akun || r < 2) return ui.alert('Pilih satu baris di sheet AKUN dulu.');
  const I = idx_('AKUN'), row = bacaBaris_(SH.akun, r), ortu = row[I['Jenis akun']] === 'ortu';
  const baru = ortu ? String(Math.floor(100000 + Math.random() * 900000)) : acak_(8, 'abcdefghjkmnpqrstuvwxyz23456789'), salt = acak_(16);
  row[I['Hash']] = hash_(baru, salt); row[I['Salt']] = salt; row[I['Wajib ganti']] = !ortu; row[I['Aktif']] = true;
  tulisBaris_(SH.akun, r, row); cache_().remove('gagal:' + (ortu ? 'o:' : 's:') + String(row[0]).toLowerCase());
  ui.alert((ortu ? 'PIN baru' : 'Sandi baru') + ' untuk ' + row[0] + ':\n\n' + baru + '\n\nCatat sekarang; tidak akan ditampilkan lagi.');
}
function isiWaliOtomatis() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000); let nk = 0, ns = 0;
  try {
    const M = master_(); const bukan = new Set(M.guru.filter(g => g.peran.includes('kepsek')).map(g => g.kode));
    const pengajar = k => { const c = {}; M.mengajar.filter(x => x.kelas === k && !bukan.has(x.kode)).forEach(x => c[x.kode] = (c[x.kode] || 0) + 1); return Object.keys(c).sort((a, b) => c[b] - c[a]); };
    const ks = sheet_(SH.kelas), kv = rows_(SH.kelas), dipakai = new Set(kv.map(r => String(r[2])).filter(Boolean));
    kv.forEach((r, i) => { if (r[2] !== '') return; const g = pengajar(String(r[0]).toUpperCase()).find(x => !dipakai.has(x)); if (g) { ks.getRange(i + 2, 3).setValue(g); dipakai.add(g); nk++; } });
    const ss = sheet_(SH.siswa), sv = rows_(SH.siswa), per = {};
    sv.forEach((r, i) => { if (r[6] !== '' || !r[0]) return; const k = String(r[4]).toUpperCase(); const list = per[k] = per[k] || { g: pengajar(k), n: 0 }; if (!list.g.length) return; ss.getRange(i + 2, 7).setValue(list.g[list.n++ % list.g.length]); ns++; });
  } finally { lock.releaseLock(); cache_().remove('master'); cache_().remove('peserta'); }
  SpreadsheetApp.getUi().alert(nk + ' wali kelas dan ' + ns + ' guru wali diisi (dari guru yang mengajar di kelas itu). Silakan ubah sesuai SK pembagian tugas.');
}

/* ============================ DATA SEKOLAH (induk) ============================ */
function tulisTabel_(name, rows) {
  const s = sheet_(name), n = HEAD[name].length, last = s.getLastRow();
  if (last > 1) s.getRange(2, 1, last - 1, n).clearContent();
  if (name === SH.jadwal) s.getRange('C:D').setNumberFormat('@');
  if (rows.length) s.getRange(2, 1, rows.length, n).setValues(rows.map(r => { const x = r.slice(0, n); while (x.length < n) x.push(''); return x.map(v => typeof v === 'string' ? teks_(v) : v); }));
}
function sekolahKV_() { const o = {}; rows_(SH.sekolah).forEach(r => { if (r[0]) o[String(r[0])] = r[1]; }); return o; }
function aksiDataSekolah_(b) {
  const c = ctx_(b, true); if (c.jenis === 'ortu') return { ok: false, pesan: 'Tidak diizinkan.' };
  const M = master_(), K = sekolahKV_();
  const ajar = {}; M.mengajar.forEach(x => { const a = ajar[x.kode] = ajar[x.kode] || {}; (a[x.mapel] = a[x.mapel] || []).push(x.kelas); });
  const jad = [], key = {};
  rows_(SH.jadwal).forEach(r => {
    const k = r[0] + '|' + r[1] + '|' + r[2]; let slot = key[k];
    if (!slot) { slot = key[k] = { hari: String(r[0]), jam: /^\d+$/.test(String(r[1])) ? +r[1] : String(r[1]), mulai: String(r[2]), selesai: String(r[3]), jenis: String(r[4] || 'kbm') }; if (slot.jenis === 'kbm') slot.isi = {}; else slot.label = String(r[8] || ''); jad.push(slot); }
    if (slot.isi && r[5]) slot.isi[String(r[5]).toUpperCase()] = [r[7] === '' ? 0 : +r[7], String(r[6] || '')];
  });
  const hari = [...new Set(jad.map(j => j.hari))];
  return { ok: true, data: {
    sekolah: { nama: K.nama || ss_().getName(), alamat: K.alamat || '', telp: K.telp || '', email: K.email || '', dinas: K.dinas || '', kota: K.kota || '', npsn: K.npsn || '', kepsek: { nama: K.kepala_nama || '', nip: K.kepala_nip || '' } },
    mapel: M.mapel.map(m => ({ id: m.id, nama: m.nama, singkat: m.singkat, jp: m.jp, cp: m.cp })),
    kelas: M.kelas.map(k => k.kelas),
    guru: M.guru.filter(g => g.aktif).map(g => ({ kode: /^\d+$/.test(g.kode) ? +g.kode : g.kode, nama: g.nama, gol: g.gol, tugas: g.tugas, nip: g.nip, ajar: Object.entries(ajar[g.kode] || {}).map(([mapel, kelas]) => ({ mapel, kelas })) })),
    jadwal: jad, hari: hari.length ? hari : undefined,
    events: rows_(SH.kalender).filter(r => r[1]).map(r => ({ id: String(r[0]), mulai: isoTgl_(r[1]), selesai: isoTgl_(r[2] || r[1]), jenis: String(r[3] || 'kegiatan'), ket: String(r[4]), kelas: String(r[5] || '7,8,9').split(',').map(x => +x).filter(Boolean) }))
  } };
}
function isoTgl_(v) { const d = tgl_(v); return d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v); }
function aksiKirimDataSekolah_(b) {
  const c = ctx_(b, true); if (!punya_(c, 'admin')) return { ok: false, pesan: 'Hanya admin yang boleh mengganti data induk.' };
  const d = b.data || {}; if (!d.guru || !d.mapel || !d.kelas) return { ok: false, pesan: 'Data tidak lengkap.' };
  return denganKunci_(() => {
    const lamaG = {}; rows_(SH.guru).forEach(r => lamaG[String(r[0])] = r);
    const peranDefault = g => { const t = String(g.tugas || '').toLowerCase(), p = []; if (/kepala sekolah/.test(t)) p.push('kepsek'); if (/kurikulum/.test(t)) p.push('wakakur'); if (/kesiswaan/.test(t)) p.push('kesiswaan'); if (/operator/.test(t)) p.push('admin'); if ((g.ajar || []).some(a => a.mapel === 'bk')) p.push('bk'); if ((g.ajar || []).length) p.push('guru'); return (p.length ? p : ['guru']).join(','); };
    tulisTabel_(SH.guru, d.guru.map(g => { const o = lamaG[String(g.kode)]; return [String(g.kode), g.nama, o ? o[2] : (g.nip || ''), g.gol || '', g.tugas || '', o && o[5] ? o[5] : peranDefault(g), o && o[6] !== '' ? o[6] : true]; }));
    tulisTabel_(SH.mapel, d.mapel.map(m => [m.id, m.nama, m.singkat || '', m.jpTM || m.jp || '', m.cp || m.id]));
    const lamaK = {}; rows_(SH.kelas).forEach(r => lamaK[String(r[0]).toUpperCase()] = r[2]);
    tulisTabel_(SH.kelas, d.kelas.map(k => [k, String(k).replace(/\D.*$/, ''), lamaK[String(k).toUpperCase()] || '']));
    const mg = []; d.guru.forEach(g => (g.ajar || []).forEach(a => (a.kelas || []).forEach(k => mg.push([String(g.kode), a.mapel, k]))));
    tulisTabel_(SH.mengajar, mg);
    const jd = []; (d.jadwal || []).forEach(s => { if (s.jenis === 'kbm' && s.isi) Object.entries(s.isi).forEach(([k, v]) => jd.push([s.hari, String(s.jam), s.mulai, s.selesai, 'kbm', k, v[1] || '', v[0] || '', ''])); else jd.push([s.hari, String(s.jam || ''), s.mulai, s.selesai, s.jenis || '', '', '', '', s.label || '']); });
    tulisTabel_(SH.jadwal, jd);
    tulisTabel_(SH.kalender, (d.events || []).map(e => [e.id || '', e.mulai, e.selesai, e.jenis || '', e.ket || '', (e.kelas || [7, 8, 9]).join(',')]));
    const sk = d.sekolah || {}, kv = { nama: sk.nama, alamat: sk.alamat, kota: sk.kota, telp: sk.telp, email: sk.email, dinas: sk.dinas, kepala_nama: sk.kepsek && sk.kepsek.nama, kepala_nip: sk.kepsek && sk.kepsek.nip };
    const ssk = sheet_(SH.sekolah), rs = rows_(SH.sekolah);
    Object.entries(kv).forEach(([k, v]) => { if (v == null || v === '') return; const i = rs.findIndex(r => r[0] === k); if (i >= 0) ssk.getRange(i + 2, 2).setValue(teks_(v)); else ssk.appendRow([k, teks_(v), '']); });
    cache_().remove('master');
    return { ok: true, guru: d.guru.length, mengajar: mg.length, jadwal: jd.length, kalender: (d.events || []).length };
  });
}

/* ============================ PORTAL ORANG TUA ============================ */
function aksiOrtu_(b) {
  const c = ctx_(b, true); if (c.jenis !== 'ortu') return { ok: false, pesan: 'Khusus akun orang tua.' };
  const M = master_(), ps = peserta_()[c.siswa.toUpperCase()], K = sekolahKV_();
  const namaGuru = k => (M.guru.find(g => g.kode === String(k)) || {}).nama || '';
  const namaMapel = id => (M.mapel.find(m => m.id === id) || {}).nama || id;
  const kl = M.kelas.find(k => k.kelas === ps.kelas) || {}, tingkat = +String(ps.kelas).charAt(0);
  const jadwal = {};
  rows_(SH.jadwal).forEach(r => {
    const h = String(r[0]); const list = jadwal[h] = jadwal[h] || [];
    if (r[4] === 'kbm' && String(r[5]).toUpperCase() !== ps.kelas) return;
    if (r[4] === 'kbm') list.push({ jam: String(r[1]), mulai: String(r[2]), selesai: String(r[3]), mapel: namaMapel(String(r[6])), guru: namaGuru(r[7]) });
    else list.push({ jam: String(r[1]), mulai: String(r[2]), selesai: String(r[3]), label: String(r[8] || r[4]), jenis: String(r[4]) });
  });
  const kemarin = new Date(Date.now() - 7 * 864e5);
  const agenda = rows_(SH.kalender).filter(r => r[1] && String(r[5] || '7,8,9').split(',').map(Number).includes(tingkat) && tgl_(r[2] || r[1]) >= kemarin)
    .map(r => ({ mulai: isoTgl_(r[1]), selesai: isoTgl_(r[2] || r[1]), jenis: String(r[3]), ket: String(r[4]) })).sort((a, b) => a.mulai.localeCompare(b.mulai)).slice(0, 40);
  const untuk = ['semua', 'ortu', 'kelas:' + ps.kelas.toLowerCase(), 'tingkat:' + tingkat];
  const pengumuman = rows_(SH.pengumuman).filter(r => r[1] && (r[5] === '' || bool_(r[5])) && untuk.includes(String(r[3] || 'semua').toLowerCase().replace(/\s/g, '')))
    .map(r => ({ tanggal: isoTgl_(r[0]), judul: String(r[1]), isi: String(r[2]), oleh: String(r[4] || '') })).sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 20);
  const pk = {}; paketSemua_().forEach(p => pk[p.id] = p);
  const hs = sheet_(SH.hasil), last = hs.getLastRow();
  const nilai = last < 2 ? [] : hs.getRange(2, 1, last - 1, HEAD.HASIL.length).getValues().filter(r => String(r[2]).toUpperCase() === ps.id.toUpperCase() && pk[r[1]] && pk[r[1]].tampilOrtu)
    .map(r => { const p = pk[r[1]]; const menungguUraian = +r[8] > 0 && r[7] === ''; const tot = (+r[6] || 0) + (+r[8] || 0); return { tanggal: isoTgl_(r[0]), judul: p.judul, mapel: p.mapel, jenis: JENIS_UJIAN[p.jenis] || p.jenis, tp: p.tp, nilai: menungguUraian || !tot ? null : Math.round(((+r[5] || 0) + (+r[7] || 0)) / tot * 10000) / 100, nilaiObjektif: +r[6] ? Math.round(r[5] / r[6] * 10000) / 100 : null, menungguUraian }; })
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  return { ok: true, sekolah: K.nama || ss_().getName(), anak: { nama: ps.nama, kelas: ps.kelas, nisn: c.username.replace(/^(\d{3})\d+(\d{2})$/, '$1•••••$2'), waliKelas: namaGuru(kl.wali), guruWali: namaGuru(ps.wali) }, jadwal, agenda, pengumuman, nilai, kehadiran: kehadiranAnak_(ps) };
}

/* ============================ CBT: HAK AKSES ============================ */
function mengajarDi_(c, mapel, kelas) { return (c.ajar || []).some(a => a.mapel === mapel && a.kelas.includes(kelas)); }
function mengajarTingkat_(c, mapel, tingkat) { return (c.ajar || []).some(a => a.mapel === mapel && a.kelas.some(k => k.charAt(0) === String(tingkat))); }
function bolehUbahPaket_(c, p) { return punya_(c, 'wakakur') || (p.pembuat && p.pembuat === c.username && (!SUMATIF_AKHIR.includes(p.jenis) || p.status !== 'TERBIT')); }
function aksiPublikasi_(b) {
  const c = ctx_(b, true); if (c.jenis === 'ortu') return { ok: false, pesan: 'Tidak diizinkan.' };
  const m = b.paket || {}, soal = b.soal || [];
  if (!soal.length) return { ok: false, pesan: 'Paket belum berisi soal.' };
  if (!m.judul || !m.kelas || !m.kelas.length) return { ok: false, pesan: 'Judul dan kelas wajib diisi.' };
  const jenis = JENIS_UJIAN[m.jenis] ? m.jenis : 'formatif', akhir = SUMATIF_AKHIR.includes(jenis), kode = String(m.kodeMapel || '');
  const pemutus = punya_(c, 'wakakur');
  if (!pemutus) {
    if (!kode) return { ok: false, pesan: 'Mapel paket belum dipilih.' };
    if (akhir) { const t = [...new Set(m.kelas.map(k => String(k).charAt(0)))]; if (!t.every(x => mengajarTingkat_(c, kode, x))) return { ok: false, pesan: 'Sumatif akhir hanya bisa disusun guru yang mengampu mapel ini di tingkat tersebut.' }; }
    else { const luar = m.kelas.filter(k => !mengajarDi_(c, kode, String(k).toUpperCase())); if (luar.length) return { ok: false, pesan: 'Anda tidak mengajar mapel ini di kelas ' + luar.join(', ') + '.' }; }
  }
  soal.forEach((q, i) => { if (!q.id) q.id = 'q' + (i + 1); if (!['pg', 'pgk', 'bs', 'isian', 'uraian'].includes(q.jenis)) throw new Error('Jenis soal no ' + (i + 1) + ' tidak dikenal: ' + q.jenis); });
  return denganKunci_(() => {
    const now = new Date();
    const id = String(m.id || ('P' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyMMdd') + '-' + acak_(4, ABJAD_TOKEN)));
    const lama = paketById_(id);
    if (lama && !bolehUbahPaket_(c, lama)) return { ok: false, pesan: lama.status === 'TERBIT' && SUMATIF_AKHIR.includes(lama.jenis) ? 'Sumatif ini sudah diterbitkan wakakur; perubahan lewat wakakur.' : 'Paket ini milik guru lain.' };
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
    const status = akhir && !pemutus ? 'DIAJUKAN' : 'TERBIT';
    row[I['ID paket']] = id; row[I['Judul']] = teks_(m.judul); row[I['Mapel']] = teks_(m.mapel || ''); row[I['Kelas']] = m.kelas.join(',');
    row[I['Durasi (menit)']] = +m.durasi || 60; row[I['Dibuka']] = tgl_(m.dibuka) || now; row[I['Ditutup']] = tgl_(m.ditutup) || new Date(now.getTime() + 7 * 864e5);
    row[I['Acak soal']] = !!m.acakSoal; row[I['Acak opsi']] = !!m.acakOpsi; row[I['Maks. pelanggaran']] = m.maksPelanggaran == null ? 3 : +m.maksPelanggaran;
    row[I['Tampilkan nilai']] = !!m.tampilkanNilai; row[I['Aktif']] = status === 'TERBIT' && m.aktif !== false;
    if (!row[I['Token']]) { row[I['Token']] = tokenBaru_(); row[I['Token diganti']] = now; }
    row[I['Jumlah soal']] = soal.length; row[I['Maks. objektif']] = maksObj; row[I['Maks. uraian']] = maksUr;
    row[I['File soal lengkap']] = fl; row[I['File soal murid']] = fm; row[I['Diperbarui']] = now; row[I['Guru']] = teks_(m.guru || c.nama || '');
    row[I['Jenis']] = jenis; row[I['Kode mapel']] = kode; row[I['Elemen CP']] = teks_(m.elemen || ''); row[I['TP']] = teks_(m.tp || '');
    row[I['Status']] = status; if (!lama || !row[I['Pembuat']]) row[I['Pembuat']] = c.username; row[I['Disetujui oleh']] = status === 'TERBIT' && akhir ? c.username : row[I['Disetujui oleh']] || '';
    row[I['Tampil ke ortu']] = m.tampilOrtu !== false;
    if (lama) tulisBaris_(SH.paket, lama.row, row); else sheet_(SH.paket).appendRow(row);
    const ssoal = sheet_(SH.soal); const ada = rows_(SH.soal);
    for (let i = ada.length - 1; i >= 0; i--) if (String(ada[i][0]) === id) ssoal.deleteRow(i + 2);
    const ring = soal.map((q, i) => [id, i + 1, q.id, q.jenis, +q.skor || 1, teks_(Array.isArray(q.kunci) ? q.kunci.join(q.jenis === 'isian' ? ' | ' : ',') : (q.kunci || '')), teks_(polos_(q.teks).slice(0, 300))]);
    if (ring.length) ssoal.getRange(ssoal.getLastRow() + 1, 1, ring.length, ring[0].length).setValues(ring);
    log_('', c.username, '', id, status === 'DIAJUKAN' ? 'paket diajukan' : 'paket terbit', JENIS_UJIAN[jenis]);
    return { ok: true, id: id, token: row[I['Token']], status, jumlah: soal.length, maksObj, maksUr };
  });
}
function ringkasServer_(p, now, sesi) {
  const cnt = { aktif: 0, terkunci: 0, selesai: 0 }; sesi.forEach(r => { if (r[1] !== p.id) return; cnt[r[5] === 'SELESAI' ? 'selesai' : r[5] === 'TERKUNCI' ? 'terkunci' : 'aktif']++; });
  return { id: p.id, judul: p.judul, mapel: p.mapel, kodeMapel: p.kodeMapel, kelas: p.kelas, durasi: p.durasi, dibuka: p.dibuka, ditutup: p.ditutup, aktif: p.aktif, dibukaSekarang: dibukaSekarang_(p, now), token: p.status === 'TERBIT' ? p.token : '', jumlah: p.jumlah, sesi: cnt,
    jenis: p.jenis, jenisLabel: JENIS_UJIAN[p.jenis] || p.jenis, elemen: p.elemen, tp: p.tp, status: p.status, pembuat: p.pembuat, guru: p.guru, disetujui: p.disetujui };
}
function paketTerlihat_(c, p) {
  if (punya_(c, 'wakakur', 'kepsek')) return true;
  if (p.pembuat === c.username) return true;
  return SUMATIF_AKHIR.includes(p.jenis) && p.kelas.some(k => mengajarTingkat_(c, p.kodeMapel, k.charAt(0)));
}
function aksiDaftarPaket_(b) {
  const c = ctx_(b, true); if (c.jenis === 'ortu') return { ok: false, pesan: 'Tidak diizinkan.' };
  const now = new Date(), sesi = rows_(SH.sesi);
  return { ok: true, paket: paketSemua_().filter(p => paketTerlihat_(c, p)).map(p => ringkasServer_(p, now, sesi)) };
}
function aksiPaketDetail_(b) {
  const c = ctx_(b, true); const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' };
  if (c.jenis === 'ortu' || !paketTerlihat_(c, p)) return { ok: false, pesan: 'Tidak diizinkan.' };
  return { ok: true, paket: ringkasServer_(p, new Date(), []), soal: soalLengkap_(p).soal };
}
function aksiSetujui_(b) {
  const c = ctx_(b, true); if (!punya_(c, 'wakakur')) return { ok: false, pesan: 'Hanya wakakur/admin yang menerbitkan sumatif akhir.' };
  return denganKunci_(() => {
    const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' };
    const I = idx_('PAKET'), row = bacaBaris_(SH.paket, p.row);
    if (b.tolak) { row[I['Status']] = 'DIKEMBALIKAN'; row[I['Aktif']] = false; tulisBaris_(SH.paket, p.row, row); log_('', c.username, '', p.id, 'paket dikembalikan', String(b.catatan || '')); return { ok: true, status: 'DIKEMBALIKAN' }; }
    row[I['Status']] = 'TERBIT'; row[I['Aktif']] = true; row[I['Disetujui oleh']] = c.username;
    if (b.dibuka) row[I['Dibuka']] = tgl_(b.dibuka); if (b.ditutup) row[I['Ditutup']] = tgl_(b.ditutup); if (b.durasi) row[I['Durasi (menit)']] = +b.durasi;
    tulisBaris_(SH.paket, p.row, row); log_('', c.username, '', p.id, 'paket disetujui & terbit', '');
    return { ok: true, status: 'TERBIT', token: row[I['Token']] };
  });
}
function aksiAturPaket_(b) {
  const c = ctx_(b, true);
  return denganKunci_(() => {
    const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' };
    if (!bolehUbahPaket_(c, p)) return { ok: false, pesan: 'Tidak diizinkan mengubah paket ini.' };
    const I = idx_('PAKET'); const row = bacaBaris_(SH.paket, p.row);
    if (b.aktif != null) { if (b.aktif && p.status !== 'TERBIT') return { ok: false, pesan: 'Paket belum disetujui/terbit.' }; row[I['Aktif']] = !!b.aktif; }
    if (b.dibuka) row[I['Dibuka']] = tgl_(b.dibuka);
    if (b.ditutup) row[I['Ditutup']] = tgl_(b.ditutup);
    if (b.durasi) row[I['Durasi (menit)']] = +b.durasi;
    if (b.tampilOrtu != null) row[I['Tampil ke ortu']] = !!b.tampilOrtu;
    tulisBaris_(SH.paket, p.row, row);
    return { ok: true };
  });
}
function staf_(b) { if (kunciCocok_('pengawas', b.kunci)) return { peran: ['pengawas'] }; const c = ctx_(b, false); return c && c.jenis !== 'ortu' ? c : null; }
function aksiTokenBaru_(b) {
  if (!staf_(b)) return { ok: false, pesan: 'Kunci/akun tidak sah.' };
  return denganKunci_(() => { const p = paketById_(b.id); if (!p) return { ok: false, pesan: 'Paket tidak ditemukan.' }; return { ok: true, token: gantiToken_(p, new Date()) }; });
}
function aksiMonitor_(b) {
  if (!staf_(b)) return { ok: false, pesan: 'Kunci pengawas atau akun guru diperlukan.' };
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
  const c = ctx_(b, true); if (c.jenis === 'ortu') return { ok: false, pesan: 'Tidak diizinkan.' };
  const s = sheet_(SH.hasil), last = s.getLastRow(); if (last < 2) return { ok: true, hasil: [] };
  const pk = {}; paketSemua_().forEach(p => pk[p.id] = p);
  const semua = punya_(c, 'wakakur', 'kepsek');
  const ps = peserta_();
  const boleh = r => { const p = pk[r[1]]; if (!p) return semua; if (semua || p.pembuat === c.username) return true; const kls = String(r[4]).toUpperCase(); if ((c.kelasWali || []).includes(kls)) return true; const sw = ps[String(r[2]).toUpperCase()]; if (sw && sw.wali === c.kode) return true; return mengajarDi_(c, p.kodeMapel, kls); };
  const vals = s.getRange(2, 1, last - 1, HEAD.HASIL.length).getValues();
  return { ok: true, hasil: vals.filter(r => (!b.id || r[1] === b.id) && boleh(r)).map(r => ({ waktu: r[0], paket: r[1], id: r[2], nama: r[3], kelas: r[4], obj: r[5], maksObj: r[6], uraian: r[7], maksUr: r[8], nilai: r[9], benar: r[10], salah: r[11], kosong: r[12], pelanggaran: r[13], rinci: r[14] })) };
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

/* ============================ PRESENSI KARTU (MIFARE) ============================
 * Alat: ESP32-C3/S3 + RC522 (firmware Cikaracak Hadir, TIDAK disertakan di repo ini).
 * Alat tidak punya akun. Setiap permintaan ditandatangani dengan kunci alat (32 byte):
 *   catat_tap : tanda = hex(HMAC-SHA256(kunci, alat \n waktu \n nonce \n UID \n offline(1|0)))
 *   lapor_alat: tanda = hex(HMAC-SHA256(kunci, alat \n waktu \n versi \n antrean))
 * Untuk koneksi tanpa login Google, gunakan POST tepat ke <URL /exec> dengan
 *   { aksi: "catat_tap", p_alat, p_waktu, p_nonce, p_uid, p_offline, p_tanda }
 *   { aksi: "lapor_alat", p_alat, p_waktu, p_versi, p_antrean, p_tanda }
 * Request ke /exec/rest/v1/rpc/... tetap diterima sebagai fallback firmware lama,
 * tetapi jalur pathInfo dapat tertolak sebelum doPost pada deployment tertentu.
 * UID kartu tidak pernah disimpan: KARTU berisi sidik = HMAC-SHA256(UID, pepper rahasia).
 * Kunci alat & pepper ada di Script Properties (tidak terlihat oleh orang yang membuka spreadsheet).
 * Tidak ada tap = "belum tercatat", BUKAN Alpa. S/I/A diisi wali kelas/kesiswaan/piket beserta alasan.
 */
const STATUS_PRESENSI = { H: 'Hadir', T: 'Hadir (terlambat)', S: 'Sakit', I: 'Izin', A: 'Alpa', D: 'Dispensasi', '-': 'Belum tercatat' };
const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function acakHex_(n) { let s = ''; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ''); return s.slice(0, n).toLowerCase(); }
function hexKeBytes_(h) { const a = []; for (let i = 0; i < h.length; i += 2) { const v = parseInt(h.substr(i, 2), 16); a.push(v > 127 ? v - 256 : v); } return a; }
function bytesKeHex_(b) { return b.map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join(''); }
function hmacHex_(kunciHex, pesan) { return bytesKeHex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(pesan).getBytes(), hexKeBytes_(kunciHex))); }
function sidikKartu_(uid) {
  const p = PropertiesService.getScriptProperties(); let pep = p.getProperty('PEPPER_KARTU');
  if (!pep) { pep = acakHex_(64); p.setProperty('PEPPER_KARTU', pep); }
  return hmacHex_(pep, String(uid).toUpperCase());
}
function zona_() { return Session.getScriptTimeZone() || 'Asia/Jakarta'; }
function tglIso_(d) { return Utilities.formatDate(d, zona_(), 'yyyy-MM-dd'); }
function jamMenit_(d) { const t = Utilities.formatDate(d, zona_(), 'HH:mm').split(':'); return +t[0] * 60 + +t[1]; }
function fmtMenit_(m) { return m == null || m === '' ? '' : String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
/* "06.20", "6:20", 6.2 (angka hasil konversi Sheets), atau Date (sel waktu) → menit */
function keMenit_(v) {
  if (v === '' || v == null) return null;
  if (v instanceof Date) return jamMenit_(v);
  if (typeof v === 'number') { const h = Math.floor(v); return h * 60 + Math.round((v - h) * 100); }
  const m = String(v).trim().match(/^(\d{1,2})[.:](\d{2})/); return m ? +m[1] * 60 + +m[2] : null;
}
function hariDari_(iso) { return HARI_ID[new Date(iso + 'T12:00:00Z').getUTCDay()]; }
function tambahHari_(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/* Aturan jam: SEKOLAH (presensi_masuk, presensi_pulang, presensi_pulang_jumat, presensi_toleransi, presensi_hari)
   bila diisi; bila tidak, diturunkan dari JADWAL (kegiatan pertama = masuk, terakhir = pulang). */
function aturanPresensi_() {
  const c = cache_().get('aturanPresensi'); if (c) return JSON.parse(c);
  const K = sekolahKV_(), hari = {};
  rows_(SH.jadwal).forEach(r => {
    const h = String(r[0]).trim(); if (!h) return;
    const a = keMenit_(r[2]), b = keMenit_(r[3]); const o = hari[h] = hari[h] || { masuk: null, pulang: null };
    if (a != null && (o.masuk == null || a < o.masuk)) o.masuk = a;
    if (b != null && (o.pulang == null || b > o.pulang)) o.pulang = b;
  });
  const daftar = K.presensi_hari ? String(K.presensi_hari).split(',').map(x => x.trim()).filter(Boolean) : Object.keys(hari).length ? Object.keys(hari) : ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
  const out = { toleransi: +K.presensi_toleransi || 0, hari: {} };
  daftar.forEach(h => {
    const j = hari[h] || {};
    out.hari[h] = { masuk: keMenit_(K.presensi_masuk) ?? j.masuk ?? 420, pulang: keMenit_(K['presensi_pulang_' + h.toLowerCase()]) ?? keMenit_(K.presensi_pulang) ?? j.pulang ?? 840 };
  });
  const libur = rows_(SH.kalender).filter(r => r[1] && /libur/i.test(String(r[3]))).map(r => ({ mulai: isoTgl_(r[1]), selesai: isoTgl_(r[2] || r[1]), ket: String(r[4] || ''), tingkat: String(r[5] || '7,8,9').split(',').map(x => x.trim()) }));
  out.libur = libur;
  try { cache_().put('aturanPresensi', JSON.stringify(out), 600); } catch (e) { }
  return out;
}
/* null bila bukan hari sekolah untuk tingkat itu; selain itu {masuk, pulang, toleransi} */
function hariSekolah_(iso, tingkat, A) {
  A = A || aturanPresensi_();
  const j = A.hari[hariDari_(iso)]; if (!j) return null;
  const lib = A.libur.find(l => iso >= l.mulai && iso <= l.selesai && (!tingkat || l.tingkat.includes(String(tingkat))));
  if (lib) return null;
  return { masuk: j.masuk, pulang: j.pulang, toleransi: A.toleransi };
}
function siswaSemua_() {
  return rows_(SH.siswa).filter(r => r[0] && (r[7] === '' || bool_(r[7]))).map(r => ({ id: String(r[0]).trim(), nisn: String(r[1] || ''), nama: String(r[2]).trim(), lp: String(r[3] || ''), kelas: String(r[4]).trim().toUpperCase(), absen: +r[5] || 0, wali: String(r[6] || '') }));
}
function kartuAktif_(baris) {
  return (baris || rows_(SH.kartu)).map((r, i) => ({ row: i + 2, sidik: String(r[0]), siswa: String(r[1]), aktif: bool_(r[2]), at: r[3] })).filter(k => k.sidik && k.aktif);
}
function presensiBaca_(filter) {
  const I = idx_('PRESENSI');
  return rows_(SH.presensi).map((r, i) => ({ row: i + 2, kunci: String(r[0]), tanggal: r[I['Tanggal']] instanceof Date ? isoTgl_(r[I['Tanggal']]) : String(r[I['Tanggal']]), siswa: String(r[I['ID siswa']]), kelas: String(r[I['Kelas']]),
    masuk: keMenit_(r[I['Masuk']]), pulang: keMenit_(r[I['Pulang']]), terlambat: +r[I['Terlambat (menit)']] || 0, status: String(r[I['Status']] || ''), alasan: String(r[I['Alasan']] || ''), oleh: String(r[I['Diubah oleh']] || '') }))
    .filter(p => p.kunci && (!filter || filter(p)));
}
function tulisPresensi_(p) {
  const row = [p.tanggal + '|' + p.siswa, p.tanggal, p.siswa, p.kelas, fmtMenit_(p.masuk), fmtMenit_(p.pulang), p.terlambat || 0, p.status || '', teks_(p.alasan || ''), p.oleh || '', new Date()];
  if (p.row) tulisBaris_(SH.presensi, p.row, row); else p.row = tambahBaris_(SH.presensi, row);
  return p;
}
function cariPresensi_(tanggal, siswa) {
  const r = cariBaris_(SH.presensi, tanggal + '|' + siswa); if (!r) return null;
  const x = bacaBaris_(SH.presensi, r);
  return { row: r, tanggal, siswa, kelas: String(x[3]), masuk: keMenit_(x[4]), pulang: keMenit_(x[5]), terlambat: +x[6] || 0, status: String(x[7] || ''), alasan: String(x[8] || ''), oleh: String(x[9] || '') };
}
/* status satu hari: S/I/A/D manual menang; lalu tap (H/T); selain itu "-" */
function statusHari_(p) {
  if (!p) return '-';
  if (p.status && p.status !== 'H') return p.status;
  if (p.masuk != null || p.pulang != null) return p.terlambat > 0 ? 'T' : 'H';
  return p.status === 'H' ? 'H' : '-';
}
function namaPanggil_(nama) { return String(nama).split(/\s+/)[0].replace(/[^\x20-\x7E]/g, '').slice(0, 20); }

/* ---------- dipanggil ALAT ---------- */
function alatSah_(id, pesan, tanda) {
  if (!/^[0-9a-f]{64}$/.test(String(tanda || ''))) return null;
  const k = PropertiesService.getScriptProperties().getProperty('ALAT:' + id); if (!k) return null;
  if (hmacHex_(k, pesan) !== tanda) return null;
  const r = cariBaris_(SH.alat, id); if (!r) return null;
  const x = bacaBaris_(SH.alat, r);
  return { row: r, id, nama: String(x[1]), titik: String(x[2]), aktif: x[3] === '' || bool_(x[3]) };
}
function alatTap_(b) {
  const alat = String(b.p_alat || ''), uid = String(b.p_uid || '').toUpperCase(), nonce = String(b.p_nonce || ''), w = Number(b.p_waktu), off = b.p_offline;
  if (!/^[A-Z0-9]{8}$/.test(alat) || !/^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/.test(uid) || !/^[A-Za-z0-9]{8,32}$/.test(nonce) || !(w >= 0) || typeof off !== 'boolean')
    return { hasil: 'format_salah' };
  const a = alatSah_(alat, alat + '\n' + b.p_waktu + '\n' + nonce + '\n' + uid + '\n' + (off ? '1' : '0'), String(b.p_tanda || ''));
  if (!a) return { hasil: 'tanda_salah' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { hasil: 'sibuk' };   // alat menyimpan ke antrean dan mengirim ulang nanti
  try { return catatTap_(a, uid, w, nonce, off); } finally { lock.releaseLock(); }
}
function catatTap_(a, uid, w, nonce, off) {
  const kTap = a.id + ':' + nonce, ck = 'tap:' + kTap;
  const lama = cache_().get(ck); if (lama) return Object.assign(JSON.parse(lama), { ulang: true });
  const ts = sheet_(SH.tap), last = ts.getLastRow();
  // Cari nonce di kolom kunci saja. Ambil jawaban lama hanya saat replay.
  if (last > 1) {
    const n = Math.min(3000, last - 1), awal = last - n + 1;
    const kolom = ts.getRange(awal, 1, n, 1);
    let baris = 0;
    if (n > 100 && typeof kolom.createTextFinder === 'function') {
      const hit = kolom.createTextFinder(kTap).matchEntireCell(true).matchCase(true).useRegularExpression(false).findNext();
      if (hit) baris = hit.getRow();
    } else {
      const keys = kolom.getValues();
      for (let i = keys.length-1; i >= 0; --i) if (String(keys[i][0]) === kTap) { baris = awal+i; break; }
    }
    if (baris) {
      const lamaJson = ts.getRange(baris, 8, 1, 1).getValues()[0][0];
      try { return Object.assign(JSON.parse(lamaJson), { ulang: true }); }
      catch (e) { return { hasil: 'sudah', ulang: true }; }
    }
  }
  const now = new Date(); let waktu = w === 0 ? now : new Date(w * 1000);
  let hasil, siswa = null, telat = 0;
  if (!a.aktif) hasil = 'nonaktif';
  else if (waktu > new Date(now.getTime() + 5 * 6e4)) hasil = 'waktu_salah';
  else if (waktu < new Date(now.getTime() - 7 * 864e5)) hasil = 'kedaluwarsa';
  else {
    if (!off && waktu < new Date(now.getTime() - 10 * 6e4)) waktu = now;   // alat mengaku online tapi jamnya tertinggal
    const tgl = tglIso_(waktu), jam = jamMenit_(waktu), sidik = sidikKartu_(uid);
    const daftar = !off && cache_().get('daftar:' + a.id);
    const cariSiswa = id => siswaSemua_().find(s => s.id === id) || null;
    if (daftar) {
      const d = JSON.parse(daftar); siswa = cariSiswa(d.siswa);
      const barisKartu = rows_(SH.kartu);
      const ks = kartuAktif_(barisKartu);
      if (ks.some(k => k.sidik === sidik && k.siswa !== d.siswa)) hasil = 'kartu_terpakai';
      else if (!siswa) hasil = 'tidak_dikenal';
      else { pasangKartu_(sidik, siswa.id, d.oleh, 'alat ' + a.id, barisKartu); hasil = 'terdaftar'; log_('', siswa.id, siswa.kelas, '', 'kartu_daftar', { alat: a.id, oleh: d.oleh }); }
      cache_().put('daftarHasil:' + a.id, JSON.stringify({ siswa: d.siswa, hasil, oleh: d.oleh, kelas: d.kelas, sesi: d.sesi }), 300); cache_().remove('daftar:' + a.id);
    } else {
      const k = kartuAktif_().find(x => x.sidik === sidik); siswa = k && cariSiswa(k.siswa);
      if (!siswa) hasil = 'tidak_dikenal';
      else {
        const j = hariSekolah_(tgl, siswa.kelas.charAt(0));
        if (!j) hasil = 'libur';
        else {
          const p = cariPresensi_(tgl, siswa.id) || { tanggal: tgl, siswa: siswa.id, kelas: siswa.kelas, masuk: null, pulang: null, terlambat: 0, status: '', alasan: '', oleh: '' };
          const t = jam > j.masuk + j.toleransi ? jam - j.masuk : 0;
          const terakhir = Math.max(p.masuk == null ? -1 : p.masuk, p.pulang == null ? -1 : p.pulang);
          if (terakhir < 0) {
            if (jam < j.pulang) { p.masuk = jam; p.terlambat = t; hasil = t > 0 ? 'terlambat' : 'hadir'; telat = t; }
            else { p.pulang = jam; hasil = 'pulang'; }
          } else if (Math.abs(jam - terakhir) < 30) hasil = 'sudah';
          else if (p.masuk != null && jam < p.masuk) {   // tap lama dari antrean offline datang belakangan
            if (p.pulang == null) p.pulang = p.masuk;
            p.masuk = jam; p.terlambat = t; hasil = t > 0 ? 'terlambat' : 'hadir'; telat = t;
          } else { p.pulang = Math.max(p.pulang == null ? jam : p.pulang, jam); hasil = jam >= j.pulang ? 'pulang' : 'pulang_awal'; }
          if (hasil !== 'sudah') { p.oleh = p.oleh || 'alat ' + a.id; tulisPresensi_(p); }
        }
      }
    }
  }
  const balas = { hasil, jam: Utilities.formatDate(waktu, zona_(), 'HH:mm') };
  if (siswa) balas.nama = namaPanggil_(siswa.nama);
  if (hasil === 'terlambat') balas.terlambat_menit = telat;
  ts.appendRow([kTap, waktu, now, a.id, off, siswa ? siswa.id : '', hasil, JSON.stringify(balas)]);
  sheet_(SH.alat).getRange(a.row, 7).setValue(now);
  cache_().put(ck, JSON.stringify(balas), 21600);
  return balas;
}
function pasangKartu_(sidik, siswaId, oleh, cara, baris) {
  const s = sheet_(SH.kartu);
  (baris || rows_(SH.kartu)).forEach((r, i) => { if (bool_(r[2]) && (String(r[1]) === siswaId || String(r[0]) === sidik)) s.getRange(i + 2, 3).setValue(false); });
  s.appendRow([sidik, siswaId, true, new Date(), oleh || '', cara || '']);
}
function alatLapor_(b) {
  const alat = String(b.p_alat || ''), w = Number(b.p_waktu), versi = String(b.p_versi || ''), ant = Number(b.p_antrean);
  if (!/^[A-Z0-9]{8}$/.test(alat) || !(w >= 0) || !/^[0-9A-Za-z._-]{1,20}$/.test(versi) || !(ant >= 0)) return { hasil: 'format_salah' };
  const a = alatSah_(alat, alat + '\n' + b.p_waktu + '\n' + versi + '\n' + b.p_antrean, String(b.p_tanda || ''));
  if (!a) return { hasil: 'tanda_salah' };
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - w) > 300) return { hasil: 'waktu_salah', waktu_server: now };
  sheet_(SH.alat).getRange(a.row, 5, 1, 3).setValues([[teks_(versi), ant, new Date()]]);
  return { hasil: a.aktif ? 'ok' : 'nonaktif', waktu_server: now, alat: a.nama, sekolah: String(sekolahKV_().nama || ss_().getName()).slice(0, 40) };
}

/* ---------- hak akses presensi ---------- */
const LIHAT_SEMUA = ['kepsek', 'wakakur', 'kesiswaan', 'piket', 'bk'];
function hakPresensi_(c) {
  const semua = punya_(c, ...LIHAT_SEMUA), kelasAll = master_().kelas.map(k => k.kelas);
  const ajar = [...new Set((c.ajar || []).flatMap(a => a.kelas))];
  const lihat = semua ? kelasAll : [...new Set([...(c.kelasWali || []), ...ajar])].filter(k => kelasAll.includes(k)).sort();
  const ubah = punya_(c, 'kesiswaan', 'piket') ? kelasAll : (c.kelasWali || []).slice();
  const kartu = punya_(c, 'kesiswaan') ? kelasAll : (c.kelasWali || []).slice();
  return { lihat, ubah, kartu, alat: punya_(c, 'kesiswaan'), monitorTap: punya_(c, 'piket', 'kesiswaan', 'kepsek', 'wakakur'), dampingan: (c.dampingan || 0) > 0 };
}
function wajibStaf_(b) { const c = ctx_(b, true); if (c.jenis === 'ortu') throw new Error('Tidak diizinkan.'); return c; }
function sekarangIso_() { return tglIso_(new Date()); }

function aksiPresensi_(b) {
  const c = wajibStaf_(b), H = hakPresensi_(c), op = b.op || 'harian';
  if (op === 'hak') {
    if (H.kartu.length) {
      H.jumlahKartuKelas = Object.fromEntries(H.kartu.map(k => [k, 0]));
      siswaSemua_().forEach(s => { if (H.kartu.includes(s.kelas)) H.jumlahKartuKelas[s.kelas]++; });
    }
    return { ok: true, hak: H, status: STATUS_PRESENSI, hariIni: sekarangIso_() };
  }
  if (op === 'daftarKartu') {
    const kelas = String(b.kelas || '').toUpperCase();
    if (!H.kartu.includes(kelas)) return { ok: false, pesan: 'Kelas tidak diizinkan.' };
    const aktif = new Set(kartuAktif_().map(k => k.siswa));
    const siswa = siswaSemua_().filter(s => s.kelas === kelas)
      .sort((x,y) => x.absen-y.absen || x.nama.localeCompare(y.nama))
      .map(s => ({ id:s.id, nama:s.nama, absen:s.absen, kelas, kartu:aktif.has(s.id) }));
    return { ok:true, siswa };
  }
  if (op === 'pantauTap') {
    // Hanya peran pemantau sekolah (admin termasuk lewat punya_). Jangan kirim
    // UID, sidik kartu, nonce, kunci alat, NISN, atau isi JSON internal alat.
    if (!H.monitorTap) return { ok: false, pesan: 'Hanya petugas piket, kesiswaan, wakakur atau kepala sekolah.' };
    const sheet = sheet_(SH.tap), last = sheet.getLastRow();
    const awal = Math.max(2, last - 119), n = Math.max(0, last - awal + 1);
    const values = n ? sheet.getRange(awal, 1, n, 8).getValues() : [];
    const allowed = new Set(['hadir', 'terlambat', 'pulang', 'pulang_awal']);
    const names = Object.fromEntries(siswaSemua_().map(s => [s.id, { nama: s.nama, kelas: s.kelas }]));
    const tanggal = sekarangIso_(), hasil = [];
    for (let i = values.length - 1; i >= 0 && hasil.length < 20; i--) {
      const row = values[i], status = String(row[6] || ''), sid = String(row[5] || '');
      if (!allowed.has(status) || !names[sid]) continue;
      const w = row[1] instanceof Date ? row[1] : new Date(row[1]);
      if (!Number.isFinite(w.getTime()) || tglIso_(w) !== tanggal) continue;
      hasil.push({ urut: awal + i, nama: names[sid].nama, kelas: names[sid].kelas,
        jam: Utilities.formatDate(w, zona_(), 'HH:mm'), hasil: status,
        alat: String(row[3] || '').slice(0, 8), tertunda: bool_(row[4]) });
    }
    return { ok: true, tanggal, terbaru: hasil, server: new Date().toISOString() };
  }
  if (op === 'harian') {
    const tgl = /^\d{4}-\d{2}-\d{2}$/.test(b.tanggal || '') ? b.tanggal : sekarangIso_();
    let siswa;
    if (b.kelas === '@dampingan') siswa = siswaSemua_().filter(s => s.wali === c.kode);
    else { const k = String(b.kelas || '').toUpperCase(); if (!H.lihat.includes(k)) return { ok: false, pesan: 'Anda tidak berhak melihat presensi kelas ' + k + '.' }; siswa = siswaSemua_().filter(s => s.kelas === k); }
    siswa.sort((x, y) => x.kelas.localeCompare(y.kelas) || x.absen - y.absen || x.nama.localeCompare(y.nama));
    const ids = new Set(siswa.map(s => s.id)), pr = {}; presensiBaca_(p => p.tanggal === tgl && ids.has(p.siswa)).forEach(p => pr[p.siswa] = p);
    const kartu = new Set(kartuAktif_().map(k => k.siswa)), A = aturanPresensi_();
    const ringkas = { H: 0, T: 0, S: 0, I: 0, A: 0, D: 0, '-': 0 };
    const list = siswa.map(s => { const p = pr[s.id], st = statusHari_(p); ringkas[st]++; return { id: s.id, nama: s.nama, kelas: s.kelas, absen: s.absen, lp: s.lp, kartu: kartu.has(s.id), masuk: p ? fmtMenit_(p.masuk) : '', pulang: p ? fmtMenit_(p.pulang) : '', terlambat: p ? p.terlambat : 0, status: st, alasan: p ? p.alasan : '', oleh: p ? p.oleh : '', bolehUbah: H.ubah.includes(s.kelas) }; });
    const tk = siswa[0] ? siswa[0].kelas.charAt(0) : (String(b.kelas || '').charAt(0) || '');
    return { ok: true, tanggal: tgl, hari: hariDari_(tgl), sekolah: !!hariSekolah_(tgl, tk, A), aturan: A.hari[hariDari_(tgl)] ? { masuk: fmtMenit_(A.hari[hariDari_(tgl)].masuk), pulang: fmtMenit_(A.hari[hariDari_(tgl)].pulang), toleransi: A.toleransi } : null, ringkas, siswa: list };
  }
  if (op === 'ubah') {
    const tgl = String(b.tanggal || ''), st = String(b.status || '').toUpperCase(), alasan = String(b.alasan || '').slice(0, 200);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || tgl > sekarangIso_()) return { ok: false, pesan: 'Tanggal tidak valid.' };
    if (!['', 'H', 'S', 'I', 'A', 'D'].includes(st)) return { ok: false, pesan: 'Status tidak dikenal.' };
    if (['S', 'I', 'D'].includes(st) && !alasan.trim()) return { ok: false, pesan: 'Tulis alasan/keterangan untuk Sakit, Izin, atau Dispensasi.' };
    const s = siswaSemua_().find(x => x.id === String(b.siswa)); if (!s) return { ok: false, pesan: 'Siswa tidak ditemukan.' };
    if (!H.ubah.includes(s.kelas)) return { ok: false, pesan: 'Hanya wali kelas ' + s.kelas + ', kesiswaan, atau piket yang boleh mengubah.' };
    return denganKunci_(() => {
      const p = cariPresensi_(tgl, s.id) || { tanggal: tgl, siswa: s.id, kelas: s.kelas, masuk: null, pulang: null, terlambat: 0 };
      const sebelum = statusHari_(p);
      p.status = st; p.alasan = alasan; p.oleh = c.username; tulisPresensi_(p);
      log_('', s.id, s.kelas, '', 'presensi_ubah', { tanggal: tgl, dari: sebelum, ke: st || '(ikut tap)', alasan, oleh: c.username });
      return { ok: true, status: statusHari_(p) };
    });
  }
  if (op === 'alpaBelum') {   // wali kelas: semua yang belum tercatat pada tanggal itu → Alpa
    const tgl = String(b.tanggal || ''), k = String(b.kelas || '').toUpperCase();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl) || tgl > sekarangIso_()) return { ok: false, pesan: 'Tanggal tidak valid.' };
    if (!H.ubah.includes(k)) return { ok: false, pesan: 'Hanya wali kelas ' + k + ', kesiswaan, atau piket.' };
    if (!hariSekolah_(tgl, k.charAt(0))) return { ok: false, pesan: 'Tanggal itu bukan hari sekolah.' };
    return denganKunci_(() => {
      const ada = {}; presensiBaca_(p => p.tanggal === tgl && p.kelas === k).forEach(p => ada[p.siswa] = p);
      let n = 0;
      siswaSemua_().filter(x => x.kelas === k).forEach(x => { const p = ada[x.id]; if (statusHari_(p) !== '-') return; const q = p || { tanggal: tgl, siswa: x.id, kelas: k, masuk: null, pulang: null, terlambat: 0 }; q.status = 'A'; q.alasan = String(b.alasan || 'tanpa keterangan').slice(0, 200); q.oleh = c.username; tulisPresensi_(q); n++; });
      log_('', '', k, '', 'presensi_alpa', { tanggal: tgl, jumlah: n, oleh: c.username });
      return { ok: true, jumlah: n };
    });
  }
  if (op === 'rekap') {
    const k = String(b.kelas || '').toUpperCase();
    let siswa = b.kelas === '@dampingan' ? siswaSemua_().filter(s => s.wali === c.kode) : H.lihat.includes(k) ? siswaSemua_().filter(s => s.kelas === k) : null;
    if (!siswa) return { ok: false, pesan: 'Anda tidak berhak melihat kelas ini.' };
    const hari = sekarangIso_(), mulai = mulaiPresensi_(), dari0 = /^\d{4}-\d{2}-\d{2}$/.test(b.dari || '') ? b.dari : awalSemester_(hari), dari = dari0 < mulai ? mulai : dari0, sampai = /^\d{4}-\d{2}-\d{2}$/.test(b.sampai || '') && b.sampai < hari ? b.sampai : hari;
    if (dari > sampai || (new Date(sampai) - new Date(dari)) > 400 * 864e5) return { ok: false, pesan: 'Rentang tanggal tidak valid (maks. 1 tahun).' };
    siswa.sort((x, y) => x.kelas.localeCompare(y.kelas) || x.absen - y.absen);
    const ids = new Set(siswa.map(s => s.id)), pr = {}; presensiBaca_(p => ids.has(p.siswa) && p.tanggal >= dari && p.tanggal <= sampai).forEach(p => pr[p.siswa + '|' + p.tanggal] = p);
    const A = aturanPresensi_(), efektif = {};
    const efektifUntuk = t => efektif[t] = efektif[t] || (() => { const d = []; for (let x = dari; x <= sampai; x = tambahHari_(x, 1)) if (hariSekolah_(x, t, A)) d.push(x); return d; })();
    const out = siswa.map(s => { const n = { H: 0, T: 0, S: 0, I: 0, A: 0, D: 0, '-': 0 }, hariList = efektifUntuk(s.kelas.charAt(0)); hariList.forEach(t => n[statusHari_(pr[s.id + '|' + t])]++); const hadir = n.H + n.T + n.D; return { id: s.id, nama: s.nama, kelas: s.kelas, absen: s.absen, n, efektif: hariList.length, persen: hariList.length ? Math.round(hadir / hariList.length * 1000) / 10 : null }; });
    return { ok: true, dari, sampai, siswa: out };
  }
  return { ok: false, pesan: 'Operasi presensi tidak dikenal.' };
}
/* hari pertama presensi dipakai (SEKOLAH.presensi_mulai, atau tanggal tercatat paling awal) — hari sebelum itu tidak dihitung */
function mulaiPresensi_() {
  const K = sekolahKV_(); if (K.presensi_mulai) return isoTgl_(K.presensi_mulai);
  const c = cache_().get('mulaiPresensi'); if (c) return c;
  let m = ''; presensiBaca_().forEach(p => { if (!m || p.tanggal < m) m = p.tanggal; });
  if (m) cache_().put('mulaiPresensi', m, 3600);
  return m || sekarangIso_();
}
function awalSemester_(iso) { const y = +iso.slice(0, 4), m = +iso.slice(5, 7); return m >= 7 ? y + '-07-01' : y + '-01-01'; }

/* ---------- alat (admin / kesiswaan) ---------- */
function aksiAlatPresensi_(b) {
  const c = wajibStaf_(b); if (!hakPresensi_(c).alat) return { ok: false, pesan: 'Hanya admin atau kesiswaan yang mengelola alat.' };
  const op = b.op || 'daftar', P = PropertiesService.getScriptProperties();
  const daftar = () => rows_(SH.alat).filter(r => r[0]).map(r => ({ id: String(r[0]), nama: String(r[1]), titik: String(r[2] || 'gerbang'), aktif: r[3] === '' || bool_(r[3]), versi: String(r[4] || ''), antrean: r[5] === '' ? null : +r[5], kontak: r[6] ? new Date(r[6]).toISOString() : null }));
  if (op === 'daftar') return { ok: true, alat: daftar() };
  return denganKunci_(() => {
    if (op === 'buat') {
      const nama = String(b.nama || '').trim().slice(0, 40) || 'Alat gerbang', titik = ['gerbang', 'kantin', 'perpustakaan', 'lainnya'].includes(b.titik) ? b.titik : 'gerbang';
      let id; do { id = acak_(8, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); } while (cariBaris_(SH.alat, id));
      const kunci = acakHex_(64); P.setProperty('ALAT:' + id, kunci);
      tambahBaris_(SH.alat, [id, teks_(nama), titik, true, '', '', '', new Date()]);
      log_('', '', '', '', 'alat_buat', { id, nama, oleh: c.username });
      return { ok: true, id, kunci, alat: daftar() };   // kunci hanya ditampilkan SEKALI
    }
    const r = cariBaris_(SH.alat, String(b.id || '')); if (!r) return { ok: false, pesan: 'Alat tidak ditemukan.' };
    if (op === 'kunciBaru') { const kunci = acakHex_(64); P.setProperty('ALAT:' + b.id, kunci); log_('', '', '', '', 'alat_kunci', { id: b.id, oleh: c.username }); return { ok: true, id: b.id, kunci, alat: daftar() }; }
    if (op === 'atur') { const s = sheet_(SH.alat); if (b.nama != null) s.getRange(r, 2).setValue(teks_(String(b.nama).slice(0, 40))); if (b.aktif != null) s.getRange(r, 4).setValue(!!b.aktif); return { ok: true, alat: daftar() }; }
    if (op === 'hapus') { sheet_(SH.alat).deleteRow(r); cache_().remove('row:' + SH.alat + ':' + b.id); P.deleteProperty ? P.deleteProperty('ALAT:' + b.id) : P.setProperty('ALAT:' + b.id, ''); log_('', '', '', '', 'alat_hapus', { id: b.id, oleh: c.username }); return { ok: true, alat: daftar() }; }
    return { ok: false, pesan: 'Operasi alat tidak dikenal.' };
  });
}

/* ---------- kartu siswa (admin / kesiswaan / wali kelas) ---------- */
function aksiKartuPresensi_(b) {
  const c = wajibStaf_(b), H = hakPresensi_(c), op = b.op;
  // Pemeriksaan status sesi sendiri tidak memerlukan pembacaan seluruh daftar siswa.
  if (op === 'cek' && b.sesi) {
    const key = String(b.alat || '');
    const hasil = cache_().get('daftarHasil:' + key), aktif = cache_().get('daftar:' + key);
    for (const raw of [hasil, aktif]) {
      if (!raw) continue;
      const d = JSON.parse(raw);
      if (d.sesi === b.sesi && d.oleh === c.username && d.siswa === String(b.siswa) && H.kartu.includes(d.kelas))
        return { ok:true, selesai:!!d.hasil, menunggu:!d.hasil, hasil:d.hasil };
    }
    // Periksa sekali lagi jika sesi berpindah dari aktif ke selesai di antara dua pembacaan.
    const akhir = cache_().get('daftarHasil:' + key);
    if (akhir && akhir !== hasil) {
      const d = JSON.parse(akhir);
      if (d.sesi === b.sesi && d.oleh === c.username && d.siswa === String(b.siswa) && H.kartu.includes(d.kelas))
        return { ok:true, selesai:true, hasil:d.hasil };
    }
    return { ok:false, pesan:'Sesi berakhir atau diganti. Periksa daftar kartu.' };
  }
  const s = b.siswa ? siswaSemua_().find(x => x.id === String(b.siswa)) : null;
  if (b.siswa && !s) return { ok: false, pesan: 'Siswa tidak ditemukan.' };
  if (s && !H.kartu.includes(s.kelas)) return { ok: false, pesan: 'Hanya wali kelas ' + s.kelas + ' atau kesiswaan yang boleh mengatur kartu.' };
  if (op === 'alat') return { ok: true, alat: rows_(SH.alat).filter(r => r[0] && (r[3] === '' || bool_(r[3]))).map(r => ({ id: String(r[0]), nama: String(r[1]), kontak: r[6] ? new Date(r[6]).toISOString() : null })) };
  if (op === 'mulai') {   // kartu berikutnya yang ditempel pada alat ini (90 detik) menjadi kartu siswa tsb.
    if (!s) return { ok: false, pesan: 'Pilih siswa.' };
    if (!cariBaris_(SH.alat, String(b.alat || ''))) return { ok: false, pesan: 'Alat tidak ditemukan.' };
    return denganKunci_(() => {
      const sesi = Utilities.getUuid();
      cache_().remove('daftarHasil:' + b.alat);
      cache_().put('daftar:' + b.alat, JSON.stringify({ siswa: s.id, kelas: s.kelas, oleh: c.username, sesi }), 90);
      return { ok: true, berlaku: 90, sesi };
    });
  }
  if (op === 'cek') {
    const h = cache_().get('daftarHasil:' + b.alat); if (h) { const o = JSON.parse(h); if (o.siswa === (s && s.id)) return { ok: true, selesai: true, hasil: o.hasil }; }
    const d = cache_().get('daftar:' + b.alat); return { ok: true, selesai: false, menunggu: !!d };
  }
  if (op === 'batal') return denganKunci_(() => {
    const key = 'daftar:' + b.alat, raw = cache_().get(key);
    if (raw) {
      const d = JSON.parse(raw);
      if (d.oleh === c.username && (!d.sesi || d.sesi === b.sesi)) cache_().remove(key);
    }
    return { ok: true };
  });
  if (op === 'manual') {   // UID diketik (mis. dari pembaca USB/HP NFC atau firmware uji kartu)
    const uid = String(b.uid || '').toUpperCase().replace(/[^0-9A-F]/g, '');
    if (!s || !/^([0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/.test(uid)) return { ok: false, pesan: 'UID harus 8, 14, atau 20 digit heksadesimal (contoh: 04A1B2C3).' };
    return denganKunci_(() => {
      const sidik = sidikKartu_(uid);
      if (kartuAktif_().some(k => k.sidik === sidik && k.siswa !== s.id)) return { ok: false, pesan: 'Kartu ini sudah dipakai siswa lain. Cabut dulu dari siswa tersebut.' };
      pasangKartu_(sidik, s.id, c.username, 'manual'); log_('', s.id, s.kelas, '', 'kartu_daftar', { cara: 'manual', oleh: c.username });
      return { ok: true };
    });
  }
  if (op === 'cabut') {
    if (!s) return { ok: false, pesan: 'Pilih siswa.' };
    return denganKunci_(() => { const sh = sheet_(SH.kartu); let n = 0; rows_(SH.kartu).forEach((r, i) => { if (String(r[1]) === s.id && bool_(r[2])) { sh.getRange(i + 2, 3).setValue(false); n++; } }); log_('', s.id, s.kelas, '', 'kartu_cabut', { oleh: c.username }); return { ok: true, dicabut: n }; });
  }
  return { ok: false, pesan: 'Operasi kartu tidak dikenal.' };
}

/* ---------- portal orang tua ---------- */
function kehadiranAnak_(ps) {
  const hari = sekarangIso_(), mulai = mulaiPresensi_(), dari = awalSemester_(hari) < mulai ? mulai : awalSemester_(hari), tk = ps.kelas.charAt(0), A = aturanPresensi_();
  const pr = {}; presensiBaca_(p => p.siswa === ps.id && p.tanggal >= dari).forEach(p => pr[p.tanggal] = p);
  const n = { H: 0, T: 0, S: 0, I: 0, A: 0, D: 0, '-': 0 }, harian = [];
  let efektif = 0;
  for (let t = dari; t <= hari; t = tambahHari_(t, 1)) {
    const j = hariSekolah_(t, tk, A); if (!j) continue;
    const p = pr[t], st = statusHari_(p);
    if (t === hari && st === '-') { harian.push({ tanggal: t, hari: hariDari_(t), status: '-', hariIni: true }); continue; }   // hari ini belum selesai
    efektif++; n[st]++;
    harian.push({ tanggal: t, hari: hariDari_(t), status: st, masuk: p ? fmtMenit_(p.masuk) : '', pulang: p ? fmtMenit_(p.pulang) : '', terlambat: p ? p.terlambat : 0, alasan: p && ['S', 'I', 'D', 'A'].includes(st) ? p.alasan : '' });
  }
  const hadir = n.H + n.T + n.D;
  return { dari, sampai: hari, efektif, rekap: n, persen: efektif ? Math.round(hadir / efektif * 1000) / 10 : null, harian: harian.reverse().slice(0, 60), label: STATUS_PRESENSI, adaKartu: kartuAktif_().some(k => k.siswa === ps.id) };
}

/* ---------- menu: tandai Alpa ---------- */
function tandaiAlpaHariIni() {
  const ui = SpreadsheetApp.getUi(), tgl = sekarangIso_();
  if (ui.alert('Tandai Alpa?', 'Semua siswa yang BELUM tercatat hari ini (' + tgl + ', tanpa tap dan tanpa keterangan) akan ditandai Alpa. Lanjutkan?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const A = aturanPresensi_(), ada = new Set(presensiBaca_(p => p.tanggal === tgl && statusHari_(p) !== '-').map(p => p.siswa));
  let n = 0;
  siswaSemua_().forEach(s => { if (ada.has(s.id) || !hariSekolah_(tgl, s.kelas.charAt(0), A)) return; const p = cariPresensi_(tgl, s.id) || { tanggal: tgl, siswa: s.id, kelas: s.kelas, masuk: null, pulang: null, terlambat: 0 }; p.status = 'A'; p.alasan = 'tanpa keterangan (otomatis)'; p.oleh = 'menu'; tulisPresensi_(p); n++; });
  ui.alert(n + ' siswa ditandai Alpa untuk ' + tgl + '. Wali kelas masih bisa mengubahnya di Studio.');
}
