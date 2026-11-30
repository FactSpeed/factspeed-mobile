// BANC D'ESSAI de la mise à jour intégrée — l'application réelle (src/App),
// avec une clé déjà enregistrée, un manifeste simulé et un faux plugin natif.
// Rien de tout cela n'entre dans l'APK (Vite ne construit que index.html).
//
//   npm run harness:maj                                              (serveur, port 5176)
//   node tools/harness-maj/pilote.cjs <dépôt du logiciel bureau> <dossier des captures>
//
// Le pilote a besoin de Playwright et d'Electron, déjà installés dans le
// dépôt du logiciel de bureau (le premier argument) : aucune dépendance
// ajoutée ici.
import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/outfit'
import App from '../../src/App'
import '../../src/styles.css'

const q = new URLSearchParams(location.search)
localStorage.setItem('fs-cle', 'FS-ABCD-1234-EFGH-5678')
localStorage.setItem('fs-licence', JSON.stringify({ plan: 'pro', licensee: 'Banc d’essai', expires_at: null, perpetual: true }))
localStorage.removeItem('fs-cache-dashboard')
localStorage.removeItem('fs-maj-verifie')

const MANIFEST = {
  version: '2.3.0',
  versionCode: 20300,
  apkUrl: 'https://github.com/FactSpeed/factspeed-mobile/releases/download/v2.3.0/FactSpeed-Mobile-2.3.0.apk',
  sha256: 'ab'.repeat(32),
  size: 3731988,
  publishedAt: new Date().toISOString(),
  notes: [
    'L’application se met à jour elle-même : une version plus récente est proposée au démarrage, téléchargée puis installée en un seul geste, réglages conservés.',
    'La clé enregistrée ouvre directement l’application, même hors connexion ; elle n’est effacée que si le serveur la refuse.',
    'La version installée et la recherche de mise à jour sont affichées dans Profil.',
  ],
}

// Réponses du réseau, choisies par l'adresse (?cas=…, ?reseau=off…).
const vraiFetch = window.fetch.bind(window)
window.fetch = (async (input: any, init?: any) => {
  const url = String(input instanceof Request ? input.url : input)
  if (/mobile\/latest|update\.json/.test(url)) {
    if (q.get('reseau') === 'off') throw new TypeError('Failed to fetch')
    if (q.get('manifeste') === 'aucun') return new Response('introuvable', { status: 404 })
    if (q.get('manifeste') === 'invalide') return new Response(JSON.stringify({ version: 'x', apkUrl: 'http://evil.example/a.apk' }), { status: 200 })
    await new Promise((r) => setTimeout(r, 400))
    const versionCode = Number(q.get('versionCode') || 20300)
    return new Response(JSON.stringify({ ...MANIFEST, versionCode }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  if (/license\/verify/.test(url)) {
    return new Response(JSON.stringify({ valid: true, plan: 'pro', client: 'Banc d’essai', expires_at: null }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  return new Response('introuvable', { status: 404 })
}) as typeof fetch
;(window as any).__app = { q: Object.fromEntries(q.entries()) }

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
