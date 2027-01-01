# Fase 4 · Sistem latihan

## Upgrade dari fase 3

Aktifkan MySQL di Laragon. Dari root proyek di Git Bash jalankan

~~~bash
git pull --ff-only origin main
cd backend
php artisan migrate
php artisan test
~~~

Jalankan server dengan host dan port yang sama seperti fase 3. Pertahankan kedua file .env.
Migrasi menambahkan exercises, workout_plans, workouts, workout_exercises dan workout_sets, lalu mengisi 22 gerakan. Tidak perlu migrate:fresh, db:seed atau build native baru.

Dari terminal kedua di root repo jalankan

~~~bash
cd mobile
npx expo start --dev-client --clear
~~~

## Alur di HP

- Workout → Gerakan untuk mencari nama, otot atau alat. Pilih tingkat kesulitan dan buka detail untuk melihat lokasi otot utama, contoh set dan reps serta panduan. Tambahkan ke sesi aktif atau mulai sesi baru.
- Workout → Jadwal untuk memakai perencana lokal dari fase sebelumnya. Pilih hari dan mulai sesi terjadwal.
- Workout → Mulai latihan untuk memilih Full Body, Push Pull Legs, Upper Lower atau Bro Split. Sesuaikan salah satu hari untuk menyimpan program baru, atau buat dari awal dengan memilih gerakan sesuai urutan.
- Program kustom bisa diubah dan dihapus. Menghapus program tidak menghapus sesi yang telah selesai.
- Pada sesi aktif, judul, set, repetisi, beban dan catatan dapat diubah. Angka desimal menerima koma atau titik. Gunakan 0 kg untuk gerakan tanpa beban eksternal. Centang set dengan reps positif untuk memulai hitung mundur otomatis 30, 60, 90 atau 120 detik.
- Tombol Tutup meninggalkan layar tanpa mengakhiri sesi. Buka lagi melalui Lanjutkan sesi. Waktu sesi termasuk waktu di luar aplikasi. Timer menggunakan jam perangkat, tanpa alarm latar belakang.
- Selesaikan latihan untuk menyimpan ringkasan dan membuka hasil. Hanya set yang dicentang dihitung. Volume adalah jumlah reps × beban yang dimasukkan per set. Rekor dipilih berdasarkan beban tertinggi, kemudian reps terbanyak untuk beban yang sama. Catatan manual di Progress tetap terpisah.
- Riwayat dapat dibuka dari Home maupun Workout. Rekor saat sesi dihitung dari riwayat yang tersedia, termasuk hasil pertama untuk gerakan tersebut.

## Data dan sinkronisasi

Satu draf utama per akun di HP disimpan di SQLite. Sesi lama yang belum selesai dapat dipulihkan dari yang terbaru. Sesi aktif tidak berpindah perangkat. Sesi selesai disimpan bersama seluruh set dalam satu transaksi.

Ketika membuka layar program atau riwayat, menyelesaikan sesi atau mengubah program, aplikasi mencoba sinkronisasi lewat Laravel. Jika offline, buka kembali layar itu saat online atau ketuk pesan sinkronisasi tertunda. Detail sesi termasuk judul, waktu, catatan, nama gerakan, beban, reps dan status set dikirim ke backend akunmu. Sesi lama tanpa set selesai yang valid tetap tersedia lokal. Program yang diubah dari dua perangkat mengikuti penulisan terakhir yang diterima server.

Home tetap menggunakan ringkasan per perangkat dari fase 3. Riwayat unduhan tidak dijumlahkan lagi di ringkasan lokal. Buka Home setelah sesi selesai untuk mengirim ringkasan terbaru.

## API

Semua jalur memakai prefix /api/v1, JSON dan token Sanctum. ID buatan perangkat dibatasi ke akun terautentikasi. PUT dengan ID sama mengganti data tersebut. Respons permintaan tidak valid memakai 422.

| Metode dan jalur | Fungsi |
| --- | --- |
| GET /exercises | Daftar gerakan dalam data |
| GET /exercises/push-up | Daftar dengan satu gerakan |
| GET /workout-plans | Program kustom |
| PUT /workout-plans/{id} | Simpan title dan exercises berupa daftar ID gerakan unik. Respons 204 |
| DELETE /workout-plans/{id} | Hapus program milik akun aktif. Respons 204 |
| PUT /workouts/{id} | Simpan sesi beserta set secara atomik dan kembalikan hasil dalam data |
| GET /workouts | Riwayat terbaru lebih dulu |
| GET /workouts/{id} | Detail sesi beserta total_sets, total_reps dan volume_kg |

Contoh PUT /workouts/w-example

~~~json
{
  "title":"Upper Body",
  "started_at":"2027-01-01T08:00:00.000Z",
  "finished_at":"2027-01-01T08:30:00.000Z",
  "notes":"Sesi pagi",
  "sets":[{"exercise_name":"Bench Press","weight_kg":20.5,"reps":8,"completed":1}]
}
~~~

Hasilnya 1 set, 8 reps, volume 164 kg dan durasi 1800 detik. Katalog offline mobile/src/data/exercises.json cocok dengan backend/database/data/exercises.json. Gunakan migrasi baru jika mengubah katalog server setelah instalasi awal.

## Pengujian

Tes Laravel mencakup validasi, kepemilikan, penggantian set tanpa duplikasi serta siklus program. Tes integrasi mobile memakai prosedur terisolasi di AUTH.md.

Di HP, uji dua tema, buat program, mulai sesi, centang set, tutup paksa lalu buka kembali. Periksa timer dan catatan. Matikan server, selesaikan sesi, hidupkan server, lalu coba sinkronisasi ulang. Pastikan hanya ada satu sesi di riwayat dan jumlah di Home konsisten. Periksa juga bahwa profil tidak menampilkan tombol kembali di atas judul.
