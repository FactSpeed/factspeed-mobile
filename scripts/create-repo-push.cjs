// création du dépôt GitHub FactSpeed/factspeed-mobile + push initial
const { execFileSync, spawnSync } = require('node:child_process')
const path = require('node:path')
const ROOT = path.resolve(__dirname, '..')

const tok = (() => {
  const r = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\n', encoding: 'utf8',
  })
  const m = (r.stdout || '').match(/^password=(.+)$/m)
  return m ? m[1].trim() : ''
})()
if (!tok) { console.error('pas de token'); process.exit(1) }

const api = (method, p, body) => {
  const r = spawnSync('curl', ['-s', '-X', method,
    '-H', 'user-agent: fx-mobile',
    '-H', 'authorization: Bearer ' + tok,
    '-H', 'accept: application/vnd.github+json',
    ...(body ? ['-d', JSON.stringify(body)] : []),
    'https://api.github.com' + p], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
  try { return { code: 0, j: JSON.parse(r.stdout || '{}') } } catch { return { code: 0, j: {} } }
}

const ex = (args, opts = {}) => execFileSync('git', args, { encoding: 'utf8', cwd: ROOT, ...opts })

// 1) créer le dépôt (public : Actions minutes gratuites + hébergement APK)
const cre = api('POST', '/orgs/FactSpeed/repos', {
  name: 'factspeed-mobile',
  description: 'FactSpeed Mobile — compagnon mobile officiel (Android APK + iOS) — © FactSpeed — By Infinity Pubkom',
  private: false,
  has_wiki: false,
})
console.log('create repo :', cre.j.full_name ? 'OK (' + (cre.j.private === false ? 'public' : 'privé') + ')' : JSON.stringify(cre.j).slice(0, 200))

// 2) remote + push
try { ex(['remote', 'remove', 'origin']) } catch { /* absent */ }
ex(['remote', 'add', 'origin', 'https://github.com/FactSpeed/factspeed-mobile.git'])
const push = spawnSync('git', ['push', '-u', 'origin', 'main'], {
  encoding: 'utf8', cwd: ROOT,
  env: { ...process.env, GIT_ASKPASS: 'echo', GIT_TERMINAL_PROMPT: '0' },
})
console.log('push :', (push.stdout || '').slice(0, 200), (push.stderr || '').slice(0, 300))
if (push.status !== 0) process.exit(1)
console.log('PUSH OK')
