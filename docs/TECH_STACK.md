> Rencana lama. Acuan saat ini ada di [README](../README.md) dan [status fase](PHASES.md). Backend menggunakan Laravel 13 dan MySQL.

# Vigora · Pilihan teknologi

## Yang sudah ada

Starter menggunakan React Native, Expo SDK 58, Expo Router dan TypeScript dalam mode ketat. Versi paket terkunci di [package-lock.json](../mobile/package-lock.json). Gunakan Node.js 24 LTS untuk menyamai lingkungan uji. Antarmuka awal memakai StyleSheet, expo-image, expo-font dan Plus Jakarta Sans. Logo disertakan di dalam proyek.

| Lingkungan | Tujuan | Ketergantungan |
| --- | --- | --- |
| Expo Go | Uji layar awal dan perubahan dari VS Code | Metro berjalan di laptop, HP dapat mengakses laptop |
| Development build Android | Uji modul native seperti Google Sign-In dan AI | Aplikasi pengembangan dipasang pada HP, Metro untuk iterasi |
| APK rilis bertanda tangan | Pemakaian pribadi sehari-hari | Aset dan kode tersedia di HP, internet untuk layanan daring |

## Yang ditambahkan bertahap

- **SQLite melalui expo-sqlite** menjadi sumber data harian di HP. Migrasi bernomor menjaga catatan saat versi berubah. Data tetap ada setelah aplikasi ditutup. Menghapus aplikasi berisiko menghapus data lokal.
- **FastAPI dan MySQL** menerima catatan yang disinkronkan. API dan basis data harus dihosting di luar laptop untuk sinkronisasi saat laptop mati. Pemilihan layanan menunggu pengecekan kuota, masa aktif, cadangan dan biaya. Jika tidak ada opsi Rp0 yang cocok, lanjutkan pengujian lokal dan tunda aktivasi layanan.
- **Google Sign-In dan SecureStore** untuk autentikasi pemilik serta penyimpanan token. Kunci server berada di lingkungan backend. Uji login memakai development build. Tetapkan ID paket dan kunci penandatanganan sebelum mendaftarkan klien Android.
- **NativeWind, Zustand dan TanStack Query** adalah kandidat untuk komponen berulang, keadaan UI sementara dan permintaan jaringan. Tambahkan saat dibutuhkan. Riwayat permanen tetap di SQLite.
- **Kamera, berkas dan notifikasi** ditambahkan sesuai fitur. Mintalah izin hanya saat digunakan. Pemindaian barcode memberi kode produk. Nilai gizi perlu katalog terpisah atau input pengguna.
- **AI lokal** memerlukan eksperimen terpisah. Uji kandidat LiteRT-LM dan Gemma 4 E2B pada POCO F6 8/256 GB. Catat ukuran unduhan, ruang tersisa, puncak RAM, waktu respons, suhu dan stabilitas. Jika tidak layak, sediakan ringkasan berbasis aturan dengan label yang jelas.

## Referensi

[Versi Expo dan Node.js](https://docs.expo.dev/versions/latest/) · [Menjalankan aplikasi](https://docs.expo.dev/get-started/start-developing/) · [Autentikasi Google](https://docs.expo.dev/guides/google-authentication/)
