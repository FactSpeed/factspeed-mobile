# Changelog — FactSpeed Mobile

Chaque version publiée porte son numéro (`vX.Y.Z`) : la CI joint l'APK à la
release GitHub et publie le manifeste de mise à jour `update.json`, que les
installations lisent pour se proposer la nouvelle version. Les puces « - » de
la section d'une version sont affichées dans l'application (« Voir les
nouveautés »).

## [2.4.1] — 2026-12-05

- Badge de licence : la formule s'affiche désormais avec son nom complet — un client Auto-Entrepreneur voyait « ae » (le serveur renvoie l'identifiant brut) ; Pro, Duo et Business sont inchangés.
- Le pied de la page Licence mentionne la nouvelle formule Auto-Entrepreneur disponible sur factspeed.com.

## [2.4.0] — 2026-12-04

- Nouvel onglet « Contrôle » : caisse du jour, impayés (avec relance WhatsApp), performance 30 jours, trésorerie 8 semaines et journal d'activité — recalculés par votre logiciel à chaque relève.
- Gérez depuis ce téléphone : appairez l'appareil avec le code à 6 chiffres généré sur le logiciel (Paramètres → Entreprise → Téléphone — gestion à distance), puis créez un client, encaissez un règlement, préparez un devis en brouillon… Le logiciel applique chaque action en moins de 2 minutes (logiciel ouvert).
- Boîte d'envoi : vos actions partent même hors ligne et retentent seules ; leur statut (appliquée, refusée avec motif) s'affiche dès que le logiciel répond.
- Les actions ne remplacent jamais le logiciel : aucun document n'est validé à distance et rien ne peut être supprimé depuis le téléphone.

## [2.3.2] — 2026-12-01

- Pendant la connexion au serveur de mise à jour, le bandeau indique « Connexion au serveur de mise à jour… » au lieu de rester sur « 0 % » (la liaison peut prendre une trentaine de secondes sur certaines connexions).
- La mise à jour intégrée a été vérifiée de bout en bout sur un émulateur Android 16 (2.3.0 → 2.3.1).

## [2.3.1] — 2026-12-01

- Version de vérification : aucune fonction nouvelle. Elle sert à prouver, sur un appareil Android, que la mise à jour intégrée fonctionne de bout en bout (2.3.0 → 2.3.1).

## [2.3.0] — 2026-12-01

- Application 3 fois plus légère : l'installation passe de 3,7 Mo à environ 1,2 Mo, à contenu identique.
- La mise à jour intégrée fonctionne désormais : un défaut de détection la désactivait sur tous les téléphones.
- Découvrez l'application sans clé : bouton « Découvrir l'application — démonstration » sur l'écran d'accueil (chiffres fictifs, clairement étiquetés).
- La touche Retour d'Android revient au tableau de bord au lieu de fermer l'application.
- Changement d'onglet plus rapide : les données ne sont plus redemandées au serveur à chaque onglet.
- Icônes nettes et identiques sur tous les téléphones, dessinées comme celles du logiciel de bureau.
- Le lien « Politique de confidentialité » est de nouveau lisible sur l'écran d'accueil et dans Profil.
- Boutons plus faciles à toucher (discussion, filtres, actualiser).

## [2.2.0] — 2026-11-30

- L'application se met à jour elle-même : une version plus récente est proposée au démarrage, téléchargée puis installée en un seul geste, réglages conservés.
- La clé enregistrée ouvre directement l'application, même hors connexion ; elle n'est effacée que si le serveur la refuse.
- La version installée et la recherche de mise à jour sont affichées dans Profil.
- L'écran Licence affiche l'explication d'un échec de vérification (connexion, serveur, clé).

## [2.1.1] — 2026-11-30

- Version de release signée, non débogable ; cible Android 16 (API 36).
- Onglets Clients (liste réelle, solde, WhatsApp), Stock et Profil de l'entreprise.
- Les tirets de la clé de licence s'ajoutent seuls.

## [2.1.0] — 2026-11-30

- Profil de l'entreprise, clients et catalogue synchronisés depuis le logiciel de bureau.
- Mode démonstration clairement étiqueté ; tarifs écrits en dur retirés.
