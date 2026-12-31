# Server sekolah (Google Spreadsheet + Apps Script)

Satu Google Spreadsheet menjadi **database induk sekolah** untuk semua fitur Studio Kontemplasi: data guru, mapel, kelas, siswa, jadwal, kalender, akun & peran, ujian CBT, dan portal orang tua. Tidak perlu hosting atau biaya.

## Memasang (± 15 menit, sekali saja)

1. Buat **Google Spreadsheet baru** dengan akun sekolah, misalnya "Database SMP Negeri Contoh".
2. **Extensions → Apps Script**. Hapus isi `Code.gs`, tempel isi Code.gs dari paket server sekolah, simpan. (Opsional: samakan `appsscript.json`.)
3. Muat ulang spreadsheet → menu **Sekolah → 1. Siapkan / perbarui sistem** → beri izin.
4. **Deploy → New deployment → Web app** — *Execute as*: **Me**, *Who has access*: **Anyone**. Salin URL `/exec` (bukan yang memuat `/a/nama-domain/`).
5. Buka Studio. Di layar **Masuk**, buka *Admin pemasangan*, isi alamat server dan **kunci admin** (menu **Sekolah → 2**), lalu di menu **Akun & server** tekan **Kirim data Studio ke database**. Tabel GURU, MAPEL, KELAS, MENGAJAR, JADWAL, KALENDER terisi.
6. Lengkapi di spreadsheet:
   - **GURU.Peran**: `admin`, `kepsek`, `wakakur`, `guru`, `bk` (boleh lebih dari satu, pisahkan koma). Terisi otomatis dari tugas tambahan, periksa lagi.
   - **KELAS.Wali kelas** dan **SISWA.Guru wali** (kode guru). Untuk awal bisa pakai menu **Isi otomatis wali kelas & guru wali**, lalu sesuaikan dengan SK.
   - **SISWA**: ganti data contoh (fiktif) dengan data sekolah. Kolom NISN wajib untuk portal orang tua.
7. Menu **Buat akun guru & staf** → sheet `CETAK_AKUN` (nama pengguna + sandi awal). Menu **Buat PIN orang tua** → sheet `CETAK_PIN`. Bagikan, lalu **hapus kedua sheet itu**.

**Meningkatkan dari server CBT 0.4**: tempel `Code.gs` baru, jalankan menu 1 lagi (sheet `PESERTA` dipindah ke `SISWA`, kolom baru `PAKET` ditambahkan), lalu **Deploy → Manage deployments → Edit → Version: New version**. URL `/exec` tidak berubah.

## Struktur database

| Sheet | Isi | Diisi oleh |
|---|---|---|
| `SEKOLAH` | nama, NPSN, alamat, kepala sekolah, tahun ajaran, semester (kunci–nilai) | admin / Studio |
| `GURU` | kode, nama, NIP, golongan, tugas tambahan, **peran**, aktif | Studio → admin |
| `MAPEL` | ID, nama, singkatan, JP/minggu, kode CP | Studio |
| `KELAS` | kelas, tingkat, **wali kelas** | Studio → admin |
| `SISWA` | ID siswa, **NISN**, nama, L/P, kelas, no. absen, **guru wali**, aktif | admin |
| `MENGAJAR` | kode guru × mapel × kelas (satu baris per kelas) | Studio |
| `JADWAL` | hari, jam ke, mulai, selesai, jenis, kelas, mapel, kode guru, label | Studio |
| `KALENDER` | agenda/kaldik per tingkat | Studio |
| `AKUN` | nama pengguna, jenis (staf/ortu), ref, hash sandi/PIN, wajib ganti, aktif | menu Sekolah |
| `PENGUMUMAN` | tanggal, judul, isi, **untuk** (`semua`, `guru`, `ortu`, `kelas:9A`, `tingkat:9`), oleh, aktif | admin/kepsek |
| `PAKET` · `SOAL` · `SESI` · `JAWABAN` · `HASIL` · `LOG` | ujian CBT (lihat bawah) | otomatis |
| `ALAT` · `KARTU` · `PRESENSI` · `TAP` | presensi kartu MIFARE: alat tap, sidik kartu ↔ siswa, presensi harian, log tap. [Rincian](../docs/PRESENSI-MIFARE.md) | alat + Studio |

