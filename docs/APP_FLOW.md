# Vigora · Alur layar

Nomor merujuk ke [desain final](Vigora_Desain_Final.md). Pada langkah 1 layar uji tetap terbuka supaya perubahan kode mudah dilihat.

## Saat aplikasi dibuka nanti

1. **01** memeriksa sesi lokal dan kelengkapan profil.
2. Pengguna baru mengikuti **02 → 03**. Login Google pertama memerlukan internet. Jika dibatalkan, kembali ke 02. Akun yang tidak diizinkan tidak mendapat akses.
3. Profil belum lengkap mengikuti **04 → 05 → 06 → 07 → 08 → 09**. Simpan tiap tahap dan lanjutkan dari bagian terakhir yang belum lengkap.
4. Sesi lokal aktif dan profil lengkap langsung menuju **09**. Jika ada latihan tertunda, tampilkan pilihan lanjutkan sesi **18**.
5. Jika akses jaringan terputus setelah masuk, gunakan data lokal. Saat perlu autentikasi ulang untuk sinkronisasi, pertahankan antrean catatan pemilik.

## Navigasi utama

Usulan urutan tab adalah Beranda **09**, Latihan **10**, AI Coach **32** di tengah, Nutrisi **21** dan Progres **27**. Profil **35** dibuka dari avatar di Beranda.

| Tujuan | Jalur | Hasil |
| --- | --- | --- |
| Memilih program | 10 → 11 → 12 → 13 | Tinjau dan tetapkan hari latihan. |
| Membuat sesi sendiri | 13 → 14 → 16 → 17 → 14 → 13 | Pilih gerakan dan simpan target set. |
| Berlatih | 09 atau 10 → 18 → 19 → 20 → 15 | Konfirmasi selesai. Jika batal di 19, kembali ke sesi aktif. |
| Meninjau gerakan | 10 → 16 → 17 | Kembali ke daftar dengan filter sebelumnya. |
| Mencatat makanan | 21 → 22 → 23 → 21 | Periksa porsi sebelum menambah entri. |
| Memindai kemasan | 21 → 24 → 23 atau 25 → 21 | Jika kamera ditolak atau produk tidak ditemukan, tawarkan input manual. |
| Mencatat air | 21 → 26 → 21 | Total mililiter disesuaikan pada tanggal terpilih. |
| Memeriksa progres | 27 → 28, 29, 30 atau 31 | Buka pengukuran, kekuatan, rekor atau foto. |
| Menggunakan Coach | 32 → 33 atau 34 | Filter saran atau kelola model. Konfirmasi sebelum mengubah jadwal. |
| Mengatur aplikasi | 35 → 36, 37 atau 38 | Ubah profil, notifikasi atau pengelolaan data. |

Tombol kembali Android pada sesi aktif menyimpan draf. Hanya tindakan eksplisit dengan konfirmasi yang dapat membuang sesi. Layar penuh menyembunyikan tab saat fokus input diperlukan.
