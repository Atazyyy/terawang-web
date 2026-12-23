import { describe, expect, it } from 'vitest'
import { bacaTeks, tebakPemisah } from './csv.ts'
import { mutasiContoh } from './contoh.ts'
import { kumpulkan, namaRingkas, rekap, tebakGolongan } from './kelompok.ts'
import { bacaJumlah, bacaMutasi, bacaTanggal } from './mutasi.ts'

const tgl = (y: number, m: number, d: number) => new Date(y, m - 1, d)
const baca = (teks: string) => {
  const r = bacaMutasi(bacaTeks(teks), tgl(2026, 12, 23))
  if (!r.ok) throw new Error(r.sebab)
  return r.hasil
}

describe('csv', () => {
  it('menebak pemisah dan membaca kutip ganda', () => {
    expect(tebakPemisah('a;b;c\n1;"2;5";3')).toBe(';')
    expect(tebakPemisah('Tgl\tKet\tJumlah\n1\t2\t3,5')).toBe('\t')
    expect(bacaTeks('a,b\n"x, ""y""",2\r\n\r\n')).toEqual([['a', 'b'], ['x, "y"', '2']])
  })
})

describe('jumlah dan tanggal', () => {
  it('membaca berbagai penulisan jumlah', () => {
    const uji: [string | number, number, number][] = [
      ['1,500,000.00 CR', 1_500_000, 1], ['65,137.00 DB', 65_137, -1], ['1.500.000,00', 1_500_000, 0], ['(10.000)', 10_000, -1],
      ['-25.000', 25_000, -1], ['Rp 1.000', 1000, 0], ['108400.00', 108_400, 0], [-6500, 6500, -1], ['900.000 K', 900_000, 1], ['+7.500', 7500, 1],
    ]
    for (const [s, n, tanda] of uji) expect(bacaJumlah(s), String(s)).toEqual({ n, tanda })
    for (const s of ['', '-', 'abc', '12/11/2026', null]) expect(bacaJumlah(s), String(s)).toBeNull()
  })
  it('membaca tanggal gaya Indonesia', () => {
    const p = { dari: tgl(2026, 12, 15), sampai: tgl(2027, 1, 14) }
    const uji: [string | number, Date | null][] = [
      ["'01/10/2026", tgl(2026, 10, 1)], ['01/10/26', tgl(2026, 10, 1)], ['2026-10-01 08:22:10', tgl(2026, 10, 1)], ['01-Okt-2026', tgl(2026, 10, 1)],
      ['1 Agustus 2026', tgl(2026, 8, 1)], [46296, tgl(2026, 10, 1)], ['31/02/2026', null], ['PEND', null],
    ]
    for (const [s, d] of uji) expect(bacaTanggal(s, null, tgl(2026, 12, 23)), String(s)).toEqual(d)
    expect(bacaTanggal('30/12', p)).toEqual(tgl(2026, 12, 30))
    expect(bacaTanggal('03/01', p)).toEqual(tgl(2027, 1, 3))
    expect(bacaTanggal('30/12', null, tgl(2026, 12, 23))).toEqual(tgl(2025, 12, 30))
  })
})

