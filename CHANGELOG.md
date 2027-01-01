# Changelog — Noteor

Toutes les évolutions notables de **Noteor** sont documentées dans ce fichier.

---

## [Non publié — Documentation] — 2027-01-01

### Documentation

- [`README.md`](README.md) actualisé : Desktop courant `v1.3.1`, lien et commande d’installation corrigés, SHA-256 de l’asset et vérifications locales ajoutés.
- [`CONTEXT.md`](CONTEXT.md) consolidé au 2027-01-01 : historique jusqu’à `v1.3.1`, intégration Desktop, tests, exploitation, sécurité et check-list de reprise prévue le 2027-01-02.
- [`CHANGELOG.md`](CHANGELOG.md) enrichi sans réécriture des entrées historiques ; les références `v1.3.0` restantes appartiennent aux étapes datées.
- Les documents de **Noteorsync** et de **Noteor Desktop** ont été alignés sur les mêmes rôles, versions et limites.

### Post-release Desktop

- La PR #2 d’onboarding contextuel (`8b4bbc5`, fusion `f0bead2`) est présente dans le `main` de Noteor après l’asset `v1.3.1`.
- La release `v1.3.1` et son `.deb` ont été conservés ; une nouvelle version sera nécessaire pour distribuer cet onboarding sans modifier l’asset existant.

### Vérification

- PWA : lint TypeScript, **29 tests Vitest** et build de production réussis.
- Python : **25 tests `unittest`** ; FastAPI/Uvicorn : **3 tests** réussis.
- Desktop : **9 tests `unittest`** réussis après intégration de l’onboarding.
- Asset Desktop `v1.3.1` vérifié : SHA-256 `a3a49b47b64ca3e88076abec9c6e149701480dc0db61b1d24668b1365496da85`.
- Le run CI `53006391185` et Cloudflare Pages avaient réussi lors de la mise à jour fonctionnelle précédente ; le nouveau run après ce push reste à contrôler.

---

## [Non publié — PWA 0.1.0 / Sync 1.1.0] — 2026-12-31

### Ajouté

- **Aide guidée de synchronisation PWA** dans `web/src/components/SyncGuide.tsx` et `web/src/sync/guide.ts`, accessible depuis le bouton **Guide**, avec scénarios pour nouveau PC, coffre existant, création de coffre et dépannage.
- **Synchronisation PWA automatique** dans `web/src/sync/autoSync.ts` et `web/src/sync/syncCoordinator.ts` :
  - après modification, au retour en ligne, au focus et au retour au premier plan ;
  - poll des opérations en attente, vérification périodique, debounce et reprise réseau ;
  - promesse partagée entre le bouton manuel et l’automatisation pour éviter les push/pull concurrents ;
  - nouvelle tentative uniquement pour les erreurs réseau, avec pause manuelle pour les erreurs HTTP, d’authentification ou de données.
- **Centre PWA « Système et mises à jour »** dans `web/src/components/Settings.tsx` et `web/src/services/updates.ts` :
  - version, commit, date de release, date de build et dernière vérification ;
  - boutons **Vérifier les mises à jour** et **Forcer la mise à jour** ;
  - génération de `version.json` pendant le build Vite ;
  - vérifications toutes les 5 minutes application ouverte et du service worker toutes les 60 secondes ;
  - Background Sync `noteor-update-check` lorsqu’il est supporté.
- **Documentation README/CONTEXT/CHANGELOG** actualisée dans Noteor et Noteorsync, avec captures, icônes, rôles des dépôts, dépendances, exploitation et prochaines étapes.
- **Guide `docs/DEPLOYMENT.md`** réécrit pour la PWA Cloudflare actuelle, le serveur HTTPS, le Desktop `v1.3.0`, le jumelage CLI et le dépannage mobile.

### Corrigé

- **CORS Sync** : autorisation de l’origine PWA dans `5fc8714`.
- **Artefacts de build** : ignore des environnements, caches, bases, médias et paquets générés ; dépendances de build mises à jour.
- **CI et sécurité** : workflows GitHub Actions actualisés, tests adversariaux et invariants de sécurité conservés dans la section de préproduction ci-dessous.

### Desktop associé

- La release **Noteor Desktop `v1.3.0`** est publiée dans le dépôt privé `nouhailler/Noteor`, avec le paquet `noteor_1.3.0_amd64.deb`.
- Elle apporte les informations système Desktop et embarque la synchronisation automatique Desktop. Elle ne fait pas partie d’une release GitHub de Noteorsync.
- PWA de référence : https://noteorsync.pages.dev.

### Vérification

