// Semua hitungan Terawang. Fungsi murni, tanpa tampilan.
import { ID_POS, POS, type Angka, type IdPos } from './angka.ts'

export const jumlahKeluar = (a: Angka): number => ID_POS.reduce((t, id) => t + a[id], 0)
/** Uang yang benar-benar tersisa di kas usaha bulan ini. Bisa negatif. */
export const sisa = (a: Angka): number => a.omzet - jumlahKeluar(a)
/** Untung usaha di atas kertas, sebelum cicilan, piutang, stok, dan ambilan pribadi. */
export const untung = (a: Angka): number => a.omzet - a.bahan - a.gaji - a.tempat - a.potongan - a.iklan - a.pajak

// ---------- Diraba: skenario ----------

export interface Coba {
  /** Perubahan dalam persen. */
  harga: number
  pembeli: number
  bahan: number
  tetap: number
  /** Persen piutang yang berhasil ditagih. */
  tagih: number
}
export const COBA_NOL: Coba = { harga: 0, pembeli: 0, bahan: 0, tetap: 0, tagih: 0 }

/** Menerapkan skenario. Bahan mengikuti jumlah pembeli; potongan, pajak, dan piutang mengikuti omzet; biaya tetap tidak ikut naik. */
export function terapkan(a: Angka, c: Coba): Angka {
  const h = 1 + c.harga / 100
  const v = 1 + c.pembeli / 100
  const b = 1 + c.bahan / 100
  const t = 1 + c.tetap / 100
  return {
    ...a,
    omzet: a.omzet * h * v,
    bahan: a.bahan * v * b,
    potongan: a.potongan * h * v,
    pajak: a.pajak * h * v,
    piutang: a.piutang * h * v * (1 - c.tagih / 100),
    gaji: a.gaji * t,
    tempat: a.tempat * t,
    iklan: a.iklan * t,
  }
}

export type IdTuas = 'harga' | 'pembeli' | 'bahan' | 'tetap' | 'potongan' | 'piutang' | 'pribadi'
export interface Tuas {
  id: IdTuas
  nama: string
  /** Tambahan sisa per bulan. */
  tambah: number
}

/** Kalau setiap hal diperbaiki satu persen saja, mana yang paling terasa? Diurutkan dari yang terbesar. */
export function satuPersen(a: Angka): Tuas[] {
  const dasar = sisa(a)
  const beda = (c: Partial<Coba>) => sisa(terapkan(a, { ...COBA_NOL, ...c })) - dasar
  const semua: Tuas[] = [
    { id: 'harga', nama: 'Harga jual naik', tambah: beda({ harga: 1 }) },
    { id: 'pembeli', nama: 'Pembeli bertambah', tambah: beda({ pembeli: 1 }) },
    { id: 'bahan', nama: 'Bahan & barang lebih hemat', tambah: beda({ bahan: -1 }) },
    { id: 'tetap', nama: 'Gaji, sewa & iklan lebih hemat', tambah: beda({ tetap: -1 }) },
    { id: 'potongan', nama: 'Potongan & ongkir lebih kecil', tambah: a.potongan * 0.01 },
    { id: 'piutang', nama: 'Piutang tertagih', tambah: beda({ tagih: 1 }) },
    { id: 'pribadi', nama: 'Ambilan pribadi berkurang', tambah: a.pribadi * 0.01 },
  ]
  return semua.filter((t) => t.tambah > 0).sort((x, y) => y.tambah - x.tambah)
}

/**
 * Perubahan jumlah pembeli yang membuat hasil kembali sama setelah harga berubah.
 * Harga naik → angka negatif (boleh kehilangan sebanyak itu). Harga turun → positif (harus bertambah sebanyak itu).
 * null kalau tiap penjualan rugi sehingga tidak ada titik impas.
 */
export function impasPembeli(a: Angka, harga: number, bahan = 0): number | null {
  const h = 1 + harga / 100
  const modal = a.bahan * (1 + bahan / 100)
  const awal = a.omzet - modal - a.potongan - a.pajak - a.piutang
  const baru = a.omzet * h - modal - (a.potongan + a.pajak + a.piutang) * h
  if (awal <= 0 || baru <= 0) return null
  return awal / baru - 1
}

// ---------- Dilihat: kalender ----------

export interface Rentang {
  id: IdPos | 'sisa'
  /** Dalam hari sejak awal bulan (0 = tanggal 1 pukul 00.00). */
  dari: number
  sampai: number
}

/** Membagi hari dalam sebulan menurut bagian tiap pos dari omzet. */
export function bagiHari(a: Angka, hari: number): Rentang[] {
  if (a.omzet <= 0) return []
  const hasil: Rentang[] = []
  let t = 0
  for (const id of ID_POS) {
    const h = (a[id] / a.omzet) * hari
    if (h <= 0) continue
    hasil.push({ id, dari: t, sampai: t + h })
    t += h
  }
  if (t < hari - 1e-9) hasil.push({ id: 'sisa', dari: t, sampai: hari })
  return hasil
}