describe('tata kolom bank', () => {
  it('KlikBCA: kepala berkas, penanda di kolom tanpa judul, tahun dari periode, baris PEND dilewati', () => {
    const h = baca([
      'No. rekening : 1234567890', 'Nama : TOKO CONTOH', 'Periode : 01/10/2026 - 31/10/2026', 'Kode Mata Uang : IDR', '',
      'Tanggal Transaksi,Keterangan,Cabang,Jumlah,,Saldo',
      "'01/10,'TRSF E-BANKING DB 0110/FTSCY/WS95051 PT KAIN INDAH,'0000,\"1,500,000.00\",DB,\"8,500,000.00\"",
      "'02/10,'BIAYA ADM,'0000,\"10,000.00\",DB,\"8,490,000.00\"",
      "'02/10,'SETORAN TUNAI,'0038,\"900,000.00\",CR,\"9,390,000.00\"",
      "'03/10,'KR OTOMATIS,'0000,\"100,000.00\",CR,\"9,490,000.00\"",
      "'PEND,'TRSF E-BANKING DB,'0000,\"5,000.00\",DB,\"9,485,000.00\"",
      'Saldo Awal,"10,000,000.00"', 'Mutasi Debet,"1,510,000.00",2',
    ].join('\n'))
    expect(h.transaksi.map((t) => t.jumlah)).toEqual([-1_500_000, -10_000, 900_000, 100_000])
    expect(h.transaksi[0].tanggal).toEqual(tgl(2026, 10, 1))
    expect(h.hari).toBe(31)
    expect(h.saldoCocok).toBe(true)
    expect(h.saldoAkhir).toBe(9_490_000)
    expect(h.dilewati).toBe(1)
  })
  it('saldo akhir diambil dari transaksi terbaru walau berkasnya terurut dari yang paling baru', () => {
    const h = baca(['Tanggal,Keterangan,Debit,Kredit,Saldo', '04/11/2026,Belanja,"200,000",,"1,300,000"', '03/11/2026,Penjualan,,"500,000","1,500,000"', '02/11/2026,Belanja,"100,000",,"1,000,000"', '01/11/2026,Penjualan,,"300,000","1,100,000"'].join('\n'))
    expect(h.saldoCocok).toBe(true)
    expect(h.saldoAkhir).toBe(1_300_000)
  })
  it('BCA bisnis: penanda menempel di jumlah, semua sel berkutip', () => {
    const h = baca(['"No. rekening : 0"', '"Periode : 11/08/2026 - 11/08/2026"', '"Tanggal Transaksi","Keterangan","Cabang","Jumlah","Saldo"', '"11/08/2026","SETORAN KLIRING","0065","239,850.00 CR","4,802,989.39"', '"11/08/2026","TRSF E-BANKING DB","0000","65,137.00 DB","4,737,852.39"'].join('\n'))
    expect(h.transaksi.map((t) => t.jumlah)).toEqual([239_850, -65_137])
  })
  it('koma di dalam keterangan tanpa kutip tidak menggeser kolom', () => {
    const h = baca(['Periode : 01/10/2026 - 31/10/2026', 'Tanggal Transaksi,Keterangan,Cabang,Jumlah,,Saldo', "'01/10,TRF KAIN, BENANG, KANCING,'0000,\"1,500,000.00\",DB,\"8,500,000.00\"", "'02/10,BIAYA ADM,'0000,\"10,000.00\",DB,\"8,490,000.00\""].join('\n'))
    expect(h.transaksi[0]).toMatchObject({ jumlah: -1_500_000, ket: 'TRF KAIN,BENANG,KANCING' })
    expect(h.transaksi).toHaveLength(2)
  })
  it('Mandiri: kolom Debit dan Credit terpisah, dua kolom keterangan', () => {
    const h = baca(['Account No,Date,Val. Date,Transaction Code,Description,Description,Reference No.,Debit,Credit', '137001,01/10/26,01/10/26,8888,TRANSFER KE,PT KAIN INDAH,REF1,"1,500,000.00",0.00', '137001,03/10/26,03/10/26,8889,PENJUALAN QRIS,,,0.00,"12,345.67"'].join('\n'))
    expect(h.transaksi).toEqual([{ tanggal: tgl(2026, 10, 1), ket: 'TRANSFER KE PT KAIN INDAH', jumlah: -1_500_000 }, { tanggal: tgl(2026, 10, 3), ket: 'PENJUALAN QRIS', jumlah: 12_345.67 }])
  })
  it('BRI: nama kolom bergaris bawah', () => {
    const h = baca(['"NOREK","TGL_TRAN","DESK_TRAN","MUTASI_DEBET","MUTASI_KREDIT","SALDO_AKHIR_MUTASI"', '"0001","2026-10-02 10:11:12","Gaji Rina","2500000.00","0.00","7500000.00"', '"0001","2026-10-03 10:11:12","QRIS","0.00","400000.00","7900000.00"'].join('\n'))
    expect(h.transaksi.map((t) => t.jumlah)).toEqual([-2_500_000, 400_000])
  })
  it('catatan Excel sendiri: titik koma, format rupiah Indonesia, kolom masuk/keluar', () => {
    const h = baca(['Catatan toko;;;', 'Tgl;Keterangan;Masuk;Keluar', '1/11/2026;Penjualan harian;1.250.000;', '2/11/2026;Beli kain;;750.000', 'Total;;1.250.000;750.000'].join('\n'))
    expect(h.transaksi.map((t) => [t.ket, t.jumlah])).toEqual([['Penjualan harian', 1_250_000], ['Beli kain', -750_000]])
  })
  it('berkas yang bukan mutasi ditolak dengan sebab yang jelas', () => {
    expect(bacaMutasi([])).toEqual({ ok: false, sebab: 'kosong' })
    expect(bacaMutasi(bacaTeks('Nama,Alamat\nAni,Bandung'))).toEqual({ ok: false, sebab: 'kepala' })
    expect(bacaMutasi(bacaTeks('Tanggal,Keterangan,Jumlah\n,,'))).toEqual({ ok: false, sebab: 'baris' })
  })
})

