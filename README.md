# SiagaTangguh

**Sistem Informasi Mitigasi Bencana & Peringatan Dini** untuk Kota Pontianak dan Kabupaten Kubu Raya, Kalimantan Barat.

SiagaTangguh mendukung semangat kerangka strategis **KITA TANGGUH 2026–2029** melalui informasi risiko, pemantauan laporan warga, kesiapan posko, serta edukasi menghadapi cuaca ekstrem, banjir, pasang rob, dan karhutla. Data contoh yang tampil sebelum layanan dikonfigurasi bersifat simulasi dan bukan informasi resmi kondisi lapangan.

## Fitur utama

- Peta mitigasi interaktif berbasis OpenStreetMap dan Leaflet: titik rawan, laporan darurat dengan pembaruan realtime, dan posko beserta kapasitas tersisa.
- Dashboard status siaga dengan ringkasan zona, laporan, kapasitas posko, distribusi kejadian, dan okupansi.
- Form laporan kejadian berbasis GPS atau pemilihan titik pada peta mini. Pengiriman laporan membutuhkan akun Supabase.
- Checklist tas siaga banjir/cuaca ekstrem dan kabut asap yang tersimpan di perangkat, serta dapat disinkronkan per akun.
- Asisten panduan evakuasi dengan Gemini; panduan offline terstruktur tersedia jika Gemini belum dikonfigurasi atau tidak dapat diakses.
- Login/daftar email-password Supabase dan tema gelap/terang responsif.

## Teknologi

- React, TypeScript, Vite, Tailwind CSS, Lucide React
- Leaflet dan React-Leaflet dengan peta OpenStreetMap (tanpa API key peta berbayar)
- Supabase PostgreSQL, Auth, Row Level Security, dan Realtime
- Google Gemini API (`@google/generative-ai`, model `gemini-2.5-flash`)

## Menjalankan aplikasi

1. Pastikan Node.js versi yang kompatibel dengan Vite terpasang, lalu pasang dependensi:

   ```sh
   npm install
   ```

2. Salin `.env.example` menjadi `.env`, lalu isi kredensial dari proyek Supabase dan Google AI Studio:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_GEMINI_API_KEY=your-gemini-api-key
   ```

   Supabase diperlukan untuk autentikasi, mengirim laporan, sinkronisasi checklist, dan pembaruan realtime. Tanpa Supabase, peta dan fitur panduan tetap dapat dicoba menggunakan data simulasi; pengiriman laporan tidak tersedia. Gemini bersifat opsional karena aplikasi menyediakan panduan offline.

3. Jalankan [supabase/schema.sql](./supabase/schema.sql) pada SQL Editor proyek Supabase. Skrip membuat tabel, indeks, kebijakan RLS, menambahkan tabel ke publication Realtime, dan memasukkan data awal Pontianak–Kubu Raya.

4. Jalankan aplikasi dalam mode pengembangan:

   ```sh
   npm run dev
   ```

5. Validasi build produksi:

   ```sh
   npm run build
   ```

## Catatan operasional

- Pastikan Realtime aktif untuk tabel `emergency_reports`, `hazard_zones`, dan `evacuation_posts` di Supabase.
- Akses GPS memerlukan izin pengguna dan konteks aman (HTTPS atau localhost).
- Seed posko dan laporan pada SQL merupakan data contoh untuk menampilkan antarmuka. Verifikasi alamat, kapasitas, nomor telepon, serta kondisi aktual dengan BPBD sebelum digunakan untuk operasi lapangan.
- Panduan AI bukan pengganti arahan petugas. Untuk keadaan darurat yang mengancam nyawa, hubungi layanan darurat 112 atau kanal BPBD setempat.
