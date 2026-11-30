// BANC D'ESSAI (ne va jamais dans l'APK) : @capacitor/core est le vrai, SAUF
// registerPlugin('AppUpdate') qui répond comme le plugin natif, selon le
// scénario demandé dans l'adresse (?cas=…). Les compteurs exposés sur window
// (__fx) permettent au pilote de vérifier ce que l'application a demandé.
import { registerPlugin as vraiRegisterPlugin } from '../../node_modules/@capacitor/core/dist/index.js'
export * from '../../node_modules/@capacitor/core/dist/index.js'

const q = new URLSearchParams(location.search)
const cas = q.get('cas') || ''
const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms))
const TAILLE = 3731988
let ecouteur: null | ((p: { recu: number; total: number }) => void) = null

const fx = {
  trace: [] as string[],
  autorise: false,
  annule: false,
  reglageOuvert: 0,
  installateurOuvert: 0,
  ecouteurs: 0,
}
;(window as any).__fx = fx

export const registerPlugin = (nom: string, impl?: any): any => {
  if (nom !== 'AppUpdate') return vraiRegisterPlugin(nom, impl)
  return {
    async getVersion() { fx.trace.push('getVersion'); return { version: '2.2.0', versionCode: 20200 } },
    async estActive() { fx.trace.push('estActive'); return { active: q.get('actif') !== '0' } },
    async peutInstaller() { fx.trace.push('peutInstaller'); return { autorise: fx.autorise } },
    async ouvrirReglageInstallation() { fx.trace.push('ouvrirReglageInstallation'); fx.reglageOuvert++ },
    async annulerTelechargement() { fx.trace.push('annulerTelechargement'); fx.annule = true },
    async telecharger(o: { url: string; sha256: string }) {
      fx.trace.push('telecharger ' + o.url + ' ' + o.sha256.slice(0, 6))
      fx.annule = false
      // « annule » : 8 s de téléchargement, interrompu par l'ordre d'annulation
      const pas = cas === 'annule' ? 200 : 150
      const steps = cas === 'annule' ? 40 : 10
      for (let i = 1; i <= steps; i++) {
        await attendre(pas)
        if (fx.annule) break
        ecouteur?.({ recu: (TAILLE / steps) * i, total: cas === 'taille-inconnue' ? -1 : TAILLE })
      }
      if (fx.annule) throw new Error('Téléchargement annulé')
      if (cas === 'corrompu') throw new Error('Fichier téléchargé corrompu ou remplacé (empreinte différente) — mise à jour abandonnée')
      if (cas === 'refus-serveur') throw new Error('Téléchargement refusé par le serveur (HTTP 503)')
      return { ok: true, taille: TAILLE, sha256: o.sha256 }
    },
    async installer() {
      fx.trace.push('installer')
      if (cas === 'install-erreur') throw new Error('Impossible de lancer l’installation : aucune activité')
      if (!fx.autorise) return { ok: false, raison: 'autorisation' }
      fx.installateurOuvert++
      return { ok: true }
    },
    async addListener(_nom: string, cb: (p: { recu: number; total: number }) => void) {
      fx.trace.push('addListener')
      ecouteur = cb
      fx.ecouteurs = 1
      return { remove() { fx.trace.push('remove'); ecouteur = null; fx.ecouteurs = 0 } }
    },
  }
}
