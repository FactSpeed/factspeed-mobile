import { useState } from 'react'
import { BandeauSync, useDashboard } from '../lib/useDashboard'
import { ChampRecherche } from '../components/Icone'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function StockScreen() {
  const { data, demo, horsLigne, err } = useDashboard()
  const [filtre, setFiltre] = useState('')
  const [basSeul, setBasSeul] = useState(false)

  const produits = data?.produits ?? []
  const sousSeuil = (p: { stock: number; seuil: number }) => p.seuil > 0 && p.stock <= p.seuil
  const nbBas = produits.filter(sousSeuil).length
  const visibles = produits.filter((p) =>
    (!basSeul || sousSeuil(p))
    && (!filtre || (p.designation + ' ' + p.reference).toLowerCase().includes(filtre.toLowerCase())),
  )

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <ChampRecherche valeur={filtre} onChange={setFiltre} indice="Rechercher un article…" />
        <div className="chips">
          <button className={'chip' + (!basSeul ? ' on' : '')} onClick={() => setBasSeul(false)}>Tout · {produits.length}</button>
          <button className={'chip' + (basSeul ? ' on' : '')} onClick={() => setBasSeul(true)}>Sous le seuil · {nbBas}</button>
        </div>
        <div className="card">
          {visibles.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun article ne correspond.</div>}
          {visibles.map((p, i) => (
            <div className="row" key={p.designation + p.reference + i}>
              <div className="col-gauche">
                <div className="ellipsis" style={{ fontWeight: 600 }}>{p.designation}</div>
                <div className="sub ellipsis">{p.reference ? p.reference + ' · ' : ''}{money(p.prix)} DA HT</div>
              </div>
              {sousSeuil(p)
                ? <span className="badge red">{p.stock} / seuil {p.seuil}</span>
                : p.stock === 0
                  ? <span className="badge orange">0</span>
                  : <span className="badge green">× {p.stock}</span>}
            </div>
          ))}
        </div>
        <p className="pied">
          {produits.length >= 100
            ? 'Affiche 100 articles (les plus bas en stock d\u2019abord). Stock et prix issus de la dernière synchronisation de votre logiciel de bureau.'
            : 'Stock et prix issus de la dernière synchronisation de votre logiciel de bureau.'}
        </p>
      </div>
    </div>
  )
}
