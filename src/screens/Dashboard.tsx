import { useState } from 'react'
import { BandeauSync, horaire, useDashboard } from '../lib/useDashboard'
import type { Dashboard } from '../lib/api'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const jourCourt = (iso: string) => (iso || '').slice(8, 10) + '/' + (iso || '').slice(5, 7)

export default function DashboardScreen() {
  const { data, demo, horsLigne, err, rafraichir } = useDashboard()

  const points = data?.ca_7j ?? []
  const maxCa = Math.max(1, ...points.map((p) => p.ca))

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        {data && <Resume data={data} points={points} maxCa={maxCa} />}
        {!data && !err && <p className="muted">Chargement…</p>}
        <button className="btn sm" style={{ display: 'block', margin: '10px auto 0', color: 'var(--primary)', fontWeight: 600 }} onClick={rafraichir}>
          ↻ Actualiser
        </button>
      </div>
    </div>
  )
}

function Resume({ data, points, maxCa }: { data: Dashboard; points: Dashboard['ca_7j']; maxCa: number }) {
  return (
    <>
      <div className="grid2" style={{ marginBottom: 12 }}>
        <div className="card metric">
          <div className="v">{money(data.ca_jour)} <span className="unite">DA</span></div>
          <div className="l">CA du jour</div>
          <div className="s">{data.ventes_jour} vente(s)</div>
        </div>
        <div className="card metric">
          <div className="v">{money(data.ca_mois)} <span className="unite">DA</span></div>
          <div className="l">CA du mois</div>
          <div className="s">{data.ventes_mois} vente(s)</div>
        </div>
      </div>

      <div className="card">
        <h3>CA — 7 derniers jours</h3>
        <div className="graph">
          {points.map((p, i) => (
            <div key={p.date + i} className="col" title={money(p.ca) + ' DA'}>
              <span className="n">{p.ventes || ''}</span>
              <div className="bar" style={{ height: Math.max(4, Math.round((p.ca / maxCa) * 62)), background: i === points.length - 1 ? 'var(--primary)' : '#c7d2fe' }} />
              <span className="j">{jourCourt(p.date)}</span>
            </div>
          ))}
          {points.length === 0 && <span className="muted" style={{ fontSize: 13 }}>Aucune donnée sur 7 jours.</span>}
        </div>
      </div>

      <div className="card">
        <h3>Stock bas</h3>
        {data.stock_bas.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun article sous le seuil ✓</div>}
        {data.stock_bas.map((s, i) => (
          <div className="row" key={s.designation + i}>
            <span className="ellipsis">{s.designation}</span>
            <span className="badge red">{s.qty} / seuil {s.seuil}</span>
          </div>
        ))}
      </div>

      <p className="pied">
        {data.updated_at ? `Synchronisé depuis votre ordinateur le ${horaire(data.updated_at)}` : 'En attente de la synchronisation de votre ordinateur'}
      </p>
    </>
  )
}
