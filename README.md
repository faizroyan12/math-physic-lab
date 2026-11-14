# Interactive Math & Physics Lab

Lab simulasi Fisika & Matematika SMA (Kurikulum Merdeka). Satu halaman `index.html` + satu fungsi `api/chat.js` untuk panel Tanya AI.

## Deploy (VS Code → GitHub → Vercel)
1. Buka folder ini di VS Code.
2. Terminal: `git init`, `git add .`, `git commit -m "first commit"`.
3. Buat repositori kosong di GitHub, lalu `git remote add origin <url-repo>` dan `git push -u origin main`.
4. Di vercel.com: **Add New → Project → Import** repositori itu. Framework: **Other**. Biarkan Build Command kosong, lalu **Deploy**.
5. Aktifkan AI: **Project → Settings → Environment Variables**, tambahkan `ANTHROPIC_API_KEY` (dari console.anthropic.com). Lalu **Deployments → Redeploy**.
6. Opsional: `ANTHROPIC_MODEL` untuk mengganti model (bawaan: `claude-haiku-5-5`).

Tanpa langkah 5, empat modul tetap jalan; hanya panel AI yang menampilkan pesan galat.

## Uji lokal
Membuka `index.html` langsung sudah cukup untuk melihat modul. Untuk menguji AI di komputer: `npm i -g vercel`, buat `.env.local` berisi `ANTHROPIC_API_KEY=...`, lalu jalankan `vercel dev`.

## Penting
Endpoint `/api/chat` bersifat publik. Pasang batas pengeluaran (spend limit) di console Anthropic agar penggunaan tak terduga tidak menguras saldo. API key jangan pernah ditulis di `index.html`.
