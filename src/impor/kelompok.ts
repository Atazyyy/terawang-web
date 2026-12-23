// Menebak pos tiap transaksi dari keterangannya. Berbasis kata kunci supaya data tidak perlu dikirim ke mana pun.
import { ID_POS, type IdPos } from '../hitung/angka.ts'
import type { HasilMutasi, Transaksi } from './mutasi.ts'

// Kata yang terlalu umum (CV, UD, JAYA, dan sejenisnya) sengaja tidak dipakai: lebih baik bertanya daripada salah menebak.

/** 'omzet' = penjualan, 'abaikan' = bukan uang usaha (pindah rekening, pinjaman masuk), 'belum' = perlu dipilih pemiliknya. */
export type Golongan = IdPos | 'omzet' | 'abaikan' | 'belum'

const K = (s: string) => new RegExp(`(^|[^A-Z])(${s})([^A-Z]|$)`)

const KELUAR: [Golongan, RegExp][] = [
  ['abaikan', K('PINDAH BUKU|ANTAR REKENING|REKENING SENDIRI|TOP ?UP SALDO USAHA')],
  ['pajak', K('PAJAK|PPH|PPN|MPN|KPP|DJP|PBB|BPHTB|SAMSAT|RETRIBUSI')],
  ['cicilan', K('CICILAN|ANGSURAN|ANGS|KUR|KMK|LEASING|ADIRA|BAF|FIF|OTO FINANCE|MULTIFINANCE|FINANCE|PINJAMAN|PAYLATER|KARTU KREDIT|KREDIVO|AKULAKU|BUNGA PINJAMAN')],
  ['gaji', K('GAJI|GAJIAN|PAYROLL|UPAH|THR|LEMBUR|HONOR|BORONGAN|KASBON|BPJS|BARISTA|KARYAWAN|TUKANG|PENJAHIT|BONUS TIM')],
  ['iklan', K('FACEBK|FACEBOOK|META ADS|META PLATFORMS|FB ADS|INSTAGRAM|GOOGLE ADS|GOOGLE ?\\*? ?ADS|TIKTOK ADS|IKLAN|ADS|ENDORSE|INFLUENCER|PROMOSI|BROSUR|SPANDUK|BANNER')],
  ['potongan', K('KOMISI|MDR|BIAYA LAYANAN|BIAYA PLATFORM|ONGKIR|ONGKOS KIRIM|JNE|J&T|JNT|SICEPAT|ANTERAJA|NINJA|POS INDONESIA|LALAMOVE|GOSEND|GRABEXPRESS|SPX|LION PARCEL|WAHANA|EKSPEDISI')],
  ['tempat', K('SEWA|KONTRAKAN|RUKO|KIOS|PLN|LISTRIK|TOKEN|PDAM|PAM|AIR|INDIHOME|TELKOM|TELKOMSEL|BIZNET|FIRST MEDIA|MYREPUBLIC|INTERNET|WIFI|PULSA|IPL|KEBERSIHAN|KEAMANAN|PARKIR|BENSIN|BBM|PERTAMINA|SPBU|SHELL|SOLAR|SERVIS|SERVICE|PERBAIKAN|BENGKEL|ATK|BIAYA ADM|BIAYA ADMIN|ADM|BIAYA TXN|BI-?FAST BIAYA|MATERAI|APLIKASI KASIR|MOKA|MAJOO|OLSERA|GAS|LPG|GALON')],
  ['pribadi', K('PRIVE|PRIBADI|RUMAH TANGGA|SPP|SEKOLAH|UANG SAKU|LES ANAK|ARISAN|NETFLIX|SPOTIFY|TRAVELOKA|TIKET COM|BIOSKOP|XXI|INDOMARET|ALFAMART|ALFAMIDI|SUPERINDO|SHOPEEPAY|ISTRI|SUAMI|ZAKAT|SEDEKAH')],
  ['bahan', K('SUPPLIER|PEMASOK|GROSIR|BAHAN|BIJI KOPI|KOPI|ROASTERY|SUSU|SIRUP|GULA|CUP|KEMASAN|PACKAGING|PLASTIK|KARDUS|KAIN|TEKSTIL|BENANG|KANCING|RESLETING|TEPUNG|TELUR|DAGING|AYAM|IKAN|SAYUR|BUAH|BERAS|MINYAK|PASAR|INDOGROSIR|LOTTE|MAKRO|SEMEN|BESI|KAYU|KERAMIK|CAT|MATERIAL|BANGUNAN|KOSMETIK|SKINCARE|KULAK|KULAKAN|RESTOCK|RE-?STOK|STOK|PABRIK|DISTRIBUTOR|ROTI')],
]
const MASUK: [Golongan, RegExp][] = [
  ['abaikan', K('PINDAH BUKU|ANTAR REKENING|REKENING SENDIRI|PENCAIRAN|PINJAMAN|KUR|KMK|MODAL|BUNGA|JASA GIRO|HADIAH|CASHBACK|REFUND|RETUR|PENGEMBALIAN')],
]

