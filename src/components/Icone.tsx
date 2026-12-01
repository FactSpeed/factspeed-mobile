// Icônes vectorielles FactSpeed Mobile — 24×24, trait 2, couleur héritée
// (currentColor) : MÊME tracé et même style que le logiciel de bureau
// (src/components/icons.tsx). Les emoji ont un dessin différent selon les
// téléphones (vu sur émulateur le 1/12/2026) ; les SVG sont identiques partout.
import type { ReactNode } from 'react'

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

// ⚠️ Un arc SVG a SEPT paramètres (rx, ry, rotation, 2 indicateurs, dx, dy).
// Le 1/12/2026, un « 2 » perdu en recopiant ce tracé (« a2 0 0 1-3.4 0 ») a
// donné un arc mal formé : erreur de console, clochette absente — vu par le
// banc d'essai (tools/harness-maj), invisible aux tests unitaires.

const ICONS: Record<string, ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7.5" height="9.5" rx="1.6" /><rect x="13.5" y="3" width="7.5" height="5.5" rx="1.6" /><rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.6" /><rect x="3" y="15.5" width="7.5" height="5.5" rx="1.6" /></>,
  factures: <><path d="M6 2.5h8.5L20 8v13.5l-2.3-1.4-2.4 1.4-2.3-1.4-2.3 1.4-2.4-1.4L6 21.5z" /><path d="M14.5 2.5V8H20" /><path d="M9.5 12.5h6M9.5 16h4" /></>,
  clients: <><circle cx="9" cy="8" r="3.4" /><path d="M2.8 20c.8-3.5 3.3-5.3 6.2-5.3s5.4 1.8 6.2 5.3" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.7c2.6.4 4.6 2 5.2 5" /></>,
  products: <><path d="M12 2.5 21 7v10l-9 4.5L3 17V7z" /><path d="M3 7l9 4.5L21 7" /><path d="M12 11.5v10" /></>,
  relances: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
  refresh: <><path d="M20 11.5A8 8 0 0 0 6.3 6.3L4 8.5" /><path d="M4 3.5v5h5" /><path d="M4 12.5a8 8 0 0 0 13.7 5.2L20 15.5" /><path d="M20 20.5v-5h-5" /></>,
  discussion: <><path d="M20.5 11.5a8.5 8.5 0 0 1 -12.4 7.5L3.5 20.5l1.6-4.2A8.5 8.5 0 1 1 20.5 11.5z" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /></>,
  download: <><path d="M12 3v11" /><path d="M7.5 9.5 12 14l4.5-4.5" /><path d="M4.5 17.5v1.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.5" /></>,
}

/** Icône nommée. `inline` : posée dans une ligne de texte (alignée sur les lettres). */
export function Icone({ id, size = 22, inline = false }: { id: string; size?: number; inline?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...S} aria-hidden="true"
      style={{ display: inline ? 'inline-block' : 'block', flex: 'none', verticalAlign: inline ? '-0.2em' : undefined }}>
      {ICONS[id]}
    </svg>
  )
}

/** Champs de recherche : la loupe dans le champ, le texte sans émoji. */
export function ChampRecherche({ valeur, onChange, indice }: { valeur: string; onChange: (v: string) => void; indice: string }) {
  return (
    <div className="champ-recherche">
      <span className="icone"><Icone id="search" size={18} /></span>
      <input className="search" type="search" placeholder={indice} value={valeur} onChange={(e) => onChange(e.target.value)} aria-label={indice} />
    </div>
  )
}
