# Presensi kartu MIFARE

Murid menempelkan kartu MIFARE (13,56 MHz) di alat yang dipasang di gerbang. Alat mengirim tap ke server sekolah (Google Apps Script, `apps-script/Code.gs` v0.7.3). Jam masuk dan pulang tercatat otomatis. Wali kelas melengkapi Sakit, Izin, Alpa, atau Dispensasi. Orang tua melihat kehadiran anak di portal orang tua.

> **Firmware alat tidak termasuk repositori ini.** Alat memakai firmware *Cikaracak Hadir* (ESP32-C3/S3 + RC522 + layar ST7789) dari proyek terpisah. Dokumen ini hanya menjelaskan protokol komunikasi alat ↔ server agar firmware apa pun yang mengikutinya bisa dipakai.

## Alur

```
kartu ──► alat (UID) ──HMAC──► POST <URL /exec> + aksi:catat_tap ──► sheet PRESENSI
                                                                              │
          Studio › Presensi kartu (wali kelas, kesiswaan, piket, guru) ◄──────┤
          Portal orang tua › Kehadiran ◄──────────────────────────────────────┘
```

## Hak akses

| Peran | Harian & rekap | Ubah status (S/I/A/D) | Kartu murid | Alat tap |
|---|---|---|---|---|
| Admin, **kesiswaan** | semua kelas | semua kelas | semua kelas | ✅ |
| Guru piket (`piket`) | semua kelas | semua kelas | — | — |
| Kepala sekolah, wakakur, BK | semua kelas | — | — | — |
| **Wali kelas** | kelas perwalian + kelas yang diajar | kelas perwalian | kelas perwalian | — |
| Guru mapel | kelas yang diajar | — | — | — |
| Guru wali | murid dampingan | — | — | — |
| **Orang tua** | anak sendiri (portal) | — | — | — |

Peran `kesiswaan` dan `piket` diisi di kolom **Peran** sheet `GURU` (boleh lebih dari satu, pisahkan koma). Guru dengan tugas tambahan "Kesiswaan" otomatis mendapat peran `kesiswaan` saat data Studio dikirim pertama kali.

## Memasang

1. Perbarui `Code.gs` di spreadsheet sekolah ke v0.7.0, jalankan **Sekolah → 1. Siapkan / perbarui sistem** (membuat sheet `ALAT`, `KARTU`, `PRESENSI`, `TAP`), lalu **Deploy → Manage deployments → Edit → New version**.
2. Studio → **Presensi kartu → Alat tap → + Alat baru**. Salin perintah yang tampil. **Kunci alat hanya ditampilkan sekali.**
3. Isi pengaturan alat lewat Serial Monitor (115200) atau mode pengaturan alat:
   ```
   config server https://script.google.com/macros/s/<ID deployment>/exec
   config anon studio
   config id XXXXXXXX
   config key <64 karakter heksadesimal>
   ```
   `anon` tidak dipakai server ini; isi apa saja agar pengaturan alat dianggap lengkap.
4. Daftarkan kartu murid: **Kartu murid → Tempel di alat** (pilih alat, murid menempelkan kartu dalam 90 detik) atau **Ketik UID**.
5. Atur jam (opsional) di sheet `SEKOLAH`, lihat bagian berikut.

### Catatan untuk firmware Cikaracak Hadir

Firmware itu awalnya dibuat untuk Supabase. Ada dua hal yang perlu disesuaikan **di repositori firmware** (bukan di sini) agar bisa memakai URL Apps Script:

- **Ikuti pengalihan 302.** Apps Script menjawab POST dengan 302 ke `script.googleusercontent.com`; jawabannya diambil dengan GET. Pada `HTTPClient` ESP32: `http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS)`.
- **Batas waktu dan panjang alamat.** Apps Script butuh 1–5 detik per permintaan (naikkan `setTimeout` ke ±15 detik), dan URL `/exec` panjangnya ±112 karakter, jadi buffer alamat server minimal 160 karakter.

Sertifikat akar yang dibutuhkan (Google Trust Services) sudah tercakup di firmware tersebut. Selama tap gagal terkirim, alat menyimpannya di antrean offline lalu mengirim ulang; server menolak tap ganda lewat `nonce`.

## Monitor Tap Piket — pemberitahuan di web (tanpa ubah firmware)

Studio menambahkan tab **Presensi kartu → Monitor tap · Piket** untuk peran
`piket`, `kesiswaan`, `kepsek`, `wakakur`, dan akun admin yang sah.

- Buka tab tersebut, tekan **Mulai pemantauan** sebelum mengetapkan kartu.
- Web mengambil **transaksi baru dari tab TAP** melalui operasi
  `{ aksi: "presensi", op: "pantauTap" }`; status `hadir`, `terlambat`,
  `pulang`, dan `pulang_awal` ditampilkan. Nomor identitas kartu/UID,
  nonce, kunci perangkat, dan PIN orang tua **tidak dikirim ke layar**.
