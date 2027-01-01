# Fase 3 · Home dan tema

## Upgrade dari fase 2

Aktifkan MySQL. Jalankan dari root proyek di Git Bash dengan konfigurasi .env lama.

~~~bash
git pull --ff-only origin main
cd backend
php artisan migrate
php artisan test
~~~

Jalankan kembali Laravel dengan host dan port yang dipakai pada [fase 2](AUTH.md).
Di terminal kedua jalankan perintah berikut dari root repo.

~~~bash
cd mobile
npx expo start --dev-client --clear
~~~

Tidak ada paket native baru. Gunakan development build yang sudah berfungsi.

## Penggunaan

- Ketuk Profil → Tema aplikasi → Terang atau Gelap. Pilihan disimpan di perangkat, termasuk setelah keluar akun. Default gelap.
- Home menampilkan minggu Senin–Minggu di tanggal lokal HP. Satu sesi dihitung setelah selesai. Beberapa sesi sehari hanya menambah satu hari aktif.
- Streak menghitung hari aktif berurutan hingga hari ini atau kemarin jika hari ini belum latihan. Riwayat sesi terhubung melalui tombol Riwayat.
- Kalori dan makro dihitung dari nutrisi per porsi dikalikan jumlah porsi. Air dalam mililiter. Target nutrisi berasal dari profil.
- Catatan berat terbaru berdasarkan tanggal pengukuran dan waktu pencatatan. Bila belum ada catatan, angka awal berasal dari profil. Target berat diatur di Home dan dapat dihapus dengan mengosongkan kolom.
- Fokus hari ini memakai aturan progres. AI Trainer tetap dapat dibuka dari Home, dengan integrasi model di fase 8.

## Penyimpanan dan API

Semua endpoint di bawah menggunakan token Sanctum, JSON dan prefix /api/v1.

| Endpoint | Fungsi |
| --- | --- |
| GET /dashboard?day=2027-01-05 | Membaca gabungan ringkasan akun untuk tanggal lokal, default hari server |
| PUT /dashboard/snapshot | Mengganti ringkasan satu perangkat dan mengembalikan dashboard terbaru |
| PUT /dashboard/target | Menyimpan target_weight_kg positif atau null untuk menghapus, respons 204 |

Contoh ringkasan untuk perangkat yang belum mencatat aktivitas.

~~~json
{
  "device": "0123456789abcdef0123456789abcdef",
  "day": "2027-01-05",
  "activity": [],
  "recent": null,
  "weight": null,
  "nutrition": {"calories":0,"protein":0,"carbs":0,"fat":0,"water_ml":0}
}
~~~

Setiap perangkat memiliki ID acak per akun di SQLite. Saat Home dibuka, kembali aktif, atau ditarik untuk memuat ulang, aplikasi mengirim total sesi dan durasi per hari, judul dan waktu sesi terakhir, berat terbaru serta total nutrisi hari ini. Catatan set, nama makanan, foto, dan catatan bebas tetap lokal. Payload terbaru menggantikan ringkasan sebelumnya dari perangkat yang sama. Server menggabungkan perangkat yang berbeda. Aktivitas yang dicatat manual di dua perangkat dapat terhitung dua kali.

Respons 200 berisi data.week (tujuh hari), active_days, target_days, sessions, weekly_seconds, total_seconds, streak, recent, weight_kg, weighed_on, target_weight_kg, nutrition, targets, name, goal dan day. Lihat tes DashboardTest untuk contoh dengan data. Dashboard hanya menyimpan total nutrisi terbaru setiap perangkat. Riwayat nutrisi lengkap dan sinkronisasi detail latihan disiapkan untuk fase tersendiri.

Jika koneksi gagal, Home menampilkan waktu sinkronisasi terakhir dari cache akun untuk hari yang sama. Jurnal lokal tetap tersedia. Perubahan offline baru muncul pada ringkasan saat sinkronisasi berhasil. Tarik ke bawah untuk mencoba lagi.

## Uji perangkat

1. Ubah tema lalu tutup dan buka aplikasi. Periksa juga login, input, keyboard, dan status bar.
2. Selesaikan dua sesi pada hari yang sama. Pastikan jumlah sesi bertambah dua dan hari aktif bertambah maksimal satu. Tarik Home dua kali untuk memastikan jumlah tetap.
3. Tambah makanan, ubah porsi dan catat air. Periksa total saat kembali ke Home.
4. Catat berat, simpan target, tutup aplikasi, lalu periksa kembali target dan angka terakhir.
5. Setelah sinkronisasi berhasil, matikan Laravel lalu tarik Home. Periksa penanda cache dan tombol coba lagi. Hidupkan server kembali dan sinkronkan.
6. Ganti akun dan pastikan angka, target serta jurnal tidak tercampur.
