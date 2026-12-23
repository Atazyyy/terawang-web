import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Kanvas from '../aliran/Kanvas.tsx'
import { susunUntung } from '../aliran/susun.ts'
import { hitungTata, nilaiSatuGaris, type OpsiTata } from '../aliran/tata.ts'
import { posDari } from '../hitung/angka.ts'
import { biayaTetap, ketahanan, sisa, umurGaris, untung, type Jadwal, type Ketahanan, type Peristiwa } from '../hitung/hitung.ts'
import { rupiah, rupiahSingkat } from '../hitung/rupiah.ts'
import InputRupiah from '../komponen/InputRupiah.tsx'
import { kelompokDari, WARNA } from '../lib/palet.ts'
import { BULAN, tambahHari, tanggal, tanggalSingkat } from '../lib/tanggal.ts'
import { adaIsian, aksi, suasanaDari, useToko } from '../lib/toko.ts'
import { useUkuran } from '../lib/ukuran.ts'

export default function Diterawang() {
  const bagian = useRef<HTMLElement>(null)
  // Lampu UV menyala sendiri saat bagian ini mengisi layar.
  useEffect(() => {
    const el = bagian.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => aksi.diTerawang(e.isIntersecting), { rootMargin: '-42% 0px -42% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <section id="diterawang" ref={bagian} className="diterawang" aria-labelledby="judul-diterawang">
      <Untung />
      <Tahan />
    </section>
  )
}

function opsi(lebar: number, n: number): OpsiTata {
  if (lebar >= 900) {
    const jarak = Math.min(2.6, 250 / Math.max(1, n))
    return { tegak: false, panjang: lebar, padAwal: Math.round(lebar * 0.2), padAkhir: Math.round(lebar * 0.13), lebarMin: 150, sela: 24, v0: 34, vAkhir: 34 + n * jarak + 74, rMin: 18, jarak }
  }
  const jarak = Math.min(1.5, (lebar * 0.38) / Math.max(1, n))
  return { tegak: true, panjang: 0, padAwal: 104, padAkhir: 100, lebarMin: 66, sela: 16, v0: 18, vAkhir: 18 + n * jarak + 26, rMin: 12, jarak }
}

/** Untung di atas kertas sampai menjadi uang di kas. */
function Untung() {
  const angka = useToko((k) => k.angka)
  const suasana = useToko(suasanaDari)
  const wadah = useRef<HTMLDivElement>(null)
  const ukuran = useUkuran(wadah)
  const susunan = useMemo(() => susunUntung(angka), [angka])
  const lebar = ukuran?.lebar
  const tata = useMemo(() => (lebar ? hitungTata(susunan.cabang, opsi(lebar, susunan.total)) : null), [susunan, lebar])
  const warna = useMemo(() => susunan.cabang.map((c) => WARNA[suasana][kelompokDari(c.id)]), [susunan, suasana])
  const u = untung(angka)
  const s = sisa(angka)
  const kiri = u > 500 ? `Untungnya ${rupiah(u)}.` : 'Di atas kertas pun belum untung.'
  const kanan = s < -500 ? `Kasnya malah berkurang ${rupiah(-s)}.` : `Yang jadi uang ${rupiah(Math.max(0, s))}.`
  return (
    <>
      <h2 id="judul-diterawang" className="judul-terawang"><span>{kiri}</span> <span>{kanan}</span></h2>
      <p className="isi-besar pengantar">
        {u > 500 ? 'Diterawang, kelihatan ke mana selisihnya: dibayarkan ke bank, belum dibayar pelanggan, menjadi stok, atau sudah diambil.' : 'Biaya menjalankan usaha sudah melebihi omzet. Cicilan dan ambilan pribadi seluruhnya ditutup dari simpanan.'}
      </p>
      <div ref={wadah} className={`aliran untung ${tata ? (tata.tegak ? 'tegak' : 'datar') : 'belum'}`} style={tata ? ({ '--akhir': `${tata.vAkhir}px`, height: tata.tegak ? tata.panjang : undefined } as CSSProperties) : undefined}>
        {tata && lebar && (
          <>
            <div className="bidang" style={tata.tegak ? { width: tata.vAkhir, height: tata.panjang } : { height: tata.vAkhir }}>
              <Kanvas tata={tata} lebar={tata.tegak ? tata.vAkhir : lebar} tinggi={tata.tegak ? tata.panjang : tata.vAkhir} warna={warna} suasana={suasana} />
            </div>
            <dl className="kolom-kolom">
              {tata.kolom.slice(0, -1).map((k) => (
                <div key={k.id} className="kolom" style={tata.tegak ? { top: k.awal } : { left: k.awal, width: k.lebar }}>
                  <dt>{posDari(k.id)!.nama}</dt>
                  <dd>{rupiahSingkat(angka[k.id as 'cicilan'])}</dd>
                </div>
              ))}
              {tata.tegak && (
                <div className="kolom" style={{ top: tata.panjang - tata.padAkhir + 10 }}>
                  <dt>{s < 0 ? 'Ditambal dari simpanan' : 'Masuk ke kas'}</dt>
                  <dd>{rupiahSingkat(Math.abs(s))}</dd>
                </div>
              )}
            </dl>
          </>
        )}
      </div>
    </>
  )
}

const SEBAB: Record<Peristiwa['id'], string> = { gaji: 'gajian', tempat: 'sewa dan operasional', cicilan: 'cicilan', pribadi: 'kebutuhan rumah' }

/** Kalau mulai besok tidak ada penjualan, kasnya cukup sampai kapan. */
function Tahan() {
  const angka = useToko((k) => k.angka)
  const jadwal = useToko((k) => k.jadwal)
  const kini = useToko((k) => k.hariIni)
  const kira = useToko((k) => adaIsian(k) && !k.diisi.kas)
  const k = useMemo(() => (kini ? ketahanan(angka, jadwal, kini) : null), [angka, jadwal, kini])
  const target = biayaTetap(angka) * 3
  return (
    <div className="tahan">
      <div className="tahan-kata">
        <h3>Kalau besok tidak ada satu pun pembeli?</h3>
        <p className="lama" aria-live="polite">
          {!k ? ' ' : k.hari === null ? 'Tidak ada tagihan tetap' : k.melewatiBatas ? 'Lebih dari 2 tahun' : k.hari === 0 ? 'Habis besok' : `Tahan ${k.hari} hari`}
        </p>
        <p className="isi-besar">
          {k?.habis && k.sebab ? `Tanggal ${tanggal(k.habis)}, kasnya tidak cukup lagi untuk ${SEBAB[k.sebab]}.` : 'Kasnya cukup untuk semua tagihan tetap selama itu.'}{' '}
          {target > 0 && (angka.kas >= target ? 'Cadangan Anda sudah lebih dari tiga bulan.' : `Supaya tahan tiga bulan, kasnya perlu ${rupiah(target)}. Masih kurang ${rupiah(target - angka.kas)}.`)}
        </p>
        <div className="isian-tahan">
          <div>
            <label htmlFor="isi-kas">Kas dan rekening usaha sekarang</label>
            <InputRupiah id="isi-kas" label="Kas dan rekening usaha sekarang" nilai={angka.kas} kira={kira} onUbah={(n) => aksi.isi('kas', n)} />
          </div>
          <Tanggal id="gaji" nama="Gajian tiap tanggal" jadwal={jadwal} />
          <Tanggal id="tempat" nama="Bayar sewa tanggal" jadwal={jadwal} />
          <Tanggal id="cicilan" nama="Cicilan tanggal" jadwal={jadwal} />
        </div>
      </div>
      {k && kini && <GrafikTahan k={k} kas={angka.kas} kini={kini} />}
    </div>
  )
}

function Tanggal({ id, nama, jadwal }: { id: keyof Jadwal; nama: string; jadwal: Jadwal }) {
  return (
    <div>
      <label htmlFor={`tgl-${id}`}>{nama}</label>
      <select id={`tgl-${id}`} value={jadwal[id]} onChange={(e) => aksi.jadwalkan({ [id]: Number(e.target.value) })}>
        {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </div>
  )
}

/** Tiap garis adalah sebagian kas. Garis berhenti di hari uangnya terpakai. */
function GrafikTahan({ k, kas, kini }: { k: Ketahanan; kas: number; kini: Date }) {
  const wadah = useRef<HTMLDivElement>(null)
  const lebar = useUkuran(wadah)?.lebar ?? 0
  const [tunjuk, setTunjuk] = useState<number | null>(null)
  const satu = nilaiSatuGaris(kas, 64)
  const garis = useMemo(() => umurGaris(k, kas, satu), [k, kas, satu])
  const hari = Math.max(1, k.hari === null ? 90 : k.melewatiBatas ? 365 : k.hari + 1)
  const tinggi = 336
  const [kiri, kanan, atas, bawah] = [0, 12, 26, 44]
  const x = (h: number) => kiri + (Math.min(h, hari) / hari) * (lebar - kiri - kanan)
  const jarak = (tinggi - atas - bawah) / Math.max(1, garis.length)
  const y = (i: number) => atas + (i + 0.5) * jarak
  const dasar = tinggi - bawah + 8

  // Label di anak tangga: kelompok garis yang habis di hari yang sama.
  const anak = useMemo(() => {
    const hasil: { hari: number; id: Peristiwa['id']; dari: number; sampai: number }[] = []
    garis.forEach((g, i) => {
      if (!g.id || g.id === 'pribadi') return
      const akhir = hasil[hasil.length - 1]
      if (akhir && akhir.hari === g.hari && akhir.id === g.id) akhir.sampai = i
      else hasil.push({ hari: g.hari, id: g.id, dari: i, sampai: i })
    })
    return hasil.filter((a) => (a.sampai - a.dari + 1) * jarak >= 15).slice(0, 7)
  }, [garis, jarak])

  // Tanda tanggal 1 tiap bulan; dijarangkan kalau terlalu rapat.
  const bulan: { h: number; t: string }[] = []
  for (let d = new Date(kini.getFullYear(), kini.getMonth() + 1, 1); ; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const h = Math.round((d.getTime() - new Date(kini.getFullYear(), kini.getMonth(), kini.getDate()).getTime()) / 864e5)
    if (h > hari || bulan.length > 24) break
    bulan.push({ h, t: `1 ${BULAN[d.getMonth()].slice(0, 3)}` })
  }
  const langkah = Math.max(1, Math.ceil((bulan.length * 58) / Math.max(1, lebar)))
  const saldo = (h: number) => k.peristiwa.reduce((s, p) => (p.hari <= h && p.saldo >= 0 ? p.saldo : s), kas)

  return (
    <figure className="grafik-tahan">
      <div
        ref={wadah}
        className="bidang-tahan"
        style={{ height: tinggi }}
        onPointerMove={(e) => setTunjuk(Math.max(0, Math.min(hari, Math.round(((e.clientX - e.currentTarget.getBoundingClientRect().left - kiri) / Math.max(1, lebar - kiri - kanan)) * hari))))}
        onPointerLeave={() => setTunjuk(null)}
      >
        {lebar > 0 && (
          <svg viewBox={`0 0 ${lebar} ${tinggi}`} width={lebar} height={tinggi} role="img" aria-label={`Kas ${rupiah(kas)} berkurang sampai habis dalam ${k.hari ?? 0} hari`}>
            {bulan.filter((_, i) => i % langkah === 0).map((b) => (
              <g key={b.h}>
                <line x1={x(b.h)} x2={x(b.h)} y1={atas} y2={dasar} className="tanda-bulan" />
                <text x={x(b.h)} y={dasar + 20} textAnchor={x(b.h) > lebar - 30 ? 'end' : 'middle'}>{b.t}</text>
              </g>
            ))}
            <g className="garis-kas" strokeWidth={Math.max(1, Math.min(2.4, jarak * 0.52))}>
              {garis.map((g, i) => (
                <line key={i} x1={kiri} x2={x(g.hari)} y1={y(i)} y2={y(i)} stroke={`var(--${g.id ? kelompokDari(g.id) : 'anda'})`} />
              ))}
            </g>
            {anak.map((a) => {
              const px = x(a.hari)
              const py = (y(a.dari) + y(a.sampai)) / 2 + 5
              const penuh = `${SEBAB[a.id][0].toUpperCase()}${SEBAB[a.id].slice(1)}, ${tanggalSingkat(tambahHari(kini, a.hari))}`
              const muat = lebar - px > penuh.length * 8 + 16
              return <text key={`${a.hari}${a.id}`} className="label-anak" x={muat ? px + 10 : px} y={muat ? py : y(a.dari) - 9} textAnchor={muat ? 'start' : 'end'}>{penuh}</text>
            })}
            <text x={kiri} y={dasar + 20} className="kini">Hari ini</text>
            {tunjuk !== null && <line x1={x(tunjuk)} x2={x(tunjuk)} y1={atas - 8} y2={dasar} className="silang" />}
          </svg>
        )}
      </div>
      <figcaption>
        {tunjuk !== null && tunjuk > 0
          ? <><b>{tanggal(tambahHari(kini, tunjuk))}</b>, {tunjuk} hari lagi: kas {rupiah(Math.max(0, saldo(tunjuk)))}.</>
          : <>Satu garis = {rupiah(satu)} kas. Garis berhenti di hari uangnya terpakai.</>}
      </figcaption>
      <details className="rinci">
        <summary>Lihat urutan tagihannya</summary>
        <table>
          <thead><tr><th>Tanggal</th><th>Untuk</th><th>Dibayar</th><th>Kas setelahnya</th></tr></thead>
          <tbody>
            {k.peristiwa.filter((p) => p.id !== 'pribadi' || p.saldo < 0).slice(0, 14).map((p) => (
              <tr key={`${p.hari}${p.id}`}>
                <td>{tanggalSingkat(p.tanggal)}</td>
                <td>{posDari(p.id)!.nama}</td>
                <td>{rupiahSingkat(p.jumlah)}</td>
                <td>{p.saldo < 0 ? `kurang ${rupiahSingkat(-p.saldo)}` : rupiahSingkat(p.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>Ambilan pribadi dihitung harian. Belanja bahan tidak dihitung karena tidak ada penjualan.</p>
      </details>
    </figure>
  )
}
