// FactSpeed Mobile — gestion à distance (v2.4.0, MOBILE-004).
// Miroir MOBILE de shared/remote-commands.mjs du bureau : mêmes types
// d'ordres, mêmes bornes — le téléphone valide AVANT d'envoyer, le bureau
// REVALIDE tout avant d'exécuter (jamais l'inverse).
// L'appareil possède un identifiant + un secret générés localement : le
// secret ne quitte JAMAIS le téléphone (seule son empreinte SHA-256 part à
// l'appairage, le secret authentifie chaque dépôt d'ordre).

export type TypeOrdre =
  | 'client_creer' | 'client_modifier' | 'client_note' | 'reglement'
  | 'document_brouillon' | 'relance_faite' | 'stock_ajustement' | 'pair' | 'annuler'

export const IDS_ACTIONS: TypeOrdre[] = [
  'client_creer', 'client_modifier', 'client_note', 'reglement',
  'document_brouillon', 'relance_faite', 'stock_ajustement',
]
export const DOCUMENT_TYPES_MOBILES = ['devis', 'proforma', 'facture', 'bl'] as const
export const MODES_REGLEMENT = ['espèces', 'chèque', 'virement', 'CCP', 'carte', 'traite'] as const
export const MAX_LIGNES_DOCUMENT = 30

const txt = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max)
const entier = (v: unknown): number | null => { const n = Number(v); return Number.isInteger(n) ? n : null }
const dec2 = (v: unknown) => Math.round((Number(v) + Number.EPSILON) * 100) / 100

export interface ResultatValidation { ok: boolean; payload?: Record<string, unknown>; erreur?: string }

/** Valide et borne le payload d'un ordre AVANT envoi (miroir du bureau). */
export function validerPayload(type: TypeOrdre, p: Record<string, unknown> = {}): ResultatValidation {
  if (type === 'client_creer' || type === 'client_modifier') {
    if (type === 'client_creer' && !txt(p.name, 80)) return { ok: false, erreur: 'Le nom du client est obligatoire' }
    if (type === 'client_modifier' && entier(p.id) == null) return { ok: false, erreur: 'Fiche client introuvable' }
    const out: Record<string, unknown> = {}
    if (entier(p.id) != null) out.id = entier(p.id)
    if (txt(p.name, 80)) out.name = txt(p.name, 80)
    if (p.type === 'particulier' || p.type === 'entreprise') out.type = p.type
    for (const [k, max] of [['phone', 20], ['whatsapp', 16], ['address', 160], ['wilaya', 4], ['commune', 60], ['rc', 30], ['nif', 20], ['nis', 20], ['ai', 20], ['email', 120], ['notes', 500]] as const) {
      if (txt(p[k], max)) out[k] = txt(p[k], max)
    }
    return { ok: true, payload: out }
  }
  if (type === 'client_note') {
    const note = txt(p.note, 500)
    if (entier(p.clientId) == null) return { ok: false, erreur: 'Client introuvable' }
    if (!note) return { ok: false, erreur: 'Note vide' }
    return { ok: true, payload: { clientId: entier(p.clientId), note } }
  }
  if (type === 'reglement') {
    const amount = dec2(p.amount)
    if (!Number.isFinite(amount) || !(amount > 0)) return { ok: false, erreur: 'Montant invalide' }
    if (entier(p.documentId) == null) return { ok: false, erreur: 'Document introuvable' }
    const payload: Record<string, unknown> = {
      documentId: entier(p.documentId), amount,
      mode: (MODES_REGLEMENT as readonly string[]).includes(String(p.mode)) ? p.mode : 'espèces',
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) payload.date = String(p.date)
    if (txt(p.checkNumber, 40)) payload.checkNumber = txt(p.checkNumber, 40)
    if (txt(p.bank, 60)) payload.bank = txt(p.bank, 60)
    if (txt(p.notes, 200)) payload.notes = txt(p.notes, 200)
    return { ok: true, payload }
  }
  if (type === 'document_brouillon') {
    if (!(DOCUMENT_TYPES_MOBILES as readonly string[]).includes(String(p.type))) return { ok: false, erreur: 'Type de document non autorisé' }
    if (entier(p.clientId) == null) return { ok: false, erreur: 'Client introuvable' }
    const lignes = Array.isArray(p.lines) ? p.lines.slice(0, MAX_LIGNES_DOCUMENT) : []
    if (!lignes.length) return { ok: false, erreur: 'Le document doit contenir au moins une ligne' }
    const lines: Record<string, unknown>[] = []
    for (const l of lignes as Record<string, unknown>[]) {
      const designation = txt(l?.designation, 120)
      const qty = Number(l?.qty); const prix = Number(l?.unitPriceHt); const tva = Number(l?.tvaRate)
      if (!designation) return { ok: false, erreur: 'Désignation manquante sur une ligne' }
      if (!(qty > 0) || !(prix >= 0) || !(tva >= 0 && tva <= 100)) return { ok: false, erreur: 'Quantité ou prix invalide' }
      lines.push({ designation, qty, unitPriceHt: dec2(prix), tvaRate: tva })
    }
    return { ok: true, payload: { type: String(p.type), clientId: entier(p.clientId), lines } }
  }
  if (type === 'relance_faite') {
    if (entier(p.documentId) == null) return { ok: false, erreur: 'Document introuvable' }
    return { ok: true, payload: { ids: [entier(p.documentId)] } }
  }
  if (type === 'stock_ajustement') {
    if (entier(p.productId) == null) return { ok: false, erreur: 'Produit introuvable' }
    const q = Number(p.nouvelleQte)
    if (!(q >= 0)) return { ok: false, erreur: 'Quantité invalide' }
    const motif = txt(p.motif, 200)
    if (!motif) return { ok: false, erreur: 'Motif obligatoire' }
    const payload: Record<string, unknown> = { product_id: entier(p.productId), nouvelle_qte: Math.round(q), note: motif }
    if (entier(p.depotId) != null) payload.depot_id = entier(p.depotId)
    return { ok: true, payload }
  }
  return { ok: false, erreur: 'type_inconnu' }
}

