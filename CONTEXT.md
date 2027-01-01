# Noteorsync — Contexte du projet

## 1. Vue d’ensemble et état au 2027-01-01

**Noteorsync** est le dépôt public de l’écosystème de synchronisation Noteor :

- **PWA actuelle** dans `web/` : React 18, TypeScript, Vite, Dexie/IndexedDB, libsodium WASM et Service Worker ;
- **serveur relais aveugle** dans `sync-server/` : FastAPI/Uvicorn ou serveur Python stdlib, SQLite WAL et blobs chiffrés ;
- **assistant serveur** dans `sync-server-manager/` : interface graphique facultative pour Docker Compose ;
- **modules Desktop partagés** dans `sync/desktop/` : cryptographie Python, adaptateur SQLite et moteur E2EE.

L’application **Desktop PyQt6 complète** est dans le dépôt privé séparé https://github.com/nouhailler/Noteor.

- **Version du package PWA** : `0.1.0` (`package.json` et `web/package.json`).
- **Version du serveur Sync** : `1.1.0` (`sync-server/pyproject.toml`).
- **Version de l’assistant serveur** : `1.1.0`.
- **PWA publique** : https://noteorsync.pages.dev.
- **Desktop courant** : `Noteor v1.3.1`, release https://github.com/nouhailler/Noteor/releases/tag/v1.3.1.
- **Tags/releases GitHub de Noteorsync** : aucun à cette date. Ne pas attribuer à Noteorsync la release Desktop `v1.3.1` ; les releases `v1.3.0` et antérieures restent historiques.
- **Ancien Netlify** `https://noteor.netlify.app` : version historique sans les modules Sync actuels ; ne pas l’utiliser comme référence.
- **Licence déclarée** : MIT.
- **Documentation consolidée le 2027-01-01** : README, CONTEXT et CHANGELOG revus dans les deux dépôts, avec l’historique jusqu’à Desktop `v1.3.1`, les tests actuels et les prochaines étapes.
- **Source Desktop post-release** : le `main` de Noteor contient l’onboarding contextuel de la PR #2 (`8b4bbc5`, fusion `f0bead2`) après l’asset `v1.3.1` ; ce travail n’est pas dans le `.deb` publié et nécessite une future version si sa distribution est demandée.

## 2. Qui fait quoi et de quoi a-t-on besoin ?

| Composant | Dépôt / dossier | Qui en a besoin ? | Prérequis et dépendances |
|---|---|---|---|
| **PWA mobile/navigateur** | `nouhailler/Noteorsync/web/` | Utilisateur mobile, navigateur de bureau et appareil à jumeler. | **Node.js 22 + npm pour le build**, React/TypeScript, Dexie, libsodium WASM, navigateur moderne et HTTPS pour le serveur. |
| **Serveur relais** | `nouhailler/Noteorsync/sync-server/` | Machine qui héberge le relais pour Desktop et PWA. | **Python 3.11+**, FastAPI/Uvicorn/Pydantic ou stdlib ; Docker Compose en option ; HTTPS pour le mobile. |
| **Assistant serveur** | `nouhailler/Noteorsync/sync-server-manager/` | Administrateur qui veut piloter le serveur depuis une interface. | Python 3.11+, PyQt6 ou repli Web local ; Docker/Docker Compose pour les conteneurs. |
| **Modules Desktop Sync** | `nouhailler/Noteorsync/sync/desktop/` puis `nouhailler/Noteor/sync/` | Développeur/intégrateur du client Desktop. | Python 3.11+ pour les modules partagés, **libsodium23** via `ctypes`. |
| **Desktop Noteor** | `nouhailler/Noteor` | Utilisateur Linux avec l’application PyQt6. | Python 3.10+, PyQt6, Markdown, SQLite, ALSA/D-Bus/GI ; libsodium23 pour E2EE ; `.deb` ou source. |

### Dépendances à ne pas confondre

