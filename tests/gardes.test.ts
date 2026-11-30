// GARDES ANTI-ERREUR de l'app mobile (leçons des versions 1.0 → 2.0).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import BandeauMaj from '../src/components/BandeauMaj'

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
  it('le manifeste de base ne déclare qu INTERNET (les variantes : voir « mise à jour intégrée »)', () => {
    const manifest = lire('android/app/src/main/AndroidManifest.xml')
    expect(permissions(manifest)).toEqual(['android.permission.INTERNET'])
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
  it('le workflow construit une release signée de la variante « sideload », jamais une version de débogage', () => {
    const w = lire('.github/workflows/build-apk.yml')
    expect(w).toContain('assembleSideloadRelease')
    expect(w).toContain('secrets.FX_KEYSTORE_B64')
    expect(w).not.toMatch(/assembleDebug/)
    // Chaque ligne de son en-tête est valide : un « : » dans un nom d'étape
    // rendait le YAML invalide (run sans aucun job).
    expect(w).not.toMatch(/^\s*-? ?name: [^:\n]*[^:\n\s]:\s/m)
  })
  it('les zones sûres (encoche, barre de navigation) sont respectées', () => {
    const css = lire('src/styles.css')
    expect(css).toContain('env(safe-area-inset-top)')
    expect(css).toContain('env(safe-area-inset-bottom)')
    expect(lire('index.html')).toContain('viewport-fit=cover')
  })
})

const permissions = (manifest: string) =>
  [...manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)].map((m) => m[1])
const NAWK = 'android/app/src/main/java/com/factspeed/mobile/'

