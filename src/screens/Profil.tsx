import { useEffect, useState } from 'react'
import { BandeauSync, horaire, useDashboard } from '../lib/useDashboard'
import { chargerDashboardEtendu, cleMemorisee, deposerCommande, oublierLicence, type Entreprise } from '../lib/api'
import { ouvrirLien } from '../lib/ouvrir'
import { Icone } from '../components/Icone'
import { empiler, identiteAppareil, lireBoite, marquer, validerPayload } from '../lib/commandes'
import type { MessageVerification } from '../lib/useMiseAJour'
import logo from '../assets/factspeed-logo.webp'

const MESSAGE_MAJ: Record<MessageVerification, string> = {
  '': '',
  recherche: 'Recherche d\u2019une mise à jour…',
  'a-jour': 'Vous avez la dernière version.',
  disponible: 'Une nouvelle version est disponible — voir le bandeau en haut de page.',
  indisponible: 'Vérification impossible pour le moment (connexion) — réessayez plus tard.',
  inactive: 'Cette installation reçoit ses mises à jour par sa boutique d\u2019application.',
}

export default function ProfilScreen({ onDeconnexion, demonstration, version, miseAJour, verifierMaj }: {
  onDeconnexion: () => void
  demonstration: boolean
  version: string
  miseAJour: MessageVerification
  verifierMaj: () => void
}) {
  const { data, demo, horsLigne, err, enCours, rafraichir } = useDashboard()
  const [confirm, setConfirm] = useState(false)

  // Appairage (MOBILE-004) : le code à 6 chiffres est généré sur le LOGICIEL
  // (Paramètres → Entreprise → Téléphone — gestion à distance). Saisi ici,
  // il appaire CET appareil : ensuite seules les actions cochées par l'admin
  // sont acceptées, et chaque action reste visible/révocable sur le logiciel.
  const [appCode, setAppCode] = useState('')
  const [appMsg, setAppMsg] = useState<{ ok: boolean; texte: string } | null>(null)
  const [appOccupe, setAppOccupe] = useState(false)
  const appairer = async () => {
    setAppMsg(null)
    const code = appCode.replace(/\D/g, '').slice(0, 6)
    if (code.length !== 6) { setAppMsg({ ok: false, texte: 'Saisissez les 6 chiffres affichés sur le logiciel.' }); return }
    setAppOccupe(true)
    try {
      const ident = await identiteAppareil()
      const v = validerPayload('pair', { code, deviceName: ident.nom, deviceId: ident.deviceId, secretHash: ident.secretHash })
      if (!v.ok) { setAppMsg({ ok: false, texte: v.erreur || 'Demande invalide' }); return }
      const ordre = empiler('pair', v.payload || {}, 'Appairage de ce téléphone')
      await deposerCommande(ident, { id: ordre.id, type: 'pair', payload: ordre.payload, created_at: ordre.creeLe })
      marquer(ordre.id, 'en_attente')
      setAppMsg({ ok: true, texte: 'Demande envoyée ✓ — laissez le logiciel ouvert : l’appairage se confirme en moins de 2 minutes (l’écran Contrôle affiche alors vos actions).' })
      setAppCode('')
    } catch (e) {
      setAppMsg({ ok: false, texte: (e instanceof Error ? e.message : String(e)) })
    } finally {
      setAppOccupe(false)
    }
  }
  const etatAppairage = async (): Promise<string> => {
    try {
      const ident = await identiteAppareil()
      const d = await chargerDashboardEtendu(ident.deviceId)
      return d.device?.status || ''
    } catch { return '' }
  }
  const [statutAppareil, setStatutAppareil] = useState('')
  useEffect(() => { void etatAppairage().then(setStatutAppareil) }, [])

  const e: Partial<Entreprise> = data?.entreprise || {}
  const lignes: Array<[string, string]> = [
    ['Raison sociale', e.name],
    ['Forme juridique', e.legalForm],
    ['Téléphone', e.phone],
    ['Email', e.email],
    ['Adresse', e.address],
    ['Ville', e.city],
    ['NIF', e.nif],
    ['RC', e.rc],
  ].map(([l, v]) => [l, v || '—']) as Array<[string, string]>

  return (
    <div>
      <BandeauSync demo={demo} horsLigne={horsLigne} majAt={data?.updated_at} />
      {err && <div className="err-box">{err}</div>}
      <div className="pad">
        <div className="card" style={{ textAlign: 'center' }}>
          <img src={logo} alt="" style={{ width: 56, height: 56, borderRadius: 14, margin: '0 auto 8px', display: 'block' }} />
          <div style={{ fontWeight: 800, fontSize: 16 }}>{e.name || 'Votre entreprise'}</div>
          <div className="muted" style={{ fontSize: 12 }}>
            {demo
              ? 'Profil de démonstration — coordonnées fictives'
              : data?.updated_at ? `Dernière synchronisation : ${horaire(data.updated_at)}` : 'Pas encore synchronisé'}
          </div>
          {!demonstration && (
            <button className="btn sm" style={{ marginTop: 8, color: 'var(--primary)', fontWeight: 600 }} onClick={rafraichir} disabled={enCours}>
              <Icone id="refresh" size={16} />
              {enCours ? 'Actualisation…' : 'Actualiser'}
            </button>
          )}
        </div>

        <div className="card">
          <h3>Application</h3>
          <div className="row">
            <span className="muted" style={{ fontSize: 12.5 }}>Version installée</span>
            <span className="v-droite">{version || '—'}</span>
          </div>
          <div className="row">
            <span className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>Mise à jour</span>
            <span className="v-droite" style={{ fontSize: 12.5 }}>{MESSAGE_MAJ[miseAJour] || '—'}</span>
          </div>
          {miseAJour !== 'inactive' && (
            <button className="btn sm" style={{ marginTop: 8, color: 'var(--primary)', fontWeight: 600 }} onClick={verifierMaj}>
              Rechercher une mise à jour
            </button>
          )}
        </div>

        <div className="card">
          <h3>Gérer depuis ce téléphone</h3>
          {statutAppareil === 'actif' ? (
            <p style={{ fontSize: 13, margin: '0 0 6px' }}>
              <span className="badge green">Appairé ✓</span>
              <span className="muted" style={{ display: 'block', marginTop: 6, fontSize: 12 }}>
                Ce téléphone peut faire les actions autorisées par votre administrateur (écran Contrôle, bouton « + »).
                Il peut être révoqué à tout moment sur le logiciel.
              </span>
            </p>
          ) : statutAppareil === 'révoqué' ? (
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Cet appareil a été révoqué sur le logiciel — générez un nouveau code d'appairage pour l'autoriser à nouveau.
            </p>
          ) : (
            <>
              <p className="muted" style={{ fontSize: 12.5, margin: '0 0 10px' }}>
                Sur le logiciel : Paramètres → Entreprise → « Téléphone — gestion à distance » →
                activez et générez un code à 6 chiffres, puis saisissez-le ici.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="in mono" style={{ flex: 1, letterSpacing: '0.3em', textAlign: 'center', fontSize: 18, fontWeight: 700 }}
                  inputMode="numeric" maxLength={6} placeholder="••••••" value={appCode}
                  onChange={(e) => setAppCode(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                <button className="btn" style={{ color: 'var(--primary)', fontWeight: 700 }} disabled={appOccupe || appCode.length !== 6} onClick={() => { void appairer() }}>
                  {appOccupe ? '…' : 'Appairer'}
                </button>
              </div>
            </>
          )}
          {appMsg && (
            <div className={appMsg.ok ? 'err-box' : 'err-box'} style={appMsg.ok ? { background: '#ecfdf3', borderColor: '#a6f4c5', color: 'var(--success)' } : undefined}>
              {appMsg.texte}
            </div>
          )}
        </div>

        <div className="card">
          <h3>Profil de l'entreprise</h3>
          {lignes.map(([l, v]) => (
            <div className="row" key={l}>
              <span className="muted" style={{ fontSize: 12.5 }}>{l}</span>
              <span className="v-droite">{v}</span>
            </div>
          ))}
          <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
            Ce profil vient de votre logiciel de bureau (Paramètres › Entreprise). Pour le modifier,
            passez par le logiciel ou votre espace client sur factspeed.com.
          </p>
        </div>

        {demonstration ? (
          <div className="card">
            <h3>Cet appareil</h3>
            <p className="muted" style={{ fontSize: 12.5, margin: '0 0 10px' }}>
              Vous parcourez la démonstration : les chiffres et les noms affichés sont fictifs.
            </p>
            <button className="btn primary" style={{ width: '100%' }} onClick={onDeconnexion}>
              Saisir ma clé de licence
            </button>
          </div>
        ) : (
          <div className="card">
            <h3>Cet appareil</h3>
            <div className="row">
              <span className="muted" style={{ fontSize: 12.5 }}>Clé de licence</span>
              <span className="v-droite mono">{cleMemorisee() || '—'}</span>
            </div>
            {!confirm && (
              <button className="btn" style={{ width: '100%', color: 'var(--danger)', fontWeight: 700, marginTop: 6 }} onClick={() => setConfirm(true)}>
                Changer de clé / déconnecter cet appareil
              </button>
            )}
            {confirm && (
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button className="btn" style={{ flex: 1 }} onClick={() => setConfirm(false)}>Annuler</button>
                <button className="btn" style={{ flex: 1, color: 'var(--danger)', fontWeight: 700 }} onClick={() => {
                  oublierLicence()
                  onDeconnexion()
                }}>Confirmer</button>
              </div>
            )}
          </div>
        )}

        <button className="lien" onClick={() => { void ouvrirLien('https://factspeed.com/confidentialite') }}>
          <Icone id="lock" size={18} />
          Politique de confidentialité
        </button>
        <p className="pied">© 2026 FactSpeed — By Infinity Pubkom · Support : WhatsApp +213 770 60 09 57</p>
      </div>
    </div>
  )
}
