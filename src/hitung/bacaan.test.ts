import { describe, expect, it } from 'vitest'
import { JENIS, NOL } from './angka.ts'
import { bacaan, ringkasan } from './bacaan.ts'
import { JADWAL_AWAL, ketahanan } from './hitung.ts'

const kini = new Date(2026, 11, 23)
const dari = (id: string) => {
  const a = JENIS.find((j) => j.id === id)!.angka
  return { a, k: ketahanan(a, JADWAL_AWAL, kini) }
}

describe('bacaan', () => {
  it('memberi tepat tiga temuan untuk setiap contoh, tanpa angka rusak', () => {
    for (const j of JENIS) {
      const t = bacaan(j.angka, ketahanan(j.angka, JADWAL_AWAL, kini))
      expect(t, j.id).toHaveLength(3)
      for (const x of t) expect(`${x.judul} ${x.isi}`).not.toMatch(/NaN|Infinity|undefined|−Rp|Rp0\b/)
    }
  })
  it('mendahulukan tekor, lalu piutang, untuk konveksi', () => {
    const { a, k } = dari('konveksi')
    const t = bacaan(a, k)
    expect(t[0].id).toBe('tekor')
    expect(t.map((x) => x.id)).toContain('kas')
    expect(bacaan(a, null)[1].isi).toContain('sisa Rp13,6 juta')
  })
  it('diam kalau omzet belum diisi', () => {
    expect(bacaan(NOL, null)).toEqual([])
  })
  it('memuji cadangan yang sehat', () => {
    const a = { ...NOL, omzet: 100e6, bahan: 40e6, gaji: 10e6, kas: 500e6 }
    expect(bacaan(a, ketahanan(a, JADWAL_AWAL, kini)).some((t) => t.id === 'aman')).toBe(true)
  })
})

describe('ringkasan', () => {
  it('memuat omzet, sisa, dan ketahanan kas', () => {
    const { a, k } = dari('kedai')
    const r = ringkasan(a, k, 'Kopi Pojok', '23 Desember 2026')
    expect(r).toContain('*Cek uang usaha Kopi Pojok*')
    expect(r).toContain('Omzet sebulan: Rp85 juta')
    expect(r).toContain('*Tersisa Rp6 juta*')
    expect(r).toContain('Kas cukup 8 hari')
  })
})
