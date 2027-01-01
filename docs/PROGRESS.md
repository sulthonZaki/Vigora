# Fase 6 · Progress Analytics

Aktifkan MySQL dan jalankan dari root repo di Git Bash.

~~~bash
git pull --ff-only origin main
cd backend
php artisan migrate
php artisan test
~~~

Gunakan konfigurasi .env serta perintah server Phase 5. Tidak perlu seeder, storage:link atau dependensi native baru.
Dari terminal kedua di root proyek jalankan

~~~bash
cd mobile
npx expo start --dev-client --clear
~~~

## Membaca progres

- Berat menampilkan berat terakhir, tinggi profil dan BMI. BMI dihitung dari berat dalam kilogram dibagi kuadrat tinggi dalam meter. Saat belum ada pengukuran, kartu menggunakan berat profil. Grafik hanya menampilkan pengukuran yang tercatat.
- Ukuran menerima satu atau lebih lingkar tubuh dalam cm. Pilih dada, pinggang, pinggul, lengan, paha atau betis untuk membandingkan pengukuran.
- Latihan menghitung sesi selesai, hari aktif, durasi, volume, sesi per minggu dan bulan, serta kemajuan terhadap target hari latihan mingguan. Volume harian menjumlahkan reps × kg dari set selesai. Grafik kekuatan memakai beban maksimum per gerakan per hari. Rekor manual tidak mengisi grafik latihan.
- Rekor otomatis memakai beban terbesar, lalu jumlah reps terbanyak jika beban sama. Tanggal mengikuti sesi tersebut. Rekor manual terpisah dan bisa dihapus.
- Foto menampilkan dua foto pilihan, yang lebih lama di kiri. Tanggal ditentukan saat mengunggah. Pilih foto di galeri, lalu konfirmasi. Hapus menghilangkan salinan server, bukan file asli di galeri.

Periode grafik 7 hari, 30 hari, 3 bulan atau 1 tahun mencakup hari ini. Ketuk grafik untuk membaca titik terdekat. Catatan terakhir setiap tanggal dipakai untuk berat dan setiap lingkar tubuh. Tanggal tanpa pengukuran tidak dihitung sebagai nol. Riwayat di bawah grafik memuat semua catatan.

## Penyimpanan dan privasi

Saat membuka Progress, berat, ukuran dan rekor manual lokal disinkronkan dengan Laravel. Perubahan offline disimpan di SQLite dan dikirim saat Progress dibuka kembali atau sinkronisasi dicoba ulang. Penghapusan menyimpan penanda ID agar perangkat lain tidak mengirim ulang nilai lama. Riwayat latihan menggunakan API fase 4.

Foto perlu koneksi. JPEG, PNG atau WebP hingga 5 MB, maksimum 8192 piksel per sisi. Batas PHP atau web server dapat lebih rendah. File disimpan di backend/storage/app/private/progress dan metadata di MySQL. Akses API membutuhkan akun pemilik. File tidak dienkripsi terpisah di disk. Batasi akses server dan cadangan, dan gunakan HTTPS untuk data pribadi. Untuk pengujian HTTP lokal gunakan foto dan catatan uji saja. Jangan memasukkan storage atau .env ke Git.

## API

Gunakan token Bearer Sanctum dan prefix /api/v1.

| Metode dan jalur | Fungsi |
| --- | --- |
| GET /progress/overview | Mengembalikan entries dan removed untuk akun aktif |
| POST /progress/sync | Menerima hingga 100 catatan dan 100 ID penghapusan per batch. Respons sama dengan overview |
| GET /progress/photos | Daftar id dan day di dalam data |
| POST /progress/photos | Multipart day dan photo. Respons 201 berisi id dan day |
| GET /progress/photos/{id} | File privat atau 404 |
| DELETE /progress/photos/{id} | Menghapus file beserta metadata, respons 204 |

Contoh permintaan sinkronisasi

~~~json
{
  "entries": [
    {"id":"w1","day":"2026-01-01","logged_at":"2026-01-01T08:00:00.000Z","kind":"weight","kg":68},
    {"id":"b1","day":"2026-01-01","logged_at":"2026-01-01T08:00:00.000Z","kind":"measure","cm":{"arms":30,"waist":78.5}},
    {"id":"r1","day":"2026-01-01","logged_at":"2026-01-01T08:00:00.000Z","kind":"record","exercise":"Bench Press","kg":40,"reps":8}
  ],
  "removed": []
}
~~~

Setiap ID unik dan permanen dalam akun. Koreksi dengan menghapus lalu mencatat ulang.

## Verifikasi HP

Uji pada dua tema. Masukkan dua berat dan ukuran pada tanggal berbeda. Ketuk grafik, ganti rentang, periksa catatan sesi, coba simpan saat offline lalu buka lagi saat online. Unggah dua gambar uji, bandingkan, ganti akun untuk memastikan isolasi, lalu kembali dan hapus foto uji.
