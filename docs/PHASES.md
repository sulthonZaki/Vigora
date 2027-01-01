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

## Berikutnya
- [ ] 3. Dashboard berbasis aktivitas dari API.
- [ ] 4. Riwayat, pemulihan sesi dan integrasi workout.
- [ ] 5. Sinkronisasi planner dan pengingat.
- [ ] 6. Grafik dan progres historis.
- [ ] 7. Integrasi jurnal nutrisi dengan API.
- [ ] 8. AI Trainer melalui Laravel.
- [ ] 9. Profil, preferensi dan keamanan akun.
- [ ] 10. Pengujian lintas modul, optimasi dan rilis.
