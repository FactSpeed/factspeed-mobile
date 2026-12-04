// GARDES ANTI-ERREUR de l'app mobile (leçons des versions 1.0 → 2.0).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import BandeauMaj from '../src/components/BandeauMaj'
import LicenceScreen from '../src/screens/Licence'
import { doitCharger, FRAICHEUR_MS } from '../src/lib/useDashboard'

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
    // Les deux variantes PUBLIÉES gardent le même identifiant : une mise à jour
    // s'installe par-dessus l'app existante.
    expect(g.slice(0, g.indexOf('buildTypes {'))).not.toMatch(/applicationIdSuffix/)
    const types = g.slice(g.indexOf('buildTypes {'))
    expect(types.slice(types.indexOf('release {'), types.indexOf('debug {'))).not.toMatch(/applicationIdSuffix/)
    // Seul le build local de débogage porte un autre identifiant (installable
    // à côté de l'officielle, jamais livré).
    expect(types.slice(types.indexOf('debug {'))).toMatch(/applicationIdSuffix "\.debug"/)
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
    // \r?\n : le fichier peut être CRLF sur disque (core.autocrlf) — la garde
    // protège le CONTENU (un bouton par état), pas les fins de ligne.
    for (const e of etats) expect(b, e).toMatch(new RegExp(`\\{etat === '${e}' && \\(\\r?\\n\\s*<div className="maj-actions">`))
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

