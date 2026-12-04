// Écran Contrôle (v2.4.0, MOBILE-004) : les 4 volets calculés par le
// logiciel de bureau (caisse, impayés, performance, trésorerie) + le journal
// d'activité, ET la boîte d'envoi des actions à distance. Tant que le site
// ne sert pas le contrôle, l'écran le DIT — aucun chiffre inventé.
import { useCallback, useEffect, useState } from 'react'
import { BandeauSync, horaire, useDashboard } from '../lib/useDashboard'
import { Icone } from '../components/Icone'
import {
  annuler, empiler, identiteAppareil, lireBoite, marquer, reconcilier,
  validerPayload, type OrdreBoite, type TypeOrdre,
} from '../lib/commandes'
import { chargerDashboardEtendu, deposerCommande, type Controle } from '../lib/api'
import { numeroWhatsApp } from '../lib/phone'
import { lienWhatsApp, ouvrirLien } from '../lib/ouvrir'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const SEGMENTS = [
  { id: 'caisse', label: 'Caisse' },
  { id: 'impayes', label: 'Impayés' },
  { id: 'performance', label: 'Performance' },
  { id: 'tresorerie', label: 'Trésorerie' },
  { id: 'activite', label: 'Activité' },
] as const
type Segment = typeof SEGMENTS[number]['id']

const LIBELLES_ORDRES: Record<TypeOrdre, string> = {
  client_creer: 'Nouveau client',
  client_modifier: 'Modifier un client',
  client_note: 'Note client',
  reglement: 'Règlement',
  document_brouillon: 'Document en brouillon',
  relance_faite: 'Relance faite',
  stock_ajustement: 'Ajustement de stock',
  pair: 'Appairage',
  annuler: 'Annulation',
}

/** Envoie les ordres « à envoyer », réconcilie les résultats du serveur. */
function useBoiteEnvoi() {
  const [boite, setBoite] = useState<OrdreBoite[]>(lireBoite())
  const [message, setMessage] = useState('')
  const rafraichir = useCallback(() => setBoite(lireBoite()), [])

  useEffect(() => {
    let actif = true
    const envoyer = async () => {
      const aEnvoyer = lireBoite().filter((o) => o.statut === 'a_envoyer' && o.type !== 'pair')
      if (!aEnvoyer.length) return
      const ident = await identiteAppareil()
      for (const o of aEnvoyer) {
        try {
          await deposerCommande(ident, { id: o.id, type: o.type, payload: o.payload, created_at: o.creeLe })
          marquer(o.id, 'en_attente')
        } catch (e) {
          // Réseau mort : l'ordre RESTE « à envoyer » — il repartira plus tard.
          if (actif) setMessage(e instanceof Error ? e.message : String(e))
          break
        }
      }
      if (actif) setBoite(lireBoite())
    }
    void envoyer()
    // Réconciliation avec les résultats publiés par le logiciel (via le site).
    identiteAppareil().then((ident) => chargerDashboardEtendu(ident.deviceId)
      .then((d) => { if (Array.isArray(d.results) && d.results.length) { reconcilier(d.results); if (actif) setBoite(lireBoite()) } })
      .catch(() => { /* hors ligne : la boîte locale fait foi */ }))
    return () => { actif = false }
  }, [])

  return { boite, message, rafraichir }
}

