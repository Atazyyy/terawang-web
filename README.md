# Terawang

Alat gratis untuk pemilik usaha: melihat ke mana perginya setiap rupiah, seperti mengecek uang asli. **Dilihat, diraba, diterawang.** Tanpa daftar, dan angkanya tidak pernah keluar dari perangkat pemakainya.

![Omzet Rp85 juta digambar sebagai 170 garis yang terpisah ke tiap pos, tersisa Rp6 juta](docs/dilihat.webp)

| Bagian | Yang dijawab |
|---|---|
| **Dilihat** | Dari omzet sebulan, berapa yang benar-benar tersisa? Satu garis selalu mewakili jumlah rupiah yang sama, jadi bisa dihitung. |
| **Kalender** | Hari ini saya bekerja untuk siapa: pemasok, karyawan, bank, atau diri sendiri? |
| **Diraba** | Kalau satu hal saja diperbaiki 1%, mana yang paling terasa? Kalau harga naik 5%, berapa pembeli boleh hilang? |
| **Diterawang** | Untung di kertas ada, uangnya ke mana? Kalau besok tidak ada pembeli, kasnya tahan berapa hari? |
| **Lembar cek** | Satu halaman A4 untuk dicetak, dikirim lewat WhatsApp, atau dibagikan lewat tautan. |

Angkanya bisa diketik, digeser, atau dibaca dari mutasi rekening (CSV, XLS, XLSX).

![Bagian Diterawang menyala seperti di bawah lampu UV](docs/diterawang.webp)

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5327
npm test         # tes hitungan, pembaca mutasi, dan penyimpanan
npm run build    # hasil di dist/, sudah berupa HTML statis
npm run cek      # uji hasil build di Chrome: 10 lebar layar, alur, cetak, aksesibilitas, kecepatan
npm run gambar   # buat ulang ikon, og.png, dan gambar di docs/ (server dev harus jalan)
```

**Stack:** React 19, TypeScript, Vite 8, WebGL2 tanpa pustaka 3D, CSS biasa. Satu-satunya pustaka tambahan adalah SheetJS untuk membaca Excel, dan baru dimuat saat dialog mutasi dibuka.

## Mengubah isi

| Mau ubah | Berkas |
|---|---|
| Nomor WhatsApp, alamat situs, tautan AtaziLabs | `src/config.ts` |
| Pos uang, keterangannya, dan angka contoh tiap usaha | `src/hitung/angka.ts` |
| Rumus (sisa, 1%, titik impas, ketahanan kas) | `src/hitung/hitung.ts` |
| Tiga temuan di lembar cek | `src/hitung/bacaan.ts` |
| Kata kunci pengelompokan transaksi | `src/impor/kelompok.ts` |
| Warna dan suasana UV | `src/gaya/dasar.css` dan `src/lib/palet.ts` (ubah keduanya) |
| Teks tiap bagian | `src/bagian/*.tsx` |

## Cara hitungnya

- `sisa = omzet − semua pos keluar`. Piutang dan stok ikut dikurangkan karena uangnya memang belum bisa dipakai.
- `untung = omzet − bahan − gaji − tempat − potongan − iklan − pajak`, sebelum cicilan dan ambilan pribadi.
- Simulasi: bahan mengikuti jumlah pembeli. Potongan, pajak, dan piutang mengikuti omzet. Gaji, sewa, dan iklan tetap.
- Ketahanan kas menghitung hari demi hari dengan tanggal gajian, sewa, dan cicilan yang diisi. Belanja bahan tidak dihitung karena tidak ada penjualan.
- Mutasi yang bukan sebulan penuh disetarakan ke 30 hari.
- "Temuan" ditulis dengan aturan tetap, bukan AI, jadi selalu bisa ditelusuri.

## Privasi

Tidak ada server, akun, atau pelacak. `public/_headers` memasang `connect-src 'none'`, jadi peramban sendiri yang melarang halaman ini mengirim data. Angka disimpan di `localStorage`. Tautan berbagi memuat angkanya setelah tanda `#`, bagian yang tidak dikirim peramban ke server.

Membuka tautan kiriman tidak pernah menimpa angka milik penerima. Ada tesnya di `src/lib/toko.test.ts`.

## Batasan yang perlu diketahui

- Pembaca mutasi dibuat dari contoh format di proyek sumber terbuka, **belum diuji dengan berkas asli dari tiap bank**. Berkas yang tidak dikenali ditolak dengan penjelasan, bukan ditebak.
- PDF belum bisa dibaca.
- Angka contoh dibuat supaya masuk akal, bukan rata-rata industri.
- Tampilan diuji di Chrome (layar 320 sampai 1920 px). Safari dan Firefox belum diuji langsung.

## Pasang ke Cloudflare Pages

```bash
npx wrangler@4 login     # sekali saja per laptop
npm run deploy           # build lalu unggah ke proyek terawang-web
```

Setelah itu sambungkan `terawang.atazi.xyz` di dasbor Pages (Custom domains). Kalau domainnya beda, ganti `SITUS` di `src/config.ts` serta alamat di `index.html`.

## Lisensi pihak ketiga

Huruf [Commissioner](https://github.com/kosbarts/Commissioner) memakai SIL Open Font License (`public/huruf/LISENSI-OFL.txt`). SheetJS memakai Apache 2.0.
