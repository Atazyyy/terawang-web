import type { SVGProps } from 'react'

const dasar = { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

/** Lambang: dua sisi yang saling mengisi kalau diterawang, seperti gambar saling isi di uang kertas. */
export function Lambang({ ukuran = 30 }: { ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 28 28" fill="currentColor" aria-hidden="true" className="lambang">
      <path d="M14 0.45H10.48A14 14 0 0 0 4.68 3.55H14ZM14 8.45H1.15A14 14 0 0 0 0.22 11.55H14ZM14 16.45H0.22A14 14 0 0 0 1.15 19.55H14ZM14 24.45H4.68A14 14 0 0 0 10.48 27.55H14ZM14 4.45H24.24A14 14 0 0 1 26.43 7.55H14ZM14 12.45H27.91A14 14 0 0 1 27.91 15.55H14ZM14 20.45H26.43A14 14 0 0 1 24.24 23.55H14Z" />
      <path className="belakang" d="M14 4.45H3.76A14 14 0 0 0 1.57 7.55H14ZM14 12.45H0.09A14 14 0 0 0 0.09 15.55H14ZM14 20.45H1.57A14 14 0 0 0 3.76 23.55H14ZM14 0.45H17.52A14 14 0 0 1 23.32 3.55H14ZM14 8.45H26.85A14 14 0 0 1 27.78 11.55H14ZM14 16.45H27.78A14 14 0 0 1 26.85 19.55H14ZM14 24.45H23.32A14 14 0 0 1 17.52 27.55H14Z" />
    </svg>
  )
}
export const IkonLampu = (p: SVGProps<SVGSVGElement>) => (
  <svg {...dasar} {...p}><path d="M6.5 3.5h7l1.5 6H5l1.5-6ZM8.5 9.5v7M11.5 9.5v7M7 16.5h6M3 13l-1 2M17 13l1 2" /></svg>
)
export const IkonBerkas = (p: SVGProps<SVGSVGElement>) => (
  <svg {...dasar} {...p}><path d="M11.5 2.5H5.6c-.6 0-1.1.5-1.1 1.1v12.8c0 .6.5 1.1 1.1 1.1h8.8c.6 0 1.1-.5 1.1-1.1V6.5l-4-4ZM11.5 2.5v4h4M7.5 10h5M7.5 13h5" /></svg>
)
export const IkonTutup = (p: SVGProps<SVGSVGElement>) => (<svg {...dasar} {...p}><path d="m5 5 10 10M15 5 5 15" /></svg>)
export const IkonCetak = (p: SVGProps<SVGSVGElement>) => (
  <svg {...dasar} {...p}><path d="M6 7V2.8h8V7M6 14H4c-.7 0-1.2-.5-1.2-1.2V8.2C2.800 7.500 3.300 7 4 7h12c.7 0 1.2.5 1.2 1.200v4.600c0 .7-.5 1.200-1.200 1.200h-2M6 11.500h8v5.700H6v-5.700Z" /></svg>
)
export const IkonTautan = (p: SVGProps<SVGSVGElement>) => (
  <svg {...dasar} {...p}><path d="M8.300 11.700a3.300 3.300 0 0 0 4.700 0l2.700-2.700a3.300 3.300 0 0 0-4.700-4.700l-.9.9M11.700 8.300a3.300 3.300 0 0 0-4.700 0l-2.700 2.700a3.300 3.300 0 0 0 4.700 4.700l.9-.9" /></svg>
)
export const IkonPesan = (p: SVGProps<SVGSVGElement>) => (
  <svg {...dasar} {...p}><path d="M10 2.800a7.200 7.200 0 0 0-6.200 10.800l-1 3.600 3.700-1A7.200 7.200 0 1 0 10 2.800Z" /><path d="M7 8.500h6M7 11.300h4" /></svg>
)
export const IkonPanah = (p: SVGProps<SVGSVGElement>) => (<svg {...dasar} {...p}><path d="M4 10h12M11 5l5 5-5 5" /></svg>)
