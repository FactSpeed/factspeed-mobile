// Numéros de téléphone : le mobile en a besoin au format international
// (chiffres seuls, sans « + ») pour ouvrir WhatsApp. Les fiches du bureau
// contiennent des numéros saisis librement — « 0550 123 456 », « 550 123 456 »
// (saisi sous le préfixe +213 du formulaire), « +213 550 123 456 »…
// Pays par défaut : l'Algérie (+213), règle de l'auteur du 27/11.

/** Chiffres seuls, indicatif pays résolu (« 213550123456 ») ; '' si le numéro
 *  est vide, trop court ou inexploitable — l'appelant désactive alors le
 *  bouton plutôt que d'ouvrir WhatsApp sans destinataire. */
export function numeroWhatsApp(brut: string): string {
  let d = String(brut || '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('213')) d = '213' + d.slice(3).replace(/^0+/, '')
  else if (/^[5679]/.test(d)) d = '213' + d
  else if (/^0/.test(d)) d = '213' + d.slice(1)
  // Indicatif + 8 (fixe) à 9 (mobile) chiffres : en dessous, numéro incomplet.
  return d.length >= 11 && d.length <= 15 ? d : ''
}

/** Numéro lisible à l'écran, pour les chiffres locaux (« 0550 123 456 »). */
export function telAffiche(brut: string): string {
  const d = String(brut || '').replace(/\D/g, '')
  if (!d) return ''
  let local = d.startsWith('213') ? '0' + d.slice(3) : d
  return local.replace(/(.{2})(?=.)/g, '$1 ').trim()
}
