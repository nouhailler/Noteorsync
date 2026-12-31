# Guide de déploiement — Noteor PWA, serveur Sync et Desktop

Ce guide décrit la procédure **actuelle** de l’écosystème Noteor au 2026-12-31.

- **PWA et serveur** : ce dépôt `nouhailler/Noteorsync`.
- **Desktop PyQt6** : dépôt séparé `nouhailler/Noteor`, version `v1.3.0`.
- **PWA publique** : https://noteorsync.pages.dev.
- **Release Desktop** : https://github.com/nouhailler/Noteor/releases/tag/v1.3.0.

Les anciens documents de spécification dans `docs/sync/` peuvent contenir des exemples historiques Netlify ou `noteor-pwa.pages.dev`. Pour une installation réelle, suivre ce guide et les README principaux.

---

## 1. Responsabilités et prérequis

| Composant | Rôle | Prérequis |
|---|---|---|
| **PWA `web/`** | Notes, médias, IndexedDB, coffre E2EE, synchro et mises à jour. | Node.js 22 + npm pour le build, navigateur moderne, HTTPS pour le serveur depuis mobile. |
| **Serveur `sync-server/`** | Relais aveugle des opérations et médias chiffrés, SQLite WAL et blobs. | Python 3.11+, FastAPI/Uvicorn ou stdlib ; Docker Compose en option. |
| **Desktop `Noteor`** | Application PyQt6 locale, SQLite, médias, client E2EE et `.deb`. | Python 3.10+, PyQt6, Markdown, ALSA/D-Bus/GI ; libsodium23 pour E2EE. |
| **Assistant `sync-server-manager/`** | Configuration et pilotage facultatif de Docker Compose. | Python 3.11+, PyQt6 ou repli Web ; Docker pour les conteneurs. |

Le serveur ne reçoit pas la VSK ni le contenu en clair. Les clés restent sur les appareils. Le mobile doit utiliser une URL **HTTPS** ; le CORS du serveur doit autoriser l’origine exacte de la PWA.

---

## 2. Démarrer le serveur Sync

### Option A — Docker Compose

```bash
cd sync-server
```

Dans `compose.yaml`, renseigner au minimum :

```yaml
environment:
  NOTEOR_DATA_DIR: /data
  NOTEOR_CORS_ORIGINS: "https://noteorsync.pages.dev,http://localhost:3000"
```

Adapter la liste si vous utilisez une autre URL de PWA. Démarrer uniquement le relais si vous utilisez un tunnel HTTPS externe :

```bash
docker compose up -d --build noteor-sync
curl -fsS http://127.0.0.1:8787/healthz
# {"status":"ok","version":"1.1.0"}
```

Les données sont stockées dans le volume Docker `noteor_sync_data`, monté sur `/data`.

### Option B — Python natif avec FastAPI/Uvicorn

```bash
cd sync-server
python3 -m venv .venv
source .venv/bin/activate
pip install -e .

mkdir -p "$HOME/noteor-sync-data"
export NOTEOR_DATA_DIR="$HOME/noteor-sync-data"
export NOTEOR_ENV=production
export NOTEOR_CORS_ORIGINS="https://noteorsync.pages.dev,http://localhost:3000"
uvicorn app.main:app --host 127.0.0.1 --port 8787 --workers 1
```

### Option C — Python stdlib sans dépendance tierce

```bash
cd sync-server
NOTEOR_DATA_DIR="$HOME/noteor-sync-data" \
NOTEOR_CORS_ORIGINS="https://noteorsync.pages.dev,http://localhost:3000" \
PORT=8787 python3 -m app.stdlib_server
```

Le serveur applique des plafonds de **16 MiB** pour le JSON et **4 MiB** par chunk média. En production, ne pas autoriser `*` dans le CORS.

### Assistant graphique facultatif

```bash
bash sync-server-manager/packaging/build_deb.sh
sudo apt install ./sync-server-manager/dist/noteor-sync-manager_1.1.0_all.deb
noteor-sync-manager
```

L’assistant vérifie Docker, Compose, `curl`, les fichiers du serveur, le port, `/healthz` et les logs. Le `.deb` généré n’est pas un fichier à committer.

