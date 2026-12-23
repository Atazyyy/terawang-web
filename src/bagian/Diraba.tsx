import { nilaiSatuGaris } from '../aliran/tata.ts'
import { impasPembeli, satuPersen, sisa, terapkan, type Coba, type IdTuas } from '../hitung/hitung.ts'
import { rupiah } from '../hitung/rupiah.ts'
import Gerigi from '../komponen/Gerigi.tsx'
import Geser from '../komponen/Geser.tsx'
import { aksi, useToko } from '../lib/toko.ts'

const PENGGESER: { id: keyof Coba; nama: string; min: number; maks: number }[] = [
  { id: 'harga', nama: 'Harga jual', min: -20, maks: 20 },
  { id: 'pembeli', nama: 'Jumlah pembeli', min: -40, maks: 40 },
  { id: 'bahan', nama: 'Harga bahan & barang', min: -20, maks: 20 },
  { id: 'tetap', nama: 'Gaji, sewa & iklan', min: -20, maks: 20 },
  { id: 'tagih', nama: 'Piutang yang ditagih', min: 0, maks: 100 },
]
const KALIMAT: Record<IdTuas, string> = {
  harga: 'Harga jual naik 1%',
  pembeli: 'Pembeli bertambah 1%',
  bahan: 'Bahan dan barang 1% lebih hemat',
  tetap: 'Gaji, sewa, dan iklan 1% lebih hemat',
  potongan: 'Potongan dan ongkir 1% lebih kecil',
  piutang: '1% piutang tertagih',
  pribadi: 'Ambilan pribadi berkurang 1%',
}
const tanda = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}%`

export default function Diraba() {
  const angka = useToko((k) => k.angka)
  const coba = useToko((k) => k.coba)
  const tuas = satuPersen(angka)
  const lama = sisa(angka)
  const baru = sisa(terapkan(angka, coba))
  const beda = baru - lama
  const berubah = Object.values(coba).some((x) => x !== 0)
  const satuTuas = nilaiSatuGaris(tuas[0]?.tambah ?? 0, 40)
  const satuHasil = nilaiSatuGaris(Math.max(Math.abs(lama), Math.abs(baru)), 40)

  return (
    <section id="diraba" className="bagian diraba" aria-labelledby="judul-diraba">
      <div className="raba-peringkat">
        <h2 id="judul-diraba">Diraba: satu persen mana yang paling terasa?</h2>
        {tuas[0] && (
          <p className="isi-besar">
            {KALIMAT[tuas[0].id]} menambah {rupiah(tuas[0].tambah)} sebulan
            {lama > 0 ? `. Sisa Anda ikut naik ${Math.max(1, Math.round((tuas[0].tambah / lama) * 100))}%.` : ' dan mengurangi yang harus Anda tambal.'}
          </p>
        )}
        <ol className="tuas">
          {tuas.map((t) => (
            <li key={t.id}>
              <span className="nama">{t.nama}</span>
              <span className="nilai">+{rupiah(t.tambah)}</span>
              <Gerigi n={Math.max(1, t.tambah / satuTuas)} />
            </li>
          ))}
        </ol>
        <p className="catatan">Tiap baris diubah 1% saja, yang lain tetap. Satu garis = {rupiah(satuTuas)}.</p>
      </div>

      <div className="raba-coba">
        <h3>Coba sebelum benar-benar dilakukan</h3>
        <div className="hasil-coba" aria-live="polite">
          <div>
            <span>Sisa sekarang</span>
            <b>{lama < 0 ? `tekor ${rupiah(-lama)}` : rupiah(lama)}</b>
            <Gerigi n={Math.abs(lama) / satuHasil} hampa={lama < 0} />
          </div>
          <div className="nanti">
            <span>{berubah ? 'Jadinya, per bulan' : 'Jadinya sama. Geser salah satu di bawah'}</span>
            <b>{baru < -500 ? `tekor ${rupiah(-baru)}` : rupiah(Math.max(0, baru))}</b>
            <Gerigi n={Math.abs(baru) / satuHasil} hampa={baru < 0} />
          </div>
        </div>
        <div className="penggeser">
          {PENGGESER.filter((p) => p.id !== 'tagih' || angka.piutang > 0).map((p) => (
            <div key={p.id} className="baris-geser">
              <label htmlFor={`coba-${p.id}`}>{p.nama}</label>
              <output htmlFor={`coba-${p.id}`}>{p.id === 'tagih' ? `${coba.tagih}%` : tanda(coba[p.id])}</output>
              <Geser id={`coba-${p.id}`} label={p.nama} nilai={coba[p.id]} min={p.min} maks={p.maks} langkah={p.id === 'tagih' ? 5 : 1} teksNilai={tanda(coba[p.id])} onUbah={(n) => aksi.coba({ [p.id]: n })} />
            </div>
          ))}
        </div>
        <p className="impas">{kalimatImpas(coba, beda, berubah, impasPembeli(angka, coba.harga || 5, coba.bahan))}</p>
        <button type="button" className="tombol" disabled={!berubah} onClick={aksi.cobaNol}>Kembalikan ke semula</button>
      </div>
    </section>
  )
}

function kalimatImpas(coba: Coba, beda: number, berubah: boolean, impas: number | null): string {
  const h = coba.harga
  const setahun = berubah && Math.abs(beda) > 500 ? `Dalam setahun bedanya ${rupiah(Math.abs(beda) * 12)}. ` : ''
  if (impas === null) return `${setahun}Dengan harga itu tiap penjualan malah rugi, jadi pembeli sebanyak apa pun tidak menutupnya.`
  const orang = Math.abs(impas * 100)
  const tulis = orang < 1 ? 'kurang dari 1' : String(h < 0 ? Math.ceil(orang) : Math.floor(orang))
  if (h < 0) return `${setahun}Diskon ${-h}% perlu tambahan ${tulis} pembeli untuk setiap 100 pembeli, baru hasilnya sama seperti sebelum diskon.`
  if (h > 0) return `${setahun}Dengan harga naik ${h}%, Anda boleh kehilangan ${tulis} dari 100 pembeli dan hasilnya masih sama.`
  return `${setahun}Bayangkan harga naik 5%: Anda boleh kehilangan ${tulis} dari 100 pembeli dan hasilnya masih sama.`
}
