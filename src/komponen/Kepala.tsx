import { aksi, suasanaDari, useToko } from '../lib/toko.ts'
import { IkonLampu, Lambang } from './ikon.tsx'

const TAUTAN = [['#dilihat', 'Dilihat'], ['#diraba', 'Diraba'], ['#diterawang', 'Diterawang'], ['#lembar', 'Lembar cek']] as const

export default function Kepala() {
  const uv = useToko(suasanaDari) === 'uv'
  return (
    <header className="kepala">
      <a className="merek" href="#atas" aria-label="Terawang, kembali ke atas">
        <Lambang />
        <span>Terawang</span>
      </a>
      <nav aria-label="Bagian halaman">
        {TAUTAN.map(([h, n]) => <a key={h} href={h}>{n}</a>)}
      </nav>
      <button type="button" className="lampu" aria-label="Lampu UV" aria-pressed={uv} onClick={aksi.tukarLampu}>
        <IkonLampu />
        <span className="kata">Lampu UV</span>
        <span className="saklar" aria-hidden="true" />
      </button>
    </header>
  )
}
