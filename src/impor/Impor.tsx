import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { ID_POS, POS, type Angka } from '../hitung/angka.ts'
import { jumlahKeluar } from '../hitung/hitung.ts'
import { rupiah, rupiahSingkat } from '../hitung/rupiah.ts'
import { IkonBerkas, IkonTutup } from '../komponen/ikon.tsx'
import { kelompokDari } from '../lib/palet.ts'
import { tanggal } from '../lib/tanggal.ts'
import { adaIsian, aksi, useToko } from '../lib/toko.ts'
import { mutasiContoh } from './contoh.ts'
import { bacaTeks, uraikanByte, type Kisi } from './csv.ts'
import { kumpulkan, rekap, type Golongan } from './kelompok.ts'
import { bacaMutasi, type GagalMutasi, type HasilMutasi } from './mutasi.ts'

const GAGAL: Record<GagalMutasi | 'pdf' | 'rusak' | 'besar', string> = {
  kosong: 'Berkasnya kosong.',
  kepala: 'Kolom tanggal, keterangan, dan jumlah tidak ketemu. Format tiap bank berbeda, jadi mungkin yang ini belum dikenali. Anda tetap bisa mengisi angkanya sendiri.',
  baris: 'Tabelnya ketemu, tetapi tidak ada transaksi yang bisa dibaca.',
  pdf: 'PDF belum bisa dibaca. Di internet banking biasanya ada pilihan unduh CSV atau Excel, pakai yang itu.',
  rusak: 'Berkas ini tidak bisa dibuka. Coba unduh ulang dari internet banking.',
  besar: 'Berkasnya terlalu besar (lebih dari 15 MB). Unduh mutasi satu bulan saja.',
}
const PILIHAN_KELUAR: Golongan[] = [...ID_POS.filter((p) => p !== 'piutang' && p !== 'stok'), 'abaikan']
const PILIHAN_MASUK: Golongan[] = ['omzet', 'abaikan', 'bahan']
const NAMA: Record<string, string> = { omzet: 'Penjualan', abaikan: 'Abaikan, bukan uang usaha', belum: 'Pilih dulu', ...Object.fromEntries(POS.map((p) => [p.id, p.nama])) }

async function bacaBerkas(f: File): Promise<Kisi> {
  const nama = f.name.toLowerCase()
  if (nama.endsWith('.pdf') || f.type === 'application/pdf') throw new Error('pdf')
  if (f.size > 15e6) throw new Error('besar')
  const isi = await f.arrayBuffer()
  const awal = new Uint8Array(isi.slice(0, 4))
  const excel = (awal[0] === 0x50 && awal[1] === 0x4b) || (awal[0] === 0xd0 && awal[1] === 0xcf)
  if (!excel) {
    const teks = uraikanByte(isi)
    // Sebagian bank memberi nama .xls pada berkas yang sebenarnya halaman HTML.
    if (!/<table|<html/i.test(teks.slice(0, 4000))) return bacaTeks(teks)
  }
  const { read, utils } = await import('xlsx')
  const buku = read(isi, { cellDates: true })
  const lembar = buku.SheetNames.map((n) => utils.sheet_to_json<Kisi[number]>(buku.Sheets[n], { header: 1, defval: null, raw: true }))
  return lembar.sort((a, b) => b.length - a.length)[0] ?? []
}