export function tebakGolongan(t: Transaksi): Golongan {
  const k = ` ${t.ket.toUpperCase().replace(/[_]+/g, ' ')} `
  if (t.jumlah > 0) return MASUK.find(([, p]) => p.test(k))?.[0] ?? 'omzet'
  return KELUAR.find(([, p]) => p.test(k))?.[0] ?? 'belum'
}

const BISING = /\b(KR|MID|TRSF|TRF|BANKING|TRANSFER|TRANSAKSI|KARTU|DEBIT|DEBET|DB|CR|DR|SWITCHING|OTOMATIS|KE|DARI|VIA|TANGGAL|TGL|BCA|BRI|BNI|MANDIRI|BRIMO|LIVIN|QR|QRC|WSID|FTSCY|FTFVA|BI|FAST|BIF|PEMBAYARAN|PEMBELIAN|BYR|REF|NO|ID|IDR|RP|ATM)\b/g

/** Nama yang sama walau nomor referensinya berbeda-beda. */
export function namaRingkas(ket: string): string {
  const t = ket.toUpperCase()
    .replace(/\b[A-Z]*\d[A-Z\d]*\b/g, ' ')
    .replace(/[/:;|*#,.()[\]\-_+]+/g, ' ')
    .replace(BISING, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const kata = t.split(' ').filter((k) => k.length > 1).slice(0, 4).join(' ')
  return kata || ket.toUpperCase().slice(0, 28).trim() || 'TANPA KETERANGAN'
}

export interface Kumpulan {
  kunci: string
  nama: string
  arah: 1 | -1
  jumlah: number
  banyak: number
  golongan: Golongan
}

/** Menggabungkan transaksi sejenis supaya pemilik cukup memilih sekali untuk tiap nama. */
export function kumpulkan(t: Transaksi[], pilihan: Record<string, Golongan> = {}): Kumpulan[] {
  const peta = new Map<string, Kumpulan>()
  for (const x of t) {
    const arah = x.jumlah > 0 ? 1 : -1
    const nama = namaRingkas(x.ket)
    const tebakan = tebakGolongan(x)
    const kunci = `${arah > 0 ? '+' : '-'}${nama}|${tebakan}`
    const k = peta.get(kunci)
    if (k) {
      k.jumlah += Math.abs(x.jumlah)
      k.banyak++
    } else peta.set(kunci, { kunci, nama, arah, jumlah: Math.abs(x.jumlah), banyak: 1, golongan: pilihan[kunci] ?? tebakan })
  }
  return [...peta.values()].sort((a, b) => b.jumlah - a.jumlah)
}

export type Rekap = Record<IdPos | 'omzet' | 'belum' | 'abaikan', number>

/** Jumlah per pos, disetarakan ke satu bulan (30 hari) kalau berkasnya memuat rentang lain. */
export function rekap(k: Kumpulan[], h: Pick<HasilMutasi, 'hari'>): Rekap {
  const r = Object.fromEntries([...ID_POS, 'omzet', 'belum', 'abaikan'].map((id) => [id, 0])) as Rekap
  // 28 sampai 31 hari dianggap sebulan penuh.
  const kali = h.hari >= 28 && h.hari <= 31 ? 1 : 30 / Math.max(1, h.hari)
  for (const x of k) {
    // Uang masuk yang ditandai sebagai pos biaya (misalnya pengembalian barang) mengurangi pos itu.
    const tanda = x.arah > 0 && x.golongan !== 'omzet' && x.golongan !== 'abaikan' && x.golongan !== 'belum' ? -1 : x.arah < 0 && x.golongan === 'omzet' ? -1 : 1
    r[x.golongan] += x.jumlah * kali * tanda
  }
  for (const id of Object.keys(r) as (keyof Rekap)[]) r[id] = Math.max(0, Math.round(r[id]))
  return r
}
