// Seluruh isi disimpan di tautan itu sendiri (setelah tanda #), jadi tidak ada server yang menerimanya.
import { ID_POS, type Angka, type IdIsian } from '../hitung/angka.ts'
import type { Jadwal } from '../hitung/hitung.ts'

export interface Isi {
  jenis: string
  nama: string
  angka: Angka
  diisi: Partial<Record<IdIsian, true>>
  jadwal: Jadwal
}
const URUT: IdIsian[] = ['omzet', ...ID_POS, 'kas']

export function buatTautan(isi: Isi, alamat: string): string {
  const bit = URUT.reduce((t, k, i) => t | (isi.diisi[k] ? 1 << i : 0), 0)
  const data = [1, isi.jenis, isi.nama, bit, isi.jadwal.gaji, isi.jadwal.tempat, isi.jadwal.cicilan, ...URUT.map((k) => Math.round(isi.angka[k]))]
  const byte = new TextEncoder().encode(JSON.stringify(data))
  const teks = btoa(String.fromCharCode(...byte)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${alamat}#d=${teks}`
}

export function bukaTautan(hash: string): Isi | null {
  const m = hash.match(/^#d=([\w-]+)$/)
  if (!m) return null
  try {
    const biner = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))
    const d: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(biner, (c) => c.charCodeAt(0))))
    if (!Array.isArray(d) || d[0] !== 1 || d.length !== 7 + URUT.length) return null
    return {
      jenis: String(d[1]),
      nama: String(d[2]),
      diisi: Object.fromEntries(URUT.filter((_, i) => Number(d[3]) & (1 << i)).map((k) => [k, true])),
      jadwal: { gaji: Number(d[4]), tempat: Number(d[5]), cicilan: Number(d[6]) },
      angka: Object.fromEntries(URUT.map((k, i) => [k, Number(d[7 + i])])) as Angka,
    }
  } catch {
    return null
  }
}
