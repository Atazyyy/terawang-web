import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.tsx'
import './gaya/dasar.css'
import './gaya/dilihat.css'
import './gaya/bagian.css'
import './gaya/akhir.css'

const akar = document.getElementById('root')!
const isi = <StrictMode><App /></StrictMode>
// Hasil build sudah berisi HTML (prerender); saat pengembangan masih kosong.
if (akar.firstElementChild) hydrateRoot(akar, isi)
else createRoot(akar).render(isi)
