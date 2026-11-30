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
  clients: [
    { name: 'SARL Atlas Bureautique', phone: '0550123456', solde: 0 },
    { name: 'SARL Batimaghreb', phone: '0661234567', solde: 68000 },
    { name: 'Cafétéria El Baraka', phone: '0770600957', solde: 12500 },
    { name: 'Pharmacie Es-Salam', phone: '', solde: 0 },
    { name: 'École Les Palmiers', phone: '', solde: 240000 },
  ],
  produits: [
    { designation: 'Toner Compatible 106A', reference: 'ELC-004-T', prix: 2900, stock: 1, seuil: 5 },
    { designation: 'Imprimante Jet d’encre 3-en-1', reference: 'ELC-005', prix: 18500, stock: 0, seuil: 3 },
    { designation: 'Onduleur 850 VA', reference: 'ELC-004', prix: 15500, stock: 8, seuil: 2 },
    { designation: 'PC Portable HP 15 — i5 16 Go', reference: 'ELC-001', prix: 84000, stock: 12, seuil: 3 },
    { designation: 'Écran LED 24" Full HD', reference: 'ELC-002', prix: 21000, stock: 25, seuil: 5 },
    { designation: 'Clavier + Souris sans fil', reference: 'ELC-003', prix: 4200, stock: 40, seuil: 10 },
  ],
  entreprise: {
    name: 'Électronique Alger Center',
    legalForm: 'SARL — Société à responsabilité limitée',
    phone: '0550600957',
    email: 'contact@exemple.dz',
    address: '12 Rue Larbi Ben Mhidi',
    city: 'Alger',
    wilaya: '16',
    nif: '000123456789012',
    rc: '16/00-1234567 B 23',
  },
  updated_at: new Date().toISOString(),
})

export const demoRelances = (): Relance[] => [
  { client: 'SARL Batimaghreb', phone: '0661234567', type: 'impayé', montant: 68000, jours: 34 },
  { client: 'Cafétéria El Baraka', phone: '0770600957', type: 'impayé', montant: 12500, jours: 12 },
  { client: 'École Les Palmiers', phone: '', type: 'échéance', montant: 240000, jours: 5 },
]
