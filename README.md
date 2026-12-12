# Studio Kontemplasi Guru

Ruang kerja digital untuk guru SMP: kalender dan minggu efektif, jadwal, CP 2025, Prota–Promes, dan **Kanvas RPM** untuk menyusun Rencana Pembelajaran Mendalam. Ke depan akan dilengkapi bank soal & ujian CBT, buku kerja Guru Wali, dan kanal komunikasi sekolah.

- Aplikasi web progresif (PWA), bisa dipasang di HP/laptop dan berjalan **tanpa internet**.
- **Tanpa server** untuk fitur inti: data tersimpan di browser perangkat masing-masing.
- Gratis dan terbuka (lisensi MIT).

> **Data contoh.** Sekolah di repo ini adalah **SMP Negeri Contoh** dan semua nama guru adalah **fiktif**. Ganti isi `data.js` dengan data sekolah Anda sendiri.

## Fitur

Tanda: ✅ sudah ada · 🛠️ sedang dirancang (lihat [docs/ROADMAP.md](docs/ROADMAP.md))

### ✅ Perencanaan pembelajaran

| Fitur | Keterangan |
|---|---|
| Beranda | Jadwal mengajar hari ini dan agenda terdekat untuk guru yang dipilih |
| Kalender & minggu efektif | Kaldik, libur, asesmen; minggu efektif dihitung per kelas |
| Jadwal | Jadwal per kelas dan per guru, impor/ekspor `.xlsx` |
| Auto Jadwal | Penyusun jadwal otomatis dengan jam libur dan preferensi guru |
| Data Guru | Penugasan mengajar, tugas tambahan, NIP (tersimpan lokal) |
| CP 2025 | 532 rumusan Capaian Pembelajaran (Keputusan Kepala BSKAP No. 046/H/KR/2025) |
| Prota & Promes | Program tahunan dan semester dari minggu efektif |
| Kanvas RPM | Editor node RPM pembelajaran mendalam (memahami → mengaplikasi → merefleksi), ekspor Word `.doc` |
| Data & cadangan | Ekspor/impor seluruh data ke satu berkas cadangan |

### 🛠️ Bank soal & ujian CBT

| Fitur | Keterangan |
|---|---|
| Impor soal dari Word | Baca `.docx` di browser: teks, **gambar**, **persamaan (Equation Editor)**, tabel; layar review sebelum disimpan |
| Bank soal | Butir terhubung ke mapel, kelas, bab/TP, level kognitif |
| Paket ujian & token | Acak soal/pilihan, durasi, **token sesi** yang berganti berkala |
| Database Google Sheets | Paket, soal, jawaban, dan log disimpan di Spreadsheet sekolah lewat **Apps Script** |
| Halaman ujian (web) | Offline-first, jawaban dikirim berkala, deteksi pindah tab/keluar layar penuh → ujian terkunci sampai pengawas memasukkan token |
| **Aplikasi Android CBT** | Mode ujian terkunci: *screen pinning*/kiosk, blokir tangkapan layar, tolak layar terbagi & aplikasi melayang, laporan pelanggaran ke pengawas |
| Koreksi & analisis butir | Skor otomatis PG, rubrik uraian, tingkat kesukaran & daya beda |

### 🛠️ Guru Wali

Mendukung tugas Guru Wali (Permendikdasmen No. 11 Tahun 2025): pendampingan akademik serta pengembangan kompetensi, keterampilan, dan karakter murid dampingan.

| Fitur | Keterangan |
|---|---|
| Murid dampingan | Daftar murid per guru wali (data tersimpan di perangkat/server sekolah, **tidak pernah di repo**) |
| Rencana & catatan pertemuan | Pertemuan individu/kelompok, topik, tindak lanjut |
| Pantauan perkembangan | Ringkasan capaian per TP dari CBT, kehadiran, catatan karakter |
| Rujukan ke BK | Teruskan kasus ke guru BK dengan catatan terbatas |
| Laporan semester | Rekap pertemuan, catatan perkembangan, rekomendasi; ekspor Word |

### 🛠️ Kanal Sekolah (berbasis web)

