// Chargement du profil synchronisé, partagé par tous les écrans.
//   1. le dernier profil ENREGISTRÉ sur l'appareil s'affiche immédiatement
//      (démarrage instantané, fonctionne hors ligne) ;
//   2. puis on demande le profil du jour au serveur (avec la clé de licence).
// Les données de DÉMONSTRATION ne sont JAMAIS enregistrées : sans cette règle,
// elles réapparaissaient au lancement suivant SANS le bandeau 🧪 — on aurait
// présenté des chiffres fictifs comme les vrais.
import { useCallback, useEffect, useState } from 'react'
import { cacheEcriture, cacheLecture, chargerDashboard, type Dashboard } from './api'
import { demoDashboard } from './demo'

export type DemoRaison = 'serveur' | 'hors-ligne'

export function useDashboard() {
  const [data, setData] = useState<Dashboard | null>(() => cacheLecture())
  const [demo, setDemo] = useState<DemoRaison | null>(null)
  const [horsLigne, setHorsLigne] = useState(false)
  const [err, setErr] = useState('')
  const [maj, setMaj] = useState(0)

  useEffect(() => {
    let actif = true
    chargerDashboard()
      .then((d) => {
        if (!actif) return
        setData(d); setDemo(null); setHorsLigne(false); setErr('')
        cacheEcriture(d)
      })
      .catch((e: unknown) => {
        if (!actif) return
        const message = e instanceof Error ? e.message : String(e)
        if (cacheLecture()) { setHorsLigne(true); return } // dernières vraies données
        if (/LICENCE/.test(message)) { setErr('Licence refusée par le serveur — vérifiez votre clé dans Profil.'); return }
        // Premier lancement sans profil enregistré : les endpoints mobiles ne
        // sont pas encore branchés (404) ou l'appareil est hors ligne.
        const reseau = /fetch|network|offline|timeout|Failed|Load failed|ECONN/i.test(message)
        setData(demoDashboard())
        setDemo(reseau ? 'hors-ligne' : 'serveur')
      })
    return () => { actif = false }
  }, [maj])

  /** Nouvelle tentative (bouton « Actualiser »). */
  const rafraichir = useCallback(() => setMaj((m) => m + 1), [])

  return { data, demo, err, horsLigne, rafraichir }
}

const horaire = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

/** Bandeau commun aux écrans : démonstration (avec sa raison) ou hors ligne. */
export function BandeauSync({ demo, horsLigne, majAt }: { demo: DemoRaison | null; horsLigne: boolean; majAt?: string }) {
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