Sandi dan PIN disimpan sebagai *hash* bergaram, tidak pernah dalam bentuk asli (kecuali di sheet CETAK sementara).

## Peran & hak akses

| Peran | Masuk dengan | Hak |
|---|---|---|
| **Admin** | akun (peran `admin`) atau kunci admin | semua, termasuk kirim data induk |
| **Kepala sekolah** | akun | melihat semua paket dan hasil |
| **Wakakur** | akun | memeriksa, menerbitkan, atau mengembalikan **sumatif akhir**; melihat semua paket & hasil |
| **Guru mapel** | akun | membuat **formatif / sumatif lingkup materi** hanya untuk mapel & kelas yang diampu (tabel MENGAJAR); menyusun & **mengajukan sumatif akhir** untuk mapel di tingkat yang diampu; melihat hasil paketnya |
| **Wali kelas** | akun (otomatis dari KELAS) | melihat hasil semua mapel di kelas perwaliannya; presensi kelasnya (isi S/I/A/D, daftarkan kartu) |
| **Guru wali** | akun (otomatis dari SISWA) | melihat hasil murid dampingannya |
| **Kesiswaan** | akun (peran `kesiswaan`) | presensi semua kelas, kartu murid, alat tap |
| **Guru piket** | akun (peran `piket`) | melihat & mengisi presensi semua kelas |
| **Guru BK** | akun (peran `bk`) | melihat presensi semua kelas; catatan BK (berikutnya) |
| **Pengawas** | akun guru mana pun, atau kunci pengawas | token, murid terkunci, kode buka |
| **Orang tua** | NISN anak + PIN 6 angka | portal orang tua: anak sendiri saja |
| **Murid** | nomor peserta / NISN + token ujian | mengerjakan ujian |

### Alur sumatif akhir (SAS / SAT / SAJ)

```
Guru pengampu mapel (tim mapel per tingkat)          Wakakur                         Murid
──────────────────────────────────────────          ───────                         ─────
susun paket di Studio, jenis "Sumatif akhir" ──► status DIAJUKAN (belum bisa dikerjakan)
                                                  Periksa (pratinjau soal + kunci)
                                ◄── Kembalikan + catatan  (status DIKEMBALIKAN, guru memperbaiki & mengajukan ulang)
                                                  Setujui & terbitkan + jadwal ──► status TERBIT → token → ujian
```

Formatif dan sumatif lingkup materi langsung **TERBIT** oleh guru pengampu. Setiap paket mencatat **jenis**, **elemen CP**, dan **TP** yang diukur.

## Portal orang tua (`ortu/`)

Orang tua masuk dengan NISN anak + PIN, lalu melihat: wali kelas & guru wali, jadwal pelajaran kelas anak (per hari), agenda/kalender sekolah, hasil ujian (paket yang ditandai *Tampilkan hasil di portal orang tua*; nilai uraian muncul setelah guru mengisi skornya), dan pengumuman untuk semua/ortu/kelas/tingkat anak. Orang tua bisa mengganti PIN sendiri.

## Ujian CBT

| Sheet | Isi |
|---|---|
| `PAKET` | jadwal buka–tutup, token, acak, batas pelanggaran, **jenis, kode mapel, elemen CP, TP, status, pembuat, disetujui oleh, tampil ke ortu** |
| `SOAL` | ringkasan soal per paket (soal lengkap dengan gambar & rumus di folder Drive) |
| `SESI` | per murid per paket: `AKTIF` / `TERKUNCI` / `SELESAI`, pelanggaran, kode buka |
| `JAWABAN` | jawaban terakhir tiap sesi |
| `HASIL` | skor otomatis; isi **kolom H** untuk uraian, nilai menghitung ulang |
| `LOG` | semua kejadian, termasuk paket diajukan/disetujui/dikembalikan |

