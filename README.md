# SQL Trainer

Un site en français pour apprendre le SQL en s'amusant : des cours courts, des exercices corrigés en direct dans le navigateur, de l'XP, des niveaux et des badges.

L'univers est un réseau ferroviaire. Chaque chapitre est une **ligne**, chaque leçon une **gare**, chaque badge un **tampon**.

## Démarrer

Il faut Node.js 22.18 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

Le site s'ouvre sur http://localhost:5173 et l'API tourne sur le port 3000.

## Mettre en ligne

```bash
npm run build
```

```bash
npm start
```

Un seul processus Node sert le site et l'API. Il se règle par variables d'environnement :

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `PORT` | Port d'écoute | `3000` |
| `DB_PATH` | Fichier SQLite des comptes, à placer sur un disque **persistant** et à sauvegarder | `data/sql-trainer.db` |
| `COOKIE_SECURE` | Mettre `true` dès que le site est en HTTPS | `false` |
| `TRUST_PROXY` | Nombre de proxys devant l'application (souvent `1` chez un hébergeur) | `0` |

### GitHub Pages (sans comptes)

Pages ne fait pas tourner de serveur : tout fonctionne sauf les comptes, et la progression reste dans le navigateur. Dans **Settings > Pages**, choisis **GitHub Actions** comme source. Chaque envoi sur la branche par défaut est ensuite testé, construit et publié par `.github/workflows/pages.yml`.

Avec la source « Deploy from a branch », la page reste blanche : Pages publie alors le code source non construit.

## Organisation

- `shared/content/` : les cours, les exercices et la base d'entraînement
- `shared/engine.ts` : l'exécution du SQL, la correction et la traduction des erreurs
- `shared/progress.ts` : l'XP, les niveaux, les badges et les séries
- `src/` : l'interface React (`src/sql/` fait tourner SQLite dans un Web Worker)
- `server/` : les comptes et la sauvegarde (Express et le SQLite intégré à Node)
- `tests/` : `npm test`

## Défis et aides

- **Train du jour** (`daily.ts`) : un défi par date, le même pour tous, à tour de rôle dans la liste. Il compte double. Ajoute les nouveaux défis à la fin, avec un titre de 16 caractères au plus.
- **Atelier** (`workshop.ts`) : des requêtes en panne. `starter` contient la requête cassée.
- **Enquête** (`investigation.ts`) : une histoire en six indices, avec sa propre base.
- **Affaires** (`cases.ts`) : des enquêtes libres, chacune avec sa base, ses indices et un alibi par innocent. Une nouvelle affaire demande aussi un nom de base dans `World` (`types.ts`) et dans `engine.ts`.
- **Devine le résultat** (`reading.ts`) : une requête et deux requêtes voisines, dont les résultats servent de mauvaises réponses. Les trois tableaux doivent être différents et tenir en 7 lignes.
- **Aide-mémoire** (`memo.ts`) : la page Mémo et l'onglet du même nom dans chaque exercice.
- **Requêtes animées** (`shared/animations.ts`) : à placer dans un cours avec `{ animation: 'where' }`.
- **Carte** (`shared/map.ts`) : elle reconnaît les gares d'un résultat par leur nom, leur ville ou leur numéro. Contours : Natural Earth, domaine public.
- **Comparaison** (`shared/diff.ts`) : lignes justes, en trop, manquantes ou mal rangées, affichées après une réponse fausse.
- **Ton train** (`shared/train.ts`) : les pièces et le niveau qui débloque chacune. Le choix reste dans le navigateur.

## Ajouter un exercice

Ajoute un objet dans `exercises` d'une leçon de `shared/content/line*.ts`, puis lance `npm test`. Les tests vérifient que la solution fonctionne, que son résultat ne dépend pas d'un ordre arbitraire et qu'une réponse écrite en dur est refusée.

Pour un exercice qui modifie la base, `inspect` est la requête qui compare l'état final, et `mismatch` le message affiché s'il n'est pas bon.

Ne renomme pas l'`id` d'un exercice publié : il sert à enregistrer la progression.

## Comment la correction fonctionne

La requête de l'élève et la solution sont exécutées sur deux jeux de données, dont un caché, et leurs résultats sont comparés. Toute requête équivalente est donc acceptée.

La correction a lieu dans le navigateur. Le serveur vérifie les identifiants et recalcule l'XP, mais il fait confiance au navigateur sur la réussite. C'est suffisant pour une progression personnelle ; un classement public demanderait une correction côté serveur.
