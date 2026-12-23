// Mencetak halaman menjadi HTML statis supaya teksnya langsung tampil dan terbaca mesin pencari.
// Dijalankan otomatis oleh `npm run build`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const akar = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(akar, 'dist')
const ssr = path.join(akar, 'dist-ssr')
const { render, SITUS } = await import(pathToFileURL(path.join(ssr, 'entry-server.js')).href)

const berkas = path.join(dist, 'index.html')
const kosong = '<div id="root"></div>'
const html = fs.readFileSync(berkas, 'utf8')
if (!html.includes(kosong)) throw new Error('Penanda <div id="root"></div> tidak ditemukan di index.html')
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Terawang',
  url: `${SITUS}/`,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  inLanguage: 'id',
  description: 'Lihat ke mana perginya setiap rupiah usaha Anda. Gratis, tanpa daftar, angka tetap di perangkat Anda.',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'IDR' },
  publisher: { '@type': 'Organization', name: 'AtaziLabs', url: 'https://labs.atazi.xyz' },
}
fs.writeFileSync(
  berkas,
  html
    .replace(kosong, `<div id="root">${render()}</div>`)
    .replace('</head>', `  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>\n  </head>`),
)
const hariIni = new Date().toISOString().slice(0, 10)
fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITUS}/</loc><lastmod>${hariIni}</lastmod></url>\n</urlset>\n`)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITUS}/sitemap.xml\n`)
fs.rmSync(ssr, { recursive: true, force: true })
console.log('Prerender selesai: index.html, sitemap.xml, robots.txt')
