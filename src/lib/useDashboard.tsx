// Chargement du profil synchronisé, partagé par TOUS les écrans.
//   1. le dernier profil ENREGISTRÉ sur l'appareil s'affiche immédiatement
//      (démarrage instantané, fonctionne hors ligne) ;
//   2. puis on demande le profil au serveur (avec la clé de licence).
//
// Un seul état pour toute l'application (v2.3.0) : une requête À LA FOIS,
// partagée entre les onglets, et aucune nouvelle requête si la précédente a
// moins d'une minute — sauf demande explicite (« Actualiser »). Avant, chaque
// onglet avait sa propre instance du hook : changer d'onglet relançait une
// requête réseau à chaque fois.
//
// Les données de DÉMONSTRATION ne sont JAMAIS enregistrées : sans cette règle,
// elles réapparaissaient au lancement suivant SANS le bandeau 🧪 — on aurait
// présenté des chiffres fictifs comme les vrais.
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { cacheEcriture, cacheLecture, chargerDashboardEtendu, type Dashboard } from './api'
import { identiteAppareil } from './commandes'
import { demoDashboard } from './demo'

export type DemoRaison = 'serveur' | 'hors-ligne' | 'visiteur'

/** Une requête au plus par minute, tous onglets confondus. */
export const FRAICHEUR_MS = 60 * 1000

/** Faut-il interroger le serveur ? (fonction pure, testée) */
export function doitCharger(derniereTentative: number, maintenant: number, force: boolean): boolean {
  if (force) return true
  return !(derniereTentative > 0 && maintenant - derniereTentative < FRAICHEUR_MS)
}

interface Etat {
  data: Dashboard | null
  demo: DemoRaison | null
  horsLigne: boolean
  err: string
  enCours: boolean
  /** Époque de la dernière tentative (réussie ou non). */
  derniereTentative: number
  /** Visiteur sans licence : chiffres fictifs, AUCUNE requête ni écriture. */
  demonstration: boolean
}

let etat: Etat = { data: cacheLecture(), demo: null, horsLigne: false, err: '', enCours: false, derniereTentative: 0, demonstration: false }
const ecouteurs = new Set<() => void>()
const emettre = (partiel: Partial<Etat>) => { etat = { ...etat, ...partiel }; for (const l of ecouteurs) l() }
const lire = () => etat
const souscrire = (l: () => void) => { ecouteurs.add(l); return () => { ecouteurs.delete(l) } }

let requete: Promise<void> | null = null

/** Demande le profil au serveur (une seule à la fois). `force` ignore la fraîcheur. */
export function charger(force = false): Promise<void> {
  if (requete) return requete
  if (etat.demonstration) return Promise.resolve()
  if (!doitCharger(etat.derniereTentative, Date.now(), force)) return Promise.resolve()
  requete = (async () => {
    emettre({ enCours: true })
    try {
      // Dashboard étendu (v2.4.0) : contrôle + résultats d'ordres + état de
      // CET appareil — champs absents tant que le site ne les sert pas.
      const ident = await identiteAppareil()
      const d = await chargerDashboardEtendu(ident.deviceId)
      cacheEcriture(d)
      emettre({ data: d, demo: null, horsLigne: false, err: '' })
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e)
      if (etat.data && !etat.demo) { emettre({ horsLigne: true }); return } // dernières vraies données
      if (/LICENCE/.test(message)) { emettre({ err: 'Licence refusée par le serveur — vérifiez votre clé dans Profil.', demo: null }); return }
      // Aucun profil enregistré : les endpoints mobiles ne sont pas encore
      // branchés (404) ou l'appareil est hors ligne.
      const reseau = /fetch|network|offline|timeout|Failed|Load failed|ECONN/i.test(message)
      emettre({ data: demoDashboard(), demo: reseau ? 'hors-ligne' : 'serveur' })
    } finally {
      requete = null
      emettre({ enCours: false, derniereTentative: Date.now() })
    }
  })()
  return requete
}

/** Mode démonstration d'un visiteur sans licence : chiffres fictifs étiquetés,
 *  aucune requête au serveur, rien d'écrit. */
export function entrerDemonstration() {
  emettre({ demonstration: true, data: demoDashboard(), demo: 'visiteur', err: '', horsLigne: false })
}

/** Fin de la démonstration : on retrouve l'état réel (ce qui est enregistré). */
export function quitterDemonstration() {
  if (!etat.demonstration) return
  emettre({ demonstration: false, data: cacheLecture(), demo: null, horsLigne: false, err: '' })
}

export function useDashboard() {
  const s = useSyncExternalStore(souscrire, lire, lire)

  // L'arrivée sur un écran et le retour au premier plan déclenchent au plus
  // une requête par minute (la fraîcheur est décidée par `charger`).
  useEffect(() => {
    void charger(false)
    const auRetour = () => { if (document.visibilityState === 'visible') void charger(false) }
    document.addEventListener('visibilitychange', auRetour)
    return () => document.removeEventListener('visibilitychange', auRetour)
  }, [])

  /** « Actualiser » : force une nouvelle requête. */
  const rafraichir = useCallback(() => { void charger(true) }, [])

  return { data: s.data, demo: s.demo, err: s.err, horsLigne: s.horsLigne, enCours: s.enCours, rafraichir }
}

const horaire = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

/** Bandeau commun aux écrans : démonstration (avec sa raison) ou hors ligne. */
export function BandeauSync({ demo, horsLigne, majAt }: { demo: DemoRaison | null; horsLigne: boolean; majAt?: string }) {
  if (demo === 'visiteur') {
    return <div className="demo">🧪 Démonstration — chiffres et noms fictifs. Saisissez votre clé de licence pour voir les vôtres (Profil).</div>
  }
  if (demo === 'hors-ligne') {
    return <div className="demo">📡 Aucune connexion — chiffres de démonstration. Connectez l'appareil pour voir vos données.</div>
  }
  if (demo === 'serveur') {
    return <div className="demo">🧪 Chiffres de démonstration. Les vôtres apparaissent après la synchronisation de votre logiciel de bureau (licence activée, ordinateur connecté à Internet).</div>
  }
  if (horsLigne) {
    return <div className="demo">📡 Hors ligne — dernières données reçues{majAt ? ' le ' + horaire(majAt) : ''}.</div>
  }
  return null
}

export { horaire }
