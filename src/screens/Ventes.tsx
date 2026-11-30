import { useEffect, useState } from 'react'
import { chargerDashboard, cacheLecture, cacheEcriture, type Dashboard } from '../lib/api'
import { demoDashboard } from '../lib/demo'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const TYPES: Record<string, { label: string; badge: string }> = {
  facture: { label: 'Facture', badge: 'green' },
  devis: { label: 'Devis', badge: 'orange' },
  bl: { label: 'Bon de livraison', badge: '' },
  proforma: { label: 'Proforma', badge: '' },
  avoir: { label: 'Avoir', badge: 'red' },
}

export default function VentesScreen() {
  const [data, setData] = useState<Dashboard | null>(() => cacheLecture())
  const [demo, setDemo] = useState(false)
  const [filtre, setFiltre] = useState('')

  const charger = () => {
    chargerDashboard()
      .then((d) => { setData(d); setDemo(false); cacheEcriture(d) })
      .catch(() => { if (!cacheLecture()) { const d = demoDashboard(); setData(d); setDemo(true) } })
  }
  useEffect(charger, [])

  const docs = (data?.documents || []).filter((d) =>
    !filtre || (d.number + ' ' + d.client + ' ' + d.type).toLowerCase().includes(filtre.toLowerCase()),
  )

  return (
    <div>
      {demo && <div className="demo">🧪 Mode démonstration — les vraies données arrivent avec la synchronisation.</div>}
      <div className="pad">
        <input
          className="in"
          placeholder="🔍 Rechercher (n°, client, type)…"
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
          style={{ width: '100%', padding: '11px 13px', fontSize: 14, border: '1px solid var(--border)', borderRadius: 12, marginBottom: 12, fontFamily: 'inherit' }}
        />
        <div className="card">
          <h3>Documents validés (20 derniers)</h3>
          {docs.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun document synchronisé.</div>}
          {docs.map((d, i) => {
            const t = TYPES[d.type] || { label: d.type, badge: '' }
            return (
              <div className="row" key={i}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>
                    {d.number} {t.badge && <span className={'badge ' + t.badge}>{t.label}</span>}
                  </div>
                  <div className="sub">{d.client || '—'} · {d.date}{d.mode ? ` · ${d.mode}` : ''}</div>
                </div>
                <span className="r">{money(d.total)} DA</span>
              </div>
            )
          })}
        </div>
        <p className="muted" style={{ fontSize: 11, textAlign: 'center' }}>
          La création de documents depuis le mobile arrive dans une prochaine version.
        </p>
      </div>
    </div>
  )
}
