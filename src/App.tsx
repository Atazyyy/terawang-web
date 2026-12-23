import { useEffect, useState } from 'react'
import Dilihat from './bagian/Dilihat.tsx'
import Diraba from './bagian/Diraba.tsx'
import Diterawang from './bagian/Diterawang.tsx'
import Kaki from './bagian/Kaki.tsx'
import Kalender from './bagian/Kalender.tsx'
import Lembar from './bagian/Lembar.tsx'
import Sambung from './bagian/Sambung.tsx'
import Impor from './impor/Impor.tsx'
import Kepala from './komponen/Kepala.tsx'
import { aksi, hidupkan, suasanaDari, useToko } from './lib/toko.ts'

export default function App() {
  const suasana = useToko(suasanaDari)
  const dariTautan = useToko((k) => k.dariTautan)
  const [impor, setImpor] = useState(false)
  useEffect(hidupkan, [])
  useEffect(() => {
    document.documentElement.dataset.suasana = suasana
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', suasana === 'uv' ? '#150c2b' : '#ffffff')
  }, [suasana])
  return (
    <>
      <a className="lompat" href="#dilihat">Langsung ke isi</a>
      <Kepala />
      {dariTautan && <Kiriman />}
      <main id="atas">
        <Dilihat onImpor={() => setImpor(true)} />
        <Kalender />
        <Diraba />
        <Diterawang />
        <Lembar />
        <Sambung />
      </main>
      <Kaki />
      <Impor buka={impor} onTutup={() => setImpor(false)} />
    </>
  )
}

function Kiriman() {
  const nama = useToko((k) => k.nama)
  return (
    <div className="kiriman" role="status">
      <p>Ini angka{nama ? <> <b>{nama}</b></> : ' kiriman orang lain'}. Angka Anda sendiri tidak berubah.</p>
      <button type="button" className="tautan" onClick={aksi.simpanDariTautan}>Simpan jadi angka saya</button>
      <button type="button" className="tautan" onClick={aksi.kembaliKeMilikSendiri}>Tutup kiriman</button>
    </div>
  )
}
