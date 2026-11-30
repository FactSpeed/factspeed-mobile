import { useEffect, useState } from 'react'
import { cleMemorisee, verifierCle, type LicenceInfo } from './lib/api'
import logo from './assets/factspeed-logo.png'
import DashboardScreen from './screens/Dashboard'
import VentesScreen from './screens/Ventes'
import ClientsScreen from './screens/Clients'
import AlertesScreen from './screens/Alertes'
import LicenceScreen from './screens/Licence'

type Onglet = 'dashboard' | 'ventes' | 'clients' | 'alertes' | 'licence'

export default function App() {
  const [lic, setLic] = useState<LicenceInfo | null>(null)
  const [chargement, setChargement] = useState(true)
  const [onglet, setOnglet] = useState<Onglet>('dashboard')

  // Clé mémorisée sur l'appareil → re-vérification silencieuse au démarrage
  useEffect(() => {
    const cle = cleMemorisee()
    if (!cle) { setChargement(false); return }
    verifierCle(cle)
      .then((info) => { setLic(info); setChargement(false) })
      .catch(() => { setChargement(false) }) // hors ligne : garde la clé, réessaie au prochain démarrage
  }, [])

  if (chargement) {
    return <div className="lic" style={{ minHeight: '100vh' }}><p className="muted">Connexion à FactSpeed…</p></div>
  }
  if (!lic) {
    return (
      <LicenceScreen
        onActive={(info) => { setLic(info); setOnglet('dashboard') }}
      />
    )
  }

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo"><img src={logo} alt="" style={{ height: 26, borderRadius: 6 }} /> FactSpeed</div>
        <div className="plan">
          <div>{lic.plan ? lic.plan.toUpperCase() : 'LICENCE'} {lic.perpetual ? '· À vie' : ''}</div>
          <div>{lic.licensee || ''}</div>
        </div>
      </div>
      {onglet === 'dashboard' && <DashboardScreen />}
      {onglet === 'ventes' && <VentesScreen />}
      {onglet === 'clients' && <ClientsScreen />}
      {onglet === 'alertes' && <AlertesScreen />}
      {onglet === 'licence' && lic && (
        <div className="pad">
          <div className="card">
            <h3>Votre licence</h3>
            <div className="row"><span>Formule</span><span className="r">{lic.plan ? lic.plan.toUpperCase() : 'FACTSPEED'}{lic.perpetual ? ' · À vie' : ''}</span></div>
            <div className="row"><span>Titulaire</span><span className="r">{lic.licensee || '—'}</span></div>
            {lic.expires_at && <div className="row"><span>Valable jusqu'au</span><span className="r">{String(lic.expires_at).slice(0, 10)}</span></div>}
            <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
              Renouvellement : votre espace client sur factspeed.com — support : WhatsApp +213 770 60 09 57 · contact@factspeed.com
            </p>
          </div>
          <p className="muted" style={{ fontSize: 11, textAlign: 'center' }}>© 2026 FactSpeed — By Infinity Pubkom</p>
        </div>
      )}
      <div className="tabs">
        <button className={onglet === 'dashboard' ? 'on' : ''} onClick={() => setOnglet('dashboard')}>
          <span className="ico">📊</span>Tableau
        </button>
        <button className={onglet === 'ventes' ? 'on' : ''} onClick={() => setOnglet('ventes')}>
          <span className="ico">🧾</span>Ventes
        </button>
        <button className={onglet === 'clients' ? 'on' : ''} onClick={() => setOnglet('clients')}>
          <span className="ico">👥</span>Clients
        </button>
        <button className={onglet === 'alertes' ? 'on' : ''} onClick={() => setOnglet('alertes')}>
          <span className="ico">🔔</span>Alertes
        </button>
        <button className={onglet === 'licence' ? 'on' : ''} onClick={() => setOnglet('licence')}>
          <span className="ico">🔑</span>Licence
        </button>
      </div>
    </div>
  )
}
