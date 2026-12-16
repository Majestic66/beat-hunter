import React, { useEffect, useState } from 'react'
import { Game, restore } from './engine'
export const saveKey = 'beat-hunter.career.v2'
let opening: Promise<IDBDatabase> | undefined
function db() {
  return (opening ??= new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open('beat-hunter-backups', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('careers')
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  }))
}
type Copy = { state: Game; time: number; reason: string }
export async function protect(g: Game, reason: string) {
  const store = await db()
  const transaction = store.transaction('careers', 'readwrite')
  const saved: Copy = { state: g, time: Date.now(), reason }
  transaction
    .objectStore('careers')
    .put(saved, reason === 'Fin de journée' ? g.day % 3 : reason === 'Avant remplacement' ? 3 : 4)
  return new Promise<void>((ok, fail) => {
    transaction.oncomplete = () => ok()
    transaction.onabort = () => fail(transaction.error)
  })
}
async function copies() {
  const store = await db()
  const req = store.transaction('careers').objectStore('careers').getAll()
  return new Promise<Copy[]>((ok, fail) => {
    req.onsuccess = () => ok(req.result.sort((a, b) => b.time - a.time))
    req.onerror = () => fail(req.error)
  })
}
export async function recover(): Promise<{ notice: string; game?: Game }> {
  const empty = { notice: '' }

  try {
    const current = localStorage.getItem(saveKey)
    const pending = localStorage.getItem('bh.backupPending')
    if (current && !pending) {
      try {
        restore(JSON.parse(current))
        return empty
      } catch {}
    }
    for (const copy of await copies()) {
      try {
        const next = restore(copy.state)
        if (current && !pending)
          try {
            localStorage.setItem('bh.unreadable', current)
          } catch {}
        const notice = 'Sauvegarde récupérée · ' + next.label + ' · J' + next.day
        try {
          localStorage.setItem(saveKey, JSON.stringify(next))
          localStorage.removeItem('bh.backupPending')
        } catch {
          return { notice: notice + ' · Stockage saturé. Exporte ta partie.', game: next }
        }
        return { notice, game: next }
      } catch {}
    }
    return { notice: current ? 'Récupération impossible. Vérifie ta carrière dans Sauvegardes.' : '' }
  } catch {
    return { notice: 'Copies locales indisponibles. Pense à exporter ta carrière.' }
  }
}
export function Recovery({ load }: { load: (g: Game) => void }) {
  const [rows, set] = useState<Copy[]>([]),
    [info, msg] = useState(''),
    [progress, show] = useState('Préparation…'),
    [busy, B] = useState(false)
  function offline(download: boolean) {
    if (!('serviceWorker' in navigator)) {
      show('Mode hors connexion indisponible.')
      return
    }
    if (download) B(true)
    const channel = new MessageChannel()
    const timeout = setTimeout(
      () => {
        show('Hors connexion indisponible. Réessaie en ligne.')
        B(false)
        channel.port1.close()
      },
      download ? 180000 : 7000,
    )
    channel.port1.onmessage = (e) => {
      const m = e.data
      if (m.done || m.error) {
        clearTimeout(timeout)
        B(false)
        channel.port1.close()
      }
      show(
        m.error
          ? 'Téléchargement interrompu. Relance pour terminer.'
          : m.count === m.total
            ? 'Jeu et portraits disponibles hors connexion.'
            : m.done
              ? 'Jeu prêt · images chargées à la demande.'
              : m.count + ' / ' + m.total + ' images',
      )
    }
    navigator.serviceWorker.ready
      .then((r) => r.active?.postMessage(download ? 'download' : 'check', [channel.port2]))
      .catch(() => B(false))
  }
  useEffect(() => {
    copies()
      .then(set)
      .catch(() => msg('Copies locales indisponibles. Exporte ta partie.'))
    if (location.protocol !== 'file:') offline(false)
  }, [])
  return (
    <div className="split">
      <section className="panel bureau">
        <h3>Récupération</h3>
        <p>Trois fins de journée et une copie avant remplacement, sur cet appareil. {info}</p>
        {rows.map((r, i) => (
          <div className="hitRow" key={i}>
            <div>
              {r.state.label} · J{r.state.day}
              <p>
                {r.reason} · {new Date(r.time).toLocaleDateString('fr-FR')}
              </p>
            </div>
            <button className="link" onClick={() => load(r.state)}>
              Restaurer
            </button>
          </div>
        ))}
      </section>
      <section className="panel bureau">
        <h3>Jouer hors connexion</h3>
        {location.protocol === 'file:' ? (
          <p>
            Cette copie inclut les portraits et les scènes. Pour garder ta carrière si tu déplaces le dossier,
            exporte-la avant de le déplacer.
          </p>
        ) : (
          <>
            <p role="status">{progress}</p>
            <button className="secondary full" disabled={busy} onClick={() => offline(true)}>
              Télécharger les visuels · 17 Mo
            </button>
            <p>
              Pour installer le jeu, utilise le menu de ton navigateur. Sur iPhone, ouvre Partager puis Sur
              l’écran d’accueil. Exporte ta carrière avant de changer de navigateur.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
