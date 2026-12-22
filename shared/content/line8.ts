import type { Line } from './types.ts'

const needsOver = [{ pattern: /\bOVER\b/i, message: 'Le résultat est bon, mais cet exercice demande une fonction de fenêtre avec `OVER`.' }]

export const line8: Line = {
  id: 'fenetres',
  number: 8,
  title: 'Vue panoramique',
  color: '#4a5560',
  description: 'Classer, cumuler et comparer avec les fonctions de fenêtre.',
  lessons: [
    {
      id: 'classement',
      title: 'Classer sans regrouper',
      summary: 'OVER et RANK',
      course: [
        "`GROUP BY` écrase les lignes d'un groupe en une seule. Une **fonction de fenêtre** calcule sur plusieurs lignes tout en gardant chacune d'elles. Elle se reconnaît à `OVER (…)`.",
        { sql: 'SELECT nom, places,\n  RANK() OVER (ORDER BY places DESC) AS rang\nFROM trains;' },
        { h: 'Trois façons de numéroter' },
        { list: ['`ROW_NUMBER()` : 1, 2, 3, 4, sans jamais d’ex æquo', '`RANK()` : 1, 2, 2, 4, les ex æquo partagent un rang et le suivant est sauté', '`DENSE_RANK()` : 1, 2, 2, 3, sans trou'] },
        "Un agrégat devient lui aussi une fenêtre avec `OVER ()`. Pratique pour comparer chaque ligne au total.",
        { sql: 'SELECT nom, places,\n  places - AVG(places) OVER () AS ecart_moyenne\nFROM trains;' },
        { tip: "Le `ORDER BY` à l'intérieur de `OVER` sert au calcul. Il ne trie pas le résultat affiché : ajoute un `ORDER BY` final si tu en veux un." },
      ],
      exercises: [
        {
          id: 'classement-1',
          title: 'Palmarès des gares',
          prompt: 'Affiche le `nom`, le nombre de `quais` et le rang de chaque gare selon ses quais (la plus grande est 1re). Utilise `RANK()`.',
          difficulty: 2,
          hint: '`RANK() OVER (ORDER BY quais DESC)`',
          solution: 'SELECT nom, quais,\n  RANK() OVER (ORDER BY quais DESC) AS rang\nFROM gares;',
          requires: needsOver,
        },
      ],
    },
    {
      id: 'partition',
      title: 'Un classement par wagon',
      summary: 'PARTITION BY',
      course: [
        "`PARTITION BY` découpe les lignes en groupes, et le calcul repart de zéro dans chacun. C'est l'équivalent du `GROUP BY`, sans perdre le détail.",
        { sql: 'SELECT nom, type, places,\n  RANK() OVER (PARTITION BY type ORDER BY places DESC) AS rang\nFROM trains;' },
        { h: 'Le premier de chaque groupe' },
        "On ne peut pas filtrer une fonction de fenêtre dans le `WHERE` de la même requête, car elle est calculée après. On passe donc par une CTE.",
        { sql: 'WITH classement AS (\n  SELECT nom, type, places,\n    ROW_NUMBER() OVER (PARTITION BY type ORDER BY places DESC) AS rang\n  FROM trains\n)\nSELECT nom, type, places\nFROM classement\nWHERE rang = 1;' },
        { tip: "« Le meilleur de chaque catégorie » est un grand classique des entretiens d'embauche. Garde ce modèle en tête." },
      ],
      exercises: [
        {
          id: 'partition-1',
          title: 'Face à la moyenne de l’équipe',
          prompt: 'Affiche le `prenom`, la `gare_id`, le `salaire` et le salaire moyen **de sa gare** pour chaque salarié.',
          difficulty: 2,
          hint: '`AVG(salaire) OVER (PARTITION BY gare_id)`',
          solution: 'SELECT prenom, gare_id, salaire,\n  AVG(salaire) OVER (PARTITION BY gare_id) AS moyenne_gare\nFROM personnel;',
        },
        {
          id: 'partition-2',
          title: 'Le plus long de chaque jour',
          prompt: 'Affiche le `jour`, l’`id` et la `duree_min` du trajet le plus long de chaque jour.',
          difficulty: 3,
          hint: 'Numérote avec `ROW_NUMBER() OVER (PARTITION BY jour ORDER BY duree_min DESC)` dans une CTE, puis garde le rang 1.',
          solution: 'WITH classement AS (\n  SELECT jour, id, duree_min,\n    ROW_NUMBER() OVER (PARTITION BY jour ORDER BY duree_min DESC) AS rang\n  FROM trajets\n)\nSELECT jour, id, duree_min\nFROM classement\nWHERE rang = 1;',
        },
      ],
    },
    {
      id: 'cumul',
      title: 'Cumuler et comparer',
      summary: 'SUM OVER et LAG',
      course: [
        "Avec un `ORDER BY` dans la fenêtre, `SUM` devient un **cumul** : chaque ligne additionne tout ce qui la précède, elle comprise.",
        { sql: 'SELECT id, prix,\n  ROUND(SUM(prix) OVER (ORDER BY id), 2) AS cumul\nFROM billets\nLIMIT 10;' },
        { h: 'Regarder la ligne d’avant' },
        "`LAG(x)` renvoie la valeur de la ligne précédente et `LEAD(x)` celle de la suivante. La première ligne n'a pas de précédente : `LAG` y vaut `NULL`.",
        { sql: 'SELECT id, distance_km,\n  distance_km - LAG(distance_km) OVER (ORDER BY id) AS ecart\nFROM trajets;' },
        { tip: "Cumul et comparaison à la période d'avant sont le pain quotidien de l'analyse de données : chiffre d'affaires, inscriptions, trafic." },
      ],
      exercises: [
        {
          id: 'cumul-1',
          title: 'Le compteur kilométrique',
          prompt: 'Affiche l’`id`, la `distance_km` et la distance **cumulée** de chaque trajet, dans l’ordre des `id`.',
          difficulty: 2,
          hint: '`SUM(distance_km) OVER (ORDER BY id)`',
          solution: 'SELECT id, distance_km,\n  SUM(distance_km) OVER (ORDER BY id) AS cumul_km\nFROM trajets\nORDER BY id;',
          ordered: true,
        },
        {
          id: 'cumul-2',
          title: 'Terminus : la tendance',
          prompt: 'Pour chaque `jour`, affiche le nombre de trajets et l’écart avec le jour précédent (`NULL` pour le premier jour), dans l’ordre chronologique.',
          difficulty: 3,
          hint: 'Compte les trajets par jour dans une CTE, puis soustrais `LAG(nb) OVER (ORDER BY jour)`.',
          solution: 'WITH par_jour AS (\n  SELECT jour, COUNT(*) AS nb\n  FROM trajets\n  GROUP BY jour\n)\nSELECT jour, nb,\n  nb - LAG(nb) OVER (ORDER BY jour) AS ecart\nFROM par_jour\nORDER BY jour;',
          ordered: true,
          requires: needsOver,
        },
      ],
    },
  ],
}
