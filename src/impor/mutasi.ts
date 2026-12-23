// Dari kisi sel menjadi daftar transaksi. Mengenali tata kolom mutasi bank Indonesia dan catatan Excel buatan sendiri.
import { bacaDesimal } from '../hitung/rupiah.ts'
import type { Kisi, Sel } from './csv.ts'

export interface Transaksi {
  tanggal: Date
  ket: string
  /** Positif = uang masuk, negatif = uang keluar. */
  jumlah: number
}
export interface HasilMutasi {
  transaksi: Transaksi[]
  /** Baris berisi angka yang tidak bisa dibaca. */
  dilewati: number
  dari: Date
  sampai: Date
  hari: number
  /** true/false kalau berkas punya kolom saldo yang bisa dicocokkan; null kalau tidak ada. */
  saldoCocok: boolean | null
  /** Saldo setelah transaksi terbaru. null kalau tidak ada kolom saldo atau saldonya tidak cocok. */
  saldoAkhir: number | null
}
export type GagalMutasi = 'kosong' | 'kepala' | 'baris'
export type BacaMutasi = { ok: true; hasil: HasilMutasi } | { ok: false; sebab: GagalMutasi }

const rapi = (s: Sel): string => (s === null || s === undefined ? '' : s instanceof Date ? s.toISOString() : String(s)).replace(/^['’]+/, '').replace(/\s+/g, ' ').trim()
const kunci = (s: Sel): string => rapi(s).toLowerCase().replace(/[._/]+/g, ' ').replace(/\s+/g, ' ').trim()

type Peran = 'tanggal' | 'ket' | 'jumlah' | 'debit' | 'kredit' | 'tanda' | 'saldo'
const NAMA: Record<Peran, RegExp> = {
  tanggal: /^(tanggal( transaksi)?|tgl( tran| transaksi)?|date|transaction date|post date|posting date|waktu)$/,
  ket: /^(keterangan|ket|description|deskripsi|uraian|desk tran|remark( custom)?|transaksi|catatan|rincian|berita|narasi|nama|detail)$/,
  jumlah: /^(jumlah|nominal|amount|mutasi|nilai|total)( \(?(idr|rp)\)?)?$/,
  debit: /^(debit|debet|mutasi debet|mutasi debit|keluar|uang keluar|pengeluaran|db|withdrawal)( \(?(idr|rp)\)?)?$/,
  kredit: /^(credit|kredit|mutasi kredit|masuk|uang masuk|pemasukan|penerimaan|cr|deposit)( \(?(idr|rp)\)?)?$/,
  tanda: /^(tipe|jenis|type|db cr|d k|dk|dc|d c|cr db|glsign|debit kredit|debet kredit)$/,
  saldo: /^(saldo|balance|saldo akhir( mutasi)?|running balance)( \(?(idr|rp)\)?)?$/,
}

/** Angka dalam berbagai penulisan: 1,500,000.00 CR · 1.500.000,00 · (10.000) · -25.000 · 1500000 */
export function bacaJumlah(s: Sel): { n: number; tanda: 1 | -1 | 0 } | null {
  if (typeof s === 'number') return Number.isFinite(s) ? { n: Math.abs(s), tanda: s < 0 ? -1 : 0 } : null
  let t = rapi(s).toUpperCase().replace(/^(RP|IDR)\.?\s*/, '')
  if (!t || t === '-') return null
  let tanda: 1 | -1 | 0 = 0
  const akhir = t.match(/\s*(CR|DB|DR|K|D|C)$/)
  if (akhir) {
    tanda = /^(CR|K|C)$/.test(akhir[1]) ? 1 : -1
    t = t.slice(0, -akhir[0].length)
  }
  if (/^\(.+\)$/.test(t)) {
    tanda = -1
    t = t.slice(1, -1)
  }
  if (/^[-−]/.test(t)) {
    tanda = -1
    t = t.slice(1)
  } else if (/^\+/.test(t)) {
    tanda = 1
    t = t.slice(1)
  }
  t = t.replace(/^(RP|IDR)\.?\s*/, '').replace(/\s/g, '')
  if (!/^[\d.,]+$/.test(t)) return null
  const n = bacaDesimal(t)
  return n === null ? null : { n, tanda }
}

const BULAN: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, agu: 7, aug: 7, ags: 7, agt: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11 }
const sah = (y: number, m: number, d: number): Date | null => {
  const t = new Date(y, m, d)
  return t.getFullYear() === y && t.getMonth() === m && t.getDate() === d ? t : null
}

export interface Periode {
  dari: Date
  sampai: Date
}
/** Tanggal gaya Indonesia (hari dulu). Tanpa tahun: tahunnya diambil dari periode berkas. */
export function bacaTanggal(s: Sel, periode?: Periode | null, kini = new Date()): Date | null {
  if (s instanceof Date) return Number.isNaN(s.getTime()) ? null : new Date(s.getFullYear(), s.getMonth(), s.getDate())
  if (typeof s === 'number') {
    // Nomor seri Excel (hari sejak 30 Des 1899).
    if (s < 20000 || s > 80000) return null
    const u = new Date(Math.round((s - 25569) * 864e5))
    return sah(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate())
  }
  const t = rapi(s)
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return sah(+m[1], +m[2] - 1, +m[3])
  m = t.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})\b/)
  if (m) return sah(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1])
  m = t.match(/^(\d{1,2})[-/. ]([a-z]{3})[a-z]*[-/. ,]*(\d{4}|\d{2})?\b/i)
  if (m) {
    const b = BULAN[m[2].toLowerCase()]
    if (b === undefined) return null
    return m[3] ? sah(m[3].length === 2 ? 2000 + +m[3] : +m[3], b, +m[1]) : tanpaTahun(+m[1], b, periode, kini)
  }
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})$/)
  if (m) return tanpaTahun(+m[1], +m[2] - 1, periode, kini)
  return null
}

