# Studio Kontemplasi Guru

Ruang kerja digital untuk guru SMP: kalender dan minggu efektif, jadwal, CP 2025, Prota–Promes, dan **Kanvas RPM** untuk menyusun Rencana Pembelajaran Mendalam. Dilengkapi **database induk sekolah** di Google Spreadsheet (guru, mapel, kelas, siswa, jadwal, kalender, akun & peran), **bank soal & ujian CBT**, dan **portal orang tua**. Berikutnya: kanal komunikasi sekolah, buku kerja Guru Wali, dan aplikasi Android CBT.

- Aplikasi web progresif (PWA), bisa dipasang di HP/laptop dan berjalan **tanpa internet**.
- **Tanpa server** untuk fitur inti: data tersimpan di browser perangkat masing-masing.
- Gratis dan terbuka (lisensi MIT).

> **Data contoh.** Sekolah di repo ini adalah **SMP Negeri Contoh** dan semua nama guru adalah **fiktif**. Ganti isi `data.js` dengan data sekolah Anda sendiri.

## Fitur

Tanda: ✅ sudah ada · 🛠️ sedang dirancang (lihat [docs/ROADMAP.md](docs/ROADMAP.md))

Peran pengguna dan hak aksesnya: [apps-script/README.md → Peran & hak akses](apps-script/README.md#peran--hak-akses).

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

### ✅ Database induk, akun & peran

| Fitur | Keterangan |
|---|---|
| Database induk | Satu Google Spreadsheet: SEKOLAH, GURU, MAPEL, KELAS, SISWA, MENGAJAR, JADWAL, KALENDER, AKUN, PENGUMUMAN + tabel ujian. [Struktur & pemasangan](apps-script/README.md) |
| Sinkron Studio | Admin mengirim data Studio ke database sekali; perangkat guru lain **mengambil data sekolah** terbaru (guru, penugasan, jadwal, kalender) |
| Login guru & staf | Nama pengguna + sandi (dibuat admin, wajib diganti saat masuk pertama), sesi 6 jam, kunci sementara setelah 5 kali salah |
| Peran | admin, kepala sekolah, wakakur, kesiswaan, guru piket, guru mapel, guru BK; wali kelas & guru wali terbaca otomatis dari data kelas/siswa |
| Hak ujian | Guru membuat formatif/sumatif lingkup materi hanya untuk mapel & kelas yang diampu; **sumatif akhir** disusun tim mapel lalu **diperiksa & diterbitkan wakakur** |

### ✅ Portal orang tua

Halaman [`ortu/`](ortu/): masuk dengan **NISN anak + PIN**, lalu melihat **kehadiran** (hari ini, rekap semester, riwayat), wali kelas & guru wali, jadwal pelajaran anak, agenda sekolah, hasil ujian yang dibagikan guru (per TP), dan pengumuman. Orang tua bisa mengganti PIN sendiri.

### ✅ Presensi kartu MIFARE

Murid menempelkan kartu di alat gerbang (ESP32-C3/S3 + RC522, firmware terpisah). Jam masuk/pulang dan keterlambatan tercatat di database sekolah; wali kelas melengkapi Sakit/Izin/Alpa; kesiswaan mengelola alat dan kartu; orang tua melihat kehadiran anak di portal. UID kartu tidak disimpan. Pemasangan & protokol alat: [docs/PRESENSI-MIFARE.md](docs/PRESENSI-MIFARE.md).

### ✅ Bank soal & ujian CBT

| Fitur | Keterangan |
|---|---|
| Impor soal dari Word | Baca `.docx` langsung di browser: teks berformat, **gambar**, **persamaan Equation Editor** (tampil sebagai MathML), tabel, penomoran manual atau otomatis; layar review sebelum disimpan. [Contoh format](cbt/contoh-format-soal.docx) |
| Jenis soal | Pilihan ganda, PG kompleks, benar–salah, isian singkat, uraian; skor dan pembahasan per soal |
| Bank soal | Tersimpan di perangkat guru, saring per mapel/kelas/bab, ubah soal, ekspor/impor JSON |
| Paket ujian | Jenis (formatif, sumatif lingkup materi, SAS, SAT, SAJ), elemen CP & TP yang diukur, kelas peserta, durasi, jadwal, acak soal & pilihan, batas pelanggaran, tampil di portal orang tua, pratinjau sebagai murid |
| Server Google Sheets | [`apps-script/Code.gs`](apps-script/Code.gs): paket, peserta, sesi, jawaban, hasil, log di Spreadsheet sekolah |
| Token sesi | 6 karakter, berganti otomatis tiap 15 menit; token lama masih diterima 5 menit |
| Halaman ujian murid | [`ujian/`](ujian/): satu soal per layar, navigasi nomor, ragu-ragu, ukuran huruf, timer, simpan otomatis & tetap jalan saat sinyal putus |
| Anti-nyontek (web) | Deteksi pindah aplikasi/tab, keluar layar penuh, layar dibagi, masuk dari HP lain → ujian **terkunci** sampai pengawas memberi kode buka; melewati batas → dikumpulkan otomatis |
| Halaman pengawas | [`ujian/pengawas.html`](ujian/pengawas.html): masuk dengan akun guru atau kunci pengawas; token aktif, murid terkunci + kode buka, progres, sinyal hilang |
| Koreksi & analisis | Skor otomatis, skor uraian diisi guru, analisis butir (tingkat kesukaran, daya beda, sebaran jawaban) |

### 🛠️ Aplikasi Android CBT

Penguncian penuh di Android (*screen pinning*, blokir tangkapan layar, tolak aplikasi melayang). Halaman ujian sudah menyediakan jembatan `window.CBTNative` / `window.CBT_native` untuk aplikasi ini. Lihat [ROADMAP](docs/ROADMAP.md#aplikasi-android-cbt).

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

Komunikasi komunitas sekolah dengan pola seperti **PILAR Pulse**, memakai akun dan peran dari database induk.

| Kanal | Peserta |
|---|---|
| Ruang Guru | Semua guru dan tenaga kependidikan |
| Kanal Kelas | Guru wali/wali kelas dan orang tua satu kelas (mode pengumuman atau diskusi) |
| Pesan langsung | Guru ↔ orang tua, dalam jam layanan yang diatur sekolah |
| Pengumuman sekolah | Kepala sekolah/operator ke semua |

Akun dan peran memakai database induk yang sudah ada (orang tua masuk dengan NISN + PIN). Tidak ada daftar publik, dan admin sekolah bisa memoderasi.

## Memakai server sekolah & CBT

1. Pasang server sekali: ikuti [apps-script/README.md](apps-script/README.md) (Spreadsheet baru → tempel `Code.gs` → menu **Sekolah → Siapkan** → Deploy web app → admin kirim data Studio → buat akun guru & PIN orang tua).
2. Guru membuka Studio → layar **Masuk** → nama pengguna + sandi dari admin. Data sekolah (guru, jadwal, kalender) terambil otomatis; menu yang tampil sesuai perannya.
3. **Impor dari Word** → periksa → simpan ke bank → pilih soal → **Buat paket** (pilih jenis, elemen CP, TP) → **Terbitkan** (formatif) atau **Ajukan ke wakakur** (sumatif akhir).
4. Bagikan tautan ujian ke murid, tautan pengawas ke guru pengawas, dan tautan portal ke orang tua.
5. Setelah ujian: nilai uraian di sheet `HASIL`, lalu **Sekolah → CBT: analisis butir**.

> Bank soal tersimpan di perangkat guru. Gunakan tombol **Ekspor bank** untuk cadangan atau berbagi ke rekan.

## Masuk & mode demo

- **Dengan server sekolah**: Studio dibuka dengan layar **Masuk**. Alamat server cukup diisi sekali (atau bagikan tautan `…/studio-kontemplasi/?s=<ID deployment>`). Menu menyesuaikan peran: *Auto Jadwal* untuk wakakur/admin, *Data Guru* untuk wakakur/kepsek/admin, dan seterusnya. Akun, server, sinkron data, dan tautan berbagi ada di menu **Akun → Akun & server**.
- **Mode demo** (tanpa server): di layar Masuk pilih *Buka mode demo* untuk mencoba semua fitur dengan data contoh fiktif.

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
cbt.js                 menu Bank Soal & CBT (sisi guru)
presensi.js            menu Presensi kartu (harian, rekap, kartu murid, alat tap)
cbt/docx-soal.js       pembaca soal Word (.docx) → HTML + MathML
cbt/contoh-format-soal.docx   contoh format soal
ujian/                 halaman ujian murid & halaman pengawas
ortu/                  portal orang tua
apps-script/           server sekolah: database induk + akun + CBT (Google Apps Script)
docs/ROADMAP.md        peran pengguna, Android CBT, Guru Wali, Kanal Sekolah
docs/PRESENSI-MIFARE.md   presensi kartu: hak, pemasangan, protokol alat
```

## Privasi

- Fitur inti tidak mengirim data ke mana pun.
- Repo ini tidak berisi data murid, NIP, atau nama guru asli. Daftar peserta contoh di `Code.gs` sepenuhnya fiktif.
- Fitur yang butuh server (database induk, CBT, portal orang tua) memakai Spreadsheet **milik sekolah sendiri**. Sandi & PIN disimpan sebagai hash; kunci rahasia tidak pernah ditaruh di berkas yang dibuka browser.

## Dukung pengembang

Studio Kontemplasi gratis untuk sekolah mana pun, dan semua fiturnya tetap gratis. Dukungan sifatnya sukarela, tidak membuka fitur tambahan, dan tidak pernah ditampilkan di dalam aplikasi yang dipakai murid. Berbagi aplikasi ini ke rekan guru dan mengirim masukan juga sudah sangat membantu.

Kalau Bapak/Ibu ingin ikut membantu biaya perangkat uji dan hosting, dukungan bisa dikirim lewat QRIS pribadi pengembang berikut. QRIS ini bukan rekening sekolah atau dinas. Berapa pun jumlahnya, terima kasih banyak.

<p align="center"><img src="docs/gambar/qris-dukungan.png" alt="QRIS dukungan pengembang Studio Kontemplasi" width="260"></p>

Nama penerima di aplikasi pembayaran harus **Kamonesan, Apps & Embedde**, NMID **ID1026641975259**. Kalau yang muncul berbeda, jangan lanjutkan pembayaran dan kabari kami lewat Issue.

## Proyek terkait

- [PILAR Hub](https://github.com/tomrzetd/berangkatin-pilar): kumpulan lab dan aplikasi belajar interaktif; pola **Pulse** dan aplikasi native-nya menjadi acuan Kanal Sekolah dan Android CBT.

## Lisensi

[MIT](LICENSE). Rumusan CP di `cp.json` bersumber dari dokumen resmi Kemendikdasmen.
