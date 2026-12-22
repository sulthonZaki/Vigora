# Vigora · Panduan antarmuka

Acuan utama adalah [proyek Stitch final](https://stitch.google.com/projects/15423461656254495632) dan [indeks 38 layar](Vigora_Desain_Final.md). Layar uji saat ini menggunakan logo kiriman pemilik. Cocokkan tata letak dan aset setiap layar dengan kanvas sebelum menandai desainnya selesai.

## Vigora Kinetic Clean

| Token | Nilai | Penggunaan |
| --- | --- | --- |
| primary | #00CCCC | Aksi utama, tab aktif, garis progres |
| ink | #102238 | Judul, angka dan teks tombol cyan |
| secondary | #5278D4 | Seri grafik pembanding |
| tertiary | #F2A642 | Sorotan dan penanda |
| canvas / surface | #F8F9FF / #FFFFFF | Latar dan kartu |
| textSecondary / tealText | #52647B / #006C70 | Keterangan dan tautan |
| tint | #DFF9F8 | Sorotan ringan |

Gunakan [tokens.ts](../mobile/src/theme/tokens.ts) untuk warna bersama. Pakai Plus Jakarta Sans. Titik awal ukuran teks dalam satuan React Native adalah 28 untuk judul halaman, 20 untuk judul bagian, 16 untuk isi dan 14 untuk keterangan. Ikuti ukuran font sistem. Sediakan ruang agar judul panjang bisa turun baris.

## Komponen

- Gunakan jarak kelipatan 4, margin layar 20, isi kartu 16 dan radius 8 untuk kartu, input dan tombol umum. Gunakan bentuk khusus sesuai Stitch untuk logo dan tombol AI.
- Buat area sentuh minimal 48 × 48. Berikan label aksesibilitas pada ikon. Gunakan teks untuk membedakan status selain warna.
- Tampilkan satuan di dekat angka, misalnya 12,5 kg dan 250 ml. Terima koma maupun titik desimal saat input. Validasi angka sebelum menyimpan.
- Buat tombol AI Coach menonjol di tengah lima tab. Di layar 18, letakkan aksi sesi berwarna cyan di bawah, dengan ruang untuk gestur Android dan keyboard. Pastikan set terakhir tetap bisa digulir hingga terlihat.
- Gunakan Bahasa Indonesia untuk alur utama. Pertahankan nama gerakan yang umum dicari. Jangan mengisi grafik dengan nilai contoh saat data kosong.

## Pemeriksaan setiap layar

Uji pada lebar 360 dan 412, ukuran font besar, jaringan terputus, data kosong, proses simpan, dan kesalahan yang bisa dicoba ulang. Pastikan satu ketukan tidak membuat dua entri. Uji kembali pada POCO F6 sebelum menyatakan alur selesai.
