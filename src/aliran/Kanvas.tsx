import { useEffect, useRef, useState } from 'react'
import { pecahHex, type Suasana } from '../lib/palet.ts'
import { useMedia } from '../lib/ukuran.ts'
import { Pelukis } from './pelukis.ts'
import { jalurSvg, type Tata } from './tata.ts'

interface Props {
  tata: Tata
  lebar: number
  tinggi: number
  /** Warna tiap cabang (hex), sesuai urutan cabang di tata. */
  warna: string[]
  suasana: Suasana
  sorot?: number
}

const LAMA_MASUK = 1900

export default function Kanvas({ tata, lebar, tinggi, warna, suasana, sorot = -1 }: Props) {
  const kanvas = useRef<HTMLCanvasElement>(null)
  const pelukis = useRef<Pelukis | null>(null)
  const bangun = useRef<() => void>(() => {})
  const [gagal, setGagal] = useState(false)
  const [ulang, setUlang] = useState(0)
  const tenang = useMedia('(prefers-reduced-motion: reduce)')
  const kunciWarna = warna.join()

  useEffect(() => {
    const el = kanvas.current
    if (!el) return
    let p: Pelukis
    try {
      p = new Pelukis(el)
    } catch {
      // Tanpa WebGL2: ganti dengan gambar SVG diam.
      const t = setTimeout(() => setGagal(true))
      return () => clearTimeout(t)
    }
    pelukis.current = p
    p.muncul = 0
    let bingkai = 0
    let lalu = 0
    let mulai = 0
    let tampak = false
    // Mulai dari waktu acak supaya dua kanvas di halaman yang sama tidak bergerak serempak.
    const geser = 20 + Math.random() * 40
    const putar = (kini: number) => {
      bingkai = 0
      const dt = lalu ? Math.min(0.1, (kini - lalu) / 1000) : 1 / 60
      lalu = kini
      if (p.muncul < 1) {
        if (!mulai) mulai = kini
        const x = Math.min(1, (kini - mulai) / LAMA_MASUK)
        p.muncul = p.tenang ? 1 : 1 - (1 - x) ** 2.4
      }
      const gerak = p.lukis(p.tenang ? geser : geser + kini / 1000, dt)
      // Mode tenang: gambar hanya diperbarui kalau ada yang berubah.
      if (tampak && !document.hidden && (!p.tenang || gerak || p.muncul < 1)) bingkai = requestAnimationFrame(putar)
      else lalu = 0
    }
    bangun.current = () => {
      if (!bingkai && tampak && !document.hidden) bingkai = requestAnimationFrame(putar)
    }
    const io = new IntersectionObserver(([e]) => {
      tampak = e.isIntersecting
      bangun.current()
    }, { rootMargin: '80px' })
    io.observe(el)
    const saatTerlihat = () => bangun.current()
    document.addEventListener('visibilitychange', saatTerlihat)
    const hilang = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(bingkai)
      pelukis.current = null
    }
    const pulih = () => setUlang((n) => n + 1)
    const raba = (e: PointerEvent) => p.aturTitik(e.offsetX, e.offsetY, true)
    const lepas = () => p.aturTitik(0, 0, false)
    el.addEventListener('pointermove', raba, { passive: true })
    el.addEventListener('pointerleave', lepas)
    el.addEventListener('pointercancel', lepas)
    el.addEventListener('webglcontextlost', hilang)
    el.addEventListener('webglcontextrestored', pulih)
    return () => {
      cancelAnimationFrame(bingkai)
      io.disconnect()
      document.removeEventListener('visibilitychange', saatTerlihat)
      el.removeEventListener('pointermove', raba)
      el.removeEventListener('pointerleave', lepas)
      el.removeEventListener('pointercancel', lepas)
      el.removeEventListener('webglcontextlost', hilang)
      el.removeEventListener('webglcontextrestored', pulih)
      pelukis.current = null
      bangun.current = () => {}
    }
  }, [ulang])

  useEffect(() => {
    if (pelukis.current) pelukis.current.tenang = tenang
    bangun.current()
  }, [tenang, ulang])
  useEffect(() => {
    pelukis.current?.aturUkuran(lebar, tinggi, devicePixelRatio)
    pelukis.current?.aturTata(tata)
    bangun.current()
  }, [tata, lebar, tinggi, ulang])
  useEffect(() => {
    pelukis.current?.aturSuasana({ warna: kunciWarna.split(',').map(pecahHex), uv: suasana === 'uv' ? 1 : 0 }, pelukis.current.muncul === 0)
    bangun.current()
  }, [kunciWarna, suasana, ulang])
  useEffect(() => {
    pelukis.current?.aturSorot(sorot)
    bangun.current()
  }, [sorot, ulang])

  if (gagal) return <GambarDiam tata={tata} lebar={lebar} tinggi={tinggi} warna={warna} />
  return <canvas ref={kanvas} className="kanvas" style={{ width: lebar, height: tinggi }} aria-hidden="true" />
}

/** Versi SVG tanpa gerak: untuk lembar cetak dan peramban tanpa WebGL. */
export function GambarDiam({ tata, lebar, tinggi, warna }: Pick<Props, 'tata' | 'lebar' | 'tinggi' | 'warna'>) {
  const n = tata.kolom.length
  const jalur = Array.from({ length: n }, () => '')
  for (const g of tata.garis) jalur[g.cabang] += jalurSvg(g, tata)
  return (
    <svg className="kanvas" viewBox={`0 0 ${lebar} ${tinggi}`} width={lebar} height={tinggi} aria-hidden="true">
      {jalur.map((d, i) => d && <path key={i} d={d} fill="none" stroke={warna[i]} strokeWidth={Math.max(0.5, tata.jarak * 0.52)} />)}
    </svg>
  )
}
