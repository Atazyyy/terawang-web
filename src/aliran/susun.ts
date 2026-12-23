// Dari angka usaha menjadi susunan garis tiap cabang.
import { ID_POS, type Angka, type IdPos } from '../hitung/angka.ts'
import { bagiTambalan, jumlahKeluar, sisa, untung } from '../hitung/hitung.ts'
import { bagiGaris, nilaiSatuGaris, type MasukanCabang } from './tata.ts'

export type IdCabang = IdPos | 'sisa'
export interface Susunan {
  cabang: (MasukanCabang & { id: IdCabang })[]
  /** Nilai rupiah satu garis. */
  satu: number
  total: number
}

function bagi(id: IdCabang[], nilai: number[], sumber: number, satu: number): Susunan {
  const besar = Math.max(sumber, nilai.reduce((a, x) => a + x, 0))
  if (besar <= 0 || satu <= 0) return { cabang: id.map((i) => ({ id: i, n: 0, terus: i === 'sisa' })), satu, total: 0 }
  const total = Math.max(1, Math.round(besar / satu))
  const garis = bagiGaris(nilai, total)
  const t = bagiTambalan(garis, sumber >= besar - 1 ? total : Math.round(sumber / satu))
  return { cabang: id.map((i, k) => ({ id: i, n: t[k].n, tambal: t[k].tambal, terus: i === 'sisa' })), satu, total }
}

/** Seluruh omzet, dari pemasok sampai yang tersisa. */
export function susunPenuh(a: Angka, satu = nilaiSatuGaris(Math.max(a.omzet, jumlahKeluar(a)))): Susunan {
  return bagi([...ID_POS, 'sisa'], [...ID_POS.map((i) => a[i]), Math.max(0, sisa(a))], a.omzet, satu)
}

const SETELAH_UNTUNG: IdPos[] = ['cicilan', 'piutang', 'stok', 'pribadi']
/** Hanya bagian untung: ke mana perginya sebelum menjadi kas. */
export function susunUntung(a: Angka): Susunan {
  const u = Math.max(0, untung(a))
  const nilai = SETELAH_UNTUNG.map((i) => a[i])
  const besar = Math.max(u, nilai.reduce((x, y) => x + y, 0))
  return bagi([...SETELAH_UNTUNG, 'sisa'], [...nilai, Math.max(0, sisa(a))], u, nilaiSatuGaris(besar, 105))
}

/** Pertahankan nilai satu garis selagi angkanya digeser, supaya gambar tidak tiba-tiba berganti skala. */
export function satuStabil(lama: number, besar: number): number {
  const n = lama > 0 ? besar / lama : 0
  return n >= 95 && n <= 235 ? lama : nilaiSatuGaris(besar)
}
