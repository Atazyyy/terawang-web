import { describe, expect, it } from 'vitest'
import { bagiGaris, hitungTata, jalurSvg, nilaiSatuGaris } from '../aliran/tata.ts'
import { ID_POS, JENIS, NOL, jenisDari, type Angka } from './angka.ts'
import { COBA_NOL, JADWAL_AWAL, bagiHari, bagiTambalan, biayaTetap, impasPembeli, jumlahKeluar, ketahanan, mulaiUntukAnda, satuPersen, sisa, terapkan, umurGaris, untukSiapa, untung } from './hitung.ts'
import { bacaRupiah, persen, rupiah, rupiahPenuh, rupiahSingkat } from './rupiah.ts'

const kedai = jenisDari('kedai').angka

describe('rupiah', () => {
  it('menulis singkat dengan satuan yang benar', () => {
    expect(rupiah(0)).toBe('Rp0')
    expect(rupiah(850)).toBe('Rp850')
    expect(rupiah(425_000)).toBe('Rp425 ribu')
    expect(rupiah(6_200_000)).toBe('Rp6,2 juta')
    expect(rupiah(17_000_000)).toBe('Rp17 juta')
    expect(rupiah(240_400_000)).toBe('Rp240 juta')
    expect(rupiah(1_250_000_000)).toBe('Rp1,25 miliar')
    expect(rupiah(999_950_000)).toBe('Rp1 miliar')
    expect(rupiah(999_999)).toBe('Rp1 juta')
    expect(rupiah(-3_400_000)).toBe('−Rp3,4 juta')
    expect(rupiahSingkat(17_250_000)).toBe('Rp17,3 jt')
    expect(rupiahPenuh(17_250_000)).toBe('Rp17.250.000')
    expect(rupiahPenuh(-0.2)).toBe('Rp0')
  })
  it('membaca tulisan orang', () => {
    const uji: [string, number | null][] = [
      ['85jt', 85e6], ['85 juta', 85e6], ['Rp 17.250.000', 17_250_000], ['17,25 jt', 17_250_000], ['17.25jt', 17_250_000],
      ['1,2 M', 1.2e9], ['1.2 miliar', 1.2e9], ['750rb', 750e3], ['750 ribu', 750e3], ['1.500 jt', 1.5e9], ['1.500', 1500],
      ['Rp17.250.000,00', 17_250_000], ['1,500,000.00', 1_500_000], ['85000000', 85e6], ['Rp2.000.000,-', 2e6], ['0,5 jt', 5e5], ['0.500 jt', 5e5],
      ['', null], ['abc', null], ['12.34.5', null], ['1.2.3,4,5', null],
    ]
    for (const [t, n] of uji) expect(bacaRupiah(t), t).toBe(n)
  })
  it('persen tidak menghapus bagian kecil', () => {
    expect(persen(0.2)).toBe('20%')
    expect(persen(0.005)).toBe('0,5%')
    expect(persen(0)).toBe('0%')
  })
})

describe('contoh usaha', () => {
  it('semua contoh lengkap, dan identitas kasnya cocok', () => {
    for (const j of JENIS) {
      for (const id of ID_POS) expect(j.angka[id], `${j.id}.${id}`).toBeGreaterThan(0)
      expect(sisa(j.angka) + jumlahKeluar(j.angka)).toBeCloseTo(j.angka.omzet, 3)
      // Untung di kertas dikurangi empat hal yang tidak tampak di laporan = sisa kas.
      const a = j.angka
      expect(untung(a) - a.cicilan - a.piutang - a.stok - a.pribadi).toBeCloseTo(sisa(a), 3)
    }
  })
  it('ada contoh usaha yang tekor, supaya keadaan itu ikut terlihat', () => {
    expect(JENIS.some((j) => sisa(j.angka) < 0)).toBe(true)
  })
})

