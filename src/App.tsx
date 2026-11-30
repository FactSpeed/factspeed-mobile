import { useEffect, useState } from 'react'
import { cleMemorisee, verifierCle, type LicenceInfo } from './lib/api'
import logo from './assets/factspeed-logo.png'
import DashboardScreen from './screens/Dashboard'
import VentesScreen from './screens/Ventes'
import ClientsScreen from './screens/Clients'
import StockScreen from './screens/Stock'
import AlertesScreen from './screens/Alertes'
import ProfilScreen from './screens/Profil'
import LicenceScreen from './screens/Licence'

const ONGLETS = [
  { id: 'dashboard', icone: '📊', label: 'Tableau' },
  { id: 'ventes', icone: '🧾', label: 'Ventes' },
  { id: 'clients', icone: '👥', label: 'Clients' },
  { id: 'stock', icone: '📦', label: 'Stock' },
  { id: 'alertes', icone: '🔔', label: 'Alertes' },
  { id: 'profil', icone: '⚙️', label: 'Profil' },
] as const
type Onglet = typeof ONGLETS[number]['id']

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
      {onglet === 'stock' && <StockScreen />}
      {onglet === 'alertes' && <AlertesScreen />}
      {onglet === 'profil' && (
        <ProfilScreen onDeconnexion={() => { setLic(null); setOnglet('dashboard') }} />
      )}
      <div className="tabs">
        {ONGLETS.map((o) => (
          <button key={o.id} className={onglet === o.id ? 'on' : ''} onClick={() => setOnglet(o.id)}>
            <span className="ico">{o.icone}</span>{o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
