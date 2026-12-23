import { useSyncExternalStore } from 'react'
import { ID_POS, JENIS, NOL, jenisDari, type Angka, type IdIsian, type IdJenis, type IdPos } from '../hitung/angka.ts'
import { COBA_NOL, JADWAL_AWAL, jumlahKeluar, type Coba, type Jadwal } from '../hitung/hitung.ts'
import { satuStabil } from '../aliran/susun.ts'
import { bukaTautan, type Isi } from './bagikan.ts'
import type { Suasana } from './palet.ts'

export interface Keadaan {
  jenis: IdJenis
  nama: string
  angka: Angka
  /** Nilai rupiah satu garis di gambar. */
  satu: number
  /** Pos yang sudah diisi pemiliknya. Selebihnya perkiraan dari contoh. */
  diisi: Partial<Record<IdIsian, true>>
  jadwal: Jadwal
  coba: Coba
  sorot: IdPos | 'sisa' | null
  /** Pilihan pengunjung untuk lampu UV. null = ikut bagian yang sedang dibaca. */
  lampu: boolean | null
  /** Bagian "Diterawang" sedang di layar. */
  diTerawang: boolean
  /** Sedang melihat angka kiriman orang lain. Selama ini benar, tidak ada yang ditulis ke penyimpanan. */
  dariTautan: boolean
  /** Tanggal hari ini. null sebelum halaman hidup di peramban. */
  hariIni: Date | null
}

/** Simulasi dibuka dengan satu contoh, supaya langsung terlihat gunanya. */
const COBA_AWAL: Coba = { ...COBA_NOL, harga: 5 }
const awal: Keadaan = {
  jenis: 'kedai', nama: '', angka: JENIS[0].angka, satu: 500_000, diisi: {}, jadwal: JADWAL_AWAL, coba: COBA_AWAL,
  sorot: null, lampu: null, diTerawang: false, dariTautan: false, hariIni: null,
}
const KUNCI = 'terawang-v1'
let kini = awal
const pendengar = new Set<() => void>()

function atur(ubah: Partial<Keadaan>, simpan = false) {
  kini = { ...kini, ...ubah }
  if (ubah.angka) kini.satu = satuStabil(ubah.jenis ? 0 : kini.satu, Math.max(ubah.angka.omzet, jumlahKeluar(ubah.angka)))
  if (simpan && !kini.dariTautan) tulis()
  for (const p of pendengar) p()
}

function tulis() {
  try {
    if (adaIsian(kini)) localStorage.setItem(KUNCI, JSON.stringify({ jenis: kini.jenis, nama: kini.nama, angka: kini.angka, diisi: kini.diisi, jadwal: kini.jadwal }))
    else localStorage.removeItem(KUNCI)
  } catch {
    // Penyimpanan diblokir (mode privat): aplikasi tetap jalan, hanya tidak mengingat.
  }
}

const angkaSah = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0
/** Data dari penyimpanan atau tautan tidak dipercaya begitu saja. */
function bersihkan(isi: Partial<Isi> | null): Partial<Keadaan> | null {
  if (!isi || typeof isi !== 'object' || !isi.angka || typeof isi.angka !== 'object') return null
  const angka = { ...NOL }
  for (const k of Object.keys(NOL) as IdIsian[]) if (angkaSah(isi.angka[k])) angka[k] = Math.min(isi.angka[k], 1e14)
  const diisi: Keadaan['diisi'] = {}
  if (isi.diisi && typeof isi.diisi === 'object') for (const k of Object.keys(NOL) as IdIsian[]) if (isi.diisi[k]) diisi[k] = true
  const tgl = (x: unknown, d: number) => (angkaSah(x) && x >= 1 && x <= 31 ? Math.round(x) : d)
  return {
    jenis: jenisDari(String(isi.jenis)).id,
    nama: typeof isi.nama === 'string' ? isi.nama.slice(0, 60) : '',
    angka, diisi,
    jadwal: { gaji: tgl(isi.jadwal?.gaji, 25), tempat: tgl(isi.jadwal?.tempat, 1), cicilan: tgl(isi.jadwal?.cicilan, 10) },
  }
}

function bacaSimpanan(): Partial<Keadaan> | null {
  try {
    return bersihkan(JSON.parse(localStorage.getItem(KUNCI) ?? 'null') as Partial<Isi> | null)
  } catch {
    return null
  }
}

/** Membuka angka dari tautan, kalau alamatnya memuatnya. */
function bukaKiriman() {
  const isi = bersihkan(bukaTautan(location.hash))
  if (isi) atur({ ...isi, dariTautan: true, coba: COBA_AWAL })
  return !!isi
}

