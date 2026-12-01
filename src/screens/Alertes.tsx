import { BandeauSync, useDashboard } from '../lib/useDashboard'
import { numeroWhatsApp } from '../lib/phone'
import { lienWhatsApp, ouvrirLien } from '../lib/ouvrir'
import { Icone } from '../components/Icone'
import type { Relance } from '../lib/api'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function AlertesScreen() {
  const { data, demo, horsLigne, err } = useDashboard()
  const relances = data?.relances ?? []
  const entreprise = data?.entreprise?.name || ''

  const relancer = async (r: Relance) => {
    const texte = `Bonjour ${r.client},\n\n`
      + (r.type === 'impayé'
        ? `Nous vous relançons au sujet d'un impayé de ${money(r.montant)} DA (document en attente depuis ${r.jours} jours). `
        : `Nous vous rappelons une échéance de ${money(r.montant)} DA dans ${r.jours} jours. `)
      + `Merci de nous contacter pour le règlement.\n\nCordialement — ${entreprise || 'notre société'}`
    await ouvrirLien(lienWhatsApp(numeroWhatsApp(r.phone), texte))
  }

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <div className="card">
          <h3>Clients à relancer · {relances.length}</h3>
          {relances.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucune relance en attente ✓</div>}
          {relances.map((r, i) => {
            const num = numeroWhatsApp(r.phone)
            return (
              <div className="row" key={r.client + i}>
                <div className="col-gauche">
                  <div className="ellipsis" style={{ fontWeight: 600 }}>{r.client}</div>
                  <div className="sub">
                    {r.type === 'impayé' ? `Impayé depuis ${r.jours} j` : `Échéance dans ${r.jours} j`}
                  </div>
                </div>
                <span className="badge red">{money(r.montant)} DA</span>
                <button
                  className="btn sm wa"
                  disabled={!num}
                  aria-label={num ? `Relancer sur WhatsApp (${r.phone})` : 'Aucun numéro dans la fiche client — ajoutez-le dans le logiciel'}
                  title={num ? `Relancer sur WhatsApp (${r.phone})` : 'Aucun numéro dans la fiche client — ajoutez-le dans le logiciel'}
                  onClick={() => { void relancer(r) }}
                ><Icone id="discussion" size={20} /></button>
              </div>
            )
          })}
          {relances.length > 0 && (
            <p className="muted" style={{ fontSize: 11, marginBottom: 0 }}>
              Le bouton de discussion ouvre WhatsApp avec le message déjà rédigé pour ce client — vous restez seul à décider de l'envoi.
            </p>
          )}
        </div>
        <p className="pied">Impayés de plus de 7 jours, calculés par votre logiciel de bureau.</p>
      </div>
    </div>
  )
}
