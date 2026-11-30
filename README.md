# FactSpeed Mobile — compagnon mobile officiel

**© 2026 FactSpeed — By Infinity Pubkom**

Application Android (APK) + iOS qui accompagne le logiciel de bureau FactSpeed :
**tableau de bord** (CA du jour/mois, ventes récentes), **stock bas** et
**clients à relancer** — synchronisé avec factspeed.com, authentifié par votre
clé de licence.

## Installation Android (APK)

1. Actions → dernier run **Build APK Android** → artefact `FactSpeed-Mobile-APK`
   (ou onglet Releases pour les versions taguées).
2. Copier l'APK sur le téléphone → l'ouvrir → autoriser « sources inconnues »
   (l'app n'est pas sur le Play Store pour l'instant).
3. Ouvrir FactSpeed → saisir la **clé de licence** (visible dans le logiciel :
   🔑 Licence) → le tableau de bord se remplit avec les données de votre PC.

## Données

Le **logiciel de bureau** pousse chaque jour un résumé (CA, ventes, stock bas)
vers factspeed.com ; l'app mobile le lit avec votre clé de licence. Vos données
restent sur votre ordinateur — le serveur ne stocke qu'un résumé.

## iOS

Le projet est prêt (`npx cap add ios` sur un Mac + Xcode + compte Apple
Developer 99 $/an → TestFlight). À lancer quand le compte Apple est actif.

## Développement

```
npm install
npm run dev      # http://localhost:5175
npm run build    # dist/ (web)
npx cap sync android
```

Mode démonstration intégré : sans serveur branché, l'app affiche des données
factices avec un bandeau « 🧪 Démo » (bascule automatique sur l'API réelle).

© 2026 FactSpeed — By Infinity Pubkom