describe('pengelompokan', () => {
  const g = (ket: string, jumlah = -1) => tebakGolongan({ tanggal: tgl(2026, 11, 1), ket, jumlah })
  it('menebak pos dari keterangan yang lazim', () => {
    const uji: [string, string][] = [
      ['TRSF E-BANKING DB 2511/FTSCY/WS95031 GAJI RIFKI', 'gaji'], ['KARTU DEBIT PLN PRABAYAR TOKEN LISTRIK', 'tempat'], ['ANGSURAN KUR BRI 000412', 'cicilan'],
      ['KARTU DEBIT META PLATFORMS FACEBK ADS', 'iklan'], ['BYR MPN PAJAK PPH FINAL', 'pajak'], ['TRF SUPPLIER KAIN KATUN', 'bahan'], ['JNE OKE BDG', 'potongan'], ['SPP SEKOLAH', 'pribadi'], ['PINDAH BUKU TABUNGAN', 'abaikan'],
    ]
    for (const [k, h] of uji) expect(g(k), k).toBe(h)
  })
  it('yang tidak jelas ditanyakan, bukan ditebak', () => {
    for (const k of ['TRSF E-BANKING DB HENDRA WIJAYA', 'TARIKAN ATM 14/11', 'CV SUMBER JAYA', 'TEH NENG', 'KAPUR TULIS']) expect(g(k), k).toBe('belum')
  })
  it('pinjaman yang masuk bukan omzet', () => {
    expect(g('PENCAIRAN KUR BRI', 1)).toBe('abaikan')
    expect(g('KR OTOMATIS QRIS', 1)).toBe('omzet')
  })
  it('nomor referensi yang berbeda tetap satu nama', () => {
    expect(namaRingkas('TRSF E-BANKING DB 0111/FTSCY/WS95031 SUSU SEGAR LEMBANG')).toBe('SUSU SEGAR LEMBANG')
    expect(namaRingkas('TRSF E-BANKING DB 0411/FTSCY/WS95031 SUSU SEGAR LEMBANG')).toBe('SUSU SEGAR LEMBANG')
    expect(namaRingkas('12345')).toBe('12345')
  })
})

describe('mutasi contoh', () => {
  const h = baca(mutasiContoh())
  const k = kumpulkan(h.transaksi)
  const r = rekap(k, h)
  it('terbaca utuh: saldo berjalan cocok dan tidak ada baris yang hilang', () => {
    expect(h.saldoCocok).toBe(true)
    expect(h.dilewati).toBe(0)
    expect(h.hari).toBe(30)
    expect(h.transaksi.length).toBeGreaterThan(90)
  })
  it('semua uang ada tempatnya', () => {
    const masuk = h.transaksi.filter((t) => t.jumlah > 0).reduce((a, t) => a + t.jumlah, 0)
    const keluar = h.transaksi.filter((t) => t.jumlah < 0).reduce((a, t) => a - t.jumlah, 0)
    expect(r.omzet).toBeCloseTo(masuk, -1)
    expect(Object.entries(r).filter(([id]) => id !== 'omzet').reduce((a, [, n]) => a + n, 0)).toBeCloseTo(keluar, -1)

  })
  it('rentang selain sebulan disetarakan ke 30 hari', () => {
    expect(rekap(k, { hari: 60 }).omzet).toBeCloseTo(r.omzet / 2, -1)
    expect(rekap(k, { hari: 31 }).omzet).toBe(r.omzet)
  })
})
