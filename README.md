![Icône Noteor](web/public/icon.svg)

# 📓 Noteorsync

**PWA Noteor + serveur de synchronisation chiffrée de bout en bout (E2EE)**

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org)
[![SQLite](https://img.shields.io/badge/SQLite-WAL-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare%20Pages-PWA-F38020?logo=cloudflarepages&logoColor=white)](https://pages.cloudflare.com)
[![E2EE](https://img.shields.io/badge/E2EE-Argon2id%20%2B%20XChaCha20-4F46E5?logo=lock&logoColor=white)](https://libsodium.gitbook.io/doc)
[![License](https://img.shields.io/badge/License-MIT-green)](#licence)

> **Noteorsync contient la PWA actuelle et le serveur relais.** L’application Desktop PyQt6 est dans le dépôt séparé [`nouhailler/Noteor`](https://github.com/nouhailler/Noteor).

**PWA publique :** https://noteorsync.pages.dev

**Desktop :** https://github.com/nouhailler/Noteor/releases/tag/v1.3.1

> **État documentaire — 2027-01-01 :** la release Desktop courante est `v1.3.1`. Le `main` de Noteor contient également l’onboarding contextuel fusionné après cette release ; il faudra une nouvelle version Desktop pour distribuer ce travail post-release sans modifier l’asset `v1.3.1`.

---

## 🗂️ Qui fait quoi ?

| Composant | Dossier | Rôle | De quoi a-t-il besoin ? |
|---|---|---|---|
| **PWA Noteor** | `web/` | Notes Markdown, médias, IndexedDB, coffre E2EE, synchro automatique et centre de mises à jour sur mobile/navigateur. | **Node.js 22 + npm pour compiler**, navigateur moderne ; **HTTPS** pour contacter le serveur depuis mobile. |
| **Serveur Sync** | `sync-server/` | Relais aveugle des opérations chiffrées et des médias `NTRM1`, SQLite WAL et blobs. | **Python 3.11+**, FastAPI/Uvicorn ou serveur stdlib ; Docker Compose en option. |
| **Assistant serveur** | `sync-server-manager/` | Interface graphique facultative pour configurer et piloter Docker Compose, CORS, port, santé et logs. | Python 3.11+, PyQt6 ou repli Web local ; Docker pour piloter les conteneurs. |
| **Modules Desktop Sync** | `sync/desktop/` | Crypto Python, adaptateur SQLite WAL et moteur E2EE utilisés par le Desktop. | Python 3.11+ et **libsodium23** via `ctypes`. |
| **Desktop Noteor** | dépôt `nouhailler/Noteor` | Application PyQt6 locale, notes/médias, client Sync, `.deb` et informations système. | Python 3.10+, PyQt6, Markdown, ALSA/D-Bus/GI ; libsodium23 pour E2EE. |

Le dossier `web/` de l’ancien dépôt Desktop ne doit pas être confondu avec cette PWA. L’ancien déploiement Netlify n’est pas la référence.

---

## 📸 Captures d’écran

Les six captures sont versionnées dans `docs/screenshots/` et montrent la PWA Noteor.

### Bureau / éditeur Markdown

![Vue d’ensemble des notes, filtres et éditeur Markdown](docs/screenshots/01-notes-preview.png)

*Filtres et organisation, liste des notes et éditeur avec aperçu Markdown en temps réel.*

![Éditeur Markdown avec barre de formatage](docs/screenshots/02-markdown-editor.png)

*Formatage Markdown, tags et wikilinks `[[Note|@uuid]]`.*

### Graph view et calendrier

![Graph view des notes](docs/screenshots/03-graph.png)

*Visualisation interactive des liens entre notes : zoom, déplacement et ouverture.*

![Calendrier des notes](docs/screenshots/04-calendar.png)

*Notes réparties par date dans les vues mensuelle et hebdomadaire.*

### Mobile — PWA installable

![Liste des notes sur mobile](docs/screenshots/05-mobile-list.png)

*Liste mobile avec catégories, filtres et indicateurs de médias.*

![Éditeur de note sur mobile](docs/screenshots/06-mobile-editor.png)

*Éditeur plein écran avec Markdown, tags et backlinks.*

---

## 🔤 Markdown et 🎨 icônes

La PWA prend en charge notamment :

```markdown
## Titre
**gras**, *italique* et `code`
- élément de liste
[[Note|@uuid]]
```

Elle ajoute les backlinks automatiques, la graph view, le calendrier et l’export/import JSON.

| Icône | Signification |
|---|---|
| 🎤 | Audio |
| 🖼️ | Image |
| 🎬 / 🎥 | Vidéo / webcam |
| 🔒 | Coffre E2EE |
| 🔄 | Synchronisation |
| ⚙️ | Paramètres et mises à jour |
| ❓ | Aide contextuelle |

L’icône source est [`web/public/icon.svg`](web/public/icon.svg). Le build génère les icônes PWA PNG `pwa-192.png`, `pwa-512.png` et `apple-touch-icon.png` ; ces fichiers générés ne sont pas à committer.

---

## ✨ Fonctionnalités PWA

### Notes et organisation

- Éditeur **Markdown** avec barre de formatage, aperçu temps réel et auto-sauvegarde.
- Wikilinks UUID, backlinks automatiques, graph view interactive et calendrier.
- Catégories colorées, dossiers, tags normalisés, filtres, sélection multiple et corbeille.
- Import/export JSON et transcription audio via OpenRouter (clé API facultative).

### Média

- Enregistrement vocal depuis le navigateur.
- Capture/import d’images et lecteur audio intégré.
- Médias chiffrés par flux **`NTRM1`** avec `crypto_secretstream_xchacha20poly1305`.

### Coffre et synchronisation E2EE

- Dérivation **Argon2id** dans un Web Worker.
- Hiérarchie **HKDF-SHA-256**, chiffrement **XChaCha20-Poly1305** et enveloppes **X25519 `crypto_box_seal`**.
- Coffre déverrouillé en RAM uniquement, verrouillage par inactivité et effacement mémoire.
- Clé de secours **256 bits** à conserver hors de l’appareil.
- Jumelage **QR code / JSON** avec HMAC et enveloppe éphémère.
- Conflits détectés par **DAG de révisions** : garder locale, prendre distante, garder les deux ou fusionner.
- Révocation d’appareil avec rotation d’époque cryptographique.

### Synchronisation automatique

```text
Modification PWA
      ↓
File d’attente IndexedDB
      ↓
Serveur relais chiffré
      ↓
Desktop Noteor / autre appareil
```

- Synchronisation après modification, au retour en ligne, au focus et au retour au premier plan.
- Poll des opérations en attente toutes les **2 secondes**, vérification périodique toutes les **30 secondes**, debounce de **1 seconde** et reprise réseau toutes les **15 secondes** par défaut.
- Le bouton manuel **Synchroniser maintenant** et la synchro automatique partagent la même promesse en cours : pas de double push/pull concurrent.
- Les erreurs réseau sont retentées ; les erreurs HTTP, d’authentification ou de données demandent une action manuelle.

### Aide guidée de synchronisation

Le bouton **Guide** dans la synchronisation ouvre un parcours pas à pas avec quatre scénarios :

- nouveau PC Desktop ou changement de machine ;
- synchronisation d’un Desktop déjà jumelé ;
- création d’un coffre depuis la PWA ;
- dépannage de `Failed to fetch`, CORS et localhost.

Pour un nouveau Desktop, le guide explique de générer le QR sur l’appareil existant, d’utiliser la même URL HTTPS du serveur, de lancer `sync_runtime.py join`, d’approuver depuis la PWA puis de synchroniser avec `F6`. Il rappelle de ne jamais copier l’ancien `sync-test.json`.

### Centre « Système et mises à jour »

Dans **Paramètres → Système et mises à jour** :

- version installée, commit, date de release, date de build et dernière vérification ;
- bouton **Vérifier les mises à jour** ;
- bouton **Forcer la mise à jour** ;
- `version.json` généré pendant le build Vite ;
- vérifications automatiques toutes les **5 minutes** application ouverte ;
- vérification du service worker toutes les **60 secondes** ;
- Background Sync `noteor-update-check` lorsqu’il est supporté ;
- `skipWaiting: true`, `clientsClaim: true` et `injectRegister: false`.

> **Limitation iOS :** iOS peut suspendre l’exécution en arrière-plan. Les mises à jour automatiques dépendent des capacités du navigateur ; les boutons manuels restent indispensables.

---

## 🚀 Déploiement

### 1. Serveur Sync

#### Docker Compose — recommandé

```bash
cd sync-server
# Renseigner NOTEOR_CORS_ORIGINS avec l'origine exacte de la PWA.
docker compose up -d --build noteor-sync
curl -fsS http://127.0.0.1:8787/healthz
# {"status":"ok","version":"1.1.0"}
```

Le service est lié à `127.0.0.1:8787` par défaut. Les données sont dans le volume Docker `noteor_sync_data` monté sur `/data`.

#### Python natif

```bash
cd sync-server
python3 -m venv .venv
source .venv/bin/activate
pip install -e .

export NOTEOR_DATA_DIR="$HOME/noteor-sync-data"
export NOTEOR_CORS_ORIGINS="https://noteorsync.pages.dev,http://localhost:3000"
uvicorn app.main:app --host 127.0.0.1 --port 8787 --workers 1
```

Mode sans dépendance tierce :

```bash
cd sync-server
NOTEOR_DATA_DIR="$HOME/noteor-sync-data" PORT=8787 python3 -m app.stdlib_server
```

Le serveur impose des bornes de requête (`16 MiB` JSON, `4 MiB` par chunk média), un CORS restreint et refuse `*` en production. Le contenu et les médias sont chiffrés avant envoi ; le serveur ne reçoit ni la VSK ni le texte en clair.

### 2. Exposition HTTPS pour le mobile

Une PWA publique en HTTPS ne peut pas appeler un serveur en HTTP depuis un téléphone. Choisir :

- **Cloudflare Tunnel** : `cloudflared tunnel --url http://127.0.0.1:8787` pour un test rapide, ou un tunnel nommé pour un point d’accès durable ;
- **Tailscale Serve** pour un VPN privé ;
- **Caddy** avec un domaine et les ports 80/443 ouverts.

Le tunnel quick `trycloudflare.com` est **éphémère** et ne doit pas être présenté comme une URL de production. Le domaine `swinux.ch` et ses 93 entrées DNS n’ont pas été importés dans Cloudflare ; aucune migration de zone DNS n’est nécessaire pour le test quick.

### 3. PWA sur Cloudflare Pages

Le dépôt est configuré pour le déploiement par **Cloudflare Pages Git integration** :

- répertoire racine : `/` pour conserver les workspaces npm ;
- commande : `npm install && npm run build` ;
- dossier de publication : `web/dist` ;
- version Node.js : `22`.

L’URL publique actuelle est https://noteorsync.pages.dev. Après déploiement, ajouter exactement cette origine dans `NOTEOR_CORS_ORIGINS` et redémarrer le serveur.

Installation mobile : ouvrir l’URL dans Safari (iOS) ou Chrome (Android), puis **Ajouter à l’écran d’accueil / Installer l’application**.

### 4. Desktop

Le Desktop est publié séparément dans [Noteor `v1.3.1`](https://github.com/nouhailler/Noteor/releases/tag/v1.3.1) :

```bash
sudo apt install ./noteor_1.3.1_amd64.deb
noteor
```

SHA-256 de l’asset : `a3a49b47b64ca3e88076abec9c6e149701480dc0db61b1d24668b1365496da85`.

Il faut télécharger le `.deb` depuis la release et utiliser `sudo` manuellement. Le `main` de Noteor contient en outre l’onboarding contextuel ajouté après `v1.3.1` ; ce n’est pas un changement de l’asset publié. Pour jumeler le Desktop à un coffre PWA existant, suivre [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) et [`TESTING.md` de Noteor](https://github.com/nouhailler/Noteor/blob/main/TESTING.md) pour le chemin CLI actuellement disponible.

---

## ✅ Mise en route rapide

1. Démarrer le serveur et son exposition HTTPS, puis vérifier `/healthz`.
2. Ouvrir https://noteorsync.pages.dev et aller dans **Paramètres → Synchronisation E2EE**.
3. Créer un coffre avec l’URL **HTTPS** du serveur et un mot de passe fort ; conserver la **clé de secours 256 bits** hors de l’appareil.
4. Créer une note ou un enregistrement audio : la synchronisation automatique se déclenche, ou utiliser **Synchroniser maintenant**.
5. Pour un second appareil, utiliser **Jumelage QR** et approuver le JSON/QR depuis le premier appareil. Sur Desktop, l’import actuel passe par la CLI `sync_runtime.py join`.
6. Dans **Paramètres → Système et mises à jour**, utiliser les boutons manuels si une vérification ou un rechargement est nécessaire.

### Dépannage réseau et mobile

| Symptôme | Cause probable et action |
|---|---|
| **`Failed to fetch` sur mobile** | Le téléphone ne peut pas joindre `localhost` ou `127.0.0.1` du PC : ces adresses désignent le téléphone. Utiliser l’URL **HTTPS** du tunnel/serveur et vérifier le CORS. |
| **`http://localhost:8787` depuis le mobile** | Ne pas utiliser cette adresse pour un téléphone. Elle ne fonctionne que depuis le poste local et encore seulement en HTTP pour un client local, pas depuis une PWA publique HTTPS. |
| **`{"detail":"Not Found"}` sur `/`** | La racine du serveur n’est pas une page web. Tester `http://127.0.0.1:8787/healthz` depuis le poste ou l’URL HTTPS `/healthz`. |
| **Erreur CORS** | Ajouter l’origine exacte de la PWA à `NOTEOR_CORS_ORIGINS`, puis redémarrer le serveur. |
| **PWA HTTPS appelant un serveur HTTP** | Le contenu mixte est bloqué. Choisir Cloudflare Tunnel, Tailscale Serve ou Caddy avec HTTPS. |

## 🧩 Dépendances

| Dépendance | Niveau | Utilité |
|---|---|---|
| **Node.js 22 + npm** | **Obligatoire pour la PWA** | Build Vite, TypeScript et génération des icônes. |
| **React 18 + TypeScript** | **Obligatoire PWA** | Interface et logique client. |
| **Dexie / IndexedDB** | **Obligatoire PWA** | Stockage local hors ligne et outbox. |
| **libsodium-wrappers-sumo (WASM)** | **Obligatoire PWA E2EE** | Argon2id, XChaCha20-Poly1305 et primitives croisées. |
| **Python 3.11+** | **Obligatoire serveur/modules** | FastAPI/Uvicorn, stdlib ou modules Desktop partagés. |
| **FastAPI + Uvicorn + Pydantic** | **Obligatoire mode serveur FastAPI** | API HTTP et validation. |
| **SQLite WAL** | **Obligatoire** | Base locale PWA/Desktop et base serveur. |
| **libsodium23** | **Obligatoire Desktop E2EE** | Crypto Python via `ctypes`, sans PyNaCl. |
| **Docker + Docker Compose** | **Optionnel serveur** | Déploiement conteneurisé ; le mode natif reste possible. |
| **cloudflared / Tailscale / Caddy** | **Optionnel selon le réseau** | HTTPS du serveur pour mobile. |
| **gh** | **Optionnel Desktop** | Vérification des releases dans les paramètres Desktop. |
| **ffmpeg** | **Recommandé Desktop** | Webcam et vidéo. |
| **OpenRouter key** | **Optionnel PWA** | Transcription IA uniquement ; jamais à committer. |

Les versions exactes sont dans [`package.json`](package.json), [`web/package.json`](web/package.json), [`bun.lock`](bun.lock) et [`sync-server/pyproject.toml`](sync-server/pyproject.toml).

---

## 🧪 Tests et développement local

```bash
# Depuis la racine Noteorsync
npm install
npm run lint
npm run build
npx vitest run

# Environnement Python dédié aux tests
python3 -m venv sync-server/.venv
sync-server/.venv/bin/pip install -e "./sync-server[dev]"

# Modules Python, crypto croisée, adaptateur Desktop et sécurité
sync-server/.venv/bin/python -m unittest discover -s tests/python -v

# Serveur FastAPI + Uvicorn
sync-server/.venv/bin/pytest -v sync-server/tests

# Audit JS runtime (si Bun est disponible)
bun audit --production --audit-level=low
```

**Vérifications locales du 2027-01-01 :** lint TypeScript, **29 tests Vitest**, build PWA de production, **25 tests Python `unittest`** et **3 tests FastAPI/Uvicorn** tous réussis. Le Desktop associé a également validé **9 tests `unittest`** après l’intégration de l’onboarding contextuel.

La CI GitHub Actions couvre la matrice Python 3.11/3.12, TypeScript/Vitest/build PWA, FastAPI/Uvicorn et les audits de sécurité. Les tests adversariaux vérifient notamment CORS, path traversal, anti-rejeu, isolation des coffres, plafonds HTTP et hygiène des secrets.

---

## 📚 Documentation

- [`CONTEXT.md`](CONTEXT.md) — état technique complet, historique, exploitation et prochaines étapes.
- [`CHANGELOG.md`](CHANGELOG.md) — historique des composants et travaux non publiés.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — guide de déploiement détaillé.
- [`docs/sync/`](docs/sync/) — architecture, protocole, crypto, modèle de données, audits et exploitation.
- [`sync-server-manager/README.md`](sync-server-manager/README.md) — assistant graphique et paquet Debian.
- [README du Desktop Noteor](https://github.com/nouhailler/Noteor#readme)
- [CONTEXT et CHANGELOG du Desktop Noteor](https://github.com/nouhailler/Noteor)
- [Releases du Desktop Noteor](https://github.com/nouhailler/Noteor/releases)

> Noteorsync n’a pas de release GitHub à cette date. La release `v1.3.1` et son `.deb` appartiennent à **Noteor Desktop** ; les releases `v1.3.0` et antérieures restent des releases Desktop historiques.

---

## 📃 Licence

Licence **MIT** déclarée par le projet.
