// Libellés de formule (v2.4.1) : le serveur renvoie l'identifiant brut
// (« ae », « pro »…) — le badge de licence doit afficher un nom lisible.
import { describe, expect, it } from 'vitest'
import { libellePlan } from '../src/lib/api'

describe('libellePlan — formule lisible sur le badge de licence', () => {
  it('les 4 formules officielles ont leur libellé complet', () => {
    expect(libellePlan('ae')).toBe('Auto-Entrepreneur')
    expect(libellePlan('pro')).toBe('Pro')
    expect(libellePlan('duo')).toBe('Duo')
    expect(libellePlan('business')).toBe('Business')
  })
  it('insensible à la casse et aux espaces', () => {
    expect(libellePlan('AE')).toBe('Auto-Entrepreneur')
    expect(libellePlan(' Pro ')).toBe('Pro')
  })
  it('essai reconnu, inconnu et vide honnêtes', () => {
    expect(libellePlan('essai')).toBe('Essai')
    expect(libellePlan('trial')).toBe('Essai')
    expect(libellePlan('')).toBe('')
    expect(libellePlan('partenaire')).toBe('partenaire')
  })
})
