# Vigora · Acuan desain final Android

**15 Desember 2026** · [Vigora Personal Fitness Companion di Google Stitch](https://stitch.google.com/projects/15423461656254495632)

Proyek ini menggantikan tautan Stitch lama dan kedua prototipe HTML sebagai acuan visual Vigora. Gunakan nama dan nomor layar di bawah untuk merujuk desain dalam spesifikasi, kode, dan pengujian. Jika nomor di prompt awal berbeda, ikuti nomor pada kanvas ini.

## Identitas visual

Sistem desain **Vigora Kinetic Clean** menggunakan Plus Jakarta Sans untuk judul, isi, dan label. Gunakan logo yang ada di proyek. Pertahankan hierarki, jarak, susunan komponen, dan penekanan tombol dari layar final saat menyesuaikan ukuran layar Android.

| Peran pada palet Stitch | Warna |
| --- | --- |
| Primer | `#00CCCC` |
| Sekunder | `#5278D4` |
| Tersier | `#F2A642` |
| Netral | `#102238` |

## Indeks 38 layar

Pengelompokan mengikuti alur penggunaan. Nama layar mengikuti kanvas Stitch.

| No. | Layar | Alur |
| --- | --- | --- |
| 01 | Splash Screen | Masuk |
| 02 | Welcome Screen | Masuk |
| 03 | Google Login | Masuk |
| 04 | Informasi Pribadi | Profil awal |
| 05 | Target Kebugaran | Profil awal |
| 06 | Preferensi Latihan | Profil awal |
| 07 | Target Nutrisi | Profil awal |
| 08 | Onboarding Selesai | Profil awal |
| 09 | Home Dashboard | Beranda |
| 10 | Workout Overview | Latihan |
| 11 | Workout Program Library | Latihan |
| 12 | Program Detail | Latihan |
| 13 | Workout Planner | Latihan |
| 14 | Create Custom Workout | Latihan |
| 15 | Workout History | Latihan |
| 16 | Exercise Library | Gerakan |
| 17 | Exercise Detail | Gerakan |
| 18 | Active Workout | Sesi latihan |
| 19 | Workout Completion Confirmation | Sesi latihan |
| 20 | Workout Summary | Sesi latihan |
| 21 | Nutrition Dashboard | Nutrisi |
| 22 | Food Search | Nutrisi |
| 23 | Food Detail | Nutrisi |
| 24 | Barcode Scanner | Nutrisi |
| 25 | Manual Food Entry | Nutrisi |
| 26 | Water Tracker | Nutrisi |
| 27 | Progress Dashboard | Progres |
| 28 | Body Measurements | Progres |
| 29 | Strength Progress | Progres |
| 30 | Personal Records | Progres |
| 31 | Progress Photos | Progres |
| 32 | AI Coach Chat | AI Coach |
| 33 | AI Recommendations | AI Coach |
| 34 | Local AI Model Management | AI Coach |
| 35 | Profile & Settings | Profil |
| 36 | Edit Profile & Fitness Goals | Profil |
| 37 | App Preferences & Notifications | Pengaturan |
| 38 | Data Management & Privacy | Pengaturan |

## Keputusan untuk implementasi

- **Masuk dan profil.** Akun Google yang diizinkan menjalani pengaturan profil satu kali. Saat sesi masih aktif dan profil sudah lengkap, buka Beranda. Gunakan data pengguna untuk menggantikan nama dan metrik contoh.
- **Latihan dan nutrisi.** Simpan catatan di SQLite pada HP agar pencatatan tetap berjalan saat koneksi terputus. Sinkronkan catatan melalui FastAPI ke MySQL saat tersedia. Pertahankan jalur input manual ketika barcode tidak dikenali.
- **Layar 33.** Gunakan satu halaman rekomendasi dengan filter Semua, Latihan, Nutrisi, dan Pemulihan. Minta konfirmasi sebelum menerapkan saran ke jadwal atau catatan.
- **Layar 34.** Nama model, ukuran unduhan, dan status aktif pada desain adalah contoh. Tampilkan nilai dari perangkat dan model sebenarnya. Gemma 4 E2B masih perlu diuji pada POCO F6 8/256 GB.
- **Layar 38.** Keterangan “100% lokal” untuk seluruh aplikasi bertentangan dengan rencana MySQL. Pertahankan tata letak dan bedakan data yang disimpan di HP dari data yang disinkronkan. Foto progres tetap lokal sesuai rencana. Tampilkan status sinkronisasi dan waktu keberhasilan terakhir hanya berdasarkan hasil aktual.

Usulan teks layar 38 saat sinkronisasi tersedia

> Catatan latihan dan nutrisi tersimpan di HP dan disinkronkan ke akunmu saat terhubung ke internet. Foto progres hanya tersimpan di HP ini.

Dokumen ini mencatat keputusan desain dan implementasi yang direncanakan. Status layanan, model, dan hasil perhitungan pada contoh layar belum membuktikan fitur berjalan di perangkat.
