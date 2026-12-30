# Changelog

## 0.7.3 — 30 Desember 2026
- **Kompatibilitas Cikaracak Hadir v0.4.1:** endpoint alat kini menerima `POST /exec` berisi `aksi: lapor_alat` atau `catat_tap`. Jalur pathInfo lama tetap tersedia jika didukung deployment Google.
- GET root mengembalikan `waktu_server` selain metadata Studio; tanda tangan HMAC perangkat, validasi waktu, UID/nonce dan role tidak diubah.
- Menangani kasus lapangan GET anonymous berhasil tetapi POST `/exec/rest/v1/rpc/lapor_alat` menghasilkan HTTP 401 / HTML Drive. **Perlu redeploy Code.gs** pada project Apps Script yang benar.
- Tambahan tes otomatis router alat tanpa akses database asli.

## 0.7.2 — 30 Desember 2026
- **Kanvas RPM mode daftar untuk layar HP**: pilihan node, formulir besar, navigasi sebelumnya/berikutnya dan tambah node. Tetap menggunakan graf RPM yang sama seperti desktop; tombol **Kanvas bebas** tersedia.
- **Penjelasan izin menu**: peran akun saat ini, hak yang diperlukan untuk fitur terbatas, dan tautan ke halaman yang diizinkan.
- Pengaturan *fit* graf hanya dilakukan ketika graf terlihat, menghindari tampilan node sangat kecil setelah keluar dari mode daftar.
- Uji regresi browser-mock melalui Node VM ditambahkan; tidak mengubah Apps Script, akun, data Sheets, atau firmware ESP32.

## 0.7.1 — 30 Desember 2026
- **Monitor Tap Piket** untuk petugas berwenang: transaksi hari berjalan lintas kelas dari Apps Script, toast visual saat tap baru, polling sekitar 12 detik ketika tab aktif. UID, nonce, dan kunci alat tidak dikirim ke frontend.
- **Tidak ada perubahan firmware ESP32-C3**; agar tap asli muncul, firmware yang ada harus kompatibel dengan protokol Apps Script, dan web app Code.gs terbaru harus di-deploy manual.
- README disusun kembali berfokus pada manfaat tiap peran, kemudahan, refleksi pengembangan, QRIS Kamonesan dan PayPal sukarela, serta Google Sheets/Apps Script sebagai backend awal dengan kemungkinan migrasi ke PostgreSQL/Supabase.
- Cache PWA dinaikkan ke v0.7.1; uji regresi role dan monitor ditambahkan.

## 0.7.0 — 13 Desember 2026
- **Presensi kartu MIFARE** (server `apps-script/Code.gs` v0.7.0): alat tap ESP32 + RC522 mengirim tap bertanda tangan HMAC ke `…/exec/rest/v1/rpc/catat_tap`; sheet baru `ALAT`, `KARTU`, `PRESENSI`, `TAP`. UID kartu tidak disimpan (hanya sidik HMAC); kunci alat di Script Properties. Protokol: [docs/PRESENSI-MIFARE.md](docs/PRESENSI-MIFARE.md). Firmware alat tidak disertakan.
- Menu Studio **Siswa → Presensi kartu**: harian (jam masuk/pulang, terlambat, pantau langsung), ubah Sakit/Izin/Alpa/Dispensasi dengan keterangan, tandai Alpa massal, rekap per rentang tanggal + unduh CSV, daftar kartu murid (tempel di alat / ketik UID / cabut), kelola alat tap (kunci sekali tampil, status tersambung, versi firmware, antrean).
- Hak presensi mengikuti peran: wali kelas (kelasnya), kesiswaan & piket (semua kelas), kepsek/wakakur/BK (lihat), guru mapel (kelas yang diajar), guru wali (murid dampingan). Peran baru `kesiswaan` dan `piket`.
- **Portal orang tua → Kehadiran**: status hari ini, persentase & rekap semester, riwayat harian.
- Jam masuk/pulang diambil dari jadwal atau diatur di sheet SEKOLAH; agenda libur di kalender tidak dihitung.
- Perbaikan: kolom jam di sheet JADWAL disimpan sebagai teks (sebelumnya "06.20" bisa berubah jadi angka 6,2).

## 0.6.0 — 13 Desember 2026
- **Layar Masuk** menggantikan "Siapa yang memakai aplikasi ini?": login/logout akun sekolah; data sekolah otomatis disinkronkan saat masuk; identitas (jadwal, pengesahan) mengikuti akun.
- Menu **Akun → Akun & server** (pindahan dari tab Server di Bank Soal & CBT): profil, peran & hak, ganti sandi, keluar, alamat server, sinkron data, tautan ujian/pengawas/portal orang tua.
- **Menu sesuai peran**: Auto Jadwal (wakakur/admin), Data Guru (wakakur/kepsek/admin); halaman tanpa hak menampilkan "Tidak ada akses".
- Bank soal & paket tersimpan **per akun** di perangkat (perangkat bersama tidak saling tercampur).
- **Mode demo** tanpa server untuk mencoba repo publik.

## 0.5.1 — 13 Desember 2026
- Service worker "jaringan dulu": versi baru langsung tampil setelah push, salinan tersimpan dipakai hanya saat offline. Cache halaman ujian tidak lagi ikut terhapus.

## 0.5.0 — 13 Desember 2026
- **Database induk sekolah** di Google Spreadsheet (server `apps-script/Code.gs` v0.5.0): SEKOLAH, GURU, MAPEL, KELAS, SISWA, MENGAJAR, JADWAL, KALENDER, AKUN, PENGUMUMAN. Server CBT 0.4 ditingkatkan otomatis (PESERTA → SISWA, kolom PAKET baru).
- **Akun & peran**: login guru/staf (sandi di-hash, wajib ganti saat pertama, sesi 6 jam, batas percobaan), peran admin/kepsek/wakakur/guru/bk, wali kelas & guru wali otomatis. Menu pembuatan akun guru, PIN orang tua, reset, dan isi otomatis wali.
- **Sinkron Studio ↔ database**: admin mengirim data Studio; guru mengambil data sekolah terbaru.
- **CBT berbasis hak**: jenis ujian (formatif, SLM, SAS, SAT, SAJ), elemen CP & TP; guru hanya untuk mapel & kelas yang diampu; sumatif akhir diajukan tim mapel lalu diperiksa, diterbitkan, atau dikembalikan wakakur; hasil sesuai peran (pembuat, wali kelas, guru wali, kepsek/wakakur).
- **Portal orang tua** `ortu/`: NISN + PIN; pendamping, jadwal, agenda, nilai, pengumuman, ganti PIN.
- Halaman pengawas bisa masuk dengan akun guru; murid bisa masuk dengan NISN.
- Perbaikan: data bank soal bisa tertimpa kosong bila halaman Bank Soal dimuat ulang terlalu cepat.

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
