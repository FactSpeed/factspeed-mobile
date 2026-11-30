// Ouverture d'un lien EXTERNE (WhatsApp, page de confidentialité) dans le
// navigateur du téléphone — jamais dans la WebView de l'app (on ne veut pas
// que l'utilisateur se retrouve coincé sur wa.me sans bouton retour).
// Plugin officiel Capacitor (onglet Chrome / Safari) ; dans un navigateur
// ordinaire (développement), simple nouvel onglet.
import { Browser } from '@capacitor/browser'

export async function ouvrirLien(url: string): Promise<boolean> {
  try {
    await Browser.open({ url })
    return true
  } catch {
    try { window.open(url, '_blank', 'noopener'); return true } catch { return false }
  }
}

/** Lien WhatsApp : message pré-rédigé, destinataire déjà choisi. */
export function lienWhatsApp(destinataire: string, message: string): string {
  const texte = encodeURIComponent(message)
  return destinataire ? `https://wa.me/${destinataire}?text=${texte}` : `https://wa.me/?text=${texte}`
}
