export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
export const tanggal = (d: Date) => `${d.getDate()} ${BULAN[d.getMonth()]}`
export const tanggalSingkat = (d: Date) => `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`
export const tanggalPenuh = (d: Date) => `${tanggal(d)} ${d.getFullYear()}`
export const tambahHari = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
