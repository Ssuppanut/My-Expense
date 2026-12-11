<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**Ke mana uang saya bulan ini?** Pencatat pengeluaran yang cepat dan privat, bisa dipakai offline di ponsel maupun browser.

[**Buka aplikasi**](https://expense-bill.vercel.app) · [Laporkan masalah](https://github.com/Ssuppanut/My-Expense/issues) · [Privasi](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · **Bahasa Indonesia** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Português](README.pt.md) · [中文](README.zh.md)

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="Ringkasan bulanan" width="19%" />
  <img src="screenshots/quick-add.png" alt="Tambah cepat dengan kalkulator" width="19%" />
  <img src="screenshots/transactions.png" alt="Item dikelompokkan per hari" width="19%" />
  <img src="screenshots/bills.png" alt="Tagihan dan langganan" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="Tema gelap" width="19%" />
</p>

## Apa ini

My Expense adalah aplikasi kecil untuk Anda yang ingin tahu ke mana uang pergi tanpa spreadsheet, akun, atau iklan. Ketik jumlah, ketuk kategori, selesai. Ringkasan menunjukkan bulan Anda sekilas.

Semua data disimpan **di perangkat Anda**. Tidak ada pendaftaran dan tidak ada server yang menyimpan data Anda. Pencadangan bersifat opsional dan ada di tangan Anda.

## Fitur

- **Catat pengeluaran dalam hitungan detik.** Ketik jumlah di keypad khusus, lalu ketuk satu kategori untuk menyimpan. Keypad juga berfungsi sebagai kalkulator (`+ - × ÷`), misalnya `65 + 35 × 2`. Nama item opsional menyarankan nama sebelumnya beserta kategorinya.
- **Ringkasan bulanan.** Diagram donat dengan total bulan di tengah, perubahan dibanding bulan lalu, daftar kategori berurutan, grafik laju pengeluaran, sorotan, dan item terbaru. Pindah bulan dengan panah.
- **Daftar item.** Dikelompokkan per hari, dengan pencarian, filter kategori, edit, hapus dengan Urungkan, dan "Kosongkan bulan ini" dengan Urungkan.
- **Tagihan dan langganan.** Bulanan atau tahunan, dengan tanggal berakhir opsional, jeda dan lanjutkan, daftar jatuh tempo, dan ringkasan biaya tetap. Setiap tagihan dicatat otomatis sebagai pengeluaran pada tanggal jatuh tempo, dan "Isi tagihan yang terlewat" memperbaiki bulan-bulan lama.
- **Kategori Anda sendiri.** Ubah kategori bawaan atau tambah yang baru dengan ikon dan warna.
- **Cadangan dan pindah.** Ekspor dan impor cadangan JSON (di ponsel lembar berbagi terbuka), impor dan ekspor CSV, serta pengingat lembut setelah 30 hari. Anda juga bisa menghubungkan **Google Drive** untuk menyimpan salinan di folder tersembunyi yang hanya bisa dibaca aplikasi ini.
- **Untuk seluruh dunia.** 10 bahasa dan 20 mata uang tampilan yang mengikuti perangkat secara default, tema terang, gelap, atau otomatis, bottom sheet di ponsel, serta menu dan kalender besar di desktop.
- **Bekerja offline.** Ini PWA: setelah kunjungan pertama semuanya berjalan tanpa koneksi, dan bisa dipasang seperti aplikasi biasa.

## Cara memakai

### Lewat browser

Buka **<https://expense-bill.vercel.app>**. Untuk melihat-lihat dulu, ketuk "Muat data contoh" di ringkasan yang masih kosong.

### Pasang di ponsel atau komputer

- **iPhone atau iPad (Safari):** Bagikan, lalu **Tambah ke Layar Utama**
- **Android (Chrome):** menu, lalu **Instal aplikasi** (atau **Tambahkan ke layar utama**)
- **Desktop (Chrome atau Edge):** ikon instal di bilah alamat

### Jalankan salinan Anda sendiri

Anda bisa meng-clone dan langsung memakainya. Butuh Node.js 20.19+ atau 22.12+ dan npm.

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

Buka <http://localhost:5173>. Untuk mempublikasikan salinan Anda, jalankan `npm run build` dan unggah folder `dist/` ke hosting statis mana pun (Vercel, Netlify, Cloudflare Pages, GitHub Pages, dan lainnya). Arahkan semua rute kembali ke `index.html`, seperti yang dilakukan `vercel.json` untuk Vercel.

### Google Drive di domain Anda sendiri

Login Google terikat pada alamat yang didaftarkan di Google Cloud, jadi tombol Drive di domain lain butuh client ID Anda sendiri. Semua hal lain berjalan tanpanya.

1. Di Google Cloud, aktifkan **Google Drive API** dan buat **OAuth client ID** bertipe "Web application".
2. Tambahkan alamat situs Anda (dan `http://localhost:5173` untuk pengembangan) di **Authorized JavaScript origins**.
3. Di layar persetujuan, tambahkan scope `https://www.googleapis.com/auth/drive.appdata`.
4. Taruh client ID di file `.env.local`: `VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## Data dan privasi Anda

- Data berada di IndexedDB browser pada perangkat ini. Menghapus data browser atau ganti ponsel akan menghapusnya, jadi buatlah cadangan.
- Aplikasi ini tanpa analitik, tanpa iklan, dan tanpa akun. Tidak ada yang dikirim ke mana pun kecuali Anda sendiri menghubungkan Google Drive.
- Dengan Drive, aplikasi hanya meminta izin `drive.appdata`: satu file cadangan di folder tersembunyi. Aplikasi tidak bisa melihat file Drive Anda yang lain. Anda bisa memutus koneksi kapan saja.
- Data disimpan per alamat, jadi salinan di domain lain mulai kosong sampai Anda memulihkan cadangan.

Kebijakan lengkap ada di [/privacy](https://expense-bill.vercel.app/privacy).

## Untuk pengembang

Struktur kode, model data, skrip, pengujian, dan cara menambah bahasa ada di [README bahasa Inggris](../README.md#for-developers) dan [DECISIONS.md](../DECISIONS.md).

## Terjemahan

Aplikasi dan halaman ini tersedia dalam 10 bahasa. Semua terjemahan ditulis oleh asisten AI dan perlu ditinjau penutur asli. Pull request yang memperbaiki terjemahan sangat diterima.
