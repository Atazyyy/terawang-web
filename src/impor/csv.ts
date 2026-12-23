// Membaca berkas teks (CSV, titik koma, tab) menjadi kisi sel. Tanpa pustaka.

export type Sel = string | number | Date | null
export type Kisi = Sel[][]

/** Pemisah yang paling konsisten di baris-baris awal. */
export function tebakPemisah(teks: string): string {
  const baris = teks.split(/\r?\n/).filter((b) => b.trim()).slice(0, 40)
  let terbaik = ','
  let nilai = -1
  for (const p of [',', ';', '\t', '|']) {
    const jumlah = baris.map((b) => hitungDiLuarKutip(b, p)).filter((n) => n > 0)
    if (!jumlah.length) continue
    // Banyaknya baris yang jumlah kolomnya sama lebih penting daripada banyaknya pemisah.
    const modus = Math.max(...jumlah.map((x) => jumlah.filter((y) => y === x).length))
    const s = modus * 10 + Math.max(...jumlah)
    if (s > nilai) {
      nilai = s
      terbaik = p
    }
  }
  return terbaik
}

function hitungDiLuarKutip(b: string, p: string): number {
  let n = 0
  let kutip = false
  for (const c of b) {
    if (c === '"') kutip = !kutip
    else if (c === p && !kutip) n++
  }
  return n
}

export function bacaTeks(teks: string): Kisi {
  const isi = teks.replace(/^\uFEFF/, '')
  const pemisah = tebakPemisah(isi)
  const hasil: Kisi = []
  let baris: string[] = []
  let sel = ''
  let kutip = false
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i]
    if (kutip) {
      if (c === '"') {
        if (isi[i + 1] === '"') {
          sel += '"'
          i++
        } else kutip = false
      } else sel += c
    } else if (c === '"' && sel.trim() === '') {
      kutip = true
      sel = ''
    } else if (c === pemisah) {
      baris.push(sel)
      sel = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && isi[i + 1] === '\n') i++
      baris.push(sel)
      hasil.push(baris)
      baris = []
      sel = ''
    } else sel += c
  }
  if (sel || baris.length) {
    baris.push(sel)
    hasil.push(baris)
  }
  return hasil.map((b) => b.map((x) => (x as string).trim())).filter((b) => b.some((x) => x !== ''))
}

/** Berkas bank lama sering memakai Windows-1252, bukan UTF-8. */
export function uraikanByte(b: ArrayBuffer): string {
  const u = new Uint8Array(b)
  if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b)
  } catch {
    return new TextDecoder('windows-1252').decode(b)
  }
}
