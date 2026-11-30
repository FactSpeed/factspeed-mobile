// Messages d'erreur de la licence : le client doit savoir S'IL doit corriger
// sa clé, retenter plus tard, ou attendre une mise à jour du site. Mesuré sur
// factspeed.com le 30/11/2026 : /verify sans machine_id → 400 invalid_request.
import { describe, it, expect } from 'vitest'
import { motifRefus, formatterCle } from '../src/lib/api'

describe('motifRefus — la bonne explication pour chaque refus', () => {
  it('invalid_request (vérification depuis un téléphone) → la clé n est pas mise en cause', () => {
    expect(motifRefus({ valid: false, reason: 'invalid_request' })).toMatch(/pas encore la vérification depuis un téléphone/)
    expect(motifRefus({ valid: false, reason: 'invalid_request' })).toMatch(/clé n.est pas en cause/)
  })
  it('clé inconnue / expirée / désactivée / poste non activé → motifs distincts', () => {
    expect(motifRefus({ reason: 'not_found' })).toMatch(/Clé inconnue/)
    expect(motifRefus({ reason: 'invalid_key' })).toMatch(/Clé inconnue/)
    expect(motifRefus({ reason: 'expired' })).toMatch(/expirée/)
    expect(motifRefus({ reason: 'suspended' })).toMatch(/désactivée/)
    expect(motifRefus({ reason: 'revoked' })).toMatch(/désactivée/)
    expect(motifRefus({ reason: 'machine_not_activated' })).toMatch(/logiciel de bureau/)
  })
  it('raison inconnue → message du serveur, sinon message neutre avec le contact', () => {
    expect(motifRefus({ reason: 'xyz', message: 'Détail du serveur' })).toBe('Détail du serveur')
    expect(motifRefus({})).toMatch(/contact@factspeed\.com/)
    expect(motifRefus(null)).toMatch(/contact@factspeed\.com/)
  })
})

describe('une clé complète et une seule forme part au serveur', () => {
  it('la clé normalisée est toujours FS-XXXX-XXXX-XXXX-XXXX', () => {
    for (const saisie of ['fs abcd 1234 efgh 5678', 'FSABCD1234EFGH5678', 'FS-ABCD-1234-EFGH-5678']) {
      expect(formatterCle(saisie)).toBe('FS-ABCD-1234-EFGH-5678')
    }
  })
})
