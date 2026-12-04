// BANC D'ESSAI : pilote Playwright du parcours de mise à jour, dans la VRAIE
// application, avec le faux plugin natif (core.ts). Vérifie chaque étape, prend
// des captures (à INSPECTER : c'est là que les défauts visibles se voient) et
// compte les erreurs de console. Sort en code 1 si une vérification échoue.
//
//   npm run harness:maj                                                       (terminal 1)
//   node tools/harness-maj/pilote.cjs <dépôt du logiciel bureau> <captures>   (terminal 2)
//
// <dépôt du logiciel bureau> fournit Playwright et Electron (déjà installés là-bas).
const path = require('node:path')
const fs = require('node:fs')

const BUREAU = path.resolve(process.argv[2] || '.')
const SORTIE = path.resolve(process.argv[3] || '.')
fs.mkdirSync(SORTIE, { recursive: true })
const { _electron } = require(path.join(BUREAU, 'node_modules/playwright'))
const executablePath = require(path.join(BUREAU, 'node_modules/electron'))
const BASE = 'http://127.0.0.1:5176/tools/harness-maj/index.html'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

;(async () => {
  const app = await _electron.launch({ args: [path.join(__dirname, 'fenetre.cjs')], executablePath, env })
  try {
    const page = await app.firstWindow()
    page.setDefaultTimeout(15000)
    const erreurs = []
    page.on('pageerror', (e) => erreurs.push('pageerror: ' + e.message))
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push('console: ' + m.text().slice(0, 300)) })
    await page.addInitScript(() => {
      // Reprise simulée : le pilote bascule window.__visible puis émet l'événement.
      window.__visible = true
      Object.defineProperty(document, 'visibilityState', { configurable: true, get() { return window.__visible ? 'visible' : 'hidden' } })
    })

    let echecs = 0
    const verifier = (ok, libelle, detail) => {
      console.log((ok ? '✔ ' : '✘ ') + libelle + (ok || !detail ? '' : '   → ' + detail))
      if (!ok) echecs++
    }
    const capture = async (nom) => { await page.waitForTimeout(200); await page.screenshot({ path: path.join(SORTIE, nom + '.png') }) }
    const ouvrir = async (query) => { await page.goto(BASE + '?' + query) }
    const reprise = () => page.evaluate(() => {
      window.__visible = false; document.dispatchEvent(new Event('visibilitychange'))
      window.__visible = true; document.dispatchEvent(new Event('visibilitychange'))
    })
    const fx = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__fx)))
    const texte = async (sel) => (await page.locator(sel).first().innerText()).replace(/\s+/g, ' ').trim()
    const bouton = (nom) => page.locator('.maj button', { hasText: nom })
    const boutonProfil = (nom) => page.locator('.pad button', { hasText: nom })
    const onglet = (nom) => page.locator('.tabs button', { hasText: nom })
    const bandeau = () => page.waitForSelector('.maj')
    const pasDeBandeau = () => page.locator('.maj').count()
    const sansEchappement = async () => !/\\u[0-9a-f]{4}/i.test(await texte('.maj'))

    // ── 1. Parcours complet ────────────────────────────────────────────────
    await ouvrir('cas=complet')
    await bandeau()
    verifier(/Version 2\.3\.0 disponible/.test(await texte('.maj')), '1a  le bandeau propose la version plus récente au démarrage')
    verifier(/\(3,6 Mo\)/.test(await texte('.maj')), '1b  la taille de la mise à jour est affichée', await texte('.maj'))
    await capture('01-proposition')
    await bouton('Voir les nouveautés').click()
    verifier(await page.locator('.maj-notes li').count() === 3, '1c  « Voir les nouveautés » déplie les notes de version')
    await capture('02-nouveautes')
    await bouton('Masquer').click()
    verifier(await page.locator('.maj-notes').count() === 0, '1d  les notes se replient')
    await onglet('Profil').click()
    verifier(/Version installée/.test(await texte('.pad')) && /2\.2\.0/.test(await texte('.pad')), '1e  Profil affiche la version installée (2.2.0)')
    await capture('03-profil')
    await bouton('Télécharger').click()
    await page.waitForTimeout(500)
    verifier(/Téléchargement de la version 2\.3\.0/.test(await texte('.maj')) && /\d+ %/.test(await texte('.maj')), '1f  la progression s affiche en pourcentage', await texte('.maj'))
    await capture('04-telechargement')
    await page.waitForFunction(() => /Mise à jour téléchargée/.test(document.querySelector('.maj')?.textContent || ''))
    verifier(/autorisez FactSpeed dans « Installer des applications inconnues »/.test(await texte('.maj')), '1g  sans autorisation : explication claire', await texte('.maj'))
    verifier(await sansEchappement(), '1g2 aucun texte d échappement (\\u2019) affiché — défaut vu sur capture le 30/11', await texte('.maj'))
    let etat = await fx()
    verifier(etat.installateurOuvert === 0 && etat.trace.includes('installer'), '1h  l installateur N EST PAS lancé sans autorisation', JSON.stringify(etat.trace))
    verifier(etat.ecouteurs === 0, '1i  l écouteur de progression est retiré après le téléchargement')
    await capture('05-pret-autorisation')
    await reprise()
    verifier((await fx()).installateurOuvert === 0, '1j  un retour SANS passage par le réglage ne relance rien')
    await bouton('Ouvrir le réglage').click()
    verifier((await fx()).reglageOuvert === 1, '1k  « Ouvrir le réglage » ouvre l écran des sources inconnues')
    await reprise()
    verifier((await fx()).installateurOuvert === 0, '1l  retour du réglage SANS autorisation : toujours rien')
    await bouton('Ouvrir le réglage').click()
    await page.evaluate(() => { window.__fx.autorise = true })
    await reprise()
    await page.waitForTimeout(400)
    verifier((await fx()).installateurOuvert === 1, '1m  retour du réglage APRÈS autorisation : l installateur démarre tout seul')
    verifier(/Touchez « Installer »/.test(await texte('.maj')), '1n  message d installation affiché', await texte('.maj'))
    verifier(await sansEchappement(), '1n2 aucun texte d échappement dans le message d installation', await texte('.maj'))
    await capture('06-installateur')
    await reprise(); await reprise()
    verifier((await fx()).installateurOuvert === 1, '1o  retour de l installateur (annulé par l utilisateur) : PAS de relance en boucle')
    await bouton('Installer').click()
    verifier((await fx()).installateurOuvert === 2, '1p  le bouton « Installer » relance l installateur à la demande')
    await bouton('Plus tard').click()
    verifier(await pasDeBandeau() === 0, '1q  « Plus tard » referme le bandeau')
    verifier(/2\.3\.0/.test(etat.trace.join(' ')) && /ababab/.test(etat.trace.join(' ')), '1r  l URL et l empreinte du manifeste sont transmises au téléchargement', etat.trace.filter((t) => t.startsWith('telecharger')).join(' ; '))

    // ── 2. Annulation pendant le téléchargement ────────────────────────────
    await ouvrir('cas=annule')
    await bandeau()
    await bouton('Télécharger').click()
    await page.waitForTimeout(700)
    await bouton('Annuler').click()
    await page.waitForFunction(() => /Version 2\.3\.0 disponible/.test(document.querySelector('.maj')?.textContent || ''))
    verifier(!/impossible/i.test(await texte('.maj')), '2a  « Annuler » ramène à la proposition, sans message d erreur')
    verifier((await fx()).ecouteurs === 0, '2b  l écouteur est retiré après l annulation')
    await capture('07-annule')

    // ── 3. Fichier corrompu → erreur explicite, reprise possible ──────────
    await ouvrir('cas=corrompu')
    await bandeau()
    await bouton('Télécharger').click()
    await page.waitForFunction(() => /Mise à jour impossible/.test(document.querySelector('.maj')?.textContent || ''))
    verifier(/empreinte différente/.test(await texte('.maj')), '3a  un fichier à l empreinte différente n est jamais proposé : message explicite', await texte('.maj'))
    verifier(await bouton('Réessayer').count() === 1 && await bouton('Plus tard').count() === 1, '3b  états « Réessayer » et « Plus tard » disponibles')
    await capture('08-corrompu')

    // ── 4. Taille inconnue : progression en méga-octets ────────────────────
    await ouvrir('cas=taille-inconnue')
    await bandeau()
    await bouton('Télécharger').click()
    await page.waitForTimeout(650)
    verifier(/\d+,\d Mo reçus/.test(await texte('.maj')), '4a  taille inconnue : progression en Mo reçus', await texte('.maj'))
    verifier(await page.locator('.maj-barre-inconnue').count() === 1, '4b  barre animée quand la taille est inconnue')
    await capture('09-taille-inconnue')

    // ── 5. Déjà autorisé : l installateur suit directement le téléchargement
    await ouvrir('cas=direct')
    await bandeau()
    await page.evaluate(() => { window.__fx.autorise = true })
    await bouton('Télécharger').click()
    await page.waitForFunction(() => window.__fx.installateurOuvert === 1)
    verifier(/Touchez « Installer »/.test(await texte('.maj')), '5a  installateur lancé directement après le téléchargement', await texte('.maj'))
    await capture('10-direct')

    // ── 6. L installateur échoue : le bandeau reste utilisable ─────────────
    await ouvrir('cas=install-erreur')
    await bandeau()
    await page.evaluate(() => { window.__fx.autorise = true })
    await bouton('Télécharger').click()
    await page.waitForSelector('.maj .maj-erreur')
    verifier(/Impossible de lancer/.test(await texte('.maj')), '6a  l échec de l installateur est expliqué', await texte('.maj'))
    verifier(await bouton('Installer').count() === 1 && await bouton('Plus tard').count() === 1, '6b  « Installer » et « Plus tard » restent disponibles')
    await capture('11-install-erreur')

    // ── 7. Contrôle manuel depuis Profil ────────────────────────────────────
    await ouvrir('manifeste=aucun')
    verifier(await pasDeBandeau() === 0, '7a  manifeste injoignable (404 partout) : pas de bandeau au démarrage')
    await onglet('Profil').click()
    await boutonProfil('Rechercher une mise à jour').click()
    await page.waitForFunction(() => /Vérification impossible|dernière version/.test(document.body.textContent || ''))
    verifier(/Vérification impossible pour le moment/.test(await texte('.pad')) && !/dernière version/.test(await texte('.pad')), '7b  serveur sans manifeste : « Vérification impossible », pas « à jour »', await texte('.pad'))

    await ouvrir('reseau=off')
    await onglet('Profil').click()
    await boutonProfil('Rechercher une mise à jour').click()
    await page.waitForFunction(() => /Vérification impossible|dernière version/.test(document.body.textContent || ''))
    const t7 = await texte('.pad')
    verifier(/Vérification impossible pour le moment/.test(t7) && !/dernière version/.test(t7), '7c  HORS LIGNE : « Vérification impossible », jamais « dernière version »', t7)
    await capture('12-hors-ligne')

    await ouvrir('versionCode=20200')
    await page.waitForTimeout(1200)
    verifier(await pasDeBandeau() === 0, '7d  manifeste de la MÊME version : pas de bandeau')
    await onglet('Profil').click()
    await boutonProfil('Rechercher une mise à jour').click()
    await page.waitForFunction(() => /Vous avez la dernière version/.test(document.body.textContent || ''))
    verifier(true, '7e  même version en ligne : « Vous avez la dernière version »')
    await capture('13-a-jour')

    await ouvrir('manifeste=invalide')
    await page.waitForTimeout(1200)
    verifier(await pasDeBandeau() === 0, '7f  manifeste invalide (serveur quelconque) : ignoré, pas de bandeau')
    await onglet('Profil').click()
    await boutonProfil('Rechercher une mise à jour').click()
    await page.waitForFunction(() => /Vérification impossible|dernière version/.test(document.body.textContent || ''))
    verifier(!/dernière version/.test(await texte('.pad')), '7h  manifeste invalide au contrôle manuel : pas « à jour » non plus', await texte('.pad'))

    await ouvrir('versionCode=20100')
    await page.waitForTimeout(1200)
    verifier(await pasDeBandeau() === 0, '7g  manifeste PLUS ANCIEN que la version installée : ignoré')
    await onglet('Profil').click()
    await boutonProfil('Rechercher une mise à jour').click()
    await page.waitForFunction(() => /dernière version/.test(document.body.textContent || ''))
    verifier(true, '7i  version plus ancienne en ligne : « Vous avez la dernière version »')

    // ── 8. Variante « play » (pas de mise à jour intégrée) ─────────────────
    await ouvrir('actif=0')
    await page.waitForTimeout(800)
    verifier(await pasDeBandeau() === 0, '8a  variante play : jamais de bandeau')
    await onglet('Profil').click()
    verifier(/reçoit ses mises à jour par sa boutique/.test(await texte('.pad')) && await boutonProfil('Rechercher une mise à jour').count() === 0, '8b  variante play : Profil l explique et ne propose pas de recherche', await texte('.pad'))

    // ── 8bis. Onglet Contrôle (v2.4.0) : segments + boîte d'envoi honnête ──
    // Le site ne sert pas encore le volet contrôle : l'écran doit le DIRE au
    // lieu d'inventer des chiffres, et la boîte d'envoi locale doit vivre.
    await ouvrir('cas=controle')
    await page.waitForTimeout(900)
    verifier(await onglet('Contrôle').count() === 1, '8c  l onglet Contrôle remplace Alertes')
    await onglet('Contrôle').click()
    await page.waitForTimeout(600)
    verifier(/contrôle — en attente du serveur/i.test(await texte('.pad')), '8d  sans contrôle servi par le site : message honnête, aucun chiffre inventé', await texte('.pad'))
    verifier(/mes actions/i.test(await texte('.pad')), '8e  la boîte d envoi « Mes actions » est visible')
    verifier(/Aucune action envoyée/.test(await texte('.pad')), '8f  boîte d envoi vide au départ')
    for (const s of ['Impayés', 'Performance', 'Trésorerie', 'Activité', 'Caisse']) {
      await page.locator('.chip', { hasText: s }).first().click()
      await page.waitForTimeout(150)
    }
    verifier(/recalculés par votre logiciel/.test(await texte('.pied')), '8g  les 5 segments du contrôle se naviguent sans erreur')
    await capture('14-controle-attente-serveur')
    // Appairage visible dans Profil (saisie du code du logiciel)
    await onglet('Profil').click()
    await page.waitForTimeout(400)
    verifier(/gérer depuis ce téléphone/i.test(await texte('.pad')), '8h  Profil propose l appairage (code du logiciel)')
    await capture('15-profil-appairage')

    verifier(erreurs.length === 0, '9   aucune erreur de console sur tout le parcours', erreurs.join(' | '))
    console.log('\n' + (echecs ? `✘ ${echecs} vérification(s) en échec` : `✔ toutes les vérifications passent — INSPECTER les captures : ${SORTIE}`))
    process.exitCode = echecs ? 1 : 0
  } finally {
    await app.close()
  }
})().catch((e) => { console.error('✘ pilote interrompu :', e.message); process.exit(2) })
