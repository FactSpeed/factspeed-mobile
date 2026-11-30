import { useCallback, useEffect, useState } from 'react'
import { cleMemorisee, estRefusDefinitif, licenceMemorisee, memoriserLicence, oublierLicence, verifierCle, type LicenceInfo } from './lib/api'
import { useMiseAJour } from './lib/useMiseAJour'
import BandeauMaj from './components/BandeauMaj'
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
  const [messageInitial, setMessageInitial] = useState('')
  const maj = useMiseAJour()

  // Démarrage : une clé déjà enregistrée ouvre l'application SANS attendre le
  // réseau (dernière vérification réussie mise en mémoire), puis on la
  // revérifie en fond. Seul un REFUS du serveur (clé inconnue, désactivée,
  // expirée) efface la clé ; hors ligne ou serveur indisponible, tout est
  // conservé et retenté au prochain lancement.
  useEffect(() => {
    let actif = true
    const cle = cleMemorisee()
    if (!cle) { setChargement(false); return }
    const ancienne = licenceMemorisee()
    if (ancienne) { setLic(ancienne); setChargement(false) }
    verifierCle(cle)
      .then((info) => {
        if (!actif) return
        memoriserLicence(info)
        setLic(info)
        setChargement(false)
      })
      .catch((e: unknown) => {
        if (!actif) return
        if (estRefusDefinitif(e)) { oublierLicence(); setLic(null) } // le serveur refuse cette clé
        else if (!ancienne) setMessageInitial(e instanceof Error ? e.message : String(e)) // première activation qui échoue
        setChargement(false)
      })
    return () => { actif = false }
  }, [])

  if (chargement) {
    return <div className="lic" style={{ minHeight: '100vh' }}><p className="muted">Connexion à FactSpeed…</p></div>
  }
  if (!lic) {
    return (
      <LicenceScreen
        messageInitial={messageInitial}
        onActive={(info) => { memoriserLicence(info); setLic(info); setOnglet('dashboard') }}
      />
    )
  }

  const deconnecter = () => { oublierLicence(); setLic(null); setOnglet('dashboard') }

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo"><img src={logo} alt="" style={{ height: 26, borderRadius: 6 }} /> FactSpeed</div>
        <div className="plan">
          <div>{lic.plan ? lic.plan.toUpperCase() : 'LICENCE'} {lic.perpetual ? '· À vie' : ''}</div>
          <div>{lic.licensee || ''}</div>
        </div>
      </div>
      {maj.maj && <BandeauMaj manifest={maj.maj} onPlusTard={maj.plusTard} />}
      {onglet === 'dashboard' && <DashboardScreen />}
      {onglet === 'ventes' && <VentesScreen />}
      {onglet === 'clients' && <ClientsScreen />}
      {onglet === 'stock' && <StockScreen />}
      {onglet === 'alertes' && <AlertesScreen />}
      {onglet === 'profil' && (
        <ProfilScreen onDeconnexion={deconnecter}
          version={maj.etat.active ? maj.etat.version : ''}
          miseAJour={maj.etat.active ? maj.message : 'inactive'}
          verifierMaj={() => { void maj.verifierMaintenant() }} />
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