- **Node.js/npm** sert à compiler la PWA, pas à faire fonctionner le `.deb` Desktop.
- **Docker** sert au serveur, pas à l’application Desktop.
- **libsodium23** est nécessaire au cryptage Python Desktop ; la PWA utilise ses propres dépendances WASM/npm.
- **FastAPI/Uvicorn** sont nécessaires au mode serveur FastAPI, pas au mode stdlib.
- **cloudflared, Tailscale ou Caddy** sont des choix d’exposition HTTPS, pas des dépendances du chiffrement.
- **OpenRouter** n’est nécessaire que pour la transcription IA de la PWA ; sa clé API est facultative et sensible.
- **gh** est facultatif pour la vérification des releases Desktop ; il ne sert pas au chiffrement.

## 3. Architecture du dépôt

```text
Noteorsync/
├── .github/workflows/ci.yml       # CI Python, PWA, FastAPI/Uvicorn et audits
├── package.json / bun.lock        # workspace npm et dépendances crypto partagées
├── web/                           # PWA actuelle
│   ├── public/
│   │   ├── icon.svg / favicon.svg # icônes sources
│   │   ├── _headers               # CSP, permissions et cache Cloudflare
│   │   └── sw-sync.js             # Background Sync des mises à jour
│   ├── src/
│   │   ├── App.tsx                # montage PWA, auto-sync et update manager
│   │   ├── components/            # notes, Markdown, graphe, calendrier, Sync, SyncGuide, Settings…
│   │   ├── db/index.ts            # Dexie/IndexedDB, outbox, révisions et conflits
│   │   ├── services/
│   │   │   ├── openrouter.ts      # transcription IA facultative
│   │   │   └── updates.ts         # centre de mises à jour PWA
│   │   └── sync/
│   │       ├── crypto.ts / crypto.worker.ts
│   │       ├── vault.ts           # coffre en RAM et verrouillage
│   │       ├── engine.ts          # push/pull, DAG, médias NTRM1
│   │       ├── autoSync.ts        # synchro automatique PWA
│   │       ├── guide.ts           # contenu des scénarios d’aide guidée
│   │       ├── syncCoordinator.ts # promesse partagée manuel/auto
│   │       └── __tests__/         # tests crypto, DB, sécurité, E2E et auto-sync
│   ├── vite.config.ts             # version.json, PWA, Workbox et NetworkOnly API
│   └── wrangler.toml              # configuration Pages (dist)
├── sync-server/
│   ├── app/main.py                # API FastAPI /healthz et /api/v1/*
│   ├── app/stdlib_server.py       # repli HTTP/1.1 sans dépendance tierce
│   ├── app/services/sync_service.py
│   ├── app/storage/database.py    # SQLite WAL serveur
│   ├── tests/test_fastapi_uvicorn.py
│   ├── compose.yaml / Dockerfile  # déploiement Docker
│   ├── Caddyfile.example          # TLS optionnel
│   ├── pyproject.toml             # FastAPI/Uvicorn/Pydantic, version 1.1.0
│   └── scripts/backup.sh          # sauvegarde cohérente WAL + blobs
├── sync-server-manager/
│   ├── main.py / manager_core.py  # CLI et gestion Compose/HTTP
│   ├── gui_pyqt.py / gui_web.py   # GUI native ou repli Web local
│   ├── scripts/check_deps.sh      # vérifications des prérequis
│   └── packaging/                 # construction du .deb de l’assistant
├── sync/desktop/
│   ├── crypto.py                  # libsodium.so.23 via ctypes
│   ├── sqlite_sync_adapter.py     # migration SQLite v1 → v2 WAL
│   └── engine.py                  # moteur E2EE Desktop, HTTP, DAG et NTRM1
├── docs/
│   ├── DEPLOYMENT.md              # guide de déploiement
│   ├── screenshots/               # captures versionnées des README
│   └── sync/                      # spécifications, crypto, protocole et audits
├── tests/
│   ├── crypto-vectors/            # vecteurs Python ↔ TypeScript
│   └── python/                    # unittest Python, sécurité et E2E
└── README.md / CONTEXT.md / CHANGELOG.md
```

