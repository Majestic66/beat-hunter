/// <reference types="vite/client" />
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { recover } from './recovery'
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
const root = ReactDOM.createRoot(document.getElementById('root')!)
void recover().then(({ notice, game }) =>
  root.render(
    <React.StrictMode>
      <App recovered={game} recoveryNotice={notice} />
    </React.StrictMode>,
  ),
)
