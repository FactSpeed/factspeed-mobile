import { useEffect, useState } from 'react'
import { cleMemorisee, memoriserCle, verifierCle, type LicenceInfo } from './lib/api'
import logo from './assets/factspeed-logo.png'
import DashboardScreen from './screens/Dashboard'
import VentesScreen from './screens/Ventes'
import ClientsScreen from './screens/Clients'
import AlertesScreen from './screens/Alertes'
import ProfilScreen from './screens/Profil'
import LicenceScreen from './screens/Licence'

type Onglet = 'dashboard' | 'ventes' | 'clients' | 'alertes' | 'profil'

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
      {onglet === 'profil' && (
        <ProfilScreen onDeconnexion={() => { setLic(null); setOnglet('dashboard') }} />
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
        <button className={onglet === 'profil' ? 'on' : ''} onClick={() => setOnglet('profil')}>
          <span className="ico">⚙️</span>Profil
        </button>
      </div>
    </div>
  )
}
