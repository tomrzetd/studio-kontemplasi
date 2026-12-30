# Studio Kontemplasi Guru

### Satu ruang kerja yang menyatukan perencanaan, asesmen, layanan sekolah, dan keluarga

**Bukan sekadar memindahkan administrasi ke layar. Studio Kontemplasi berusaha mengembalikan waktu dan perhatian kepada hal terpenting dalam pendidikan: manusia yang sedang belajar.**

Studio Kontemplasi Guru adalah aplikasi web progresif (PWA) yang membantu kepala sekolah, wakasek kurikulum, guru, petugas piket, operator, dan orang tua menjalankan peran mereka melalui alur yang lebih tertata. Dari CP–Prota–Promes dan Rencana Pembelajaran Mendalam sampai CBT dan presensi kartu, setiap fitur dirancang untuk mengurangi pekerjaan berulang, memperjelas informasi, dan menyambungkan proses yang sebelumnya tersebar.

> *Teknologi pendidikan tidak menjadi berharga hanya karena terlihat canggih. Nilainya lahir ketika satu pekerjaan menjadi lebih ringan, satu keputusan lebih jernih, atau satu anak memperoleh perhatian lebih baik.*

**Gratis · Berlisensi MIT · PWA di komputer dan HP · Data contoh seluruhnya fiktif**

## Nilai, fitur, dan kemudahan bagi setiap pengguna

| Pengguna | Nilai yang didapatkan | Fitur yang memudahkan |
| --- | --- | --- |
| **Kepala sekolah** | Memantau ritme sekolah dan memperoleh informasi untuk pengambilan keputusan | Agenda sekolah, jadwal, data induk, presensi lintas kelas |
| **Wakasek bidang kurikulum** | Menyusun pekerjaan kurikulum lebih sistematis dan mengurangi pengulangan | Kalender efektif, auto jadwal, CP, Prota–Promes, peninjauan/persetujuan paket asesmen |
| **Guru mata pelajaran** | Lebih banyak waktu untuk pembelajaran dan refleksi | Jadwal pribadi, Kanvas RPM, bank soal, impor DOCX, CBT dan analisis hasil |
| **Guru piket / kesiswaan** | Melihat kedatangan dan kepulangan siswa tanpa menyusun rekap dari nol | Presensi kartu, koreksi beralasan, rekap, **Monitor Tap Piket** dengan pemberitahuan visual |
| **Wali kelas, guru BK, guru wali** | Menguatkan tindak lanjut dari informasi kehadiran dan perkembangan murid | Presensi sesuai hak; fitur Guru Wali yang lebih lengkap masih dalam roadmap |
| **Operator sekolah** | Administrasi dan pengaturan akses lebih terpusat | Database sekolah, akun, hak peran, sinkronisasi, pengaturan alat dan kartu sesuai wewenang |
| **Orang tua** | Mengikuti kegiatan dan perkembangan anak lebih mudah | Portal keluarga: NISN + PIN, kehadiran, jadwal, pengumuman, nilai asesmen yang dibagikan |

**Kemudahan yang dituju:** pengguna tidak harus membuka semua menu. Tampilan dan akses disesuaikan dengan tanggung jawabnya.

## Apa yang sudah bisa dilakukan?

Perencanaan pembelajaran inti seperti kalender, jadwal, CP, Prota–Promes dan Kanvas RPM dapat dipakai di perangkat. Fitur sekolah yang melibatkan akun, CBT, presensi MIFARE dan portal orang tua menggunakan server Apps Script dan membutuhkan sambungan jaringan. Jangan menyamakan kemampuan offline PWA dengan offline seluruh layanan.

**Status fitur:** ✅ telah diimplementasikan dalam kode, belum tentu telah diuji pada setiap lingkungan sekolah · 🛠️ masih dirancang.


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

Murid yang menempelkan kartu dapat memicu pembaruan data kehadiran pada server sekolah. **Monitor Tap Piket** menyediakan tab khusus petugas berwenang untuk melihat transaksi semua kelas yang masuk ke Apps Script, dengan notifikasi visual pada web ketika tap baru muncul. Pengecekan dilakukan setiap sekitar **12 detik** saat monitor dan tab aktif: ini **polling**, bukan push instan. Firmware ESP32-C3 **tidak diubah** oleh fitur ini; keberhasilan tap nyata tetap bergantung pada kecocokan endpoint, redirect Apps Script dan konfigurasi perangkat.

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