Le dossier `web/` de l’ancien dépôt **Noteor Desktop** est une version web historique. La PWA avec Sync et centre de mises à jour est uniquement celle de **Noteorsync/web/**.

## 4. Modèle de données et cryptographie

### Côté PWA

Dexie/IndexedDB stocke les notes, catégories, dossiers, tags, pièces jointes et les tables Sync :

- `sync_operations` : outbox des mutations ;
- `sync_revisions` : révisions et DAG ;
- `sync_conflicts` : conflits à résoudre ;
- `sync_pending_ops` : dépendances manquantes à résoudre ;
- `sync_tombstones` : suppressions propagées ;
- `sync_state` : curseur `server_seq`, epoch de clé, appareil et état local.

Les identifiants sont des UUID v4 (`sync_id`), les dates sont en UTC RFC 3339 et les wikilinks utilisent `[[Titre|@uuid]]`. Les tags sont normalisés avec déduplication Unicode.

### Côté Desktop

La base locale reste `~/.local/share/Noteor/notes.db`, en WAL après migration. Les tables métier historiques sont `folders`, `categories`, `notes`, `tags`, `note_tags` et `attachments` ; les tables Sync ajoutent les opérations, révisions, conflits, dépendances, tombstones et état.

### Primitives partagées

- **Argon2id** pour la dérivation de clé, exécuté dans un Web Worker côté PWA et avec plafonds côté Python.
- **HKDF-SHA-256** pour la hiérarchie de clés.
- **XChaCha20-Poly1305** pour le chiffrement authentifié.
- **X25519 `crypto_box_seal`** pour les enveloppes asymétriques et la révocation/rotation d’époque.
- **NTRM1** avec `crypto_secretstream_xchacha20poly1305` pour les médias chunkés.
- Coffre en RAM uniquement côté PWA, verrouillage par inactivité et effacement mémoire.
- Clé de secours **VSK 256 bits** à conserver hors de l’appareil ; elle ne doit jamais être commitée.

Le serveur relais ne reçoit pas la VSK ni le contenu en clair. Il stocke des opérations et blobs chiffrés, avec SQLite WAL et une API `/api/v1/*`.

## 5. Fonctionnalités PWA implémentées

### Notes, Markdown et organisation

- [x] Éditeur Markdown avec barre de formatage, aperçu temps réel et auto-sauvegarde.
- [x] Wikilinks `[[Titre|@uuid]]`, backlinks automatiques et navigation.
- [x] Graph view interactive (zoom, déplacement, ouverture) et calendrier mensuel/hebdomadaire avec glisser-déposer.
- [x] Catégories colorées, dossiers, tags normalisés, filtres texte/type/date/catégorie/dossier/tag.
- [x] Sélection multiple, opérations groupées, corbeille, restauration et export/import JSON.
- [x] Enregistrement vocal, capture/import d’images, lecteur audio et transcription OpenRouter facultative.
- [x] Aide contextuelle et icônes d’interface.

### Coffre, jumelage et conflits

- [x] Création d’un coffre chiffré et génération d’une clé de secours 256 bits.
- [x] Jumelage QR/JSON avec HMAC et enveloppe éphémère.
- [x] Gestion des appareils, révocation et rotation d’époque cryptographique.
- [x] Détection des conflits par DAG sans écrasement silencieux.
- [x] Résolution : **Garder locale**, **Prendre distante**, **Garder les deux**, **Fusionner**.
- [x] Verrouillage du pairing après les échecs et contrôle de `vault_id`/monotonie `server_seq`.

## 6. Synchronisation automatique PWA

Fichiers principaux : `web/src/sync/autoSync.ts`, `web/src/sync/syncCoordinator.ts`, `web/src/App.tsx` et `web/src/components/SyncModal.tsx`.

- Déclenchement après modification avec **debounce de 1000 ms**.
- Poll des opérations en attente toutes les **2000 ms**.
- Vérification périodique toutes les **30000 ms** lorsque le document est visible.
- Reprise réseau toutes les **15000 ms** par défaut.
- Déclencheurs supplémentaires : `online`, `focus` et `visibilitychange` au retour au premier plan.
- Le bouton manuel **Synchroniser maintenant** et l’automatisation utilisent `syncVaultSession()` et partagent la **même promesse en cours** pour un couple coffre/appareil.
- Une autre session de coffre en cours est refusée pour éviter les opérations push/pull concurrents.
- Les erreurs réseau (`fetch`, offline, timeout, connection) sont retentées.
- Les erreurs HTTP, d’authentification ou de données mettent l’automatisation en pause jusqu’à une action manuelle.
- Le service worker ne met pas en cache les appels `/api/v1/*` : ils restent en `NetworkOnly`.

### Aide guidée PWA

Le bouton **Guide** de `SyncModal` ouvre `SyncGuide.tsx`, alimenté par `web/src/sync/guide.ts`. Le parcours propose quatre scénarios : nouveau PC Desktop, Desktop déjà jumelé, création de coffre et dépannage réseau. Il guide sans modifier la configuration et renvoie vers **Jumelage QR** lorsque le coffre est déverrouillé.

Le scénario de changement de machine explique de générer le QR sur l’appareil existant, d’utiliser la même URL HTTPS du serveur, de lancer `sync_runtime.py join` sur le nouveau Desktop, d’approuver depuis la PWA puis d’utiliser `F6`. Il interdit de copier l’ancien `sync-test.json` et rappelle que `localhost` désigne le téléphone sur mobile.

## 7. Centre de mises à jour PWA

Fichiers principaux : `web/src/services/updates.ts`, `web/src/components/Settings.tsx`, `web/vite.config.ts` et `web/public/sw-sync.js`.

### Informations affichées

Dans **Paramètres → Système et mises à jour** :

- version installée et commit ;
- date de release et date de build ;
- dernière date de vérification ;
- dernière version connue lorsque `version.json` est lisible ;
- état de disponibilité ou de rechargement d’une mise à jour.

### Actions et automatisation

- Bouton **Vérifier les mises à jour**.
- Bouton **Forcer la mise à jour**.
- `version.json` généré pendant le build Vite avec `version`, `commit`, `releaseDate` et `buildDate`.
- Vérifications automatiques toutes les **5 minutes** application ouverte.
- Vérification du service worker toutes les **60 secondes**.
- Background Sync avec le tag `noteor-update-check` quand le navigateur le propose.
- `skipWaiting: true`, `clientsClaim: true`, `injectRegister: false`.
- `version.json` est en `NetworkOnly` pour éviter une lecture en cache.
- La détection de nouveau build compare le commit installé au commit de `version.json`.

**Limitation importante :** Background Sync et l’exécution en arrière-plan ne sont pas garantis par tous les navigateurs. **iOS peut suspendre ces vérifications lorsque la PWA est fermée** ; les boutons manuels restent le recours fiable.

## 8. Serveur relais et assistant graphique

### Serveur

- API FastAPI (`/healthz`, `/api/v1/*`) et alias de santé selon la spécification.
- Serveur stdlib HTTP/1.1 de repli sans dépendance tierce.
- SQLite WAL pour les opérations et stockage de blobs pour les médias `NTRM1`.
- Docker Compose avec service `noteor-sync`, volume `noteor_sync_data:/data` et liaison locale `127.0.0.1:8787`.
- Caddy optionnel pour TLS si les ports 80/443 sont exposés.
- Sauvegarde à chaud avec `sync-server/scripts/backup.sh` (copie cohérente SQLite + blobs).

### Durcissement HTTP et sécurité

- CORS local par défaut limité à `localhost:3000`/`127.0.0.1:3000` ; `NOTEOR_ENV=production` refuse `*`.
- `NOTEOR_CORS_ORIGINS` doit contenir l’origine exacte de la PWA.
- Plafonds **16 MiB** pour JSON et **4 MiB** par chunk média, avec réponses `413`.
- En-têtes `X-Content-Type-Options: nosniff` et `Cache-Control: no-store`.
- Rejet des horodatages sans fuseau horaire et validation stricte de la pagination.
- Confinement anti-path traversal pour les pièces jointes Desktop.
- Verrouillage/commit du pairing après le cinquième échec.
- Plafonds Argon2id, validation des clés X25519 de 32 octets et mise à zéro des tampons C sensibles.
- Contrôle de `vault_id` et monotonie stricte `server_seq > last_seen_seq` au pull.

### Assistant `noteor-sync-manager`

- Interface PyQt6 avec thème Noteor et repli Web UI locale sans dépendance graphique.
- Vérification de Docker CLI, démon Docker, Docker Compose, `curl`, fichiers `sync-server/` et port local.
- Édition paramétrable de `NOTEOR_DATA_DIR`, `NOTEOR_CORS_ORIGINS` et du port.
- Commandes `up`, `restart`, `stop`, `ps`, test `/healthz` et lecture/filtrage des logs Docker.
- Construction du paquet avec `sync-server-manager/packaging/build_deb.sh` ; le `.deb` généré n’est pas à committer.

## 9. Intégration Desktop réelle

Le Desktop complet est dans **Noteor**, pas dans Noteorsync. Les modules de Noteorsync ont été intégrés dans `Noteor/sync/` et reliés par `Noteor/sync_database.py`, `Noteor/sync_runtime.py` et `Noteor/ui/main_window.py`.

La release Desktop courante est **`v1.3.1`**. Le `main` de Noteor contient aussi l’onboarding contextuel fusionné après cette release (PR #2, `8b4bbc5`, fusion `f0bead2`) ; il s’agit d’un travail source post-release, pas d’un contenu supplémentaire de l’asset `v1.3.1`.

Comportement Desktop :

- migration SQLite v1 → v2 WAL avec UUID, dates UTC, wikilinks et outbox ;
- synchro après sauvegarde avec debounce **1500 ms** ;
- poll des opérations en attente toutes les **5000 ms** ;
- période automatique **30000 ms** ;
- reprise réseau **15000 ms** par défaut ;
- worker Qt sans blocage pour la synchro automatique ;
- bouton manuel **Synchroniser maintenant** et **`F6`** conservés ;
- compte rendu de destination, coffre/appareil, canal chiffré, opérations/médias et conflits ;
- **Paramètres → Informations système…** avec version, date de sortie, dernière vérification, dernière release via `gh` et commande `sudo apt` manuelle.

Le Desktop utilise `libsodium23` via `ctypes`, sans PyNaCl ni compilateur C. Le paquet Debian déclare notamment `python3`, `libsodium23`, `alsa-utils`, `python3-dbus` et `python3-gi` ; `ffmpeg`, `python3-markdown` et `python3-pil` sont recommandés.

**Limitation actuelle :** le QR/JSON Desktop est importé par la CLI `sync_runtime.py join` dans l’environnement de test ; il n’y a pas encore de bouton QR dans l’UI PyQt6.

## 10. Déploiement et état d’exploitation

### Cloudflare Pages

- Déploiement par **intégration Git** de Cloudflare Pages, pas par Wrangler direct dans le compte courant.
- Racine `/`, commande `npm install && npm run build`, sortie `web/dist`, Node.js 22.
- URL de production actuelle : **https://noteorsync.pages.dev**.
- `web/public/_headers` fournit CSP avec `'wasm-unsafe-eval'` pour libsodium WASM, permissions micro/caméra et règles de cache.
- `web/vite.config.ts` exclut `/api/v1/*` du cache avec `NetworkOnly` et génération de `version.json`.
- Le dernier build connu a produit `version.json`, `sw.js` et `sw-sync.js` ; le déploiement Cloudflare connu affichait le commit `edd3d4c` dans `version.json`. Après le push de cette documentation, vérifier le nouveau déploiement et son commit.

### Serveur local

- Santé locale : `curl -fsS http://127.0.0.1:8787/healthz` → `{"status":"ok","version":"1.1.0"}`.
- `/` n’est pas une interface web ; une réponse `{"detail":"Not Found"}` sur `/` ne signifie pas que le serveur est en panne.
- Le conteneur de test `noteor-sync-server` était sain avec le réseau hôte du Compose de test et le volume `noteor-local_noteor_sync_data:/data`.
- Le serveur doit être exposé en HTTPS pour le mobile via Cloudflare Tunnel, Tailscale Serve ou Caddy.

### Tunnel et DNS

- Un tunnel quick Cloudflare `trycloudflare.com` a été utilisé pour tester le mobile : `https://under-heather-astronomy-www.trycloudflare.com`. Cette URL est temporaire, peut être inactive et ne doit pas être présentée comme un point d’accès permanent.
- Son premier `NXDOMAIN` était un délai de propagation DNS, pas un échec définitif.
- Cette URL est **temporaire**, sans garantie de disponibilité ; ne pas en faire un point d’accès permanent.
- Le tunnel nommé de connexion a été arrêté après les essais.
- Le domaine `swinux.ch` et ses **93 entrées DNS** n’ont pas été importés dans Cloudflare. Ne pas importer/migrer cette zone pour Noteor ; le test quick ne nécessite pas cette migration.

### Sauvegardes et données

- Desktop : sauvegarder `~/.local/share/Noteor/notes.db` et `media/`.
- Serveur : sauvegarder le volume SQLite WAL et les blobs avec `scripts/backup.sh`.
- PWA : IndexedDB reste local au navigateur ; exporter les notes si nécessaire.
- Les bases, médias, coffres, clés, jetons et QR réels ne doivent jamais être versionnés.

### Mise en route et dépannage réseau

1. Démarrer le serveur et son exposition HTTPS, puis vérifier `/healthz`.
2. Dans la PWA, ouvrir **Paramètres → Synchronisation E2EE** et créer un coffre avec l’URL HTTPS du serveur et un mot de passe fort.
3. Conserver la clé de secours 256 bits hors de l’appareil, puis créer une note ou un média pour tester la synchro automatique ou manuelle.
4. Jumeler un second appareil avec **Jumelage QR** et approuver le JSON depuis le premier appareil. Le Desktop utilise actuellement la CLI `sync_runtime.py join`.
5. Utiliser **Paramètres → Système et mises à jour** pour vérifier ou forcer une mise à jour PWA.

Dépannage :

- **`Failed to fetch` sur mobile** : `localhost` et `127.0.0.1` désignent le téléphone, pas le PC. Utiliser l’URL HTTPS du serveur/tunnel et vérifier le CORS.
- **`http://localhost:8787` sur mobile** : adresse inadaptée au téléphone ; elle ne vaut que pour un client sur le poste local.
- **`{"detail":"Not Found"}` sur `/`** : la racine n’est pas une page web ; utiliser `/healthz` ou les routes `/api/v1/*`.
- **Erreur CORS** : ajouter l’origine exacte de la PWA à `NOTEOR_CORS_ORIGINS` et redémarrer le serveur.
- **PWA HTTPS appelant du HTTP** : le contenu mixte est bloqué ; utiliser Cloudflare Tunnel, Tailscale Serve ou Caddy avec HTTPS.

## 11. CI, tests et vérifications

### CI GitHub Actions

Le workflow `.github/workflows/ci.yml` comprend :

- matrice Python **3.11/3.12** pour compilation, lint Ruff et tests unittest ;
- TypeScript, Vitest et build PWA avec Node.js 22 ;
- tests FastAPI/Uvicorn avec `pytest` ;
- audits JS avec Bun et Python avec `pip-audit` ;
- invariants statiques de sécurité et hygiène des secrets ;
- actions épinglées par SHA, permissions `contents: read`, timeouts et concurrence.

### Vérifications locales du 2027-01-01

- PWA : lint TypeScript, **29 tests Vitest** et build de production réussis ; `version.json`, `sw.js` et les autres fichiers attendus sont générés.
- Python/serveur : **25 tests `unittest`** et **3 tests FastAPI/Uvicorn** réussis.
- Desktop : **9 tests `unittest`** réussis après l’intégration de l’onboarding contextuel ; les tests Qt de fumée auto-sync/`F6`, paramètres système et paquet extrait avaient été validés lors des étapes précédentes.
- Release Desktop `v1.3.1` : tag conservé sur `98762a720a56904debf9c795b642f6406c5223a1`, asset `noteor_1.3.1_amd64.deb` vérifié avec SHA-256 `a3a49b47b64ca3e88076abec9c6e149701480dc0db61b1d24668b1365496da85`, identique au paquet local et au téléchargement.
- Le run GitHub Actions Noteorsync `53006391185` et le contrôle Cloudflare Pages avaient réussi lors de la mise à jour fonctionnelle précédente. Le run `52998536988` et les vérifications Desktop `v1.3.0`/PWA 26 tests sont des références historiques.

Après le push de cette documentation, vérifier la nouvelle exécution CI et le déploiement Cloudflare Pages.

### Commandes de vérification

```bash
cd /home/patrick/Documents/AISTUDIO/Projet/Noteorsync
npm install
npm run lint
npm run build
npx vitest run
sync-server/.venv/bin/python -m unittest discover -s tests/python -v
sync-server/.venv/bin/pytest -v sync-server/tests
bun audit --production --audit-level=low

cd /home/patrick/Documents/AISTUDIO/Projet/Noteor
env -u LD_LIBRARY_PATH .venv/bin/python -m unittest discover -s tests -v
env -u LD_LIBRARY_PATH .venv/bin/python -m py_compile config.py
env -u LD_LIBRARY_PATH bash packaging/build_deb.sh
```

## 12. Historique des principales étapes

- Version web React/PWA initiale et icônes.
- Wikilinks UUID et en-têtes de sécurité.
- Synchronisation E2EE initiale et serveur relais.
- Assistant graphique Noteor Sync Manager.
- Spécifications v1.1 et vecteurs cryptographiques croisés.
- Durcissement de la validation des entrées et des tests adversariaux.
- Mise en place puis mise à jour des GitHub Actions.
- Ignore des artefacts Python/Node et correctif de dépendance `cross-spawn`.
- Correction CORS pour l’origine PWA.
- Synchronisation automatique PWA, avec coordination manuelle/automatique.
- Centre de mises à jour PWA et `version.json`.
- Synchronisation automatique Desktop et informations système Desktop.
- Releases Desktop `v1.0.0`, `v1.1.0`, `v1.2.0`, `v1.3.0` et `v1.3.1` dans le dépôt Noteor, sans réécriture des releases existantes.
- Synchronisation automatique Desktop/PWA, aide guidée, charte Desktop modernisée et centre de mises à jour PWA.
- Onboarding contextuel Desktop intégré par la PR #2 (`8b4bbc5`, fusion `f0bead2`) après la release `v1.3.1`.
- Documentation README/CONTEXT/CHANGELOG actualisée le 2026-12-31 puis consolidée le 2027-01-01 dans les deux dépôts.

## 13. Bugs et difficultés résolus

1. **CORS PWA refusé** : origine PWA autorisée côté serveur et Desktop de test.
2. **Conflit `libstdc++.so.6` avec Qt** : utiliser `env -u LD_LIBRARY_PATH` pour les builds/Qt concernés.
3. **Wrangler direct « Project not found »** : utiliser l’intégration Git Cloudflare Pages avec les accès du compte courant.
4. **Ancien Netlify sans Sync** : ne pas l’utiliser ; la PWA de référence est Cloudflare Pages.
5. **Tunnel quick initialement en NXDOMAIN** : délai de propagation DNS, puis résolution et tests CORS/santé réussis.
6. **iOS arrière-plan** : limitation assumée et boutons manuels conservés.
7. **Anciens exemples de dépôt/URL** : les README et CONTEXT distinguent désormais Noteor Desktop et Noteorsync.
8. **Push documentaire refusé après l’avance de la PR #2** : le commit a été rebasé normalement sur `origin/main`, sans force-push, en conservant le travail onboarding distant.

## 14. Prochaines étapes et travail restant

1. **Choisir un point d’accès HTTPS durable** pour le mobile : tunnel Cloudflare nommé, Tailscale Serve ou Caddy ; le tunnel quick est seulement pour les tests et n’est pas garanti actif.
2. **Mettre à jour la configuration CORS** avec l’URL exacte de la PWA après tout changement d’URL et redémarrer le serveur.
3. **Tester la restauration** des sauvegardes Desktop et serveur, pas seulement leur création.
4. **Jumelage Desktop natif** : les assistants guidés Desktop et PWA documentent déjà le parcours. Si souhaité, intégrer le QR/JSON directement dans l’UI PyQt6 ; actuellement le jumelage Desktop passe par la CLI de test.
5. **Mises à jour Desktop et paquet** : l’installation reste manuelle avec `sudo apt`. Un dépôt APT ou une mise à jour automatique privilégiée serait un travail futur, pas une fonction livrée. Auditer les `Depends` du `.deb` : le lanceur utilise le `python3` système et PyQt6 doit être disponible (`python3-pyqt6` si absent).
6. **Distribution de l’onboarding post-release** : le `main` de Noteor contient la PR #2, mais l’asset `v1.3.1` a été conservé tel quel. Si cet onboarding doit être livré, créer une nouvelle version Desktop et une nouvelle release, sans modifier `v1.3.1`.
7. **iOS** : conserver les boutons manuels et ne pas promettre de mises à jour automatiques garanties en arrière-plan.
8. **Rapport de préproduction** : le document historique `NOTEOR_SYNC_PREPRODUCTION_REPORT.md` porte encore le verdict daté `NON VALIDÉ`. Les tests FastAPI/Uvicorn et la CI ont depuis été exécutés ; actualiser le rapport formel si un verdict de production est demandé.
9. **Documents historiques** : `docs/DEPLOYMENT.md` et le `TESTING.md` de Noteor ont été alignés sur la procédure actuelle. Les spécifications et rapports dans `docs/sync/` peuvent conserver des exemples datés Netlify/`noteor-pwa.pages.dev` ; ne pas les utiliser comme installation courante sans tenir compte de leur date d’audit.
10. **Release Noteorsync** : aucun tag/release GitHub n’existe dans ce dépôt. Ne créer une release que sur demande explicite et distincte de `Noteor v1.3.1`.
11. **Anciennes suggestions non livrées** : Whisper local, raccourcis pour les pièces jointes, tris supplémentaires et thème sombre restent des idées non priorisées. L’export PDF Desktop est déjà implémenté ; l’export HTML n’est pas un livrable actuel.
12. **Reprise prévue le 2027-01-02** : vérifier les deux branches `main`, la nouvelle CI Noteorsync et le déploiement Cloudflare Pages ; puis décider si une version Desktop supplémentaire est nécessaire pour distribuer l’onboarding.

## 15. Règles de sécurité et de versionnement

- Ne jamais committer de VSK, jeton, clé privée, QR réel, base SQLite, média, configuration de coffre ou secret OpenRouter.
- Ne pas versionner `.venv/`, `venv/`, `node_modules/`, `web/dist/`, `__pycache__/`, `.pyc`, `.db*`, `.wav`, `.mp4` ou `.deb`.
- Les captures `docs/screenshots/*.png` et les icônes SVG sources sont des assets documentaires autorisés.
- Ne pas copier dans un dépôt public les captures de test contenant des identifiants de coffre ou d’appareil.
- Conserver les clés sur les appareils, utiliser HTTPS, restreindre le CORS et sauvegarder les données chiffrées.