Penilaian: PG/benar–salah penuh atau 0; PG kompleks sebagian = (benar − salah pilih) ÷ jumlah kunci; isian cocok dengan salah satu kunci (angka `0,5` = `0.5`); uraian dinilai guru. Analisis butir lewat menu **Sekolah → CBT: analisis butir**.

## Batas dan saran

- Apps Script punya batas eksekusi bersamaan. Halaman ujian menyimpan jawaban di perangkat dan mengirim berkala (30–50 detik). Untuk ujian serentak ratusan murid, uji coba dulu dan sebaiknya pakai akun Google Workspace for Education sekolah.
- Sesi login guru/orang tua berlaku 6 jam sejak aktivitas terakhir. Lima kali salah sandi/PIN → dikunci 10 menit.
- Jangan mengurutkan/menghapus baris `SESI`/`JAWABAN` saat ujian berlangsung.
- Halaman web tidak bisa memblokir pindah aplikasi; hanya mendeteksi dan mengunci. Lihat rencana aplikasi Android di [`docs/ROADMAP.md`](../docs/ROADMAP.md).

## API (untuk pengembang)

`POST` ke URL `/exec`, body JSON, Content-Type `text/plain`. Aksi yang butuh login memakai `token` (dari `login`/`loginOrtu`) atau `kunci` admin.

| Kelompok | `aksi` |
|---|---|
| umum | `ping` |
| murid | `masuk`, `simpan`, `status`, `lapor`, `buka`, `selesai` |
| akun | `login`, `loginOrtu`, `saya`, `logout`, `gantiSandi` |
| data induk | `dataSekolah` (staf), `kirimDataSekolah` (admin) |
| CBT guru/wakakur | `publikasi`, `daftarPaket`, `paketDetail`, `setujui` (`tolak: true` untuk mengembalikan), `aturPaket`, `hasil` |
| pengawas | `monitor`, `tokenBaru` (akun staf atau kunci pengawas) |
| orang tua | `ortu` (termasuk `kehadiran`) |
| presensi | `presensi`, `kartuPresensi`, `alatPresensi` — lihat [PRESENSI-MIFARE.md](../docs/PRESENSI-MIFARE.md) |
| alat tap | `POST …/exec` + JSON `aksi: "catat_tap"` atau `aksi: "lapor_alat"` (HMAC kunci alat; firmware Hadir v0.4.1+) |

## Diagnostik POST alat (tanpa kartu dan tanpa menulis transaksi)

Setelah `Code.gs` v0.8.0 disimpan dan **Manage deployments → Edit → New version → Deploy**, uji dari Windows PowerShell:

```powershell
$url = 'https://script.google.com/macros/s/ID_DEPLOYMENT/exec'
$payload = '{"aksi":"lapor_alat"}'
Invoke-RestMethod -Uri $url -Method Post -ContentType 'text/plain;charset=utf-8' -Body $payload
```

Respons `hasil: format_salah` adalah **hasil yang tepat**: permintaan anonim telah mencapai `doPost`, tetapi isinya sengaja tidak memiliki ID/HMAC. Tidak ada transaksi yang dicatat. Jika muncul HTML Drive, HTTP 401, atau halaman login, cek akses deployment serta **Executions**, dan pastikan URL hanya berakhir `/exec`. GET Incognito sukses tidak otomatis menjamin POST berhasil.

**Backend firmware:** untuk Studio, firmware v0.4.1+ menambah field `aksi` dan mengirim ke `/exec` tepat. Supabase tetap memakai RPC PostgREST. Aplikasi web guru tetap menggunakan endpoint `/exec` yang sama seperti sebelumnya.

## Registrasi Studio

Server 0.8.0 membaca kunci `lisensi` pada sheet `SEKOLAH`. Nilai awal `demo`. Token yang tidak cocok dengan identitas staf, alat aktif, dan spreadsheet mempertahankan atribusi. Gunakan paket server dari pengelola aplikasi. Jangan memasukkan kunci penerbit atau kunci perangkat ke dalam sheet.

Untuk memperbarui instalasi, gunakan proyek Apps Script dan deployment yang sama agar URL dan Script Properties tetap berlaku. Periksa respons GET dari URL Web App dan lakukan uji login sebelum menerima tap.
