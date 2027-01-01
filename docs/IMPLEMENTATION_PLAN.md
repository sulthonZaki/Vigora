> Rencana lama. Acuan saat ini ada di [README](../README.md) dan [status fase](PHASES.md). Backend menggunakan Laravel 13 dan MySQL.

# Vigora · Urutan pengerjaan

Selesaikan satu pengujian sebelum berpindah tahap. Tandai tahap setelah diuji pada perangkat. Paket ini memulai tahap 1.

| Tahap | Pekerjaan | Bukti selesai |
| --- | --- | --- |
| 1 | Jalankan proyek di [README](../README.md) dan ubah tagline | Logo dan teks baru terlihat di POCO F6 |
| 2 | Splash diarahkan ke layar Welcome terpisah; tombol Welcome menuju Google Login | Kode alur 01 → 02 → 03 sudah ditambahkan. Pencocokan visual dengan Stitch dan uji POCO F6 masih perlu dilakukan |
| 3 | Buat komponen form, SQLite, profil uji lokal 04–08 dan Beranda 09 | Isi sekali, tutup aplikasi, buka lagi dan lihat nama di Beranda |
| 4 | Buat navigasi lima tab dan halaman profil 35–37, uji izin notifikasi | Tiap tab bisa dibuka dan preferensi bertahan |
| 5 | Buat pustaka gerakan, program dan jadwal 10–17 | Pilih satu program dan satu sesi kustom dari HP |
| 6 | Buat sesi aktif 18–20, timer dan riwayat 15 | Preset sesi, timer aktif, pencatatan 3 set per gerakan, beban/repetisi, checklist set, catatan, penyimpanan SQLite, dan daftar riwayat sudah ditambahkan. Uji perangkat dan pemulihan sesi yang terputus masih tersisa |
| 7 | Tambah nutrisi 21–26 dari input manual, katalog, barcode dan air | Input manual, kalkulasi porsi, hapus entri, dan pencatatan air lokal sudah ditambahkan. Katalog, barcode, serta uji perangkat masih tersisa |
| 8 | Buat progres 27–31 | Pencatatan berat badan dan personal record lokal per akun sudah ditambahkan. Grafik tren, foto progres, dan uji persistensi di perangkat masih tersisa |
| 9 | Uji development build, login 03, FastAPI, MySQL dan pengaturan data 38 | Akun lain ditolak. Uji sinkronisasi ulang tanpa duplikasi dan pemulihan cadangan |
| 10 | Uji kelayakan AI di 34 sebelum menghubungkan chat 32 dan rekomendasi 33 | Tampilkan kemampuan aktual dan minta konfirmasi sebelum menerapkan saran |
| 11 | Buat APK rilis pribadi dan simpan kunci penandatanganan di tempat aman | Pasang, matikan laptop, catat saat offline, mulai ulang HP dan uji sinkronisasi saat daring |

## Batas pengujian

- Pisahkan profil uji dari data akun sebenarnya. Tahap pengembangan lokal tidak boleh melewati autentikasi di versi rilis.
- Mulai tabel lokal dengan UUID dan siapkan antrean sejak catatan pertama. Uji API dengan data contoh sebelum memakai data pribadi.
- Periksa biaya hosting sebelum mengaktifkan sinkronisasi dan masuk Google. Jika layanan belum tersedia, tandai fitur belum aktif.
- Simpan cadangan sebelum migrasi, pembaruan APK atau pemasangan ulang. Uji pembaruan tanpa mencopot versi lama.
