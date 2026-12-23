import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.tsx'

export { SITUS } from './config.ts'
export const render = () => renderToString(<StrictMode><App /></StrictMode>)