Komunikasi komunitas sekolah dengan pola seperti **PILAR Pulse** (Supabase, opt-in, aturan akses di database).

| Kanal | Peserta |
|---|---|
| Ruang Guru | Semua guru dan tenaga kependidikan |
| Kanal Kelas | Guru wali/wali kelas dan orang tua satu kelas (mode pengumuman atau diskusi) |
| Pesan langsung | Guru ↔ orang tua, dalam jam layanan yang diatur sekolah |
| Pengumuman sekolah | Kepala sekolah/operator ke semua |

Orang tua bergabung lewat **kode undangan** dari guru wali. Tidak ada daftar publik, dan admin sekolah bisa memoderasi.

## Menjalankan

```bash
python -m http.server 8080
# buka http://localhost:8080 di Chrome/Edge → menu ⋮ → "Instal aplikasi"
```

Membuka `index.html` langsung (`file://`) tidak disarankan: daftar CP dan mode offline membutuhkan alamat web.

### GitHub Pages

1. Push repo ini ke GitHub.
2. **Settings → Pages → Deploy from a branch**, pilih `main` dan folder `/ (root)`.
3. Buka `https://<username>.github.io/<nama-repo>/`, lalu instal sebagai aplikasi.

## Menyesuaikan untuk sekolah Anda

Semua data sekolah ada di `data.js` (objek `window.DATA`):
- `sekolah`: nama, alamat, kepala sekolah, visi–misi
- `guru`: kode, nama, golongan, tugas tambahan, penugasan (`ajar`)
- `mapel`, `kelas`, `jadwal`, `events` (kalender), `menitJP`

Setelah mengubah data, ganti nama cache di `sw.js` (konstanta `C`) agar perangkat yang sudah memasang aplikasi mengambil versi baru.

## Struktur berkas

```
index.html             tampilan dan gaya
app.js                 beranda, kalender, jadwal, CP, prota-promes, data
canvas.js              Kanvas RPM (editor node) + ekspor Word
engine.js, matrix.js   penyusun jadwal otomatis
xlsx.js                baca/tulis .xlsx sederhana (tanpa pustaka luar)
data.js                data sekolah contoh
cp.json                rumusan CP 2025
sw.js, manifest.webmanifest   mode offline dan pemasangan PWA
docs/ROADMAP.md        rancangan CBT, Android, Guru Wali, Kanal Sekolah
```

## Privasi

- Fitur inti tidak mengirim data ke mana pun.
- Repo ini tidak berisi data murid, NIP, atau nama guru asli.
- Fitur yang butuh server (CBT, Kanal Sekolah) memakai Spreadsheet/proyek Supabase **milik sekolah sendiri**. Kunci rahasia tidak pernah ditaruh di berkas yang dibuka browser.

## Dukung pengembang

Studio Kontemplasi gratis untuk sekolah mana pun, dan semua fiturnya tetap gratis. Dukungan sifatnya sukarela, tidak membuka fitur tambahan, dan tidak pernah ditampilkan di dalam aplikasi yang dipakai murid. Berbagi aplikasi ini ke rekan guru dan mengirim masukan juga sudah sangat membantu.

Kalau Bapak/Ibu ingin ikut membantu biaya perangkat uji dan hosting, dukungan bisa dikirim lewat QRIS pribadi pengembang berikut. QRIS ini bukan rekening sekolah atau dinas. Berapa pun jumlahnya, terima kasih banyak.

<p align="center"><img src="docs/gambar/qris-dukungan.png" alt="QRIS dukungan pengembang Studio Kontemplasi" width="260"></p>

Nama penerima di aplikasi pembayaran harus **Kamonesan, Apps & Embedde**, NMID **ID1026641975259**. Kalau yang muncul berbeda, jangan lanjutkan pembayaran dan kabari kami lewat Issue.

## Proyek terkait

- [PILAR Hub](https://github.com/tomrzetd/berangkatin-pilar): kumpulan lab dan aplikasi belajar interaktif; pola **Pulse** dan aplikasi native-nya menjadi acuan Kanal Sekolah dan Android CBT.

## Lisensi

[MIT](LICENSE). Rumusan CP di `cp.json` bersumber dari dokumen resmi Kemendikdasmen.
