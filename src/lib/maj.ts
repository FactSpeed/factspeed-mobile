// Mise à jour de l'application par elle-même — pont vers le plugin natif
// « AppUpdate » (android/app/src/main/java/com/factspeed/mobile/AppUpdatePlugin.java).
//   vérifier → télécharger (natif, HTTPS, serveurs autorisés, empreinte
//   contrôlée) → Android demande « Installer ».
// Dans un navigateur (développement) le plugin n'existe pas : tout répond
// « inactif ». Dans la variante « play » il se déclare inactif aussi (Google
// Play interdit l'auto-mise à jour d'une application diffusée par le Store).
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { choisirManifest, majDisponible, validerManifest, type ManifestMaj } from './maj-logique'

export interface Progression { recu: number; total: number }

interface AppUpdateNatif {
  getVersion(): Promise<{ version: string; versionCode: number }>
  estActive(): Promise<{ active: boolean }>
  peutInstaller(): Promise<{ autorise: boolean }>
  ouvrirReglageInstallation(): Promise<void>
  telecharger(o: { url: string; sha256: string }): Promise<{ ok: boolean; taille: number; sha256: string }>
  installer(): Promise<{ ok: boolean; raison?: string }>
  annulerTelechargement(): Promise<void>
  addListener(nom: 'downloadProgress', cb: (p: Progression) => void): Promise<PluginListenerHandle>
}

const natif = registerPlugin<AppUpdateNatif>('AppUpdate')

// Le manifeste est demandé au site d'abord (quand il le sert), puis au dépôt
// officiel — comme les mises à jour du logiciel de bureau.
export const ADRESSES_MANIFEST = [
  'https://factspeed.com/api/public/mobile/latest',
  'https://raw.githubusercontent.com/FactSpeed/factspeed-mobile/main/update.json',
]

export type EtatMiseAJour =
  | { active: false }
  | { active: true; version: string; versionCode: number }

export async function etatMiseAJour(): Promise<EtatMiseAJour> {
  try {
    const active = await natif.estActive()
    if (!active?.active) return { active: false }
    const v = await natif.getVersion()
    if (typeof v?.versionCode !== 'number') return { active: false }
    return { active: true, version: String(v.version || ''), versionCode: v.versionCode }
  } catch {
    return { active: false }
  }
}

export interface ResultatRecherche {
  /** Manifeste plus récent que la version installée, ou null. */
  manifest: ManifestMaj | null
  /** Vrai si au moins une adresse a répondu un manifeste valide. Faux = rien
   *  n'a pu être lu (hors ligne, serveur injoignable) : ce n'est PAS « à jour ». */
  lu: boolean
}

/** Cherche une mise à jour PLUS RÉCENTE que la version installée. Jamais
 *  d'exception : `lu` distingue « rien de plus récent » de « contrôle impossible ». */
export async function chercherMiseAJour(versionCodeActuel: number): Promise<ResultatRecherche> {
  const recus: Array<ManifestMaj | null> = []
  let lu = false
  for (const adresse of ADRESSES_MANIFEST) {
    try {
      const separateur = adresse.includes('?') ? '&' : '?'
      const res = await fetch(adresse + separateur + 'cb=' + Date.now(), { signal: AbortSignal.timeout(10000) })
      if (!res.ok) continue
      const manifest = validerManifest(await res.json())
      if (!manifest) continue
      lu = true
      if (majDisponible(manifest, versionCodeActuel)) recus.push(manifest)
    } catch {
      // adresse suivante
    }
  }
  return { manifest: choisirManifest(recus), lu }
}

export async function telechargerMiseAJour(manifest: ManifestMaj, enProgression: (p: Progression) => void): Promise<{ taille: number }> {
  const ecoute = await natif.addListener('downloadProgress', enProgression)
  try {
    const r = await natif.telecharger({ url: manifest.apkUrl, sha256: manifest.sha256 })
    return { taille: Number(r?.taille) || 0 }
  } finally {
    void ecoute.remove()
  }
}

export async function installerMiseAJour(): Promise<{ ok: boolean; raison?: string }> {
  return natif.installer()
}

/** L'utilisateur a-t-il autorisé l'application à installer (Android 8+) ? */
export async function peutInstallerMiseAJour(): Promise<boolean> {
  try {
    return !!(await natif.peutInstaller())?.autorise
  } catch {
    return false
  }
}

export async function ouvrirReglageInstallation(): Promise<void> {
  await natif.ouvrirReglageInstallation()
}

export async function annulerTelechargement(): Promise<void> {
  try { await natif.annulerTelechargement() } catch { /* rien en cours */ }
}