function tanpaTahun(d: number, b: number, periode: Periode | null | undefined, kini: Date): Date | null {
  if (periode) {
    for (const y of new Set([periode.dari.getFullYear(), periode.sampai.getFullYear()])) {
      const t = sah(y, b, d)
      if (t && t >= periode.dari && t <= periode.sampai) return t
    }
  }
  // Tanpa periode: ambil tahun yang tidak melewati hari ini.
  const t = sah(kini.getFullYear(), b, d)
  return t && t > kini ? sah(kini.getFullYear() - 1, b, d) : t
}

function cariPeriode(kisi: Kisi, sampaiBaris: number): Periode | null {
  for (const b of kisi.slice(0, sampaiBaris)) {
    const t = b.map(rapi).join(' ')
    if (!/periode|period/i.test(t)) continue
    const semua = [...t.matchAll(/\d{1,4}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}[- ][a-z]{3,9}[- ]\d{4}/gi)].map((x) => bacaTanggal(x[0])).filter((x) => x !== null)
    if (semua.length >= 2) return { dari: semua[0], sampai: semua[1] }
  }
  return null
}

interface Kepala {
  baris: number
  kolom: Partial<Record<Peran, number>>
  /** Beberapa bank memakai dua kolom keterangan. */
  ket: number[]
}

function cariKepala(kisi: Kisi): Kepala | null {
  for (let i = 0; i < Math.min(kisi.length, 40); i++) {
    const nama = kisi[i].map(kunci)
    const kolom: Kepala['kolom'] = {}
    const ket: number[] = []
    nama.forEach((n, k) => {
      if (!n) return
      for (const peran of Object.keys(NAMA) as Peran[]) {
        if (!NAMA[peran].test(n)) continue
        if (peran === 'ket') ket.push(k)
        if (kolom[peran] === undefined) kolom[peran] = k
        break
      }
    })
    const adaUang = kolom.jumlah !== undefined || kolom.debit !== undefined || kolom.kredit !== undefined
    if (kolom.tanggal !== undefined && adaUang) {
      // KlikBCA menaruh penanda CR/DB di kolom tanpa judul, tepat setelah kolom jumlah.
      if (kolom.jumlah !== undefined && kolom.tanda === undefined) {
        const k = kolom.jumlah + 1
        const isi = kisi.slice(i + 1, i + 12).map((b) => rapi(b[k] ?? null).toUpperCase()).filter(Boolean)
        if (!nama[k] && isi.length && isi.every((x) => /^(CR|DB|DR|D|K|C)$/.test(x))) kolom.tanda = k
      }
      return { baris: i, kolom, ket }
    }
  }
  return null
}

