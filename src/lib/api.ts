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

export interface PointCa7j {
  date: string
  ca: number
  ventes: number
}

export interface DocumentRecent {
  number: string
  type: string
  date: string
  client: string
  total: number
  mode: string
}

export interface Relance {
  client: string
  phone: string
  type: 'impayé' | 'échéance'
  montant: number
  jours: number
}

export interface ClientMobile {
  name: string
  phone: string
  solde: number
}

export interface ProduitMobile {
  designation: string
  reference: string
  prix: number
  stock: number
  seuil: number
}

export interface Entreprise {
  name: string
  legalForm: string
  phone: string
  email: string
  address: string
  city: string
  wilaya: string
  nif: string
  rc: string
}

export interface Dashboard {
  ca_jour: number
  ca_mois: number
  ventes_jour: number
  ventes_mois: number
  ca_7j: PointCa7j[]
  stock_bas: StockBas[]
  ventes_recentes: VenteRecente[]
  documents: DocumentRecent[]
  relances: Relance[]
  clients: ClientMobile[]
  produits: ProduitMobile[]
  entreprise: Entreprise
  updated_at: string
}

export interface LicenceInfo {
  plan: string
  licensee: string
  expires_at: string | null
  perpetual: boolean
}

/** Libellé de formule lisible (le serveur renvoie l'identifiant brut : ae,
 *  pro, duo, business). Miroir minimal du planLabel du bureau (src/lib/plan.ts) —
 *  v2.4.1 : sans lui, un client Auto-Entrepreneur voyait « ae » sur son badge. */
const PLANS: Record<string, string> = { ae: 'Auto-Entrepreneur', pro: 'Pro', duo: 'Duo', business: 'Business' }
export function libellePlan(p: string): string {
  const s = String(p || '').trim().toLowerCase()
  if (PLANS[s]) return PLANS[s]
  if (s.includes('essai') || s.includes('trial')) return 'Essai'
  return String(p || '').trim()
}

/** Clé de licence mémorisée sur l'appareil. */
export function cleMemorisee(): string {
  try { return localStorage.getItem('fs-cle') || '' } catch { return '' }
}
export function memoriserCle(cle: string) {
  try { localStorage.setItem('fs-cle', cle.trim()) } catch { /* jamais bloquant */ }
}

/** Dernière vérification RÉUSSIE de la clé (formule, titulaire, échéance) :
 *  elle permet d'ouvrir l'application sans attendre le réseau. Les données,
 *  elles, ne s'affichent que si le serveur accepte la clé. */
export function licenceMemorisee(): LicenceInfo | null {
  try {
    const brut = localStorage.getItem('fs-licence')
    if (!brut) return null
    const j = JSON.parse(brut)
    return { plan: String(j?.plan || ''), licensee: String(j?.licensee || ''), expires_at: j?.expires_at ?? null, perpetual: !!j?.perpetual }
  } catch { return null }
}
export function memoriserLicence(info: LicenceInfo) {
  try { localStorage.setItem('fs-licence', JSON.stringify(info)) } catch { /* jamais bloquant */ }
}
/** Oublie la clé ET tout ce qui en dépend (déconnexion, ou clé refusée). */
export function oublierLicence() {
  try { for (const k of ['fs-cle', 'fs-licence', 'fs-cache-dashboard']) localStorage.removeItem(k) } catch { /* rien */ }
}

// Catégories d'échec de la vérification — l'app ne réagit pas de la même
// façon : seule « refus » (le serveur connaît la clé et la refuse) efface la
// clé enregistrée ; les autres gardent tout et seront retentées.
export type CategorieErreurLicence = 'reseau' | 'serveur' | 'refus' | 'demande'
export class ErreurLicence extends Error {
  categorie: CategorieErreurLicence
  constructor(message: string, categorie: CategorieErreurLicence) {
    super(message)
    this.name = 'ErreurLicence'
    this.categorie = categorie
  }
}
export function estRefusDefinitif(e: unknown): boolean {
  return e instanceof ErreurLicence && e.categorie === 'refus'
}

/** AUTO-TIRETS (demande auteur 30/11) : pendant la saisie, la clé se met en
 *  forme toute seule — « FS-XXXX-XXXX-XXXX-XXXX ». On garde uniquement les
 *  caractères alphanumériques (collage sans tirets accepté), préfixe FS
 *  automatique, tirets insérés tous les 4 caractères, 22 caractères max. */
export function formatterCle(entree: string): string {
  const brut = entree.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 18)
  if (!brut.startsWith('FS')) return (brut.match(/.{1,4}/g) || []).join('-')
  const reste = brut.slice(2)
  const groupes = (reste.match(/.{1,4}/g) || []).filter(Boolean)
  if (!groupes.length) return 'FS' // « FS » tapé seul : pas de tiret pendant
  return ('FS-' + groupes.join('-')).slice(0, 22)
}

