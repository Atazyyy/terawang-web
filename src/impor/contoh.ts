// Mutasi rekening contoh untuk kedai kopi fiktif, dalam tata kolom yang mirip unduhan internet banking.

function acak(benih: number) {
  let s = benih
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}
const inggris = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const dua = (n: number) => String(n).padStart(2, '0')

export function mutasiContoh(tahun = 2026, bulan = 11, saldoAwal = 18_400_000): string {
  const r = acak(20261100 + bulan)
  const akhir = new Date(tahun, bulan, 0).getDate()
  const baris: [number, string, number][] = []
  const keluar = (d: number, ket: string, n: number) => baris.push([d, ket, -n])
  const masuk = (d: number, ket: string, n: number) => baris.push([d, ket, n])
  const kisar = (a: number, b: number, bulat = 1000) => Math.round((a + r() * (b - a)) / bulat) * bulat
  for (let d = 1; d <= akhir; d++) {
    const hari = new Date(tahun, bulan - 1, d).getDay()
    const ramai = hari === 0 || hari === 6 ? 1.45 : hari === 5 ? 1.2 : 1
    masuk(d, `KR OTOMATIS TANGGAL :${dua(d)}/${dua(bulan)} MID : 885001${4000 + d} KEDAI CONTOH QR : 0.00`, kisar(1.42e6, 1.86e6) * ramai)
    if (hari === 1) masuk(d, `TRSF E-BANKING CR ${dua(d)}${dua(bulan)}/FTSCY/WS95271 GOFOOD DOMPET ANAK BANGSA`, kisar(2.7e6, 3.6e6))
    if (hari === 3) masuk(d, `BI-FAST CR TRANSFER DR 022 GRAB TEKNOLOGI INDONESIA`, kisar(1.5e6, 2.2e6))
    if (hari === 0 || hari === 4) masuk(d, 'SETORAN TUNAI KASIR', kisar(1.1e6, 1.9e6, 50000))
    if (d % 7 === 2) keluar(d, `TRSF E-BANKING DB ${dua(d)}${dua(bulan)}/FTSCY/WS95031 ROASTERY BUKIT TIMUR BIJI KOPI`, kisar(2.9e6, 3.7e6, 5000))
    if (d % 3 === 1) keluar(d, `TRSF E-BANKING DB ${dua(d)}${dua(bulan)}/FTSCY/WS95031 SUSU SEGAR LEMBANG`, kisar(780e3, 1.02e6, 5000))
    if (d % 10 === 5) keluar(d, `KARTU DEBIT ${dua(d)}/${dua(bulan)} INDOGROSIR BANDUNG`, kisar(1.1e6, 1.6e6))
    if (d === 6 || d === 21) keluar(d, `TRSF E-BANKING DB ${dua(d)}${dua(bulan)}/FTSCY/WS95031 CUP KEMASAN PRATAMA`, kisar(1.25e6, 1.5e6, 5000))
    if (d % 8 === 4) keluar(d, `TRSF E-BANKING DB ${dua(d)}${dua(bulan)}/FTSCY/WS95031 DAPUR ROTI NENG IMAS`, kisar(620e3, 840e3, 5000))
    if (hari === 6) keluar(d, `TARIKAN ATM ${dua(d)}/${dua(bulan)}`, kisar(4e5, 8e5, 100000))
    if (hari === 2) keluar(d, `KARTU DEBIT ${dua(d)}/${dua(bulan)} INDOMARET SETIABUDI`, kisar(140e3, 330e3))
  }
  keluar(1, `TRSF E-BANKING DB 01${dua(bulan)}/FTSCY/WS95031 SEWA RUKO NOVEMBER H DADANG`, 6_500_000)
  keluar(3, 'KARTU DEBIT PLN PRABAYAR TOKEN LISTRIK', 1_500_000)
  keluar(17, 'KARTU DEBIT PLN PRABAYAR TOKEN LISTRIK', 1_500_000)
  keluar(5, 'BYR VIA E-BANKING INDIHOME TELKOM', 465_000)
  keluar(9, 'KARTU DEBIT META PLATFORMS FACEBK ADS', 850_000)
  keluar(22, 'KARTU DEBIT META PLATFORMS FACEBK ADS', 650_000)
  keluar(10, 'ANGSURAN KUR BRI 000412', 4_500_000)
  keluar(12, 'BYR VIA E-BANKING MPN PAJAK PPH FINAL', 420_000)
  keluar(8, `TRSF E-BANKING DB 08${dua(bulan)}/FTSCY/WS95031 SPP SEKOLAH ANAK`, 1_250_000)
  keluar(14, `TRSF E-BANKING DB 14${dua(bulan)}/FTSCY/WS95031 PRIVE BELANJA RUMAH TANGGA`, 3_000_000)
  keluar(28, `TRSF E-BANKING DB 28${dua(bulan)}/FTSCY/WS95031 PRIVE BELANJA RUMAH TANGGA`, 2_000_000)
  keluar(16, `TRSF E-BANKING DB 16${dua(bulan)}/FTSCY/WS95031 BENGKEL MESIN ESPRESSO ANDRI`, 875_000)
  keluar(19, `TRSF E-BANKING DB 19${dua(bulan)}/FTSCY/WS95031 HENDRA WIJAYA`, 1_100_000)
  keluar(27, `TRSF E-BANKING DB 27${dua(bulan)}/FTSCY/WS95031 HENDRA WIJAYA`, 900_000)
  for (const [n, g] of [['RIFKI', 4_600_000], ['SALMA', 4_300_000], ['DIMAS', 4_100_000], ['NURUL', 3_900_000]] as const) keluar(25, `TRSF E-BANKING DB 25${dua(bulan)}/FTSCY/WS95031 GAJI ${n}`, g)
  keluar(akhir, 'BIAYA ADM', 17_000)
  baris.sort((a, b) => a[0] - b[0] || b[2] - a[2])

  let saldo = saldoAwal
  const isi = baris.map(([d, ket, n]) => {
    const nilai = Math.round(n)
    saldo += nilai
    return `'${dua(d)}/${dua(bulan)},${ket},'0000,"${inggris(Math.abs(nilai))}",${nilai > 0 ? 'CR' : 'DB'},"${inggris(saldo)}"`
  })
  return [
    'Informasi Rekening - Mutasi Rekening',
    'No. rekening : 0000000000',
    'Nama : KEDAI KOPI CONTOH',
    `Periode : 01/${dua(bulan)}/${tahun} - ${akhir}/${dua(bulan)}/${tahun}`,
    'Kode Mata Uang : Rp',
    '',
    'Tanggal Transaksi,Keterangan,Cabang,Jumlah,,Saldo',
    ...isi,
    `Saldo Awal,"${inggris(saldoAwal)}"`,
    `Saldo Akhir,"${inggris(saldo)}"`,
  ].join('\n')
}
