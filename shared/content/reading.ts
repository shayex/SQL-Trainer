/** « Devine le résultat » : on lit une requête et on choisit son tableau parmi trois. */
export interface Question {
  /** Identifiant stable, enregistré dans la progression. */
  id: string
  sql: string
  /** Deux requêtes proches. Leur résultat sert de mauvaise réponse : ce que l'on croit obtenir en lisant trop vite. */
  decoys: [string, string]
  why: string
}

export interface Round {
  title: string
  description: string
  questions: Question[]
}

export const ROUNDS: Round[] = [
  {
    title: 'Filtrer',
    description: 'WHERE, NULL et priorités',
    questions: [
      {
        id: 'lire-priorite',
        sql: "SELECT prenom, ville\nFROM voyageurs\nWHERE ville = 'Lyon'\n   OR ville = 'Bordeaux' AND age > 60;",
        decoys: ["SELECT prenom, ville FROM voyageurs WHERE (ville = 'Lyon' OR ville = 'Bordeaux') AND age > 60", "SELECT prenom, ville FROM voyageurs WHERE ville IN ('Lyon', 'Bordeaux')"],
        why: '`AND` passe avant `OR` : la condition d’âge ne concerne que Bordeaux.',
      },
      {
        id: 'lire-between',
        sql: 'SELECT nom, quais\nFROM gares\nWHERE quais BETWEEN 8 AND 10;',
        decoys: ['SELECT nom, quais FROM gares WHERE quais > 8 AND quais < 10', 'SELECT nom, quais FROM gares WHERE quais IN (8, 10)'],
        why: '`BETWEEN` prend tout l’intervalle, bornes comprises.',
      },
      {
        id: 'lire-egal-null',
        sql: 'SELECT COUNT(*) AS sans_carte\nFROM voyageurs\nWHERE carte = NULL;',
        decoys: ['SELECT COUNT(*) AS sans_carte FROM voyageurs WHERE carte IS NULL', 'SELECT COUNT(*) AS sans_carte FROM voyageurs'],
        why: 'Rien n’est jamais égal à `NULL`, donc aucune ligne ne passe. Il fallait écrire `IS NULL`.',
      },
      {
        id: 'lire-like',
        sql: "SELECT nom\nFROM gares\nWHERE nom LIKE '%n';",
        decoys: ["SELECT nom FROM gares WHERE nom LIKE 'n%'", "SELECT nom FROM gares WHERE nom LIKE '%on'"],
        why: '`%` remplace n’importe quel texte : on cherche les noms qui finissent par « n ».',
      },
      {
        id: 'lire-different',
        sql: "SELECT COUNT(*) AS nombre\nFROM voyageurs\nWHERE carte <> 'Jeune';",
        decoys: ["SELECT COUNT(*) AS nombre FROM voyageurs WHERE carte <> 'Jeune' OR carte IS NULL", "SELECT COUNT(*) AS nombre FROM voyageurs WHERE carte = 'Jeune'"],
        why: 'Une comparaison avec `NULL` n’est jamais vraie : les voyageurs sans carte sont écartés eux aussi.',
      },
    ],
  },
  {
    title: 'Trier et calculer',
    description: 'ORDER BY, DISTINCT et CASE',
    questions: [
      {
        id: 'lire-podium',
        sql: 'SELECT nom, quais\nFROM gares\nORDER BY quais DESC\nLIMIT 3;',
        decoys: ['SELECT nom, quais FROM (SELECT * FROM gares ORDER BY id LIMIT 3) ORDER BY quais DESC', 'SELECT nom, quais FROM gares ORDER BY quais LIMIT 3'],
        why: 'On trie d’abord toutes les gares, de la plus grande à la plus petite. `LIMIT` ne coupe qu’à la fin.',
      },
      {
        id: 'lire-division',
        sql: 'SELECT 7 / 2 AS a, 7 / 2.0 AS b;',
        decoys: ['SELECT 7 / 2.0 AS a, 7 / 2.0 AS b', 'SELECT 4 AS a, 7 / 2.0 AS b'],
        why: 'Entre deux entiers, SQLite fait une division entière, sans arrondir au plus proche : 3.',
      },
      {
        id: 'lire-distinct',
        sql: 'SELECT DISTINCT type\nFROM trains\nWHERE places > 250;',
        decoys: ['SELECT type FROM trains WHERE places > 250', 'SELECT DISTINCT type FROM trains'],
        why: '`WHERE` écarte d’abord les petits trains, donc tous les TER. `DISTINCT` retire ensuite les doublons.',
      },
      {
        id: 'lire-offset',
        sql: 'SELECT nom, places\nFROM trains\nORDER BY places DESC\nLIMIT 2 OFFSET 1;',
        decoys: ['SELECT nom, places FROM trains ORDER BY places DESC LIMIT 2', 'SELECT nom, places FROM trains ORDER BY places DESC LIMIT 2 OFFSET 2'],
        why: '`OFFSET 1` saute le plus grand train, la Comète. On obtient le deuxième et le troisième.',
      },
      {
        id: 'lire-case',
        sql: "SELECT nom, places,\n  CASE\n    WHEN places > 200 THEN 'grand'\n    WHEN places > 400 THEN 'géant'\n    ELSE 'petit'\n  END AS taille\nFROM trains\nWHERE id IN (1, 6, 7);",
        decoys: [
          "SELECT nom, places, CASE WHEN places > 400 THEN 'géant' WHEN places > 200 THEN 'grand' ELSE 'petit' END AS taille FROM trains WHERE id IN (1, 6, 7)",
          "SELECT nom, places, CASE WHEN places >= 200 THEN 'grand' ELSE 'petit' END AS taille FROM trains WHERE id IN (1, 6, 7)",
        ],
        why: '`CASE` s’arrête à la première condition vraie. Avec 510 places, le Mistral est déjà « grand » : la ligne « géant » ne sert jamais.',
      },
    ],
  },
  {
    title: 'Regrouper',
    description: 'GROUP BY, HAVING et agrégats',
    questions: [
      {
        id: 'lire-having',
        sql: 'SELECT type, COUNT(*) AS nombre\nFROM trains\nGROUP BY type\nHAVING COUNT(*) > 2;',
        decoys: ['SELECT type, COUNT(*) AS nombre FROM trains GROUP BY type', 'SELECT type, COUNT(*) AS nombre FROM trains GROUP BY type HAVING COUNT(*) = 2'],
        why: '`HAVING` ne garde que les types qui ont plus de 2 trains.',
      },
      {
        id: 'lire-count-colonne',
        sql: 'SELECT\n  COUNT(*) AS trajets,\n  COUNT(retard_min) AS arrives\nFROM trajets;',
        decoys: ['SELECT COUNT(*) AS trajets, COUNT(*) AS arrives FROM trajets', 'SELECT COUNT(retard_min) AS trajets, COUNT(retard_min) AS arrives FROM trajets'],
        why: '`COUNT(*)` compte toutes les lignes. `COUNT(retard_min)` ignore celles où le retard est `NULL`.',
      },
      {
        id: 'lire-count-distinct',
        sql: 'SELECT COUNT(DISTINCT ville) AS villes\nFROM gares;',
        decoys: ['SELECT COUNT(ville) AS villes FROM gares', 'SELECT COUNT(DISTINCT region) AS villes FROM gares'],
        why: 'Il y a 15 gares, mais Paris en a deux et ne compte qu’une fois.',
      },
      {
        id: 'lire-where-having',
        sql: 'SELECT ville, COUNT(*) AS nombre\nFROM voyageurs\nWHERE age >= 30\nGROUP BY ville\nHAVING COUNT(*) > 1;',
        decoys: ['SELECT ville, COUNT(*) AS nombre FROM voyageurs GROUP BY ville HAVING COUNT(*) > 1', 'SELECT ville, COUNT(*) AS nombre FROM voyageurs WHERE age >= 30 GROUP BY ville HAVING COUNT(*) > 2'],
        why: '`WHERE` écarte d’abord les moins de 30 ans, puis `HAVING` retire les villes où il reste une seule personne.',
      },
      {
        id: 'lire-somme',
        sql: 'SELECT type, SUM(places) AS total\nFROM trains\nGROUP BY type;',
        decoys: ['SELECT type, MAX(places) AS total FROM trains GROUP BY type', 'SELECT type, MIN(places) AS total FROM trains GROUP BY type'],
        why: '`SUM` additionne les places de tous les trains du même type.',
      },
    ],
  },
  {
    title: 'Relier',
    description: 'JOIN, LEFT JOIN et UNION',
    questions: [
      {
        id: 'lire-left-join',
        sql: "SELECT tr.nom, COUNT(t.id) AS trajets\nFROM trains AS tr\nLEFT JOIN trajets AS t ON t.train_id = tr.id\nWHERE tr.type = 'Nuit'\nGROUP BY tr.id;",
        decoys: [
          "SELECT tr.nom, COUNT(t.id) AS trajets FROM trains AS tr JOIN trajets AS t ON t.train_id = tr.id WHERE tr.type = 'Nuit' GROUP BY tr.id",
          "SELECT tr.nom, COUNT(*) AS trajets FROM trains AS tr LEFT JOIN trajets AS t ON t.train_id = tr.id WHERE tr.type = 'Nuit' GROUP BY tr.id",
        ],
        why: '`LEFT JOIN` garde le Vagabond, qui n’a jamais roulé. `COUNT(t.id)` ne compte pas sa ligne vide : 0 trajet.',
      },
      {
        id: 'lire-repetitions',
        sql: "SELECT tr.nom\nFROM trains AS tr\nJOIN trajets AS t ON t.train_id = tr.id\nWHERE tr.type = 'Intercités';",
        decoys: ["SELECT DISTINCT tr.nom FROM trains AS tr JOIN trajets AS t ON t.train_id = tr.id WHERE tr.type = 'Intercités'", "SELECT tr.nom FROM trains AS tr JOIN trajets AS t ON t.train_id = tr.id WHERE tr.type = 'Nuit'"],
        why: 'Une jointure donne une ligne par trajet : le nom du train se répète autant de fois qu’il a roulé.',
      },
      {
        id: 'lire-absents',
        sql: 'SELECT g.nom\nFROM gares AS g\nLEFT JOIN trajets AS t ON t.depart_id = g.id\nWHERE t.id IS NULL;',
        decoys: ['SELECT g.nom FROM gares AS g LEFT JOIN trajets AS t ON t.arrivee_id = g.id WHERE t.id IS NULL', 'SELECT g.nom FROM gares AS g LEFT JOIN trajets AS t ON g.id IN (t.depart_id, t.arrivee_id) WHERE t.id IS NULL'],
        why: 'On garde les gares sans correspondance, donc celles d’où aucun train ne **part**. Des trains arrivent bien à Saint-Roch.',
      },
      {
        id: 'lire-union',
        sql: 'SELECT ville FROM gares WHERE quais > 16\nUNION\nSELECT ville FROM voyageurs WHERE id = 2;',
        decoys: ['SELECT ville FROM gares WHERE quais > 16 UNION ALL SELECT ville FROM voyageurs WHERE id = 2', 'SELECT ville FROM gares WHERE quais > 16 INTERSECT SELECT ville FROM voyageurs WHERE id = 2'],
        why: '`UNION` réunit les deux listes et retire les doublons. `UNION ALL` les aurait gardés.',
      },
      {
        id: 'lire-chef',
        sql: 'SELECT p.prenom, c.prenom AS chef\nFROM personnel AS p\nJOIN personnel AS c ON c.id = p.chef_id\nWHERE p.gare_id = 1;',
        decoys: ['SELECT p.prenom, c.prenom AS chef FROM personnel AS p LEFT JOIN personnel AS c ON c.id = p.chef_id WHERE p.gare_id = 1', 'SELECT p.prenom, c.prenom AS chef FROM personnel AS p JOIN personnel AS c ON p.id = c.chef_id WHERE p.gare_id = 1'],
        why: 'Hélène n’a pas de chef : un simple `JOIN` la fait disparaître.',
      },
    ],
  },
]

export const QUESTIONS: Question[] = ROUNDS.flatMap((round) => round.questions)
