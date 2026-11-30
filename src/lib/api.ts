// FactSpeed Mobile — client API vers factspeed.com (contrat mobile 30/11).
// Authentification par la CLÉ DE LICENCE (x-license-key) : le serveur ne
// renvoie les données du tableau de bord qu'aux licences actives — les
// données métier sont poussées chaque jour par le logiciel de bureau
// (digest quotidien, voir electron/services/mobile-digest.js côté desktop).

const BASE = 'https://factspeed.com'

export interface StockBas {
  designation: string
  qty: number
  seuil: number
}

export interface VenteRecente {
  number: string
  date: string
  total: number
  client: string
}

export interface Dashboard {
  ca_jour: number
  ca_mois: number
  ventes_jour: number
  ventes_mois: number
  stock_bas: StockBas[]
  ventes_recentes: VenteRecente[]
  updated_at: string
}

export interface Relance {
  client: string
  type: 'impayé' | 'échéance'
  montant: number
  jours: number
}

export interface LicenceInfo {
  plan: string
  licensee: string
  expires_at: string | null
  perpetual: boolean
}

/** Clé de licence mémorisée sur l'appareil. */
export function cleMemorisee(): string {
  try { return localStorage.getItem('fs-cle') || '' } catch { return '' }
}
export function memoriserCle(cle: string) {
  try { localStorage.setItem('fs-cle', cle.trim()) } catch { /* jamais bloquant */ }
}

/** Appel authentifié par la clé de licence. */
async function appel(chemin: string): Promise<any> {
  const cle = cleMemorisee()
  const res = await fetch(BASE + chemin, {
    headers: cle ? { 'x-license-key': cle } : {},
    signal: AbortSignal.timeout(12000),
  })
  if (res.status === 403 || res.status === 401) throw new Error('LICENCE')
  if (res.status === 429) throw new Error('Trop de requêtes — réessayez dans quelques minutes')
  if (!res.ok) throw new Error('Serveur indisponible (' + res.status + ')')
  const j = await res.json()
  if (j?.ok === false) throw new Error(j?.message || 'Refus du serveur')
  return j
}

/** Vérifie la clé de licence auprès du serveur. */
export async function verifierCle(cle: string): Promise<LicenceInfo> {
  const res = await fetch(BASE + '/api/public/license/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ license_key: cle.trim(), key: cle.trim() }),
    signal: AbortSignal.timeout(12000),
  })
  const j = await res.json().catch(() => ({}))
  if (res.status !== 200 || j?.valid !== true) {
    throw new Error(j?.message || j?.reason === 'expired' ? 'Licence expirée — renouvelez sur factspeed.com' : 'Clé invalide ou inactive')
  }
  memoriserCle(cle.trim())
  return {
    plan: j.plan || '',
    licensee: j.client || j.customer || j.name || '',
    expires_at: j.expires_at ?? null,
    perpetual: !j.expires_at,
  }
}

/** Dashboard du jour (données poussées par le logiciel de bureau). */
export async function chargerDashboard(): Promise<Dashboard> {
  const j = await appel('/api/public/mobile/dashboard')
  return {
    ca_jour: Number(j.ca_jour) || 0,
    ca_mois: Number(j.ca_mois) || 0,
    ventes_jour: Number(j.ventes_jour) || 0,
    ventes_mois: Number(j.ventes_mois) || 0,
    stock_bas: Array.isArray(j.stock_bas) ? j.stock_bas : [],
    ventes_recentes: Array.isArray(j.ventes_recentes) ? j.ventes_recentes : [],
    updated_at: String(j.updated_at || ''),
  }
}

export async function chargerRelances(): Promise<Relance[]> {
  const j = await appel('/api/public/mobile/relances')
  return Array.isArray(j.relances) ? j.relances : []
}
