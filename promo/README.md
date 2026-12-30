# Studio Kontemplasi — Promo Lab / Uji Lima Peran

> **SIMULASI FIKTIF**, **TANPA SERVER**, **TANPA KARTU MIFARE SUNGGUHAN**.
> Halaman ini untuk rekaman video dan demonstrasi alur fitur. Tidak membuktikan login Apps Script, ESP32, atau portal keluarga production berfungsi.

## Cara membuka

- Dari checkout repo: jalankan `python -m http.server 8080` di direktori utama.
- Buka `http://localhost:8080/promo/` pada laptop.
- Jika GitHub Pages **telah diaktifkan** dan folder ini sudah di branch terbitan, alamatnya mungkin `https://tomrzetd.github.io/studio-kontemplasi/promo/`. Jangan menganggap URL ini aktif sebelum diverifikasi.
- Lab mandiri tanpa koneksi jaringan/API. Hapus data simulasi lewat **Reset data demo**. Data disimpan di `sessionStorage` tab tersebut, bukan database sekolah.

## Akun fiktif siap pakai

| Peran | Pengguna / NISN fiktif | Sandi / PIN untuk demo |
| --- | --- | --- |
| Kepala sekolah | `kepsek.demo` | `demo2026` |
| Guru mapel | `guru.demo` | `demo2026` |
| Wakasek kurikulum | `wakakur.demo` | `demo2026` |
| Operator sekolah | `operator.demo` | `demo2026` |
| Orang tua Nara Pertiwi | `0099000001` | `123456` |

**Akun-akun ini tidak dibuat di sheet AKUN.** Jangan mencoba sandi demo di sistem sekolah.

## Adegan promo 75–100 detik

1. **Pembuka** (0–10 dtk) — Masuk sebagai kepala sekolah; tampilkan ringkasan sekolah dan kehadiran. Narasi: "Satu aplikasi, keputusan sekolah lebih cepat."
2. **Wakakur** (10–25 dtk) — Ganti peran ke `wakakur.demo`; perlihatkan dashboard kurikulum, jadwal, asesmen. Narasi: "Perencanaan hingga evaluasi lebih terhubung."
3. **Guru** (25–40 dtk) — Masuk `guru.demo`; tampilkan beranda guru dan asesmen. Narasi: "Guru fokus pada pembelajaran dan tindak lanjut."
4. **Operator dan tap** (40–70 dtk) — Masuk `operator.demo`; buka "Reader MIFARE (simulasi)". Pilih Nara Pertiwi, Masuk, 07:05, lalu **Simulasikan tap kartu**. Buka rekap. Ubah tap Pulang pukul 14:10 dan lakukan sekali lagi.
5. **Orang tua** (70–90 dtk) — Ganti peran ke `0099000001 / 123456`; buka Portal Orang Tua. Jam masuk, jam pulang, dan pemberitahuan contoh muncul. Narasi: "Orang tua mendapat informasi kehadiran anaknya."
6. **Penutup** (90–100 dtk) — Studio Kontemplasi + label "Demo konsep — perangkat nyata diuji terpisah." Jangan mengklaim kartu MIFARE fisik dipakai jika rekaman menggunakan simulator.

## Jika sandi login asli terlupa

1. Di Spreadsheet **milik sekolah**, buka tab `AKUN` dan pilih hanya baris akun yang ingin direset.
2. Gunakan menu `Sekolah → Reset sandi/PIN baris AKUN terpilih`.
3. Sandi atau PIN baru muncul sekali. Jangan merekam atau membagikannya.
4. Masuk melalui Studio asli atau portal keluarga dengan akun dan sandi/PIN yang sesuai.

Fungsi `buatAkunGuru()` dan `buatPinOrtu()` hanya menambah akun yang belum ada, bukan memulihkan akun lama. Fungsi `resetAkunTerpilih()` ada pada `apps-script/Code.gs`.

## Tes reader fisik terpisah dari Demo Lab

Untuk **MIFARE sungguhan**, lakukan pengujian dengan akun dan siswa fiktif pada server sekolah uji:
- Aplikasi Apps Script v0.7 sudah menyediakan sheet `SISWA`, `KARTU`, `ALAT`, `PRESENSI`, `TAP`.
- Petugas berwenang mendaftarkan alat dan kartu uji.
- Firmware diarahkan ke alamat web app Apps Script `/exec`, **bukan** otomatis ke endpoint Supabase yang dipakai Cikaracak sebelumnya.
- Konfigurasi HMAC, nonce, jam, TLS, redirect 302, dan timeout mengikuti `docs/PRESENSI-MIFARE.md`.
- Tap kartu uji, pastikan data tercatat di Spreadsheet, lalu periksa melalui portal orang tua NISN/PIN uji.

**Penting:** Studio Kontemplasi memakai Google Apps Script, sementara firmware Cikaracak Hadir semula ditujukan ke Supabase. Integrasi perangkat nyata perlu penyesuaian protokol; simulasi Promo Lab tidak menguji kompatibilitas tersebut.

## Uji otomatis

Jalankan dari root repository:

~~~bash
node promo/smoke.mjs
~~~

Smoke menguji lima peran palsu, penolakan sandi salah, batas akses peran, tap masuk/pulang, tap ganda, dan keterlihatan data di portal orang tua demo. Ini bukan uji keamanan server atau pembacaan RC522 nyata.

## Privasi dan isolasi

- Tidak ada pemanggilan API/Sheets/Supabase ataupun pembacaan kartu fisik.
- Data hanya tersimpan di `sessionStorage` dengan kunci `studio-promo-demo-v1`.
- File `akun.js`, `apps-script/Code.gs`, `presensi.js`, dan `ortu/index.html` tidak diubah.
- Label **DEMO FIKTIF** wajib tetap tampil dalam rekaman.
