// Surveille la dernière run CI du dépôt mobile jusqu'à la fin, puis télécharge
// l'APK (artefact) et le pose sur le Bureau. Codes de sortie : 0 = APK livré,
// 1 = CI en échec, 2 = délai dépassé, 3 = artefact introuvable.
// Réseau local instable vers GitHub : chaque appel est retenté.
// Usage : node tools/ci-livrer-apk.cjs [chemin de sortie] [n° de run minimale] [début du sha]
//   ex. : node tools/ci-livrer-apk.cjs "%USERPROFILE%\Desktop\FactSpeed-Mobile.apk" 13 a40e42d
const https = require('node:https')
const { spawnSync, execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const BUREAU = path.join(os.homedir(), 'Desktop')
const SORTIE = process.argv[2] || path.join(BUREAU, 'FactSpeed-Mobile.apk')
const ATTENDU = Number(process.argv[3] || 0) // sha de départ : attendre une run PLUS RÉCENTE
const cred = spawnSync('git', ['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n', encoding: 'utf8' })
const tok = ((cred.stdout || '').match(/^password=(.+)$/m) || [])[1]
if (!tok) { console.log('pas de jeton GitHub'); process.exit(4) }

// Réseau local parfois instable : chaque appel est retenté jusqu'à réussir.
const api = async (p) => {
  for (let i = 1; ; i++) {
    try {
      return await new Promise((res, rej) => {
        const req = https.request({ host: 'api.github.com', path: p, headers: { 'user-agent': 'fx', authorization: 'Bearer ' + tok }, timeout: 25000 }, (r) => {
          let d = ''
          r.on('data', (c) => { d += c })
          r.on('end', () => { try { res({ code: r.statusCode, json: d ? JSON.parse(d) : {} }) } catch (e) { rej(e) } })
        })
        req.on('timeout', () => { req.destroy(new Error('délai')) })
        req.on('error', rej)
        req.end()
      })
    } catch (e) {
      if (i % 10 === 1) console.log('réseau :', sansJeton(e.message), '· nouvelle tentative')
      await pause(15000)
    }
  }
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

// Le jeton ne doit JAMAIS apparaître dans une sortie : ni sur la ligne de
// commande de curl (visible dans la liste des processus ET reprise en clair
// dans le message d'erreur de Node), ni dans un message d'erreur. Il passe
// par la configuration lecture seule de curl (entrée standard) et toute
// sortie est filtrée.
const sansJeton = (s) => String(s).split(tok).join('***').replace(/gh[opusr]_[A-Za-z0-9]{10,}/g, '***')
const telecharger = (url, dest) => {
  for (let i = 1; i <= 8; i++) {
    const r = spawnSync('curl', ['-sSL', '--retry', '3', '--retry-all-errors', '--retry-delay', '5', '--connect-timeout', '20', '--max-time', '240', '-K', '-', '-o', dest, url],
      { input: 'user-agent = "fx"\nheader = "authorization: Bearer ' + tok + '"\n', encoding: 'utf8' })
    if (r.status === 0 && fs.existsSync(dest) && fs.statSync(dest).size > 0) return
    console.log(`téléchargement : tentative ${i}/8 infructueuse${r.status ? ' (code ' + r.status + ')' : ''}`)
    fs.rmSync(dest, { force: true })
  }
  throw new Error('archive de la CI introuvable après 8 tentatives (réseau)')
}

;(async () => {
  const debut = Date.now()
  let run = null
  while (Date.now() - debut < 15 * 60e3) {
    const r = await api('/repos/FactSpeed/factspeed-mobile/actions/runs?per_page=3')
    const candidats = (r.json.workflow_runs || []).filter((w) => w.head_branch === 'main')
    const w = candidats[0]
    if (w && w.run_number > ATTENDU) { run = w; if (w.status === 'completed') break }
    else if (w && w.head_sha.startsWith(process.argv[4] || '@@')) { run = w; if (w.status === 'completed') break }
    await pause(20000)
  }
  if (!run) { console.log('délai dépassé : aucune run repérée'); process.exit(2) }
  console.log('CI :', run.conclusion || run.status, '· run', run.run_number, '· commit', run.head_sha.slice(0, 8))
  if (run.status !== 'completed') { console.log('délai dépassé : encore', run.status); process.exit(2) }
  if (run.conclusion !== 'success') {
    const jobs = await api('/repos/FactSpeed/factspeed-mobile/actions/runs/' + run.id + '/jobs')
    for (const j of jobs.json.jobs || []) for (const s of j.steps || []) if (s.conclusion === 'failure') console.log('étape en échec :', s.name)
    process.exit(1)
  }
  const arts = await api('/repos/FactSpeed/factspeed-mobile/actions/runs/' + run.id + '/artifacts')
  const a = (arts.json.artifacts || [])[0]
  if (!a) { console.log('pas d artefact'); process.exit(3) }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-apk-'))
  const zip = path.join(tmp, 'apk.zip')
  telecharger(a.archive_download_url, zip)
  console.log('archive :', fs.statSync(zip).size, 'octets')
  execFileSync('powershell', ['-NoProfile', '-Command', "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory('" + zip + "', '" + path.join(tmp, 'ex') + "')"], { stdio: 'pipe' })
  const apk = path.join(tmp, 'ex', 'FactSpeed-Mobile.apk')
  if (!fs.existsSync(apk)) { console.log('APK absent de l archive'); process.exit(3) }
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true })
  fs.copyFileSync(apk, SORTIE)
  fs.rmSync(tmp, { recursive: true, force: true })
  console.log('APK LIVRÉ :', SORTIE, '·', fs.statSync(SORTIE).size, 'octets')
  process.exit(0)
})().catch((e) => { console.log('erreur', sansJeton(e && e.message)); process.exit(5) })
