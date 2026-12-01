# Interactive Math & Physics Lab

Lab simulasi Fisika & Matematika SMA (Kurikulum Merdeka). Satu halaman `index.html` + satu fungsi `api/chat.js` untuk panel Tanya AI.

## Modul
- **Gerak Parabola** — sudut, kecepatan awal, tinggi awal, dan gravitasi Bumi/Bulan/Mars; seret panah di kanvas.
- **Gelombang Berjalan** — amplitudo, frekuensi, panjang gelombang; klik kanvas untuk memilih titik yang dipantau.
- **Transformasi Matriks 2×2** — seret kolom matriks, rotasi, dilatasi, refleksi, dan geser.
- **Turunan & Integral** — garis singgung, f′(x), dan integral tentu (aturan Simpson).

Empat modul berjalan tanpa API key. Panel AI memakai **Gemini API tier gratis** (tanpa kartu kredit).

## Uji lokal
Membuka `index.html` langsung sudah cukup untuk melihat modul. Untuk menguji AI:

1. Salin `.env.example` menjadi `.env.local` (sudah di-`.gitignore`).
2. Ambil API key gratis di [aistudio.google.com/apikey](https://aistudio.google.com/apikey), lalu isi `GEMINI_API_KEY` di `.env.local`.
3. Jalankan `npm i -g vercel` lalu `vercel dev` dari folder ini.

Tanpa API key, panel AI menampilkan pesan bahwa key belum diatur.

## Deploy (VS Code → GitHub → Vercel)
1. Buka folder ini di VS Code.
2. Terminal: `git init`, `git add .`, `git commit -m "first commit"`.
3. Buat repositori kosong di GitHub, lalu `git remote add origin <url-repo>` dan `git push -u origin main`.
4. Di vercel.com: **Add New → Project → Import** repositori itu. Framework: **Other**. Biarkan Build Command kosong, lalu **Deploy**.
5. Aktifkan AI: **Project → Settings → Environment Variables**, tambahkan `GEMINI_API_KEY` (gratis dari Google AI Studio). Lalu **Deployments → Redeploy**.
6. Opsional: `GEMINI_MODEL` untuk mengganti model (bawaan: `gemini-3.8-flash`). Model gratis lain: `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`.

## Penting
- Tier gratis punya kuota per menit/hari. Jika habis, panel AI menampilkan pesan `429`; tunggu atau ganti model lewat `GEMINI_MODEL`.
- Pada tier gratis, Google dapat memakai isi permintaan untuk meningkatkan produk. Jangan kirim data pribadi atau sensitif.
- Endpoint `/api/chat` bersifat publik. Fungsi API membatasi 30 permintaan/menit per IP dan timeout 30 detik sebagai pengaman dasar.
- Opsional berbayar: isi `ANTHROPIC_API_KEY` (dipakai hanya jika `GEMINI_API_KEY` kosong).
- Jangan pernah menulis API key di `index.html` atau commit file `.env.local`.
