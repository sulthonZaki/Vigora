# Vigora · Elevate Your Strength

Dari fase 6, ikuti [panduan jurnal nutrisi dan kalender](docs/NUTRITION.md).

Dari fase 5, ikuti [panduan Progress Analytics](docs/PROGRESS.md).

Dari fase 4, ikuti [panduan kalender dan pengingat](docs/PLANNER.md).

Dari fase 3, ikuti [panduan upgrade workout](docs/WORKOUT.md).

Dari fase 2, ikuti [panduan dashboard dan tema](docs/DASHBOARD.md).

Untuk memperbarui dari fase 1, ikuti [panduan akun dan onboarding](docs/AUTH.md).

Aplikasi fitness dengan Expo, TypeScript dan Laravel 13. Lihat [status fase](docs/PHASES.md).
Dokumen desain dan rencana awal di docs yang menyebut FastAPI atau tema terang adalah arsip keputusan sebelumnya.

## Backend lokal

Siapkan PHP 8.3+ dengan pdo_mysql, Composer 2 dan MySQL 8. Aktifkan MySQL di Laragon.
Buat database kosong vigora (utf8mb4) dan akun MySQL khusus yang memiliki akses pada database tersebut.
Di Git Bash dari root repo, jalankan langkah salin hanya saat instalasi pertama.

~~~bash
cd backend
composer install
test -f .env || cp .env.example .env
~~~

Sesuaikan DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME dan DB_PASSWORD di backend/.env.
Jalankan key:generate sekali saat APP_KEY masih kosong. Jangan mengganti key instalasi lama.

~~~bash
php artisan key:generate
php artisan migrate
php artisan test
php artisan serve --host=127.0.0.1 --port=8000
~~~

GET http://127.0.0.1:8000/api/v1/health tanpa token menjalankan SELECT 1.
Respons 200 berupa {"status":"ok","version":"v1"}. Jika database gagal, respons 503 berupa
{"status":"unavailable"}. Batas 60 permintaan per menit per IP. Periksa tabel terpisah
dengan php artisan migrate:status. Tes PHPUnit memakai SQLite dalam memori.

## Mobile Android

Gunakan Node.js 22.17+ dan npm. Buka terminal kedua dari root repo.

~~~bash
cd mobile
npm ci
test -f .env || cp .env.example .env
npm run typecheck
~~~

EXPO_PUBLIC_API_URL di mobile/.env memakai http://10.0.2.2:8000/api/v1 untuk emulator Android.
Untuk HP USB dengan USB debugging aktif, jalankan adb reverse tcp:8000 tcp:8000 lalu gunakan
http://127.0.0.1:8000/api/v1. Gunakan HTTPS untuk server publik. Jangan masukkan rahasia
ke EXPO_PUBLIC_*. Restart Metro setiap mengubah .env.

Google Sign-In membutuhkan development build dengan konfigurasi OAuth Android yang sesuai
package dan SHA-1 sertifikat. Setelah perubahan native, buat ulang development build
dengan Android SDK dan JDK yang sesuai atau gunakan profil development EAS.

~~~bash
npx expo run:android
~~~

Untuk sesi selanjutnya jalankan npx expo start --dev-client.
Masuk, buka profil dari avatar Home, lalu pilih Cek koneksi server (hanya mode development).
Pemeriksaan ini tidak mengirim data pribadi. Login Google dan email diverifikasi oleh Laravel. Profil dan ringkasan dashboard terhubung ke server. Detail latihan selesai dan program kustom ikut disinkronkan. Pengukuran tubuh dan rekor disinkronkan saat membuka Progress. Detail jurnal nutrisi tetap lokal.
