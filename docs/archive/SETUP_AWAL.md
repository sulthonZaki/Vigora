# Vigora · Langkah 1

**Target hari ini** — logo Vigora terlihat di POCO F6 dan teks berubah ketika kamu menyimpan kode di VS Code.

Paket ini berisi proyek Expo yang sudah dibuat. Kamu tidak perlu menjalankan create-expo-app lagi. Tahap ini belum berisi fitur pencatatan, login, sinkronisasi atau AI. Selama uji Expo Go, biarkan laptop menyala. APK mandiri dibuat pada tahap rilis.

## 1. Buka proyek

Ekstrak ZIP di Windows. Di VS Code pilih **File → Open Folder**, lalu pilih folder **Vigora** yang memuat README.md, docs dan mobile. Buka **Terminal → New Terminal** dengan PowerShell.

Jalankan baris berikut satu per satu.

```powershell
node --version
npm.cmd --version
Set-Location .\mobile
Test-Path .\package.json
Test-Path .\package-lock.json
```

Gunakan Node.js 24 LTS agar sesuai lingkungan uji. Jika Node belum terpasang, unduh dari [nodejs.org](https://nodejs.org/en/download), lalu buka ulang VS Code. Kalau terminal sejak awal sudah di folder mobile, lewati perintah Set-Location.

**Pastikan dua hasil terakhir True.** Jika False, jalankan Get-Location dan Get-ChildItem. Cari folder mobile yang berisi kedua berkas tersebut sebelum lanjut.

## 2. Pasang paket

Jalankan dari folder mobile dengan koneksi internet.

```powershell
npm.cmd ci
```

Tunggu sampai selesai. Jika ada npm error, berhenti dan periksa bagian awal pesan error. Folder node_modules dibuat otomatis. Saat membuka proyek lagi, kamu tidak perlu memasang ulang setiap kali.

## 3. Buka di POCO F6

Pasang [Expo Go untuk Android SDK 58](https://expo.dev/go?device=true&platform=android&sdkVersion=58). Hubungkan HP dan laptop ke Wi-Fi yang sama. Jalankan dari mobile.

```powershell
npx.cmd expo start --go
```

Buka Expo Go, pilih **Scan QR code**, lalu pindai kode di terminal. Biarkan terminal berjalan. Layar uji sengaja tetap terbuka. Contoh berikut berasal dari pratinjau web berukuran ponsel.

![Layar uji Vigora](docs/Contoh_Langkah_1.png)

## 4. Coba ubah satu baris

Buka [mobile/src/app/index.tsx](mobile/src/app/index.tsx). Temukan baris const tagline dan ganti teksnya menjadi seperti ini.

```tsx
const tagline = 'Latihan pertamaku.';
```

Tekan **Ctrl + S** dan lihat HP. Bila teks berubah, tahap 1 berhasil. Hentikan server dengan **Ctrl + C** jika sudah selesai.

## Bantuan cepat

| Kendala | Tindakan |
| --- | --- |
| package.json tidak ditemukan | Buka terminal di folder mobile dan ulangi dua pemeriksaan Test-Path. |
| PowerShell memblokir npm.ps1 | Gunakan npm.cmd dan npx.cmd seperti di atas. |
| Versi Expo Go tidak cocok | Periksa tautan Expo Go SDK 58 di langkah 3. |
| QR tidak terhubung | Pastikan kedua perangkat menggunakan Wi-Fi yang sama dan jaringan mengizinkan koneksi antarperangkat. Periksa izin Node.js di firewall pada jaringan privat milikmu. |
| Teks belum berubah | Simpan berkas, tekan r di terminal Metro. Jika perlu, hentikan server lalu jalankan npx.cmd expo start --go --clear. |

## Dokumen untuk tahap berikutnya

- [Kebutuhan produk](docs/PRD.md)
- [Alur aplikasi](docs/APP_FLOW.md)
- [Pilihan teknologi](docs/TECH_STACK.md)
- [Panduan tampilan](docs/FRONTEND_GUIDELINES.md)
- [Rancangan backend dan MySQL](docs/BACKEND_STRUCTURE.md)
- [Urutan pengerjaan](docs/IMPLEMENTATION_PLAN.md)
- [Acuan desain final dari Stitch](docs/Vigora_Desain_Final.md)