// ── Identité de l'appareil (générée une fois, jamais sortie en clair) ─────

export interface IdentiteAppareil { deviceId: string; secret: string; secretHash: string; nom: string }

function octetsAleatoires(n: number): string {
  const b = new Uint8Array(n)
  crypto.getRandomValues(b)
  return [...b].map((x) => x.toString(36).padStart(2, '0')).join('').slice(0, n * 2)
}

/** sha256 hex via Web Crypto. */
export async function hacher(texte: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(texte || '')))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Identité de CET appareil : id + secret aléatoires, nom modifiable,
 *  empreinte du secret (seule chose qui transite à l'appairage). */
export async function identiteAppareil(nom?: string): Promise<IdentiteAppareil> {
  let deviceId = ''
  let secret = ''
  try {
    deviceId = localStorage.getItem('fs-appareil-id') || ''
    secret = localStorage.getItem('fs-appareil-secret') || ''
  } catch { /* stockage indisponible */ }
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(deviceId) || secret.length < 24) {
    deviceId = 'dev_' + octetsAleatoires(12)
    secret = octetsAleatoires(24)
    try { localStorage.setItem('fs-appareil-id', deviceId); localStorage.setItem('fs-appareil-secret', secret) } catch { /* quota */ }
  }
  const nomStocke = nom ?? (() => { try { return localStorage.getItem('fs-appareil-nom') || '' } catch { return '' } })()
  if (nom && nomStocke) { try { localStorage.setItem('fs-appareil-nom', txt(nom, 40)) } catch { /* quota */ } }
  return { deviceId, secret, secretHash: await hacher(secret), nom: txt(nomStocke, 40) || 'Téléphone Android' }
}

// ── Boîte d'envoi : file locale, statuts, annulation avant application ────

export type StatutOrdre = 'a_envoyer' | 'en_attente' | 'appliquee' | 'refusee' | 'annulee'

export interface OrdreBoite {
  id: string
  type: TypeOrdre
  payload: Record<string, unknown>
  libelle: string
  creeLe: string
  statut: StatutOrdre
  erreur?: string
  majLe?: string
}

const CLE_BOITE = 'fs-boite-envoi'

export function lireBoite(): OrdreBoite[] {
  try {
    const brut = localStorage.getItem(CLE_BOITE)
    const list = brut ? JSON.parse(brut) : []
    return Array.isArray(list) ? list.slice(-100) : []
  } catch { return [] }
}
function ecrireBoite(list: OrdreBoite[]) {
  try { localStorage.setItem(CLE_BOITE, JSON.stringify(list.slice(-100))) } catch { /* quota */ }
}

/** Ajoute un ordre validé à la boîte (statut « à envoyer »). */
export function empiler(type: TypeOrdre, payload: Record<string, unknown>, libelle: string): OrdreBoite {
  const ordre: OrdreBoite = {
    id: 'cmd_' + octetsAleatoires(10) + Date.now().toString(36),
    type, payload, libelle: txt(libelle, 80),
    creeLe: new Date().toISOString(), statut: 'a_envoyer',
  }
  ecrireBoite([...lireBoite(), ordre])
  return ordre
}

/** Marque un ordre (envoyé → en attente du logiciel). */
export function marquer(id: string, statut: StatutOrdre, erreur?: string) {
  ecrireBoite(lireBoite().map((o) => o.id === id
    ? { ...o, statut, erreur: txt(erreur, 160) || undefined, majLe: new Date().toISOString() }
    : o))
}

/** Annule un ordre PAS ENCORE appliqué (localement + ordre « annuler »). */
export function annuler(id: string): OrdreBoite | null {
  const cible = lireBoite().find((o) => o.id === id)
  if (!cible || cible.statut === 'appliquee' || cible.statut === 'annulee') return null
  marquer(id, 'annulee')
  const contre = empiler('annuler', { targetId: id }, 'Annulation : ' + cible.libelle)
  return contre
}

/** Réconcilie la boîte avec les résultats renvoyés par le site. */
export function reconcilier(resultats: { id: string; status: string; error?: string }[]) {
  if (!Array.isArray(resultats) || !resultats.length) return
  const parId = new Map(resultats.map((r) => [String(r.id), r]))
  ecrireBoite(lireBoite().map((o) => {
    const r = parId.get(o.id)
    if (!r || o.statut === 'annulee') return o
    if (r.status === 'appliqué') return { ...o, statut: 'appliquee', erreur: undefined, majLe: new Date().toISOString() }
    if (r.status === 'refusé') return { ...o, statut: 'refusee', erreur: txt(r.error, 160), majLe: new Date().toISOString() }
    return o
  }))
}