/** Clé prête pour le serveur : formatée et nettoyée (même forme que formatterCle). */
export function cleNettoyee(entree: string): string {
  return formatterCle(entree)
}

/** Cache hors-ligne : le dernier digest s'affiche INSTANTANÉMENT au
 *  démarrage, puis on rafraîchit depuis le serveur. */
export function cacheLecture(): Dashboard | null {
  try {
    const brut = localStorage.getItem('fs-cache-dashboard')
    return brut ? (JSON.parse(brut) as Dashboard) : null
  } catch { return null }
}
export function cacheEcriture(d: Dashboard) {
  try { localStorage.setItem('fs-cache-dashboard', JSON.stringify(d)) } catch { /* quota */ }
}

/** Appel authentifié par la clé de licence (CapacitorHttp : natif sur
 *  Android/iOS — aucun CORS). */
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

/** Vérifie la clé de licence auprès du serveur (normalisée avec tirets).
 *  Trois familles d'échec, clairement distinguées pour le client :
 *  réseau (pas de connexion), serveur indisponible, clé refusée (motif). */
export async function verifierCle(cle: string): Promise<LicenceInfo> {
  const propre = formatterCle(cle)
  let res: Response
  try {
    res = await fetch(BASE + '/api/public/license/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ license_key: propre, key: propre }),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new ErreurLicence('Connexion impossible — vérifiez la connexion Internet de l\u2019appareil puis réessayez.', 'reseau')
  }
  if (res.status === 429) throw new ErreurLicence('Trop de tentatives — réessayez dans quelques minutes.', 'serveur')
  const j = await res.json().catch(() => null)
  if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404 || res.status === 422) {
    const raison = String(j?.reason || '')
    throw new ErreurLicence(motifRefus(j), /invalid_request/.test(raison) ? 'demande' : 'refus')
  }
  if (!res.ok || !j || typeof j !== 'object') {
    throw new ErreurLicence(`Serveur de licences indisponible (HTTP ${res.status}) — réessayez dans un instant.`, 'serveur')
  }
  if (j.valid !== true) {
    const raison = String(j?.reason || '')
    throw new ErreurLicence(motifRefus(j), /invalid_request/.test(raison) ? 'demande' : 'refus')
  }
  memoriserCle(propre)
  return {
    plan: j.plan || '',
    licensee: j.client || j.customer || j.name || '',
    expires_at: j.expires_at ?? null,
    perpetual: !j.expires_at,
  }
}

/** Motif de refus lisible (mêmes raisons que le logiciel de bureau). */
export function motifRefus(j: any): string {
  const r = String(j?.reason || '')
  if (/invalid_request/.test(r)) {
    // Mesuré le 30/11/2026 : le site répond 400 invalid_request à toute
    // vérification SANS machine_id — donc à chaque demande venue d'un
    // téléphone. Ce n'est pas la clé du client qui est en cause.
    return 'Le serveur n\u2019accepte pas encore la vérification depuis un téléphone (mise à jour de factspeed.com en attente). Votre clé n\u2019est pas en cause — réessayez plus tard.'
  }
  if (/not_found|invalid_key/.test(r)) return 'Clé inconnue — vérifiez la saisie (elle figure dans 🔑 Licence du logiciel de bureau).'
  if (/expired/.test(r)) return 'Licence expirée — renouvelez-la sur factspeed.com.'
  if (/suspended|revoked/.test(r)) return 'Licence désactivée — contactez contact@factspeed.com.'
  if (/machine_not_activated|machine_conflict/.test(r)) return 'Activez d\u2019abord cette clé dans le logiciel de bureau, puis revenez ici.'
  return (j?.message as string) || 'Clé refusée par le serveur — contact@factspeed.com.'
}

/** Dashboard du jour (données poussées par le logiciel de bureau). */
export async function chargerDashboard(): Promise<Dashboard> {
  const j = await appel('/api/public/mobile/dashboard')
  return normaliserDashboard(j)
}

export async function chargerRelances(): Promise<Relance[]> {
  const j = await appel('/api/public/mobile/relances')
  return Array.isArray(j.relances) ? j.relances : []
}

// ── MOBILE-004 (v2.4.0) : gestion à distance — dashboard étendu + ordres ──

