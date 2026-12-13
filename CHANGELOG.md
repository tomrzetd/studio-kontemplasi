# Changelog

## 0.4.2 — 13 Desember 2026
- Menu Bank Soal & CBT: alur 3 langkah (① bank soal → ② paket → ③ server) dengan penjelasan di tiap tab.
- Ubah soal: toolbar format (tebal, miring, garis bawah, pangkat, indeks) dan **alat gambar**: sisipkan, ganti, perkecil/perbesar, rata tengah/kiri, hapus; gambar bisa ditempel (Ctrl+V) atau diseret.
- Impor ulang dokumen yang sama tidak lagi menggandakan soal; tombol **Hapus soal kembar**, **Hapus terpilih**, dan **Isi kunci massal** untuk soal yang sudah ada di bank.

## 0.4.1 — 13 Desember 2026
- Impor Word lebih tangguh untuk lembar soal sekolah sungguhan (diuji dengan dokumen PSAJ IPA): petunjuk & kop diabaikan, penomoran otomatis bertingkat, judul bagian bernomor ("B. URAIAN"), pilihan dua kolom dalam satu baris ("A. … C. …"), daftar bernomor di dalam soal tetap bernomor, gambar *floating* dipasang ke soal yang menyisakan ruang, simbol Wingdings (→), peringatan untuk gambar dari Shapes/Text Box.
- **Kunci massal** saat impor ("1A 2C 3B …" atau "ACBD…") dan bagian **KUNCI JAWABAN** di akhir dokumen dibaca otomatis.
- Halaman ujian: deteksi layar dibagi tidak lagi salah memicu saat HP diputar.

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
