// Membaca dan menulis rupiah seperti orang menulisnya: "85jt", "1,2 M", "17.250.000".

const des = (n: number, d: number) => n.toLocaleString('id-ID', { maximumFractionDigits: d })

/** Rp17.250.000 */
export function rupiahPenuh(n: number): string {
  const b = Math.round(Math.abs(n))
  return `${n < 0 && b > 0 ? '−' : ''}Rp${des(b, 0)}`
}

const SATUAN = [
  { batas: 1e3, panjang: 'ribu', singkat: 'rb', d: 0 },
  { batas: 1e6, panjang: 'juta', singkat: 'jt', d: 1 },
  { batas: 1e9, panjang: 'miliar', singkat: 'M', d: 2 },
  { batas: 1e12, panjang: 'triliun', singkat: 'T', d: 2 },
]

function pecah(n: number): { angka: string; i: number } {
  const a = Math.abs(n)
  let i = -1
  for (let k = 0; k < SATUAN.length; k++) if (a >= SATUAN[k].batas) i = k
  if (i < 0) return { angka: des(a, 0), i }
  for (;;) {
    const s = SATUAN[i]
    const v = a / s.batas
    const d = s.d === 1 && v >= 100 ? 0 : s.d
    const bulat = Number(v.toFixed(d))
    // 999.950.000 dibulatkan menjadi 1 miliar, bukan 1.000 juta.
    if (bulat >= 1000 && i < SATUAN.length - 1) {
      i++
      continue
    }
    return { angka: des(bulat, d), i }
  }
}

/** Rp17,3 juta */
export function rupiah(n: number): string {
  const { angka, i } = pecah(n)
  return `${n < 0 && angka !== '0' ? '−' : ''}Rp${angka}${i < 0 ? '' : ` ${SATUAN[i].panjang}`}`
}

/** Rp17,3 jt, untuk ruang sempit. */
export function rupiahSingkat(n: number): string {
  const { angka, i } = pecah(n)
  return `${n < 0 && angka !== '0' ? '−' : ''}Rp${angka}${i < 0 ? '' : ` ${SATUAN[i].singkat}`}`
}

// "jt" diperiksa sebelum "t", supaya 85jt tidak terbaca sebagai triliun.
const KALI: [RegExp, number][] = [
  [/(juta|jt|j)$/, 1e6],
  [/(ribu|rb|k)$/, 1e3],
  [/(miliar|milyar|mlr|bio|m)$/, 1e9],
  [/(triliun|trilyun|trl|t)$/, 1e12],
]

/** Membaca tulisan rupiah. Mengembalikan null kalau bukan angka. */
export function bacaRupiah(teks: string): number | null {
  let t = teks.toLowerCase().replace(/rp\.?/g, '').replace(/[\s_]/g, '').replace(/,-$/, '')
  if (!t) return null
  const minus = /^[-−(]/.test(t)
  t = t.replace(/^[-−(]+/, '').replace(/\)$/, '')
  let kali = 1
  for (const [pola, k] of KALI) {
    if (pola.test(t)) {
      kali = k
      t = t.replace(pola, '')
      break
    }
  }
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return null
  const n = bacaDesimal(t)
  if (n === null) return null
  return (minus ? -1 : 1) * n * kali
}

/** "1.500.000", "1,500,000.00", "17,25", "17.25" → angka. Titik/koma diikuti tepat 3 angka dianggap pemisah ribuan. */
export function bacaDesimal(t: string): number | null {
  const titik = t.lastIndexOf('.')
  const koma = t.lastIndexOf(',')
  let polos: string
  if (titik >= 0 && koma >= 0) {
    // Yang muncul terakhir adalah desimal.
    const desimal = titik > koma ? '.' : ','
    const ribuan = desimal === '.' ? ',' : '.'
    if (t.split(desimal).length > 2) return null
    polos = t.split(ribuan).join('').replace(desimal, '.')
  } else if (titik >= 0 || koma >= 0) {
    const p = titik >= 0 ? '.' : ','
    const bagian = t.split(p)
    const semuaTiga = bagian.slice(1).every((x) => x.length === 3) && bagian[0].length <= 3 && bagian[0] !== ''
    if (semuaTiga && !(bagian.length === 2 && bagian[0] === '0')) polos = bagian.join('')
    else if (bagian.length === 2) polos = `${bagian[0] || '0'}.${bagian[1] || '0'}`
    else return null
  } else polos = t
  const n = Number(polos)
  return Number.isFinite(n) ? n : null
}

/** Persen bulat; bagian kecil yang bukan nol tidak ditulis 0%. */
export function persen(n: number): string {
  const p = n * 100
  if (p > 0 && p < 1) return `${des(p, 1) === '0' ? '<0,1' : des(p, 1)}%`
  return `${des(Math.round(p), 0)}%`
}
