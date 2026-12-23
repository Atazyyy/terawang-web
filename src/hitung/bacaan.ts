// Tiga hal terpenting dari angka usaha, ditulis dengan aturan tetap (bukan AI), jadi hasilnya selalu bisa ditelusuri.
import { posDari, type Angka } from './angka.ts'
import { biayaTetap, impasPembeli, posTerbesar, satuPersen, sisa, untung, type Ketahanan } from './hitung.ts'
import { persen, rupiah } from './rupiah.ts'

export interface Temuan {
  id: string
  judul: string
  isi: string
}

const kali = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('id-ID')

export function bacaan(a: Angka, k: Ketahanan | null, banyak = 3): Temuan[] {
  if (a.omzet <= 0) return []
  const s = sisa(a)
  const u = untung(a)
  const tuas = satuPersen(a)
  const hasil: (Temuan & { bobot: number })[] = []
  const tambah = (bobot: number, id: string, judul: string, isi: string) => hasil.push({ bobot, id, judul, isi })

  if (s < -500) tambah(100, 'tekor', `Uang keluar lebih besar ${rupiah(-s)} dari yang masuk`, u > 0 ? `Usahanya sendiri untung ${rupiah(u)}. Yang membuatnya tekor adalah uang setelah itu: cicilan, piutang, stok, dan ambilan pribadi.` : `Biaya menjalankan usaha sudah melebihi omzet. Menambah pembeli dengan harga yang sama belum tentu menolong.`)
  if (k && k.hari !== null && !k.melewatiBatas && k.hari < 45) tambah(90 - k.hari / 3, 'kas', `Kas cukup ${k.hari} hari kalau penjualan berhenti`, `Tagihan tetap Anda ${rupiah(biayaTetap(a))} sebulan. Cadangan tiga bulan berarti ${rupiah(biayaTetap(a) * 3)}.`)
  if (a.piutang > Math.max(0, s)) {
    tambah(80, 'piutang', `${rupiah(a.piutang)} masih di tangan pelanggan`, s > 0 ? `Itu ${kali(a.piutang / s)} kali uang yang tersisa bulan ini. Tertagih separuhnya saja, sisa Anda menjadi ${rupiah(s + a.piutang / 2)}.` : `Kalau semuanya tertagih, hasil bulan ini berubah dari kurang ${rupiah(-s)} menjadi ${s + a.piutang >= 0 ? `sisa ${rupiah(s + a.piutang)}` : `kurang ${rupiah(-s - a.piutang)}`}.`)
  }
  if (a.stok > Math.max(0, s)) tambah(72, 'stok', `${rupiah(a.stok)} mengendap menjadi stok`, `Lebih besar dari uang yang tersisa. Belanja berikutnya bisa ditahan dulu sampai stok ini bergerak.`)
  if (a.pribadi > 0 && a.pribadi > u - a.cicilan) tambah(76, 'pribadi', 'Ambilan pribadi melebihi kemampuan usaha', `Setelah biaya dan cicilan, usaha menyisakan ${rupiah(Math.max(0, u - a.cicilan))}. Yang diambil ${rupiah(a.pribadi)}.`)
  if (u > 0 && a.cicilan >= u * 0.4) tambah(62, 'cicilan', `Cicilan mengambil ${persen(a.cicilan / u)} dari untung`, `Dari untung ${rupiah(u)}, ${rupiah(a.cicilan)} langsung pergi ke pinjaman. Hitung ulang dulu sebelum menambah pinjaman baru.`)
  if (a.potongan > Math.max(0, s) && a.potongan >= a.omzet * 0.05) tambah(58, 'potongan', `Potongan dan ongkir ${rupiah(a.potongan)}, lebih besar dari sisa Anda`, 'Cek apakah harga di marketplace sudah memperhitungkan potongannya, terutama untuk barang yang paling laku.')

  const harga = tuas.find((t) => t.id === 'harga')
  const impas = impasPembeli(a, 5)
  if (harga && impas !== null) {
    const orang = Math.floor(-impas * 100)
    tambah(50, 'harga', `Harga naik 1% menambah ${rupiah(harga.tambah)} sebulan`, orang >= 1 ? `Kalau naik 5%, Anda boleh kehilangan ${orang} dari 100 pembeli dan hasilnya masih sama.` : 'Pembeli yang pergi karena harga naik cepat menghapus tambahannya, jadi coba di sebagian produk dulu.')
  }
  const besar = posTerbesar(a)
  if (a[besar.id] > 0) tambah(35, 'terbesar', `${besar.nama} mengambil ${persen(a[besar.id] / a.omzet)} dari omzet`, `Lebih hemat 1% di sini menambah ${rupiah(a[besar.id] * 0.01)} sebulan.`)
  if (k && (k.melewatiBatas || (k.hari ?? 0) >= 90) && s > 0) tambah(40, 'aman', 'Cadangan kas Anda sehat', `Tanpa penjualan pun tagihan tetap masih terbayar ${k.melewatiBatas ? 'lebih dari dua tahun' : `${k.hari} hari`}.`)

  return hasil.sort((x, y) => y.bobot - x.bobot).slice(0, banyak).map(({ id, judul, isi }) => ({ id, judul, isi }))
}

/** Ringkasan teks untuk dikirim lewat WhatsApp. */
export function ringkasan(a: Angka, k: Ketahanan | null, nama: string, tanggal: string): string {
  const s = sisa(a)
  const baris = (['bahan', 'gaji', 'tempat', 'potongan', 'iklan', 'cicilan', 'pajak', 'piutang', 'stok', 'pribadi'] as const)
    .filter((id) => a[id] > 0)
    .map((id) => `${posDari(id)!.nama}: ${rupiah(a[id])} (${persen(a[id] / Math.max(1, a.omzet))})`)
  return [
    `*Cek uang usaha${nama ? ` ${nama}` : ''}*`,
    tanggal,
    '',
    `Omzet sebulan: ${rupiah(a.omzet)}`,
    ...baris,
    `*${s < -500 ? `Kurang ${rupiah(-s)}` : `Tersisa ${rupiah(Math.max(0, s))}`}*`,
    ...(k?.hari != null ? ['', k.melewatiBatas ? 'Kas cukup lebih dari 2 tahun kalau penjualan berhenti.' : `Kas cukup ${k.hari} hari kalau penjualan berhenti.`] : []),
  ].join('\n')
}
