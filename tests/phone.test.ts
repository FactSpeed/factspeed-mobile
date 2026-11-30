// Numéros de téléphone → format WhatsApp (les fiches du bureau sont saisies
// librement). Pays par défaut : Algérie (+213).
import { describe, it, expect } from 'vitest'
import { numeroWhatsApp, telAffiche } from '../src/lib/phone'

describe('numeroWhatsApp', () => {
  it('numéros algériens saisis de toutes les façons → même format international', () => {
    expect(numeroWhatsApp('0550 123 456')).toBe('213550123456')
    expect(numeroWhatsApp('550 123 456')).toBe('213550123456') // saisi sous le préfixe +213 du formulaire
    expect(numeroWhatsApp('+213 550 123 456')).toBe('213550123456')
    expect(numeroWhatsApp('+213 0550 123 456')).toBe('213550123456') // 0 en trop toléré
    expect(numeroWhatsApp('00213 550 123 456')).toBe('213550123456')
    expect(numeroWhatsApp('0770600957')).toBe('213770600957')
  })
  it('fixe (8 chiffres) accepté', () => {
    expect(numeroWhatsApp('041 12 34 56')).toBe('21341123456')
  })
  it('vide, lettres, trop court → chaîne vide (bouton désactivé, jamais un envoi sans destinataire)', () => {
    expect(numeroWhatsApp('')).toBe('')
    expect(numeroWhatsApp('abc')).toBe('')
    expect(numeroWhatsApp('0550')).toBe('')
  })
})

describe('telAffiche', () => {
  it('chiffres locaux regroupés par deux', () => {
    expect(telAffiche('0550123456')).toBe('05 50 12 34 56')
    expect(telAffiche('+213 550 123 456')).toBe('05 50 12 34 56')
    expect(telAffiche('')).toBe('')
  })
})
