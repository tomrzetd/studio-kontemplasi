# Studio Kontemplasi

Aplikasi web untuk perencanaan pembelajaran, asesmen, dan pemantauan kehadiran. Guru dapat menyusun jadwal dan perangkat ajar secara lokal. Sekolah dapat menghubungkan akun staf, presensi kartu, ujian, serta portal orang tua ke satu data induk.

## Menjalankan aplikasi

Gunakan Node.js 22 untuk pengujian. Aplikasi web dapat dilayani sebagai berkas statis tanpa proses kompilasi.

```sh
python -m http.server 8080
```

Buka [Studio lokal](http://localhost:8080/) dan pilih mode demo untuk menggunakan data contoh. Gunakan HTTPS saat memasang aplikasi di server sekolah.

## Komponen

| Komponen | Fungsi |
|---|---|
| Studio | Jadwal, kalender, pemetaan CP, perencanaan pembelajaran dan bank soal |
| Ujian | Pelaksanaan CBT dan pemantauan sesi oleh pengawas |
| Presensi | Registrasi kartu MIFARE, pencatatan masuk dan pulang, rekap serta monitor piket |
| Portal orang tua | Akses terbatas ke informasi anak melalui akun keluarga |
| Server sekolah | Google Apps Script dengan Google Sheets sebagai penyimpanan data induk |

## Integrasi

- [Konfigurasi server sekolah](apps-script/README.md) menjelaskan pemasangan dan pembaruan Web App.
- [Protokol presensi](docs/PRESENSI-MIFARE.md) mencakup registrasi, penanganan antrean, dan pengujian alat.
- Untuk penggunaan tanpa jaringan, buka aplikasi sekali saat tersambung. Sinkronisasi akun, CBT, dan pembaruan presensi membutuhkan server.

## Pengujian

```sh
node tests/mobile-rpm-access.test.mjs
node tests/identity.test.mjs
```

## Dukung pengembangan Studio Kontemplasi

Guru dapat menyusun rencana pembelajaran di Kanvas RPM, mengembangkan bank soal, dan mengelola ujian CBT dalam satu aplikasi. Saat siswa menempelkan kartu MIFARE di gerbang, petugas piket dapat memantau kehadiran lewat dasbor. Orang tua dapat melihat catatan kehadiran anak di portal keluarga.

Dukungan sukarela membantu pengujian perangkat presensi, penyempurnaan akses dari ponsel, dan pemeliharaan dokumentasi. Masukan dari praktik di kelas juga berharga untuk menentukan prioritas pengembangan.

Kedua kanal berikut dikelola secara pribadi oleh pengembang, terpisah dari rekening sekolah dan dinas. Donasi tidak memengaruhi akses fitur atau status lisensi.

### 1. QRIS

<p align="center">
  <img src="docs/gambar/qris-dukungan.png" alt="QRIS Kamonesan, Apps &amp; Embedde" width="260">
</p>

Sebelum mengonfirmasi pembayaran, pastikan penerimanya **Kamonesan, Apps & Embedde** (Kuningan) dengan NMID `ID1026641975259`. Jika detailnya berbeda, batalkan transaksi dan [laporkan melalui GitHub Issues](https://github.com/tomrzetd/studio-kontemplasi/issues).

### 2. PayPal

[**Dukung Studio Kontemplasi melalui PayPal**](https://www.paypal.com/donate/?business=jatihisivalley%40gmail.com&currency_code=USD)

Akun tujuan `jatihisivalley@gmail.com` · USD

## Distribusi

Kode klien dalam repositori ini mengikuti [lisensi MIT](LICENSE). Paket server dan firmware didistribusikan terpisah. Status registrasi hanya mengatur atribusi pada tampilan Studio. Hak membaca dan mengubah data tetap mengikuti peran akun.
