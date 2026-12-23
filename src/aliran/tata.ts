// Bentuk aliran: tiap garis lurus di batang, berbelok seperempat lingkaran, lalu jatuh ke cabangnya.
// Dihitung dalam sumbu (u, v): u searah batang, v searah jatuhan. Mode datar: u = x. Mode tegak: u = y.

export interface MasukanCabang {
  id: string
  /** Jumlah garis cabang ini yang datang dari sumber. */
  n: number
  /** Jumlah garis yang ditambal dari arah muara (saat uangnya kurang). */
  tambal?: number
  /** Cabang terakhir tidak jatuh; ia terus mengalir sampai keluar layar. */
  terus?: boolean
}

export interface OpsiTata {
  tegak: boolean
  /** Panjang searah batang. Mode tegak menghitungnya sendiri. */
  panjang: number
  /** Awal kolom pertama dan sisa ruang setelah kolom terakhir, searah batang. */
  padAwal: number
  padAkhir: number
  /** Ruang minimum satu label searah batang, dan jarak antar kolom (mode tegak). */
  lebarMin: number
  sela: number
  /** Tepi luar batang dan ujung jatuhan, searah v. */
  v0: number
  vAkhir: number
  /** Jari-jari belokan garis paling dalam. */
  rMin: number
  jarak: number
}

export interface Garis {
  cabang: number
  /** Letak di batang (v) dan letak jatuhan (u). */
  v: number
  u: number
  r: number
  /** 1 = dari sumber, -1 = dari muara (tambalan). */
  arah: 1 | -1
  /** Posisi dalam ikatan cabang, 0–1. Dipakai untuk bayangan tabung. */
  q: number
  /** Banyaknya garis seikatan. */
  seikat: number
}

export interface Kolom {
  id: string
  awal: number
  lebar: number
  n: number
}

export interface Tata extends OpsiTata {
  garis: Garis[]
  kolom: Kolom[]
  /** Jumlah garis di batang (tebal batang = n × jarak). */
  n: number
}

/** Jarak garis terbesar (mode datar) yang masih menyisakan `perlu` px untuk label setiap kolom. */
export function jarakMuat(cabang: MasukanCabang[], ruang: number, perlu: number, jarak: number, terkecil: number): number {
  const jatuh = cabang.filter((c) => !c.terus)
  const isi = (j: number) => jatuh.reduce((t, c) => t + Math.max((c.n + (c.tambal ?? 0)) * j, perlu), 0)
  while (jarak > terkecil && isi(jarak) > ruang) jarak -= 0.02
  return Math.max(jarak, terkecil)
}

/** Letak yang dipakai garis "terus": belokannya jauh di luar layar. */
const JAUH = 900

export function hitungTata(cabang: MasukanCabang[], opsi: OpsiTata): Tata {
  const { tegak, padAwal, padAkhir, sela, v0, rMin, jarak } = opsi
  const jatuh = cabang.filter((c) => !c.terus)
  const total = cabang.reduce((t, c) => t + c.n + (c.tambal ?? 0), 0)
  const tebal = (c: MasukanCabang) => (c.n + (c.tambal ?? 0)) * jarak

  let lebarMin = opsi.lebarMin
  let celah = sela
  let panjang = opsi.panjang
  if (tegak) {
    panjang = padAwal + padAkhir + jatuh.reduce((t, c) => t + Math.max(tebal(c), lebarMin) + sela, 0)
  } else {
    // Mode datar: ruang label mengecil dulu sebelum kolom saling tindih.
    const ruang = panjang - padAwal - padAkhir
    for (let i = 0; i < 40; i++) {
      const isi = jatuh.reduce((t, c) => t + Math.max(tebal(c), lebarMin), 0)
      celah = jatuh.length ? (ruang - isi) / jatuh.length : 0
      if (celah >= sela || lebarMin <= 40) break
      lebarMin -= 2
    }
    celah = Math.max(celah, 4)
  }

  const garis: Garis[] = []
  const kolom: Kolom[] = []
  // Garis tambalan menempati sisi terluar batang; garis dari sumber di bawahnya.
  const tambal = cabang.reduce((t, c) => t + (c.tambal ?? 0), 0)
  let sisaSumber = total - tambal
  let mulaiTambal = 0
  let u = padAwal
  for (let k = 0; k < cabang.length; k++) {
    const c = cabang[k]
    const m = c.tambal ?? 0
    const semua = c.n + m
    const lebar = Math.max(tebal(c), lebarMin)
    for (let j = 0; j < semua; j++) {
      const balik = j >= c.n
      // `dalam` = urutan dari sisi dalam belokan. Dari sumber: yang terdalam jatuh paling kiri. Dari muara: paling kanan.
      const dalam = balik ? j - c.n : j
      const slot = balik ? semua - 1 - dalam : dalam
      const i = balik ? mulaiTambal + m - 1 - dalam : tambal + sisaSumber - 1 - dalam
      garis.push({
        cabang: k,
        v: v0 + i * jarak,
        u: c.terus ? panjang + JAUH : u + (slot + 0.5) * jarak,
        r: c.terus ? 60 : rMin + dalam * jarak,
        arah: balik ? -1 : 1,
        q: semua > 1 ? slot / (semua - 1) : 0.5,
        seikat: semua,
      })
    }
    kolom.push({ id: c.id, awal: c.terus ? panjang - padAkhir : u, lebar: c.terus ? padAkhir : lebar, n: semua })
    sisaSumber -= c.n
    mulaiTambal += m
    if (!c.terus) u += lebar + celah
  }
  return { ...opsi, panjang, lebarMin, garis, kolom, n: total }
}

