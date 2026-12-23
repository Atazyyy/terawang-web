import { useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Kanvas from '../aliran/Kanvas.tsx'
import { susunPenuh, type IdCabang } from '../aliran/susun.ts'
import { cabangDi, hitungTata, jarakMuat, type MasukanCabang, type OpsiTata } from '../aliran/tata.ts'
import { JENIS, POS, posDari, type IdPos, type Pos } from '../hitung/angka.ts'
import { sisa } from '../hitung/hitung.ts'
import { persen, rupiah, rupiahPenuh, rupiahSingkat } from '../hitung/rupiah.ts'
import Geser from '../komponen/Geser.tsx'
import { IkonBerkas } from '../komponen/ikon.tsx'
import InputRupiah from '../komponen/InputRupiah.tsx'
import { kelompokDari, WARNA } from '../lib/palet.ts'
import { adaIsian, aksi, suasanaDari, useToko } from '../lib/toko.ts'
import { useUkuran } from '../lib/ukuran.ts'

/** Sama dengan batas @media di dilihat.css. */
const LEBAR_DATAR = 1240
const jepit = (a: number, x: number, b: number) => Math.min(b, Math.max(a, x))

/** Pada jarak √2 piksel layar, garis miring 45° beradu dengan kisi piksel dan timbul pola silang. Jarak itu dihindari. */
function hindariSilang(jarak: number) {
  const dpr = Math.min(devicePixelRatio || 1, 2)
  return Math.abs(jarak * dpr - Math.SQRT2) < 0.1 ? (Math.SQRT2 - 0.1) / dpr : jarak
}

/** Ukuran gambar menyesuaikan ruang: mendatar di layar lebar, tegak di HP. */
function opsiTata({ lebar, layar, jendela }: { lebar: number; layar: number; jendela: number }, cabang: MasukanCabang[], n: number): OpsiTata {
  if (jendela >= LEBAR_DATAR) {
    const rapat = lebar < 1400
    const pendek = layar < 700
    const [padAwal, padAkhir, sela] = rapat ? [158, 80, 8] : [200, 132, 8]
    const v0 = pendek ? 28 : 34
    // Setinggi sisa layar setelah judul, label, dan tombol, tetapi tidak sampai menghimpit label kolom lain.
    const penuh = jepit(0.9, jepit(140, layar - (pendek ? 468 : 484), 350) / Math.max(1, n), 2.5)
    const jarak = hindariSilang(jarakMuat(cabang, lebar - padAwal - padAkhir - POS.length * sela, rapat ? 78 : 84, penuh, 0.9))
    return { tegak: false, panjang: lebar, padAwal, padAkhir, lebarMin: 116, sela, v0, vAkhir: v0 + n * jarak + 44, rMin: 18, jarak }
  }
  const batang = lebar < 560 ? lebar * 0.4 : jepit(200, lebar * 0.36, 330)
  const jarak = hindariSilang(jepit(0.55, batang / Math.max(1, n), 1.7))
  return { tegak: true, panjang: 0, padAwal: 96, padAkhir: 104, lebarMin: 86, sela: 10, v0: 18, vAkhir: 18 + n * jarak + 24, rMin: 12, jarak }
}

export default function Dilihat({ onImpor }: { onImpor: () => void }) {
  const angka = useToko((k) => k.angka)
  const satu = useToko((k) => k.satu)
  const sorot = useToko((k) => k.sorot)
  const suasana = useToko(suasanaDari)
  const wadah = useRef<HTMLDivElement>(null)
  const omzet = useRef<HTMLInputElement>(null)
  const ukuran = useUkuran(wadah)

  const susunan = useMemo(() => susunPenuh(angka, satu), [angka, satu])
  const tata = useMemo(() => {
    if (!ukuran) return null
    return hitungTata(susunan.cabang, opsiTata(ukuran, susunan.cabang, susunan.total))
  }, [susunan, ukuran])
  const warna = useMemo(() => susunan.cabang.map((c) => WARNA[suasana][kelompokDari(c.id)]), [susunan, suasana])

  const s = sisa(angka)
  const masuk = `${rupiah(angka.omzet)} masuk.`
  const akhir = s < -500 ? `Kurang ${rupiah(-s)}.` : s < 500 ? 'Tidak ada sisa.' : `${rupiah(s)} tersisa.`
  const datar = !!tata && !tata.tegak

  const tunjuk = (e: PointerEvent<HTMLDivElement>) => {
    if (!tata) return
    const k = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - k.left
    const y = e.clientY - k.top
    const i = tata.tegak ? cabangDi(tata, y, x) : cabangDi(tata, x, y)
    aksi.sorot(i < 0 ? null : susunan.cabang[i].id)
  }

  return (
    <section id="dilihat" className="dilihat" aria-labelledby="judul-dilihat">
      <h1 id="judul-dilihat" className="judul-utama" style={{ '--huruf': masuk.length + akhir.length, '--panjang': Math.max(masuk.length, akhir.length) } as CSSProperties}>
        <span>{masuk}</span> <span className={s < -500 ? 'kurang' : ''}>{akhir}</span>
      </h1>
      <p className="pengantar">Cek uang usaha seperti mengecek uang asli: dilihat, diraba, diterawang.</p>

      <div className="panggung">
      <div ref={wadah} className={`aliran ${tata ? (datar ? 'datar' : 'tegak') : 'belum'}`} style={tata ? ({ '--akhir': `${tata.vAkhir}px`, height: tata.tegak ? tata.panjang : undefined } as CSSProperties) : undefined}>
        {tata && ukuran && (
          <>
            <div
              className="bidang"
              style={tata.tegak ? { width: tata.vAkhir, height: tata.panjang } : { height: tata.vAkhir }}
              onPointerMove={tunjuk}
              onPointerDown={tunjuk}
              onPointerLeave={(e) => e.pointerType === 'mouse' && aksi.sorot(null)}
            >
              <Kanvas
                tata={tata}
                lebar={tata.tegak ? tata.vAkhir : ukuran.lebar}
                tinggi={tata.tegak ? tata.panjang : tata.vAkhir}
                warna={warna}
                suasana={suasana}
                sorot={sorot ? susunan.cabang.findIndex((c) => c.id === sorot) : -1}
              />
            </div>
            <div className="kolom-kolom">
              <div className="sumber">
                <label htmlFor="isi-omzet">Omzet sebulan</label>
                <IsianAngka id="omzet" label="Omzet sebulan" lanjut="isi-bahan" ref={omzet} />
              </div>
              {tata.kolom.slice(0, -1).map((k) => (
                <Kolom key={k.id} pos={posDari(k.id)!} gaya={tata.tegak ? { top: k.awal, minHeight: k.lebar } : { left: k.awal, width: k.lebar }} />
              ))}
              <div className="muara" style={tata.tegak ? { top: tata.panjang - tata.padAkhir } : undefined}>
                <strong>{akhir.replace(/\.$/, '')}</strong>
                <span>{s < -500 ? 'Garis yang naik dari bawah adalah uang yang harus Anda tambal.' : 'di kas usaha, dari seluruh omzet sebulan'}</span>
              </div>
            </div>
          </>
        )}
      </div>

      <Keterangan sorot={sorot} akhir={akhir} />
      </div>
      <Tindakan onImpor={onImpor} onIsi={() => omzet.current?.focus()} />
    </section>
  )
}

function IsianAngka({ id, label, lanjut, ref }: { id: 'omzet' | IdPos; label: string; lanjut?: string; ref?: React.Ref<HTMLInputElement> }) {
  const nilai = useToko((k) => k.angka[id])
  const kira = useToko((k) => adaIsian(k) && !k.diisi[id])
  return (
    <InputRupiah
      id={`isi-${id}`} label={`${label}, rupiah per bulan`} nilai={nilai} kira={kira} lanjut={lanjut} ref={ref}
      onUbah={(n) => aksi.isi(id, n)}
      onFocus={() => aksi.sorot(id === 'omzet' ? null : id)}
      onBlur={() => aksi.sorot(null)}
    />
  )
}

function Kolom({ pos, gaya }: { pos: Pos; gaya: CSSProperties }) {
  const nilai = useToko((k) => k.angka[pos.id])
  const omzet = useToko((k) => k.angka.omzet)
  const satu = useToko((k) => k.satu)
  const tersorot = useToko((k) => k.sorot === pos.id)
  const n = satu > 0 ? Math.round(nilai / satu) : 0
  const berikut = POS[POS.indexOf(pos) + 1]
  return (
    <div
      className={`kolom ${tersorot ? 'tersorot' : ''}`}
      style={{ ...gaya, '--warna': `var(--${pos.kelompok})` } as CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && aksi.sorot(pos.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && aksi.sorot(null)}
    >
      <label htmlFor={`isi-${pos.id}`}>{pos.nama}</label>
      <IsianAngka id={pos.id} label={pos.nama} lanjut={berikut && `isi-${berikut.id}`} />
      <Geser
        label={`Geser ${pos.nama}`} nilai={n} min={0} maks={Math.max(n, 1, Math.ceil((pos.maks * omzet) / (satu || 1)))} teksNilai={rupiahSingkat(nilai)}
        onUbah={(x) => aksi.isi(pos.id, x * satu)}
        onFocus={() => aksi.sorot(pos.id)}
        onBlur={() => aksi.sorot(null)}
      />
    </div>
  )
}

/** Satu baris tetap: menerangkan cabang yang sedang ditunjuk, atau cara membaca gambarnya. */
function Keterangan({ sorot, akhir }: { sorot: IdCabang | null; akhir: string }) {
  const angka = useToko((k) => k.angka)
  const satu = useToko((k) => k.satu)
  const p = sorot && posDari(sorot)
  const nilai = p ? angka[p.id] : sisa(angka)
  return (
    <p className="keterangan">
      <strong className="hasil">{akhir.replace(/\.$/, '')}</strong>
      {sorot ? (
        <>
          <i style={{ background: `var(--${kelompokDari(sorot)})` }} />
          <b>{p ? p.nama : 'Tersisa'}</b> {rupiahPenuh(nilai)}, {angka.omzet > 0 ? persen(Math.max(0, nilai) / angka.omzet) : '0%'} dari omzet.{' '}
          <span>{p ? `Isinya ${p.ket}.` : 'Ini yang bisa ditabung atau dipakai membesarkan usaha.'}</span>
        </>
      ) : (
        <>
          <i className="contoh-garis" />
          <b>Satu garis = {rupiah(satu)}.</b> <span>Geser atau ketik angkanya, garisnya ikut pindah.</span>
        </>
      )}
    </p>
  )
}

function Tindakan({ onImpor, onIsi }: { onImpor: () => void; onIsi: () => void }) {
  const jenis = useToko((k) => k.jenis)
  const milik = useToko(adaIsian)
  const kiriman = useToko((k) => k.dariTautan)
  const [yakin, setYakin] = useState(false)
  return (
    <div className="tindakan">
      <div className="tombol-tombol">
        <button type="button" className="tombol utama" onClick={onIsi}>{milik ? 'Lanjut isi angka' : 'Isi angka saya'}</button>
        <button type="button" className="tombol" onClick={onImpor}><IkonBerkas /><span>Baca mutasi<span className="lega"> rekening</span></span></button>
      </div>
      {kiriman ? (
        <p className="milik">Silakan digeser-geser. Angka Anda sendiri tidak tersentuh.</p>
      ) : milik ? (
        <p className="milik">
          {yakin ? (
            <>
              Hapus angka Anda dan kembali ke contoh?
              <button type="button" className="tautan" onClick={() => { aksi.pilihJenis(jenis); setYakin(false) }}>Ya, hapus</button>
              <button type="button" className="tautan" onClick={() => setYakin(false)}>Batal</button>
            </>
          ) : (
            <>
              Angka Anda tersimpan di perangkat ini saja. Tanda ± berarti masih perkiraan.
              <button type="button" className="tautan" onClick={() => setYakin(true)}>Mulai lagi</button>
            </>
          )}
        </p>
      ) : (
        <fieldset className="contoh-usaha">
          <legend>Angka contoh</legend>
          {JENIS.map((j) => (
            <label key={j.id}>
              <input type="radio" name="jenis" checked={j.id === jenis} onChange={() => aksi.pilihJenis(j.id)} />
              <span>{j.nama}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
