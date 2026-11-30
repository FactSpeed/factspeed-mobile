import { useState } from 'react'
import { BandeauSync, horaire, useDashboard } from '../lib/useDashboard'
import { cleMemorisee, type Entreprise } from '../lib/api'
import { ouvrirLien } from '../lib/ouvrir'
import logo from '../assets/factspeed-logo.png'

export default function ProfilScreen({ onDeconnexion }: { onDeconnexion: () => void }) {
  const { data, demo, horsLigne, err, rafraichir } = useDashboard()
  const [confirm, setConfirm] = useState(false)

  const e: Partial<Entreprise> = data?.entreprise || {}
  const lignes: Array<[string, string]> = [
    ['Raison sociale', e.name],
    ['Forme juridique', e.legalForm],
    ['Téléphone', e.phone],
    ['Email', e.email],
    ['Adresse', e.address],
    ['Ville', e.city],
    ['NIF', e.nif],
    ['RC', e.rc],
  ].map(([l, v]) => [l, v || '—']) as Array<[string, string]>

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <div className="card" style={{ textAlign: 'center' }}>
          <img src={logo} alt="" style={{ width: 56, height: 56, borderRadius: 14, margin: '0 auto 8px', display: 'block' }} />
          <div style={{ fontWeight: 800, fontSize: 16 }}>{e.name || 'Votre entreprise'}</div>
          <div className="muted" style={{ fontSize: 12 }}>
            {data?.updated_at ? `Dernière synchronisation : ${horaire(data.updated_at)}` : 'Pas encore synchronisé'}
          </div>
          <button className="btn sm" style={{ marginTop: 8, color: 'var(--primary)', fontWeight: 600 }} onClick={rafraichir}>↻ Actualiser</button>
        </div>

        <div className="card">
          <h3>Profil de l'entreprise</h3>
          {lignes.map(([l, v]) => (
            <div className="row" key={l}>
              <span className="muted" style={{ fontSize: 12.5 }}>{l}</span>
              <span className="v-droite">{v}</span>
            </div>
          ))}
          <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
            Ce profil vient de votre logiciel de bureau (Paramètres › Entreprise). Pour le modifier,
            passez par le logiciel ou votre espace client sur factspeed.com.
          </p>
        </div>

        <div className="card">
          <h3>Cet appareil</h3>
          <div className="row">
            <span className="muted" style={{ fontSize: 12.5 }}>Clé de licence</span>
            <span className="v-droite mono">{cleMemorisee() || '—'}</span>
          </div>
          {!confirm && (
            <button className="btn" style={{ width: '100%', color: 'var(--danger)', fontWeight: 700, marginTop: 6 }} onClick={() => setConfirm(true)}>
              Changer de clé / déconnecter cet appareil
            </button>
          )}
          {confirm && (
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <button className="btn" style={{ flex: 1 }} onClick={() => setConfirm(false)}>Annuler</button>
              <button className="btn" style={{ flex: 1, color: 'var(--danger)', fontWeight: 700 }} onClick={() => {
                try { localStorage.removeItem('fs-cle'); localStorage.removeItem('fs-cache-dashboard') } catch { /* ok */ }
                onDeconnexion()
              }}>Confirmer</button>
            </div>
          )}
          <button className="btn sm" style={{ marginTop: 10, color: 'var(--primary)', fontWeight: 600 }} onClick={() => { void ouvrirLien('https://factspeed.com/confidentialite') }}>
            🔒 Politique de confidentialité
          </button>
        </div>

        <p className="pied">© 2026 FactSpeed — By Infinity Pubkom · Support : WhatsApp +213 770 60 09 57</p>
      </div>
    </div>
  )
}
