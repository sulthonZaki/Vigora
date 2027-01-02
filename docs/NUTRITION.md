# Fase 7 · Jurnal nutrisi

Aktifkan MySQL di Laragon. Di Git Bash jalankan dari root proyek.

~~~bash
git pull --ff-only origin main
cd backend
php artisan migrate
~~~

Gunakan konfigurasi server dan .env fase 6. Tidak perlu seeder atau build APK baru. Di terminal kedua dari root proyek jalankan

~~~bash
cd mobile
npx expo start --dev-client --clear
~~~

## Cara kerja

- Ketuk tanggal di Progress untuk pengukuran, rekor dan foto. Di Nutrition, pilih tanggal untuk membuka atau melengkapi riwayat. Kalender memakai tanggal lokal dan menonaktifkan hari mendatang.
- Katalog tersimpan setelah pertama kali dimuat. Sumber angka per 100 g adalah [data pangan Indonesia CC0, kurasi Anas Fikri Hanif](https://github.com/aceedu/nutrisi-pangan-indonesia/tree/cb6aa4bcfd355b3b12f5a77bf192f4445d663239). File backend/database/foods.json memuat ID, nama, kkal, protein, karbohidrat dan lemak. Data tanpa energi positif, makro negatif, jumlah makro di atas 101 g, energi di atas 900 kkal atau selisih energi terhadap estimasi 4/4/9 melebihi nilai terbesar antara 12 kkal dan 25% dikeluarkan. Nilai bersifat perkiraan. Periksa label dan sesuaikan dengan olahan yang dimakan.
- Jurnal lama milik akun di perangkat diimpor dengan kategori **Tanpa kategori**. Ubah kategori melalui Edit. Saat Home atau Nutrition dibuka, perubahan lokal termasuk catatan lama dikirim ke Laravel. Gunakan HTTPS untuk data pribadi. Jurnal tanpa identitas pemilik di database lama tetap terpisah.
- Perubahan offline dikirim ulang saat membuka Home atau Nutrition. Entri terakhir yang diterima server berlaku. Penghapusan mengalahkan edit dari perangkat lain. Jurnal mengambil ulang hari terpilih. Target berlaku untuk seluruh tanggal dan membutuhkan koneksi saat diubah. Air disimpan per perangkat, Home menggabungkan ringkasan perangkat.

## Cek di HP

1. Di Progress pilih bulan lalu, batalkan, lalu pilih tanggal dan simpan pengukuran. Cek hasil di grafik dalam rentang yang sesuai. Ulangi dengan tema lain.
2. Di Nutrition tambahkan Nasi 100 g ke makan siang, isi 1,5 porsi. Entri harus menunjukkan 270 kkal dan 4,5 g protein. Cek ringkasan di Home.
3. Edit porsi, pindahkan kategori, tambah makanan manual, ubah target dan hapus satu catatan. Cek sisa kalori.
4. Buka kemarin, tambah air dan makanan saat offline. Sambungkan kembali, ketuk Coba lagi, lalu kembali ke hari ini. Cek kedua tanggal dan pastikan makanan tidak ganda.