export default function ControleScreen() {
  const { data, demo, horsLigne, err, rafraichir } = useDashboard()
  const [segment, setSegment] = useState<Segment>('caisse')
  const [feuille, setFeuille] = useState<TypeOrdre | null>(null)
  const boiteEnvoi = useBoiteEnvoi()
  const c: Controle | null | undefined = (data as any)?.controle

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <div className="chips">
          {SEGMENTS.map((s) => (
            <button key={s.id} className={'chip' + (segment === s.id ? ' on' : '')} onClick={() => setSegment(s.id)}>{s.label}</button>
          ))}
        </div>

        {!c && (
          <div className="card">
            <h3>Contrôle — en attente du serveur</h3>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Votre logiciel de bureau pousse déjà ces chiffres ; le site factspeed.com doit
              activer leur diffusion (mise à jour serveur en attente). Vos actions partent
              normalement dès l'appairage effectué sur le logiciel.
            </p>
          </div>
        )}

        {c && segment === 'caisse' && <SegmentCaisse c={c} />}
        {c && segment === 'impayes' && <SegmentImpayes c={c} />}
        {c && segment === 'performance' && <SegmentPerformance c={c} />}
        {c && segment === 'tresorerie' && <SegmentTresorerie c={c} />}
        {c && segment === 'activite' && <SegmentActivite c={c} />}

        {/* Boîte d'envoi : mes actions et leur statut */}
        <div className="card">
          <h3>Mes actions · {boiteEnvoi.boite.filter((o) => o.statut !== 'appliquee' && o.statut !== 'annulee').length}</h3>
          {boiteEnvoi.message && <div className="err-box" style={{ margin: '0 0 8px' }}>{boiteEnvoi.message}</div>}
          {boiteEnvoi.boite.length === 0 && (
            <div className="muted" style={{ fontSize: 13 }}>
              {demo
                ? 'Aucune action envoyée. Saisissez votre clé de licence (Profil) pour agir sur votre activité.'
                : <>Aucune action envoyée. Touchez « + » pour créer un client, encaisser un règlement, préparer un devis… — votre logiciel l'applique en moins de 2 minutes (logiciel ouvert).</>}
            </div>
          )}
          {boiteEnvoi.boite.map((o) => (
            <div className="row" key={o.id}>
              <div className="col-gauche">
                <div className="ellipsis" style={{ fontWeight: 600 }}>{o.libelle}</div>
                <div className="sub">{STATUTS_ORDRE[o.statut]}{o.erreur ? ' — ' + o.erreur : ''}{o.majLe ? ' · ' + horaire(o.majLe) : ' · ' + horaire(o.creeLe)}</div>
              </div>
              {(o.statut === 'a_envoyer' || o.statut === 'en_attente') && (
                <button className="btn sm" style={{ color: 'var(--danger)', fontWeight: 700 }} onClick={() => { annuler(o.id); boiteEnvoi.rafraichir() }}>Annuler</button>
              )}
            </div>
          ))}
        </div>
        <p className="pied">Chiffres recalculés par votre logiciel à chaque relève (2 minutes, logiciel ouvert).</p>
      </div>

      {/* Bouton flottant « + » : agir depuis le téléphone */}
      {!demo && (
        <button className="fab" aria-label="Nouvelle action à distance" onClick={() => setFeuille('client_creer')}>
          <span style={{ fontSize: 26, lineHeight: 1 }}>+</span>
        </button>
      )}
      {feuille && (
        <FeuilleAction
          type={feuille}
          onFermer={() => setFeuille(null)}
          onEnvoye={async (type, payload, libelle) => {
            const v = validerPayload(type, payload)
            if (!v.ok) return { ok: false, erreur: v.erreur || 'Action invalide' }
            const ordre = empiler(type, v.payload || {}, libelle)
            // Envoi immédiat (la boîte d'envoi renverra au prochain passage sinon).
            try {
              const ident = await identiteAppareil()
              await deposerCommande(ident, { id: ordre.id, type: ordre.type, payload: ordre.payload, created_at: ordre.creeLe })
              marquer(ordre.id, 'en_attente')
              return { ok: true }
            } catch (e) {
              return { ok: true, note: (e instanceof Error ? e.message : String(e)) + ' — l’action est conservée dans la boîte d’envoi.' }
            }
          }}
        />
      )}
    </div>
  )
}

const STATUTS_ORDRE: Record<OrdreBoite['statut'], string> = {
  a_envoyer: 'À envoyer (réseau)',
  en_attente: 'En attente du logiciel…',
  appliquee: 'Appliquée ✓',
  refusee: 'Refusée',
  annulee: 'Annulée',
}

// ── Segments ───────────────────────────────────────────────────────────────

function SegmentCaisse({ c }: { c: Controle }) {
  const k = c.caisse
  if (!k || !k.ouverte) {
    return <div className="card"><h3>Caisse du jour</h3><div className="muted" style={{ fontSize: 13 }}>Aucune session de caisse ouverte sur le poste ✓</div></div>
  }
  return (
    <div className="card">
      <h3>Caisse du jour</h3>
      <div className="grid2" style={{ marginBottom: 10 }}>
        <div className="metric"><div className="v">{money(k.totalTtc)} DA</div><div className="l">Ventes de la session</div></div>
        <div className="metric"><div className="v">{k.tickets}</div><div className="l">Tickets</div></div>
      </div>
      {Object.entries(k.parMode).map(([mode, total]) => (
        <div className="row" key={mode}><span>{mode}</span><span className="r">{money(total)} DA</span></div>
      ))}
      <div className="row"><span className="muted">Fond de caisse</span><span className="r">{money(k.fond)} DA</span></div>
      <div className="row"><span className="muted">Entrées / sorties</span><span className="r">+{money(k.entrees)} / −{money(k.sorties)} DA</span></div>
      {k.ecart != null && <div className="row"><span className="muted">Écart de clôture</span><span className={'badge ' + (Math.abs(k.ecart) < 1 ? 'green' : 'red')}>{money(k.ecart)} DA</span></div>}
      <div className="sub" style={{ marginTop: 6 }}>Ouverte par {k.ouvertePar || '—'} · {horaire(k.ouverteAt)}</div>
    </div>
  )
}

