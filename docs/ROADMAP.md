# Roadmap

1. [Peran pengguna](#peran-pengguna)
2. [Bank soal & ujian CBT (web)](#bank-soal--ujian-cbt-web) — ✅ v0.4.0
3. [Aplikasi Android CBT](#aplikasi-android-cbt)
4. [Kanal Sekolah](#kanal-sekolah) — berikutnya (akun & peran sudah ada)
5. [Guru Wali](#guru-wali)
6. [Urutan pengerjaan](#urutan-pengerjaan-keseluruhan)

## Peran pengguna

Satu orang bisa memegang lebih dari satu peran (misalnya guru mapel sekaligus guru wali dan pengawas).

| Peran | Siapa | Yang bisa dilakukan | Yang tidak bisa |
|---|---|---|---|
| **Admin sekolah** | operator / tim TIK | kelola data guru, murid, kelas; pasang server CBT & Kanal; atur akun dan peran; moderasi kanal | membaca catatan konseling BK |
| **Kepala sekolah** | kepala sekolah | lihat rekap semua kelas (hasil ujian, laporan guru wali, keaktifan kanal); kirim pengumuman sekolah | mengubah nilai dan soal |
| **Wakasek kurikulum** *(opsional)* | wakasek | jadwal ujian sekolah, bank soal bersama, menyetujui paket ujian bersama | — |
| **Guru mapel** | semua guru | bank soal & paket mapelnya, nilai uraian, analisis butir; kanal kelas yang diajar; pesan ke orang tua murid yang diajar | melihat nilai mapel lain |
| **Guru wali** | guru mapel yang ditugasi | semua hak guru mapel + murid dampingan: catatan pendampingan, pantauan nilai semua mapel murid dampingan, rujukan ke BK, laporan semester, kanal orang tua murid dampingan | membaca catatan konseling BK |
| **Guru BK** | guru BK | menerima rujukan, catatan konseling (paling rahasia, hanya BK), pesan ke orang tua | — |
| **Wali kelas** | guru yang ditugasi | kanal kelas, rekap administrasi kelas | — |
| **Pengawas ujian** | guru yang bertugas (sementara) | lihat token, murid terkunci, kode buka (memakai kunci pengawas) | melihat soal dan kunci jawaban |
| **Orang tua / wali murid** | orang tua | kanal kelas anaknya, pesan ke guru wali / guru mapel anaknya, pengumuman sekolah, (opsional) nilai anaknya sendiri | melihat data murid lain atau daftar orang tua lain |
| **Murid** | murid | mengerjakan ujian dengan nomor peserta + token | — |

**✅ Diterapkan di v0.5.0** (database induk Google Spreadsheet): akun guru/staf (nama pengguna + sandi), orang tua (NISN + PIN), murid (nomor peserta/NISN + token), peran admin/kepsek/wakakur/guru/bk dari sheet GURU, wali kelas & guru wali dari KELAS/SISWA. Rincian hak: [apps-script/README.md](../apps-script/README.md#peran--hak-akses).
**✅ v0.7.0**: presensi kartu MIFARE dengan peran `kesiswaan` dan `piket` ([PRESENSI-MIFARE.md](PRESENSI-MIFARE.md)).
**Berikutnya**: Kanal Sekolah memakai akun & peran yang sama.

## Bank soal & ujian CBT (web)

✅ Selesai di v0.4.0: impor Word (teks, gambar, persamaan → MathML, tabel, penomoran otomatis), bank soal, paket, server Apps Script, token bergilir, halaman ujian dengan deteksi pindah aplikasi + kunci + kode buka, halaman pengawas, koreksi otomatis, analisis butir. Panduan pasang: [apps-script/README.md](../apps-script/README.md).

Masih bisa ditambah:
- Soal menjodohkan dan soal berbasis stimulus bersama (satu teks bacaan untuk beberapa soal).
- Bank soal bersama satu sekolah (disimpan di server, bukan hanya di perangkat guru).
- Rekap nilai per TP yang terhubung ke Prota/RPM dan KKTP.
- Cetak kartu peserta (nomor peserta + QR tautan ujian).

## Aplikasi Android CBT

Halaman web tidak bisa memblokir murid pindah aplikasi. Jalur native ini mengisi celah itu, dengan pola yang sama seperti aplikasi native PILAR Hub (Capacitor + GitHub Actions).

### Bentuk aplikasi
- Proyek `native/android-cbt/` (Capacitor 7), membungkus **halaman ujian yang sama** dengan versi web. Soal, token, dan jawaban tetap lewat Apps Script; aplikasi Android hanya menambah lapisan penguncian.
- Saat dibuka, aplikasi meminta **alamat ujian** (atau pindai QR dari pengawas) lalu token sesi.
- APK dibangun otomatis oleh GitHub Actions dan diunduh dari halaman Releases.

### Jembatan dengan halaman ujian (sudah tersedia di `ujian/ujian.js`)

| Arah | Antarmuka | Kegunaan |
|---|---|---|
| Halaman → Android | `window.CBTNative.kunci(true/false)` (`@JavascriptInterface`) | mulai/akhiri penguncian saat ujian dimulai/selesai |
| Android → halaman | `window.CBT_native('pelanggaran', 'alasan')` (via `evaluateJavascript`) | melaporkan pelanggaran yang hanya terlihat oleh aplikasi native (layar terbagi, pin dilepas, aplikasi melayang) |

Jika `CBTNative` ada, keluar dari layar penuh browser tidak dihitung pelanggaran, karena penguncian ditangani aplikasi.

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

1. ✅ Format soal Word + parser `.docx` (teks, gambar, persamaan) + layar review.
2. ✅ Bank soal lokal.
3. ✅ Server Spreadsheet + Apps Script (paket, soal, token, jawaban, log).
4. ✅ Halaman ujian web (offline-first, deteksi pindah tab, kunci + kode buka) dan halaman pengawas.
5. ✅ Koreksi & analisis butir.
6. ✅ Database induk, akun & peran, portal orang tua (v0.5.0).
7. Kanal Sekolah: Ruang Guru → Kanal Kelas → pesan guru ↔ orang tua (memakai akun yang sama).
8. Aplikasi Android CBT (Capacitor, screen pinning, `FLAG_SECURE`, laporan pelanggaran).
9. Guru Wali tahap 1 (offline), lalu tahap 2 (terhubung ke Kanal Sekolah dan hasil CBT).
