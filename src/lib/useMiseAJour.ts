// Mise à jour de l'application — contrôle au démarrage puis, à la reprise,
// au plus tôt toutes les heures ; contrôle manuel depuis l'onglet Profil.
import { useCallback, useEffect, useRef, useState } from 'react'
import { chercherMiseAJour, etatMiseAJour, type EtatMiseAJour } from './maj'
import { doitVerifier, type ManifestMaj } from './maj-logique'

export type MessageVerification = '' | 'recherche' | 'a-jour' | 'disponible' | 'indisponible' | 'inactive'

const CLE_DERNIERE = 'fs-maj-verifie'

export function useMiseAJour() {
  const [maj, setMaj] = useState<ManifestMaj | null>(null)
  const [etat, setEtat] = useState<EtatMiseAJour>({ active: false })
  const [message, setMessage] = useState<MessageVerification>('')
  const ignoree = useRef(0)                       // version écartée par « Plus tard »
  const versionCode = useRef<number | null>(null)  // lu une seule fois sur l'appareil
  const encours = useRef(false)

  const verifier = useCallback(async (force: boolean) => {
    if (encours.current) return
    encours.current = true
    try {
      if (versionCode.current === null) {
        const lu = await etatMiseAJour()
        setEtat(lu)
        setMessage(lu.active ? '' : 'inactive')
        if (!lu.active) return
        versionCode.current = lu.versionCode
      }
      let derniere = 0
      try { derniere = Number(localStorage.getItem(CLE_DERNIERE) || 0) } catch { /* rien */ }
      if (!force && !doitVerifier(derniere, Date.now())) return
      try { localStorage.setItem(CLE_DERNIERE, String(Date.now())) } catch { /* rien */ }
      if (force) setMessage('recherche')
      const { manifest: trouvee, lu } = await chercherMiseAJour(versionCode.current)
      const visible = trouvee && trouvee.versionCode !== ignoree.current ? trouvee : null
      setMaj(visible)
      // Hors ligne, rien n'a pu être lu : on ne dit PAS « vous avez la dernière version ».
      if (force) setMessage(!lu ? 'indisponible' : visible ? 'disponible' : 'a-jour')
    } catch {
      if (force) setMessage('indisponible')
    } finally {
      encours.current = false
    }
  }, [])

  useEffect(() => {
    void verifier(false)
    const aLaReprise = () => { if (document.visibilityState === 'visible') void verifier(false) }
    document.addEventListener('visibilitychange', aLaReprise)
    return () => document.removeEventListener('visibilitychange', aLaReprise)
  }, [verifier])

  /** « Plus tard » : cette version n'est plus proposée pendant la session. */
  const plusTard = useCallback(() => {
    if (maj) ignoree.current = maj.versionCode
    setMaj(null)
  }, [maj])

  return { maj, etat, message, plusTard, verifierMaintenant: () => verifier(true) }
}
