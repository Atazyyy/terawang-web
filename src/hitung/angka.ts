// Pos-pos uang usaha. Urutannya sama dengan urutan cabang di gambar: dari pemasok sampai ke pemilik.

export type IdPos = 'bahan' | 'gaji' | 'tempat' | 'potongan' | 'iklan' | 'cicilan' | 'pajak' | 'piutang' | 'stok' | 'pribadi'
export type Kelompok = 'barang' | 'orang' | 'jual' | 'bank' | 'tahan' | 'anda'

export interface Pos {
  id: IdPos
  nama: string
  /** "Anda bekerja untuk …" */
  untuk: string
  kelompok: Kelompok
  ket: string
  /** Batas penggeser, sebagai bagian dari omzet. */
  maks: number
}

export const POS: Pos[] = [
  { id: 'bahan', nama: 'Bahan & barang', untuk: 'pemasok', kelompok: 'barang', ket: 'bahan baku atau barang dagangan yang terjual', maks: 0.92 },
  { id: 'gaji', nama: 'Gaji & upah', untuk: 'tim Anda', kelompok: 'orang', ket: 'gaji, upah harian, borongan, lembur, BPJS', maks: 0.6 },
  { id: 'tempat', nama: 'Sewa & operasional', untuk: 'sewa dan listrik', kelompok: 'orang', ket: 'sewa per bulan, listrik, air, internet, bensin', maks: 0.45 },
  { id: 'potongan', nama: 'Potongan & ongkir', untuk: 'marketplace dan kurir', kelompok: 'jual', ket: 'biaya marketplace, komisi, QRIS, ongkir yang Anda tanggung', maks: 0.4 },
  { id: 'iklan', nama: 'Iklan & promosi', untuk: 'iklan', kelompok: 'jual', ket: 'iklan berbayar, endorse, brosur', maks: 0.4 },
  { id: 'cicilan', nama: 'Cicilan', untuk: 'bank', kelompok: 'bank', ket: 'pokok dan bunga pinjaman, leasing, paylater usaha', maks: 0.4 },
  { id: 'pajak', nama: 'Pajak', untuk: 'negara', kelompok: 'bank', ket: 'pajak usaha yang dibayar bulan ini', maks: 0.2 },
  { id: 'piutang', nama: 'Belum dibayar', untuk: 'pelanggan yang belum bayar', kelompok: 'tahan', ket: 'penjualan bulan ini yang uangnya belum Anda terima', maks: 0.6 },
  { id: 'stok', nama: 'Stok mengendap', untuk: 'gudang', kelompok: 'tahan', ket: 'barang yang dibeli bulan ini tetapi belum laku', maks: 0.5 },
  { id: 'pribadi', nama: 'Diambil pribadi', untuk: 'keluarga Anda', kelompok: 'anda', ket: 'uang usaha yang dipakai untuk rumah tangga', maks: 0.6 },
]
export const ID_POS = POS.map((p) => p.id)
export const posDari = (id: string): Pos | undefined => POS.find((p) => p.id === id)

/** Semua dalam rupiah per bulan, kecuali `kas` (uang yang ada sekarang). */
export type Angka = Record<IdPos, number> & { omzet: number; kas: number }
export type IdIsian = keyof Angka

export type IdJenis = 'kedai' | 'online' | 'konveksi' | 'kontraktor' | 'salon' | 'grosir'
export interface Jenis {
  id: IdJenis
  nama: string
  angka: Angka
}

const jt = (o: Record<IdPos, number> & { omzet: number; kas: number }): Angka =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 1e6)])) as Angka

/** Angka contoh, disusun supaya masuk akal untuk jenis usahanya. Bukan rata-rata industri. */
export const JENIS: Jenis[] = [
  { id: 'kedai', nama: 'Kedai kopi', angka: jt({ omzet: 85, bahan: 30.5, gaji: 17, tempat: 11.5, potongan: 4, iklan: 1.5, cicilan: 4.5, pajak: 0.4, piutang: 0.6, stok: 1.5, pribadi: 7.5, kas: 24 }) },
  { id: 'online', nama: 'Toko online', angka: jt({ omzet: 240, bahan: 118, gaji: 22, tempat: 9, potongan: 34, iklan: 21, cicilan: 6, pajak: 1.2, piutang: 4, stok: 13, pribadi: 10, kas: 46 }) },
  { id: 'konveksi', nama: 'Konveksi', angka: jt({ omzet: 180, bahan: 82, gaji: 46, tempat: 11, potongan: 2, iklan: 1.5, cicilan: 9, pajak: 0.9, piutang: 17, stok: 5, pribadi: 9, kas: 64 }) },
  { id: 'kontraktor', nama: 'Kontraktor', angka: jt({ omzet: 450, bahan: 236, gaji: 97, tempat: 14, potongan: 6, iklan: 3, cicilan: 12, pajak: 8, piutang: 39, stok: 6, pribadi: 18, kas: 165 }) },
  { id: 'salon', nama: 'Salon & klinik', angka: jt({ omzet: 120, bahan: 22, gaji: 41, tempat: 19, potongan: 2.5, iklan: 6, cicilan: 8.5, pajak: 0.6, piutang: 0.5, stok: 2, pribadi: 12, kas: 92 }) },
  { id: 'grosir', nama: 'Grosir', angka: jt({ omzet: 900, bahan: 765, gaji: 37, tempat: 21, potongan: 3, iklan: 1, cicilan: 16, pajak: 4.5, piutang: 21, stok: 11, pribadi: 14, kas: 88 }) },
]
export const jenisDari = (id: string): Jenis => JENIS.find((j) => j.id === id) ?? JENIS[0]
export const NOL: Angka = { omzet: 0, bahan: 0, gaji: 0, tempat: 0, potongan: 0, iklan: 0, cicilan: 0, pajak: 0, piutang: 0, stok: 0, pribadi: 0, kas: 0 }