## Pengalaman Kanvas RPM pada HP — v0.7.2

Studio kini menggunakan **Mode Daftar** secara otomatis pada layar HP (lebar sampai 700 px). Formulir setiap node RPM tampil satu per satu dengan huruf dan kontrol yang nyaman disentuh, tombol sebelumnya/berikutnya, serta pilihan tambah bagian. Anda bisa kembali ke **Kanvas bebas** untuk melihat seluruh sambungan dan mengatur posisi node.

Mode Daftar **bukan salinan RPM**: keduanya mengedit data dan model graf yang sama, sehingga perubahan identitas, profil kelas, tujuan pembelajaran, dan asesmen tidak perlu diketik ulang. Penyimpanan tetap menggunakan data perangkat yang sudah dipakai sebelumnya. Buka **Dokumen RPM** untuk meninjau dan mengekspor hasil.

Jika halaman seperti Auto Jadwal dibatasi, Studio kini menunjukkan **peran akun saat ini**, peran yang dibutuhkan, dan tautan ke halaman yang boleh diakses. Pembatasan ini melindungi penugasan sekolah; bukan berarti kata sandi atau koneksi gagal.

## Database sekolah: pilihan sederhana hari ini, jalur profesional di masa depan

**Implementasi sekarang adalah Google Spreadsheet sebagai penyimpanan data sekolah, dengan Google Apps Script sebagai backend/API.** Pendekatan ini membantu sekolah mencoba sistem dengan infrastruktur yang familier dan tanpa harus langsung mengelola server database khusus. Data induk, akun, CBT dan presensi berada pada Spreadsheet milik sekolah; fitur perencanaan dan bank soal tertentu tersimpan secara lokal pada perangkat guru.

~~~text
Studio PWA / CBT / Portal Orang Tua
                |
                | login / akses / sinkronisasi
                v
         Google Apps Script
                |
                v
          Google Spreadsheet
     (guru, siswa, presensi, CBT)
                ^
                |
       ESP32 + RC522 via API
~~~

Google Spreadsheet merupakan **backend tahap awal**, bukan mesin yang dirancang untuk volume transaksi tak terbatas. Pengembangan berikutnya dapat memindahkan data dan API secara bertahap ke **PostgreSQL, Supabase, atau database engine profesional** dengan migrasi terencana, otorisasi per sekolah, backup, pengujian konsistensi, dan pemeriksaan kompatibilitas perangkat. **Supabase belum menjadi backend production Studio Kontemplasi dan bukan fitur migrasi satu klik.** Sekolah tidak dipaksa migrasi sebelum kebutuhannya menuntut.

### Notifikasi web petugas piket tanpa mengubah firmware

- Masuk menggunakan akun yang mempunyai peran `piket` (bisa ditambahkan pada kolom Peran di sheet `GURU` dan disinkronkan sesuai mekanisme server) atau peran pemantau yang diizinkan.
- Buka **Presensi kartu → Monitor tap · Piket**, lalu tekan **Mulai pemantauan** sebelum siswa melakukan tap.
- Setelah firmware yang sudah kompatibel berhasil mengirim transaksi ke backend, muncul daftar aktivitas dan toast transaksi baru pada web. Pendeteksian awal tidak akan mengulang notifikasi untuk data historis.
- Web melakukan pengecekan sekitar **12 detik** selama tab aktif. **Tidak ada push instan ke HP**, dan tidak ada notifikasi jika browser ditutup.
- Operasi `presensi / pantauTap` membutuhkan kode `apps-script/Code.gs` terbaru dan **Deploy → Manage deployments → Edit → New version**; mengubah file GitHub saja tidak memperbarui deployment Apps Script yang sudah ada.
- Tanpa perubahan firmware berarti **tidak melakukan flash baru**. Namun firmware Cikaracak Hadir yang masih ditujukan ke Supabase belum tentu dapat mengirim ke Apps Script hanya dengan mengganti alamat server: ikuti pemeriksaan redirect 302, panjang URL, timeout, dan format HMAC pada [panduan MIFARE](docs/PRESENSI-MIFARE.md).

