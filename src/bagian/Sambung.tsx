import { LABS, tautanKonsultasi, WHATSAPP } from '../config.ts'
import { ketahanan } from '../hitung/hitung.ts'
import { rupiah } from '../hitung/rupiah.ts'
import { IkonPanah } from '../komponen/ikon.tsx'
import { useToko } from '../lib/toko.ts'

/** Ajakan ke layanan AtaziLabs, dengan contoh pesan memakai angka yang sedang tampil. */
export default function Sambung() {
  const angka = useToko((k) => k.angka)
  const jadwal = useToko((k) => k.jadwal)
  const kini = useToko((k) => k.hariIni)
  const k = kini ? ketahanan(angka, jadwal, kini) : null
  return (
    <section className="bagian sambung" aria-labelledby="judul-sambung">
      <div>
        <h2 id="judul-sambung">Hari ini Anda yang mengetik. Berikutnya biar terisi sendiri.</h2>
        <p className="isi-besar">
          Terawang dibuat oleh AtaziLabs. Kami merapikan pencatatan usaha kecil: form yang langsung masuk ke rekap, dashboard, dan laporan yang datang sendiri lewat chat, tanpa salin-tempel tiap malam.
        </p>
        <div className="tombol-lembar">
          <a className="tombol utama" href={tautanKonsultasi('Halo AtaziLabs, saya habis mencoba Terawang dan ingin laporan usaha saya terisi otomatis.')} target="_blank" rel="noopener">
            {WHATSAPP ? 'Tanya lewat WhatsApp' : 'Ceritakan usaha Anda'}<IkonPanah />
          </a>
          <a className="tombol" href={LABS.solusi('dashboard')} target="_blank" rel="noopener">Lihat contoh dashboard</a>
        </div>
        <img src="/atazi-labs.svg" alt="AtaziLabs" width="168" height="33" loading="lazy" />
      </div>
      <figure className="obrolan">
        <figcaption>Contoh laporan pagi, dengan angka di halaman ini</figcaption>
        <div className="gelembung">
          <p><b>Selamat pagi. Ringkasan usaha hari ini:</b></p>
          <p>Omzet rata-rata {rupiah(angka.omzet / 30)} per hari.</p>
          <p>Kas {rupiah(angka.kas)}{k?.hari != null && !k.melewatiBatas ? `, cukup ${k.hari} hari` : ''}.</p>
          {angka.piutang > 0 && <p>{rupiah(angka.piutang)} belum dibayar pelanggan. Balas <b>TAGIH</b> untuk mengirim pengingat.</p>}
          <time>07.00</time>
        </div>
        <div className="gelembung balas"><p>TAGIH</p><time>07.02</time></div>
      </figure>
    </section>
  )
}
