# Vigora · Elevate Your Strength

Aplikasi fitness dengan Expo, TypeScript dan Laravel 13. Lihat [status fase](docs/PHASES.md).
Dokumen desain dan rencana awal di docs yang menyebut FastAPI atau tema terang adalah arsip keputusan sebelumnya.

## Backend lokal

Siapkan PHP 8.3+ dengan pdo_mysql, Composer 2 dan MySQL 8. Aktifkan MySQL di Laragon.
Buat database kosong vigora (utf8mb4) dan akun MySQL khusus yang memiliki akses pada database tersebut.
Di PowerShell dari root repo, jalankan langkah salin hanya saat instalasi pertama.

~~~powershell
Set-Location backend
composer install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
~~~

Sesuaikan DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME dan DB_PASSWORD di backend/.env.
Jalankan key:generate sekali saat APP_KEY masih kosong. Jangan mengganti key instalasi lama.

~~~powershell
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

~~~powershell
Set-Location mobile
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run typecheck
~~~

EXPO_PUBLIC_API_URL di mobile/.env memakai http://10.0.2.2:8000/api/v1 untuk emulator Android.
Untuk HP USB dengan USB debugging aktif, jalankan adb reverse tcp:8000 tcp:8000 lalu gunakan
http://127.0.0.1:8000/api/v1. Gunakan HTTPS untuk server publik. Jangan masukkan rahasia
ke EXPO_PUBLIC_*. Restart Metro setiap mengubah .env.

Google Sign-In membutuhkan development build dengan konfigurasi OAuth Android yang sesuai
package dan SHA-1 sertifikat. Setelah perubahan native, buat ulang development build
dengan Android SDK dan JDK yang sesuai atau gunakan profil development EAS.

~~~powershell
npx.cmd expo run:android
~~~

Untuk sesi selanjutnya jalankan npx.cmd expo start --dev-client.
Masuk, buka profil dari avatar Home, lalu pilih Cek koneksi server (hanya mode development).
Pemeriksaan ini tidak mengirim data pribadi. Login Google dan penyimpanan SQLite tetap lokal.
Hindari memakai beberapa akun untuk nutrisi di perangkat yang sama sampai pemisahan data diperbaiki.