- Transaksi lama menjadi *baseline*, agar tidak memicu pop-up palsu ketika
  monitor baru dinyalakan. Pengecekan sekitar **12 detik** hanya berjalan
  selama halaman dan tab aktif. Bukan push instan, bukan layanan latar belakang.
- Notifikasi muncul pada web sebagai toast dan panel transaksi terakhir.
  Tidak memerlukan izin notifikasi sistem operasi.
- Setelah mengubah `Code.gs` di editor Apps Script, wajib lakukan
  **Deploy → Manage deployments → Edit → New version**. Berkas GitHub yang
  baru **tidak otomatis** menggantikan web app `/exec` yang sudah dipublikasikan.
- Bila perlu melihat hasil di akun orang tua, buka portal dan muat ulang.
  Portal tidak memiliki push notification otomatis.

### Skenario rekaman hardware nyata

1. Pastikan perangkat ESP32-C3 yang sudah ada **mampu** mengirim ke
   Apps Script, termasuk redirect HTTP 302, alamat panjang, timeout, dan HMAC.
   Tidak ada perubahan firmware yang dilakukan oleh fitur Monitor Piket.
2. Gunakan data siswa/kartu uji yang memang fiktif.
3. Daftarkan alat di tab **Alat tap** dan kartu pada tab **Kartu murid**.
4. Pada sheet `GURU`, petugas yang dipakai merekam harus memiliki peran
   `piket` atau hak lain di atas. Simpan perubahan sesuai prosedur sekolah,
   kemudian **logout/login ulang** agar hak terbaru terbaca.
5. Login petugas → nyalakan Monitor Tap Piket → tempelkan kartu.
6. Pastikan tap berhasil dan tercatat di `TAP` serta `PRESENSI`;
   monitor akan memperlihatkan transaksi baru pada polling berikutnya.
7. Jika firmware yang ada **masih memakai endpoint Supabase dan tidak dapat
   mengikuti redirect Apps Script**, tap nyata **tidak akan muncul**
   hanya karena menu ini ditambah. Gunakan [Promo Lab](../promo/README.md)
   untuk demonstrasi simulasi yang jujur, atau kerjakan integrasi perangkat
   sebagai proyek terpisah dengan persetujuan pengelola.

**Kapasitas:** polling adalah permintaan Apps Script berulang. Buka satu
monitor petugas saja untuk video agar tidak membebani kuota server; matikan
setelah rekaman. Latensi dan kapasitas tergantung jaringan serta kuota
Google Apps Script.

## Aturan jam & hari sekolah

Diatur di sheet `SEKOLAH` (kolom Kunci–Nilai). Semua opsional:

| Kunci | Contoh | Bawaan |
|---|---|---|
| `presensi_masuk` | `07.00` | kegiatan pertama hari itu di `JADWAL` |
| `presensi_toleransi` | `10` (menit) | `0` |
| `presensi_pulang` | `14.00` | kegiatan terakhir hari itu di `JADWAL` |
| `presensi_pulang_jumat` | `11.00` | (per hari: `presensi_pulang_<hari>`) |
| `presensi_hari` | `Senin,Selasa,Rabu,Kamis,Jumat` | hari yang ada di `JADWAL` |
| `presensi_mulai` | `2027-01-04` | tanggal tap pertama; hari sebelumnya tidak dihitung di rekap |

Tanggal dengan agenda berjenis **libur** di `KALENDER` (sesuai tingkat) tidak dihitung sebagai hari sekolah.

**Penentuan hasil tap**

- Tap pertama sebelum jam pulang → **hadir**, atau **terlambat** bila melewati jam masuk + toleransi (dicatat berapa menit).
- Tap berikutnya ≥ 30 menit kemudian → **pulang** (atau **pulang_awal** sebelum jam pulang). Tap ulang < 30 menit → **sudah**.
- Tap lama dari antrean offline yang datang belakangan memperbaiki jam masuk.
- Tidak ada tap = **belum tercatat**, bukan Alpa. Wali kelas mengisi S/I/A/D (wajib keterangan untuk S, I, D), atau memakai tombol *Tandai yang belum tercatat sebagai Alpa*. Ada juga menu spreadsheet **Sekolah → Presensi: tandai Alpa hari ini**.
- Semua perubahan manual tercatat di sheet `LOG` (`presensi_ubah`, `presensi_alpa`, `kartu_daftar`, `kartu_cabut`, `alat_*`).

## Keamanan & privasi

- **UID kartu tidak disimpan.** Sheet `KARTU` hanya berisi *sidik* = HMAC-SHA256(UID, pepper). Pepper ada di Script Properties (`PEPPER_KARTU`).
- **Kunci alat** (32 byte) disimpan di Script Properties (`ALAT:<ID>`), tidak di sheet, jadi orang yang bisa membuka spreadsheet tidak bisa memalsukan tap. Bila bocor: *Alat tap → Kunci baru*.
- Alat tidak punya akun; setiap permintaan ditandatangani. Tanda yang salah → `tanda_salah`. Waktu tap > 5 menit di masa depan → `waktu_salah`; > 7 hari lalu → `kedaluwarsa`.
- Kartu MIFARE Classic/Ultralight bisa disalin oleh orang yang berniat. Presensi kartu adalah alat bantu administrasi, bukan bukti kehadiran mutlak; wali kelas tetap bisa mengoreksi.

