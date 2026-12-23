import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JENIS } from '../hitung/angka.ts'
import { JADWAL_AWAL } from '../hitung/hitung.ts'
import { buatTautan, bukaTautan } from './bagikan.ts'

const KUNCI = 'terawang-v1'
let simpanan: Map<string, string>
let alamat: { hash: string; pathname: string }
let saatHash: () => void

/** Memuat ulang modul = membuka halaman baru di peramban yang sama. */
async function buka(hash = '') {
  alamat.hash = hash
  vi.resetModules()
  const toko = await import('./toko.ts')
  toko.hidupkan()
  return toko
}
const tersimpan = () => JSON.parse(simpanan.get(KUNCI) ?? 'null')

beforeEach(() => {
  simpanan = new Map()
  alamat = { hash: '', pathname: '/' }
  vi.stubGlobal('localStorage', { getItem: (k: string) => simpanan.get(k) ?? null, setItem: (k: string, v: string) => simpanan.set(k, v), removeItem: (k: string) => simpanan.delete(k) })
  vi.stubGlobal('location', alamat)
  vi.stubGlobal('addEventListener', (_: string, f: () => void) => { saatHash = f })
  vi.stubGlobal('removeEventListener', () => {})
  vi.stubGlobal('history', { replaceState: () => { alamat.hash = '' } })
})

const konveksi = JENIS.find((j) => j.id === 'konveksi')!.angka
const kiriman = (diisi: Record<string, true> = { omzet: true }) => new URL(buatTautan({ jenis: 'konveksi', nama: 'Usaha Teman', angka: konveksi, diisi, jadwal: JADWAL_AWAL }, 'https://x.id/')).hash

describe('penyimpanan', () => {
  it('mengingat angka yang diisi dan melupakannya setelah mulai lagi', async () => {
    let t = await buka()
    t.aksi.isi('omzet', 200e6)
    expect(tersimpan().angka.omzet).toBe(200e6)
    t = await buka()
    expect(t.baca().angka.omzet).toBe(200e6)
    expect(t.baca().diisi).toEqual({ omzet: true })
    t.aksi.pilihJenis('kedai')
    expect(simpanan.has(KUNCI)).toBe(false)
  })
  it('pos yang belum diisi mengikuti omzet, yang sudah diisi tidak berubah', async () => {
    const t = await buka()
    t.aksi.isi('gaji', 20e6)
    t.aksi.isi('omzet', 170e6)
    expect(t.baca().angka.gaji).toBe(20e6)
    expect(t.baca().angka.bahan).toBe(61e6)
  })
  it('isi simpanan yang rusak diabaikan', async () => {
    simpanan.set(KUNCI, '{"angka":{"omzet":"<img>","gaji":-5,"bahan":1e99},"jenis":"entah"}')
    const t = await buka()
    expect(t.baca().angka).toMatchObject({ omzet: 0, gaji: 0, bahan: 1e14 })
    expect(t.baca().jenis).toBe('kedai')
  })
})

describe('tautan kiriman tidak pernah menimpa angka penerima', () => {
  it('membuka, menggeser, dan memilih contoh tidak menyentuh simpanan', async () => {
    let t = await buka()
    t.aksi.isi('omzet', 200e6)
    const milik = simpanan.get(KUNCI)
    t = await buka(kiriman())
    expect(t.baca()).toMatchObject({ dariTautan: true, nama: 'Usaha Teman' })
    t.aksi.isi('gaji', 1e6)
    t.aksi.namai('Coba')
    t.aksi.jadwalkan({ gaji: 5 })
    expect(t.baca().dariTautan).toBe(true)
    expect(simpanan.get(KUNCI)).toBe(milik)
    t.aksi.pilihJenis('salon')
    expect(simpanan.get(KUNCI)).toBe(milik)
    t = await buka(kiriman({}))
    t.aksi.kembaliKeMilikSendiri()
    expect(t.baca()).toMatchObject({ dariTautan: false, nama: '' })
    expect(t.baca().angka.omzet).toBe(200e6)
  })
  it('terbuka juga di tab yang sudah menampilkan Terawang, dan tautan bagian halaman diabaikan', async () => {
    const t = await buka()
    t.aksi.isi('omzet', 200e6)
    alamat.hash = '#diraba'
    saatHash()
    expect(t.baca()).toMatchObject({ dariTautan: false, angka: { omzet: 200e6 } })
    alamat.hash = kiriman()
    saatHash()
    expect(t.baca()).toMatchObject({ dariTautan: true, angka: { omzet: 180e6 } })
    expect(tersimpan().angka.omzet).toBe(200e6)
  })
  it('baru tersimpan kalau penerima memintanya', async () => {
    const t = await buka(kiriman())
    t.aksi.simpanDariTautan()
    expect(tersimpan()).toMatchObject({ nama: 'Usaha Teman', jenis: 'konveksi' })
  })
})

describe('mutasi', () => {
  const { kas: _kas, ...pos } = konveksi
  it('mutasi contoh tidak menghapus angka yang sudah diisi', async () => {
    let t = await buka()
    t.aksi.isi('omzet', 200e6)
    t.aksi.isiSemua(pos, 5e6, true)
    expect(t.baca().angka.omzet).toBe(180e6)
    expect(tersimpan().angka.omzet).toBe(200e6)
    t = await buka()
    expect(t.baca().angka.omzet).toBe(200e6)
  })
  it('mutasi sendiri disimpan, kasnya tetap ditandai perkiraan', async () => {
    const t = await buka()
    t.aksi.isiSemua(pos, 5e6, false)
    expect(tersimpan().angka).toMatchObject({ omzet: 180e6, kas: 5e6 })
    expect(t.baca().diisi.kas).toBeUndefined()
    expect(t.baca().diisi.omzet).toBe(true)
  })
})

describe('bagikan', () => {
  it('bolak-balik tanpa kehilangan apa pun, termasuk huruf khusus', () => {
    const isi = { jenis: 'salon', nama: 'Salon “Ayu” & Co 💇', angka: konveksi, diisi: { gaji: true, kas: true } as const, jadwal: { gaji: 28, tempat: 5, cicilan: 15 } }
    expect(bukaTautan(new URL(buatTautan(isi, 'https://x.id/')).hash)).toEqual(isi)
  })
  it('menolak tautan yang bukan miliknya', () => {
    for (const h of ['', '#d=', '#lembar', '#d=AAAA', `#d=${btoa('[1,2,3]')}`, `#d=${btoa('{"a":1}')}`]) expect(bukaTautan(h)).toBeNull()
  })
})