describe('skenario', () => {
  it('tanpa perubahan hasilnya sama', () => {
    expect(sisa(terapkan(kedai, COBA_NOL))).toBeCloseTo(sisa(kedai), 6)
  })
  it('harga naik 1% menambah 1% dari bagian omzet yang benar-benar diterima', () => {
    const t = satuPersen(kedai).find((x) => x.id === 'harga')!
    expect(t.tambah).toBeCloseTo(0.01 * (kedai.omzet - kedai.potongan - kedai.pajak - kedai.piutang), 3)
  })
  it('harga selalu lebih terasa daripada jumlah pembeli, dan urutannya menurun', () => {
    for (const j of JENIS) {
      const u = satuPersen(j.angka)
      expect(u.findIndex((x) => x.id === 'harga')).toBeLessThan(u.findIndex((x) => x.id === 'pembeli'))
      for (let i = 1; i < u.length; i++) expect(u[i - 1].tambah).toBeGreaterThanOrEqual(u[i].tambah)
    }
  })
  it('titik impas pembeli: menerapkannya mengembalikan hasil semula', () => {
    for (const j of JENIS) {
      for (const harga of [-10, -3, 2, 5, 12]) {
        const v = impasPembeli(j.angka, harga)
        if (v === null) continue
        expect(Math.sign(v)).toBe(-Math.sign(harga))
        expect(sisa(terapkan(j.angka, { ...COBA_NOL, harga, pembeli: v * 100 }))).toBeCloseTo(sisa(j.angka), 0)
      }
    }
  })
  it('diskon yang memakan seluruh margin tidak punya titik impas', () => {
    expect(impasPembeli(jenisDari('grosir').angka, -20)).toBeNull()
  })
})

describe('kalender', () => {
  it('hari terbagi habis, urut, dan tidak tumpang tindih', () => {
    for (const j of JENIS.filter((x) => sisa(x.angka) >= 0)) {
      const r = bagiHari(j.angka, 31)
      expect(r[0].dari).toBe(0)
      expect(r.at(-1)!.sampai).toBeCloseTo(31, 6)
      for (let i = 1; i < r.length; i++) expect(r[i].dari).toBeCloseTo(r[i - 1].sampai, 9)
    }
  })
  it('kedai: tanggal pertama untuk pemasok, akhir bulan untuk Anda', () => {
    const r = bagiHari(kedai, 31)
    expect(untukSiapa(r, 1)).toBe('bahan')
    expect(untukSiapa(r, 31)).toBe('sisa')
    const m = mulaiUntukAnda(r, 31)!
    const milik = ((kedai.pribadi + sisa(kedai)) / kedai.omzet) * 31
    expect(m).toBe(Math.floor(31 - milik) + 1)
  })
  it('usaha yang tekor tidak punya hari sisa', () => {
    const r = bagiHari(jenisDari('konveksi').angka, 30)
    expect(r.some((k) => k.id === 'sisa')).toBe(false)
    expect(r.at(-1)!.sampai).toBeGreaterThan(30)
  })
  it('omzet nol tidak membuat angka aneh', () => {
    expect(bagiHari(NOL, 30)).toEqual([])
    expect(mulaiUntukAnda([], 30)).toBeNull()
  })
})

describe('ketahanan kas', () => {
  const hariIni = new Date(2026, 11, 23)
  const a: Angka = { ...NOL, omzet: 50e6, gaji: 10e6, tempat: 5e6, cicilan: 3e6, kas: 16e6 }
  it('berhenti di tagihan pertama yang tidak terbayar', () => {
    // 25 Des gaji 10 → sisa 6; 1 Jan sewa 5 → sisa 1; 10 Jan cicilan 3 → tidak cukup.
    const k = ketahanan(a, JADWAL_AWAL, hariIni)
    expect(k.sebab).toBe('cicilan')
    expect(k.habis!.toDateString()).toBe(new Date(2027, 0, 10).toDateString())
    expect(k.hari).toBe(17)
    expect(k.peristiwa.map((p) => p.id)).toEqual(['gaji', 'tempat', 'cicilan'])
  })
  it('tanggal 31 jatuh di akhir bulan yang lebih pendek', () => {
    const k = ketahanan({ ...a, kas: 100e6 }, { gaji: 31, tempat: 31, cicilan: 31 }, new Date(2027, 0, 31))
    expect(k.peristiwa[0].tanggal.toDateString()).toBe(new Date(2027, 1, 28).toDateString())
  })
  it('tanpa biaya tetap: tidak terbatas', () => {
    expect(ketahanan({ ...NOL, kas: 5e6 }, JADWAL_AWAL, hariIni).hari).toBeNull()
  })
  it('kas nol habis di tagihan pertama', () => {
    expect(ketahanan({ ...a, kas: 0 }, JADWAL_AWAL, hariIni).sebab).toBe('gaji')
  })
  it('umur garis: jumlahnya sama dengan kas, urut, dan berakhir di hari kas habis', () => {
    const k = ketahanan(a, JADWAL_AWAL, hariIni)
    const u = umurGaris(k, a.kas, 0.25e6)
    expect(u).toHaveLength(64)
    for (let i = 1; i < u.length; i++) expect(u[i].hari).toBeGreaterThanOrEqual(u[i - 1].hari)
    expect(u[0]).toEqual({ hari: 2, id: 'gaji' })
    expect(u.at(-1)).toEqual({ hari: 18, id: 'cicilan' })
    expect(biayaTetap(a)).toBe(18e6)
  })
})

