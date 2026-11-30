# PLAN PLAY STORE — conformité Google Play Developers (FactSpeed Mobile)

> Objectif : publier FactSpeed Mobile sur Google Play en respectant TOUTES
> les règles Google Play Developers (état des règles 2026). Coche chaque case
> au fur et à mesure — rien ne part sur le Play sans cochage complet.

## 1) Compte développeur — DÉCISION CLÉE

- **25 $** (frais uniques) pour ouvrir le compte.
- ⚠️ **Règle 2023+ : un compte PERSONNEL nouveau doit exécuter un test fermé
  avec au moins 20 testeurs pendant 14 jours** avant de pouvoir demander la
  production.
- **Recommandation : compte ORGANISATION** (Infinity Pubkom) — vérification
  D-U-N-S (numéro d'entreprise, gratuit, 2-4 semaines d'obtention) → **EXEMPT
  du test 20 testeurs**.
- [ ] Décider : organisation (D-U-N-S) OU personnel + test fermé 20×14 j.
- [ ] Créer le compte sur play.google.com/console.

## 2) Technique — DÉJÀ CONFORME dans le dépôt

- [x] **Target API 35** (Capacitor 7 : compileSdk 35, targetSdk 35 — exigence
  Play « nouvelle app = API dans l'année ») ✓ variables.gradle.
- [x] **Permission INTERNET seule** (manifest minimal — Data safety simple).
- [x] 64 bits : ABIs par défaut du template (arm64-v8a inclus) ✓.
- [x] Fonctionnalités réelles (dashboard, ventes, clients, alertes, cache
  hors-ligne) — pas une simple page web (règle Spam/Minimum functionality) ✓.
- [ ] **AAB signé** pour l'envoi Play (l'APK debug reste pour l'installation
  directe) :
  - [ ] Générer UNE FOIS la clé d'upload :
        `keytool -genkeypair -v -keystore factspeed-upload.keystore -alias factspeed -keyalg RSA -keysize 2048 -validity 10000`
  - [ ] Secrets GitHub : `UPLOAD_KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`,
        `KEY_ALIAS`, `KEY_PASSWORD`.
  - [ ] Décommenter le bloc signingConfigs dans le workflow (bloc Play Store).
  - [ ] Jouer `bundleRelease` → `.aab` signé → Play Console.
- [ ] **Play App Signing** : activer dans la Console (Google garde la clé de
  production, l'upload key signe les envois).

## 3) Contenu Play Console — à remplir

- [ ] **Politique de confidentialité** : URL OBLIGATOIRE → factspeed.com/confidentialite
  (publiée côté site — vérifier qu'elle mentionne : clé de licence, résumé
  d'activité poussé quotidiennement, AUCUNE donnée client stockée sur nos
  serveurs, email de licence optionnel).
- [ ] **Data safety** (déclarations) :
  - Collecté : identifiant de licence (clé), résumé d'activité (CA/ventes/
    stock — données de l'ENTREPRISE, pas de particuliers), email (optionnel).
  - Non partagé avec des tiers. Non vendu. Chiffrement en transit (HTTPS) ✓.
  - Suppression : le client contrôle (libération de poste depuis l'espace
    client + demande support).
- [ ] **Questionnaire de classification** (contenu : tout public, aucune
  violence/argent réel dans l'app — les achats se font HORS de l'app).
- [ ] **Annonces publicitaires** : aucune.
- [ ] **Fiche store** : nom « FactSpeed Mobile », description FR (+AR),
  icône 512×512 (build/icons/icon-512.png), image de présentation
  1024×500, 2-8 captures d'écran du téléphone.
- [ ] **Achats** : l'app ne vend RIEN en interne (aucun Play Billing requis) —
  la licence achète sur factspeed.com (produit utilisé hors du mobile) :
  le lien externe est autorisé, ne PAS écrire « acheter dans l'app ».

## 4) Règles de contenu à respecter en continu

- Marque : « FactSpeed — By Infinity Pubkom » cohérente partout (fiche = app) ✓.
- Aucune donnée de particuliers collectée à l'insu (relances = clients de
  L'ENTREPRISE de l'utilisateur, jamais transmis à Google ni exploités).
- Mises à jour : même politique de confidentialité, changelog honnête.
- En cas de refus Google : le courriel du Play Console liste la raison
  exacte — corriger puis renvoyer (pas de nouveau compte).

## 5) Installation directe (APK, hors Play) — reste possible

L'APK debug de la CI s'installe sur n'importe quel Android (« sources
inconnues ») — canal « early access » pour les clients avancés.
