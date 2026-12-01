# PLAN PLAY STORE — FactSpeed Mobile (Android)

> But : publier FactSpeed Mobile sur Google Play sans enfreindre les règles du
> programme pour les développeurs. État au 30/11/2026. Chaque case à cocher ne
> l'est que sur une preuve. Les points marqués **à vérifier** dépendent de pages
> Google qui changent : les relire au moment de l'inscription.

## 1) Ce qui est FAIT dans le dépôt (vérifiable)

- [x] **Cible Android 16 (API 36)** — `android/variables.gradle` (`compileSdkVersion`
  et `targetSdkVersion` = 36), Android 7.0 et plus (`minSdkVersion` 24).
  Raison : depuis le **31/08/2026**, Google Play refuse toute nouvelle app ou
  mise à jour qui cible moins que l'API 36
  (https://developer.android.com/google/play/requirements/target-sdk).
  ⚠️ Une version précédente de ce plan annonçait l'API 35 : c'était faux pour
  une soumission aujourd'hui.
- [x] **Permissions maîtrisées, par variante** (garde `tests/gardes.test.ts` +
  contrôle du fichier APK construit) :
  - le manifeste de base ne déclare qu'`android.permission.INTERNET` ;
  - la variante **play** (paquet du Store) ne porte que `INTERNET` — elle n'a
    **aucune** mise à jour intégrée : la règle « Device and Network Abuse »
    interdit à une application diffusée par le Store de se mettre à jour
    elle-même (« may not modify, replace, or update itself using any method
    other than Google Play's update mechanism » —
    https://support.google.com/googleplay/android-developer/answer/9888379,
    à relire au moment de la soumission) ;
  - la variante **sideload** (APK installé directement, hors Store) ajoute
    `REQUEST_INSTALL_PACKAGES`, nécessaire et suffisant pour sa mise à jour
    intégrée.
- [x] **Marque cohérente** : nom « FactSpeed », mentions « © 2026 FactSpeed — By
  Infinity Pubkom », icône adaptative et écran de démarrage au logo officiel,
  thème clair (l'app n'a pas de mode sombre).
- [x] **La clé de licence ne quitte pas l'appareil par une sauvegarde système**
  (`allowBackup="false"` + règles d'extraction `data_extraction_rules.xml`).
- [x] **Lien vers la politique de confidentialité** dans l'app (écran Licence
  et écran Profil).
- [x] **Aucun tarif écrit en dur** (les tarifs font foi sur factspeed.com ;
  garde de test).
- [x] **Fonctionnalité réelle** (pas une simple page web, pas de contenu répété).

## 2) Ce qui a été vérifié sur l'ÉMULATEUR (1/12/2026, Android 16, 1080×2400)

Le PC de l'auteur a désormais le SDK et l'émulateur (jonction `C:\Android\Sdk`,
appareil `medium_phone`, image Android 16 x86_64, accélération WHPX). Vérifié
avec des captures inspectées, sur la **version minifiée** (v2.3.0) :

- [x] L'app s'ouvre sur l'écran Licence ; logo, boutons et lien « Politique de
      confidentialité » lisibles.
- [x] Les 6 onglets s'affichent (icônes SVG identiques au bureau), rien sous la
      barre de statut ni la barre de navigation.
- [x] Touche Retour : depuis un onglet → tableau de bord ; depuis le tableau de
      bord → l'app se ferme.
- [x] Profil indique la version installée et propose « Rechercher une mise à
      jour » (le plugin de mise à jour est ACTIF — c'est l'émulateur qui a
      révélé qu'il ne l'était jamais avec la v2.2.0).
- [x] Aucune erreur d'exécution dans le journal Android.
- [x] **Mise à jour intégrée de bout en bout** : voir § 2bis (parcours principal
      prouvé sur l'émulateur le 1/12/2026, captures inspectées).

⚠️ Un émulateur n'est pas un téléphone : tout ce qui suit reste à refaire sur un
vrai appareil avant diffusion.

## 2bis) Mise à jour intégrée — parcours complet (variante sideload)

La v2.2.0 croyait ne pas pouvoir se mettre à jour (défaut de détection) : le
parcours ne peut être prouvé qu'entre deux versions **à partir de la v2.3.0**.

- [x] Sur une installation v2.3.0 officielle, publier une version plus récente :
      « Rechercher une mise à jour » fait apparaître le bandeau (« Version 2.3.1
      disponible — 1,2 Mo »). Avant publication, le même bouton disait « Vous avez
      la dernière version ».
- [x] « Télécharger » : le fichier arrive depuis la release GitHub, son empreinte
      SHA-256 est contrôlée (un fichier différent est refusé), Android demande
      « Do you want to update this app? », puis « App installed » ; l'app rouvre
      sur la nouvelle version. ⚠️ La jonction avec github.com a pris ~30 s depuis
      le réseau de l'auteur : le bandeau dit désormais « Connexion au serveur de
      mise à jour… » pendant ce temps (v2.3.2).
- [x] Données conservées : `firstInstallTime` inchangé après la mise à jour (même
      application mise à jour sur place). ⚠️ La **clé de licence** conservée n'a
      pas pu être montrée (mode démonstration, aucune clé enregistrée) : à
      confirmer avec une vraie clé quand le site acceptera la vérification.
- [x] Android 16 : le premier essai propose « Ouvrir le réglage » ; l'écran
      « Install unknown apps » s'ouvre sur FactSpeed ; après « Allow from this
      source » et Retour, l'installateur démarre tout seul.
- [ ] « Annuler » pendant le téléchargement, « Plus tard », l'installateur
      annulé : le bandeau redevient utilisable (vérifié sur navigateur seulement).
- [ ] Hors connexion : « Vérification impossible » — jamais « à jour » (vérifié
      sur navigateur seulement).
- [ ] Le paquet **play** construit par `./gradlew bundlePlayRelease` ne
    porte pas `REQUEST_INSTALL_PACKAGES`, et Profil y indique que les mises
    à jour viennent de la boutique.
- [ ] Refaire ce parcours complet sur un vrai téléphone.

## 2ter) À faire sur un VRAI téléphone

- [ ] L'icône sur l'écran d'accueil est correcte (forme adaptative, signe non
      rogné) — les icônes sont en WebP depuis la v2.3.0.
- [ ] Saisie de la clé : les tirets s'ajoutent, la vérification aboutit
      (nécessite le côté site — § 5).
- [ ] Écran petit (360 dp de large) et grand (tablette) : les 6 onglets tiennent.
- [ ] Hors ligne au premier lancement, puis retour du réseau : le bandeau
      « démonstration » puis les vraies données arrivent.
- [ ] Rotation de l'écran, clavier qui s'ouvre sur l'écran Licence.
- [ ] Le bouton de discussion ouvre WhatsApp avec le bon numéro et le message.
- [ ] Comportement de la touche Retour (Android 13+ « retour prédictif »).

## 3) Compte développeur — DÉCISION À PRENDRE

- Frais d'inscription uniques (25 $ USD à vérifier sur la page Google Play Console).
- **Compte personnel** créé récemment : Google impose un test fermé avec un
  nombre minimal de testeurs pendant 14 jours avant de pouvoir publier
  (**à vérifier** : le nombre en vigueur sur la page « Exigences de test »).
- **Compte organisation** (Infinity Pubkom) : numéro **D-U-N-S** de l'entreprise
  demandé par Google (délai d'obtention variable — **à vérifier**), et pas
  d'exigence de test fermé à ma connaissance (**à vérifier**).
- [ ] Décider, puis créer le compte sur play.google.com/console.

## 4) Paquet signé (AAB)

- [x] **Clé de signature générée une fois** (RSA 2048, alias `factspeed`),
  conservée dans le coffre de l'auteur
  (`~/.factspeed-vault/factspeed-mobile/`) — jamais dans le dépôt.
- [x] Secrets GitHub du dépôt : `FX_KEYSTORE_B64`, `FX_KEYSTORE_PASSWORD`.
- [x] `signingConfigs release` dans `android/app/build.gradle` ; **l'APK de la
  CI est une version de release signée par cette clé** (contrôle sur le
  fichier : `node tools/apk-verifie.cjs`). Une version précédente de ce plan
  disait « signé debug » : faux depuis la v2.1.1.
- [ ] Paquet du Store : `./gradlew bundlePlayRelease` (variante **play**, sans
  mise à jour intégrée) — à ajouter au workflow au moment de la soumission.
- [ ] Activer **Play App Signing** dans la Console (la clé du coffre devient
  alors la clé d'envoi ; Google garde la clé de signature finale — la
  conserver aussi dans le coffre).
- ⚠️ Une fois Play App Signing activé, l'APK sideload et l'app du Store sont
  signés par des clés **différentes** : ils ne peuvent pas s'installer l'un
  par-dessus l'autre. L'un des deux doit être désinstallé d'abord (la clé de
  licence est à ressaisir).

## 5) Côté site — bloque la soumission

- [ ] `GET /api/public/mobile/dashboard` + stockage du digest, et `/verify`
      acceptant une requête sans `machine_id` (note au site dans le dépôt du
      logiciel : `docs/NOTE-SITE-CAISSE-PRO.md`, section MOBILE). Sans cela,
      l'app ne montre que sa démonstration : une app qui n'apporte aucune
      fonctionnalité réelle serait refusée.
- [ ] **Politique de confidentialité** publiée à une URL publique
      (`factspeed.com/confidentialite`) qui décrit précisément : la clé de
      licence, le résumé d'activité, **les noms et téléphones des clients de
      l'abonné** envoyés par son logiciel, la durée de conservation, et **comment
      demander la suppression**.

## 6) Déclaration « Sécurité des données » (Play Console) — brouillon

À remplir dans la Console en reprenant les catégories proposées :

| Donnée | Transmise au serveur factspeed.com ? | Stockée côté serveur ? |
|---|---|---|
| Clé de licence (identifiant de l'abonnement) | oui | oui (table licences) |
| E-mail de l'abonné | oui | oui |
| Nom, téléphone et solde des **clients de l'abonné** (≤ 200) | oui (digest quotidien) | oui, tant que la licence est active |
| Identité de l'entreprise (nom, adresse, NIF, RC) | oui | oui |
| Chiffre d'affaires, documents, stock (≤ 20 / ≤ 100 lignes) | oui | oui |

- Chiffrement en transit (HTTPS) ; non partagée avec des tiers ; non vendue.
- Suppression : à prévoir côté serveur (licences révoquées / à la demande) et
  à décrire dans la politique de confidentialité.
- ⚠️ Une version précédente de ce plan disait « aucune donnée de particuliers » :
  faux depuis que le digest contient les clients de l'abonné.

## 7) Fiche Play Console

- [ ] Classification du contenu (tout public ; aucun achat intégré).
- [ ] Pas de publicité.
- [ ] Description FR (+ AR), icône 512×512 (logo officiel), illustration
      1024×500, 2 à 8 captures d'écran **réelles** prises sur le téléphone.
- [ ] Achats : l'app ne vend rien en interne. La licence s'achète sur
      factspeed.com, pour un logiciel utilisé hors de l'app (**à vérifier** dans
      la rubrique « Paiements » des règles au moment de la soumission).

## 8) En continu

- Toute nouvelle donnée envoyée au serveur = mise à jour de la politique de
  confidentialité ET de la déclaration « Sécurité des données ».
- En cas de refus : le message du Play Console donne la raison exacte — corriger
  et renvoyer ; ne jamais créer un second compte pour contourner.