/** Untuk siapa pemilik bekerja pada tanggal ini (diambil dari tengah hari). */
export function untukSiapa(r: Rentang[], tanggal: number): Rentang['id'] | null {
  const x = tanggal - 0.5
  return r.find((k) => x >= k.dari && x < k.sampai)?.id ?? null
}

/** Tanggal pertama pemilik mulai bekerja untuk dirinya sendiri. null kalau tidak sampai bulan berakhir. */
export function mulaiUntukAnda(r: Rentang[], hari: number): number | null {
  const milik = r.find((k) => k.id === 'pribadi' || k.id === 'sisa')
  if (!milik || milik.dari >= hari) return null
  const t = Math.floor(milik.dari + 1e-9) + 1
  return t > hari ? null : t
}

// ---------- Diterawang: ketahanan kas ----------

export interface Jadwal {
  gaji: number
  tempat: number
  cicilan: number
}
export const JADWAL_AWAL: Jadwal = { gaji: 25, tempat: 1, cicilan: 10 }

export interface Peristiwa {
  tanggal: Date
  /** Hari ke berapa sejak hari ini (besok = 1). */
  hari: number
  id: 'gaji' | 'tempat' | 'cicilan' | 'pribadi'
  jumlah: number
  /** Kas setelah dibayar. Negatif berarti tidak cukup. */
  saldo: number
}
export interface Ketahanan {
  /** Jumlah hari yang masih terbayar. null = tidak ada biaya tetap. */
  hari: number | null
  habis: Date | null
  sebab: Peristiwa['id'] | null
  peristiwa: Peristiwa[]
  /** Benar kalau kas masih ada di ujung batas perhitungan. */
  melewatiBatas: boolean
}

const hariDalamBulan = (y: number, m: number) => new Date(y, m + 1, 0).getDate()
export const biayaTetap = (a: Angka): number => a.gaji + a.tempat + a.cicilan + a.pribadi

/** Kalau mulai besok tidak ada penjualan sama sekali, sampai kapan kasnya cukup? */
export function ketahanan(a: Angka, jadwal: Jadwal, hariIni: Date, batasHari = 730): Ketahanan {
  if (biayaTetap(a) <= 0) return { hari: null, habis: null, sebab: null, peristiwa: [], melewatiBatas: true }
  const peristiwa: Peristiwa[] = []
  let kas = Math.max(0, a.kas)
  const y = hariIni.getFullYear()
  const m = hariIni.getMonth()
  const d = hariIni.getDate()
  for (let h = 1; h <= batasHari; h++) {
    const t = new Date(y, m, d + h)
    const akhir = hariDalamBulan(t.getFullYear(), t.getMonth())
    const jatuh = (tgl: number) => t.getDate() === Math.min(tgl, akhir)
    const bayar: [Peristiwa['id'], number][] = []
    if (a.tempat > 0 && jatuh(jadwal.tempat)) bayar.push(['tempat', a.tempat])
    if (a.cicilan > 0 && jatuh(jadwal.cicilan)) bayar.push(['cicilan', a.cicilan])
    if (a.gaji > 0 && jatuh(jadwal.gaji)) bayar.push(['gaji', a.gaji])
    if (a.pribadi > 0) bayar.push(['pribadi', a.pribadi / akhir])
    for (const [id, jumlah] of bayar) {
      const saldo = kas - jumlah
      peristiwa.push({ tanggal: t, hari: h, id, jumlah, saldo })
      if (saldo < -0.5) return { hari: h - 1, habis: t, sebab: id, peristiwa, melewatiBatas: false }
      kas = saldo
    }
  }
  return { hari: batasHari, habis: null, sebab: null, peristiwa, melewatiBatas: true }
}

/** Umur tiap garis kas: hari ke berapa garis itu terpakai, dan untuk siapa. */
export function umurGaris(k: Ketahanan, kas: number, nilai: number): { hari: number; id: Peristiwa['id'] | null }[] {
  const n = nilai > 0 ? Math.round(kas / nilai) : 0
  const hasil: { hari: number; id: Peristiwa['id'] | null }[] = []
  let terpakai = 0
  let i = 0
  const akhir = k.hari ?? 0
  for (const p of k.peristiwa) {
    terpakai += p.saldo < 0 ? 0 : p.jumlah
    while (i < n && (i + 0.5) * nilai <= terpakai) {
      hasil.push({ hari: p.hari, id: p.id })
      i++
    }
  }
  // Uang yang tersisa tetapi tidak cukup untuk tagihan berikutnya habis di hari yang sama.
  while (i < n) {
    hasil.push({ hari: k.melewatiBatas ? akhir : akhir + 1, id: k.sebab })
    i++
  }
  return hasil
}

// ---------- Aliran ----------

/** Membagi garis tiap cabang menjadi yang dibiayai omzet dan yang harus ditambal pemilik. */
export function bagiTambalan(garis: number[], dariOmzet: number): { n: number; tambal: number }[] {
  let ada = dariOmzet
  return garis.map((g) => {
    const n = Math.min(g, Math.max(0, ada))
    ada -= n
    return { n, tambal: g - n }
  })
}

/** Pos terbesar, untuk kalimat ringkasan. */
export function posTerbesar(a: Angka) {
  return [...POS].sort((x, y) => a[y.id] - a[x.id])[0]
}
