import type { CSSProperties } from 'react'
import { getar } from '../lib/ukuran.ts'

interface Props {
  id?: string
  label: string
  nilai: number
  min: number
  maks: number
  langkah?: number
  teksNilai: string
  onUbah: (n: number) => void
  kelas?: string
  onFocus?: () => void
  onBlur?: () => void
}

/** Penggeser dengan gerigi seperti kode raba di uang kertas. Titik nolnya boleh di tengah. */
export default function Geser({ id, label, nilai, min, maks, langkah = 1, teksNilai, onUbah, kelas = '', onFocus, onBlur }: Props) {
  const v = Math.min(maks, Math.max(min, nilai))
  const p = maks > min ? (v - min) / (maks - min) : 0
  const nol = min < 0 ? -min / (maks - min) : 0
  return (
    <input
      id={id}
      type="range"
      className={`geser ${kelas}`}
      min={min}
      max={maks}
      step={langkah}
      value={v}
      aria-label={label}
      aria-valuetext={teksNilai}
      style={{ '--a': Math.min(p, nol), '--b': Math.max(p, nol) } as CSSProperties}
      onFocus={onFocus}
      onBlur={onBlur}
      onChange={(e) => {
        getar()
        onUbah(Number(e.target.value))
      }}
    />
  )
}
