# Server CBT (Google Spreadsheet + Apps Script)

Server ujian Studio Kontemplasi berjalan di Google Spreadsheet milik sekolah. Tidak perlu hosting atau biaya.

## Memasang (± 10 menit, sekali saja)

1. Buat **Google Spreadsheet baru** dengan akun sekolah/guru, misalnya "CBT SMP Negeri Contoh 2026/2027".
2. Buka **Extensions → Apps Script**. Hapus isi `Code.gs`, tempel seluruh isi [`Code.gs`](Code.gs), lalu simpan.
3. (Opsional) Di **Project Settings**, centang *Show "appsscript.json"* lalu samakan isinya dengan [`appsscript.json`](appsscript.json) (zona waktu Asia/Jakarta).
4. Kembali ke spreadsheet dan muat ulang halaman. Muncul menu **CBT**. Pilih **CBT → 1. Siapkan sistem**, lalu beri izin.
   Sistem membuat sheet `PESERTA`, `PAKET`, `SOAL`, `SESI`, `JAWABAN`, `HASIL`, `LOG`, folder Drive untuk berkas soal, dan pemicu penggantian token tiap 15 menit.
5. **Deploy → New deployment → Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**

   Salin URL yang berakhiran `/exec`.
6. **CBT → 2. Tampilkan kunci** menampilkan:
   - **Kunci admin**: diisi di Studio (menu Bank Soal & CBT → Server). Rahasiakan.
   - **Kunci pengawas**: untuk halaman pengawas.
7. Ganti isi sheet **PESERTA** dengan data sekolah: `ID peserta | Nama | Kelas | No. absen`. ID peserta adalah nomor yang diketik murid saat masuk (misalnya `9A-07` atau NISN). Data bawaan hanya contoh **fiktif**.

> Setiap kali `Code.gs` diperbarui, buat versi baru: **Deploy → Manage deployments → Edit → Version: New version**. URL `/exec` tidak berubah.

## Alur ujian

```
Guru (Studio)            Server (Spreadsheet)              Murid (HP/laptop)            Pengawas
───────────────          ────────────────────              ─────────────────            ────────
Impor Word → bank soal
Susun paket ─ terbitkan ─► PAKET + berkas soal di Drive
                           token baru tiap 15 menit ─────────────────────────────────► melihat token
                                                   ◄── nomor peserta + token ── masuk
                           SESI dibuat, soal tanpa kunci ──► mengerjakan, simpan berkala
                                                   ◄── pindah aplikasi/tab ── terkunci
                           kode buka dibuat ─────────────────────────────────────────► kode buka
                                                   ◄── kode buka ── lanjut
                           koreksi otomatis → HASIL ◄── kumpulkan
Analisis butir (menu CBT)
```

## Sheet

| Sheet | Isi |
|---|---|
| `PESERTA` | Daftar murid. Kolom Kelas harus sama dengan kelas di paket (mis. `9A`). |
| `PAKET` | Satu baris per paket: jadwal buka/tutup, token, pengaturan acak, batas pelanggaran. Kolom **Aktif** bisa diubah langsung. |
| `SOAL` | Ringkasan soal per paket untuk diperiksa. Soal lengkap (dengan gambar & rumus) ada di folder Drive. |
| `SESI` | Satu baris per murid per paket: status `AKTIF` / `TERKUNCI` / `SELESAI`, pelanggaran, kode buka. |
| `JAWABAN` | Jawaban terakhir tiap sesi (JSON). |
| `HASIL` | Skor otomatis. Isi **kolom H (Skor uraian)** untuk soal uraian; kolom Nilai menghitung ulang otomatis. |
| `LOG` | Semua kejadian: mulai, masuk ulang, pelanggaran, buka kunci, selesai. |
| `ANALISIS` | Dibuat lewat menu **CBT → Analisis butir**: tingkat kesukaran, daya beda, sebaran jawaban. |

## Penilaian

- **PG / benar–salah**: benar = skor penuh.
- **PG kompleks**: semua benar = skor penuh; sebagian = (jumlah benar − jumlah salah pilih) ÷ jumlah kunci × skor, minimal 0.
- **Isian**: cocok dengan salah satu kunci (huruf besar/kecil dan spasi diabaikan; angka `0,5` = `0.5`).
- **Uraian**: dinilai guru di sheet `HASIL`.

## Batas dan saran

- Apps Script punya batas eksekusi bersamaan. Halaman ujian menyimpan jawaban di perangkat dan mengirimnya setiap 30–50 detik (bukan per klik) agar server tidak kewalahan. Untuk ujian serentak ratusan murid, uji coba dulu dengan satu angkatan, dan sebaiknya pakai akun **Google Workspace for Education** sekolah.
- Jangan mengurutkan atau menghapus baris `SESI`/`JAWABAN` saat ujian berlangsung.
- Halaman web **tidak bisa memblokir** murid pindah aplikasi; halaman hanya mendeteksi, mencatat, dan mengunci. Untuk penguncian penuh di Android, lihat rencana aplikasi Android CBT di [`docs/ROADMAP.md`](../docs/ROADMAP.md).
- Kunci admin memberi akses menerbitkan soal dan melihat hasil. Jika bocor, pakai menu **CBT → Buat kunci baru**.

## API (untuk pengembang)

`POST` ke URL `/exec` dengan body JSON (Content-Type `text/plain` agar tidak memicu CORS preflight):

| `aksi` | Peran | Isi |
|---|---|---|
| `ping` | siapa saja | versi server |
| `masuk` | murid | `id_peserta`, `token`, `perangkat` → sesi + soal (tanpa kunci) |
| `simpan` | murid | `sesi`, `jawaban`, `ragu` |
| `status` | murid | `sesi` |
| `lapor` | murid | `sesi`, `kejadian`, `jenis` (`pelanggaran`/`info`) |
| `buka` | murid | `sesi`, `kode` |
| `selesai` | murid | `sesi`, `jawaban` |
| `publikasi` | admin | `kunci`, `paket`, `soal`, `paksa?` |
| `daftarPaket`, `aturPaket`, `hasil` | admin | `kunci`, … |
| `monitor`, `tokenBaru` | pengawas/admin | `kunci`, `id?` |
