import type { Line } from './types.ts'

export const line7: Line = {
  id: 'modifier',
  number: 7,
  title: 'Modifier la base',
  color: '#3d6b1f',
  description: 'Ajouter, corriger et supprimer des données.',
  lessons: [
    {
      id: 'insert',
      title: 'Ajouter',
      summary: 'INSERT INTO',
      course: [
        "`INSERT INTO` ajoute des lignes. On indique la table, les colonnes à remplir, puis les valeurs **dans le même ordre**.",
        { sql: "INSERT INTO gares (id, nom, ville, region, quais)\nVALUES (30, 'Gare du Havre', 'Le Havre', 'Normandie', 6);\n\nSELECT * FROM gares WHERE id = 30;" },
        "Une colonne que l'on ne cite pas reçoit `NULL` ou sa valeur par défaut. Pour ajouter plusieurs lignes d'un coup, sépare les parenthèses par des virgules.",
        { sql: "INSERT INTO trains (id, nom, type, vitesse_max, places, mise_en_service)\nVALUES\n  (20, 'Tramontane', 'TER', 160, 210, 2024),\n  (21, 'Sirocco', 'TGV', 320, 500, 2025);\n\nSELECT * FROM trains WHERE id >= 20;" },
        { tip: "Ici, la base est remise à neuf avant chaque exécution : tu peux relancer un `INSERT` sans risque de doublon." },
      ],
      exercises: [
        {
          id: 'insert-1',
          title: 'Une nouvelle cliente',
          prompt: 'Ajoute dans `voyageurs` une cliente avec l’`id` 100 : Rosa Martin, 40 ans, de Lille, sans carte.',
          difficulty: 2,
          hint: 'Ne cite pas la colonne `carte`, elle vaudra `NULL`.',
          solution: "INSERT INTO voyageurs (id, prenom, nom, age, ville)\nVALUES (100, 'Rosa', 'Martin', 40, 'Lille');",
          inspect: 'SELECT id, prenom, nom, age, ville, carte FROM voyageurs',
        },
      ],
    },
    {
      id: 'update-delete',
      title: 'Corriger et supprimer',
      summary: 'UPDATE et DELETE',
      course: [
        "`UPDATE` modifie des lignes existantes. `SET` donne les nouvelles valeurs, qui peuvent se calculer à partir des anciennes.",
        { sql: "UPDATE trains\nSET places = places + 20\nWHERE type = 'TER';\n\nSELECT nom, type, places FROM trains;" },
        "`DELETE FROM` supprime des lignes entières.",
        { sql: 'DELETE FROM billets\nWHERE note = 1;\n\nSELECT COUNT(*) FROM billets;' },
        { tip: "Sans `WHERE`, `UPDATE` et `DELETE` touchent **toute la table**. Bon réflexe : écris d'abord un `SELECT` avec la même condition pour voir ce qui sera concerné." },
      ],
      exercises: [
        {
          id: 'update-delete-1',
          title: 'Augmentation générale (ou presque)',
          prompt: 'Augmente de 100 euros le `salaire` des salariés qui gagnent **moins de** 2500 euros.',
          difficulty: 2,
          hint: '`SET salaire = salaire + 100`, sans oublier le `WHERE`.',
          solution: 'UPDATE personnel\nSET salaire = salaire + 100\nWHERE salaire < 2500;',
          inspect: 'SELECT id, prenom, salaire FROM personnel',
        },
        {
          id: 'update-delete-2',
          title: 'Billets annulés',
          prompt: 'Le trajet 9 a été très en retard : supprime tous les billets de ce trajet (`trajet_id`).',
          difficulty: 2,
          hint: 'Teste d’abord avec `SELECT * FROM billets WHERE trajet_id = 9`.',
          solution: 'DELETE FROM billets\nWHERE trajet_id = 9;',
          inspect: 'SELECT id, voyageur_id, trajet_id, classe, prix, note FROM billets',
        },
      ],
    },
    {
      id: 'create-table',
      title: 'Construire une table',
      summary: 'CREATE TABLE',
      course: [
        "`CREATE TABLE` crée une table vide. On liste ses colonnes avec leur type : `INTEGER` pour un entier, `REAL` pour un nombre à virgule, `TEXT` pour du texte.",
        { sql: "CREATE TABLE incidents (\n  id INTEGER PRIMARY KEY,\n  trajet_id INTEGER NOT NULL REFERENCES trajets(id),\n  description TEXT NOT NULL,\n  gravite INTEGER DEFAULT 1\n);\n\nINSERT INTO incidents (trajet_id, description)\nVALUES (9, 'Panne de signalisation');\n\nSELECT * FROM incidents;" },
        { h: 'Les contraintes protègent les données' },
        { list: ['`PRIMARY KEY` : identifiant unique de la ligne', '`NOT NULL` : valeur obligatoire', '`UNIQUE` : pas deux fois la même valeur', '`DEFAULT` : valeur utilisée si on n’en donne pas', '`REFERENCES` : la valeur doit exister dans l’autre table'] },
        { tip: "`DROP TABLE` supprime une table et tout son contenu. Il n'y a pas de corbeille." },
      ],
      exercises: [
        {
          id: 'create-table-1',
          title: 'Le registre des objets trouvés',
          prompt: 'Crée une table `objets_trouves` avec trois colonnes : `id` (entier, clé primaire), `description` (texte, obligatoire) et `gare_id` (entier). Ajoute ensuite une ligne : `id` 1, description `Parapluie rouge`, gare 3.',
          difficulty: 3,
          hint: 'Deux instructions séparées par un point-virgule : `CREATE TABLE …;` puis `INSERT INTO …;`',
          solution: "CREATE TABLE objets_trouves (\n  id INTEGER PRIMARY KEY,\n  description TEXT NOT NULL,\n  gare_id INTEGER\n);\n\nINSERT INTO objets_trouves (id, description, gare_id)\nVALUES (1, 'Parapluie rouge', 3);",
          inspect: "SELECT o.id, o.description, o.gare_id, (SELECT group_concat(LOWER(name) || ' ' || pk || ' ' || CASE WHEN name = 'description' THEN \"notnull\" ELSE '' END) FROM pragma_table_info('objets_trouves')) AS structure FROM objets_trouves AS o",
        },
      ],
    },
  ],
}
