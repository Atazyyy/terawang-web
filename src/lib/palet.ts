// Warna tiap kelompok: warna pecahan rupiah. Urutannya sudah diuji untuk mata buta warna, jadi jangan ditukar.
import type { IdPos, Kelompok } from '../hitung/angka.ts'
import { posDari } from '../hitung/angka.ts'

export type Suasana = 'kertas' | 'uv'
export const WARNA: Record<Suasana, Record<Kelompok, string>> = {
  kertas: { barang: '#1F56B5', orang: '#D07412', jual: '#1F7A4D', bank: '#7A3FA0', tahan: '#8C8A12', anda: '#C91848' },
  uv: { barang: '#4F83F5', orang: '#D9801A', jual: '#17A98A', bank: '#A661F0', tahan: '#A3A31A', anda: '#EE3F86' },
}
export const kelompokDari = (id: IdPos | 'sisa'): Kelompok => posDari(id)?.kelompok ?? 'anda'
export const pecahHex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]
