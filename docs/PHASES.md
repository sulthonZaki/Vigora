# Status implementasi Vigora

## Fase 1 · Fondasi
- [x] Expo Router, TypeScript dan tema gelap dasar.
- [x] Laravel 13, konfigurasi MySQL, migrasi awal dan tes endpoint v1.
- [x] Axios, QueryClientProvider, validasi respons Zod dan pemeriksaan koneksi manual.
- [x] Dependensi form, state, gesture dan animasi terpasang.
- [ ] Verifikasi visual dan koneksi dari HP melalui development build baru.
- [ ] Konfigurasi dan pengujian native iOS. Konfigurasi awal masih Android dan web.

## Fase 2 · Akun dan onboarding
- [x] Sanctum, Google, akun email, pemulihan dan perubahan kata sandi.
- [x] Profil dan empat langkah onboarding dengan penyimpanan server dan cache lokal.
- [x] Pemisahan jurnal nutrisi baru per akun dan pengujian integrasi. Lihat [panduan](AUTH.md).
- [ ] Uji pada HP dengan OAuth asli dan pengiriman email melalui SMTP.
- [ ] Pemulihan manual jurnal lama yang tidak memiliki identitas pemilik.

## Fase 3 · Dashboard
- [x] Ringkasan API per akun, latihan mingguan, streak, durasi, sesi terakhir, nutrisi dan berat badan.
- [x] Target berat, sinkronisasi ringkasan, cache harian dan pintasan.
- [x] Tema terang dan gelap pada layar aplikasi, tersimpan di perangkat.
- [ ] Verifikasi tampilan dan interaksi di HP. Lihat [panduan fase 3](DASHBOARD.md).
- [ ] Rekomendasi AI mengikuti integrasi model pada fase 8.

## Fase 4 · Sistem latihan
- [x] Pustaka gerakan, program bawaan dan program kustom.
- [x] Sesi aktif lokal, pemulihan draf, set, reps, beban, timer dan catatan.
- [x] Ringkasan, volume, riwayat, rekor dan sinkronisasi detail lewat Laravel.
- [ ] Verifikasi interaksi di HP. Lihat [panduan fase 4](WORKOUT.md).

## Fase 5 · Workout Planner
- [x] Kalender mingguan, program, sesi terjadwal, hari istirahat dan pintasan Home.
- [x] Impor jadwal lokal, sinkronisasi per akun dan pengingat berulang.
- [ ] Verifikasi tampilan dan notifikasi pada perangkat. Lihat [panduan fase 5](PLANNER.md).

## Fase 6 · Progress Analytics
- [x] Berat, BMI, ukuran tubuh, grafik interaktif dan filter periode.
- [x] Statistik sesi, volume, kekuatan dan rekor per gerakan.
- [x] Sinkronisasi pengukuran dan perbandingan foto privat.
- [ ] Verifikasi dua tema, galeri dan grafik di HP. Lihat [panduan fase 6](PROGRESS.md).

## Fase 7 · Nutrition Tracker
- [x] Katalog, jurnal per waktu makan, porsi, riwayat dan sinkronisasi.
- [x] Target kalori dan makro, ringkasan Home dan kalender tanggal Progress.
- [ ] Verifikasi di HP mengikuti [panduan fase 7](NUTRITION.md).

## Berikutnya
- [ ] 8. AI Trainer melalui Laravel.
- [ ] 9. Profil, preferensi dan keamanan akun.
- [ ] 10. Pengujian lintas modul, optimasi dan rilis.
