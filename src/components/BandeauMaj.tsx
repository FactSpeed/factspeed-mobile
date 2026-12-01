// Bandeau de mise à jour de l'application : « Version X disponible » →
// téléchargement (progression) → « Installer » (demande du système Android).
// Sous Android 8+, l'utilisateur doit d'abord autoriser FactSpeed dans
// « Installer des applications inconnues » : on l'envoie sur cet écran, et à
// son retour (s'il a autorisé) l'installation démarre toute seule.
import { useEffect, useRef, useState } from 'react'
import {
  annulerTelechargement, installerMiseAJour, ouvrirReglageInstallation, peutInstallerMiseAJour,
  telechargerMiseAJour,
} from '../lib/maj'
import { texteProgression, type ManifestMaj } from '../lib/maj-logique'
import { Icone } from './Icone'

type Etat = 'proposition' | 'telechargement' | 'pret' | 'erreur'

export default function BandeauMaj({ manifest, onPlusTard }: { manifest: ManifestMaj; onPlusTard: () => void }) {
  const [etat, setEtat] = useState<Etat>('proposition')
  // Avant le premier octet reçu, on affiche « Connexion » : mesuré sur émulateur
  // le 1/12/2026, la jonction avec github.com a pris une trentaine de secondes
  // depuis ce réseau — « 0 % » pendant tout ce temps laissait croire à un blocage.
  const [progression, setProgression] = useState({ texte: '', pourcent: null as number | null, demarre: false })
  const [erreur, setErreur] = useState('')
  const [details, setDetails] = useState(false)
  // Fichier téléchargé mais Android attend l'autorisation « sources inconnues ».
  const [autorisationManquante, setAutorisationManquante] = useState(false)
  // Vrai pendant que l'utilisateur est sur l'écran du réglage : à son retour,
  // et seulement dans ce cas, on retente l'installation (jamais au retour de
  // l'installateur lui-même — sinon boucle si l'utilisateur annule).
  const reglageOuvert = useRef(false)

  useEffect(() => { setEtat('proposition'); setErreur(''); setAutorisationManquante(false) }, [manifest.versionCode])

  /** Lance l'installateur. Le fichier est déjà téléchargé et contrôlé. */
  const installer = async () => {
    try {
      const r = await installerMiseAJour()
      if (r?.ok) { setAutorisationManquante(false); return } // l'installateur s'ouvre : l'app passe derrière
      if (r?.raison === 'autorisation') { setAutorisationManquante(true); return }
      throw new Error('L\u2019installation n\u2019a pas pu démarrer.')
    } catch (e: unknown) {
      setAutorisationManquante(false)
      setErreur(e instanceof Error ? e.message : String(e))
    }
  }

  const lancer = async () => {
    setEtat('telechargement')
    setErreur('')
    setProgression({ texte: '', pourcent: null, demarre: false })
    try {
      await telechargerMiseAJour(manifest, (p) => {
        if (p.recu <= 0) return // rien encore reçu : on reste sur « Connexion »
        const pourcent = p.total > 0 ? Math.min(100, Math.floor((p.recu / p.total) * 100)) : null
        setProgression({ texte: texteProgression(p.recu, p.total), pourcent, demarre: true })
      })
      setEtat('pret')
      await installer()
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e)
      if (/annul/i.test(message)) {
        setEtat('proposition') // demandé par l'utilisateur : ce n'est pas une erreur
      } else {
        setErreur(message || 'Téléchargement impossible.')
        setEtat('erreur')
      }
    }
  }

  const ouvrirReglage = () => {
    reglageOuvert.current = true
    ouvrirReglageInstallation().catch((e: unknown) => {
      reglageOuvert.current = false
      setEtat('pret')
      setAutorisationManquante(true)
      setErreur(e instanceof Error ? e.message : String(e))
    })
  }

  // Retour dans l'application, fichier prêt : si l'on revient DU réglage et
  // que l'autorisation est maintenant accordée, l'installation démarre.
  useEffect(() => {
    if (etat !== 'pret') return
    const aLaReprise = () => {
      if (document.visibilityState !== 'visible' || !reglageOuvert.current) return
      reglageOuvert.current = false
      void peutInstallerMiseAJour().then((autorise) => { if (autorise) void installer() })
    }
    document.addEventListener('visibilitychange', aLaReprise)
    return () => document.removeEventListener('visibilitychange', aLaReprise)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat])

  const taille = manifest.taille ? ` (${(manifest.taille / 1048576).toFixed(1).replace('.', ',')} Mo)` : ''

  return (
    <div className="maj" role="status">
      <div className="maj-texte">
        {etat === 'proposition' && (
          <>
            <b><Icone id="download" size={16} inline /> Version {manifest.version} disponible</b>
            <span className="muted"> — mise à jour de l'application{taille}.</span>
            {manifest.notes.length > 0 && (
              <>
                {' '}
                <button className="maj-lien" onClick={() => setDetails((d) => !d)}>{details ? 'Masquer les nouveautés' : 'Voir les nouveautés'}</button>
              </>
            )}
          </>
        )}
        {etat === 'telechargement' && (
          progression.demarre
            ? <><b><Icone id="download" size={16} inline /> Téléchargement de la version {manifest.version}…</b> <span className="muted">{progression.texte}</span></>
            : <><b><Icone id="download" size={16} inline /> Connexion au serveur de mise à jour…</b> <span className="muted">Cela peut prendre quelques secondes selon la connexion.</span></>
        )}
        {etat === 'pret' && (
          <>
            <b>Mise à jour téléchargée.</b>{' '}
            {autorisationManquante ? (
              <span className="muted">Pour l'installer, autorisez FactSpeed dans « Installer des applications inconnues », puis revenez ici.</span>
            ) : (
              <span className="muted">Touchez « Installer » : l'application redémarre sur la version {manifest.version}, vos réglages sont conservés.</span>
            )}
            {erreur && <> <span className="maj-erreur">{erreur}</span></>}
          </>
        )}
        {etat === 'erreur' && <><b>Mise à jour impossible.</b> <span className="maj-erreur">{erreur}</span></>}
      </div>

      {details && etat === 'proposition' && (
        <ul className="maj-notes">
          {manifest.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}

      {etat === 'telechargement' && progression.demarre && (
        <div className="maj-barre" aria-hidden="true">
          {progression.pourcent !== null && <div style={{ width: progression.pourcent + '%' }} />}
          {progression.pourcent === null && <div className="maj-barre-inconnue" />}
        </div>
      )}

      {etat === 'proposition' && (
        <div className="maj-actions">
          <button className="btn sm" onClick={onPlusTard}>Plus tard</button>
          <button className="btn primary sm" onClick={() => { void lancer() }}>Télécharger</button>
        </div>
      )}
      {etat === 'telechargement' && (
        <div className="maj-actions">
          <button className="btn sm" onClick={() => { void annulerTelechargement() }}>Annuler</button>
        </div>
      )}
      {etat === 'pret' && (
        <div className="maj-actions">
          <button className="btn sm" onClick={onPlusTard}>Plus tard</button>
          {autorisationManquante ? (
            <button className="btn primary sm" onClick={ouvrirReglage}>Ouvrir le réglage</button>
          ) : (
            <button className="btn primary sm" onClick={() => { void installer() }}>Installer</button>
          )}
        </div>
      )}
      {etat === 'erreur' && (
        <div className="maj-actions">
          <button className="btn sm" onClick={onPlusTard}>Plus tard</button>
          <button className="btn primary sm" onClick={() => { void lancer() }}>Réessayer</button>
        </div>
      )}
    </div>
  )
}
