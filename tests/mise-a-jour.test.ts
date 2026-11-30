// Mise à jour de l'application — logique PURE (src/lib/maj-logique.ts). Un
// manifeste corrompu, incomplet ou pointant vers un autre serveur ne doit
// JAMAIS aboutir à l'installation d'un fichier : ces tests sont la preuve.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  HOTES_AUTORISES, INTERVALLE_VERIFICATION_MS, choisirManifest, doitVerifier, majDisponible, texteProgression,
  urlAutorisee, validerManifest,
} from '../src/lib/maj-logique'
import { ADRESSES_MANIFEST } from '../src/lib/maj'

const VALIDE = {
  version: '2.3.0',
  versionCode: 20300,
  apkUrl: 'https://github.com/FactSpeed/factspeed-mobile/releases/download/v2.3.0/FactSpeed-Mobile-2.3.0.apk',
  sha256: 'ab'.repeat(32),
  size: 3731988,
  publishedAt: '2026-12-01T10:00:00.000Z',
  notes: ['Une nouveauté', 'Une correction'],
}

describe('validerManifest — ce qui est accepté', () => {
  it('un manifeste complet est accepté tel quel', () => {
    expect(validerManifest(VALIDE)).toEqual({
      version: '2.3.0', versionCode: 20300, apkUrl: VALIDE.apkUrl, sha256: 'ab'.repeat(32), taille: 3731988,
      publieLe: '2026-12-01T10:00:00.000Z', notes: ['Une nouveauté', 'Une correction'],
    })
  })
  it('l empreinte est normalisée en minuscules ; la taille et les notes sont facultatives', () => {
    const m = validerManifest({ ...VALIDE, sha256: 'AB'.repeat(32) })
    expect(m?.sha256).toBe('ab'.repeat(32))
    const sans = validerManifest({ version: '2.3.0', versionCode: 20300, apkUrl: VALIDE.apkUrl, sha256: VALIDE.sha256 })
    expect(sans).toEqual({ version: '2.3.0', versionCode: 20300, apkUrl: VALIDE.apkUrl, sha256: VALIDE.sha256, taille: null, publieLe: '', notes: [] })
  })
  it('une taille absente, nulle ou négative vaut « inconnue »', () => {
    expect(validerManifest({ ...VALIDE, size: -1 })?.taille).toBeNull()
    expect(validerManifest({ ...VALIDE, size: 0 })?.taille).toBeNull()
    expect(validerManifest({ ...VALIDE, size: '12' })?.taille).toBe(12)
  })
  it('les notes sont bornées à 8 lignes de texte', () => {
    const m = validerManifest({ ...VALIDE, notes: ['a', 42, '', ...Array.from({ length: 10 }, (_, i) => 'n' + i)] })
    expect(m?.notes).toHaveLength(8)
    expect(m?.notes[0]).toBe('a')
    expect(m?.notes[1]).toBe('42')
    expect(validerManifest({ ...VALIDE, notes: 'texte' })?.notes).toEqual([])
  })
})

describe('validerManifest — ce qui est REFUSÉ (jamais d installation)', () => {
  const refus = (brut: unknown) => expect(validerManifest(brut)).toBeNull()

  it('rien, ou pas un objet', () => {
    for (const brut of [null, undefined, '', 'x', 0, 42, [], true]) refus(brut)
  })
  it('versionCode absent, nul, négatif, fractionnaire ou texte', () => {
    refus({ ...VALIDE, versionCode: undefined })
    refus({ ...VALIDE, versionCode: 0 })
    refus({ ...VALIDE, versionCode: -20300 })
    refus({ ...VALIDE, versionCode: 20300.5 })
    refus({ ...VALIDE, versionCode: 'vingt' })
  })
  it('numéro de version absent ou mal formé', () => {
    for (const version of ['', '2.3', 'v2.3.0', '2.3.0.1', '2.3.0-beta', '2..3.0']) refus({ ...VALIDE, version })
  })
  it('adresse absente, non HTTPS, ou d un serveur hors liste — y compris les imitations', () => {
    const refusees = [
      '', 'ftp://github.com/x.apk', 'http://github.com/x.apk', 'http://factspeed.com/x.apk',
      'https://evil.example/x.apk', 'https://factspeed.com.evil.example/x.apk', 'https://evilfactspeed.com/x.apk',
      'https://factspeed.com@evil.example/x.apk', 'https://github.com:pass@evil.example/x.apk',
      'https://mobile.factspeed.com/x.apk', 'https://raw.github.com/x.apk', 'file:///sdcard/x.apk',
      'https://github.com.evil.example/x.apk', 'javascript:alert(1)',
    ]
    for (const apkUrl of refusees) refus({ ...VALIDE, apkUrl })
  })
  it('empreinte absente, trop courte, non hexadécimale', () => {
    for (const sha256 of ['', undefined, 'ab'.repeat(31), 'ab'.repeat(33), 'z'.repeat(64), 'ab '.repeat(21).trim()]) refus({ ...VALIDE, sha256 })
  })
  it('un champ supplémentaire inconnu est ignoré, pas recopié', () => {
    const m = validerManifest({ ...VALIDE, url: 'https://evil.example/x.apk', versionCode: '20300' })
    expect(m?.apkUrl).toBe(VALIDE.apkUrl)
    expect(m).not.toHaveProperty('url')
    expect(m?.versionCode).toBe(20300)
  })
})

