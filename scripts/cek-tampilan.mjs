// Uji hasil build di peramban sungguhan (Chrome terpasang). Pakai: npm run build && npm run cek
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'
import * as XLSX from 'xlsx'

const DIST = path.resolve('dist')
const JENIS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' }
// Header yang sama dengan yang dipasang Cloudflare Pages, supaya CSP ikut teruji.
const csp = fs.readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)[1]
const server = http.createServer((q, r) => {
  const nama = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  const berkas = path.join(DIST, nama === '/' ? 'index.html' : nama)
  if (!berkas.startsWith(DIST) || !fs.existsSync(berkas)) return r.writeHead(404).end()
  r.writeHead(200, { 'Content-Type': JENIS[path.extname(berkas)] ?? 'application/octet-stream', 'Content-Security-Policy': csp }).end(fs.readFileSync(berkas))
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
const URL_ = `http://127.0.0.1:${server.address().port}/`
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')

let lulus = 0
const gagal = []
const cek = (nama, ya, ket = '') => (ya ? lulus++ : gagal.push(`${nama}${ket ? ` → ${ket}` : ''}`))
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms))

const luncur = (args = []) => chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', ...args] })
const b = await luncur()
async function buka(nama, opsi = {}, url = URL_, peramban = b) {
  const c = await peramban.newContext({ viewport: { width: 1440, height: 860 }, ...opsi })
  const p = await c.newPage()
  p.setDefaultTimeout(5000)
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && gagal.push(`${nama}: konsol ${m.text().slice(0, 200)}`))
  p.on('pageerror', (e) => gagal.push(`${nama}: ${e.message.slice(0, 200)}`))
  await p.goto(url, { waitUntil: 'load' })
  await p.waitForSelector('.kolom')
  return p
}
const judul = (p) => p.locator('h1').innerText().then((t) => t.replace(/\s+/g, ' ').trim())

