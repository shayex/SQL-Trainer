export interface MemoEntry {
  keyword: string
  description: string
  /** Exemple exécutable sur la base d'entraînement. */
  example: string
  /** Leçon qui explique la notion. */
  lesson: string
}

export const MEMO: { title: string; entries: MemoEntry[] }[] = [
  {
    title: 'Lire',
    entries: [
      { keyword: 'SELECT … FROM', description: 'Choisit les colonnes et la table. `*` prend toutes les colonnes.', example: 'SELECT nom, ville FROM gares;', lesson: 'select' },
      { keyword: 'AS', description: 'Donne un nom à une colonne ou à une table.', example: 'SELECT nom, places / 2 AS moitie FROM trains;', lesson: 'colonnes' },
      { keyword: 'DISTINCT', description: 'Retire les doublons du résultat.', example: 'SELECT DISTINCT region FROM gares;', lesson: 'distinct' },
      { keyword: 'ORDER BY', description: 'Trie, en croissant par défaut, en décroissant avec `DESC`.', example: 'SELECT nom, places FROM trains ORDER BY places DESC;', lesson: 'order-by' },
      { keyword: 'LIMIT … OFFSET', description: 'Garde quelques lignes, après en avoir sauté d’autres.', example: 'SELECT nom FROM gares ORDER BY nom LIMIT 3 OFFSET 2;', lesson: 'order-by' },
    ],
  },
  {
    title: 'Filtrer',
    entries: [
      { keyword: 'WHERE', description: 'Ne garde que les lignes qui remplissent la condition.', example: 'SELECT * FROM gares WHERE quais > 15;', lesson: 'where' },
      { keyword: 'AND, OR, NOT', description: 'Combinent des conditions. `AND` passe avant `OR`.', example: "SELECT nom FROM voyageurs WHERE (ville = 'Paris' OR ville = 'Lyon') AND age < 40;", lesson: 'and-or' },
      { keyword: 'IN', description: 'Vrai si la valeur est dans la liste.', example: "SELECT nom FROM trains WHERE type IN ('TER', 'Nuit');", lesson: 'in-like' },
      { keyword: 'BETWEEN … AND', description: 'Teste un intervalle, bornes comprises.', example: 'SELECT id, prix FROM billets WHERE prix BETWEEN 30 AND 50;', lesson: 'in-like' },
      { keyword: 'LIKE', description: 'Compare à un motif. `%` : n’importe quel texte. `_` : un caractère.', example: "SELECT nom FROM gares WHERE nom LIKE 'Saint-%';", lesson: 'in-like' },
      { keyword: 'IS NULL', description: 'Trouve les valeurs absentes. `= NULL` ne marche jamais.', example: 'SELECT prenom FROM voyageurs WHERE carte IS NULL;', lesson: 'null' },
    ],
  },
  {
    title: 'Transformer',
    entries: [
      { keyword: 'COALESCE', description: 'Renvoie la première valeur qui n’est pas `NULL`.', example: "SELECT prenom, COALESCE(carte, 'Aucune') FROM voyageurs;", lesson: 'null' },
      { keyword: 'CASE WHEN', description: 'Choisit une valeur selon une condition.', example: "SELECT nom, CASE WHEN quais > 10 THEN 'grande' ELSE 'petite' END AS taille FROM gares;", lesson: 'case' },
      { keyword: '||', description: 'Colle des textes.', example: "SELECT prenom || ' ' || nom FROM voyageurs;", lesson: 'fonctions' },
      { keyword: 'UPPER, LOWER, LENGTH, SUBSTR', description: 'Majuscules, minuscules, longueur et découpe d’un texte.', example: 'SELECT UPPER(SUBSTR(ville, 1, 3)) FROM gares;', lesson: 'fonctions' },
      { keyword: 'ROUND', description: 'Arrondit au nombre de décimales voulu.', example: 'SELECT ROUND(prix, 1) FROM billets;', lesson: 'fonctions' },
      { keyword: 'strftime', description: 'Met en forme une date : `%d` jour, `%m` mois, `%Y` année.', example: "SELECT strftime('%d/%m', jour) FROM trajets;", lesson: 'fonctions' },
    ],
  },
  {
    title: 'Regrouper',
    entries: [
      { keyword: 'COUNT, SUM, AVG, MIN, MAX', description: 'Résument une colonne en une valeur.', example: 'SELECT COUNT(*), AVG(prix) FROM billets;', lesson: 'agregats' },
      { keyword: 'GROUP BY', description: 'Forme des groupes et calcule un résumé pour chacun.', example: 'SELECT type, COUNT(*) FROM trains GROUP BY type;', lesson: 'group-by' },
      { keyword: 'HAVING', description: 'Filtre les groupes, après le regroupement.', example: 'SELECT region, COUNT(*) FROM gares GROUP BY region HAVING COUNT(*) >= 2;', lesson: 'having' },
    ],
  },
  {
    title: 'Relier',
    entries: [
      { keyword: 'JOIN … ON', description: 'Associe les lignes qui se correspondent dans deux tables.', example: 'SELECT v.prenom, b.prix FROM billets AS b JOIN voyageurs AS v ON v.id = b.voyageur_id;', lesson: 'join' },
      { keyword: 'LEFT JOIN', description: 'Garde aussi les lignes de gauche sans correspondance, avec `NULL` à droite.', example: 'SELECT tr.nom, t.id FROM trains AS tr LEFT JOIN trajets AS t ON t.train_id = tr.id;', lesson: 'left-join' },
      { keyword: 'UNION, INTERSECT, EXCEPT', description: 'Réunissent, croisent ou soustraient deux résultats.', example: 'SELECT ville FROM gares EXCEPT SELECT ville FROM voyageurs;', lesson: 'ensembles' },
    ],
  },
  {
    title: 'Imbriquer',
    entries: [
      { keyword: 'Sous-requête', description: 'Une requête entre parenthèses, utilisée comme une valeur ou une liste.', example: 'SELECT nom FROM trains WHERE places > (SELECT AVG(places) FROM trains);', lesson: 'sous-requetes' },
      { keyword: 'EXISTS', description: 'Vrai si la sous-requête renvoie au moins une ligne.', example: 'SELECT prenom FROM voyageurs AS v WHERE EXISTS (SELECT 1 FROM billets AS b WHERE b.voyageur_id = v.id);', lesson: 'exists' },
      { keyword: 'WITH', description: 'Nomme un résultat intermédiaire, à utiliser comme une table.', example: 'WITH totaux AS (SELECT trajet_id, SUM(prix) AS total FROM billets GROUP BY trajet_id)\nSELECT * FROM totaux WHERE total > 200;', lesson: 'cte' },
    ],
  },
  {
    title: 'Fenêtres',
    entries: [
      { keyword: 'RANK() OVER', description: 'Classe les lignes sans les regrouper.', example: 'SELECT nom, RANK() OVER (ORDER BY places DESC) AS rang FROM trains;', lesson: 'classement' },
      { keyword: 'PARTITION BY', description: 'Recommence le calcul pour chaque groupe.', example: 'SELECT nom, type, RANK() OVER (PARTITION BY type ORDER BY places DESC) FROM trains;', lesson: 'partition' },
      { keyword: 'SUM() OVER', description: 'Avec un `ORDER BY`, calcule un cumul.', example: 'SELECT id, SUM(distance_km) OVER (ORDER BY id) FROM trajets;', lesson: 'cumul' },
      { keyword: 'LAG, LEAD', description: 'Lisent la ligne d’avant ou celle d’après.', example: 'SELECT id, LAG(distance_km) OVER (ORDER BY id) FROM trajets;', lesson: 'cumul' },
    ],
  },
  {
    title: 'Modifier',
    entries: [
      { keyword: 'INSERT INTO', description: 'Ajoute des lignes.', example: "INSERT INTO gares (id, nom, ville, region, quais) VALUES (30, 'Gare du Havre', 'Le Havre', 'Normandie', 6);", lesson: 'insert' },
      { keyword: 'UPDATE … SET', description: 'Modifie des lignes. Sans `WHERE`, toute la table est touchée.', example: "UPDATE trains SET places = places + 20 WHERE type = 'TER';", lesson: 'update-delete' },
      { keyword: 'DELETE FROM', description: 'Supprime des lignes. Sans `WHERE`, toute la table est vidée.', example: 'DELETE FROM billets WHERE note = 1;', lesson: 'update-delete' },
      { keyword: 'CREATE TABLE', description: 'Crée une table avec ses colonnes et ses contraintes.', example: 'CREATE TABLE incidents (id INTEGER PRIMARY KEY, description TEXT NOT NULL);', lesson: 'create-table' },
    ],
  },
  {
    title: 'Sous le capot',
    entries: [
      { keyword: 'CREATE INDEX', description: 'Accélère les recherches sur une ou plusieurs colonnes.', example: 'CREATE INDEX billets_par_voyageur ON billets (voyageur_id);', lesson: 'index' },
      { keyword: 'EXPLAIN QUERY PLAN', description: 'Montre comment la base compte s’y prendre. `SCAN` lit tout, `SEARCH` va droit au but.', example: 'EXPLAIN QUERY PLAN SELECT * FROM gares WHERE id = 3;', lesson: 'plan' },
      { keyword: 'CREATE VIEW', description: 'Donne un nom à une requête, que l’on utilise ensuite comme une table.', example: "CREATE VIEW ter AS SELECT nom, places FROM trains WHERE type = 'TER';\nSELECT * FROM ter;", lesson: 'vues' },
      { keyword: 'BEGIN, COMMIT, ROLLBACK', description: 'Regroupent des instructions : on valide tout, ou on annule tout.', example: 'BEGIN;\nDELETE FROM billets;\nROLLBACK;\nSELECT COUNT(*) FROM billets;', lesson: 'transactions' },
    ],
  },
]
