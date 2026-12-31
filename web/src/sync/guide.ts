export type SyncGuideScenarioId =
  | 'new-desktop'
  | 'existing-desktop'
  | 'create-vault'
  | 'troubleshooting';

export interface SyncGuideStep {
  title: string;
  body: string;
  command?: string;
  warning?: string;
}

export interface SyncGuideScenario {
  id: SyncGuideScenarioId;
  label: string;
  description: string;
  steps: SyncGuideStep[];
}

export const SYNC_GUIDE_SCENARIOS: SyncGuideScenario[] = [
  {
    id: 'new-desktop',
    label: 'Nouveau PC Desktop / changement de machine',
    description: 'Rejoins ton coffre existant sur un nouveau Desktop sans copier les clés de l’ancien PC.',
    steps: [
      {
        title: 'Ouvre le coffre sur l’appareil existant',
        body: 'Dans la PWA, va dans Paramètres → Synchronisation E2EE → Jumelage QR. Laisse cette page ouverte sur l’appareil qui contient déjà le coffre.',
      },
      {
        title: 'Vérifie l’URL du serveur',
        body: 'Utilise la même URL HTTPS que la PWA. Pour un tunnel quick, il s’agit d’une adresse https://….trycloudflare.com. N’ajoute pas /healthz ni /api/v1 à cette URL.',
        warning: 'Sur un téléphone, localhost et 127.0.0.1 désignent le téléphone, pas ton PC. Ne donne pas l’URL Cloudflare Pages de la PWA comme URL du serveur.',
      },
      {
        title: 'Génère le QR code de jumelage',
        body: 'Clique sur Générer un QR code de jumelage dans la PWA. Le code est temporaire (10 minutes) et contient un secret de session à ne pas partager publiquement.',
      },
      {
        title: 'Lance le jumelage sur le nouveau Desktop',
        body: 'Dans un terminal sur la nouvelle machine, lance cette commande depuis le dossier Noteor. Colle le JSON du QR lorsque l’invite le demande. Ne copie pas l’ancien fichier sync-test.json.',
        command: '.venv/bin/python sync_runtime.py join --device-name "Noteor Desktop"',
      },
      {
        title: 'Approuve sur l’appareil existant',
        body: 'Dans la PWA, clique sur Approuver et envoyer les clés. Attends la confirmation du Desktop avant de fermer la page.',
      },
      {
        title: 'Redémarre et synchronise',
        body: 'Ouvre Noteor avec le même HOME ou NOTEOR_TEST_HOME si tu utilises l’environnement de test. Clique ensuite sur Synchroniser maintenant ou appuie sur F6. La synchronisation automatique prend ensuite le relais.',
      },
      {
        title: 'Si l’ancienne machine est perdue',
        body: 'Après la réussite du jumelage, va dans la PWA → Appareils et révoque l’ancien appareil. Cela déclenche la rotation des clés de chiffrement.',
        warning: 'Ne révoque pas l’ancien appareil avant que le nouveau Desktop ait bien rejoint et synchronisé le coffre.',
      },
    ],
  },
  {
    id: 'existing-desktop',
    label: 'Synchroniser ce Desktop',
    description: 'Vérifie la configuration et lance une synchronisation sur un Desktop déjà jumelé.',
    steps: [
      {
        title: 'Vérifie la configuration locale',
        body: 'Ouvre Noteor Desktop et regarde le bouton d’état dans la barre inférieure. Si la configuration est absente, utilise le scénario Nouveau PC Desktop pour la créer.',
      },
      {
        title: 'Vérifie le serveur',
        body: 'Le Desktop doit pouvoir joindre l’URL enregistrée dans le coffre. Pour un test sur le même PC, http://127.0.0.1:8787 peut convenir ; pour une autre machine ou le mobile, utilise HTTPS.',
      },
      {
        title: 'Lance la synchronisation',
        body: 'Clique sur Synchroniser maintenant dans le menu Synchronisation ou appuie sur F6. La synchro automatique après sauvegarde et périodique reste active.',
      },
      {
        title: 'Lis le compte rendu',
        body: 'Ouvre Statut et compte rendu pour consulter les envois, les réceptions, les médias, les conflits et les opérations encore en attente.',
      },
      {
        title: 'Résols les conflits si nécessaire',
        body: 'Si des révisions concurrentes sont détectées, compare les versions avant de choisir Garder locale, Prendre distante, Garder les deux ou Fusionner.',
      },
    ],
  },
  {
    id: 'create-vault',
    label: 'Créer un coffre depuis la PWA',
    description: 'Commence par la PWA, puis connecte un Desktop à ce nouveau coffre.',
    steps: [
      {
        title: 'Prépare une URL HTTPS pour le serveur',
        body: 'Démarre sync-server et expose-le avec Cloudflare Tunnel, Tailscale Serve ou Caddy. Vérifie /healthz depuis le PC avant de continuer.',
      },
      {
        title: 'Crée le coffre dans la PWA',
        body: 'Ouvre Paramètres → Synchronisation E2EE → Créer un coffre. Saisis l’URL HTTPS du serveur, un nom d’appareil et un mot de passe maître d’au moins 8 caractères.',
      },
      {
        title: 'Conserve la clé de secours',
        body: 'Dans l’onglet Sécurité, affiche temporairement la clé de secours 256 bits et conserve-la hors ligne. Elle ne doit jamais être envoyée au serveur ou commitée.',
      },
      {
        title: 'Connecte les autres appareils',
        body: 'Utilise Jumelage QR pour ajouter un second navigateur ou le scénario Nouveau PC Desktop pour connecter le Desktop avec la CLI de jumelage.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    label: 'Dépanner Failed to fetch, CORS ou localhost',
    description: 'Les vérifications les plus utiles quand la synchronisation ne démarre pas.',
    steps: [
      {
        title: 'Failed to fetch sur mobile',
        body: 'localhost et 127.0.0.1 désignent le téléphone, pas ton PC. Utilise l’URL HTTPS publique du tunnel ou du serveur et vérifie qu’il est accessible depuis le mobile.',
      },
      {
        title: 'http://localhost:8787 sur mobile',
        body: 'Cette adresse ne peut pas joindre le serveur du PC depuis le téléphone. Ne l’utilise que pour un client exécuté sur le même PC.',
      },
      {
        title: 'Le serveur répond Not Found sur /',
        body: 'La racine du serveur n’est pas une page web. Depuis le PC, teste http://127.0.0.1:8787/healthz ; depuis le mobile, teste l’URL HTTPS suivie de /healthz.',
      },
      {
        title: 'Erreur CORS',
        body: 'Ajoute l’origine exacte de la PWA, par exemple https://noteorsync.pages.dev, dans NOTEOR_CORS_ORIGINS du serveur, puis redémarre-le.',
      },
      {
        title: 'PWA HTTPS appelant un serveur HTTP',
        body: 'Le navigateur bloque le contenu mixte. Configure HTTPS avec Cloudflare Tunnel, Tailscale Serve ou Caddy au lieu d’utiliser http:// depuis la PWA publique.',
      },
    ],
  },
];

export function getSyncGuideScenario(id: string): SyncGuideScenario {
  return SYNC_GUIDE_SCENARIOS.find(scenario => scenario.id === id) ?? SYNC_GUIDE_SCENARIOS[0];
}
