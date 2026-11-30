import { useState } from 'react'
import { verifierCle, formatterCle, type LicenceInfo } from '../lib/api'
import logo from '../assets/factspeed-logo.png'

const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

export default function LicenceScreen({ onActive }: { onActive: (info: LicenceInfo) => void }) {
  const [cle, setCle] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState<LicenceInfo | null>(null)

  const activer = async () => {
    if (!cle.trim() || busy) return
    setBusy(true); setErr(''); setInfo(null)
    try {
      const lic = await verifierCle(cle)
      setInfo(lic)
      setTimeout(() => onActive(lic), 1400)
    } catch (e: any) {
      setErr(String(e?.message || 'Vérification impossible'))
    }
    setBusy(false)
  }

  return (
    <div className="lic" style={{ minHeight: '100vh' }}>
      <div className="ok">
        <img src={logo} alt="FactSpeed" style={{ width: 72, height: 72, borderRadius: 16, display: 'block', margin: '0 auto 10px' }} />
        <h1>FactSpeed Mobile</h1>
        <div className="marque">Compagnon officiel — © 2026 FactSpeed — By Infinity Pubkom</div>
      </div>
      <p>
        Suivez votre activité où que vous soyez : chiffre d'affaires, ventes du jour,
        stock bas et clients à relancer — synchronisé avec votre logiciel de bureau.
      </p>
      <label style={{ fontSize: 13, fontWeight: 700 }}>Votre clé de licence — même clé que votre logiciel</label>
      <input
        value={cle}
        onChange={(e) => setCle(formatterCle(e.target.value))}
        placeholder="FS-XXXX-XXXX-XXXX-XXXX"
        inputMode="text"
        autoCapitalize="characters"
        maxLength={22}
        onKeyDown={(e) => { if (e.key === 'Enter') activer() }}
      />
      <p className="muted" style={{ fontSize: 11.5, marginTop: -6 }}>
        Les tirets s'ajoutent automatiquement — collez ou tapez votre clé sans vous soucier du format.
      </p>
      <button className="btn" onClick={activer} disabled={busy || !cle.trim()}>
        {busy ? 'Vérification…' : 'Activer mon suivi'}
      </button>
      {err && <div className="err">{err}</div>}
      {info && (
        <div className="card" style={{ marginTop: 14 }}>
          <div className="badge green">✓ Licence active — {info.plan || 'FactSpeed'}{info.perpetual ? ' · à vie' : info.expires_at ? ` · jusqu'au ${String(info.expires_at).slice(0, 10)}` : ''}</div>
          <div className="row" style={{ marginTop: 8 }}><span>Titulaire</span><span className="r">{info.licensee || '—'}</span></div>
        </div>
      )}
      <p style={{ fontSize: 12, marginTop: 18 }}>
        La clé se trouve dans votre logiciel de bureau : <b>🔑 Licence</b>. Les données
        affichées ici proviennent de votre ordinateur (synchronisation quotidienne) —
        vos données restent chez vous.
      </p>
      <p style={{ fontSize: 12 }}>
        🔒 Confidentialité : <a href="https://factspeed.com/confidentialite" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)' }}>factspeed.com/confidentialite</a>
      </p>
      <p style={{ fontSize: 11, color: 'var(--muted)' }}>
        Pas encore de licence ? <b>Essai gratuit 10 jours</b> depuis le logiciel de bureau ·
        Pro {money(12000)} DA/an · Duo {money(60000)} · Business {money(72000)} — factspeed.com ·
        WhatsApp +213 770 60 09 57
      </p>
    </div>
  )
}