describe('v2.3.0 — application plus légère, plus rapide, plus facile', () => {
  it('la version publiée est MINIFIÉE (R8) et ses ressources inutilisées retirées', () => {
    const g = lire('android/app/build.gradle')
    const publication = g.slice(g.indexOf('buildTypes {'), g.indexOf('debug {'))
    expect(publication).toMatch(/minifyEnabled true/)
    expect(publication).toMatch(/shrinkResources true/)
    expect(publication).toContain("proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'")
    // Capacitor charge ses plugins par NOM de classe : ses règles de
    // conservation sont attachées à sa bibliothèque. Sans elles, R8 les
    // renommerait et plus aucun plugin ne répondrait.
    expect(lire('node_modules/@capacitor/android/capacitor/build.gradle')).toContain("consumerProguardFiles 'proguard-rules.pro'")
    expect(lire('node_modules/@capacitor/android/capacitor/proguard-rules.pro')).toMatch(/-keep public class \* extends com\.getcapacitor\.Plugin \{ \*; \}/)
  })
  it('seuls les textes français des bibliothèques sont embarqués', () => {
    expect(lire('android/app/build.gradle')).toMatch(/resConfigs "fr"/)
  })
  it('aucun émoji dans les commandes : icônes SVG identiques sur tous les téléphones', () => {
    // Les émojis ont un dessin différent selon les appareils (vu sur émulateur
    // le 1/12/2026) ; le logiciel de bureau les a remplacés par des SVG.
    const remplaces = /💬|🔍|🔒|⬇|↻|📊|🧾|👥|📦|🔔|⚙/
    const tsx = fs.readdirSync(path.join(process.cwd(), 'src'), { recursive: true }).filter((f) => String(f).endsWith('.tsx'))
    const coupables = tsx.filter((f) => remplaces.test(lire('src/' + String(f))))
    expect(coupables).toEqual([])
    // Même style de trait que le bureau, et chaque icône d'onglet existe
    const icone = lire('src/components/Icone.tsx')
    expect(icone).toContain("strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'")
    const ids = [...lire('src/App.tsx').matchAll(/icone: '([a-z]+)'/g)].map((m) => m[1])
    expect(ids.length).toBe(6)
    for (const id of ids) expect(icone, id).toMatch(new RegExp('\\n  ' + id + ': '))
    for (const id of ['search', 'refresh', 'discussion', 'lock', 'download']) expect(icone, id).toMatch(new RegExp('\\n  ' + id + ': '))
  })
  it('le plugin lit le MANIFESTE installé pour savoir si la mise à jour existe', () => {
    // Vu sur émulateur Android 16 le 1/12/2026 : PackageManager.checkPermission
    // répond « non accordé » pour REQUEST_INSTALL_PACKAGES → la mise à jour
    // intégrée ne s'activait JAMAIS (invisible aux tests et à la CI).
    const j = lire(NAWK + 'AppUpdatePlugin.java')
    expect(j).not.toMatch(/\.checkPermission\(/)
    expect(j).toMatch(/GET_PERMISSIONS[\s\S]*?requestedPermissions/)
  })
  it('les plugins et leurs méthodes survivent à la minification (R8)', () => {
    // La minification doit être vérifiée sur l'appareil ; ici on garde la trace
    // de ce que R8 doit préserver : annotations et méthodes des plugins.
    const j = lire(NAWK + 'AppUpdatePlugin.java')
    expect((j.match(/@PluginMethod/g) || []).length).toBeGreaterThanOrEqual(7)
    expect(j).toContain('@CapacitorPlugin(name = "AppUpdate")')
  })
  it('les icônes Android sont en WebP SANS PERTE (aucun PNG dans res/)', () => {
    const res = path.join(process.cwd(), 'android/app/src/main/res')
    const parcourir = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? parcourir(path.join(d, e.name)) : [path.join(d, e.name)]))
    const images = parcourir(res).filter((f) => /\.(png|webp)$/.test(f))
    expect(images.length).toBeGreaterThanOrEqual(20)
    expect(images.filter((f) => f.endsWith('.png'))).toEqual([])
    for (const f of ['mipmap-xxxhdpi/ic_launcher.webp', 'mipmap-xxxhdpi/ic_launcher_foreground.webp', 'mipmap-xxxhdpi/ic_launcher_round.webp', 'drawable-xxxhdpi/splash_logo.webp', 'drawable/splash_logo.webp']) {
      expect(fs.existsSync(path.join(res, f)), f).toBe(true)
    }
    expect(lire('tools/icones-android.cjs')).toContain('const WEBP = { lossless: true, effort: 6 }')
    expect(lire('tools/icones-android.cjs')).not.toMatch(/toFile\([^\n]*\.png'\)/)
  })
  it('la CI refuse un APK qui redeviendrait lourd (plafond de taille dans le contrôle du fichier)', () => {
    // v2.2.0 : 3 738 940 octets · v2.3.0 : ~1,1 Mo. Le plafond laisse 40 % de marge.
    const v = lire('tools/apk-verifie.cjs')
    expect(v).toContain('const PLAFOND_OCTETS = 1600000')
    expect(v).toMatch(/note\(buf\.length <= PLAFOND_OCTETS/)
  })
  it('le logo de l application est le WebP léger (le PNG de 143 Ko est retiré)', () => {
    const fichiers = fs.readdirSync(path.join(process.cwd(), 'src/assets'))
    expect(fichiers).toContain('factspeed-logo.webp')
    expect(fichiers).not.toContain('factspeed-logo.png')
    expect(fs.statSync(path.join(process.cwd(), 'src/assets/factspeed-logo.webp')).size).toBeLessThan(16 * 1024)
    for (const f of [...ecrans.map((x) => 'src/screens/' + x), 'src/App.tsx']) expect(lire(f), f).not.toMatch(/factspeed-logo\.png/)
  })
  it('le lien « Politique de confidentialité » est un LIEN lisible, jamais un bouton bleu', () => {
    // Vu sur émulateur le 1/12/2026 : texte bleu sur bouton bleu = invisible.
    for (const f of ['src/screens/Licence.tsx', 'src/screens/Profil.tsx']) {
      const t = lire(f)
      expect(t, f).toMatch(/className="lien"[\s\S]{0,200}?Politique de confidentialité/)
      expect(t, f).not.toMatch(/className="btn[^"]*"[^\n]*\n?[^\n]*Politique de confidentialité/)
    }
    expect(lire('src/styles.css')).toMatch(/^\.lien \{[\s\S]*?background: none; border: 0;/m)
  })
  it('la touche Retour d Android revient au Tableau de bord au lieu de fermer l app', () => {
    const a = lire('src/App.tsx')
    expect(a).toContain("import { App as AppliNative } from '@capacitor/app'")
    expect(a).toContain("addListener('backButton',")
    expect(a).toMatch(/ongletCourant\.current !== 'dashboard'\) setOnglet\('dashboard'\)/)
    expect(a).toContain('void AppliNative.exitApp()')
    expect(String(JSON.parse(lire('package.json')).dependencies['@capacitor/app'])).toMatch(/^\^8\./)
  })
  it('le mode démonstration d un visiteur ne fait AUCUNE requête et n écrit RIEN', () => {
    const h = lire('src/lib/useDashboard.tsx')
    const entrer = h.slice(h.indexOf('export function entrerDemonstration'), h.indexOf('export function quitterDemonstration'))
    expect(entrer).toContain("demo: 'visiteur'")
    expect(entrer).not.toMatch(/chargerDashboard|cacheEcriture|fetch/)
    expect(h).toMatch(/if \(etat\.demonstration\) return Promise\.resolve\(\)/)
    // L'écran d'accueil propose la démonstration, clairement étiquetée
    const l = lire('src/screens/Licence.tsx')
    expect(l).toContain('Découvrir l\'application — démonstration')
    expect(l).toContain('chiffres fictifs, clairement étiquetés')
  })
  it('un seul état de données pour toute l app : une requête à la fois, une par minute au plus', () => {
    const h = lire('src/lib/useDashboard.tsx')
    expect(h).toContain('useSyncExternalStore(souscrire, lire, lire)')
    expect(h).toContain('if (requete) return requete')
    expect(h).toContain('if (!doitCharger(etat.derniereTentative, Date.now(), force)) return Promise.resolve()')
    expect(h).toContain('void charger(true)')
  })
  it('les cibles tactiles des boutons font au moins 40 px', () => {
    const css = lire('src/styles.css')
    for (const regle of [/^\.btn \{[\s\S]*?\}/m, /^\.btn\.sm \{[^\n]*\}/m]) {
      const bloc = (css.match(regle) || [''])[0]
      expect(Number((bloc.match(/min-height: (\d+)px/) || [])[1]), regle.toString().slice(0, 20)).toBeGreaterThanOrEqual(40)
    }
  })
  it('l écran d accueil se rend avec ses deux entrées (clé, démonstration) et le lien lisible', () => {
    const html = renderToStaticMarkup(createElement(LicenceScreen, { onActive: () => {}, onDemonstration: () => {} }))
    expect(html).toContain('Activer mon suivi')
    // (le rendu serveur écrit l'apostrophe sous la forme « &#x27; »)
    expect(html).toContain('Découvrir l&#x27;application — démonstration')
    expect(html).toContain('Politique de confidentialité')
    expect(html).toMatch(/class="lien"/)
    expect(html).not.toMatch(/\\u[0-9a-fA-F]{4}/)
  })
})

describe('fraîcheur des données partagées', () => {
  it('jamais interrogé → oui ; moins d une minute → non ; une minute pleine → oui ; forcé → toujours', () => {
    expect(doitCharger(0, 1000, false)).toBe(true)
    expect(doitCharger(1000, 1000 + FRAICHEUR_MS - 1, false)).toBe(false)
    expect(doitCharger(1000, 1000 + FRAICHEUR_MS, false)).toBe(true)
    expect(doitCharger(1000, 1000 + 500, true)).toBe(true)
  })
  it('un compteur à zéro (premier lancement) n empêche jamais la première demande', () => {
    expect(doitCharger(0, 0, false)).toBe(true)
  })
})
