import type { TableInfo } from './database.ts'
import type { Exercise } from './types.ts'

/** Une affaire libre : pas d'étapes, on interroge la base comme on veut puis on accuse quelqu'un. */
export interface Case {
  exercise: Exercise
  color: string
  teaser: string
  /** Deux ou trois paragraphes. Les règles du jeu sont dans l'histoire. */
  story: string[]
  setup: string
  tables: TableInfo[]
  culprit: string
  /** Ce qui innocente chacun des autres. */
  alibis: Record<string, string>
  ending: string
  hints: string[]
}

const id = { name: 'id', type: 'INTEGER', note: 'clé primaire' }

export const CASES: Case[] = [
  {
    exercise: {
      id: 'affaire-controleur', title: 'Le faux contrôleur', difficulty: 3, world: 'controleur',
      prompt: 'Trouve qui s’est fait passer pour un contrôleur.',
      hint: '',
      solution: "SELECT p.prenom\nFROM passagers AS p\nWHERE p.bagage = 'Valise'\n  AND p.descente = 'Dijon'\n  AND NOT EXISTS (\n    SELECT 1 FROM controles AS c\n    WHERE c.passager_id = p.id\n      AND c.heure BETWEEN '10:20' AND '10:40'\n  );",
    },
    color: '#8b1e3f',
    teaser: 'Des amendes encaissées par un badge qui n’existe pas.',
    story: [
      'Ce matin, dans le Paris-Marseille, quelqu’un a enfilé une casquette et encaissé de fausses amendes. Le badge qui les a signées n’appartient à aucun agent.',
      'Douze passagers étaient à bord. Une chose est sûre : si un **vrai** agent a scanné un billet pendant les fausses amendes, entre la première et la dernière, son propriétaire était à sa place. Il est innocent.',
    ],
    setup: `
CREATE TABLE agents (badge INTEGER PRIMARY KEY, prenom TEXT NOT NULL, nom TEXT NOT NULL);
CREATE TABLE amendes (id INTEGER PRIMARY KEY, badge INTEGER NOT NULL, voiture INTEGER NOT NULL, heure TEXT NOT NULL, montant INTEGER NOT NULL);
CREATE TABLE passagers (id INTEGER PRIMARY KEY, prenom TEXT NOT NULL, voiture INTEGER NOT NULL, bagage TEXT NOT NULL, descente TEXT NOT NULL);
CREATE TABLE controles (id INTEGER PRIMARY KEY, passager_id INTEGER NOT NULL REFERENCES passagers(id), badge INTEGER NOT NULL REFERENCES agents(badge), heure TEXT NOT NULL);
CREATE TABLE temoignages (id INTEGER PRIMARY KEY, voiture INTEGER NOT NULL, texte TEXT NOT NULL);
INSERT INTO agents VALUES (4471,'Olivier','Faure'),(5120,'Nadia','Rahmani'),(6038,'Thomas','Weber');
INSERT INTO amendes VALUES (1,4471,1,'09:48',35),(2,5120,4,'09:55',50),(3,4471,1,'10:05',35),(4,5120,2,'10:12',50),(5,7714,2,'10:20',40),(6,6038,4,'10:24',35),(7,7714,3,'10:30',40),(8,4471,1,'10:33',35),(9,7714,3,'10:40',40),(10,5120,4,'10:46',50),(11,6038,2,'11:15',35),(12,4471,3,'11:40',50);
INSERT INTO passagers VALUES (1,'Amina',1,'Sac','Dijon'),(2,'Malik',2,'Valise','Dijon'),(3,'Théo',1,'Valise','Dijon'),(4,'Inès',3,'Valise','Lyon'),(5,'Karim',3,'Sac','Dijon'),(6,'Fatou',2,'Valise','Dijon'),(7,'Jeanne',4,'Valise','Dijon'),(8,'Hugo',4,'Valise','Lyon'),(9,'Léa',1,'Sac','Lyon'),(10,'Yann',2,'Sac','Dijon'),(11,'Nora',3,'Valise','Marseille'),(12,'Paul',4,'Valise','Dijon');
INSERT INTO controles (passager_id, badge, heure) VALUES (7,5120,'09:46'),(12,5120,'09:52'),(8,5120,'09:58'),(1,4471,'10:01'),(9,4471,'10:03'),(5,6038,'10:07'),(3,4471,'10:09'),(4,6038,'10:11'),(2,5120,'10:14'),(10,5120,'10:16'),(6,5120,'10:22'),(9,4471,'10:24'),(12,6038,'10:26'),(1,4471,'10:28'),(2,5120,'10:30'),(5,5120,'10:33'),(7,6038,'10:36'),(11,5120,'10:38'),(10,5120,'10:44'),(8,6038,'10:48'),(3,4471,'10:52'),(4,6038,'11:20'),(9,4471,'11:35'),(11,6038,'12:10');
INSERT INTO temoignages VALUES (1,2,'On m’a demandé 40 euros à 10:20. Drôle de casquette, beaucoup trop grande.'),(2,3,'Après la dernière amende, cette personne a préparé ses affaires pour descendre à Dijon.'),(3,4,'J’ai dormi jusqu’à Lyon, désolé.'),(4,3,'Elle tirait une valise à roulettes qui grinçait.'),(5,1,'Le wagon-bar était fermé toute la matinée.');
`,
    tables: [
      { name: 'amendes', description: 'Toutes les amendes du matin', columns: [id, { name: 'badge', type: 'INTEGER', note: 'agent qui a signé' }, { name: 'voiture', type: 'INTEGER' }, { name: 'heure', type: 'TEXT', note: 'HH:MM' }, { name: 'montant', type: 'INTEGER' }] },
      { name: 'agents', description: 'Les vrais contrôleurs', columns: [{ name: 'badge', type: 'INTEGER', note: 'clé primaire' }, { name: 'prenom', type: 'TEXT' }, { name: 'nom', type: 'TEXT' }] },
      { name: 'passagers', description: 'Les douze suspects', columns: [id, { name: 'prenom', type: 'TEXT' }, { name: 'voiture', type: 'INTEGER' }, { name: 'bagage', type: 'TEXT', note: 'Sac ou Valise' }, { name: 'descente', type: 'TEXT', note: 'gare d’arrivée' }] },
      { name: 'controles', description: 'Les billets scannés par les vrais agents', columns: [id, { name: 'passager_id', type: 'INTEGER', note: '→ passagers.id' }, { name: 'badge', type: 'INTEGER', note: '→ agents.badge' }, { name: 'heure', type: 'TEXT', note: 'HH:MM' }] },
      { name: 'temoignages', description: 'Ce que les passagers ont vu', columns: [id, { name: 'voiture', type: 'INTEGER' }, { name: 'texte', type: 'TEXT' }] },
    ],
    culprit: 'Théo',
    alibis: {
      Amina: 'Amina voyage avec un sac, et son billet a été scanné à 10:28.',
      Malik: 'Un vrai agent scannait le billet de Malik à 10:30.',
      Inès: 'Inès est restée à bord jusqu’à Lyon.',
      Karim: 'Karim voyage avec un sac, et son billet a été scanné à 10:33.',
      Fatou: 'Un vrai agent scannait le billet de Fatou à 10:22.',
      Jeanne: 'Un vrai agent scannait le billet de Jeanne à 10:36.',
      Hugo: 'Hugo est resté à bord jusqu’à Lyon.',
      Léa: 'Léa voyage avec un sac, et elle est allée jusqu’à Lyon.',
      Yann: 'Yann n’a pas de valise.',
      Nora: 'Nora est allée jusqu’à Marseille.',
      Paul: 'Un vrai agent scannait le billet de Paul à 10:26.',
    },
    ending: 'C’est Théo ! La casquette était dans sa valise, avec les 120 euros. Aucun agent ne l’a vu à sa place entre 10:20 et 10:40.',
    hints: [
      'Cherche d’abord les amendes signées par un badge absent de `agents`, avec `NOT IN`. Note la première et la dernière heure.',
      'Les témoignages donnent un bagage et une gare de descente. Filtre `passagers` avec ces deux conditions.',
      'Il reste cinq personnes. Écarte celles qui ont une ligne dans `controles` pendant les fausses amendes, avec `NOT EXISTS` ou `NOT IN`.',
    ],
  },
  {
    exercise: {
      id: 'affaire-sabotage', title: 'Le sabotage de la Comète', difficulty: 3, world: 'sabotage',
      prompt: 'Trouve qui a dévissé les boulons de la Comète.',
      hint: '',
      solution: "SELECT DISTINCT e.prenom\nFROM employes AS e\nJOIN emprunts AS m ON m.employe_id = e.id\nJOIN outils AS o ON o.id = m.outil_id\nJOIN passages AS p ON p.employe_id = e.id\nWHERE o.nom = 'Clé de 32'\n  AND m.pris <= '23:10'\n  AND (m.rendu IS NULL OR m.rendu > '23:10')\n  AND p.sens = 'Sortie'\n  AND p.heure BETWEEN '23:10' AND '23:20';",
    },
    color: '#24527a',
    teaser: 'Quatre boulons manquent, et trois clés de 32 ont circulé cette nuit-là.',
    story: [
      'La Comète devait partir à l’aube. Mais dans la nuit, quelqu’un a dévissé quatre boulons sur la voie 4. Une alarme a sonné pendant le sabotage.',
      'Douze employés ont badgé ce soir-là, et certains outils sont passés de main en main. Pour accuser, il te faut quelqu’un qui avait **le bon outil** au **bon moment**, et qui a filé juste après.',
      'Attention : un outil jamais rendu a une heure de retour à `NULL`.',
    ],
    setup: `
CREATE TABLE employes (id INTEGER PRIMARY KEY, prenom TEXT NOT NULL, metier TEXT NOT NULL);
CREATE TABLE passages (id INTEGER PRIMARY KEY, employe_id INTEGER NOT NULL REFERENCES employes(id), sens TEXT NOT NULL, heure TEXT NOT NULL);
CREATE TABLE outils (id INTEGER PRIMARY KEY, nom TEXT NOT NULL, casier TEXT NOT NULL);
CREATE TABLE emprunts (id INTEGER PRIMARY KEY, employe_id INTEGER NOT NULL REFERENCES employes(id), outil_id INTEGER NOT NULL REFERENCES outils(id), pris TEXT NOT NULL, rendu TEXT);
CREATE TABLE alarmes (id INTEGER PRIMARY KEY, voie INTEGER NOT NULL, heure TEXT NOT NULL, detail TEXT NOT NULL);
CREATE TABLE notes (id INTEGER PRIMARY KEY, auteur TEXT NOT NULL, texte TEXT NOT NULL);
INSERT INTO employes VALUES (1,'Amina','Soudeuse'),(2,'Malik','Mécanicien'),(3,'Théo','Apprenti'),(4,'Inès','Électricienne'),(5,'Karim','Mécanicien'),(6,'Fatou','Mécanicienne'),(7,'Jeanne','Peintre'),(8,'Hugo','Mécanicien'),(9,'Léa','Électricienne'),(10,'Yann','Peintre'),(11,'Nora','Magasinière'),(12,'Paul','Gardien');
INSERT INTO passages (employe_id, sens, heure) VALUES (1,'Entrée','18:00'),(5,'Entrée','18:00'),(10,'Entrée','18:00'),(2,'Entrée','18:05'),(3,'Entrée','18:10'),(9,'Entrée','18:15'),(7,'Entrée','18:20'),(4,'Entrée','19:00'),(11,'Entrée','19:10'),(8,'Entrée','19:30'),(6,'Entrée','20:00'),(12,'Entrée','20:15'),(7,'Sortie','21:15'),(11,'Sortie','22:05'),(1,'Sortie','22:30'),(11,'Entrée','22:35'),(7,'Entrée','22:40'),(5,'Sortie','22:50'),(10,'Sortie','23:12'),(4,'Sortie','23:14'),(8,'Sortie','23:16'),(2,'Sortie','23:17'),(11,'Sortie','23:18'),(7,'Sortie','23:19'),(6,'Sortie','23:48'),(12,'Sortie','23:52'),(3,'Sortie','23:55'),(9,'Sortie','23:58');
INSERT INTO outils VALUES (1,'Marteau','A1'),(2,'Tournevis','A1'),(3,'Clé de 23','B2'),(4,'Clé de 32','B2'),(5,'Lampe','C1'),(6,'Pistolet à peinture','C3'),(7,'Fer à souder','D1'),(8,'Pince','A2'),(9,'Clé de 32','B3'),(10,'Multimètre','D2'),(11,'Clé de 32','B4');
INSERT INTO emprunts (employe_id, outil_id, pris, rendu) VALUES (1,7,'18:10','22:25'),(3,1,'18:30',NULL),(7,6,'18:40','21:10'),(10,6,'21:20','22:40'),(2,4,'19:00','22:20'),(9,10,'19:15','23:50'),(8,9,'20:00','20:45'),(4,3,'21:00',NULL),(5,9,'21:00',NULL),(10,5,'21:30','23:05'),(6,11,'22:00','23:40'),(8,8,'22:15','23:15'),(11,4,'22:45','23:16'),(7,2,'22:50','23:15');
INSERT INTO alarmes VALUES (1,2,'21:40','Porte mal fermée'),(2,4,'23:10','Mouvement près de la Comète'),(3,1,'23:45','Pile faible');
INSERT INTO notes VALUES (1,'Chef d’atelier','Quatre boulons dévissés sur la Comète. Seule une clé de 32 peut faire ça.'),(2,'Gardien','Après l’alarme, quelqu’un a quitté l’atelier en courant. Dix minutes plus tard, plus personne ne bougeait.'),(3,'Cantine','La cafetière est encore en panne.'),(4,'Magasin','Une clé de 23 a disparu. À ne pas confondre avec une 32 !');
`,
    tables: [
      { name: 'notes', description: 'Le carnet de l’enquête', columns: [id, { name: 'auteur', type: 'TEXT' }, { name: 'texte', type: 'TEXT' }] },
      { name: 'alarmes', description: 'Les alarmes de la nuit', columns: [id, { name: 'voie', type: 'INTEGER' }, { name: 'heure', type: 'TEXT', note: 'HH:MM' }, { name: 'detail', type: 'TEXT' }] },
      { name: 'employes', description: 'Les douze suspects', columns: [id, { name: 'prenom', type: 'TEXT' }, { name: 'metier', type: 'TEXT' }] },
      { name: 'passages', description: 'Les entrées et sorties de l’atelier', columns: [id, { name: 'employe_id', type: 'INTEGER', note: '→ employes.id' }, { name: 'sens', type: 'TEXT', note: 'Entrée ou Sortie' }, { name: 'heure', type: 'TEXT', note: 'HH:MM' }] },
      { name: 'outils', description: 'Le magasin d’outils', columns: [id, { name: 'nom', type: 'TEXT' }, { name: 'casier', type: 'TEXT' }] },
      { name: 'emprunts', description: 'Qui a pris quel outil', columns: [id, { name: 'employe_id', type: 'INTEGER', note: '→ employes.id' }, { name: 'outil_id', type: 'INTEGER', note: '→ outils.id' }, { name: 'pris', type: 'TEXT', note: 'HH:MM' }, { name: 'rendu', type: 'TEXT', note: 'HH:MM, ou NULL' }] },
    ],
    culprit: 'Nora',
    alibis: {
      Amina: 'Amina était rentrée chez elle dès 22:30.',
      Malik: 'Malik avait rendu sa clé de 32 à 22:20, bien avant l’alarme.',
      Théo: 'Théo n’avait qu’un marteau, et il est resté jusqu’à 23:55.',
      Inès: 'Inès avait une clé de 23, pas une clé de 32.',
      Karim: 'Karim n’a jamais rendu sa clé, mais il avait quitté l’atelier à 22:50.',
      Fatou: 'Fatou avait une clé de 32, mais elle a tranquillement travaillé jusqu’à 23:48.',
      Jeanne: 'Jeanne n’avait emprunté qu’un tournevis.',
      Hugo: 'Hugo avait rendu sa clé de 32 à 20:45. À 23:10, il tenait une pince.',
      Léa: 'Léa n’avait qu’un multimètre.',
      Yann: 'Yann n’a jamais emprunté de clé de 32.',
      Paul: 'Paul est le gardien, et il n’a emprunté aucun outil.',
    },
    ending: 'C’est Nora ! La magasinière a pris la clé rendue par Malik à 22:45, l’a remise dans son casier à 23:16 et a filé deux minutes plus tard. Les boulons étaient dans sa poche.',
    hints: [
      'Lis `notes` et `alarmes` : tu y trouveras l’outil, l’heure du sabotage et l’heure du départ.',
      'Relie `emprunts`, `outils` et `employes`. L’outil doit être pris avant 23:10, et rendu après, ou jamais (`rendu IS NULL`).',
      'Il reste trois personnes. Relie aussi `passages` et cherche une `Sortie` entre 23:10 et 23:20.',
    ],
  },
]
