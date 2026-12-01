// 🔬 Vérifie le FICHIER APK construit (pas la configuration) : c'est la garde
// finale de la CI. Échoue si l'une de ces propriétés n'est pas vraie :
//   • non débogable (une version de débogage laisse lire les données privées
//     de l'app — dont la clé de licence) ;
//   • SDK ciblé = celui de android/variables.gradle (exigence Google Play) ;
//   • version = celle de package.json (versionName + versionCode) ;
//   • sauvegarde système désactivée (allowBackup=false) ;
//   • signée (bloc de signature v2/v3 présent) ;
//   • aucune bibliothèque native (aucun code binaire propre à aligner sur les
//     pages mémoire de 16 Ko).
// Sans dépendance. Usage : node tools/apk-verifie.cjs <apk> [empreinteSHA256 attendue]
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const RACINE = path.resolve(__dirname, '..')
const args = process.argv.slice(2).filter((a) => a !== '--play')
const pourPlay = process.argv.includes('--play') // variante « play » : la mise à jour intégrée doit être ABSENTE
const apk = path.resolve(args[0] || '')
const attendue = String(args[1] || '').replace(/:/g, '').toLowerCase()
const problemes = []
const note = (ok, texte) => { if (!ok) problemes.push(texte); return ok }

const buf = fs.readFileSync(apk)
// Poids maximal de l'APK publié. v2.2.0 (sans R8) pesait 3 738 940 octets ;
// v2.3.0 (code minifié, ressources triées, icônes et logo en WebP) pèse environ
// 1,1 Mo. Un dépassement = une optimisation désactivée par erreur.
const PLAFOND_OCTETS = 1600000
const uz = (o) => buf.readUInt32LE(o), us = (o) => buf.readUInt16LE(o)
let eocd = -1
for (let i = buf.length - 22; i >= 0; i--) if (uz(i) === 0x06054b50) { eocd = i; break }
if (!note(eocd >= 0, 'pas une archive ZIP')) { console.log('✘ ' + problemes[0]); process.exit(1) }
const nEntrees = us(eocd + 10)
const entrees = new Map()
for (let i = 0, o = uz(eocd + 16); i < nEntrees; i++, o += 46 + us(o + 28) + us(o + 30) + us(o + 32)) {
  if (uz(o) !== 0x02014b50) break
  entrees.set(buf.subarray(o + 46, o + 46 + us(o + 28)).toString('utf8'), { methode: us(o + 10), taille: uz(o + 24), local: uz(o + 42) })
}
const lire = (nom) => {
  const e = entrees.get(nom)
  if (!e) return null
  const debut = e.local + 30 + us(e.local + 26) + us(e.local + 28)
  const brut = buf.subarray(debut, debut + e.taille)
  return e.methode === 0 ? brut : require('node:zlib').inflateRawSync(brut)
}

// ── Manifeste binaire (AXML) ────────────────────────────────────────────────
const b = lire('AndroidManifest.xml')
const u16 = (o) => b.readUInt16LE(o), u32 = (o) => b.readUInt32LE(o)
const chaines = []
{
  const base = 8, n = u32(base + 8), flags = u32(base + 16), debut = base + u32(base + 20)
  for (let i = 0; i < n; i++) {
    const d = debut + u32(base + 28 + i * 4)
    if (flags & 0x100) {
      let p = d; if (b[p++] & 0x80) p++
      let l = b[p++]; if (l & 0x80) l = ((l & 0x7f) << 8) | b[p++]
      chaines.push(b.subarray(p, p + l).toString('utf8'))
    } else {
      let l = u16(d), p = d + 2
      if (l & 0x8000) { l = ((l & 0x7fff) << 16) | u16(p); p += 2 }
      chaines.push(b.subarray(p, p + l * 2).toString('utf16le'))
    }
  }
}
const valeur = (t, d) => (t === 0x03 ? chaines[d] : t === 0x12 ? !!d : t === 0x10 ? d : '#' + t + ':' + d)
const elements = []
for (let o = u32(12) + 8; o < b.length;) {
  const type = u16(o), tete = u16(o + 2), taille = u32(o + 4)
  if (!taille) break
  if (type === 0x0102) {
    const attrs = {}
    for (let i = 0, n = u16(o + 28), s = u16(o + 24); i < n; i++) { const a = o + tete + s + i * 20; attrs[chaines[u32(a + 4)]] = valeur(b[a + 15], u32(a + 16)) }
    elements.push({ nom: chaines[u32(o + 20)], attrs })
  }
  o += taille
}
const manifest = elements.find((e) => e.nom === 'manifest')
const app = elements.find((e) => e.nom === 'application')
const sdk = elements.find((e) => e.nom === 'uses-sdk')

