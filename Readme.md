# POC Cap Anti-Bot avec Apache HTTPS, Widget Auto-hébergé et Formulaire HTML 4.01

Ce projet est une preuve de concept (POC) prête à l'emploi sous **Docker Compose** mettant en œuvre la solution anti-bot **Cap** (`capd` + `Valkey`) derrière un reverse proxy **Apache HTTP Server (`httpd`)** en HTTPS.

Il répond à quatre objectifs d'architecture :
1. **Protéger un formulaire de contact en HTML 4.01 Strict** via le Web Component `<cap-widget>`.
2. **Auto-héberger intégralement le widget JS et les solveurs WebAssembly (WASM)** depuis votre propre domaine (aucun appel vers un CDN externe comme jsDelivr).
3. **Séparer strictement l'administration de l'utilisation publique** à l'aide de deux VirtualHosts Apache distincts (`monadmin.localhost` et `mondomaine.localhost`).
4. **Chiffrer les échanges en HTTPS sur le port standard `443`** (avec redirection automatique depuis le port `80`).

---

## Architecture et isolation réseau

Le serveur `capd` embarque nativement le tableau de bord d'administration (`/`), les routes publiques de défi (`/<site-key>/`) ainsi que le serveur d'assets statiques du widget (`/assets/`). L'architecture applique une séparation stricte :

* **Réseaux Docker isolés** :
  * `cap-internal` (`internal: true`) : isole la base de données `valkey` de tout accès externe ou depuis le reverse proxy.
  * `proxy-net` : relie uniquement Apache (`gateway`), l'application web (`webapp`) et `capd`. Aucun conteneur applicatif n'expose de port directement sur l'hôte.
* **Séparation des VirtualHosts Apache (`443`)** :
  * **`https://monadmin.localhost`** : donne accès au tableau de bord et à l'API d'administration de Cap (`ProxyPass / http://capd:3000/`).
  * **`https://mondomaine.localhost`** : héberge le formulaire HTML 4.01 et n'expose sous `/cap/` **que** :
    * Les endpoints publics par clé de site : `/cap/<site-key>/challenge`, `/redeem` et `/assets`.
    * Les assets globaux du widget auto-hébergés par `capd` : `/cap/assets/widget.js`, `/cap/assets/cap_wasm_bg.wasm` et `/cap/assets/hashwx.wasm`.
    * Toute autre requête sous `/cap/` (comme `/cap/login` ou `/cap/server`) est bloquée avec un code **403 Forbidden**.
* **Auto-hébergement complet du widget** : dans `webapp/public/index.html`, les variables globales `window.CAP_CUSTOM_WASM_URL` et `window.CAP_CUSTOM_HASHWX_URL` sont définies avant le chargement de `/cap/assets/widget.js` afin que le navigateur télécharge les binaires WebAssembly localement.
* **Validation serveur interne** : lors de la soumission du formulaire, le backend Node.js (`webapp`) vérifie le jeton `cap-token` directement auprès de `http://capd:3000/<site-key>/siteverify` via le réseau Docker interne.

### Pourquoi le HTTPS est indispensable
L'API Web Crypto et WebAssembly utilisées par Cap pour calculer la preuve de travail (Proof-of-Work) dans le navigateur exigent un **contexte sécurisé** (`https://` ou `localhost`). L'utilisation de noms de domaine personnalisés (`mondomaine.localhost`) impose donc le chiffrement TLS, fourni ici par un certificat auto-signé (SAN) généré automatiquement lors du build de l'image Apache.

---

## Arborescence du projet

```text
cap-poc/
├── .env                        # Variables d'environnement (ADMIN_KEY, CAP_SITE_KEY, CAP_SECRET)
├── docker-compose.yml          # Orchestration des 4 services (valkey, capd, webapp, gateway)
├── Readme.md                   # Documentation complète du POC
├── apache/
│   ├── Dockerfile              # Image httpd:2.4-alpine avec OpenSSL, mod_ssl, mod_proxy, mod_rewrite
│   └── httpd-vhosts.conf       # Redirection HTTP->HTTPS, exposition des assets et séparation des VHosts
└── webapp/
    ├── Dockerfile              # Image Node.js 22 Alpine
    ├── package.json            # Dépendance Express
    ├── server.js               # Serveur web et vérification /siteverify auprès de capd
    └── public/
        └── index.html          # Formulaire de contact en HTML 4.01 Strict (widget 100% local)
```

---

## Procédure de démarrage et de test

### 1. Vérifier la résolution DNS locale
Les navigateurs modernes (Chrome, Firefox, Edge) résolvent nativement `*.localhost` vers `127.0.0.1`. Si vous utilisez `curl` ou un ancien navigateur, ajoutez cette ligne dans votre fichier `/etc/hosts` (ou `C:\Windows\System32\drivers\etc\hosts`) :

```text
127.0.0.1 mondomaine.localhost monadmin.localhost
```

### 2. Construire et démarrer l'infrastructure
Depuis le dossier `cap-poc/`, lancez :

```bash
docker compose up -d --build
```

### 3. Créer la clé de site dans l'interface d'administration
1. Ouvrez **`https://monadmin.localhost`** dans votre navigateur (acceptez l'avertissement de sécurité lié au certificat auto-signé).
2. Connectez-vous avec la valeur de `ADMIN_KEY` définie dans le fichier `.env` (`mon_super_mot_de_passe_admin_de_32_caracteres_minimum` par défaut).
3. Cliquez sur **Create site key**, donnez-lui un nom (ex. *Formulaire Contact*) et copiez la **Site key** ainsi que la **Secret key**.

### 4. Telecharger les fichier wasm et js qui seront utilisés par les pages web
1. Modifier le fichier fetch-cap-assets.sh afin de mettre à jour les variables : WIDGET_VERSION et WASM_VERSION en pointant sur des version compatibles avec CAP.
2. télécharger les fichiers dans le répertoire "./assets" à l'aide de la commande ci-dessous

```bash
./fetch-cap-assets.sh
```

### 5. Configurer l'application et tester
1. Renseignez `CAP_SITE_KEY` et `CAP_SECRET` dans le fichier `.env`.
2. Rechargez le conteneur `webapp` pour appliquer les variables :

```bash
docker compose up -d webapp
```

3. Ouvrez **`https://mondomaine.localhost`** (acceptez le certificat auto-signé pour ce domaine également).
4. Remplissez le formulaire HTML 4.01, attendez que le widget Cap valide la preuve de travail (tous les fichiers JS et WASM sont servis depuis `mondomaine.localhost/cap/assets/`), puis cliquez sur **Envoyer le message**.
5. **Test d'isolation** : tentez d'accéder à `https://mondomaine.localhost/cap/login` — Apache doit renvoyer une erreur **403 Forbidden**.

### 5. Génération du SBOM et vérification des CVE
1. Générer les sbom et vérifier les vulnérabilités:

```bash
ddocker compose --profile security run --rm security-audit
```