function SegmentImpayes({ c }: { c: Controle }) {
  const im = c.impayes
  return (
    <>
      <div className="card">
        <h3>Impayés</h3>
        <div className="grid2" style={{ marginBottom: 10 }}>
          <div className="metric"><div className="v">{money(im.total)} DA</div><div className="l">Reste à encaisser</div></div>
        </div>
        <div className="row"><span className="muted">0–30 jours</span><span className="r">{money(im.aging.j0_30)} DA</span></div>
        <div className="row"><span className="muted">31–60 jours</span><span className="r">{money(im.aging.j31_60)} DA</span></div>
        <div className="row"><span className="muted">61–90 jours</span><span className="r">{money(im.aging.j61_90)} DA</span></div>
        <div className="row"><span className="muted">Plus de 90 jours</span><span className="badge red">{money(im.aging.j90p)} DA</span></div>
      </div>
      <div className="card">
        <h3>Top impayés</h3>
        {im.top.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun impayé ✓</div>}
        {im.top.map((t, i) => (
          <div className="row" key={t.client + i}>
            <div className="col-gauche">
              <div className="ellipsis" style={{ fontWeight: 600 }}>{t.client}</div>
              <div className="sub">Depuis {t.jours} j</div>
            </div>
            <span className="badge red">{money(t.reste)} DA</span>
            <button className="btn sm wa" disabled={!numeroWhatsApp(t.phone)} aria-label="Relancer sur WhatsApp"
              onClick={() => {
                const texte = `Bonjour ${t.client},\n\nNous vous relançons au sujet d'un impayé de ${money(t.reste)} DA (depuis ${t.jours} jours). Merci de nous contacter pour le règlement.`
                void ouvrirLien(lienWhatsApp(numeroWhatsApp(t.phone), texte))
              }}><Icone id="discussion" size={20} /></button>
          </div>
        ))}
      </div>
      {im.promesses.length > 0 && (
        <div className="card">
          <h3>Promesses de paiement</h3>
          {im.promesses.map((p, i) => (
            <div className="row" key={p.client + i}><span>{p.client}</span><span className="r">{money(p.montant)} DA · {p.date}</span></div>
          ))}
        </div>
      )}
      {im.echeances.length > 0 && (
        <div className="card">
          <h3>Échéances à venir</h3>
          {im.echeances.map((e, i) => (
            <div className="row" key={e.client + i}><span>{e.client}</span><span className="r">{money(e.montant)} DA · {e.date}</span></div>
          ))}
        </div>
      )}
    </>
  )
}

function SegmentPerformance({ c }: { c: Controle }) {
  const p = c.performance
  return (
    <>
      <div className="card">
        <h3>Performance · 30 jours</h3>
        <div className="grid2" style={{ marginBottom: 10 }}>
          <div className="metric"><div className="v">{money(p.ca30j)} DA</div><div className="l">Chiffre d'affaires</div></div>
          <div className="metric"><div className="v">{money(p.panierMoyen)} DA</div><div className="l">Panier moyen ({p.nbFactures30j} factures)</div></div>
        </div>
      </div>
      <div className="card">
        <h3>Top clients</h3>
        {p.topClients.map((t, i) => (
          <div className="row" key={t.client + i}><span className="ellipsis">{t.client}</span><span className="r">{money(t.ca)} DA</span></div>
        ))}
        {p.topClients.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Pas encore de ventes sur la période.</div>}
      </div>
      <div className="card">
        <h3>Top produits</h3>
        {p.topProduits.map((t, i) => (
          <div className="row" key={t.designation + i}><span className="ellipsis">{t.designation}</span><span className="r">{money(t.qte)}</span></div>
        ))}
        {p.topProduits.length === 0 && <div className="muted" style={{ fontSize: 13 }}>—</div>}
      </div>
    </>
  )
}