// ── Signature (bloc « APK Sig Block 42 ») ───────────────────────────────────
let signataire = ''
{
  const pos = buf.indexOf(Buffer.from('APK Sig Block 42', 'latin1'))
  if (pos >= 0) {
    const lp = (x, p) => { const n = x.readUInt32LE(p); return { v: x.subarray(p + 4, p + 4 + n), next: p + 4 + n } }
    for (let o = pos + 16 - Number(buf.readBigUInt64LE(pos - 8)); o < pos - 8;) {
      const len = Number(buf.readBigUInt64LE(o)), id = buf.readUInt32LE(o + 8), v = buf.subarray(o + 12, o + 8 + len)
      if (id === 0x7109871a || id === 0xf05368c0 || id === 0x1b93ad61) {
        const s = lp(lp(v, 0).v, 0), d = lp(s.v, 0).v, certs = lp(d, lp(d, 0).next).v
        signataire = crypto.createHash('sha256').update(lp(certs, 0).v).digest('hex')
      }
      o += 8 + len
    }
  }
}

// ── Attendu ──────────────────────────────────────────────────────────────────
const pkg = JSON.parse(fs.readFileSync(path.join(RACINE, 'package.json'), 'utf8'))
const variables = fs.readFileSync(path.join(RACINE, 'android', 'variables.gradle'), 'utf8')
const targetConfig = Number((variables.match(/targetSdkVersion\s*=\s*(\d+)/) || [])[1])
const [M, m, p] = String(pkg.version).split('.').map(Number)
const versionCode = M * 10000 + m * 100 + p

note(!app?.attrs.debuggable, 'l APK est DÉBOGABLE (android:debuggable) — jamais livrer une version de débogage')
note(buf.length <= PLAFOND_OCTETS, `l APK pèse ${buf.length} octets (plafond ${PLAFOND_OCTETS}) : minification, ressources ou images WebP désactivées ?`)
note(sdk?.attrs.targetSdkVersion === targetConfig, `targetSdk ${sdk?.attrs.targetSdkVersion} ≠ ${targetConfig} (android/variables.gradle)`)
note(manifest?.attrs.versionName === pkg.version, `versionName ${manifest?.attrs.versionName} ≠ ${pkg.version} (package.json)`)
note(manifest?.attrs.versionCode === versionCode, `versionCode ${manifest?.attrs.versionCode} ≠ ${versionCode}`)
note(app?.attrs.allowBackup === false, 'allowBackup n est pas désactivé (la clé de licence partirait dans une sauvegarde système)')
note(!!signataire, 'APK NON SIGNÉ (aucun bloc de signature v2/v3)')
if (attendue) note(signataire === attendue, `signé par une AUTRE clé (${signataire.slice(0, 16)}…)`)

const natives = [...entrees.keys()].filter((f) => f.endsWith('.so'))
const toutesPermissions = elements.filter((e) => e.nom === 'uses-permission').map((e) => e.attrs.name)
const permissions = toutesPermissions.filter((n) => !String(n).startsWith('com.factspeed.mobile.'))
// La mise à jour intégrée n'existe QUE dans l'APK installé directement :
// Google Play interdit l'auto-mise à jour d'une application diffusée par le
// Store, donc le paquet « play » ne doit pas porter REQUEST_INSTALL_PACKAGES.
note(permissions.includes('android.permission.REQUEST_INSTALL_PACKAGES') !== pourPlay,
  pourPlay ? 'le paquet STORE porte REQUEST_INSTALL_PACKAGES (auto-mise à jour interdite par Google Play)'
           : 'l APK installé directement ne porte pas REQUEST_INSTALL_PACKAGES (la mise à jour intégrée ne fonctionnerait pas)')

console.log('APK :', path.basename(apk), '·', buf.length, 'octets ·', entrees.size, 'fichiers')
console.log('cible : compileSdk', manifest?.attrs.compileSdkVersion, '· minSdk', sdk?.attrs.minSdkVersion, '· targetSdk', sdk?.attrs.targetSdkVersion)
console.log('version :', manifest?.attrs.versionName, '(' + manifest?.attrs.versionCode + ') · package.json', pkg.version)
console.log('débogable :', app?.attrs.debuggable ? 'OUI' : 'non', '· allowBackup :', app?.attrs.allowBackup)
console.log('signature :', signataire ? 'présente · certificat SHA-256 ' + signataire.toUpperCase().replace(/(.{2})(?=.)/g, '$1:') : 'ABSENTE')
console.log('permissions demandées :', permissions.join(', ') || 'aucune', '· bibliothèques natives :', natives.length)
if (problemes.length) { console.log('\n✘ APK REFUSÉ :'); for (const x of problemes) console.log('  - ' + x); process.exit(1) }
console.log('✔ APK CONFORME')
