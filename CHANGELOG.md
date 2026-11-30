# Changelog — FactSpeed Mobile

Chaque version publiée porte son numéro (`vX.Y.Z`) : la CI joint l'APK à la
release GitHub et publie le manifeste de mise à jour `update.json`, que les
installations lisent pour se proposer la nouvelle version. Les puces « - » de
la section d'une version sont affichées dans l'application (« Voir les
nouveautés »).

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
