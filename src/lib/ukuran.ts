import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'

export const useEfekTata = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** Lebar elemen, serta lebar dan tinggi jendela. Di HP tinggi hanya diperbarui bersama lebar, supaya bilah alamat tidak membuat gambar meloncat. */
export function useUkuran(ref: RefObject<HTMLElement | null>) {
  const [u, setU] = useState<{ lebar: number; layar: number; jendela: number } | null>(null)
  useEfekTata(() => {
    const el = ref.current
    if (!el) return
    const ukur = () => {
      const lebar = Math.round(el.clientWidth)
      setU((l) => (l && l.lebar === lebar && l.jendela === innerWidth && (lebar < 900 || l.layar === innerHeight) ? l : { lebar, layar: innerHeight, jendela: innerWidth }))
    }
    ukur()
    const ro = new ResizeObserver(ukur)
    ro.observe(el)
    addEventListener('resize', ukur)
    return () => {
      ro.disconnect()
      removeEventListener('resize', ukur)
    }
  }, [ref])
  return u
}

export function useMedia(kueri: string): boolean {
  const [ya, setYa] = useState(false)
  useEffect(() => {
    const m = matchMedia(kueri)
    const f = () => setYa(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [kueri])
  return ya
}

/** Getaran sangat pendek tiap satu garis berpindah (HP Android). "Diraba" jadi harfiah. */
export function getar() {
  try {
    navigator.vibrate?.(4)
  } catch {
    // Tidak didukung: tidak apa-apa.
  }
}