/** Jalur satu garis sebagai path SVG (untuk cetak dan peramban tanpa WebGL). */
export function jalurSvg(g: Garis, t: Tata, luar = 24): string {
  const p = (u: number, v: number) => (t.tegak ? `${b(v)} ${b(u)}` : `${b(u)} ${b(v)}`)
  const mulai = g.arah === 1 ? -luar : t.panjang + luar
  if (g.u > t.panjang) return `M${p(mulai, g.v)}L${p(t.panjang + luar, g.v)}`
  // Arah putar busur berganti saat sumbu ditukar atau aliran berbalik.
  const sapu = (g.arah === 1) !== t.tegak ? 1 : 0
  return `M${p(mulai, g.v)}L${p(g.u - g.arah * g.r, g.v)}A${b(g.r)} ${b(g.r)} 0 0 ${sapu} ${p(g.u, g.v + g.r)}L${p(g.u, t.vAkhir)}`
}
const b = (n: number) => String(Math.round(n * 100) / 100)

/** Cabang yang garisnya paling dekat dengan titik (u, v). -1 kalau tidak ada yang dekat. */
export function cabangDi(t: Tata, u: number, v: number, jangkau = 9): number {
  let dekat = jangkau
  let cabang = -1
  for (const g of t.garis) {
    const belok = g.u - g.arah * g.r
    const diBatang = (belok - u) * g.arah >= 0
    let d: number
    if (diBatang) d = Math.abs(v - g.v)
    else if (v >= g.v + g.r) d = v <= t.vAkhir + 4 ? Math.abs(u - g.u) : Infinity
    else if ((g.u - u) * g.arah >= -g.r) d = Math.abs(Math.hypot(u - belok, v - g.v - g.r) - g.r)
    else continue
    if (d < dekat) {
      dekat = d
      cabang = g.cabang
    }
  }
  return cabang
}

/** Membagi `total` garis sesuai nilai tiap bagian; jumlahnya selalu tepat dan bagian kecil tetap dapat satu garis. */
export function bagiGaris(nilai: number[], total: number): number[] {
  const jumlah = nilai.reduce((a, x) => a + Math.max(0, x), 0)
  if (jumlah <= 0 || total <= 0) return nilai.map(() => 0)
  const persis = nilai.map((x) => (Math.max(0, x) / jumlah) * total)
  const hasil = persis.map((x) => Math.floor(x))
  let sisa = total - hasil.reduce((a, x) => a + x, 0)
  const urut = persis.map((x, i) => [x - Math.floor(x), i] as const).sort((a, z) => z[0] - a[0])
  for (const [, i] of urut) {
    if (sisa <= 0) break
    hasil[i]++
    sisa--
  }
  // Bagian yang ada nilainya tidak boleh hilang dari gambar.
  for (let i = 0; i < hasil.length; i++) {
    if (nilai[i] > 0 && hasil[i] === 0) {
      const besar = hasil.indexOf(Math.max(...hasil))
      if (hasil[besar] > 1) {
        hasil[besar]--
        hasil[i]++
      }
    }
  }
  return hasil
}

const BULAT = [1, 2, 2.5, 4, 5, 7.5]
/** Nilai rupiah satu garis: angka bulat yang membuat jumlah garis paling dekat dengan `ideal`. */
export function nilaiSatuGaris(jumlah: number, ideal = 150): number {
  if (jumlah <= 0) return 0
  let terbaik = 1
  let jarak = Infinity
  for (let p = 0; p <= 12; p++) {
    for (const m of BULAT) {
      const n = m * 10 ** p
      const beda = Math.abs(Math.log(jumlah / n / ideal))
      if (beda < jarak) {
        jarak = beda
        terbaik = n
      }
    }
  }
  return terbaik
}
