# Fase 5 · Kalender latihan

Dari root repo di Git Bash, aktifkan MySQL dan pertahankan konfigurasi .env Phase 4.

~~~bash
git pull --ff-only origin main
cd backend
php artisan migrate
php artisan test
~~~

Jalankan lagi Laravel di alamat Phase 4. Di terminal kedua dari root proyek jalankan

~~~bash
cd mobile
npx expo start --dev-client --clear
~~~

## Kalender dan pengingat

Buka Workout → Jadwal. Kalender menampilkan minggu berjalan. Pilihan hari berulang setiap minggu, satu sesi per hari. Jumlah hari latihan dibandingkan dengan target profil. Hari istirahat ditandai garis dan berbeda dari hari yang belum diatur.

Pilih hari dan Atur sesi. Pilih templat bawaan, program kustom yang tersimpan di HP atau gerakan satu per satu. Urutan pilihan menjadi urutan sesi. Jadwal menyimpan salinan program sehingga perubahan program kemudian tidak mengubah jadwal. Buka layar program untuk menyinkronkan program dari perangkat lain.

Pengingat bersifat opsional. Masukkan empat angka untuk jam lokal dalam format 24 jam, misalnya 0730 untuk 07:30. Saat menyimpan, izinkan notifikasi jika diminta. Jika izin ditolak, pilih simpan tanpa pengingat atau ubah izin di pengaturan HP. Pengingat mingguan dijadwalkan secara lokal di setiap perangkat yang memiliki izin. Jam mengikuti waktu lokal perangkat. Pengiriman dapat terlambat karena pengaturan sistem atau penghemat baterai.

Ketuk jadwal hari ini di Home atau Mulai sesi di Workout → Jadwal. Jika ada latihan aktif, konfirmasikan penambahan gerakan yang belum tercatat. Menjadikan hari istirahat atau menghapus jadwal membatalkan pengingat hari itu tanpa menghapus riwayat sesi.

## Penyimpanan

SQLite mengimpor jadwal Phase 4 sekali per akun. Perubahan offline tetap tersimpan. Aplikasi mencoba sinkronisasi saat masuk, membuka Jadwal, menyimpan perubahan atau kembali ke latar depan. Jika dua perangkat mengubah hari yang sama, perubahan terakhir yang diterima server berlaku. Jadwal tetap ada setelah keluar akun, sedangkan pengingat lokal akun tersebut dibatalkan.

## API

Gunakan Bearer token Sanctum dan JSON pada /api/v1. Nomor hari memakai 1 untuk Senin sampai 7 untuk Minggu.

| Metode dan jalur | Keterangan |
| --- | --- |
| GET /workout-schedules | 200, data berisi jadwal akun aktif, diurutkan berdasarkan weekday |
| PUT /workout-schedules/1 | 204, membuat atau mengganti seluruh jadwal Senin |
| DELETE /workout-schedules/1 | 204, mengosongkan hari Senin |

Contoh sesi

~~~json
{"title":"Push","exercises":["push-up","pushdown"],"reminder":"07:30"}
~~~

Contoh hari istirahat

~~~json
{"title":null,"exercises":[],"reminder":null}
~~~

## Uji di HP

1. Pastikan jadwal lama muncul, kemudian pasang pengingat hari ini beberapa menit ke depan.
2. Kembali ke Home dan cek sesi hari ini. Pindahkan aplikasi ke latar belakang dan tunggu notifikasi.
3. Edit jam, simpan ulang, pastikan tidak ada pengingat ganda. Ubah menjadi hari istirahat untuk menguji pembatalan.
4. Matikan Laravel, ubah jadwal, buka kembali aplikasi lalu hidupkan server dan sinkronkan.
5. Pastikan akun berbeda tidak melihat jadwal lama. Periksa kedua tema.