**Untuk video promosi:** rekam tap perangkat fisik hanya setelah statusnya terbukti tercatat di `TAP`/`PRESENSI`. Jika memakai [Promo Lab](promo/README.md), beri label **Simulasi Fiktif** agar tidak tertukar dengan uji hardware sesungguhnya.

## Menjalankan

```bash
python -m http.server 8080
# buka http://localhost:8080 di Chrome/Edge → menu ⋮ → "Instal aplikasi"
```

Membuka `index.html` langsung (`file://`) tidak disarankan: daftar CP dan mode offline membutuhkan alamat web.

### GitHub Pages

1. Push repo ini ke GitHub.
2. **Settings → Pages → Deploy from a branch**, pilih `main` dan folder `/ (root)`.
3. Jika halaman **telah aktif dan dapat diakses** sesuai setelan privasi repository, buka alamat Pages yang ditampilkan GitHub, lalu instal sebagai aplikasi. Pada repository private, build berhasil tidak otomatis membuktikan Pages publik.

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

## Di balik Studio Kontemplasi

*Saya memulai Studio Kontemplasi dengan pertanyaan yang sederhana: bagaimana jika waktu yang selama ini habis untuk berpindah-pindah berkas dapat dikembalikan kepada perjumpaan seorang guru dengan peserta didiknya?*

*Proses membangunnya menuntut banyak upaya: merapikan logika jadwal, menghubungkan perencanaan dan asesmen, menyelaraskan akses kepala sekolah dengan kebutuhan guru, mencoba pembacaan kartu, merunut kegagalan, lalu menguji kembali langkah-langkah kecil yang kadang tidak terlihat dalam demo.*

*Kontemplasi bukan berarti berhenti bekerja. Ia adalah kesediaan memeriksa ulang apakah teknologi yang kita bangun sungguh membantu, atau hanya menambah kerumitan baru. Setiap perbaikan menjadi bermakna ketika layanan sekolah terasa lebih mudah, guru memiliki ruang untuk mendampingi, dan orang tua mendapat informasi yang layak dipercaya.*

*Studio Kontemplasi belum selesai, dan justru di situlah perjalanan pengembangannya berlanjut.*

## Mendukung perjalanan pengembangan

Studio Kontemplasi tetap **gratis dan berlisensi MIT**. Repository mungkin belum dibuka untuk akses publik; hal itu tidak mengubah sifat sukarela dukungan. Dukungan sepenuhnya **sukarela**: bukan syarat untuk login, menggunakan fitur, mengunduh kode, atau memperoleh pembaruan. Melaporkan bug, berbagi kepada rekan guru, dan mengusulkan penyempurnaan juga merupakan dukungan yang sama berharganya.

Bagi yang berkenan ikut menjaga keberlanjutan pengembangan, tersedia dua kanal dukungan **pribadi pengembang**, bukan rekening sekolah atau dinas. Dukungan membantu pengujian perangkat, pengadaan komponen, dokumentasi, pemeliharaan dan eksplorasi fitur baru.

### QRIS Kamonesan

<p align="center"><img src="docs/gambar/qris-dukungan.png" alt="QRIS dukungan sukarela Studio Kontemplasi melalui Kamonesan" width="260"></p>

Pastikan penerima di aplikasi pembayaran adalah **Kamonesan, Apps & Embedde** (Kuningan), NMID **ID1026641975259**. Jika berbeda, jangan lanjutkan transaksi.

### PayPal

**[Dukung pengembangan melalui PayPal](https://www.paypal.com/donate/?business=jatihisivalley%40gmail.com&currency_code=USD)**

*Tidak ada ukuran kecil bagi sebuah kontribusi yang lahir dari apresiasi. Terima kasih untuk setiap masukan, pengujian, dan kesempatan menjadikan karya ini lebih berguna.*

## Proyek terkait

- [PILAR Hub](https://github.com/tomrzetd/berangkatin-pilar): kumpulan lab dan aplikasi belajar interaktif; pola **Pulse** dan aplikasi native-nya menjadi acuan Kanal Sekolah dan Android CBT.

## Lisensi

[MIT](LICENSE). Rumusan CP di `cp.json` bersumber dari dokumen resmi Kemendikdasmen.
