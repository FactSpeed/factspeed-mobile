// Publie le MANIFESTE de mise à jour de l'application (update.json à la racine
// du dépôt), lu par les installations pour savoir si une version plus récente
// existe. Lancé par la CI, sur un tag de version uniquement.
//   update.json = { version, versionCode, apkUrl, sha256, size, publishedAt, notes[] }
// L'empreinte SHA-256 est calculée sur l'APK qui vient d'être construit et
// vérifié : l'app la contrôle après le téléchargement.
// Usage : node tools/publier-maj.cjs <apk>   (GH_TOKEN requis)
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const RACINE = path.resolve(__dirname, '..')
const apk = path.resolve(process.argv[2] || '')
const tok = process.env.GH_TOKEN
if (!tok) { console.error('GH_TOKEN manquant'); process.exit(2) }
if (!fs.existsSync(apk)) { console.error('APK absent :', apk); process.exit(2) }

const DEPOT = 'FactSpeed/factspeed-mobile'
const pkg = JSON.parse(fs.readFileSync(path.join(RACINE, 'package.json'), 'utf8'))
const version = String(pkg.version)
const [M, m, p] = version.split('.').map(Number)
const versionCode = M * 10000 + m * 100 + p
const fichier = `FactSpeed-Mobile-${version}.apk`
const contenu = fs.readFileSync(apk)

// Notes : les puces de la section de cette version dans CHANGELOG.md
const notes = (() => {
  try {
    const texte = fs.readFileSync(path.join(RACINE, 'CHANGELOG.md'), 'utf8')
    const debut = texte.indexOf(`## [${version}]`)
    if (debut < 0) return []
    const fin = texte.indexOf('\n## [', debut + 5)
    const section = texte.slice(debut, fin < 0 ? undefined : fin)
    return section.split(/\r?\n/).filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()).filter(Boolean).slice(0, 8)
  } catch { return [] }
})()

const manifest = {
  version,
  versionCode,
  apkUrl: `https://github.com/${DEPOT}/releases/download/v${version}/${fichier}`,
  sha256: crypto.createHash('sha256').update(contenu).digest('hex'),
  size: contenu.length,
  publishedAt: new Date().toISOString(),
  notes,
}

async function api(methode, url, corps) {
  const r = await fetch(url, { method: methode, headers: { 'user-agent': 'fx-mobile', authorization: 'Bearer ' + tok, accept: 'application/vnd.github+json', 'content-type': 'application/json' }, body: corps ? JSON.stringify(corps) : undefined })
  if (!r.ok) throw new Error(`${methode} ${url} → HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.json()
}

;(async () => {
  const cible = `https://api.github.com/repos/${DEPOT}/contents/update.json`
  let sha
  try { sha = (await api('GET', cible + '?ref=main')).sha } catch { /* fichier pas encore créé */ }
  const corps = { message: `mise à jour ${version} — manifeste`, content: Buffer.from(JSON.stringify(manifest, null, 2) + '\n').toString('base64'), branch: 'main', ...(sha ? { sha } : {}) }
  const rep = await api('PUT', cible, corps)
  console.log(`update.json publié (${rep.commit.sha.slice(0, 8)}) : version ${version} (${versionCode}) · ${fichier} · ${manifest.size} octets · sha256 ${manifest.sha256.slice(0, 16)}… · ${notes.length} note(s)`)
})().catch((e) => { console.error('ÉCHEC publication du manifeste :', e.message); process.exit(1) })
