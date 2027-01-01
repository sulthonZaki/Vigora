> Rencana lama. Acuan saat ini ada di [README](../README.md) dan [status fase](PHASES.md). Backend menggunakan Laravel 13 dan MySQL.

# Vigora · Rancangan data dan API

Dokumen rencana. Langkah 1 tidak memerlukan server, akun Google, atau instalasi MySQL.

## Aliran data

UI membaca SQLite. Satu transaksi menyimpan perubahan dan menambah pekerjaan ke antrean lokal. Saat jaringan tersedia dan sesi valid, aplikasi mengirim perubahan ke FastAPI melalui HTTPS. Hanya backend yang mengakses MySQL. Beranda mengambil hasil dari SQLite agar tetap responsif.

## Modul server yang direncanakan

| Lokasi | Tanggung jawab |
| --- | --- |
| backend/app/api | Rute versi v1, validasi, otorisasi |
| backend/app/services | Aturan bisnis, transaksi sinkronisasi, pemeriksaan konflik |
| backend/app/db | Koneksi MySQL, model dan kueri per pemilik |
| backend/migrations | Migrasi skema bernomor dan indeks |
| backend/tests | Uji autentikasi, isolasi pemilik, pengiriman ulang dan konflik |

## Entitas

- Akun dan preferensi menggunakan users, profiles dan goals. Identitas stabil menggunakan Google sub yang sudah diverifikasi dan unik.
- Katalog dan jadwal menggunakan exercises, programs, program_days dan planned_exercises. Simpan salinan detail latihan ketika sesi dimulai agar riwayat tidak berubah.
- Riwayat menggunakan workouts, workout_exercises dan sets. Simpan waktu, status penyelesaian, urutan, beban, repetisi dan RPE opsional.
- Nutrisi menggunakan foods, meal_entries dan water_entries. Simpan nilai gizi saat entri dibuat. Perubahan katalog tidak mengubah riwayat.
- Pengukuran menggunakan body_measurements. Grafik dan rekor berasal dari pengukuran serta set selesai.
- Tabel outbox dan metadata foto bersifat lokal. Simpan foto di ruang privat aplikasi dan kecualikan dari pencadangan otomatis. Percakapan AI tetap di perangkat pada rancangan awal.

## Kontrak awal

| Rute usulan | Perilaku |
| --- | --- |
| POST /v1/auth/google | Verifikasi tanda tangan, penerbit, audiens, masa berlaku dan identitas yang diizinkan sebelum membuat atau mengambil akun. |
| GET /v1/me | Kembalikan profil pemilik sesi. |
| POST /v1/sync/push | Terima daftar operasi dengan operation_id, entity, entity_id, base_version dan perubahan. Balas per operasi. |
| GET /v1/sync/pull?cursor=... | Ambil halaman perubahan dan cursor berikutnya. Sertakan penanda penghapusan. |

Semua rute pribadi memeriksa token dan menentukan pemilik dari sesi. Jangan percaya user_id dari payload. Batasi entitas dan kolom yang bisa diubah. Jangan menulis token, catatan tubuh atau rahasia ke log.

## Uji putus koneksi

1. Simpan catatan dengan UUID saat offline. Tutup dan buka aplikasi. Catatan harus tetap ada.
2. Kirim ulang operasi yang sama setelah koneksi terputus sebelum respons diterima. Indeks unik pemilik dan operation_id memastikan hasil hanya sekali.
3. Jika versi berbeda, simpan perubahan lokal dan tandai konflik untuk ditinjau. Jangan menimpa data diam-diam.
4. Majukan cursor hanya setelah halaman perubahan diterapkan dalam transaksi lokal. Tampilkan waktu sinkronisasi berhasil dari hasil aktual.
5. Uji akun yang ditolak serta periksa bahwa data foto tidak pernah muncul di permintaan jaringan.
