import { useEffect, useRef, useState } from 'react'
import { App as AppliNative } from '@capacitor/app'
import { cleMemorisee, estRefusDefinitif, licenceMemorisee, memoriserLicence, oublierLicence, verifierCle, type LicenceInfo } from './lib/api'
import { entrerDemonstration, quitterDemonstration } from './lib/useDashboard'
import { useMiseAJour } from './lib/useMiseAJour'
import BandeauMaj from './components/BandeauMaj'
import { Icone } from './components/Icone'
import logo from './assets/factspeed-logo.webp'
import DashboardScreen from './screens/Dashboard'
import VentesScreen from './screens/Ventes'
import ClientsScreen from './screens/Clients'
import StockScreen from './screens/Stock'
import ControleScreen from './screens/Controle'
import ProfilScreen from './screens/Profil'
import LicenceScreen from './screens/Licence'

// Icônes SVG (comme le logiciel de bureau) : même dessin sur tous les téléphones.
const ONGLETS = [
  { id: 'dashboard', icone: 'dashboard', label: 'Tableau' },
  { id: 'controle', icone: 'relances', label: 'Contrôle' },
  { id: 'ventes', icone: 'factures', label: 'Ventes' },
  { id: 'clients', icone: 'clients', label: 'Clients' },
  { id: 'stock', icone: 'products', label: 'Stock' },
  { id: 'profil', icone: 'settings', label: 'Profil' },
] as const
type Onglet = typeof ONGLETS[number]['id']

export default function App() {
  const [lic, setLic] = useState<LicenceInfo | null>(null)
  const [chargement, setChargement] = useState(true)
  const [onglet, setOnglet] = useState<Onglet>('dashboard')
  const [messageInitial, setMessageInitial] = useState('')
  const [demonstration, setDemonstration] = useState(false)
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

  // Touche Retour d'Android : revient au Tableau de bord depuis n'importe quel
  // onglet, au lieu de fermer l'application. Sur le Tableau de bord ou l'écran
  // Licence, l'application se ferme (comme attendu sur l'écran d'accueil).
  const ouverte = useRef(false)
  const ongletCourant = useRef<Onglet>(onglet)
  useEffect(() => { ouverte.current = lic !== null }, [lic])
  useEffect(() => { ongletCourant.current = onglet }, [onglet])
  useEffect(() => {
    let ecoute: { remove: () => Promise<void> } | null = null
    AppliNative.addListener('backButton', () => {
      if (ouverte.current && ongletCourant.current !== 'dashboard') setOnglet('dashboard')
      else void AppliNative.exitApp()
    }).then((h) => { ecoute = h }).catch(() => { /* navigateur : pas de touche Retour */ })
    return () => { void ecoute?.remove() }
  }, [])

  const fermer = () => {
    quitterDemonstration()
    oublierLicence()
    setDemonstration(false)
    setLic(null)
    setOnglet('dashboard')
  }

  if (chargement) {
    return <div className="lic" style={{ minHeight: '100vh' }}><p className="muted">Connexion à FactSpeed…</p></div>
  }
  if (!lic) {
    return (
      <LicenceScreen
        messageInitial={messageInitial}
        onActive={(info) => { memoriserLicence(info); setDemonstration(false); setLic(info); setOnglet('dashboard') }}
        onDemonstration={() => { entrerDemonstration(); setDemonstration(true); setLic({ plan: 'démonstration', licensee: 'Chiffres fictifs', expires_at: null, perpetual: true }); setOnglet('dashboard') }}
      />
    )
  }

  return (
    <div className="app">
      <div className="topbar">
        <div className="logo"><img src={logo} alt="" style={{ height: 26, borderRadius: 6 }} /> FactSpeed</div>
        <div className="plan">
          {demonstration
            ? <div>Démonstration</div>
            : (
              <>
                <div>{lic.plan ? lic.plan.toUpperCase() : 'LICENCE'} {lic.perpetual ? '· À vie' : ''}</div>
                <div>{lic.licensee || ''}</div>
              </>
            )}
        </div>
      </div>
      {maj.maj && <BandeauMaj manifest={maj.maj} onPlusTard={maj.plusTard} />}
      {onglet === 'dashboard' && <DashboardScreen />}
      {onglet === 'controle' && <ControleScreen />}
      {onglet === 'ventes' && <VentesScreen />}
      {onglet === 'clients' && <ClientsScreen />}
      {onglet === 'stock' && <StockScreen />}
      {onglet === 'profil' && (
        <ProfilScreen onDeconnexion={fermer} demonstration={demonstration}
          version={maj.etat.active ? maj.etat.version : ''}
          miseAJour={maj.etat.active ? maj.message : 'inactive'}
          verifierMaj={() => { void maj.verifierMaintenant() }} />
      )}
      <div className="tabs">
        {ONGLETS.map((o) => (
          <button key={o.id} className={onglet === o.id ? 'on' : ''} onClick={() => setOnglet(o.id)} aria-current={onglet === o.id ? 'page' : undefined}>
            <span className="ico"><Icone id={o.icone} size={22} /></span>{o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
