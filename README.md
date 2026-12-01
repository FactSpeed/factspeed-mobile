# FactSpeed Mobile — le profil de votre logiciel sur votre téléphone

**© 2026 FactSpeed — By Infinity Pubkom**

Application Android (iOS à venir) qui affiche, en lecture seule, l'activité
synchronisée depuis le logiciel de bureau FactSpeed : **tableau de bord**
(CA jour/mois, 7 derniers jours, stock bas), **documents** validés,
**clients** (solde, téléphone, WhatsApp), **stock**, **relances** et **profil
de l'entreprise**. Accès par la **clé de licence** — la même que dans le
logiciel de bureau (🔑 Licence).

## État réel au 1/12/2026 (v2.3.2) — à lire avant de distribuer

- **L'app ne peut pas encore activer une clé réelle.** Mesuré sur
  factspeed.com : `POST /api/public/license/verify` répond `400 invalid_request`
  à toute demande sans `machine_id` (celle d'un téléphone). L'app affiche alors
  un message explicite. Le site doit accepter ce cas — voir la note au site
  dans le dépôt du logiciel (`docs/NOTE-SITE-CAISSE-PRO.md`, section MOBILE).
- **Aucune donnée n'arrive encore** : `GET /api/public/mobile/dashboard` et
  `POST /api/public/mobile/digest` répondent 404. L'app montre alors sa
  démonstration, clairement étiquetée.
- **Jamais testée sur un vrai téléphone.** Elle est en revanche vérifiée sur
  l'**émulateur Android 16** du PC de l'auteur (v2.3.0 : tous les écrans, la
  touche Retour, le plugin de mise à jour actif). La liste des vérifications
  restant à faire sur un téléphone est dans `docs/PLAN-PLAY-STORE.md` (§ 2).

## Poids et rapidité (v2.3.0)

Mesuré sur les fichiers : **3 738 940 → 1 239 000 octets environ (−67 %)**, à
contenu identique.

| Poste | v2.2.0 | v2.3.0 | Moyen |
|---|---|---|---|
| Code Java (`classes.dex`) | 2 485 Ko | 473 Ko | R8 retire ce que l'app n'utilise pas (Capacitor embarque tout Cordova et AndroidX) |
| Icônes de l'application | 464 Ko | 273 Ko | WebP **sans perte** (pixel identique), Android le lit depuis l'API 18 |
| Textes des bibliothèques | 285 Ko | 114 Ko | seuls les textes français sont embarqués (`resConfigs "fr"`) |
| Logo dans l'application | 143 Ko | 10 Ko | WebP qualité 92, même résolution 512×512 |

- La CI **refuse** un APK au-delà d'un plafond (`tools/apk-verifie.cjs`) : une
  optimisation désactivée par erreur casse le build.
- Les onglets partagent **un seul état de données** : plus de requête au serveur
  à chaque changement d'onglet (au plus une par minute, sauf « Actualiser »).
- ⚠️ La minification (R8) doit être revérifiée **sur l'appareil** à chaque
  fois qu'on touche à `build.gradle` ou aux règles ProGuard : c'est à l'émulateur
  qu'un défaut de détection a été trouvé (voir plus bas).

## Tester sur le PC (émulateur)

Le PC de l'auteur a le SDK et l'émulateur (voir `docs/PLAN-PLAY-STORE.md` § 2) :

```
gradlew.bat assembleSideloadDebug                       # dans android/ — APK de DÉBOGAGE
adb install -r android/app/build/outputs/apk/sideload/debug/app-sideload-debug.apk
adb shell am start -n com.factspeed.mobile.debug/com.factspeed.mobile.MainActivity
```

Le build de débogage porte l'identifiant `com.factspeed.mobile.debug` et le nom
« FactSpeed Dev » sur l'écran d'accueil : il s'installe **à côté** de la version
officielle, et ne doit jamais être livré.

## Mise à jour de l'application (à partir de la v2.3.0)

L'APK installé directement (hors Google Play) se met à jour lui-même :

1. au démarrage, puis à la reprise au plus tôt toutes les heures (et à la
   demande depuis **Profil › Rechercher une mise à jour**), l'app lit le
   **manifeste de mise à jour** — `GET https://factspeed.com/api/public/mobile/latest`
   d'abord, puis `update.json` à la racine de ce dépôt ;
2. une version **plus récente** uniquement est proposée dans un bandeau
   (« Plus tard » ou « Télécharger ») ;
3. le téléchargement se fait en HTTPS depuis factspeed.com ou les serveurs de
   publication GitHub **uniquement**, et l'empreinte SHA-256 du fichier est
   comparée à celle du manifeste — un fichier différent est supprimé, jamais
   proposé ;
4. Android ouvre son installateur (« Installer »). Sous Android 8+, l'utilisateur
   autorise d'abord FactSpeed dans « Installer des applications inconnues » :
   l'app l'y emmène et installe dès son retour. La clé et les réglages sont
   conservés (l'update est signée avec la même clé).

**Publier une version** : pousser un tag `vX.Y.Z` (avec `package.json`,
`android/app/build.gradle` et `CHANGELOG.md` à la même version). La CI construit
l'APK signé, le contrôle, le joint à la release GitHub sous
`FactSpeed-Mobile-X.Y.Z.apk`, puis écrit `update.json` (version, adresse de
l'APK, empreinte, taille, notes du changelog). Les installations le lisent.

- **Google Play** interdit l'auto-mise à jour d'une app diffusée par le Store :
  la permission `REQUEST_INSTALL_PACKAGES` n'existe que dans la variante
  `sideload` (`android/app/src/sideload/AndroidManifest.xml`). La variante
  `play` (`./gradlew bundlePlayRelease`) ne la porte pas et le bandeau n'y
  apparaît jamais — gardes dans `tests/gardes.test.ts`.
- ⚠️ **Seule la v2.3.0 sait se mettre à jour.** La v2.2.0 croyait à tort ne pas
  pouvoir le faire (défaut de détection : `PackageManager.checkPermission`
  répond « non accordé » pour `REQUEST_INSTALL_PACKAGES`, le plugin lit
  désormais le manifeste installé). Un téléphone équipé de la v2.1.1 ou de la
  v2.2.0 doit installer la v2.3.0 une fois à la main.
- ⚠️ **La partie native (téléchargement, installateur, écran d'autorisation)**
  a été exécutée sur l'émulateur Android 16 du PC de l'auteur — **parcours
  complet prouvé le 1/12/2026** (v2.3.0 → v2.3.1 : bandeau, téléchargement,
  empreinte contrôlée, autorisation, installateur, « App installed ») — mais
  jamais sur un vrai téléphone. Le parcours côté interface est aussi vérifié sur
  un vrai navigateur (voir ci-dessous).

## Obtenir l'APK

Onglet **Actions** → dernier run « Build APK Android » réussi → artefact
`FactSpeed-Mobile-APK` (ou, pour une version publiée, la release du tag
`vX.Y.Z` : `FactSpeed-Mobile-X.Y.Z.apk`). L'APK est une **version de release
signée** ; la CI le contrôle sur le fichier lui-même
(`node tools/apk-verifie.cjs <apk>` : non débogable, SDK ciblé, version,
sauvegarde désactivée, signature, permission de mise à jour).

Installation : ouvrir l'APK sur le téléphone (autoriser « sources inconnues »),
saisir sa clé — les tirets s'ajoutent seuls.

- **Découvrir sans clé** : l'écran d'accueil propose une démonstration (chiffres
  et noms fictifs, bandeau permanent, aucune requête au serveur, rien d'écrit).

## Données

Le logiciel de bureau envoie chaque jour à factspeed.com un résumé borné
(chiffre d'affaires, 20 documents, 200 clients avec nom/téléphone/solde, 100
articles, profil de l'entreprise). L'app le lit avec la clé. Le serveur stocke
ce résumé : il contient des données personnelles des clients de l'abonné —
à déclarer dans la politique de confidentialité et dans la fiche Google Play
(`docs/PLAN-PLAY-STORE.md`, § 5 et 6).

## Signature

La clé de signature de l'app est conservée par l'auteur dans son coffre
(`~/.factspeed-vault/factspeed-mobile/`) et déclarée comme secrets GitHub du
dépôt (`FX_KEYSTORE_B64`, `FX_KEYSTORE_PASSWORD`). **Elle ne doit jamais être
perdue** (une mise à jour signée autrement ne s'installe pas par-dessus
l'app) ni figurer dans le dépôt — une garde de test le vérifie.

## Développement

```
npm install
npm test            # gardes (tarifs, démonstration, API 36, signature, version, mise à jour, poids…)
npm run dev         # http://localhost:5175
npm run build       # dist/ (web)
npx cap sync android
```

**Modifier les icônes Android** : `tools/icones-android.cjs` les génère en WebP
sans perte depuis le logo du bureau — à rejouer seulement si le logo change.

**Banc d'essai de la mise à jour** (`tools/harness-maj/`) : la vraie
application dans Electron, pilotée par Playwright, avec un faux plugin natif —
42 vérifications (parcours complet, annulation, fichier corrompu, hors ligne,
variante play) et 13 captures à inspecter :

```
npm run harness:maj                                                    # terminal 1
node tools/harness-maj/pilote.cjs <dossier du logiciel bureau> <captures> # terminal 2
```

Publication Play Store, compte développeur, paquet `.aab` : `docs/PLAN-PLAY-STORE.md`.

© 2026 FactSpeed — By Infinity Pubkom
