# FactSpeed Mobile — le profil de votre logiciel sur votre téléphone

**© 2026 FactSpeed — By Infinity Pubkom**

Application Android (iOS à venir) qui affiche, en lecture seule, l'activité
synchronisée depuis le logiciel de bureau FactSpeed : **tableau de bord**
(CA jour/mois, 7 derniers jours, stock bas), **documents** validés,
**clients** (solde, téléphone, WhatsApp), **stock**, **relances** et **profil
de l'entreprise**. Accès par la **clé de licence** — la même que dans le
logiciel de bureau (🔑 Licence).

## État réel au 30/11/2026 — à lire avant de distribuer

- **L'app ne peut pas encore activer une clé réelle.** Mesuré sur
  factspeed.com : `POST /api/public/license/verify` répond `400 invalid_request`
  à toute demande sans `machine_id` (celle d'un téléphone). L'app affiche alors
  un message explicite. Le site doit accepter ce cas — voir la note au site
  dans le dépôt du logiciel (`docs/NOTE-SITE-CAISSE-PRO.md`, section MOBILE).
- **Aucune donnée n'arrive encore** : `GET /api/public/mobile/dashboard` et
  `POST /api/public/mobile/digest` répondent 404. L'app montre alors sa
  démonstration, clairement étiquetée.
- **Jamais testée sur un vrai téléphone.** La liste des vérifications à faire
  avant diffusion est dans `docs/PLAN-PLAY-STORE.md` (§ 2).

## Obtenir l'APK

Onglet **Actions** → dernier run « Build APK Android » réussi → artefact
`FactSpeed-Mobile-APK`. L'APK est une **version de release signée** ; la CI le
contrôle sur le fichier lui-même (`node tools/apk-verifie.cjs <apk>` : non
débogable, SDK ciblé, version, sauvegarde désactivée, signature).

Installation : ouvrir l'APK sur le téléphone (autoriser « sources inconnues »),
saisir sa clé — les tirets s'ajoutent seuls.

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
npm test            # gardes (tarifs, démonstration, API 36, signature, version…)
npm run dev         # http://localhost:5175
npm run build       # dist/ (web)
npx cap sync android
```

Publication Play Store, compte développeur, paquet `.aab` : `docs/PLAN-PLAY-STORE.md`.

© 2026 FactSpeed — By Infinity Pubkom
