// TEL-FORMAT — auto-tirets de la clé de licence (demande auteur 30/11 :
// « quand on écrit la licence sur l'app mobile il faut auto-ajouter les - »).
// Saisie progressive + collage SANS tirets + cas bizarres.
import { describe, it, expect } from 'vitest'
import { formatterCle } from '../src/lib/api'

describe('auto-tirets de la clé de licence', () => {
  it('saisie progressive : les tirets apparaissent tous les 4 caractères', () => {
    expect(formatterCle('F')).toBe('F')
    expect(formatterCle('FS')).toBe('FS')
    expect(formatterCle('FSA')).toBe('FS-A')
    expect(formatterCle('FSABCD')).toBe('FS-ABCD')
    expect(formatterCle('FSABCDE')).toBe('FS-ABCD-E')
  })
  it('clé complète → format officiel exact', () => {
    expect(formatterCle('FSABCD1234EFGH5678')).toBe('FS-ABCD-1234-EFGH-5678')
    expect(formatterCle('fs-abcd-1234-efgh-5678')).toBe('FS-ABCD-1234-EFGH-5678')
  })
  it('collage sans tirets / avec espaces / avec caractères parasites → nettoyé', () => {
    expect(formatterCle('  fs abcd 1234 efgh 5678  ')).toBe('FS-ABCD-1234-EFGH-5678')
    expect(formatterCle('fs/abcd:1234')).toBe('FS-ABCD-1234')
    expect(formatterCle('FS=AB+CD')).toBe('FS-ABCD')
  })
  it('borne : au-delà de 16 caractères après FS → tronqué (22 max affichés)', () => {
    expect(formatterCle('FSABCDEFGHIJKLMNOPQRST')).toBe('FS-ABCD-EFGH-IJKL-MNOP')
    expect(formatterCle('FSABCDEFGHIJKL')).toBe('FS-ABCD-EFGH-IJKL')
  })
  it('vide → vide', () => {
    expect(formatterCle('')).toBe('')
  })
})