---

## 3. Exposer le serveur en HTTPS pour le mobile

Une PWA publique en HTTPS ne peut pas appeler un serveur en HTTP depuis un téléphone à cause du contenu mixte. Choisir une de ces solutions :

### Test rapide — Cloudflare Tunnel quick

```bash
cloudflared tunnel --url http://127.0.0.1:8787
```

L’URL `trycloudflare.com` est **temporaire** et peut changer ou expirer. Elle sert aux tests, pas à une installation durable. Un premier `NXDOMAIN` peut être un délai de propagation DNS.

### Installation durable

- **Tunnel Cloudflare nommé** : créer et connecter un tunnel, puis associer un nom de domaine ou une URL à `http://127.0.0.1:8787`.
- **Tailscale Serve** : `tailscale serve --bg 8787` pour un VPN privé.
- **Caddy** : utiliser `sync-server/Caddyfile.example` avec un domaine et les ports 80/443 correctement exposés.

Le domaine `swinux.ch` et ses **93 entrées DNS** n’ont pas été importés dans Cloudflare. **Ne pas importer ou migrer cette zone DNS** pour ce projet ; le tunnel quick ne nécessite pas cette opération.

Après toute modification d’URL, mettre à jour `NOTEOR_CORS_ORIGINS` avec l’origine exacte et redémarrer le serveur.

---

## 4. Déployer la PWA sur Cloudflare Pages

La méthode de référence est l’**intégration Git de Cloudflare Pages** :

1. Ouvrir **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Sélectionner `nouhailler/Noteorsync`.
3. Configurer :
   - **Root directory** : `/` ;
   - **Build command** : `npm install && npm run build` ;
   - **Build output directory** : `web/dist` ;
   - **Node.js version** : `22`.
4. Déployer et conserver l’URL fournie. L’URL publique actuelle est https://noteorsync.pages.dev.
5. Ajouter cette origine exacte dans `NOTEOR_CORS_ORIGINS` du serveur et redémarrer celui-ci.

Le déploiement Wrangler direct n’est pas la procédure par défaut : le compte utilisé lors des tests ne trouvait pas les projets `noteorsync`/`noteor-pwa`. Ne pas réessayer cette route sans des accès et un projet adaptés.

Fichiers de configuration utiles :

- `web/wrangler.toml` : sortie `dist` ;
- `web/public/_headers` : CSP avec `'wasm-unsafe-eval'`, permissions micro/caméra et cache ;
- `web/vite.config.ts` : `version.json`, PWA, `NetworkOnly` sur `/api/v1/*` et `version.json`.

### Installer sur mobile

1. Ouvrir https://noteorsync.pages.dev dans Safari (iOS) ou Chrome (Android).
2. Choisir **Sur l’écran d’accueil** sur iOS ou **Installer l’application** sur Android.
3. Ouvrir **Paramètres → Synchronisation E2EE**.
4. Créer un coffre avec l’URL **HTTPS** du serveur et un mot de passe fort.
5. Conserver la **clé de secours 256 bits** hors de l’appareil.

---

## 5. Installer et connecter le Desktop