- PWA : **26 tests Vitest réussis** et build de production réussi avant cette documentation.
- Desktop : **4 tests unittest réussis** et tests Qt de fumée associés.
- Le run GitHub Actions `52998536988` et le contrôle Cloudflare Pages avaient réussi avant cette mise à jour documentaire.
- Après le push de cette documentation, vérifier la nouvelle CI et le déploiement Pages.

> **Limitation iOS :** les vérifications en arrière-plan peuvent être suspendues par iOS. Les boutons manuels restent le recours fiable.

---

## [Non publié — Préproduction] — 2026-11-20

### Ajouté
- **Pipeline CI GitHub Actions (`.github/workflows/ci.yml`)** :
  - 4 jobs (`python-and-crypto-interop` matrice `3.11`/`3.12`, `web-pwa-and-e2e`, `fastapi-uvicorn-server`, `security-and-audit`) avec permissions minimales `contents: read`, `concurrency`, `timeout-minutes` explicites, zéro `continue-on-error` et actions épinglées par SHA immuable.
- **Validation FastAPI / Uvicorn & tests adversariaux de sécurité** :
  - `sync-server/tests/test_fastapi_uvicorn.py` + configuration `[tool.pytest.ini_options]` dans `sync-server/pyproject.toml` (tests `TestClient`, persistance SQLite WAL + blobs après redémarrage d'un sous-processus `uvicorn`, concurrence, CORS, `413` et `scripts/backup.sh`).
  - `tests/python/test_security_adversarial.py` (5 suites négatives Python) et `web/src/sync/__tests__/security_adversarial.test.ts` (4 suites négatives TypeScript) portant la couverture locale vérifiée à **25 tests Python (`unittest`)** et **16 tests TypeScript (`vitest`)**.
- **Documentation d'exploitation & rapport préproduction** :
  - `docs/sync/NOTEOR_SYNC_OPERATIONS.md` (exploitation Docker/Uvicorn `--workers 1`, `NOTEOR_ENV=production`, Tailscale Serve/WireGuard/Tunnel/Caddy, sauvegarde à chaud WAL et procédure de restauration testée).
  - `docs/sync/NOTEOR_SYNC_PREPRODUCTION_BASELINE.md` et `docs/sync/NOTEOR_SYNC_PREPRODUCTION_REPORT.md` (verdict **`NON VALIDÉ`** en attente d'exécution réelle de FastAPI/Uvicorn et de GitHub Actions CI).

### Sécurité & Corrigé
- **Confinement pièces jointes Desktop (`sync/desktop/engine.py`)** : ajout de `_safe_attachment_dest(media_id, file_name)` (validation UUID, assainissement du nom et vérification `.resolve().is_relative_to(media_dir)`) éliminant le risque de Path Traversal lors du téléchargement de médias.
- **Verrouillage effectif du jumelage (`sync-server/app/services/sync_service.py`)** : commit explicite de `failed_attempts` et du statut `locked` au 5e échec dans `confirm_pairing` avant la levée de `ApiError(403, "DEVICE_MISMATCH")` (auparavant annulé par le `ROLLBACK` transactionnel).
- **Bornes crypto & hygiène mémoire (`sync/desktop/crypto.py`, `web/src/sync/crypto.ts`)** : plafonds Argon2id (`ARGON2ID_MAX_MEM_KIB = 524288`, `ARGON2ID_MAX_ITERATIONS = 20`), rejet des booléens, vérification stricte de longueur `32` octets des clés X25519 et mise à zéro `memset` des tampons C sensibles.
- **Anti-rejeu & isolation multi-coffre (`sync/desktop/engine.py`, `web/src/sync/engine.ts`)** : contrôle systématique de concordance `vault_id` et stricte monotonie `server_seq > last_seen_seq` lors du pull.
- **Durcissement HTTP & parité serveur (`sync-server/app/main.py`, `app/stdlib_server.py`, `sync_service.py`)** : CORS par défaut restreint à `localhost:3000`/`127.0.0.1:3000` avec refus de `*` si `NOTEOR_ENV=production` ; en-têtes `X-Content-Type-Options: nosniff` et `Cache-Control: no-store` ; plafonds pré-lecture `413` (`16 MiB` JSON / `4 MiB` PUT média) avec drainage borné anti-RST sur `stdlib_server` ; lecture/hachage/envoi streamés des médias ; rejet `400` des horodatages sans fuseau horaire, plafond `16 KiB` sur `vsk_recovery_envelope` et validation stricte de pagination.

---

## [1.1.0] — 2026-11-19

### Ajouté
- **Synchronisation chiffrée de bout en bout (E2EE) multi-appareils** :
  - Primitives cryptographiques strictement interopérables entre TypeScript (`libsodium-wrappers-sumo`) et Python (`libsodium.so.23` via `ctypes`) : dérivation **Argon2id**, hiérarchie **HKDF-SHA-256**, chiffrement authentifié **XChaCha20-Poly1305**, enveloppes asymétriques **X25519 `crypto_box_seal`** et flux médias chunkés **`NTRM1`** (`crypto_secretstream_xchacha20poly1305`).
  - Dérivation Argon2id isolée dans un Web Worker (`web/src/sync/crypto.worker.ts`) et gestion du coffre en RAM avec verrouillage automatique et mise à zéro mémoire (`web/src/sync/vault.ts`).
  - Jumelage rapide par **QR code / JSON** (HMAC + enveloppe éphémère) dans `web/src/components/SyncModal.tsx`.
  - Détection des conflits par **DAG de révisions** sans écrasement silencieux et interface de résolution (`web/src/components/ConflictResolver.tsx` : *Garder locale*, *Prendre distante*, *Garder les deux*, *Fusionner*).
  - Révocation d'appareil avec rotation vers une nouvelle époque cryptographique.
- **Modules Desktop Python (`sync/desktop/`)** :
  - `crypto.py`, `sqlite_sync_adapter.py` et `engine.py` prêts à être branchés sur l'application PyQt6 locale (`DesktopSyncDatabase`, migration automatique SQLite v1 → v2 WAL, file d'attente hors-ligne et gestion des dépendances).
- **Serveur relais aveugle (`sync-server/`)** :
  - API FastAPI (`/healthz`, `/api/v1/*`) + serveur de repli sans dépendance externe (`app/stdlib_server.py`), stockage SQLite WAL et blobs médias `NTRM1`.
  - Déploiement **Docker Compose** (`compose.yaml`, `Dockerfile`, `Caddyfile.example`) et script de sauvegarde à chaud (`scripts/backup.sh`).
- **Assistant graphique Linux `.deb` (`sync-server-manager/`)** :
  - Application packagée en `.deb` (`noteor-sync-manager_1.1.0_all.deb`) reprenant le thème Noteor (Indigo `#4F46E5`, fond `#F9FAFB`, icône carnet/crayon) avec interface native **PyQt6** (`gui_pyqt.py`) et interface **Web UI locale sans dépendance** (`gui_web.py` via `--web`).
  - Vérification automatisée des prérequis (`scripts/check_deps.sh` : Docker CLI, démon Docker, Docker Compose, `curl`, `sync-server/`, disponibilité du port).
  - Édition paramétrable de `sync-server/compose.yaml` (URL PWA **Cloudflare Pages**, `NOTEOR_CORS_ORIGINS`, `NOTEOR_DATA_DIR`, port local) avec aperçu YAML.
  - Contrôle du conteneur (`docker compose up -d --build noteor-sync`, `restart`, `stop`, `ps`), test HTTP `GET /healthz` et consultation/filtrage des logs Docker (incluant le suivi en direct `logs -f`).
- **Déploiement Cloudflare Pages & documentation** :
  - Fichiers `web/wrangler.toml` et `web/public/_headers` (en-têtes de sécurité, CSP `'wasm-unsafe-eval'`, règles de cache PWA) et exclusion Workbox `NetworkOnly` sur `/api/v1/*` dans `web/vite.config.ts`.
  - Guide pas à pas complet dans `docs/DEPLOYMENT.md` et spécifications dans `docs/sync/`.
- **Tests croisés et intégration** :
  - Vecteurs cryptographiques communs (`tests/crypto-vectors/`), suite `unittest` Python (`tests/python/` : 17 tests) et suite Vitest TypeScript incluant E2E live PWA ↔ Serveur ↔ Desktop Python (`web/src/sync/__tests__/` : 10 tests).

### Modifié
- Migration des identifiants et horodatages vers des UUID v4 (`sync_id`), dates UTC RFC 3339, Wikilinks `[[Titre|@uuid]]` et déduplication Unicode des tags dans `web/src/db/index.ts` et `sync/desktop/sqlite_sync_adapter.py`.
- Durcissement de l'éditeur Markdown (`web/src/components/NoteEditor.tsx`) et mise à jour de `README.md`, `CONTEXT.md` et `docs/DEPLOYMENT.md`.

---

## [1.0.0] — 2026-03-21

### Ajouté
- Application Noteor Desktop initiale (Python 3 / PyQt6 / SQLite) et PWA (`web/` : React 18, TypeScript, Dexie) :
  - Prise de notes Markdown avec barre de formatage, aperçu temps réel et auto-sauvegarde.
  - Catégories hiérarchiques colorées, dossiers, tags, recherche full-text, filtres par type/date, vue graphe et vue calendrier.
  - Enregistrement audio (`arecord`/`aplay` + Web Audio), import/capture d'images, import vidéo et enregistrement webcam (`ffmpeg` / `v4l2`).
  - Export/import JSON, corbeille avec restauration et transcription audio via OpenRouter.