describe('mise à jour intégrée de l application (v2.2.0)', () => {
  it('la permission d installation n existe QUE dans la variante « sideload »', () => {
    // Google Play interdit l'auto-mise à jour d'une app diffusée par le Store :
    // le paquet « play » ne doit pas porter REQUEST_INSTALL_PACKAGES.
    expect(permissions(lire('android/app/src/sideload/AndroidManifest.xml'))).toEqual(['android.permission.REQUEST_INSTALL_PACKAGES'])
    const play = path.join(process.cwd(), 'android/app/src/play/AndroidManifest.xml')
    if (fs.existsSync(play)) expect(permissions(fs.readFileSync(play, 'utf8'))).not.toContain('android.permission.REQUEST_INSTALL_PACKAGES')
    // Aucun autre manifeste ne déclare de permission
    for (const d of fs.readdirSync(path.join(process.cwd(), 'android/app/src'))) {
      if (d === 'main' || d === 'sideload') continue
      const f = path.join(process.cwd(), 'android/app/src', d, 'AndroidManifest.xml')
      if (fs.existsSync(f)) expect(permissions(fs.readFileSync(f, 'utf8')), d).toEqual([])
    }
  })
  it('deux variantes de distribution, MÊME identifiant d application (une mise à jour s installe par-dessus l app)', () => {
    const g = lire('android/app/build.gradle')
    expect(g).toMatch(/flavorDimensions\s+"distribution"/)
    expect(g).toMatch(/sideload\s*\{\s*dimension "distribution"\s*\}/)
    expect(g).toMatch(/play\s*\{\s*dimension "distribution"\s*\}/)
    expect(g).not.toMatch(/applicationIdSuffix/)
  })
  it('seul le dossier « update » du cache est partageable — plus tout le stockage du modèle', () => {
    const x = lire('android/app/src/main/res/xml/file_paths.xml')
    const chemins = [...x.matchAll(/<([\w-]+)\b([^>]*?)\/?>/g)].filter((m) => m[1] !== 'paths')
    expect(chemins.map((m) => m[1])).toEqual(['cache-path'])
    expect(chemins[0][2]).toMatch(/path="update\/"/)
    for (const interdit of ['path="."', 'root-path', 'external-path', 'external-files-path', 'files-path']) expect(x).not.toContain(interdit)
  })
  it('le plugin natif ne télécharge qu en HTTPS depuis une liste fermée, avec une empreinte obligatoire et contrôlée', () => {
    const j = lire(NAWK + 'AppUpdatePlugin.java')
    expect(j).toMatch(/"https"\.equals\(url\.getProtocol\(\)\)/)
    expect(j).toMatch(/HOTES_AUTORISES\.contains\(url\.getHost\(\)/)
    expect(j).toMatch(/empreinte == null \|\| !empreinte\.matches\("\[0-9a-fA-F\]\{64\}"\)/)
    expect(j).toContain('MessageDigest.getInstance("SHA-256")')
    // L'adresse d'arrivée (après redirection) est contrôlée aussi
    expect(j.indexOf('urlAutorisee(connexion.getURL().toString())')).toBeLessThan(j.indexOf('connexion.getInputStream()'))
    // Un fichier à l empreinte différente est supprimé, jamais proposé
    expect(j).toMatch(/!empreinte\.equals\(empreinteAttendue\)\) \{\s*apk\.delete\(\);/)
    expect(j).not.toMatch(/setHostnameVerifier|TrustAll|ALLOW_ALL_HOSTNAME_VERIFIER/)
  })
  it('le plugin est enregistré AVANT la création du pont (sinon « not implemented » sur le téléphone, invisible à la compilation)', () => {
    const a = lire(NAWK + 'MainActivity.java')
    const ajout = a.indexOf('initialPlugins.add(AppUpdatePlugin.class)')
    const pont = a.indexOf('super.load()')
    expect(ajout).toBeGreaterThan(-1)
    expect(pont).toBeGreaterThan(ajout)
    // Capacitor 8 crée le pont DANS load(), avec initialPlugins. Si une
    // montée de version de Capacitor le crée plus tôt, cet enregistrement
    // ne servira plus : le test échoue et il faut le déplacer.
    const b = lire('node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/BridgeActivity.java')
    const charge = b.slice(b.indexOf('protected void load()'))
    expect(charge.indexOf('bridgeBuilder.addPlugins(initialPlugins)')).toBeGreaterThan(-1)
    expect(charge.indexOf('.addPlugins(initialPlugins)')).toBeLessThan(charge.indexOf('.create()'))
    const cree = b.indexOf('protected void onCreate')
    expect(b.slice(cree, b.indexOf('this.load();', cree))).not.toMatch(/\.create\(\)/)
  })
  it('un bouton pour EN SORTIR dans chaque état du bandeau (jamais d état sans action)', () => {
    const b = lire('src/components/BandeauMaj.tsx')
    const etats = [...(b.match(/type Etat = ([^\n]+)/) || [])[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1])
    expect(etats.length).toBeGreaterThanOrEqual(4)
    for (const e of etats) expect(b, e).toMatch(new RegExp(`\\{etat === '${e}' && \\(\\n\\s*<div className="maj-actions">`))
    // Les états « prêt » (fichier téléchargé) proposent tous les deux « Plus tard »
    expect(b).not.toMatch(/L'installateur s'est ouvert/)
  })
  it('hors ligne, on ne dit JAMAIS « vous avez la dernière version »', () => {
    const hook = lire('src/lib/useMiseAJour.ts')
    expect(hook).toMatch(/!lu \? 'indisponible' : visible \? 'disponible' : 'a-jour'/)
    const maj = lire('src/lib/maj.ts')
    expect(maj).toContain('lu: boolean')
  })
  it('le retour de l installateur ne relance PAS l installation en boucle (seulement le retour du réglage)', () => {
    const b = lire('src/components/BandeauMaj.tsx')
    expect(b).toContain('if (document.visibilityState !== \'visible\' || !reglageOuvert.current) return')
  })
  it('les boutons du bandeau ont un style (les classes .btn, .primary, .sm existent)', () => {
    const css = lire('src/styles.css')
    for (const regle of [/^\.btn \{/m, /^\.btn\.primary \{/m, /^\.btn\.sm \{/m, /\.maj-barre-inconnue \{/]) expect(css).toMatch(regle)
  })
  it('le workflow publie l APK ET le manifeste de mise à jour sur un tag, après le contrôle du fichier', () => {
    const w = lire('.github/workflows/build-apk.yml')
    expect(w).toMatch(/tags:\s*\['v\*'\]/)
    expect(w.indexOf('apk-verifie.cjs sortie/FactSpeed-Mobile.apk')).toBeLessThan(w.indexOf('tools/publier-maj.cjs'))
    const publication = w.indexOf('tools/publier-maj.cjs')
    const etape = w.lastIndexOf('- name:', publication)
    expect(w.slice(etape, publication)).toMatch(/if: startsWith\(github\.ref, 'refs\/tags\/v'\)/)
    expect(w.slice(etape, publication)).toContain('secrets.GITHUB_TOKEN')
    expect(w).toContain("sortie/FactSpeed-Mobile-${VERSION}.apk")
  })
  it('le manifeste publié porte l empreinte de l APK signé du dépôt officiel', () => {
    const p = lire('tools/publier-maj.cjs')
    expect(p).toContain('https://github.com/${DEPOT}/releases/download/v${version}/${fichier}')
    expect(p).toContain("createHash('sha256').update(contenu).digest('hex')")
    expect(p).not.toContain('http://')
    expect(p).toContain("const DEPOT = 'FactSpeed/factspeed-mobile'")
  })
  it('le contrôle du fichier APK exige la permission de mise à jour sur l APK direct et l interdit au paquet Store', () => {
    const v = lire('tools/apk-verifie.cjs')
    expect(v).toContain("permissions.includes('android.permission.REQUEST_INSTALL_PACKAGES') !== pourPlay")
  })
  it('l outil de livraison ne met JAMAIS le jeton GitHub sur une ligne de commande ni dans une sortie', () => {
    // Vu le 30/11/2026 : un échec de curl a réimprimé la commande complète,
    // jeton en clair, dans le journal de la session. Le jeton passe désormais
    // par l'entrée standard de curl (-K -) et toute sortie est filtrée.
    const t = lire('tools/ci-livrer-apk.cjs')
    expect(t).not.toMatch(/['"]-H['"],\s*['"]authorization/)
    expect(t).toMatch(/'-K', '-'/)
    expect(t).toContain('const sansJeton = (s) => String(s).split(tok)')
    for (const m of t.matchAll(/console\.(log|error)\(([^\n]*)\)/g)) {
      const args = m[2]
      if (/e\.message|\bmsg\b/.test(args)) expect(args, args).toContain('sansJeton(')
    }
  })
  it('aucune séquence d échappement (\\u2019…) dans du texte JSX — elle s affiche telle quelle au client', () => {
    // Vu sur capture le 30/11/2026 : « Pour l\u2019installer » affiché en toutes lettres.
    // Un \uXXXX n est interprété que dans une chaîne JavaScript (entre { } ou
    // dans un attribut), jamais dans le texte d une balise.
    const tsx = fs.readdirSync(path.join(process.cwd(), 'src'), { recursive: true }).filter((f) => String(f).endsWith('.tsx'))
    const coupables: string[] = []
    for (const f of tsx) {
      lire('src/' + String(f)).split(/\r?\n/).forEach((ligne, numero) => {
        for (const m of ligne.matchAll(/\\u[0-9a-fA-F]{4}/g)) {
          const avant = ligne.slice(0, m.index)
          const dernier = Math.max(avant.lastIndexOf('>'), avant.lastIndexOf('{'), avant.lastIndexOf('}'))
          if (avant[dernier] === '>') coupables.push(`${f}:${numero + 1}`)
        }
      })
    }
    expect(coupables).toEqual([])
  })
  it('le bandeau de mise à jour se rend (preuve par rendu réel de l état « proposition »)', () => {
    // Rendu serveur : les effets ne tournent pas, seul l état initial est vu.
    // Les autres états sont parcourus sur un vrai navigateur par le pilote
    // Playwright du dépôt (captures inspectées).
    const manifest = { version: '2.3.0', versionCode: 20300, apkUrl: 'https://github.com/x.apk', sha256: 'ab'.repeat(32), taille: 3731988, publieLe: '', notes: ['Une nouveauté'] }
    const html = renderToStaticMarkup(createElement(BandeauMaj, { manifest, onPlusTard: () => {} }))
    expect(html).toContain('Version 2.3.0 disponible')
    expect(html).toContain('Télécharger')
    expect(html).toContain('Plus tard')
    expect(html).toContain('Voir les nouveautés')
    expect(html).not.toMatch(/\\u[0-9a-fA-F]{4}/)
  })
})
