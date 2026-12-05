import { useState } from 'react'
import { verifierCle, formatterCle, cleMemorisee, libellePlan, type LicenceInfo } from '../lib/api'
import { ouvrirLien } from '../lib/ouvrir'
import { Icone } from '../components/Icone'
import logo from '../assets/factspeed-logo.webp'

// Clé complète : FS- + 4 groupes de 4 (le bouton ne s'active qu'à ce moment-là).
const CLE_COMPLETE = /^FS-(?:[A-Z0-9]{4}-){3}[A-Z0-9]{4}$/

export default function LicenceScreen({ onActive, onDemonstration, messageInitial = '' }: {
  onActive: (info: LicenceInfo) => void
  onDemonstration: () => void
  messageInitial?: string
}) {
  const [cle, setCle] = useState(() => formatterCle(cleMemorisee()))
  const [busy, setBusy] = useState(false)
  // Première activation qui a échoué au démarrage : l'explication est déjà là.
  const [err, setErr] = useState(messageInitial)
  const [info, setInfo] = useState<LicenceInfo | null>(null)

  const activer = async () => {
    if (!CLE_COMPLETE.test(cle) || busy) return
    setBusy(true); setErr(''); setInfo(null)
    try {
      const lic = await verifierCle(cle)
      setInfo(lic)
      setTimeout(() => onActive(lic), 1200)
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Vérification impossible — réessayez.')
    }
    setBusy(false)
  }

  return (
    <div className="lic">
      <div className="ok">
        <img src={logo} alt="FactSpeed" style={{ width: 72, height: 72, borderRadius: 16, display: 'block', margin: '0 auto 10px' }} />
        <h1>FactSpeed Mobile</h1>
        <div className="marque">Compagnon officiel — © 2026 FactSpeed — By Infinity Pubkom</div>
      </div>
      <p>
        Retrouvez sur votre téléphone l'activité de votre logiciel : chiffre d'affaires,
        documents, clients, stock et relances — synchronisés depuis votre ordinateur.
      </p>
      <label style={{ fontSize: 13, fontWeight: 700 }} htmlFor="cle">Votre clé de licence — la même que dans le logiciel</label>
      <input
        id="cle"
        value={cle}
        onChange={(e) => setCle(formatterCle(e.target.value))}
        placeholder="FS-XXXX-XXXX-XXXX-XXXX"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={22}
        onKeyDown={(e) => { if (e.key === 'Enter') activer() }}
      />
      <p className="muted" style={{ fontSize: 11.5, marginTop: -8 }}>
        Les tirets s'ajoutent tout seuls — tapez ou collez la clé sans vous occuper du format.
      </p>
      <button className="btn" onClick={activer} disabled={busy || !CLE_COMPLETE.test(cle)}>
        {busy ? 'Vérification…' : 'Activer mon suivi'}
      </button>
      {err && <div className="err" role="alert">{err}</div>}
      {info && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="badge green">✓ Licence active — {libellePlan(info.plan) || 'FactSpeed'}{info.perpetual ? ' · à vie' : info.expires_at ? ` · jusqu'au ${String(info.expires_at).slice(0, 10)}` : ''}</div>
          <div className="row" style={{ marginTop: 8 }}><span>Titulaire</span><span className="r">{info.licensee || '—'}</span></div>
        </div>
      )}
      <p style={{ fontSize: 12, marginTop: 18 }}>
        La clé se trouve dans votre logiciel de bureau : <b>🔑 Licence</b>. Pour que vos données
        arrivent ici, le logiciel doit être ouvert au moins une fois avec Internet.
      </p>

      <button className="btn secondaire" onClick={onDemonstration} disabled={busy}>
        Découvrir l'application — démonstration
      </button>
      <p className="muted" style={{ fontSize: 11.5, textAlign: 'center', marginTop: 8 }}>
        Parcourt l'application avec des chiffres fictifs, clairement étiquetés. Aucune clé n'est demandée.
      </p>

      <button className="lien" onClick={() => { void ouvrirLien('https://factspeed.com/confidentialite') }}>
        <Icone id="lock" size={18} />
        Politique de confidentialité
      </button>
      <p style={{ fontSize: 11, color: 'var(--muted)' }}>
        Pas encore de licence ? <b>Essai gratuit 10 jours</b> dans le logiciel de bureau, puis
        les formules Auto-Entrepreneur, Pro, Duo et Business sur <b>factspeed.com</b> (tarifs officiels sur le site) ·
        WhatsApp +213 770 60 09 57
      </p>
    </div>
  )
}
