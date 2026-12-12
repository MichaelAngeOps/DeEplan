# DeEplan — application de bureau (Electron)

Coquille Electron minimale : elle charge l'app web déployée
(`https://de-eplan.vercel.app`). **Aucun code applicatif n'est dupliqué** — une
mise à jour du site web est immédiatement visible dans l'app.

## Ce que l'app ajoute au site

- **Écran « Pas de connexion »** (`hors-ligne.html`) si le site ne répond pas ; il
  recharge la page voulue dès que la connexion revient (événement réseau, ou essai
  toutes les 15 s).
- **Notifications du système** : le site appelle `window.deeplanBureau.notifier()`
  (exposé par `preload.js`) à chaque notification reçue en temps réel ; l'app
  l'affiche seulement si sa fenêtre n'est pas au premier plan, et un clic ouvre le
  lien de la notification. Les appels venant d'une autre origine que le site sont
  ignorés. Les notifications push web n'existent pas dans Electron : le bouton est
  remplacé par un message.
- **Mises à jour automatiques** (`electron-updater`) depuis les Releases GitHub :
  vérification au démarrage puis toutes les 6 h, téléchargement en arrière-plan,
  proposition de redémarrer, sinon installation à la fermeture. Windows et Linux
  (AppImage) ; **pas macOS tant que l'app n'est pas signée** (exigence d'Apple).
- **Une seule instance**, taille et position de la fenêtre mémorisées
  (`fenetre.json` dans le dossier de données de l'app).
- User-agent de Chrome calculé depuis la version d'Electron (Google refuse la
  connexion dans une fenêtre qui se déclare « Electron »).

## Développement

```bash
cd desktop
npm install
npm start            # ouvre l'app (charge la prod)
DEEPLAN_URL=http://localhost:3000 npm start   # pour pointer sur le dev local
```

## Construire les installateurs

```bash
npm run dist:linux   # .AppImage   (constructible sous Linux)
npm run dist:win     # .exe        (Windows, ou CI)
npm run dist:mac     # .dmg        (macOS uniquement, ou CI)
```

Les artefacts sont dans `desktop/dist/` (gitignoré).

### Les 3 plateformes d'un coup : GitHub Actions

Le workflow `.github/workflows/desktop.yml` construit Linux + Windows + macOS
sur des runners GitHub (gratuits, repo public) :

- **Manuel** : onglet *Actions* → *Desktop (Electron)* → *Run workflow* → les
  installateurs sont téléchargeables en *artifacts*.
- **Release** : pousser un tag `desktop-v1.0.0` → une *Release GitHub* est créée
  avec les 3 installateurs attachés, et les fichiers `latest*.yml` et `*.blockmap`
  que lisent les mises à jour automatiques.

### Publier une nouvelle version

1. Changer `version` dans `desktop/package.json` (ex. `1.0.1`), committer, pousser.
2. `git tag desktop-v1.0.1 && git push origin desktop-v1.0.1`.
3. Le workflow publie la Release ; les apps installées (Windows, Linux) la
   proposent dans les 6 heures, ou au prochain démarrage.

Le numéro du tag doit être celui de `package.json`. Une modification du **site**
ne demande aucune nouvelle version de l'app : elle est visible immédiatement.

## Signature

- **Windows** : pas de certificat. L'`.exe` fonctionne ; SmartScreen affiche « Éditeur inconnu »
  (→ *Informations complémentaires* → *Exécuter quand même*).
- **macOS** (depuis 1.0.2) : signature **ad hoc**, sans compte Apple Developer, et deux `.dmg` :
  `DeEplan-<version>-arm64.dmg` (puce Apple : M1, M2…) et `DeEplan-<version>-x64.dmg` (Intel).
  L'app n'est pas notarisée. À la 1ʳᵉ ouverture :
  1. glisser DeEplan dans *Applications*, puis l'ouvrir : macOS refuse une première fois ;
  2. *Réglages Système* → *Confidentialité et sécurité* → en bas, **« Ouvrir quand même »**,
     puis confirmer.

  Si macOS affiche encore « DeEplan est endommagé » (versions 1.0.1 et antérieures), dans le
  Terminal : `xattr -cr /Applications/DeEplan.app`, puis rouvrir l'app.
  Le workflow vérifie la signature des deux versions (`codesign --verify --deep --strict`).
- **Linux** : l'`.AppImage` fonctionne directement.

Plus tard : certificat Windows, et compte Apple Developer (99 $/an) pour la notarisation, qui
supprime l'avertissement et permet les mises à jour automatiques sur macOS.
