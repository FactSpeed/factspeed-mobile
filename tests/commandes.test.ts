// Gestion à distance (v2.4.0) — miroir mobile des règles du bureau :
// validation locale AVANT envoi (le bureau revalide tout), boîte d'envoi
// (statuts, annulation, réconciliation), identité d'appareil.
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  IDS_ACTIONS, MAX_LIGNES_DOCUMENT, MODES_REGLEMENT,
  annuler, empiler, hacher, lireBoite, marquer, reconcilier, validerPayload,
} from '../src/lib/commandes'

// localStorage + crypto.subtle absents de l'environnement node nu.
const stock = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => stock.get(k) ?? null,
  setItem: (k: string, v: string) => { stock.set(k, String(v)) },
  removeItem: (k: string) => { stock.delete(k) },
  clear: () => { stock.clear() },
})

describe('validation locale (miroir du bureau)', () => {
  it('client_creer : nom obligatoire, borné ; client_modifier exige un id', () => {
    const v = validerPayload('client_creer', { name: '  SARL Test ', phone: '0555' })
    expect(v.ok && v.payload?.name).toBe('SARL Test')
    expect(validerPayload('client_creer', { name: '  ' }).ok).toBe(false)
    expect(validerPayload('client_creer', { name: 'x'.repeat(300) }).payload?.name).toHaveLength(80)
    expect(validerPayload('client_modifier', { id: 3 }).ok).toBe(true)
    expect(validerPayload('client_modifier', { name: 'X' }).ok).toBe(false)
  })

  it('reglement : montant > 0, mode replié, date ISO seule', () => {
    const v = validerPayload('reglement', { documentId: 1, amount: 999.999, mode: 'traite', date: '2026-12-04' })
    expect(v.ok && v.payload?.amount).toBe(1000)
    expect(v.ok && v.payload?.mode).toBe('traite')
    const m = validerPayload('reglement', { documentId: 1, amount: 10, mode: 'bitcoin', date: 'nope' })
    expect(m.ok && m.payload?.mode).toBe('espèces')
    expect(m.ok && m.payload?.date).toBeUndefined()
    expect(validerPayload('reglement', { documentId: 1, amount: 0 }).ok).toBe(false)
  })

  it('document_brouillon : 4 types, lignes saines, plafond 30 lignes, TVA ≤ 100', () => {
    const ok = validerPayload('document_brouillon', { type: 'devis', clientId: 2, lines: [{ designation: 'Prestation', qty: 1, unitPriceHt: 100, tvaRate: 19 }] })
    expect(ok.ok).toBe(true)
    expect(validerPayload('document_brouillon', { type: 'avoir', clientId: 2, lines: [{ designation: 'x', qty: 1, unitPriceHt: 1, tvaRate: 0 }] }).ok).toBe(false)
    expect(validerPayload('document_brouillon', { type: 'facture', clientId: 2, lines: [] }).ok).toBe(false)
    const many = validerPayload('document_brouillon', { type: 'facture', clientId: 2, lines: Array.from({ length: 50 }, () => ({ designation: 'L', qty: 1, unitPriceHt: 1, tvaRate: 0 })) })
    expect(many.ok && (many.payload!.lines as unknown[]).length).toBe(MAX_LIGNES_DOCUMENT)
    expect(MODES_REGLEMENT).toContain('espèces')
    expect(IDS_ACTIONS).toHaveLength(7)
  })

  it('types hors périmètre refusés', () => {
    expect(validerPayload('documents:validate', {}).ok).toBe(false)
    expect(validerPayload('users:delete', {}).ok).toBe(false)
  })
})

describe('boîte d’envoi', () => {
  beforeEach(() => { stock.clear() })

  it('empiler → marquer → statuts visibles ; annulation impossible après application', () => {
    const o = empiler('client_creer', { name: 'Client A' }, 'Nouveau client : Client A')
    expect(lireBoite()).toHaveLength(1)
    expect(lireBoite()[0].statut).toBe('a_envoyer')
    marquer(o.id, 'en_attente')
    expect(lireBoite().find((x) => x.id === o.id)?.statut).toBe('en_attente')
    // Annulable tant que non appliqué → crée l'ordre compensateur
    const contre = annuler(o.id)
    expect(contre?.type).toBe('annuler')
    expect(lireBoite().find((x) => x.id === o.id)?.statut).toBe('annulee')
    // Appliqué → plus annulable
    const p = empiler('reglement', { documentId: 1, amount: 5 }, 'Règlement')
    marquer(p.id, 'appliquee')
    expect(annuler(p.id)).toBeNull()
  })

  it('réconcilie les résultats du logiciel (appliqué / refusé avec motif)', () => {
    const a = empiler('client_note', { clientId: 1, note: 'ok' }, 'Note client')
    const b = empiler('reglement', { documentId: 2, amount: 10 }, 'Règlement')
    reconcilier([
      { id: a.id, status: 'appliqué' },
      { id: b.id, status: 'refusé', error: 'Le montant dépasse le reste à payer' },
    ])
    const apres = lireBoite()
    expect(apres.find((x) => x.id === a.id)?.statut).toBe('appliquee')
    expect(apres.find((x) => x.id === b.id)?.statut).toBe('refusee')
    expect(apres.find((x) => x.id === b.id)?.erreur).toContain('reste à payer')
  })

  it('un résultat inconnu ne touche pas aux ordres annulés', () => {
    const o = empiler('client_creer', { name: 'X' }, 'X')
    annuler(o.id)
    reconcilier([{ id: o.id, status: 'appliqué' }])
    expect(lireBoite().find((x) => x.id === o.id)?.statut).toBe('annulee')
  })
})

describe('empreinte SHA-256 (Web Crypto)', () => {
  it('hex 64 minuscules, valeur connue', async () => {
    const h = await hacher('abc')
    expect(h).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(await hacher('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })
})