const uji = {
  async lebar() {
    await Promise.all([320, 360, 390, 768, 1024, 1239, 1240, 1366, 1440, 1920].map(async (w) => {
      const hp = w < 800
      const p = await buka(`lebar ${w}`, { viewport: { width: w, height: hp ? 760 : 900 }, isMobile: hp, hasTouch: hp })
      for (const usaha of ['Kedai kopi', 'Konveksi', 'Grosir', 'Toko online']) {
        await p.getByRole('radio', { name: usaha }).check({ force: true })
        await tunggu(120)
        const h = await p.evaluate(() => {
          const lebih = document.documentElement.scrollWidth - document.documentElement.clientWidth
          const biang = lebih > 0 ? [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.contoh-usaha')).slice(0, 5).map((e) => `${e.tagName}.${e.className}`).join(' ') : ''
          const potong = [...document.querySelectorAll('.kolom label, .kolom .isian, .kertas th, .kertas td, .tombol, .tuas .nama, .tuas .nilai, h1 span, h2, .lama')]
            .filter((e) => { const k = e.getBoundingClientRect(); return k.width > 0 && (k.right > innerWidth + 1 || k.left < -1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') })
            .map((e) => `${e.className || e.tagName}:${e.textContent.slice(0, 24)}`)
          const [a, z] = [...document.querySelectorAll('h1 span')].map((e) => e.getBoundingClientRect())
          const tindih = a.top === z.top && a.right > z.left - 8
          const kolom = [...document.querySelectorAll('.dilihat .kolom')].map((e) => [...e.querySelectorAll('label, .isian')].reduce((m, x) => { const r = document.createRange(); r.selectNodeContents(x.tagName === 'LABEL' ? x : x.querySelector('input')); const k = (x.tagName === 'LABEL' ? r : x).getBoundingClientRect(); return { l: Math.min(m.l, k.left), r: Math.max(m.r, k.right), t: e.getBoundingClientRect().top } }, { l: 1e9, r: -1e9, t: 0 }))
          const rapat = kolom.some((k, i) => kolom[i + 1] && kolom[i + 1].t === k.t && k.r > kolom[i + 1].l)
          const pilihan = document.querySelector('.contoh-usaha')
          return { lebih, biang, potong, tindih, rapat, gulir: pilihan.scrollWidth - pilihan.clientWidth }
        })
        cek(`${w}px ${usaha}: tidak melebar`, h.lebih <= 0, `${h.lebih}px ${h.biang}`)
        if (w >= 1240) cek(`${w}px ${usaha}: pilihan contoh terlihat semua`, h.gulir <= 0, `tersembunyi ${h.gulir}px`)
        cek(`${w}px ${usaha}: tidak ada teks terpotong`, !h.potong.length, h.potong.slice(0, 4).join(' | '))
        cek(`${w}px ${usaha}: judul dan kolom tidak bertumpuk`, !h.tindih && !h.rapat, JSON.stringify(h))
      }
      await p.context().close()
    }))
  },

  async tinggi() {
    // Ukuran isi jendela yang umum di laptop: tombol utama harus terlihat tanpa menggulir.
    await Promise.all([[1366, 625], [1366, 657], [1280, 640], [1440, 780], [1536, 730], [1920, 940]].map(async ([w, h]) => {
      const p = await buka(`tinggi ${w}x${h}`, { viewport: { width: w, height: h } })
      for (const usaha of ['Kedai kopi', 'Grosir', 'Kontraktor']) {
        await p.getByRole('radio', { name: usaha }).check({ force: true })
        await tunggu(120)
        const bawah = await p.getByRole('button', { name: 'Isi angka saya' }).evaluate((e) => e.getBoundingClientRect().bottom + scrollY)
        cek(`${w}×${h} ${usaha}: tombol utama terlihat`, bawah <= h, `berakhir di ${Math.round(bawah)}`)
      }
      await p.context().close()
    }))
  },

  async isian() {
    const p = await buka('isian')
    await p.getByRole('button', { name: 'Isi angka saya' }).click()
    cek('tombol Isi angka memfokus omzet', await p.locator('#isi-omzet').evaluate((e) => e === document.activeElement))
    await p.keyboard.type('250jt')
    await p.keyboard.press('Enter')
    cek('omzet 250jt terbaca', (await judul(p)).startsWith('Rp250 juta masuk.'), await judul(p))
    cek('Enter pindah ke isian berikutnya', await p.locator('#isi-bahan').evaluate((e) => e === document.activeElement))
    cek('isian berikutnya dibuka dengan angka terbaru', (await p.locator('#isi-bahan').inputValue()) === '90.000.000', await p.locator('#isi-bahan').inputValue())
    cek('pos lain ditandai perkiraan', (await p.locator('#isi-gaji').inputValue()).startsWith('±'))
    await p.keyboard.type('100')
    await p.keyboard.press('Enter')
    cek('angka 100 tanpa satuan dibaca juta', (await p.locator('#isi-bahan').inputValue()) === 'Rp100 jt', await p.locator('#isi-bahan').inputValue())
    await p.keyboard.type('1500000')
    cek('titik ribuan muncul saat mengetik', (await p.locator('#isi-gaji').inputValue()) === '1.500.000', await p.locator('#isi-gaji').inputValue())
    await p.keyboard.press('Escape')
    cek('Escape membatalkan ketikan', (await p.locator('#isi-gaji').inputValue()).startsWith('±'))
    const geser = p.getByRole('slider', { name: 'Geser Pajak' })
    const awal = Number(await geser.inputValue())
    await geser.focus()
    await p.keyboard.press('ArrowRight')
    cek('panah menggeser tepat satu garis', Number(await geser.inputValue()) === awal + 1)
    const sebelum = await judul(p)
    await p.reload({ waitUntil: 'load' })
    await p.waitForSelector('.kolom')
    cek('angka tersimpan setelah dimuat ulang', (await judul(p)) === sebelum, `${sebelum} / ${await judul(p)}`)
    await p.getByRole('button', { name: 'Mulai lagi' }).click()
    await p.getByRole('button', { name: 'Ya, hapus' }).click()
    cek('Mulai lagi mengembalikan contoh', (await judul(p)) === 'Rp85 juta masuk. Rp6 juta tersisa.', await judul(p))
    cek('penyimpanan ikut bersih', (await p.evaluate(() => localStorage.getItem('terawang-v1'))) === null)
    for (const isi of ['0', '7500000000000', 'abc']) {
      await p.locator('#isi-omzet').fill(isi)
      await p.keyboard.press('Tab')
      cek(`omzet "${isi}" tidak merusak halaman`, !/NaN|Infinity|undefined/.test(await p.locator('body').innerText()))
    }
    await p.context().close()
  },

  async impor() {
    const p = await buka('impor')
    const mutasi = [['Tanggal', 'Keterangan', 'Debit', 'Kredit', 'Saldo'], ['01/11/2026', 'Penjualan QRIS', null, 60000000, 70000000], ['02/11/2026', 'Bayar supplier kain', 25000000, null, 45000000], ['05/11/2026', 'Gaji penjahit', 12000000, null, 33000000], ['20/11/2026', 'Budi Santoso', 3000000, null, 30000000], ['30/11/2026', 'PLN listrik', 1000000, null, 29000000]]
    const buku = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(buku, XLSX.utils.aoa_to_sheet(mutasi), 'Mutasi')
    const taruh = (name, buffer, mimeType = 'application/octet-stream') => p.locator('input[type=file]').setInputFiles({ name, mimeType, buffer })
    const mulai = async () => {
      if (!(await p.locator('dialog[open]').count())) await p.getByRole('button', { name: /Baca mutasi/ }).click()
    }
    await mulai()
    await taruh('mutasi.pdf', Buffer.from('%PDF-1.4'), 'application/pdf')
    cek('PDF ditolak dengan penjelasan', /PDF belum bisa/.test(await p.getByRole('alert').innerText()))
    await taruh('foto.csv', Buffer.from('halo\ndunia'))
    await tunggu(150)
    cek('berkas asing ditolak dengan penjelasan', /belum dikenali/.test(await p.getByRole('alert').innerText()))
    for (const [nama, isi] of [['mutasi.xlsx', XLSX.write(buku, { type: 'buffer', bookType: 'xlsx' })], ['mutasi.xls', XLSX.write(buku, { type: 'buffer', bookType: 'biff8' })], ['mutasi-web.xls', Buffer.from(XLSX.write(buku, { type: 'string', bookType: 'html' }))], ['mutasi.csv', Buffer.from(XLSX.utils.sheet_to_csv(buku.Sheets.Mutasi))]]) {
      await mulai()
      await taruh(nama, isi)
      await p.getByRole('heading', { name: 'Cek pengelompokannya' }).waitFor()
      const info = await p.locator('.impor-info').innerText()
      cek(`${nama}: 5 transaksi, satu nama belum jelas`, /5 transaksi/.test(info) && /1 nama belum jelas/.test(info), info)
      const kaki = await p.locator('.impor footer').innerText()
      cek(`${nama}: jumlahnya benar`, /Rp60 juta masuk, Rp22 juta tersisa/.test(kaki), kaki.replace(/\s+/g, ' '))
      if (nama !== 'mutasi.csv') await p.getByRole('button', { name: 'Ganti berkas' }).click()
    }
    await p.getByLabel('Kelompok untuk BUDI SANTOSO').selectOption('gaji')
    cek('memilih kelompok langsung mengubah hasil', /Rp19 juta tersisa/.test(await p.locator('.impor footer').innerText()))
    await p.getByRole('button', { name: 'Pakai angka ini' }).click()
    cek('angka mutasi masuk ke halaman', (await judul(p)) === 'Rp60 juta masuk. Rp19 juta tersisa.', await judul(p))
    cek('kas diisi dari saldo akhir', (await p.locator('#isi-kas').inputValue()) === '±Rp29 jt', await p.locator('#isi-kas').inputValue())
    await p.context().close()
  },

  async bagikan() {
    const p = await buka('bagikan', { permissions: ['clipboard-read', 'clipboard-write'] })
    await p.locator('#isi-omzet').fill('320jt')
    await p.keyboard.press('Enter')
    await p.locator('#nama-usaha').fill('Konveksi Maju & Co')
    await p.getByRole('button', { name: 'Salin tautan' }).click()
    await p.getByText('Tautan tersalin').waitFor()
    const tautan = await p.evaluate(() => navigator.clipboard.readText())
    const wa = await p.getByRole('link', { name: 'Kirim lewat WhatsApp' }).getAttribute('href')
    cek('teks WhatsApp memuat nama dan omzet', decodeURIComponent(wa).includes('Konveksi Maju & Co') && decodeURIComponent(wa).includes('Rp320 juta'), decodeURIComponent(wa).slice(0, 90))
    const q = await buka('bagikan-terima', {}, tautan)
    cek('tautan membuka angka yang sama', (await judul(q)) === (await judul(p)), `${await judul(q)} / ${await judul(p)}`)
    cek('penerima diberi tahu ini kiriman', /Konveksi Maju & Co/.test(await q.locator('.kiriman').innerText()))
    await q.locator('#isi-gaji').fill('1jt')
    await q.keyboard.press('Enter')
    cek('angka kiriman tidak menimpa simpanan', (await q.evaluate(() => localStorage.getItem('terawang-v1'))) === null)
    await q.getByRole('button', { name: 'Tutup kiriman' }).click()
    cek('Tutup kiriman kembali ke contoh', (await judul(q)).startsWith('Rp85 juta'))
    const r = await buka('tautan rusak', {}, `${URL_}#d=bukanbase64yangsah`)
    cek('tautan rusak diabaikan', (await judul(r)).startsWith('Rp85 juta'))
    await Promise.all([p, q, r].map((x) => x.context().close()))
  },

  async simulasi() {
    const p = await buka('simulasi')
    const baca = () => p.locator('.hasil-coba .nanti b').innerText()
    cek('simulasi awal harga +5%', (await baca()) === 'Rp10 juta', await baca())
    await p.getByLabel('Harga jual').fill('-10')
    cek('diskon 10% menampilkan tambahan pembeli', /Diskon 10% perlu tambahan \d+ pembeli/.test(await p.locator('.impas').innerText()), await p.locator('.impas').innerText())
    await p.getByRole('button', { name: 'Kembalikan ke semula' }).click()
    cek('kembali ke semula', (await baca()) === 'Rp6 juta', await baca())
    await p.locator('#diterawang').scrollIntoViewIfNeeded()
    await p.locator('.tahan h3').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await p.waitForFunction(() => document.documentElement.dataset.suasana === 'uv')
    cek('lampu UV menyala sendiri di Diterawang', true)
    await p.locator('.lampu').click()
    cek('lampu bisa dimatikan pengunjung', (await p.evaluate(() => document.documentElement.dataset.suasana)) === 'kertas')
    await p.context().close()
  },

  async cetak() {
    const p = await buka('cetak')
    for (const usaha of ['Kedai kopi', 'Konveksi', 'Grosir']) {
      await p.getByRole('radio', { name: usaha }).check({ force: true })
      const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true, path: process.env.KELUAR ? path.join(process.env.KELUAR, `cetak-${usaha.split(' ')[0].toLowerCase()}.pdf`) : undefined })
      const halaman = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
      cek(`cetak ${usaha} muat satu halaman`, halaman === 1, `${halaman} halaman`)
    }
    await p.context().close()
  },

  async tenang() {
    const p = await buka('gerak dikurangi', { reducedMotion: 'reduce' })
    await tunggu(400)
    const a = await p.locator('.bidang canvas').first().screenshot()
    await tunggu(700)
    cek('gerak dikurangi: gambar diam', a.equals(await p.locator('.bidang canvas').first().screenshot()))
    await p.context().close()
    const tanpa = await luncur(['--disable-gpu', '--disable-3d-apis', '--disable-webgl', '--disable-webgl2'])
    const q = await buka('tanpa WebGL', {}, URL_, tanpa)
    await tunggu(300)
    cek('tanpa WebGL: diganti SVG', (await q.locator('.dilihat svg.kanvas path').count()) >= 8, String(await q.locator('.dilihat svg.kanvas path').count()))
    await tanpa.close()
  },

  async akses() {
    await Promise.all([['kertas', 1440], ['uv', 1440], ['kertas', 390], ['uv', 390]].map(async ([suasana, w]) => {
      const p = await buka(`akses ${suasana} ${w}`, { viewport: { width: w, height: 800 }, reducedMotion: 'reduce' })
      if (suasana === 'uv') await p.locator('.lampu').click()
      await tunggu(300)
      const periksa = async (nama) => {
        await p.evaluate((kode) => { if (!window.axe) { const s = document.createElement('script'); s.textContent = kode } }, axe)
        const h = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message?.slice(0, 120) ?? ''}`).join(' || ')}`))
        cek(`axe ${nama}`, !h.length, h.join('\n      '))
      }
      // CSP halaman melarang skrip sisipan, jadi axe dimasukkan lewat protokol peramban.
      await p.evaluate(axe)
      await periksa(`${suasana} ${w}px`)
      await p.getByRole('button', { name: /Baca mutasi/ }).click()
      await p.getByRole('button', { name: /mutasi contoh/ }).click()
      await tunggu(200)
      await periksa(`${suasana} ${w}px, dialog mutasi`)
      await p.context().close()
    }))
  },

  async muat() {
    for (const [nama, viewport, hp] of [['HP, 4G lambat, CPU 4×', { width: 390, height: 760 }, true], ['laptop, 4G lambat', { width: 1366, height: 680 }, false]]) {
      const c = await b.newContext({ viewport, isMobile: hp, hasTouch: hp, deviceScaleFactor: hp ? 3 : 1 })
      const p = await c.newPage()
      const cdp = await c.newCDPSession(p)
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
      if (hp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      let bita = 0
      cdp.on('Network.loadingFinished', (e) => { bita += e.encodedDataLength })
      await p.addInitScript(() => {
        window.ukur = { cls: 0, lcp: 0, biang: [] }
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.ukur.cls += e.value; window.ukur.biang.push(...e.sources.map((s) => `${s.node?.className || s.node?.nodeName}:${e.value.toFixed(3)}`)) } }).observe({ type: 'layout-shift', buffered: true })
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.ukur.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
      })
      await p.goto(URL_, { waitUntil: 'load' })
      await p.waitForSelector('.kolom')
      const siap = await p.evaluate(() => performance.now())
      await tunggu(1500)
      const u = await p.evaluate(() => window.ukur)
      console.log(`  muat ${nama}: judul tampil ${(u.lcp / 1000).toFixed(1)} dtk, bisa dipakai ${(siap / 1000).toFixed(1)} dtk, ${(bita / 1024).toFixed(0)} KB (tanpa kompresi), geseran ${u.cls.toFixed(3)}`)
      cek(`muat ${nama}: tata letak tidak meloncat`, u.cls < 0.1, `${u.cls.toFixed(3)} ${[...new Set(u.biang)].slice(0, 6).join(', ')}`)
      cek(`muat ${nama}: judul tampil di bawah 2,5 detik`, u.lcp < 2500, `${Math.round(u.lcp)} ms`)
      await c.close()
    }
  },

  async lancar() {
    const p = await buka('lancar', { viewport: { width: 390, height: 800 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
    await tunggu(2300)
    const ms = await p.evaluate(() => new Promise((ok) => {
      const t = []
      let lalu = performance.now()
      const f = (k) => { t.push(k - lalu); lalu = k; if (t.length < 90) requestAnimationFrame(f); else ok(t.slice(5).sort((a, b) => a - b)[Math.floor(85 * 0.9)]) }
      requestAnimationFrame(f)
    }))
    cek('CPU diperlambat 6×: 90% bingkai di bawah 34 ms', ms < 34, `${ms.toFixed(1)} ms`)
    console.log(`  bingkai p90 dengan CPU 6× lebih lambat: ${ms.toFixed(1)} ms`)
    await p.context().close()
  },
}

const pilih = process.argv.slice(2)
const jalan = Object.entries(uji).filter(([n]) => !pilih.length || pilih.includes(n))
// Uji waktu dijalankan sendirian supaya angkanya tidak terganggu uji lain.
const SENDIRI = ['muat', 'lancar']
await Promise.all(jalan.filter(([n]) => !SENDIRI.includes(n)).map(([n, f]) => f().catch((e) => gagal.push(`${n}: ${e.message.split('\n').slice(0, 6).join(' ')}`))))
for (const [n, f] of jalan.filter(([n]) => SENDIRI.includes(n))) await f().catch((e) => gagal.push(`${n}: ${e.message}`))
await b.close()
server.close()
console.log(`${lulus} pemeriksaan lolos, ${gagal.length} gagal`)
for (const g of gagal) console.log(`✗ ${g}`)
process.exit(gagal.length ? 1 : 0)
