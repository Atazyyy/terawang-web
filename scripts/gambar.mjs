// Membuat ikon PNG, gambar pratinjau tautan (og.jpg), dan gambar README dari halaman aslinya.
// Pakai: npm run dev (biarkan jalan), lalu npm run gambar
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

await sharp('public/ikon.svg', { density: 400 }).resize(180, 180).flatten({ background: '#C91848' }).png().toFile('public/ikon-180.png')

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars'] })
const alamat = process.argv[2] ?? 'http://127.0.0.1:5327/'
// 1280, bukan 1200: tampilan laptop baru dipakai mulai lebar 1240. Perbandingannya tetap 1200×630.
const p = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })
await p.goto(alamat, { waitUntil: 'load' })
await p.addStyleTag({ content: '.kepala nav,.lampu,.tindakan,.keterangan,.kolom-kolom{display:none!important}.kepala{height:106px}.merek{font-size:1.875rem}.pengantar{font-size:1.625rem!important}.judul-utama{font-size:76px!important}' })
await p.waitForTimeout(3200)
const isi = await p.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 672 } })
// JPEG 4:4:4: garis tipis tetap tajam dan ukurannya kecil, supaya pratinjau di WhatsApp cepat muncul.
await sharp(isi).resize(1200, 630).jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile('public/og.jpg')

fs.mkdirSync('docs', { recursive: true })
await Promise.all([['dilihat', 1440, 790, null], ['diraba', 1440, 860, '#diraba'], ['diterawang', 1440, 760, '#diterawang'], ['lembar', 1440, 900, '#lembar'], ['hp', 390, 800, null]].map(async ([nama, w, h, ke]) => {
  const hp = w < 800
  const q = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: hp, hasTouch: hp })
  await q.goto(alamat, { waitUntil: 'load' })
  await q.waitForTimeout(600)
  if (ke) await q.evaluate((k) => window.scrollTo({ top: document.querySelector(k).getBoundingClientRect().top + scrollY - 20, behavior: 'instant' }), ke)
  await q.waitForTimeout(2600)
  await sharp(await q.screenshot()).resize({ width: hp ? 780 : 1600 }).webp({ quality: 82 }).toFile(`docs/${nama}.webp`)
  await q.close()
}))
await b.close()
console.log('public/ikon-180.png, public/og.jpg, dan docs/*.webp selesai')
