import { useEffect, useState } from 'react'
import { chargerDashboard, cacheLecture, cacheEcriture, type Dashboard } from '../lib/api'
import { demoDashboard } from '../lib/demo'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const jourCourt = (iso: string) => (iso || '').slice(8) + '/' + (iso || '').slice(5, 7)

export default function DashboardScreen() {
  const [data, setData] = useState<Dashboard | null>(() => cacheLecture())
  const [demo, setDemo] = useState(false)
  const [err, setErr] = useState('')
  const [rafraichi, setRafraichi] = useState(false)

  const charger = () => {
    setErr('')
    chargerDashboard()
      .then((d) => {
        setData(d)
        setDemo(false)
        cacheEcriture(d) // cache hors-ligne : affiché instantanément au prochain lancement
      })
      .catch((e) => {
        if (!cacheLecture()) {
          // Aucun cache : endpoints absents (404) → démonstration
          if (/LICENCE|404|Serveur indisponible/.test(String(e?.message))) {
            const d = demoDashboard()
            setData(d); setDemo(true); cacheEcriture(d)
          } else setErr(String(e?.message || e))
        }
      })
  }
  useEffect(charger, [])

  const maj = data?.updated_at ? new Date(data.updated_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''
  const maxCa = Math.max(1, ...(data?.ca_7j || []).map((p) => p.ca))

  return (
    <div>
      {demo && <div className="demo">🧪 Mode démonstration — les vraies données arrivent dès la synchronisation de votre ordinateur.</div>}
      {err && <div className="err-box">{err} — nouvelle tentative au prochain démarrage.</div>}
      <div className="pad">
        {data && (
          <>
            <div className="grid2" style={{ marginBottom: 12 }}>
              <div className="card metric">
                <div className="v">{money(data.ca_jour)} <span style={{ fontSize: 12, fontWeight: 600 }}>DA</span></div>
                <div className="l">CA du jour</div>
                <div className="s">{data.ventes_jour} vente(s)</div>
              </div>
              <div className="card metric">
                <div className="v">{money(data.ca_mois)} <span style={{ fontSize: 12, fontWeight: 600 }}>DA</span></div>
                <div className="l">CA du mois</div>
                <div className="s">{data.ventes_mois} vente(s)</div>
              </div>
            </div>

            {/* v1.1.0 : mini-graph CA 7 jours (barres CSS pures) */}
            <div className="card">
              <h3>CA — 7 derniers jours</h3>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 90 }}>
                {(data.ca_7j || []).map((p, i) => (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                    <span style={{ fontSize: 9.5, color: 'var(--muted)' }}>{p.ventes}</span>
                    <div style={{ width: '100%', height: Math.max(4, Math.round((p.ca / maxCa) * 62)), background: i === (data.ca_7j.length - 1) ? 'var(--primary)' : '#c7d2fe', borderRadius: 4 }} title={money(p.ca) + ' DA'} />
                    <span style={{ fontSize: 9, color: 'var(--muted)' }}>{jourCourt(p.date)}</span>
                  </div>
                ))}
                {(data.ca_7j || []).length === 0 && <span className="muted" style={{ fontSize: 12 }}>Aucune donnée sur 7 jours.</span>}
              </div>
            </div>

            <div className="card">
              <h3>Stock bas</h3>
              {data.stock_bas.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun article sous le seuil ✓</div>}
              {data.stock_bas.map((s, i) => (
                <div className="row" key={i}>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.designation}</span>
                  <span className="badge red">{s.qty} / seuil {s.seuil}</span>
                </div>
              ))}
            </div>

            <p className="muted" style={{ fontSize: 11, textAlign: 'center', margin: '4px 0 0' }}>
              {maj ? `Synchronisé depuis votre PC : ${maj}` : 'En attente de synchronisation du PC'} · vos données restent chez vous
            </p>
          </>
        )}
        {!data && !err && <p className="muted">Chargement…</p>}
        {rafraichi && <span />}
      </div>
    </div>
  )
}
