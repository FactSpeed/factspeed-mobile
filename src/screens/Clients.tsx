import { useState } from 'react'
import { BandeauSync, useDashboard } from '../lib/useDashboard'
import { numeroWhatsApp, telAffiche } from '../lib/phone'
import { lienWhatsApp, ouvrirLien } from '../lib/ouvrir'
import { ChampRecherche, Icone } from '../components/Icone'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function ClientsScreen() {
  const { data, demo, horsLigne, err } = useDashboard()
  const [filtre, setFiltre] = useState('')
  const [impayesSeuls, setImpayesSeuls] = useState(false)

  const clients = data?.clients ?? []
  const nbImpayes = clients.filter((c) => c.solde > 0).length
  const visibles = clients.filter((c) =>
    (!impayesSeuls || c.solde > 0)
    && (!filtre || c.name.toLowerCase().includes(filtre.toLowerCase())),
  )
  const entreprise = data?.entreprise?.name || ''

  const ecrire = async (client: { name: string; phone: string; solde: number }) => {
    const texte = `Bonjour ${client.name},\n\n`
      + (client.solde > 0
        ? `Le reste à payer sur vos documents s'élève à ${money(client.solde)} DA. `
        : '')
      + `Je prends de vos nouvelles de la part de ${entreprise || 'notre société'}.\n\nCordialement.`
    await ouvrirLien(lienWhatsApp(numeroWhatsApp(client.phone), texte))
  }

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <ChampRecherche valeur={filtre} onChange={setFiltre} indice="Rechercher un client…" />
        <div className="chips">
          <button className={'chip' + (!impayesSeuls ? ' on' : '')} onClick={() => setImpayesSeuls(false)}>Tous · {clients.length}</button>
          <button className={'chip' + (impayesSeuls ? ' on' : '')} onClick={() => setImpayesSeuls(true)}>Reste à payer · {nbImpayes}</button>
        </div>
        <div className="card">
          {visibles.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucun client ne correspond.</div>}
          {visibles.map((c, i) => {
            const num = numeroWhatsApp(c.phone)
            return (
              <div className="row" key={c.name + i}>
                <div className="col-gauche">
                  <div className="ellipsis" style={{ fontWeight: 600 }}>{c.name}</div>
                  <div className="sub">{telAffiche(c.phone) || 'Pas de numéro'}</div>
                </div>
                {c.solde > 0
                  ? <span className="badge red">{money(c.solde)} DA</span>
                  : <span className="badge green">soldé</span>}
                <button
                  className="btn sm wa"
                  disabled={!num}
                  aria-label={num ? 'Écrire sur WhatsApp' : 'Aucun numéro dans la fiche client'}
                  title={num ? 'Écrire sur WhatsApp' : 'Aucun numéro dans la fiche client'}
                  onClick={() => { void ecrire(c) }}
                ><Icone id="discussion" size={20} /></button>
              </div>
            )
          })}
        </div>
        <p className="pied">
          {clients.length >= 200
            ? 'Affiche les 200 clients les plus récents. Solde = factures − avoirs − règlements, comme dans le logiciel.'
            : 'Solde = factures − avoirs − règlements, comme dans le logiciel.'}
        </p>
      </div>
    </div>
  )
}
