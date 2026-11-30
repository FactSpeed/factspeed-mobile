// Logique de la mise à jour de l'application — FONCTIONS PURES (testées dans
// tests/mise-a-jour.test.ts), sans accès au réseau ni au natif.
//
// L'application lit un « manifeste de mise à jour » (fichier update.json
// publié par la CI à chaque version) :
//   { version, versionCode, apkUrl, sha256, size, publishedAt, notes[] }
// Un manifeste n'est accepté que s'il est complet et cohérent : une version
// plus récente, une adresse HTTPS d'un serveur autorisé, une empreinte.

export interface ManifestMaj {
  version: string
  versionCode: number
  apkUrl: string
  sha256: string
  taille: number | null
  publieLe: string
  notes: string[]
}

// Serveurs autorisés à fournir la mise à jour — la MÊME liste que le plugin
// natif (AppUpdatePlugin.java), qui la vérifie une seconde fois.
export const HOTES_AUTORISES = [
  'factspeed.com',
  'www.factspeed.com',
  'github.com',
  'raw.githubusercontent.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]

/** HTTPS et serveur autorisé — jamais autre chose pour un exécutable. */
export function urlAutorisee(adresse: string): boolean {
  try {
    const u = new URL(adresse)
    return u.protocol === 'https:' && HOTES_AUTORISES.includes(u.hostname.toLowerCase())
  } catch {
    return false
  }
}

/** Valide un manifeste tel que reçu (JSON inconnu). null s'il est incomplet,
 *  incohérent, ou s'il pointe vers un serveur non autorisé. */
export function validerManifest(brut: unknown): ManifestMaj | null {
  if (!brut || typeof brut !== 'object') return null
  const m = brut as Record<string, unknown>
  const versionCode = Number(m.versionCode)
  const version = String(m.version || '')
  const apkUrl = String(m.apkUrl || '')
  const sha256 = String(m.sha256 || '').toLowerCase()
  if (!Number.isInteger(versionCode) || versionCode <= 0) return null
  if (!/^\d+\.\d+\.\d+$/.test(version)) return null
  if (!urlAutorisee(apkUrl)) return null
  if (!/^[0-9a-f]{64}$/.test(sha256)) return null
  const taille = Number.isInteger(Number(m.size)) && Number(m.size) > 0 ? Number(m.size) : null
  const notes = Array.isArray(m.notes) ? m.notes.map((n) => String(n)).filter(Boolean).slice(0, 8) : []
  return { version, versionCode, apkUrl, sha256, taille, publieLe: String(m.publishedAt || ''), notes }
}

/** Une mise à jour n'est proposée que si elle est PLUS RÉCENTE que la
 *  version installée (jamais de retour arrière, jamais de boucle). */
export function majDisponible(manifest: ManifestMaj, versionCodeActuel: number): boolean {
  return manifest.versionCode > versionCodeActuel
}

/** Plusieurs adresses servent le manifeste (le site, puis le dépôt) : on retient
 *  le manifeste valide le plus récent. */
export function choisirManifest(candidats: Array<ManifestMaj | null>): ManifestMaj | null {
  return candidats
    .filter((c): c is ManifestMaj => c !== null)
    .sort((a, b) => b.versionCode - a.versionCode)[0] || null
}

// Au démarrage, puis à la reprise de l'application au plus tôt toutes les heures.
export const INTERVALLE_VERIFICATION_MS = 60 * 60 * 1000
export function doitVerifier(derniereVerification: number, maintenant: number): boolean {
  return !(derniereVerification > 0 && maintenant - derniereVerification < INTERVALLE_VERIFICATION_MS)
}

/** Libellé de progression (« 42 % » ou « 1,2 Mo reçus » si la taille est inconnue). */
export function texteProgression(recu: number, total: number): string {
  if (total > 0) return Math.min(100, Math.floor((recu / total) * 100)) + ' %'
  return (recu / 1048576).toFixed(1).replace('.', ',') + ' Mo reçus'
}
