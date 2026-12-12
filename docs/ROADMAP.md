# Roadmap

Status: **draf untuk dibahas**. Belum ada kode untuk bagian-bagian di bawah ini.

1. [Bank soal & ujian CBT (web)](#bank-soal--ujian-cbt)
2. [Aplikasi Android CBT](#aplikasi-android-cbt)
3. [Guru Wali](#guru-wali)
4. [Kanal Sekolah](#kanal-sekolah)
5. [Urutan pengerjaan](#urutan-pengerjaan-keseluruhan)

## Bank soal & ujian CBT

### Gambaran alur

```
 Word (.docx) soal ──► [1] Impor & deteksi ──► [2] Bank soal (review guru)
                                                   │
                                                   ▼
                                         [3] Paket ujian + token
                                                   │  publish
                                                   ▼
              Google Spreadsheet ◄──── [4] Apps Script (Web App API)
                   ▲                               │
                   │ jawaban, log pelanggaran      ▼
                   └──────────────── [5] Halaman ujian murid (CBT)
                                                   │
                                                   ▼
                                         [6] Koreksi & analisis butir
```

### 1. Impor soal dari Word (.docx)

Dikerjakan di browser, tanpa server.
- `.docx` adalah ZIP berisi XML. Buka dengan pembaca ZIP (bisa ditulis sendiri seperti `xlsx.js`), baca `word/document.xml`.
- **Format penulisan soal** yang disepakati, misalnya:
  ```
  1. Teks soal ...
  A. pilihan
  B. pilihan
  C. pilihan
  D. pilihan
  Kunci: B
  ```
  Juga dikenali: pilihan ganda kompleks (`Kunci: A, C`), benar–salah, isian singkat, uraian.
- **Gambar**: elemen `<w:drawing>` → id relasi → `word/_rels/document.xml.rels` → berkas di `word/media/`. Disimpan sebagai data URL atau diunggah ke Drive.
- **Persamaan (Equation Editor)**: Word menyimpan sebagai OMML (`<m:oMath>`). Diubah ke MathML/LaTeX, lalu ditampilkan dengan MathJax/KaTeX (disimpan lokal agar tetap jalan offline). Persamaan lama (MathType/OLE) hanya berupa gambar pratinjau → diperlakukan sebagai gambar.
- **Tabel** di dalam soal: dikonversi ke tabel HTML.
- Hasil impor selalu masuk layar **review**: guru memeriksa, memperbaiki kunci, dan menandai soal yang gagal terbaca sebelum disimpan.

### 2. Bank soal

- Metadata per butir: mapel, kelas, bab/TP (terhubung ke Prota/RPM), level kognitif, tingkat kesukaran.
- Disimpan di IndexedDB (lokal) dan bisa dipublikasikan ke Spreadsheet.

### 3. Paket ujian & token

- Paket = kumpulan butir + durasi + acak soal/pilihan + kelas peserta.
- **Token sesi**: 6 karakter, dibuat ulang tiap N menit oleh pengawas. Murid butuh token yang masih berlaku untuk mulai/melanjutkan.

### 4. Database: Google Spreadsheet + Apps Script

Sheet yang disarankan:

| Sheet | Isi |
|---|---|
| `paket` | id, mapel, kelas, durasi, mulai, selesai, acak |
| `soal` | id_paket, no, jenis, teks (HTML), pilihan (JSON), kunci, skor |
| `token` | id_paket, token, berlaku_sampai |
| `peserta` | no_peserta, kelas, (tanpa nama, atau nama hanya di sheet sekolah) |
| `jawaban` | no_peserta, id_paket, no_soal, jawaban, waktu |
| `log` | no_peserta, id_paket, waktu, kejadian (keluar tab, keluar layar penuh, …) |

Apps Script dipublikasikan sebagai **Web App** (`doGet`/`doPost`) yang:
- mengirim soal **tanpa kunci** ke murid;
- memvalidasi token dan jendela waktu;
- menyimpan jawaban per batch dengan `LockService` agar tidak bentrok;
- mengoreksi pilihan ganda di sisi server.

Hal yang perlu diuji: kuota dan kecepatan Apps Script saat banyak murid mengirim bersamaan (satu angkatan ±200 murid). Jawaban sebaiknya disimpan dulu di perangkat dan dikirim berkala, bukan per klik.

### 5. Halaman ujian murid & "anti-nyontek"

Yang **bisa** dilakukan halaman web:
- deteksi pindah tab/aplikasi (`visibilitychange`, `blur`) dan keluar layar penuh;
- mencatat setiap kejadian ke sheet `log`, dan setelah batas tertentu mengunci ujian sampai pengawas memasukkan token baru;
- menonaktifkan salin–tempel dan klik kanan.

Yang **tidak bisa** dilakukan halaman web: benar-benar memblokir pindah aplikasi, tangkapan layar, atau notifikasi. Untuk itu perlu salah satu:
- **Android**: aplikasi pembungkus (WebView) dengan *screen pinning* / Lock Task mode;
- **Laptop/PC**: Safe Exam Browser (gratis) dengan berkas konfigurasi ujian.

Mode yang disarankan: web biasa = deteksi + kunci, plus opsi APK pembungkus untuk sekolah yang ingin pemblokiran penuh.

### 6. Koreksi & analisis

- Skor otomatis untuk PG / PG kompleks / benar–salah; uraian dinilai guru dengan rubrik.
- Analisis butir: tingkat kesukaran, daya beda, distribusi pengecoh.
- Nilai masuk ke rekap per TP sehingga terhubung dengan KKTP.

## Aplikasi Android CBT

Halaman web tidak bisa memblokir murid pindah aplikasi. Jalur native ini mengisi celah itu, dengan pola yang sama seperti aplikasi native PILAR Hub (Capacitor + GitHub Actions).

### Bentuk aplikasi
- Proyek `native/android-cbt/` (Capacitor 7), membungkus **halaman ujian yang sama** dengan versi web. Soal, token, dan jawaban tetap lewat Apps Script; aplikasi Android hanya menambah lapisan penguncian.
- Saat dibuka, aplikasi meminta **alamat ujian** (atau pindai QR dari pengawas) lalu token sesi.
- APK dibangun otomatis oleh GitHub Actions dan diunduh dari halaman Releases.

### Penguncian saat ujian berlangsung

| Lapisan | Cara di Android | Catatan |
|---|---|---|
| Kunci ke satu aplikasi | `startLockTask()` (screen pinning) | Di HP murid, Android menampilkan konfirmasi "sematkan aplikasi". Kiosk penuh tanpa jalan keluar hanya bila perangkat diatur sebagai *device owner* (cocok untuk tablet milik sekolah) |
| Tangkapan & rekam layar | `FLAG_SECURE` | Layar ujian tampil hitam di screenshot/rekaman |
| Aplikasi melayang | `setHideOverlayWindows(true)` (Android 12+) | Menyembunyikan jendela melayang aplikasi lain |
| Layar terbagi / PiP | cek `isInMultiWindowMode()` | Ujian dijeda sampai kembali layar penuh |
| Keluar/pindah aplikasi | `onPause`, `onWindowFocusChanged(false)` | Dicatat sebagai pelanggaran, ujian dikunci |
| Tombol kembali | ditimpa | Tidak menutup ujian |
| Layanan aksesibilitas | daftar layanan aktif | Peringatan ke pengawas bila ada yang mencurigakan |

- Pelanggaran dikirim ke halaman ujian lewat jembatan JavaScript, lalu ke sheet `log`. Pengawas melihat daftar murid yang terkunci dan membuka kunci dengan token baru.
- Ujian selesai/waktu habis → `stopLockTask()` dan aplikasi kembali normal.

### Batasan yang perlu disampaikan ke sekolah
- Tidak ada aplikasi yang 100% anti-nyontek: HP kedua, catatan kertas, dan kerja sama di ruangan tetap tugas pengawas.
- Di HP murid sendiri (bukan milik sekolah), murid secara teknis bisa melepas pin; aplikasi hanya bisa **mendeteksi dan mengunci**, bukan mencegah sepenuhnya.
- iPhone tidak termasuk tahap ini (Guided Access/Assessment Mode perlu jalur terpisah).

## Guru Wali

Dasar: Permendikdasmen No. 11 Tahun 2025 tentang Pemenuhan Beban Kerja Guru. Tugas Guru Wali mencakup pendampingan akademik serta pengembangan kompetensi, keterampilan, dan karakter murid dampingan, dari masuk sampai lulus, dan setara 2 JP tatap muka per minggu.

### Fitur
1. **Pembagian murid dampingan**: admin/kurikulum menetapkan guru wali; impor daftar murid dari `.xlsx`.
2. **Profil murid dampingan**: minat, gaya belajar, kebutuhan khusus, kontak orang tua. Hanya bisa dilihat guru wali murid itu, BK, dan admin.
3. **Rencana pendampingan**: agenda pertemuan individu/kelompok per bulan.
4. **Catatan pertemuan**: tanggal, topik, hasil, tindak lanjut; templat cepat (akademik, karakter, karier, kesejahteraan).
5. **Pantauan akademik**: ringkasan capaian per TP dari CBT dan tugas, murid yang di bawah KKTP disorot.
6. **Rujukan BK**: kirim rujukan ke guru BK dengan catatan terbatas; status tindak lanjut.
7. **Komunikasi orang tua**: tombol langsung ke Kanal Sekolah (DM orang tua murid itu).
8. **Laporan semester**: rekap pertemuan, catatan perkembangan per murid, rekomendasi tindak lanjut; ekspor Word untuk dikumpulkan ke wakasek.

### Data
- Tahap 1 (offline): data murid hanya di perangkat guru wali (IndexedDB) + cadangan terenkripsi.
- Tahap 2 (bersama): tabel di Supabase sekolah, akses diatur per peran (RLS), terhubung dengan Kanal Sekolah.
- Repo publik hanya berisi data contoh fiktif.

## Kanal Sekolah

Komunikasi berbasis web untuk komunitas sekolah, memakai pola **PILAR Pulse**: Supabase Auth + Postgres + Realtime, aturan akses ditulis sebagai *Row Level Security* di database, dan hanya *publishable key* yang ada di browser.

### Peran
| Peran | Masuk dengan | Bisa |
|---|---|---|
| Admin sekolah | email (allowlist UUID, seperti `pilar_admins`) | kelola anggota, kanal, moderasi |
| Guru | email sekolah | Ruang Guru, kanal kelasnya, DM orang tua muridnya |
| Orang tua | kode undangan dari guru wali + email | kanal kelas anaknya, DM guru wali/guru mapel anaknya |

### Kanal
- **Pengumuman sekolah**: hanya admin/kepala sekolah yang menulis.
- **Ruang Guru**: diskusi antarguru, bisa dibagi per topik (kurikulum, kesiswaan, MGMP).
- **Kanal Kelas**: guru wali/wali kelas + orang tua satu kelas; bisa diatur *hanya pengumuman*.
- **Pesan langsung**: guru ↔ orang tua, dengan **jam layanan** (di luar jam itu pesan tetap masuk tapi guru tidak diberi notifikasi).

### Rancangan tabel (Supabase)
```
sekolah_anggota   user_id, peran (admin|guru|ortu), nama_tampil, aktif
kelas             id, nama, tahun_pelajaran
ortu_murid        user_id_ortu, kode_murid, kelas_id        ← dari kode undangan
kanal             id, jenis (umum|guru|kelas|dm), kelas_id, mode (diskusi|pengumuman)
kanal_anggota     kanal_id, user_id, peran_di_kanal
pesan             id, kanal_id, pengirim, isi (≤ 2000), dibuat, disembunyikan
undangan          kode, kode_murid, kelas_id, dibuat_oleh, kedaluwarsa, dipakai
```
Setiap tabel memakai RLS: anggota hanya membaca kanal yang ia ikuti; orang tua tidak pernah bisa melihat daftar orang tua lain di luar kanal kelasnya.

### Privasi dan etika
- Mengikuti UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi: minta persetujuan orang tua saat bergabung, simpan data seperlunya, sediakan hapus akun.
- Tidak ada foto murid dan nilai murid di kanal kelas; nilai hanya lewat DM atau laporan resmi.
- Riwayat pesan dihapus otomatis setelah satu tahun pelajaran (bisa diatur).
- Pelaporan pesan + moderasi admin.

## Urutan pengerjaan keseluruhan

1. Format soal Word + parser `.docx` (teks, gambar, persamaan) + layar review.
2. Bank soal lokal.
3. Template Spreadsheet + Apps Script (paket, soal, token, jawaban, log).
4. Halaman ujian web (offline-first, deteksi pindah tab, kunci + token).
5. Aplikasi Android CBT (Capacitor, screen pinning, `FLAG_SECURE`, laporan pelanggaran).
6. Koreksi & analisis butir.
7. Guru Wali tahap 1 (offline).
8. Kanal Sekolah (Supabase): Ruang Guru → Kanal Kelas → DM orang tua.
9. Guru Wali tahap 2 (terhubung ke Kanal Sekolah dan hasil CBT).
