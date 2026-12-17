# Applications mobiles DeEplan (Capacitor)

Coquille native qui affiche le site en ligne, comme l'app de bureau (`desktop/`) : une modification du
site est visible sans nouvelle version. Identifiant : `com.deeplan.app` (définitif après publication).

Ce que l'app ajoute, par le pont `src/lib/app-mobile.ts` du site :

- connexion Google dans le navigateur du téléphone (Google la refuse dans une app), puis retour par
  `com.deeplan.app://auth/callback`, adresse à autoriser dans Supabase → *Authentication* →
  *URL Configuration* → *Redirect URLs* ;
- partage natif (invitation de shift, PDF d'un formulaire) ;
- bouton « retour » d'Android ;
- page locale `www/index.html` si le premier lancement se fait sans réseau. Ensuite, la consultation
  hors ligne du site prend le relais.

## Construire

Tout se fait sur GitHub (`.github/workflows/mobile.yml`, branche `mobile` ou lancement à la main) :
l'APK d'essai est dans les *Artifacts* de l'exécution. En local, il faut Node 24, Java 21 et le SDK Android :

    npm ci
    npm run sync
    cd android && ./gradlew assembleDebug

## Essais

`npm run essai` pilote l'app sur un émulateur avec un faux Supabase (`tests/`). Rien ne touche la production.