describe('pembagian garis', () => {
  it('jumlah selalu tepat dan bagian kecil tetap terlihat', () => {
    for (const j of JENIS) {
      const nilai = [...ID_POS.map((id) => j.angka[id]), Math.max(0, sisa(j.angka))]
      const satu = nilaiSatuGaris(j.angka.omzet)
      const total = Math.round(Math.max(j.angka.omzet, jumlahKeluar(j.angka)) / satu)
      const g = bagiGaris(nilai, total)
      expect(g.reduce((t, x) => t + x, 0)).toBe(total)
      nilai.forEach((x, i) => x > 0 && expect(g[i], `${j.id} ${i}`).toBeGreaterThan(0))
      g.forEach((x, i) => expect(Math.abs(x * satu - nilai[i])).toBeLessThan(satu * 1.6))
    }
  })
  it('nilai satu garis selalu angka bulat yang enak disebut', () => {
    expect(nilaiSatuGaris(85e6)).toBe(500_000)
    for (const o of [3e6, 12e6, 85e6, 240e6, 900e6, 7.7e9]) {
      const n = o / nilaiSatuGaris(o)
      expect(n).toBeGreaterThan(110)
      expect(n).toBeLessThan(205)
    }
    expect(nilaiSatuGaris(0)).toBe(0)
  })
  it('tambalan: garis dari omzet dipakai dulu, sisanya ditambal', () => {
    expect(bagiTambalan([5, 3, 4], 7)).toEqual([{ n: 5, tambal: 0 }, { n: 2, tambal: 1 }, { n: 0, tambal: 4 }])
  })
})

describe('tata letak', () => {
  const dasar = { panjang: 1440, padAwal: 170, padAkhir: 150, lebarMin: 100, sela: 12, v0: 150, vAkhir: 560, rMin: 20, jarak: 1.9 }
  const cabang = [{ id: 'a', n: 60 }, { id: 'b', n: 30 }, { id: 'c', n: 8, tambal: 4 }, { id: 'd', n: 0, tambal: 9 }, { id: 'e', n: 0, terus: true }]
  it('kolom tidak bertumpuk dan muat di lebar layar', () => {
    for (const panjang of [1100, 1280, 1440, 1920]) {
      const t = hitungTata(cabang, { ...dasar, panjang, tegak: false })
      const jatuh = t.kolom.slice(0, -1)
      for (let i = 1; i < jatuh.length; i++) expect(jatuh[i].awal).toBeGreaterThanOrEqual(jatuh[i - 1].awal + jatuh[i - 1].lebar)
      expect(jatuh.at(-1)!.awal + jatuh.at(-1)!.lebar).toBeLessThanOrEqual(panjang)
    }
  })
  it('tiap garis punya tempat sendiri di batang dan di jatuhan', () => {
    const t = hitungTata(cabang, { ...dasar, tegak: false })
    expect(t.garis).toHaveLength(111)
    expect(new Set(t.garis.map((g) => g.v.toFixed(3))).size).toBe(111)
    expect(new Set(t.garis.map((g) => g.u.toFixed(3))).size).toBe(111)
    // Garis dari sumber tidak pernah saling memotong: yang jatuh lebih kiri selalu lebih rendah di batang.
    const sumber = t.garis.filter((g) => g.arah === 1).sort((x, y) => x.u - y.u)
    for (let i = 1; i < sumber.length; i++) expect(sumber[i].v).toBeLessThan(sumber[i - 1].v)
    const muara = t.garis.filter((g) => g.arah === -1).sort((x, y) => x.u - y.u)
    for (let i = 1; i < muara.length; i++) expect(muara[i].v).toBeGreaterThan(muara[i - 1].v)
  })
  it('jalur SVG sah di dua arah', () => {
    for (const tegak of [false, true]) {
      const t = hitungTata(cabang, { ...dasar, tegak })
      for (const g of t.garis) expect(jalurSvg(g, t)).toMatch(/^M[-\d.]+ [-\d.]+L[-\d.]+ [-\d.]+(A[\d.]+ [\d.]+ 0 0 [01] [-\d.]+ [-\d.]+L[-\d.]+ [-\d.]+)?$/)
    }
  })
})
