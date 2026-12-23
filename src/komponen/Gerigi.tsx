import type { CSSProperties } from 'react'

/** Deretan garis tegak seperti kode raba. Satu garis mewakili nilai yang tetap, jadi bisa dihitung. */
export default function Gerigi({ n, hampa = false, maks = 54 }: { n: number; hampa?: boolean; maks?: number }) {
  return <span className={`gerigi ${hampa ? 'hampa' : ''}`} style={{ '--n': Math.max(0, Math.round(n)), '--maks': maks } as CSSProperties} aria-hidden="true" />
}