/** Dipanggil sekali setelah halaman hidup di peramban. */
export function hidupkan() {
  atur({ hariIni: new Date() })
  if (!bukaKiriman()) atur({ ...bacaSimpanan() })
  // Tautan yang ditempel di tab yang sudah terbuka hanya mengubah bagian setelah #, tanpa memuat ulang.
  addEventListener('hashchange', bukaKiriman)
  return () => removeEventListener('hashchange', bukaKiriman)
}

export const adaIsian = (k: Pick<Keadaan, 'diisi'>) => Object.keys(k.diisi).length > 0

/** Pembulatan perkiraan supaya tidak terlihat seperti angka pasti. */
function bulatkan(n: number) {
  if (n <= 0) return 0
  const p = 10 ** Math.max(3, Math.floor(Math.log10(n)) - 1)
  return Math.max(p, Math.round(n / p) * p)
}

export const aksi = {
  pilihJenis(id: IdJenis) {
    const j = jenisDari(id)
    // Memilih contoh saat melihat kiriman tidak boleh menghapus angka milik sendiri.
    const simpan = !kini.dariTautan
    if (location.hash) history.replaceState(null, '', location.pathname)
    atur({ jenis: id, angka: j.angka, diisi: {}, coba: COBA_AWAL, sorot: null, dariTautan: false, nama: '' }, simpan)
  },
  isi(id: IdIsian, nilai: number) {
    const n = Math.max(0, Math.min(1e14, Math.round(nilai)))
    const angka = { ...kini.angka, [id]: n }
    const diisi = { ...kini.diisi, [id]: true as const }
    if (id === 'omzet') {
      // Pos yang belum diisi ikut menyesuaikan, dengan perbandingan dari contoh usahanya.
      const c = jenisDari(kini.jenis).angka
      for (const k of [...ID_POS, 'kas'] as const) if (!diisi[k]) angka[k] = bulatkan((c[k] / c.omzet) * n)
    }
    atur({ angka, diisi }, true)
  },
  /**
   * Hasil baca mutasi: semua pos dianggap sudah diisi, kecuali kas. Saldo di berkas bisa sudah basi, jadi tetap ditandai perkiraan.
   * Mutasi contoh hanya ditampilkan, tidak disimpan.
   */
  isiSemua(angka: Omit<Angka, 'kas'>, saldo: number | null, contoh: boolean) {
    const diisi = (contoh ? {} : Object.fromEntries(['omzet', ...ID_POS].map((k) => [k, true]))) as Keadaan['diisi']
    if (location.hash) history.replaceState(null, '', location.pathname)
    atur({ angka: { ...angka, kas: saldo === null ? kini.angka.kas : Math.max(0, Math.round(saldo)) }, diisi, coba: COBA_AWAL, dariTautan: false }, !contoh)
  },
  namai: (nama: string) => atur({ nama: nama.slice(0, 60) }, true),
  jadwalkan: (j: Partial<Jadwal>) => atur({ jadwal: { ...kini.jadwal, ...j } }, true),
  coba: (c: Partial<Coba>) => atur({ coba: { ...kini.coba, ...c } }),
  cobaNol: () => atur({ coba: COBA_NOL }),
  sorot: (sorot: Keadaan['sorot']) => kini.sorot !== sorot && atur({ sorot }),
  tukarLampu() {
    if (suasanaDari(kini) === 'kertas') atur({ lampu: true })
    else atur({ lampu: kini.diTerawang ? false : null })
  },
  diTerawang: (diTerawang: boolean) => kini.diTerawang !== diTerawang && atur({ diTerawang }),
  kembaliKeMilikSendiri() {
    history.replaceState(null, '', location.pathname)
    atur({ ...awal, ...bacaSimpanan(), hariIni: kini.hariIni, lampu: kini.lampu, dariTautan: false })
  },
  simpanDariTautan() {
    history.replaceState(null, '', location.pathname)
    atur({ dariTautan: false }, true)
  },
}

/** Keadaan saat ini, di luar komponen. */
export const baca = () => kini
export const suasanaDari = (k: Keadaan): Suasana => ((k.lampu ?? k.diTerawang) ? 'uv' : 'kertas')

const langganan = (f: () => void) => {
  pendengar.add(f)
  return () => pendengar.delete(f)
}
export function useToko<T>(pilih: (k: Keadaan) => T): T {
  return useSyncExternalStore(langganan, () => pilih(kini), () => pilih(awal))
}
