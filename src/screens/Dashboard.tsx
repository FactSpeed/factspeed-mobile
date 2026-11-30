import { useEffect, useState } from 'react'
import { chargerDashboard, type Dashboard } from '../lib/api'
import { demoDashboard } from '../lib/demo'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function DashboardScreen() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [demo, setDemo] = useState(false)
  const [err, setErr] = useState('')

  const charger = () => {
    setErr('')
    chargerDashboard()
      .then((d) => { setData(d); setDemo(false) })
      .catch((e) => {
        // Endpoints mobiles pas encore branchés côté serveur → démonstration
        if (/LICENCE|404|Serveur indisponible/.test(String(e?.message))) {
          setData(demoDashboard()); setDemo(true)
        } else setErr(String(e?.message || e))
      })
  }
  useEffect(charger, [])

  const maj = data?.updated_at ? new Date(data.updated_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''

  return (
    <div>
      {demo && <div className="demo">🧪 Mode démonstration — les vraies données arrivent dès la synchronisation de votre ordinateur.</div>}
      <div className="pad">
        {err && <div className="err-box">{err} — nouvelle tentative au prochain démarrage.</div>}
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

            <div className="card">
              <h3>Ventes récentes</h3>
              {data.ventes_recentes.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucune vente synchronisée.</div>}
              {data.ventes_recentes.map((v, i) => (
                <div className="row" key={i}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{v.number}</div>
                    <div className="sub">{v.client || '—'} · {v.date}</div>
                  </div>
                  <span className="r">{money(v.total)} DA</span>
                </div>
              ))}
            </div>

            <p className="muted" style={{ fontSize: 11, textAlign: 'center', margin: '4px 0 0' }}>
              {maj ? `Synchronisé depuis votre PC : ${maj}` : 'En attente de synchronisation du PC'} · vos données restent chez vous
            </p>
          </>
        )}
        {!data && !err && <p className="muted">Chargement…</p>}
      </div>
    </div>
  )
}