describe('urlAutorisee — HTTPS et serveur de la liste, rien d autre', () => {
  it('chaque serveur autorisé passe en HTTPS', () => {
    for (const hote of HOTES_AUTORISES) {
      expect(urlAutorisee(`https://${hote}/x.apk`), hote).toBe(true)
      expect(urlAutorisee(`https://${hote.toUpperCase()}/x.apk`), hote).toBe(true)
      expect(urlAutorisee(`http://${hote}/x.apk`), hote).toBe(false)
    }
  })
  it('un autre serveur, une adresse invalide ou une imitation sont refusés', () => {
    for (const a of ['https://example.com/x', 'https://' + HOTES_AUTORISES[0] + '.example.com/x', 'pas une adresse', '', 'https://user@github.com:abc/x']) {
      expect(urlAutorisee(a), a).toBe(false)
    }
  })
  it('la liste JS et la liste du plugin natif Java sont IDENTIQUES (deux contrôles, un seul accord)', () => {
    const j = fs.readFileSync(path.join(process.cwd(), 'android/app/src/main/java/com/factspeed/mobile/AppUpdatePlugin.java'), 'utf8')
    const debut = j.indexOf('HOTES_AUTORISES = new HashSet')
    const bloc = j.slice(debut, j.indexOf('));', debut))
    const hotes = [...bloc.matchAll(/"([a-z.-]+)"/g)].map((m) => m[1])
    expect(hotes).toHaveLength(HOTES_AUTORISES.length)
    expect(hotes.sort()).toEqual([...HOTES_AUTORISES].sort())
  })
  it('les adresses où l application cherche le manifeste sont elles-mêmes autorisées', () => {
    expect(ADRESSES_MANIFEST.length).toBeGreaterThanOrEqual(2)
    for (const a of ADRESSES_MANIFEST) expect(urlAutorisee(a), a).toBe(true)
  })
})

describe('majDisponible / choisirManifest — plus récent seulement, jamais de retour arrière', () => {
  const m = (versionCode: number) => ({ ...validerManifest(VALIDE)!, versionCode })
  it('proposée seulement si STRICTEMENT plus récente que la version installée', () => {
    expect(majDisponible(m(20300), 20200)).toBe(true)
    expect(majDisponible(m(20200), 20200)).toBe(false) // même version
    expect(majDisponible(m(20100), 20200)).toBe(false) // retour arrière
  })
  it('entre plusieurs manifestes, le plus récent ; rien si la liste est vide ou invalide', () => {
    expect(choisirManifest([null, m(20300), null, m(20400), m(20200)])?.versionCode).toBe(20400)
    expect(choisirManifest([null, null])).toBeNull()
    expect(choisirManifest([])).toBeNull()
  })
})

describe('doitVerifier — au démarrage, puis au plus tôt toutes les heures', () => {
  it('jamais vérifié → oui ; moins d une heure → non ; une heure pleine → oui', () => {
    expect(doitVerifier(0, 1000)).toBe(true)
    expect(doitVerifier(1000, 1000 + INTERVALLE_VERIFICATION_MS - 1)).toBe(false)
    expect(doitVerifier(1000, 1000 + INTERVALLE_VERIFICATION_MS)).toBe(true)
  })
  it('un compteur vide (stockage indisponible) ne bloque jamais le contrôle', () => {
    expect(doitVerifier(0, 5000000)).toBe(true)
  })
})

describe('texteProgression', () => {
  it('un pourcentage borné à 100 quand la taille est connue', () => {
    expect(texteProgression(0, 100)).toBe('0 %')
    expect(texteProgression(42, 100)).toBe('42 %')
    expect(texteProgression(150, 100)).toBe('100 %')
  })
  it('des méga-octets reçus quand la taille est inconnue', () => {
    expect(texteProgression(1048576, -1)).toBe('1,0 Mo reçus')
    expect(texteProgression(1572864, 0)).toBe('1,5 Mo reçus')
    expect(texteProgression(0, -1)).toBe('0,0 Mo reçus')
  })
})
