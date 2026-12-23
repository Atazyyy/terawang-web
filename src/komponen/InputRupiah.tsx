import { useRef, useState, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { bacaRupiah, rupiahSingkat } from '../hitung/rupiah.ts'
import { useEfekTata } from '../lib/ukuran.ts'

interface Props {
  id: string
  label: string
  nilai: number
  onUbah: (n: number) => void
  /** Cara menulis saat tidak sedang diketik. */
  tulis?: (n: number) => string
  /** Tandai sebagai perkiraan (±). */
  kira?: boolean
  kelas?: string
  keterangan?: string
  /** id isian berikutnya: Enter pindah ke sana. */
  lanjut?: string
  ref?: Ref<HTMLInputElement>
  onFocus?: () => void
  onBlur?: () => void
}

const ribuan = (angka: string) => angka.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** Kotak isian rupiah. Saat diam tampil singkat ("Rp17 jt"), saat diketik tampil lengkap dengan titik ribuan. Boleh ditulis "17jt". */
export default function InputRupiah({ id, label, nilai, onUbah, tulis = rupiahSingkat, kira, kelas = '', keterangan, lanjut, ref, onFocus, onBlur }: Props) {
  const [teks, setTeks] = useState<string | null>(null)
  const el = useRef<HTMLInputElement | null>(null)
  const kanan = useRef<number | null>(null)
  const berubah = useRef(false)
  const pilih = useRef(false)
  const tunda = useRef(0)

  useEfekTata(() => {
    if (pilih.current) {
      pilih.current = false
      el.current?.select()
    }
    // Kembalikan kursor ke tempatnya setelah titik ribuan ditambahkan.
    if (kanan.current === null || !el.current) return
    const v = el.current.value
    let i = v.length
    for (let sisa = kanan.current; i > 0 && sisa > 0; i--) if (/\d/.test(v[i - 1])) sisa--
    el.current.setSelectionRange(i, i)
    kanan.current = null
  }, [teks])

  const kirim = (mentah: string, akhir: boolean) => {
    const n = mentah.trim() === '' ? 0 : bacaRupiah(mentah)
    if (n === null) return
    // Omzet "85" tidak mungkin Rp85. Angka di bawah seribu tanpa satuan dibaca sebagai juta.
    if (akhir) onUbah(n > 0 && n < 1000 && /^[\d.,\s]+$/.test(mentah) ? n * 1e6 : n)
    else if (n >= 1000) onUbah(n)
  }

  const tampil = teks ?? `${kira && nilai > 0 ? '±' : ''}${tulis(nilai)}`
  return (
    <span className={`isian ${kelas}`} data-teks={tampil || ' '}>
      <input
        ref={(e) => {
          el.current = e
          if (typeof ref === 'function') ref(e)
          else if (ref) ref.current = e
        }}
        id={id}
        type="text"
        size={1}
        // Tanpa inputMode numeric: papan ketik angka di iPhone tidak punya huruf untuk "jt".
        inputMode="decimal"
        enterKeyHint={lanjut ? 'next' : 'done'}
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        aria-describedby={keterangan}
        value={tampil}
        onFocus={(e) => {
          const kotak = e.currentTarget
          setTeks(nilai > 0 ? ribuan(String(Math.round(nilai))) : '')
          berubah.current = false
          pilih.current = true
          // Klik tetikus menaruh kursor setelah kejadian fokus, jadi pilih sekali lagi sesudahnya.
          requestAnimationFrame(() => !berubah.current && document.activeElement === kotak && kotak.select())
          onFocus?.()
        }}
        onChange={(e) => {
          const v = e.target.value
          const posisi = e.target.selectionStart ?? v.length
          berubah.current = true
          let baru = v
          if (/^[\d.]*$/.test(v)) {
            baru = ribuan(v.replace(/\./g, '').slice(0, 15))
            kanan.current = v.slice(posisi).replace(/\D/g, '').length
          }
          setTeks(baru)
          clearTimeout(tunda.current)
          tunda.current = window.setTimeout(() => kirim(baru, false), 450)
        }}
        onBlur={() => {
          clearTimeout(tunda.current)
          // Langsung diterapkan, supaya isian berikutnya dibuka dengan angka terbaru.
          flushSync(() => {
            if (berubah.current && teks !== null) kirim(teks, true)
            setTeks(null)
          })
          onBlur?.()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            const berikut = lanjut ? document.getElementById(lanjut) : null
            if (berikut) berikut.focus()
            else e.currentTarget.blur()
          } else if (e.key === 'Escape') {
            clearTimeout(tunda.current)
            berubah.current = false
            e.currentTarget.blur()
          }
        }}
      />
    </span>
  )
}
