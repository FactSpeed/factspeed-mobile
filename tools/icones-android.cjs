// 🎨 Icônes Android FactSpeed — générées depuis le logo officiel du bureau
// (build/icons/icon-512.png du dépôt FactSpeed) pour toutes les densités :
//   • ic_launcher_foreground.webp : le signe bleu seul, centré dans le canevas
//     108 dp des icônes ADAPTATIVES (Android 8+ → presque tous les appareils) ;
//   • ic_launcher.webp / ic_launcher_round.webp : icônes legacy (Android 7) ;
//   • drawable*/splash_logo.webp : logo de l'écran de démarrage système ;
//   • values/ic_launcher_background.xml : couleur de fond de l'icône.
// Les modèles Capacitor (indigo) sont remplacés. À rejouer seulement si le
// logo change. Nécessite sharp (présent dans le dépôt du bureau, pas ici) :
//   NODE_PATH=<dépôt bureau>/node_modules node tools/icones-android.cjs <dépôt bureau>/build/icons/icon-512.png
//
// Format : WebP SANS PERTE (pixel identique au PNG) — Android le lit depuis
// l'API 18 et l'application exige l'API 24. Mesuré le 1/12/2026 : 464 Ko de PNG
// → 273 Ko. Les références XML sont par nom de ressource : rien d'autre à changer.
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')

if (!process.argv[2]) { console.error('usage : voir en tête du fichier (chemin du icon-512.png du bureau)'); process.exit(2) }
const SRC = path.resolve(process.argv[2])
const RES = path.resolve(__dirname, '..', 'android', 'app', 'src', 'main', 'res')
const DENSITES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }

const arrondi = (n) => Math.round(n)
const WEBP = { lossless: true, effort: 6 }

;(async () => {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const W = info.width
  const px = (x, y) => (y * W + x) * 4

  // Couleur de fond de l'icône = pixel du coin (hors bordure)
  const fond = [data[px(arrondi(W * 0.08), arrondi(W * 0.08))], data[px(arrondi(W * 0.08), arrondi(W * 0.08)) + 1], data[px(arrondi(W * 0.08), arrondi(W * 0.08)) + 2]]
  const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()

  // Signe bleu seul : alpha proportionnel à la dominance du bleu (b − r).
  // Seuil 35 : en dessous c'est le liseré/l'ombre clairs du logo (dominance
  // 10-20), pas le signe — mesuré sur le fichier officiel (386×342 px de signe).
  const marque = Buffer.alloc(W * W * 4)
  let x0 = W, y0 = W, x1 = 0, y1 = 0
  for (let i = 0; i < W * W; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
    const dominance = b - r
    const a = Math.max(0, Math.min(255, Math.round(((dominance - 35) / 60) * 255)))
    marque[i * 4] = r; marque[i * 4 + 1] = g; marque[i * 4 + 2] = b; marque[i * 4 + 3] = a
    if (a > 12) {
      const x = i % W, y = (i / W) | 0
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y
    }
  }
  const marqueSeule = await sharp(marque, { raw: { width: W, height: W, channels: 4 } })
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer()
  const pourcentage = Math.round(((x1 - x0 + 1) / W) * 100)

  const masqueRond = (taille) => Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}"><circle cx="${taille / 2}" cy="${taille / 2}" r="${taille / 2}" fill="#fff"/></svg>`)

  for (const [d, k] of Object.entries(DENSITES)) {
    const dir = path.join(RES, 'mipmap-' + d)
    fs.mkdirSync(dir, { recursive: true })
    // Avant-plan adaptatif : signe à ~58 % du canevas 108 dp (zone sûre : 66/108 = 61 %)
    const canevas = arrondi(108 * k)
    const cote = arrondi(canevas * 0.58)
    const dim = await sharp(marqueSeule).metadata()
    const redim = dim.width >= dim.height
      ? { width: cote, height: Math.max(1, arrondi(cote * dim.height / dim.width)) }
      : { height: cote, width: Math.max(1, arrondi(cote * dim.width / dim.height)) }
    await sharp(marqueSeule).resize({ ...redim, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({ top: (canevas - redim.height) >> 1, bottom: canevas - redim.height - ((canevas - redim.height) >> 1),
        left: (canevas - redim.width) >> 1, right: canevas - redim.width - ((canevas - redim.width) >> 1), background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp(WEBP).toFile(path.join(dir, 'ic_launcher_foreground.webp'))
    // Logo de l'écran de démarrage système (Android 12+) : le système l'installe
    // dans un carré 240 dp puis le rogne en cercle de 160 dp → le signe est
    // réduit à 45 % du canevas pour tenir ENTIER dans le cercle.
    const canevasSplash = arrondi(240 * k)
    const coteSplash = arrondi(canevasSplash * 0.45)
    const dimS = await sharp(marqueSeule).metadata()
    const redimS = dimS.width >= dimS.height
      ? { width: coteSplash, height: Math.max(1, arrondi(coteSplash * dimS.height / dimS.width)) }
      : { height: coteSplash, width: Math.max(1, arrondi(coteSplash * dimS.width / dimS.height)) }
    const dirD = path.join(RES, d === 'mdpi' ? 'drawable' : 'drawable-' + d)
    fs.mkdirSync(dirD, { recursive: true })
    await sharp(marqueSeule).resize({ ...redimS, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({ top: (canevasSplash - redimS.height) >> 1, bottom: canevasSplash - redimS.height - ((canevasSplash - redimS.height) >> 1),
        left: (canevasSplash - redimS.width) >> 1, right: canevasSplash - redimS.width - ((canevasSplash - redimS.width) >> 1), background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp(WEBP).toFile(path.join(dirD, 'splash_logo.webp'))
    // Legacy (Android 7) : le logo officiel aux tailles standards
    const legacy = arrondi(48 * k)
    await sharp(SRC).resize(legacy, legacy).webp(WEBP).toFile(path.join(dir, 'ic_launcher.webp'))
    await sharp(SRC).resize(legacy, legacy).composite([{ input: masqueRond(legacy), blend: 'dest-in' }]).webp(WEBP)
      .toFile(path.join(dir, 'ic_launcher_round.webp'))
  }

  fs.writeFileSync(path.join(RES, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <!-- Fond de l'icône adaptative = fond du logo officiel FactSpeed -->\n    <color name="ic_launcher_background">${hex(fond)}</color>\n</resources>\n`)
  console.log('ICÔNES OK — fond', hex(fond), '· signe', (x1 - x0 + 1) + '×' + (y1 - y0 + 1), 'sur', W, '(' + pourcentage + ' % de la largeur)')
})().catch((e) => { console.error('ERREUR', e.message); process.exit(1) })
