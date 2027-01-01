# Fase 2 · Akun dan onboarding

## Memperbarui instalasi yang sudah berjalan

Aktifkan MySQL. Pertahankan backend/.env dan APP_KEY dari fase sebelumnya.
Jalankan di Git Bash dari root repo. Migrasi menambahkan dua tabel dan kolom identitas pada users.

~~~bash
git pull --ff-only origin main
cd backend
composer install
php artisan config:clear
php artisan migrate
php artisan test
php artisan serve --host=127.0.0.1 --port=8000
~~~

Untuk Android via USB dengan adb dan USB debugging, buka terminal kedua dari root.
Gunakan endpoint localhost hanya setelah adb reverse berhasil.

~~~bash
cd mobile
adb reverse tcp:8000 tcp:8000
test -f .env || printf '%s\n' 'EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1' > .env
npx expo start --dev-client --clear
~~~

Untuk Wi-Fi pribadi, ganti host perintah serve dengan IPv4 Wi-Fi laptop dari ipconfig.
Contoh untuk IP 192.168.1.3, jalankan di backend dengan debug dimatikan.

~~~bash
APP_DEBUG=false php artisan serve --host=192.168.1.3 --port=8000
~~~

Di mobile/.env atur EXPO_PUBLIC_API_URL=http://192.168.1.3:8000/api/v1 sesuai IP tersebut.
Jalankan ulang Metro. Buka alamat yang sama di browser HP dengan tambahan /health.
Untuk HTTP lokal gunakan akun uji dan jaringan tepercaya saja. HTTPS wajib untuk rilis.
Jangan membuka server pengembangan ke internet. Gunakan development build fase 1 yang terbaru.
Tidak ada perubahan dependensi native di fase 2.

## Perilaku akun

- Masuk Google kembali satu kali setelah upgrade. Pastikan GOOGLE_WEB_CLIENT_ID backend sesuai dengan webClientId di mobile/src/lib/google-signin.ts. Nilai bawaan cocok dengan proyek awal. PHP membutuhkan koneksi ke Google untuk mengambil kunci publik. Akun Google dan akun email tidak digabung otomatis.
- Onboarding mengumpulkan nama, usia, pengalaman, tinggi dan berat, tujuan fitness, program, hari per minggu, alat dan target nutrisi. Setiap langkah tersimpan ke server dan SQLite. Pengguna lama perlu melengkapi usia dan pengalaman. Buka kembali aplikasi untuk memuat profil server.
- Login awal dan penyimpanan profil membutuhkan koneksi. Saat server tidak terjangkau, sesi yang belum habis di perangkat yang sama dapat membuka profil tersimpan dan modul pencatatan lokal. Jika logout offline, token di server bisa tetap aktif hingga kedaluwarsa.
- Identitas Google lama tetap menjadi kunci data latihan lokal. Catatan nutrisi dan air lama di vigora.db tidak punya pemilik yang bisa diverifikasi. Data ini dipertahankan tanpa ditampilkan atau dipindahkan otomatis. Entri baru memakai jurnal terpisah per akun. Jangan hapus data aplikasi bila ingin mempertahankan riwayat lokal.
- MAIL_MAILER=log hanya untuk pengujian lokal. Isi email pemulihan berada di backend/storage/logs/laravel.log. Jaga kerahasiaan log dan kode. Untuk pengiriman nyata atur MAIL_MAILER=smtp, MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS dan MAIL_SCHEME sesuai penyedia lalu jalankan php artisan config:clear. Pemulihan email hanya untuk akun kata sandi. Akun Google menggunakan pemulihan Google.

## API JSON

Semua jalur di bawah menggunakan /api/v1. Kirim Accept dan Content-Type application/json.
Respons sesi berhasil berisi data (owner_id, name, email, profile), token dan expires_at.
Token berlaku 30 hari. Endpoint privat menggunakan Authorization Bearer diikuti token.
Validasi gagal menghasilkan 422, token tidak valid 401, terlalu banyak percobaan 429.

| Metode dan jalur | Data permintaan | Hasil |
| --- | --- | --- |
| POST /auth/register | name, email, password, password_confirmation | 201 sesi |
| POST /auth/login | email, password | 200 sesi |
| POST /auth/google | id_token | 200 sesi |
| POST /auth/forgot-password | email | 200 pesan generik |
| POST /auth/reset-password | email, token, password, password_confirmation | 204 dan semua sesi dicabut |
| GET /auth/me atau GET /profile | privat | 200 data akun beserta profil |
| PUT /profile | privat, lihat contoh | 200 data akun terbaru |
| PUT /profile/password | privat, current_password, password, password_confirmation | 204 dan semua sesi dicabut |
| POST /auth/logout | privat | 204, hanya sesi ini dicabut |

Contoh permintaan PUT /profile setelah onboarding lengkap. Identitas ditentukan oleh token.

~~~json
{"name":"Alex","age":26,"height_cm":175,"weight_kg":68,"experience":"intermediate","goal":"build_muscle","workout_program":"ppl","workout_days":4,"equipment":"gym","calorie_target":2300,"protein_target":100,"carb_target":260,"fat_target":60}
~~~

## Verifikasi

Jalankan php artisan test di backend. Pengujian Google memakai respons verifikasi simulasi.
Untuk tes integrasi tambahan, gunakan database sementara khusus uji dan server Laravel pada 127.0.0.1 port 18745. Di mobile jalankan node tests/account-flow.cjs dengan Node 22.17+.
Tes membuat dua akun acak pada server uji. SecureStore dan Google disimulasikan, SQL lokal memakai SQLite dalam memori.

Di HP cek daftar, salah sandi, putus dan lanjut onboarding, masuk ulang setelah logout, ganti sandi, pulihkan sandi dan masuk Google. Uji perpindahan dua akun dan cek catatan air masing-masing. Uji offline setelah profil lengkap. Pastikan keyboard tidak menutupi tombol dan teks terbaca saat ukuran font diperbesar.