export function bacaMutasi(kisi: Kisi, kini = new Date()): BacaMutasi {
  if (!kisi.length) return { ok: false, sebab: 'kosong' }
  const kepala = cariKepala(kisi)
  if (!kepala) return { ok: false, sebab: 'kepala' }
  const { kolom } = kepala
  const periode = cariPeriode(kisi, kepala.baris)
  const transaksi: Transaksi[] = []
  const saldo: (number | null)[] = []
  let dilewati = 0
  const lebar = kisi[kepala.baris].length
  for (const mentah of kisi.slice(kepala.baris + 1)) {
    const b = rapatkan(mentah, lebar, kepala.ket[0])
    const sel = (p: Peran): Sel => (kolom[p] === undefined ? null : (b[kolom[p]!] ?? null))
    const tanggal = bacaTanggal(sel('tanggal'), periode, kini)
    const ket = kepala.ket.map((k) => rapi(b[k] ?? null)).filter(Boolean).join(' ')
    let jumlah: number | null = null
    const debit = bacaJumlah(sel('debit'))
    const kredit = bacaJumlah(sel('kredit'))
    if (kolom.debit !== undefined || kolom.kredit !== undefined) {
      if (kredit && kredit.n > 0) jumlah = kredit.n
      else if (debit && debit.n > 0) jumlah = -debit.n
    }
    if (jumlah === null && kolom.jumlah !== undefined) {
      const j = bacaJumlah(sel('jumlah'))
      if (j && j.n > 0) {
        const tanda = rapi(sel('tanda')).toUpperCase()
        const arah = /^(CR|C|K|KREDIT|CREDIT|MASUK|PEMASUKAN)$/.test(tanda) ? 1 : /^(DB|DR|D|DEBET|DEBIT|KELUAR|PENGELUARAN)$/.test(tanda) ? -1 : j.tanda || arahDariKet(ket)
        jumlah = j.n * arah
      }
    }
    if (tanggal && jumlah !== null) {
      transaksi.push({ tanggal, ket, jumlah })
      saldo.push(bacaJumlah(sel('saldo'))?.n ?? null)
    } else if (jumlah !== null && ket && !/saldo|total|mutasi/i.test(ket) && !/saldo|total|mutasi/i.test(rapi(b[0] ?? null))) dilewati++
  }
  if (!transaksi.length) return { ok: false, sebab: 'baris' }
  const waktu = transaksi.map((t) => t.tanggal.getTime())
  const dari = periode && periode.dari.getTime() <= Math.min(...waktu) ? periode.dari : new Date(Math.min(...waktu))
  const sampai = periode && periode.sampai.getTime() >= Math.max(...waktu) ? periode.sampai : new Date(Math.max(...waktu))
  return { ok: true, hasil: { transaksi, dilewati, dari, sampai, hari: Math.round((sampai.getTime() - dari.getTime()) / 864e5) + 1, ...cocokkanSaldo(transaksi, saldo) } }
}

/** Keterangan bank kadang memuat koma tanpa tanda kutip, sehingga kolom sesudahnya bergeser. Kelebihannya dikembalikan ke keterangan. */
function rapatkan(b: Sel[], lebar: number, ket: number | undefined): Sel[] {
  const lebih = b.length - lebar
  if (lebih <= 0 || ket === undefined || b.slice(lebar).every((x) => rapi(x) === '')) return b
  return [...b.slice(0, ket), b.slice(ket, ket + lebih + 1).map(rapi).join(','), ...b.slice(ket + lebih + 1)]
}

/** Catatan buatan sendiri kadang hanya punya kolom jumlah; arahnya ditebak dari kata-katanya. */
function arahDariKet(ket: string): 1 | -1 {
  return /\b(CR|KREDIT|MASUK|PENJUALAN|OMZET|OMSET|SETORAN|TERIMA|PEMBAYARAN DARI|QRIS)\b/i.test(ket) && !/\b(DB|DEBIT|BELI|BAYAR)\b/i.test(ket) ? 1 : -1
}

function cocokkanSaldo(t: Transaksi[], s: (number | null)[]): Pick<HasilMutasi, 'saldoCocok' | 'saldoAkhir'> {
  let cek = 0
  let naik = 0
  let turun = 0
  for (let i = 1; i < t.length; i++) {
    if (s[i] === null || s[i - 1] === null) continue
    cek++
    // Berkas bisa berurutan naik atau turun menurut tanggal.
    if (Math.abs(s[i - 1]! + t[i].jumlah - s[i]!) < 1) naik++
    else if (Math.abs(s[i]! + t[i - 1].jumlah - s[i - 1]!) < 1) turun++
  }
  if (cek < 3) return { saldoCocok: null, saldoAkhir: null }
  const saldoCocok = (naik + turun) / cek > 0.95
  return { saldoCocok, saldoAkhir: saldoCocok ? s[naik >= turun ? s.length - 1 : 0] : null }
}