Télécharger `noteor_1.3.0_amd64.deb` depuis [la release Noteor `v1.3.0`](https://github.com/nouhailler/Noteor/releases/tag/v1.3.0), puis :

```bash
sudo apt install ./noteor_1.3.0_amd64.deb
noteor
```

L’installation `sudo` est manuelle ; l’application ne lance pas de privilèges automatiquement.

Pour synchroniser avec un coffre PWA existant :

1. Dans la PWA, ouvrir **Paramètres → Synchronisation E2EE → Jumelage QR** et générer le QR/JSON.
2. Sur le Desktop de test, importer le JSON avec :

   ```bash
   cd /chemin/vers/Noteor
   .venv/bin/python sync_runtime.py join --device-name "Noteor Desktop"
   ```

3. Approuver et envoyer les clés depuis la PWA.
4. Lancer le Desktop avec le même environnement/`HOME` de test, puis utiliser **Synchroniser maintenant** ou `F6`.

Le Desktop refuse de mélanger une base contenant un autre coffre. Pour un test isolé, utiliser un nouveau `NOTEOR_TEST_HOME`. Le bouton QR dans l’UI PyQt6 n’est pas encore intégré ; la CLI est le chemin actuel. L’assistant **Synchronisation → Assistant guidé…** et le bouton **Guide** de la PWA expliquent cette procédure étape par étape.

Le fichier de configuration contient des clés et jetons. Il est créé en mode `0600` et ne doit jamais être commité ou partagé.

---

## 6. Synchronisation et mises à jour

### Desktop

- Synchronisation automatique après sauvegarde, pour les opérations en attente et périodiquement.
- Debounce `1500 ms`, poll `5000 ms`, période `30000 ms`, reprise réseau `15000 ms` par défaut.
- **Synchroniser maintenant** et `F6` restent disponibles.
- **Paramètres → Informations système…** affiche version, date de sortie, dernière vérification et dernière release.

### PWA

- Synchronisation après modification, au retour en ligne et au premier plan.
- Bouton **Synchroniser maintenant** conservé et partagé avec l’automatisation via une promesse unique.
- **Paramètres → Système et mises à jour** affiche les informations de build et propose **Vérifier les mises à jour** et **Forcer la mise à jour**.
- Vérifications automatiques toutes les 5 minutes application ouverte et service worker toutes les 60 secondes.
- Sur iOS, l’arrière-plan peut être suspendu : utiliser les boutons manuels si nécessaire.

---

## 7. Vérifications et dépannage

```bash
# Santé locale du serveur
curl -fsS http://127.0.0.1:8787/healthz

# Tests PWA et Python depuis Noteorsync
npm install
npm run lint
npm run build
npx vitest run
python3 -m venv sync-server/.venv
sync-server/.venv/bin/pip install -e "./sync-server[dev]"
sync-server/.venv/bin/python -m unittest discover -s tests/python -v
sync-server/.venv/bin/pytest -v sync-server/tests
```

| Symptôme | Action |
|---|---|
| `Failed to fetch` sur mobile | Ne pas utiliser `localhost`/`127.0.0.1` du PC sur le téléphone. Utiliser l’URL HTTPS du serveur et vérifier le CORS. |
| `http://localhost:8787` sur mobile | Adresse inadaptée au téléphone ; elle ne fonctionne que pour un client sur le poste local. |
| `{"detail":"Not Found"}` sur `/` | La racine n’est pas une page web. Tester `/healthz` ou les routes `/api/v1/*`. |
| Erreur CORS | Ajouter l’origine exacte de la PWA à `NOTEOR_CORS_ORIGINS` et redémarrer. |
| PWA HTTPS vers serveur HTTP | Contenu mixte bloqué ; configurer HTTPS avec Tunnel, Tailscale ou Caddy. |
| Mise à jour PWA non visible sur iOS | Ouvrir la PWA et utiliser **Vérifier les mises à jour** ou **Forcer la mise à jour**. |

---

## 8. Sauvegardes

Desktop :

```bash
cp -a ~/.local/share/Noteor/notes.db \
  ~/.local/share/Noteor/notes.db.bak.$(date +%Y%m%d)
```

Sauvegarder également le dossier `~/.local/share/Noteor/media/`.

Serveur :

```bash
cd sync-server
NOTEOR_DATA_DIR="$HOME/noteor-sync-data" \
  ./scripts/backup.sh "$HOME/noteor-sync-backups"
```

Avec Docker, sauvegarder le volume `noteor_sync_data` de manière cohérente, y compris SQLite WAL et blobs. Tester la restauration avant de compter sur les sauvegardes.

---

## 9. Documentation associée

- [README Noteorsync](../README.md)
- [`CONTEXT.md`](../CONTEXT.md) — état complet, historique et prochaines étapes.
- [`CHANGELOG.md`](../CHANGELOG.md) — historique des composants.
- [README Desktop Noteor](https://github.com/nouhailler/Noteor#readme)
- [`TESTING.md` de Noteor](https://github.com/nouhailler/Noteor/blob/main/TESTING.md) — environnement de test et jumelage CLI.
