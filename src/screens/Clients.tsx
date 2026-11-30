import { useEffect, useState } from 'react'
import { chargerDashboard, cacheLecture, cacheEcriture, type Dashboard } from '../lib/api'
import { demoDashboard } from '../lib/demo'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function ClientsScreen() {
  const [data, setData] = useState<Dashboard | null>(() => cacheLecture())
  const [demo, setDemo] = useState(false)
  const [filtre, setFiltre] = useState('')

  const charger = () => {
    chargerDashboard()
      .then((d) => { setData(d); setDemo(false); cacheEcriture(d) })
      .catch(() => { if (!cacheLecture()) { const d = demoDashboard(); setData(d); setDemo(true) } })
  }
  useEffect(charger, [])

  const vus = new Set<string>()
  const clients = (data?.documents || [])
    .filter((d) => d.client && d.client !== '—')
    .map((d) => ({ name: d.client, total: d.total, date: d.date }))
    .filter((c) => { if (vus.has(c.name)) return false; vus.add(c.name); return true })
    .filter((c) => !filtre || c.name.toLowerCase().includes(filtre.toLowerCase()))

  return (
    <div>
      {demo && <div className="demo">🧪 Mode démonstration — les vraies données arrivent avec la synchronisation.</div>}
      <div className="pad">
        <input
          className="in"
          placeholder="🔍 Rechercher un client…"
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          style={{ width: '100%', padding: '11px 13px', fontSize: 14, border: '1px solid var(--border)', borderRadius: 12, marginBottom: 12, fontFamily: 'inherit' }}
        />
        <div className="card">
          <h3>Clients actifs (derniers documents)</h3>
          {clients.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun client synchronisé.</div>}
          {clients.map((c, i) => (
            <div className="row" key={i}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{c.name}</div>
                <div className="sub">Dernier document : {c.date}</div>
              </div>
              <span className="r">{money(c.total)} DA</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 11, textAlign: 'center' }}>
          La liste complète des clients (avec soldes et relances) arrive dans une prochaine version.
        </p>
      </div>
    </div>
  )
}
