import { useEffect, useState } from 'react'
import { chargerDashboard, cacheLecture, cacheEcriture, cleMemorisee, type Dashboard, type Entreprise } from '../lib/api'
import logo from '../assets/factspeed-logo.png'

export default function ProfilScreen({ onDeconnexion }: { onDeconnexion: () => void }) {
  const [data, setData] = useState<Dashboard | null>(() => cacheLecture())
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    chargerDashboard()
      .then((d) => { setData(d); cacheEcriture(d) })
      .catch(() => { /* cache affiché */ })
  }, [])

  const e: Partial<Entreprise> = data?.entreprise || {}
  const lignes: Array<[string, string]> = [
    ['Raison sociale', e.name || '—'],
    ['Forme juridique', e.legalForm || '—'],
    ['Téléphone', e.phone || '—'],
    ['Email', e.email || '—'],
    ['Adresse', e.address || '—'],
    ['Ville / Wilaya', [e.city, e.wilaya].filter(Boolean).join(' — ') || '—'],
    ['NIF', e.nif || '—'],
    ['RC', e.rc || '—'],
  ]

  return (
    <div className="pad">
      <div className="card" style={{ textAlign: 'center' }}>
        <img src={logo} alt="" style={{ width: 56, height: 56, borderRadius: 14, margin: '0 auto 8px' }} />
        <div style={{ fontWeight: 800, fontSize: 16 }}>{e.name || 'FactSpeed'}</div>
        <div className="muted" style={{ fontSize: 12 }}>{e.legalForm || 'Profil de l entreprise'}</div>
        {data?.updated_at && (
          <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
            Dernière synchronisation : {new Date(data.updated_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
          </div>
        )}
      </div>

      <div className="card">
        <h3>Profil de l entreprise</h3>
        {lignes.map(([l, v]) => (
          <div className="row" key={l}>
            <span className="muted" style={{ fontSize: 12.5 }}>{l}</span>
            <span style={{ fontWeight: 600, textAlign: 'right', minWidth: 0, overflowWrap: 'anywhere' }}>{v}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>Licence de cet appareil</h3>
        <div className="row">
          <span className="muted" style={{ fontSize: 12.5 }}>Clé</span>
          <span style={{ fontFamily: 'Consolas, monospace', fontSize: 12, wordBreak: 'break-all', textAlign: 'right' }}>{cleMemorisee() || '—'}</span>
        </div>
        <p className="muted" style={{ fontSize: 11.5, marginBottom: 10 }}>
          Utilisez la MÊME clé que dans le logiciel de bureau (🔑 Licence) — le mobile
          affiche les données synchronisées depuis votre PC.
        </p>
        {!confirm && (
          <button className="btn" style={{ width: '100%', color: 'var(--danger)', fontWeight: 700 }} onClick={() => setConfirm(true)}>
            Se déconnecter de cette appareil
          </button>
        )}
        {confirm && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => setConfirm(false)}>Annuler</button>
            <button className="btn" style={{ flex: 1, color: 'var(--danger)', fontWeight: 700 }} onClick={() => {
              try { localStorage.removeItem('fs-cle') } catch { /* ok */ }
              onDeconnexion()
            }}>Confirmer la déconnexion</button>
          </div>
        )}
      </div>

      <p style={{ fontSize: 11, color: 'var(--muted)', textAlign: 'center' }}>
        © 2026 FactSpeed — By Infinity Pubkom · factspeed.com
      </p>
    </div>
  )
}