function SegmentTresorerie({ c }: { c: Controle }) {
  const t = c.tresorerie
  const max = Math.max(1, ...t.semaines.map((s) => Math.max(s.encaisse, s.attendu)))
  return (
    <div className="card">
      <h3>Trésorerie · 8 semaines</h3>
      <div className="graph" aria-hidden="true">
        {t.semaines.map((s) => (
          <div key={s.semaine} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 2, height: '100%' }}>
            <div title={`Encaissé ${money(s.encaisse)} DA`} style={{ height: Math.max(2, (s.encaisse / max) * 70) + '%', background: 'var(--primary)', borderRadius: 3 }} />
            <div title={`Attendu ${money(s.attendu)} DA`} style={{ height: Math.max(2, (s.attendu / max) * 30) + '%', background: '#cbd5e1', borderRadius: 3 }} />
          </div>
        ))}
      </div>
      <div className="sub" style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between' }}>
        <span>— encaissé</span><span>□ attendu (échéances)</span>
      </div>
      <div className="row" style={{ marginTop: 8 }}><span className="muted">Dépenses 30 j</span><span className="r">{money(t.depenses30j)} DA</span></div>
    </div>
  )
}

function SegmentActivite({ c }: { c: Controle }) {
  const a = c.activite
  return (
    <>
      <div className="card">
        <h3>Qui a fait quoi · journal</h3>
        {a.journal.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Journal vide.</div>}
        {a.journal.map((j, i) => (
          <div className="row" key={i}>
            <div className="col-gauche">
              <div style={{ fontWeight: 600 }}>{j.action}{j.entity ? ' · ' + j.entity : ''}</div>
              <div className="sub">{j.user} · {horaire(j.at)}{j.details ? ' · ' + j.details : ''}</div>
            </div>
          </div>
        ))}
      </div>
      {a.ordres.length > 0 && (
        <div className="card">
          <h3>Actions des téléphones</h3>
          {a.ordres.map((o, i) => (
            <div className="row" key={i}>
              <div className="col-gauche">
                <div style={{ fontWeight: 600 }}>{o.type}</div>
                <div className="sub">{o.device} · {horaire(o.at)}</div>
              </div>
              <span className={'badge ' + (o.status === 'appliqué' ? 'green' : o.status === 'refusé' ? 'red' : 'orange')}>{o.status}</span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

// ── Feuille d'action (formulaire plein écran, un type à la fois) ───────────

const CHAMPS: Record<string, { cle: string; label: string; genre: 'texte' | 'nombre' | 'zone'; indice?: string }[]> = {
  client_creer: [
    { cle: 'name', label: 'Nom du client *', genre: 'texte' },
    { cle: 'phone', label: 'Téléphone', genre: 'texte', indice: 'ex. 0555 12 34 56' },
    { cle: 'commune', label: 'Commune', genre: 'texte' },
    { cle: 'notes', label: 'Notes', genre: 'zone' },
  ],
  client_note: [
    { cle: 'clientId', label: 'N° du client *', genre: 'nombre', indice: 'identifiant de la fiche' },
    { cle: 'note', label: 'Note *', genre: 'zone' },
  ],
  reglement: [
    { cle: 'documentId', label: 'N° du document *', genre: 'nombre', indice: 'facture validée' },
    { cle: 'amount', label: 'Montant (DA) *', genre: 'nombre' },
  ],
  relance_faite: [
    { cle: 'documentId', label: 'N° du document *', genre: 'nombre' },
    { cle: 'note', label: 'Commentaire', genre: 'zone' },
  ],
  stock_ajustement: [
    { cle: 'productId', label: 'N° du produit *', genre: 'nombre' },
    { cle: 'nouvelleQte', label: 'Nouvelle quantité *', genre: 'nombre' },
    { cle: 'motif', label: 'Motif *', genre: 'texte', indice: 'ex. inventaire physique' },
  ],
  document_brouillon: [
    { cle: 'clientId', label: 'N° du client *', genre: 'nombre' },
    { cle: 'designation', label: 'Désignation (ligne 1) *', genre: 'texte' },
    { cle: 'qty', label: 'Quantité *', genre: 'nombre' },
    { cle: 'unitPriceHt', label: 'Prix unitaire HT (DA) *', genre: 'nombre' },
  ],
}

function FeuilleAction({ type, onFermer, onEnvoye }: {
  type: TypeOrdre
  onFermer: () => void
  onEnvoye: (type: TypeOrdre, payload: Record<string, unknown>, libelle: string) => Promise<{ ok: boolean; erreur?: string; note?: string }>
}) {
  const [typeChoisi, setTypeChoisi] = useState<TypeOrdre | null>(CHAMPS[type] ? type : null)
  const [valeurs, setValeurs] = useState<Record<string, string>>({})
  const [resultat, setResultat] = useState<{ ok: boolean; erreur?: string; note?: string } | null>(null)
  const [occupe, setOccupe] = useState(false)
  const champs = typeChoisi ? CHAMPS[typeChoisi] : []

  const construire = (): { type: TypeOrdre; payload: Record<string, unknown>; libelle: string } | { erreur: string } => {
    if (!typeChoisi) return { erreur: 'Choisissez une action' }
    const payload: Record<string, unknown> = {}
    for (const ch of champs) {
      const v = String(valeurs[ch.cle] ?? '').trim()
      if (!v) continue
      payload[ch.cle] = ch.genre === 'nombre' ? Number(v.replace(',', '.')) : v
    }
    if (typeChoisi === 'document_brouillon') {
      payload.type = payload.type || 'devis'
      payload.lines = [{ designation: payload.designation, qty: payload.qty, unitPriceHt: payload.unitPriceHt, tvaRate: 19 }]
      delete payload.designation; delete payload.qty; delete payload.unitPriceHt
    }
    if (typeChoisi === 'reglement') payload.mode = 'espèces'
    const libelle = LIBELLES_ORDRES[typeChoisi] + (payload.name ? ' : ' + payload.name : '')
    return { type: typeChoisi, payload, libelle }
  }

  const envoyer = async () => {
    const c = construire()
    if ('erreur' in c) { setResultat({ ok: false, erreur: c.erreur }); return }
    setOccupe(true)
    const r = await onEnvoye(c.type, c.payload, c.libelle)
    setOccupe(false)
    setResultat(r)
    if (r.ok && !r.erreur) setTimeout(onFermer, 900)
  }

  return (
    <div className="sheet-fond" role="dialog" aria-modal="true">
      <div className="sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Agir depuis ce téléphone</h3>
          <button className="btn sm" onClick={onFermer} aria-label="Fermer">✕</button>
        </div>
        {resultat?.ok && <div className="err-box" style={{ background: '#ecfdf3', borderColor: '#a6f4c5', color: 'var(--success)' }}>Envoyé ✓ — votre logiciel l'appliquera dans les 2 minutes (logiciel ouvert).{resultat.note ? ' ' + resultat.note : ''}</div>}
        {resultat && !resultat.ok && <div className="err-box">{resultat.erreur || 'Action refusée'}</div>}
        {!typeChoisi && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {(Object.keys(CHAMPS) as TypeOrdre[]).map((t) => (
              <button key={t} className="btn" style={{ fontWeight: 700 }} onClick={() => setTypeChoisi(t)}>{LIBELLES_ORDRES[t]}</button>
            ))}
          </div>
        )}
        {typeChoisi && champs.map((ch) => (
          <div key={ch.cle} style={{ marginBottom: 10 }}>
            <label style={{ fontSize: 12, color: 'var(--muted)', display: 'block', marginBottom: 4 }}>{ch.label}</label>
            {ch.genre === 'zone'
              ? <textarea className="in" rows={3} value={valeurs[ch.cle] || ''} onChange={(e) => setValeurs({ ...valeurs, [ch.cle]: e.target.value })} />
              : <input className="in" inputMode={ch.genre === 'nombre' ? 'decimal' : 'text'} value={valeurs[ch.cle] || ''} placeholder={ch.indice || ''} onChange={(e) => setValeurs({ ...valeurs, [ch.cle]: e.target.value })} />}
          </div>
        ))}
        {typeChoisi === 'reglement' && <p className="muted" style={{ fontSize: 11.5, margin: '0 0 10px' }}>Mode espèces par défaut — pour un chèque ou virement, ajoutez le règlement depuis le logiciel.</p>}
        {typeChoisi === 'document_brouillon' && <p className="muted" style={{ fontSize: 11.5, margin: '0 0 10px' }}>Le document part en BROUILLON (TVA 19 %) : la validation et la numérotation se font sur le logiciel.</p>}
        {typeChoisi && (
          <button className="btn primary" style={{ width: '100%' }} disabled={occupe} onClick={() => { void envoyer() }}>
            {occupe ? 'Envoi…' : 'Envoyer au logiciel'}
          </button>
        )}
      </div>
    </div>
  )
}