/** Volet « contrôle » calculé par le logiciel de bureau à chaque relève. */
export interface Controle {
  caisse: null | {
    ouverte: boolean; ouvertePar: string; ouverteAt: string
    fond: number; tickets: number; totalTtc: number
    parMode: Record<string, number>; entrees: number; sorties: number; ecart: number | null
  }
  impayes: {
    total: number
    aging: { j0_30: number; j31_60: number; j61_90: number; j90p: number }
    top: { client: string; phone: string; reste: number; jours: number }[]
    promesses: { client: string; montant: number; date: string }[]
    echeances: { client: string; montant: number; date: string }[]
  }
  performance: {
    ca30j: number; nbFactures30j: number; panierMoyen: number
    topClients: { client: string; ca: number }[]
    topProduits: { designation: string; qte: number }[]
  }
  tresorerie: {
    semaines: { semaine: string; encaisse: number; attendu: number }[]
    depenses30j: number
  }
  activite: {
    journal: { at: string; user: string; action: string; entity: string; details: string }[]
    ordres: { type: string; device: string; status: string; at: string }[]
  }
  generated_at: string
}

/** Résultat d'un ordre, renvoyé par le logiciel via le site. */
export interface ResultatOrdre { id: string; status: string; result?: unknown; error?: string; at?: string }

/** État de CET appareil auprès du logiciel (via le site). */
export interface EtatAppareilServeur { id: string; name: string; status: string }

export interface DashboardEtendu extends Dashboard {
  results?: ResultatOrdre[]
  device?: EtatAppareilServeur | null
  controle?: Controle | null
}

/** Dashboard étendu (contrôle + résultats d'ordres + état de l'appareil).
 *  Tant que le site ne sert pas ces champs, ils sont absents — l'écran
 *  « Contrôle » reste honnête au lieu d'inventer. */
export async function chargerDashboardEtendu(deviceId?: string): Promise<DashboardEtendu> {
  const qs = deviceId ? '?device_id=' + encodeURIComponent(deviceId) : ''
  const j = await appel('/api/public/mobile/dashboard' + qs)
  const base = await normaliserDashboard(j)
  return {
    ...base,
    results: Array.isArray(j.results) ? j.results : [],
    device: j.device && typeof j.device === 'object' ? j.device : null,
    controle: j.controle && typeof j.controle === 'object' ? j.controle as Controle : null,
  }
}

async function normaliserDashboard(j: any): Promise<Dashboard> {
  return {
    ca_jour: Number(j.ca_jour) || 0,
    ca_mois: Number(j.ca_mois) || 0,
    ventes_jour: Number(j.ventes_jour) || 0,
    ventes_mois: Number(j.ventes_mois) || 0,
    ca_7j: Array.isArray(j.ca_7j) ? j.ca_7j : [],
    stock_bas: Array.isArray(j.stock_bas) ? j.stock_bas : [],
    ventes_recentes: Array.isArray(j.ventes_recentes) ? j.ventes_recentes : [],
    documents: Array.isArray(j.documents) ? j.documents : [],
    relances: Array.isArray(j.relances) ? j.relances : [],
    clients: Array.isArray(j.clients) ? j.clients : [],
    produits: Array.isArray(j.produits) ? j.produits : [],
    entreprise: j.entreprise && typeof j.entreprise === 'object' ? j.entreprise : {},
    updated_at: String(j.updated_at || ''),
  }
}

/** Dépose UN ordre dans la file du site (authentifié par clé de licence +
 *  secret d'appareil). Le logiciel de bureau le relève dans les 2 minutes. */
export async function deposerCommande(identite: { deviceId: string; secret: string }, commande: { id: string; type: string; payload: Record<string, unknown>; created_at: string }): Promise<{ ok: boolean; seq?: number }> {
  const cle = cleMemorisee()
  let res: Response
  try {
    res = await fetch(BASE + '/api/public/mobile/commands', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-license-key': cle },
      body: JSON.stringify({ license_key: cle, device_id: identite.deviceId, device_secret: identite.secret, command: commande }),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error('Connexion impossible — l’ordre reste dans la boîte d’envoi et repartira dès le retour du réseau.')
  }
  if (res.status === 404) throw new Error('Le serveur n’accepte pas encore les commandes depuis le téléphone (mise à jour de factspeed.com en attente).')
  if (res.status === 403 || res.status === 401) throw new Error('Ordre refusé — réappairez ce téléphone (Profil → Gérer depuis ce téléphone).')
  if (res.status === 429) throw new Error('Trop de commandes — réessayez dans quelques minutes.')
  const j = await res.json().catch(() => null)
  if (!res.ok || !j || typeof j !== 'object') throw new Error('Serveur indisponible (' + res.status + ')')
  if (j.ok === false) throw new Error(String(j.message || j.reason || 'Ordre refusé par le serveur'))
  return { ok: true, seq: Number(j.seq) || undefined }
}
