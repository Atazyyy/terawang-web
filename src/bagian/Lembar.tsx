import { useMemo, useRef, useState, type CSSProperties } from 'react'
import { GambarDiam } from '../aliran/Kanvas.tsx'
import { susunPenuh } from '../aliran/susun.ts'
import { hitungTata, nilaiSatuGaris } from '../aliran/tata.ts'
import { SITUS, tautanBagikanWa } from '../config.ts'
import { posDari } from '../hitung/angka.ts'
import { bacaan, ringkasan } from '../hitung/bacaan.ts'
import { jumlahKeluar, ketahanan, sisa } from '../hitung/hitung.ts'
import { persen, rupiah, rupiahPenuh, rupiahSingkat } from '../hitung/rupiah.ts'
import { IkonCetak, IkonPesan, IkonTautan, Lambang } from '../komponen/ikon.tsx'
import { buatTautan } from '../lib/bagikan.ts'
import { kelompokDari, WARNA } from '../lib/palet.ts'
import { tanggalPenuh } from '../lib/tanggal.ts'
import { adaIsian, aksi, useToko } from '../lib/toko.ts'
import { useUkuran } from '../lib/ukuran.ts'

const BARIS = 33

export default function Lembar() {
  const angka = useToko((k) => k.angka)
  const nama = useToko((k) => k.nama)
  const diisi = useToko((k) => k.diisi)
  const jenis = useToko((k) => k.jenis)
  const jadwal = useToko((k) => k.jadwal)
  const kini = useToko((k) => k.hariIni)
  const [pesan, setPesan] = useState('')
  const bidang = useRef<HTMLDivElement>(null)
  const lebar = useUkuran(bidang)?.lebar ?? 600
  const sempit = lebar < 460
  const batang = sempit ? Math.round(lebar * 0.22) : 160
  const tulis = sempit ? rupiahSingkat : rupiahPenuh

  // Garis di lembar lebih jarang daripada di layar supaya tetap tajam saat dicetak.
  const satu = nilaiSatuGaris(Math.max(angka.omzet, jumlahKeluar(angka)), 78)
  const susunan = useMemo(() => susunPenuh(angka, satu), [angka, satu])
  const tata = useMemo(
    () => hitungTata(susunan.cabang, { tegak: true, panjang: 0, padAwal: 62, padAkhir: 50, lebarMin: BARIS, sela: 5, v0: 4, vAkhir: 4 + batang + (sempit ? 14 : 22), rMin: 9, jarak: batang / Math.max(1, susunan.total) }),
    [susunan, batang, sempit],
  )
  const tahan = useMemo(() => (kini ? ketahanan(angka, jadwal, kini) : null), [angka, jadwal, kini])
  const temuan = useMemo(() => bacaan(angka, tahan), [angka, tahan])
  const s = sisa(angka)
  const contoh = !adaIsian({ diisi })

  const salinTautan = async () => {
    const alamat = buatTautan({ jenis, nama, angka, diisi, jadwal }, location.origin + location.pathname)
    try {
      await navigator.clipboard.writeText(alamat)
      setPesan('Tautan tersalin. Isinya memuat angka Anda, jadi kirim hanya ke orang yang Anda percaya.')
    } catch {
      prompt('Salin tautan ini:', alamat)
    }
  }

  return (
    <section id="lembar" className="bagian lembar" aria-labelledby="judul-lembar">
      <div className="lembar-kata">
        <h2 id="judul-lembar">Bawa hasilnya ke meja rapat.</h2>
        <p className="isi-besar">Satu halaman A4 berisi gambar, angka, dan tiga hal yang perlu dilihat lebih dulu. Cocok untuk dibahas dengan pasangan, partner, atau orang keuangan Anda.</p>
        <div className="tombol-lembar">
          <button type="button" className="tombol utama" onClick={() => print()}><IkonCetak />Cetak atau simpan PDF</button>
          <a className="tombol" href={tautanBagikanWa(`${ringkasan(angka, tahan, nama, kini ? tanggalPenuh(kini) : '')}\n\nDihitung di ${SITUS}`)} target="_blank" rel="noopener noreferrer"><IkonPesan />Kirim lewat WhatsApp</a>
          <button type="button" className="tombol" onClick={salinTautan}><IkonTautan />Salin tautan</button>
        </div>
        <p className="pesan" role="status">{pesan}</p>
      </div>

      <article className="kertas" data-suasana="kertas" aria-label="Lembar cek uang usaha">
        <header>
          <span className="cap"><Lambang ukuran={22} />Terawang</span>
          <span>{kini ? tanggalPenuh(kini) : ' '}</span>
        </header>
        <div className="nama-usaha">
          <label htmlFor="nama-usaha" className="hanya-pembaca">Nama usaha</label>
          <input id="nama-usaha" value={nama} maxLength={60} placeholder={contoh ? 'Contoh usaha (tulis nama Anda)' : 'Tulis nama usaha Anda'} autoComplete="organization" onChange={(e) => aksi.namai(e.target.value)} />
        </div>
        <p className="kertas-judul">
          <span>{rupiah(angka.omzet)} masuk.</span> <span>{s < -500 ? `Kurang ${rupiah(-s)}.` : `${rupiah(Math.max(0, s))} tersisa.`}</span>
        </p>
        <div ref={bidang} className="kertas-aliran" style={{ height: tata.panjang, '--akhir': `${tata.vAkhir}px` } as CSSProperties}>
          <GambarDiam tata={tata} lebar={tata.vAkhir} tinggi={tata.panjang} warna={susunan.cabang.map((c) => WARNA.kertas[kelompokDari(c.id)])} />
          <table>
            <caption className="hanya-pembaca">Rincian uang usaha sebulan</caption>
            <thead className="hanya-pembaca"><tr><th>Pos</th><th>Rupiah</th><th>Bagian dari omzet</th></tr></thead>
            <tbody>
              {tata.kolom.slice(0, -1).map((k) => {
                const p = posDari(k.id)!
                return (
                  <tr key={k.id} style={{ top: k.awal }}>
                    <th scope="row">{p.nama}</th>
                    <td>{tulis(angka[p.id])}</td>
                    <td>{angka.omzet > 0 ? persen(angka[p.id] / angka.omzet) : ''}</td>
                  </tr>
                )
              })}
              <tr className="jumlah" style={{ top: tata.panjang - tata.padAkhir + 12 }}>
                <th scope="row">{s < 0 ? 'Harus ditambal' : 'Tersisa di kas'}</th>
                <td>{tulis(Math.abs(s))}</td>
                <td>{angka.omzet > 0 ? persen(Math.abs(s) / angka.omzet) : ''}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ol className="temuan">
          {temuan.map((t) => (
            <li key={t.id}><h3>{t.judul}</h3><p>{t.isi}</p></li>
          ))}
        </ol>
        <footer>Satu garis = {rupiah(satu)}. {contoh ? 'Angka contoh, bukan data usaha sungguhan. ' : 'Dihitung dari angka yang diisi pemilik, bukan laporan keuangan resmi. '}{SITUS.replace('https://', '')}</footer>
      </article>
    </section>
  )
}