export default function Impor({ buka, onTutup }: { buka: boolean; onTutup: () => void }) {
  const punyaAngka = useToko(adaIsian)
  const dialog = useRef<HTMLDialogElement>(null)
  const berkas = useRef<HTMLInputElement>(null)
  const [hasil, setHasil] = useState<HasilMutasi | null>(null)
  const [contoh, setContoh] = useState(false)
  const [salah, setSalah] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [seret, setSeret] = useState(false)
  const [pilihan, setPilihan] = useState<Record<string, Golongan>>({})

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (buka && !d.open) {
      d.showModal()
      // Pembaca Excel dimuat sejak dialog dibuka, supaya berkas tetap bisa dibaca walau internetnya lalu dimatikan.
      import('xlsx').catch(() => {})
    }
    if (!buka && d.open) d.close()
  }, [buka])

  const ulang = () => {
    setHasil(null)
    setSalah('')
    setPilihan({})
  }
  const proses = (kisi: Kisi, dariContoh: boolean) => {
    const b = bacaMutasi(kisi)
    if (!b.ok) return setSalah(GAGAL[b.sebab])
    setSalah('')
    setPilihan({})
    setContoh(dariContoh)
    setHasil(b.hasil)
  }
  const terima = async (f?: File) => {
    if (!f) return
    setSibuk(true)
    try {
      proses(await bacaBerkas(f), false)
    } catch (e) {
      setSalah(GAGAL[(e as Error).message as 'pdf'] ?? GAGAL.rusak)
    } finally {
      setSibuk(false)
      if (berkas.current) berkas.current.value = ''
    }
  }
  const jatuh = (e: DragEvent) => {
    e.preventDefault()
    setSeret(false)
    terima(e.dataTransfer.files[0])
  }

  const kumpulan = useMemo(() => (hasil ? kumpulkan(hasil.transaksi, pilihan) : []), [hasil, pilihan])
  const jumlah = useMemo(() => (hasil ? rekap(kumpulan, hasil) : null), [kumpulan, hasil])
  const angka = jumlah && ({ omzet: jumlah.omzet, ...Object.fromEntries(ID_POS.map((i) => [i, jumlah[i]])) } as Omit<Angka, 'kas'>)
  const sisa = angka ? angka.omzet - jumlahKeluar({ ...angka, kas: 0 }) : 0
  // Yang belum jelas ditaruh paling atas; urutannya dikunci supaya baris tidak melompat setelah dipilih.
  const urut = useMemo(() => {
    if (!hasil) return []
    const asal = kumpulkan(hasil.transaksi)
    return [...asal.filter((k) => k.golongan === 'belum'), ...asal.filter((k) => k.golongan !== 'belum')].map((k) => k.kunci)
  }, [hasil])
  const belum = kumpulan.filter((k) => k.golongan === 'belum').length

  const pakai = () => {
    if (!angka) return
    aksi.isiSemua(angka, hasil?.saldoAkhir ?? null, contoh)
    onTutup()
    document.getElementById('atas')?.scrollIntoView()
  }

  return (
    <dialog ref={dialog} className="impor" aria-labelledby="judul-impor" onClose={onTutup} onClick={(e) => e.target === dialog.current && onTutup()}>
      <div className="impor-isi">
        <header>
          <h2 id="judul-impor">{hasil ? 'Cek pengelompokannya' : 'Baca dari mutasi rekening'}</h2>
          <button type="button" className="tutup" onClick={onTutup} aria-label="Tutup"><IkonTutup /></button>
        </header>

        {!hasil ? (
          <div className="impor-pilih">
            <div className={`taruh ${seret ? 'seret' : ''}`} onDragOver={(e) => { e.preventDefault(); setSeret(true) }} onDragLeave={() => setSeret(false)} onDrop={jatuh}>
              <IkonBerkas width={34} height={34} />
              <p>{sibuk ? 'Membaca…' : 'Taruh berkas mutasi sebulan di sini'}</p>
              <button type="button" className="tombol utama" disabled={sibuk} onClick={() => berkas.current?.click()}>Pilih berkas</button>
              <input ref={berkas} type="file" accept=".csv,.txt,.xls,.xlsx,text/csv" className="hanya-pembaca" tabIndex={-1} aria-label="Berkas mutasi rekening" onChange={(e) => terima(e.target.files?.[0])} />
              <small>CSV, XLS, atau XLSX dari internet banking</small>
            </div>
            {salah && <p className="salah" role="alert">{salah}</p>}
            <p>Berkas dibaca di perangkat ini dan tidak dikirim ke mana pun. Matikan internet pun tetap jalan.</p>
            {punyaAngka
              ? <p>Hasilnya baru menggantikan angka yang sudah Anda isi setelah Anda menekan “Pakai angka ini”.</p>
              : <button type="button" className="tautan" onClick={() => proses(bacaTeks(mutasiContoh()), true)}>Belum punya berkasnya? Coba dengan mutasi contoh</button>}
          </div>
        ) : (
          <>
            <p className="impor-info">
              {contoh ? 'Mutasi contoh, ' : ''}{hasil.transaksi.length} transaksi, {hasil.dari && hasil.sampai ? `${tanggal(hasil.dari)} sampai ${tanggal(hasil.sampai)}` : `${hasil.hari} hari`}.{' '}
              {belum > 0 ? <b>{belum} nama belum jelas, tolong pilihkan.</b> : 'Semua sudah dikelompokkan.'}
              {hasil.saldoCocok === false && ' Saldonya tidak cocok dengan jumlah transaksi, jadi mungkin ada baris yang terlewat.'}
            </p>
            <ul className="kumpulan">
              {urut.map((kunci) => {
                const k = kumpulan.find((x) => x.kunci === kunci)
                if (!k) return null
                const daftar = k.arah > 0 ? PILIHAN_MASUK : PILIHAN_KELUAR
                return (
                  <li key={kunci} className={k.golongan === 'belum' ? 'belum' : ''}>
                    <i style={{ background: k.golongan === 'belum' || k.golongan === 'abaikan' ? 'transparent' : k.golongan === 'omzet' ? 'var(--tinta)' : `var(--${kelompokDari(k.golongan)})` }} />
                    <span className="nama">{k.nama.toLowerCase()}<small>{k.banyak > 1 ? `${k.banyak} kali` : 'sekali'}</small></span>
                    <span className="nilai">{k.arah > 0 ? '+' : '−'}{rupiahSingkat(k.jumlah)}</span>
                    <select aria-label={`Kelompok untuk ${k.nama}`} value={k.golongan} onChange={(e) => setPilihan((p) => ({ ...p, [kunci]: e.target.value as Golongan }))}>
                      {k.golongan === 'belum' && <option value="belum">{NAMA.belum}</option>}
                      {(daftar.includes(k.golongan) || k.golongan === 'belum' ? daftar : [k.golongan, ...daftar]).map((g) => <option key={g} value={g}>{NAMA[g]}</option>)}
                    </select>
                  </li>
                )
              })}
            </ul>
            <footer>
              <p>
                <b>{angka && `${rupiah(angka.omzet)} masuk, ${sisa < 0 ? `kurang ${rupiah(-sisa)}` : `${rupiah(sisa)} tersisa`}`}</b>
                {belum > 0 && jumlah ? ` ${rupiah(jumlah.belum)} belum dihitung.` : ' Piutang dan stok tidak terlihat di mutasi, isi sendiri nanti.'}
              </p>
              <div>
                <button type="button" className="tombol" onClick={ulang}>Ganti berkas</button>
                <button type="button" className="tombol utama" onClick={pakai}>Pakai angka ini</button>
              </div>
            </footer>
          </>
        )}
      </div>
    </dialog>
  )
}
