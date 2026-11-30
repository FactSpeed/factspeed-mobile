// MODE DÉMONSTRATION : données factices affichées tant que le site ne sert
// pas encore les endpoints mobiles (contrat transmis à la session site) —
// l'app affiche un bandeau « Démo » et bascule sur l'API réelle dès qu'elle
// répond (aucun réglage à faire).
import type { Dashboard, Relance } from './api'

export const demoDashboard = (): Dashboard => ({
  ca_jour: 148500,
  ca_mois: 2864000,
  ventes_jour: 7,
  ventes_mois: 132,
  ca_7j: Array.from({ length: 7 }, (_, i) => ({
    date: new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10),
    ca: 60000 + Math.round(Math.sin(i) * 30000) + i * 8000,
    ventes: 3 + (i % 4),
  })),
  stock_bas: [
    { designation: 'Imprimante Laser HP', qty: 2, seuil: 5 },
    { designation: 'Toner Compatible 106A', qty: 1, seuil: 8 },
    { designation: 'Ramette A4 80g', qty: 6, seuil: 20 },
  ],
  ventes_recentes: [
    { number: 'FAC-2026-0132', date: '2026-11-30', total: 45200, client: 'SARL Atlas' },
    { number: 'FAC-2026-0131', date: '2026-11-30', total: 9800, client: 'Pharmacie Es-Salam' },
    { number: 'FAC-2026-0130', date: '2026-11-29', total: 125000, client: 'ETS Trans Rapid' },
  ],
  documents: [
    { number: 'FAC-2026-0132', type: 'facture', date: '2026-11-30', client: 'SARL Atlas', total: 45200, mode: 'espèces' },
    { number: 'DEV-2026-0084', type: 'devis', date: '2026-11-29', client: 'ETS Trans Rapid', total: 210000, mode: '' },
    { number: 'BL-2026-0067', type: 'bl', date: '2026-11-28', client: 'Pharmacie Es-Salam', total: 9800, mode: '' },
  ],
  relances: [
    { client: 'SARL Batimaghreb', phone: '0550123456', type: 'impayé', montant: 68000, jours: 34 },
    { client: 'Cafétéria El Baraka', phone: '0661234567', type: 'impayé', montant: 12500, jours: 12 },
    { client: 'École Les Palmiers', phone: '0770600957', type: 'échéance', montant: 240000, jours: 5 },
  ],
  updated_at: new Date().toISOString(),
})

export const demoRelances = (): Relance[] => [
  { client: 'SARL Batimaghreb', phone: '0550123456', type: 'impayé', montant: 68000, jours: 34 },
  { client: 'Cafétéria El Baraka', phone: '0661234567', type: 'impayé', montant: 12500, jours: 12 },
  { client: 'École Les Palmiers', phone: '0770600957', type: 'échéance', montant: 240000, jours: 5 },
]
