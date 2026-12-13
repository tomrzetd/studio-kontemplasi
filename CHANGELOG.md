# Changelog

## 0.4.0 — 13 Desember 2026
- **Bank Soal & CBT** (menu baru di Studio): impor soal dari Word (teks, gambar, persamaan → MathML, tabel, penomoran otomatis), bank soal, paket ujian, pratinjau, terbitkan ke server.
- **Server CBT** `apps-script/Code.gs`: Google Spreadsheet + Apps Script; token bergilir 15 menit; sesi, jawaban, log, hasil; koreksi otomatis; analisis butir; peserta contoh fiktif.
- **Halaman ujian murid** `ujian/`: tahan sinyal putus, deteksi pindah aplikasi/tab/layar penuh/layar dibagi/perangkat lain → terkunci sampai kode buka pengawas; jembatan untuk aplikasi Android.
- **Halaman pengawas** `ujian/pengawas.html`.
- ROADMAP: tabel peran pengguna.

## 0.3.2 — 13 Desember 2026
- Data sekolah diganti data contoh (**SMP Negeri Contoh**); semua nama guru dan kepala sekolah fiktif; NIP dihapus/diganti placeholder.
- Lisensi MIT.
- README: daftar fitur (yang sudah ada dan yang dirancang), cara pasang, QRIS dukungan.
- `docs/ROADMAP.md`: rancangan bank soal & CBT, aplikasi Android CBT, Guru Wali, Kanal Sekolah.
- Nama cache service worker: `studio-kontemplasi-0.3.2`.

## 0.3.1
- Versi internal sekolah.
