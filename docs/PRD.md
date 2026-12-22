# Vigora · Kebutuhan produk

Vigora membantu satu pemilik POCO F6 mencatat latihan dan makan lewat HP, lalu melihat perubahan dari minggu ke minggu. Ukuran keberhasilan versi pertama adalah satu sesi latihan dan satu catatan makan bisa disimpan saat mode pesawat, dibuka lagi setelah aplikasi ditutup, dan dihitung tepat satu kali di Beranda.

## Batas pemakaian

- Target akhir berupa APK Android mandiri. Pemilik bisa menggunakannya saat laptop mati. Pengembangan awal memakai Expo Go.
- Target biaya rutin Rp0. Fitur inti tetap berfungsi jika layanan sinkronisasi belum tersedia. Biaya hosting perlu diperiksa sebelum aktivasi.
- Satu akun Google yang diizinkan. Profil diisi sekali. Tanpa akses publik, perangkat tambahan, atau jejaring sosial.
- Desain mengikuti [indeks 38 layar](Vigora_Desain_Final.md). Semua fitur di bawah masih direncanakan. Paket awal hanya memuat layar uji.

## Kriteria penerimaan

| Area | Yang harus bisa dilakukan pemilik | Cara memeriksa |
| --- | --- | --- |
| Profil dan Beranda | Masuk, isi profil, pilih tujuan, satuan dan jadwal pengingat. Lihat agenda dan total harian. | Buka ulang. Profil yang lengkap langsung menuju 09. Menolak notifikasi tetap memungkinkan pencatatan. |
| Pustaka gerakan | Cari berdasarkan nama, otot atau alat. Lihat petunjuk dan tambahkan ke latihan. | Filter dua kriteria sekaligus. Hapus filter saat tidak ada hasil. |
| Perencana | Pilih Push Pull Legs, Upper Lower, Full Body atau program sendiri. Atur hari latihan dan istirahat. | Pindahkan satu sesi ke hari lain. Jadwal berubah tanpa mengubah riwayat. |
| Latihan aktif | Catat kg, repetisi, RPE opsional, status set, durasi dan jeda. | Tutup aplikasi di tengah sesi. Lanjutkan, selesaikan dan pastikan hanya satu ringkasan tersimpan. |
| Nutrisi | Cari makanan, pindai barcode atau isi manual. Ubah porsi, kalori, protein, karbohidrat, lemak dan air. | Porsi 1,5 mengalikan semua nilai dasar dengan 1,5. Menghapus entri mengoreksi total. |
| Progres | Catat berat dan lingkar tubuh. Lihat grafik kekuatan, rekor per gerakan dan foto lokal. | Rekor dihitung dari set selesai. Hari tanpa pengukuran tidak dianggap bernilai nol. |
| AI Coach | Tanya tentang latihan, nutrisi dan progres berdasarkan data yang dipilih. Tinjau saran sebelum menerapkannya. | Saat model belum tersedia, tetap bisa melihat ringkasan angka dan membuka pengelolaan model. |
| Data pribadi | Periksa status sinkronisasi, ekspor atau hapus data dengan konfirmasi. | Foto tidak dikirim ke API. Gangguan koneksi tidak menghilangkan catatan lokal. |

## Aturan hitung yang diusulkan

- Hari mengikuti tanggal lokal saat pencatatan. Simpan juga waktu UTC dan zona waktu untuk riwayat.
- Volume beban luar adalah jumlah kg × repetisi untuk tiap set selesai. Gerakan berat badan tetap menyimpan repetisi tanpa menebak beban.
- Rekor awal memisahkan beban terberat dan repetisi terbanyak per gerakan. Hitung ulang setelah koreksi riwayat.
- Simpan nilai gizi dasar beserta satuan dan porsi pada tiap catatan. Bulatkan saat tampil. Target diisi pengguna dan dapat diubah.