## Protokol alat (untuk pengembang firmware)

**Firmware Cikaracak Hadir v0.4.1 dan lebih baru:** gunakan **POST langsung ke URL Web App `/exec`**, tanpa menambahkan `/rest/v1/rpc/`. Gunakan header `Content-Type: text/plain;charset=utf-8` dan body JSON dengan `aksi` bernilai `catat_tap` atau `lapor_alat`. Tanda tangan HMAC tetap dihitung dari field `p_...`, tidak termasuk `aksi`.

Jalur lama `POST <URL /exec>/rest/v1/rpc/<fungsi>` masih ditangani bila Google meneruskannya ke `doPost(e.pathInfo)`, tetapi pada sebagian deployment bisa menghasilkan **HTTP 401 atau HTML Drive “Halaman Tidak Ditemukan” sebelum kode dipanggil**. Karena itu jalur baru sengaja memakai endpoint root yang sama dengan login Studio.

### `catat_tap`

```json
{ "aksi": "catat_tap", "p_alat": "AB12CD34", "p_uid": "04A1B2C3", "p_waktu": 1765600200,
  "p_nonce": "k3J9xQ2mP0aZ7cVb", "p_offline": false, "p_tanda": "<64 hex>" }
```

- `p_uid`: 8, 14, atau 20 digit heksadesimal (4/7/10 byte).
- `p_waktu`: detik Unix (UTC) saat kartu ditempel; `0` bila alat belum tahu jam (server memakai jam server).
- `p_nonce`: 8–32 huruf/angka, unik per tap. Kirim ulang dengan nonce yang sama → jawaban yang sama + `"ulang": true`.
- `p_offline`: `true` untuk tap dari antrean.
- `p_tanda` = `hex(HMAC-SHA256(kunci_alat, pesan))`, dengan
  ```
  pesan = p_alat + "\n" + p_waktu + "\n" + p_nonce + "\n" + p_uid + "\n" + ("1" | "0")
  ```

Jawaban:

```json
{ "hasil": "terlambat", "jam": "07:25", "nama": "Bima", "terlambat_menit": 25 }
```

`hasil`: `hadir`, `terlambat`, `sudah`, `pulang`, `pulang_awal`, `terdaftar`, `kartu_terpakai`, `tidak_dikenal`, `libur`, `nonaktif`, `kedaluwarsa`, `waktu_salah`, `tanda_salah`, `format_salah`, `sibuk` (server sedang ramai; simpan ke antrean dan kirim ulang).

### `lapor_alat` (tiap ±5 menit)

```json
{ "aksi": "lapor_alat", "p_alat": "AB12CD34", "p_waktu": 1765600200, "p_versi": "1.4.0", "p_antrean": 0, "p_tanda": "<64 hex>" }
```

`pesan = p_alat + "\n" + p_waktu + "\n" + p_versi + "\n" + p_antrean`. Jawaban: `{ "hasil": "ok" | "nonaktif" | "waktu_salah", "waktu_server": 1765600201, "alat": "Gerbang depan", "sekolah": "…" }`. `p_waktu` harus berselisih ≤ 300 detik dari jam server.

### Jam

`GET <URL /exec>` menjawab `{ "ok": true, "waktu_server": <detik Unix> }`. Header HTTP `Date` juga bisa dipakai.

### Aksi untuk aplikasi (token login)

| `aksi` | `op` | Untuk |
|---|---|---|
| `presensi` | `hak`, `harian` (`kelas`, `tanggal`; `kelas: "@dampingan"` untuk guru wali), `rekap` (`kelas`, `dari`, `sampai`), `ubah` (`tanggal`, `siswa`, `status`, `alasan`), `alpaBelum` (`kelas`, `tanggal`) | staf sesuai hak |
| `kartuPresensi` | `alat`, `mulai` (`alat`, `siswa`), `cek`, `batal`, `manual` (`siswa`, `uid`), `cabut` (`siswa`) | wali kelas (kelasnya), kesiswaan, admin |
| `alatPresensi` | `daftar`, `buat` (`nama`, `titik`), `kunciBaru` (`id`), `atur` (`id`, `nama`, `aktif`), `hapus` (`id`) | kesiswaan, admin |
| `ortu` | — (bagian `kehadiran`) | orang tua |

## Batas

- Apps Script melayani tap satu per satu (kunci skrip). Antrean gerbang pagi ±1 tap / 2–4 detik per alat. Untuk sekolah besar, pasang lebih dari satu alat atau pertimbangkan server yang lebih cepat.
- Sheet `TAP` dan `PRESENSI` bertambah ±1 baris per murid per hari. Arsipkan (salin ke spreadsheet lain lalu kosongkan) tiap akhir tahun ajaran.
