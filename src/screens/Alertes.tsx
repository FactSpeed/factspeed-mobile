import { useEffect, useState } from 'react'
import { chargerRelances, type Relance } from '../lib/api'
import { demoRelances } from '../lib/demo'

export default function AlertesScreen() {
  const [relances, setRelances] = useState<Relance[] | null>(null)
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    chargerRelances()
      .then((r) => { setRelances(r); setDemo(false) })
      .catch(() => { setRelances(demoRelances()); setDemo(true) })
  }, [])

  const wa = (client: string, montant: number, jours: number) => {
    const texte = `Bonjour ${client}, nous vous relançons au sujet du montant de ${montant} DA. Merci de votre règlement — FactSpeed`
    try { window.open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank') } catch { /* rien */ }
    void jours
  }

  return (
    <div>
      {demo && <div className="demo">🧪 Mode démonstration — les vraies relances arrivent avec la synchronisation.</div>}
      <div className="pad">
        <div className="card">
          <h3>Clients à relancer</h3>
          {relances && relances.length === 0 && <div className="muted" style={{ fontSize: 13 }}>Aucune relance en attente ✓</div>}
          {relances && relances.map((r, i) => (
            <div className="row" key={i}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{r.client}</div>
                <div className="sub">
                  {r.type === 'impayé' ? `Impayé depuis ${r.jours} j` : `Échéance dans ${r.jours} j`}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="r">{r.montant ? r.montant + ' DA' : '—'}</div>
                {r.type === 'impayé' && (
                  <button
                    className="btn sm"
                    style={{ marginTop: 4, fontWeight: 600 }}
                    onClick={() => wa(r.client, r.montant, r.jours)}
                  >💬 Relancer</button>
                )}
              </div>
            </div>
          ))}
          {relances && relances.length > 0 && (
            <p className="muted" style={{ fontSize: 11, marginBottom: 0 }}>
              « 💬 Relancer » ouvre WhatsApp avec un message pré-rédigé — vous gardez la main avant l'envoi.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
