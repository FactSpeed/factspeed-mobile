import { useState } from 'react'
import { BandeauSync, useDashboard } from '../lib/useDashboard'
import { ChampRecherche } from '../components/Icone'
import type { DocumentRecent } from '../lib/api'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
const TYPES: Record<string, { label: string; badge: string }> = {
  facture: { label: 'Facture', badge: 'green' },
  devis: { label: 'Devis', badge: 'orange' },
  proforma: { label: 'Proforma', badge: 'orange' },
  bl: { label: 'Livraison', badge: '' },
  avoir: { label: 'Avoir', badge: 'red' },
  situation: { label: 'Situation', badge: 'green' },
  acompte: { label: 'Acompte', badge: 'green' },
}

export default function VentesScreen() {
  const { data, demo, horsLigne, err } = useDashboard()
  const [filtre, setFiltre] = useState('')

  const docs = (data?.documents ?? []).filter((d) =>
    !filtre || (d.number + ' ' + d.client + ' ' + d.type).toLowerCase().includes(filtre.toLowerCase()),
  )

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <ChampRecherche valeur={filtre} onChange={setFiltre} indice="Rechercher un document (n°, client, type)…" />
        <div className="card">
          <h3>Documents validés — {data?.documents.length ?? 0} plus récents</h3>
          {docs.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun document ne correspond.</div>}
          {docs.map((d, i) => <LigneDocument key={d.number + i} d={d} />)}
        </div>
        <p className="pied">Lecture seule : les documents se créent dans le logiciel de bureau.</p>
      </div>
    </div>
  )
}

function LigneDocument({ d }: { d: DocumentRecent }) {
  const t = TYPES[d.type] || { label: d.type, badge: '' }
  return (
    <div className="row">
      <div className="col-gauche">
        <div style={{ fontWeight: 600 }}>
          {d.number} {t.badge && <span className={'badge ' + t.badge}>{t.label}</span>}
        </div>
        <div className="sub ellipsis">{d.client || '—'} · {d.date}{d.mode ? ` · ${d.mode}` : ''}</div>
      </div>
      <span className="r">{money(d.total)} DA</span>
    </div>
  )
}
