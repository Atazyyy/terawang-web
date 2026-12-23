import { useMemo, useState } from 'react'
import { posDari } from '../hitung/angka.ts'
import { bagiHari, mulaiUntukAnda, untukSiapa, type Rentang } from '../hitung/hitung.ts'
import { kelompokDari } from '../lib/palet.ts'
import { BULAN, HARI } from '../lib/tanggal.ts'
import { useToko } from '../lib/toko.ts'

const untuk = (id: Rentang['id']) => posDari(id)?.untuk ?? 'diri sendiri'
const nama = (id: Rentang['id']) => posDari(id)?.nama ?? 'Tersisa untuk Anda'
const satuDesimal = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 })

/** Warna satu kotak tanggal. Hari yang terbagi mendapat dua warna sesuai bagiannya. */
function cat(r: Rentang[], tgl: number): string {
  const potong: string[] = []
  for (const k of r) {
    const a = Math.max(k.dari, tgl - 1) - (tgl - 1)
    const b = Math.min(k.sampai, tgl) - (tgl - 1)
    if (b > a) potong.push(`var(--${kelompokDari(k.id)}) ${(a * 100).toFixed(1)}% ${(b * 100).toFixed(1)}%`)
  }
  return `linear-gradient(90deg, ${potong.join(', ')})`
}

export default function Kalender() {
  const angka = useToko((k) => k.angka)
  const kini = useToko((k) => k.hariIni)
  const [pilih, setPilih] = useState<number | null>(null)
  const y = kini?.getFullYear() ?? 2026
  const m = kini?.getMonth() ?? 0
  const hari = new Date(y, m + 1, 0).getDate()
  const rentang = useMemo(() => bagiHari(angka, hari), [angka, hari])
  const hariIni = kini?.getDate() ?? null
  const tgl = pilih ?? hariIni
  const siapa = tgl ? untukSiapa(rentang, tgl) : null
  const mulai = mulaiUntukAnda(rentang, hari)
  const perlu = rentang.length ? rentang[rentang.length - 1].sampai : 0

  return (
    <section className="bagian kalender" aria-labelledby="judul-kalender">
      <div className="kalender-kata">
        <h2 id="judul-kalender">
          {tgl && siapa ? (
            <>
              {pilih && pilih !== hariIni ? `Tanggal ${pilih}` : `Hari ini, ${tgl} ${BULAN[m]}`}, Anda bekerja untuk{' '}
              <span className="garis-bawah" style={{ textDecorationColor: `var(--${kelompokDari(siapa)})` }}>{untuk(siapa)}</span>.
            </>
          ) : 'Tiap tanggal, Anda bekerja untuk siapa?'}
        </h2>
        <p className="isi-besar">
          {perlu > hari + 0.05
            ? `Hasil kerja sebulan penuh belum cukup menutup semuanya. Perlu ${satuDesimal(perlu)} hari, padahal bulan ini hanya ${hari} hari.`
            : mulai ? `Kalau omzet sebulan dibagi rata per hari, setiap tanggal sudah ada yang punya. Baru tanggal ${mulai} hasilnya mulai jadi milik Anda.` : 'Isi omzet dulu untuk melihat kalendernya.'}
        </p>
      </div>

      <div className="almanak" aria-hidden="true" onPointerLeave={() => setPilih(null)}>
        <p className="nama-bulan">{kini ? <>{BULAN[m]} <span>{y}</span></> : ' '}</p>
        <div className="kotak-hari">
          {HARI.map((h) => <span key={h} className="nama-hari">{h}</span>)}
          {kini && Array.from({ length: hari }, (_, i) => i + 1).map((t) => (
            <span
              key={t}
              className={`tgl ${t === hariIni ? 'kini' : ''} ${siapa && untukSiapa(rentang, t) !== siapa && pilih ? 'redup' : ''}`}
              style={{ background: cat(rentang, t), gridColumnStart: t === 1 ? ((new Date(y, m, 1).getDay() + 6) % 7) + 1 : undefined }}
              onPointerEnter={() => setPilih(t)}
              onPointerDown={() => setPilih(t)}
            >
              <b>{t}</b>
            </span>
          ))}
        </div>
      </div>

      <table className="rentang">
        <caption className="hanya-pembaca">Pembagian hari kerja dalam sebulan</caption>
        <thead className="hanya-pembaca"><tr><th>Pos</th><th>Tanggal</th><th>Lama</th></tr></thead>
        <tbody>
          {rentang.filter((k) => k.dari < hari).map((k) => (
            <tr key={k.id} className={siapa === k.id ? 'aktif' : ''}>
              <th scope="row"><i style={{ background: `var(--${kelompokDari(k.id)})` }} />{nama(k.id)}</th>
              <td>{rentangTanggal(k, hari)}</td>
              <td>{satuDesimal(Math.max(0.1, k.sampai - k.dari))} hari</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function rentangTanggal(k: Rentang, hari: number) {
  const a = Math.floor(k.dari + 1e-9) + 1
  const b = Math.min(hari, Math.max(a, Math.ceil(k.sampai - 1e-9)))
  return a === b ? `tgl ${a}` : `tgl ${a}–${b}`
}
