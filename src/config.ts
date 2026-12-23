// Identitas dan kontak di satu tempat. Ganti di sini, bukan di komponen.

export const SITUS = 'https://terawang.atazi.xyz'

/**
 * Nomor WhatsApp AtaziLabs, sama dengan yang tampil di labs.atazi.xyz. Format internasional tanpa + atau spasi.
 * Kosong = tombol konsultasi diarahkan ke formulir brief di situs AtaziLabs.
 */
export const WHATSAPP = '6285156893004'

export const LABS = {
  nama: 'AtaziLabs',
  url: 'https://labs.atazi.xyz',
  brief: 'https://labs.atazi.xyz/#brief',
  solusi: (id: string) => `https://labs.atazi.xyz/solusi/${id}/`,
}

export const tautanKonsultasi = (pesan: string) => (WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pesan)}` : LABS.brief)
export const tautanBagikanWa = (pesan: string) => `https://wa.me/?text=${encodeURIComponent(pesan)}`
