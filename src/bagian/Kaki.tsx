import { LABS } from '../config.ts'
import { Lambang } from '../komponen/ikon.tsx'

export default function Kaki() {
  return (
    <footer className="kaki">
      <div className="mikro" aria-hidden="true" />
      <div className="kaki-isi">
        <p className="cap"><Lambang ukuran={24} />Terawang</p>
        <p>Angka yang Anda isi dan berkas mutasi yang Anda buka hanya diproses di perangkat ini. Tidak ada akun, tidak ada pelacak, tidak ada yang dikirim ke server.</p>
        <p>Alat bantu berpikir, bukan pengganti akuntan atau konsultan pajak. Angka contoh bukan rata-rata industri. Tidak berafiliasi dengan Bank Indonesia.</p>
        <p>Garis di atas ini sebenarnya tulisan. Perbesar layar untuk membacanya, seperti di uang kertas.</p>
        <p>Dibuat oleh <a href={LABS.url} target="_blank" rel="noopener">AtaziLabs</a>.</p>
      </div>
    </footer>
  )
}
