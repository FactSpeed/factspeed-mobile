// GARDES ANTI-ERREUR de l'app mobile (leçons des versions 1.0 → 2.0).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const lire = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8')
const ecrans = fs.readdirSync(path.join(process.cwd(), 'src/screens')).filter((f) => f.endsWith('.tsx'))

describe('aucun tarif écrit en dur dans l app', () => {
  // La v1.0 affichait « Duo 60 000 DA · Business 72 000 » : faux (Duo 20 000,
  // Business 24 000/poste) — composé de mémoire en mélangeant annuel et à vie.
  // Les tarifs viennent du SITE (billing:sitePlans), jamais d'une constante.
  it('aucun écran n affiche de montant tarifaire en dur', () => {
    const coupables = ecrans.filter((f) => /\d{1,3}(?:[ \u202f]\d{3})+\s*DA\b/.test(lire('src/screens/' + f)))
    expect(coupables, 'tarifs en dur dans : ' + coupables.join(', ')).toEqual([])
  })
})

describe('les données de démonstration ne sont jamais présentées comme réelles', () => {
  it('tout écran qui affiche le profil porte le bandeau de démonstration', () => {
    const sansBandeau = ecrans.filter((f) => /useDashboard\(\)/.test(lire('src/screens/' + f)) && !/<BandeauSync/.test(lire('src/screens/' + f)))
    expect(sansBandeau, 'écran sans bandeau : ' + sansBandeau.join(', ')).toEqual([])
  })
  it('seul le hook charge le profil (un seul chemin, un seul cache)', () => {
    const horsHook = ecrans.filter((f) => /chargerDashboard\(/.test(lire('src/screens/' + f)))
    expect(horsHook).toEqual([])
    // Le cache n'est écrit qu'après une réponse du serveur, jamais pour la démo
    const hook = lire('src/lib/useDashboard.tsx')
    expect(hook.indexOf('cacheEcriture(d)')).toBeLessThan(hook.indexOf('demoDashboard()'))
    expect(hook).not.toMatch(/setData\(demoDashboard\(\)\)[^\n]*\n[^\n]*cacheEcriture/)
  })
})

describe('compatibilité Android', () => {
  it('cible Android 16 (API 36) — exigence Google Play depuis le 31/08/2026', () => {
    const v = lire('android/variables.gradle')
    expect(v).toMatch(/targetSdkVersion\s*=\s*36/)
    expect(v).toMatch(/compileSdkVersion\s*=\s*36/)
  })
  it('la clé de licence ne sort pas de l appareil par une sauvegarde système', () => {
    expect(lire('android/app/src/main/AndroidManifest.xml')).toMatch(/android:allowBackup="false"/)
  })
  it('thème natif clair uniquement (l app n a pas de mode sombre : pas d icônes blanches sur fond clair)', () => {
    for (const f of ['android/app/src/main/res/values/styles.xml', 'android/app/src/main/res/values-v27/styles.xml']) {
      // Les thèmes PARENTS réels, pas les commentaires du fichier
      const parents = [...lire(f).matchAll(/parent="([^"]+)"/g)].map((m) => m[1])
      expect(parents.length, f).toBeGreaterThan(0)
      expect(parents.filter((p) => /DayNight/.test(p)), f).toEqual([])
    }
  })
  it('une seule permission : INTERNET', () => {
    const manifest = lire('android/app/src/main/AndroidManifest.xml')
    expect([...manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1])).toEqual(['android.permission.INTERNET'])
  })
  it('la version Android suit la version du package.json (versionName + versionCode)', () => {
    const pkg = JSON.parse(lire('package.json')).version as string
    const g = lire('android/app/build.gradle')
    expect(g).toContain(`versionName "${pkg}"`)
    const [maj, min, patch] = pkg.split('.').map(Number)
    expect(g).toContain(`versionCode ${maj * 10000 + min * 100 + patch}`)
  })
  it('la version de release est signée par la clé du coffre (jamais dans le dépôt)', () => {
    const g = lire('android/app/build.gradle')
    expect(g).toMatch(/release\s*\{[\s\S]*?signingConfig signingConfigs\.release/)
    // Aucun magasin ni mot de passe en clair dans le dépôt
    const coupables: string[] = []
    const parcourir = (d: string): void => {
      for (const e of fs.readdirSync(path.join(process.cwd(), d), { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name === '.git' || e.name === 'dist') continue
        const p = d + '/' + e.name
        if (e.isDirectory()) parcourir(p)
        else if (/\.(p12|jks|keystore|pem|key)$/.test(e.name)) coupables.push(p)
      }
    }
    parcourir('.')
    expect(coupables, 'fichiers de clé dans le dépôt : ' + coupables.join(', ')).toEqual([])
  })
  it('le workflow construit une release signée, jamais une version de débogage', () => {
    const w = lire('.github/workflows/build-apk.yml')
    expect(w).toContain('assembleRelease')
    expect(w).toContain('secrets.FX_KEYSTORE_B64')
    expect(w).not.toMatch(/assembleDebug/)
  })
  it('les zones sûres (encoche, barre de navigation) sont respectées', () => {
    const css = lire('src/styles.css')
    expect(css).toContain('env(safe-area-inset-top)')
    expect(css).toContain('env(safe-area-inset-bottom)')
    expect(lire('index.html')).toContain('viewport-fit=cover')
  })
})
