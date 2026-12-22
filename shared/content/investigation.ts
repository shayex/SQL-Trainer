import type { TableInfo } from './database.ts'
import type { Exercise } from './types.ts'

/** Base propre à l'enquête : une nuit à bord du Lune bleue. */
export const INVESTIGATION_SQL = `
CREATE TABLE arrets (gare TEXT PRIMARY KEY, heure TEXT NOT NULL, meteo TEXT NOT NULL);
CREATE TABLE passagers (id INTEGER PRIMARY KEY, prenom TEXT NOT NULL, nom TEXT NOT NULL, age INTEGER NOT NULL, voiture INTEGER NOT NULL, montee TEXT NOT NULL REFERENCES arrets(gare));
CREATE TABLE objets (id INTEGER PRIMARY KEY, description TEXT NOT NULL, lieu TEXT NOT NULL, heure TEXT NOT NULL);
CREATE TABLE temoignages (id INTEGER PRIMARY KEY, passager_id INTEGER NOT NULL REFERENCES passagers(id), texte TEXT NOT NULL);
CREATE TABLE consommations (id INTEGER PRIMARY KEY, passager_id INTEGER NOT NULL REFERENCES passagers(id), article TEXT NOT NULL, heure TEXT NOT NULL);
CREATE TABLE controles (id INTEGER PRIMARY KEY, passager_id INTEGER NOT NULL REFERENCES passagers(id), heure TEXT NOT NULL);
INSERT INTO arrets VALUES ('Paris','21:45','Ciel clair'),('Orléans','22:55','Brouillard'),('Limoges','01:05','Pluie'),('Brive','02:05','Ciel clair'),('Toulouse','05:45','Ciel clair');
INSERT INTO passagers VALUES
(1,'Amina','Benali',34,11,'Paris'),(2,'Malik','Diallo',29,11,'Paris'),(3,'Théo','Lambert',19,12,'Orléans'),(4,'Inès','Moreau',38,12,'Limoges'),
(5,'Karim','Haddad',41,12,'Paris'),(6,'Fatou','Ndiaye',36,14,'Limoges'),(7,'Jeanne','Leroux',71,14,'Limoges'),(8,'Hugo','Fontaine',52,14,'Orléans'),
(9,'Léa','Blanchard',31,15,'Paris'),(10,'Yann','Le Goff',47,15,'Paris'),(11,'Nora','Lemoine',43,15,'Limoges'),(12,'Paul','Mercier',58,11,'Brive');
INSERT INTO objets VALUES (1,'Gant gauche','Voiture 12','23:20'),(2,'Parapluie rouge','Voiture-bar','02:40'),(3,'Livre de poche','Voiture 15','04:10'),(4,'Écharpe bleue','Voiture-bar','00:15');
INSERT INTO temoignages VALUES
(1,9,'J’ai dormi jusqu’à Toulouse, je n’ai rien vu.'),
(2,2,'La personne au parapluie rouge a commandé un thé au bar.'),
(3,3,'Quelqu’un ronflait en voiture 12.'),
(4,6,'Le parapluie était trempé : son propriétaire venait de monter sous la pluie.'),
(5,10,'Le café du bar est trop cher.'),
(6,5,'À 2 h pile, pendant le contrôle, la personne au parapluie lisait encore au comptoir.'),
(7,12,'Je suis monté à Brive, il faisait bon.');
INSERT INTO consommations VALUES
(1,1,'Thé','22:30'),(2,9,'Sandwich','22:50'),(3,5,'Thé','23:40'),(4,2,'Café','01:15'),(5,4,'Thé','01:20'),(6,7,'Thé','01:35'),
(7,6,'Eau','01:40'),(8,8,'Thé','01:50'),(9,7,'Thé','02:15'),(10,11,'Thé','02:30'),(11,12,'Thé','03:10'),(12,10,'Café','04:20');
INSERT INTO controles (passager_id, heure) VALUES
(1,'23:30'),(2,'23:30'),(3,'23:30'),(5,'23:30'),(8,'23:30'),(9,'23:30'),(10,'23:30'),
(1,'02:00'),(2,'02:00'),(3,'02:00'),(4,'02:00'),(5,'02:00'),(6,'02:00'),(9,'02:00'),(10,'02:00'),(11,'02:00');
`

export const INVESTIGATION_TABLES: TableInfo[] = [
  { name: 'objets', description: 'Les objets trouvés à bord', columns: [
    { name: 'id', type: 'INTEGER', note: 'clé primaire' }, { name: 'description', type: 'TEXT' }, { name: 'lieu', type: 'TEXT' }, { name: 'heure', type: 'TEXT', note: 'heure de la découverte' }] },
  { name: 'temoignages', description: 'Ce que les passagers racontent', columns: [
    { name: 'id', type: 'INTEGER', note: 'clé primaire' }, { name: 'passager_id', type: 'INTEGER', note: '→ passagers.id' }, { name: 'texte', type: 'TEXT' }] },
  { name: 'passagers', description: 'Les douze passagers', columns: [
    { name: 'id', type: 'INTEGER', note: 'clé primaire' }, { name: 'prenom', type: 'TEXT' }, { name: 'nom', type: 'TEXT' }, { name: 'age', type: 'INTEGER' }, { name: 'voiture', type: 'INTEGER' }, { name: 'montee', type: 'TEXT', note: '→ arrets.gare' }] },
  { name: 'consommations', description: 'Les commandes au bar', columns: [
    { name: 'id', type: 'INTEGER', note: 'clé primaire' }, { name: 'passager_id', type: 'INTEGER', note: '→ passagers.id' }, { name: 'article', type: 'TEXT' }, { name: 'heure', type: 'TEXT', note: 'HH:MM' }] },
  { name: 'controles', description: 'Les passagers vus à leur place', columns: [
    { name: 'id', type: 'INTEGER', note: 'clé primaire' }, { name: 'passager_id', type: 'INTEGER', note: '→ passagers.id' }, { name: 'heure', type: 'TEXT', note: '23:30 ou 02:00' }] },
  { name: 'arrets', description: 'Les arrêts et leur météo', columns: [
    { name: 'gare', type: 'TEXT', note: 'clé primaire' }, { name: 'heure', type: 'TEXT' }, { name: 'meteo', type: 'TEXT', note: 'Ciel clair, Brouillard, Pluie' }] },
]

export const PASSENGERS = ['Amina', 'Malik', 'Théo', 'Inès', 'Karim', 'Fatou', 'Jeanne', 'Hugo', 'Léa', 'Yann', 'Nora', 'Paul']

export interface Clue {
  /** Le récit, avant l'exercice. */
  story: string
  exercise: Exercise
  /** Ce que l'on apprend une fois l'exercice réussi. */
  finding: string
  /** Passagers encore possibles après cet indice. */
  suspects: string[]
}

const step3 = "SELECT DISTINCT p.prenom, p.nom\nFROM passagers AS p\nJOIN consommations AS c ON c.passager_id = p.id\nWHERE c.article = 'Thé';"
const step4 = "SELECT DISTINCT p.prenom, p.nom\nFROM passagers AS p\nJOIN consommations AS c ON c.passager_id = p.id\nWHERE c.article = 'Thé'\n  AND c.heure BETWEEN '01:00' AND '02:40';"
const step5 = "SELECT DISTINCT p.prenom, p.nom\nFROM passagers AS p\nJOIN consommations AS c ON c.passager_id = p.id\nWHERE c.article = 'Thé'\n  AND c.heure BETWEEN '01:00' AND '02:40'\n  AND NOT EXISTS (\n    SELECT 1 FROM controles AS k\n    WHERE k.passager_id = p.id AND k.heure = '02:00'\n  );"
const step6 = "SELECT DISTINCT p.prenom, p.nom\nFROM passagers AS p\nJOIN consommations AS c ON c.passager_id = p.id\nJOIN arrets AS a ON a.gare = p.montee\nWHERE c.article = 'Thé'\n  AND c.heure BETWEEN '01:00' AND '02:40'\n  AND NOT EXISTS (\n    SELECT 1 FROM controles AS k\n    WHERE k.passager_id = p.id AND k.heure = '02:00'\n  )\n  AND a.meteo = 'Pluie';"

export const CLUES: Clue[] = [
  {
    story: 'Le Lune bleue entre en gare de Toulouse au petit matin. Le chef de bord te tend un carnet : cette nuit, quelqu’un a oublié un parapluie rouge. Douze passagers, un seul propriétaire.',
    exercise: {
      id: 'enquete-1', title: 'L’objet trouvé', difficulty: 1, world: 'enquete',
      prompt: 'Dans la table `objets`, affiche le `lieu` et l’`heure` de la découverte du `Parapluie rouge`.',
      hint: "Un `WHERE` sur `description`, avec le texte exact entre apostrophes.",
      solution: "SELECT lieu, heure\nFROM objets\nWHERE description = 'Parapluie rouge';",
    },
    finding: 'Le parapluie était dans la voiture-bar, à 02:40.',
    suspects: PASSENGERS,
  },
  {
    story: 'Les passagers ont parlé, mais tous n’ont pas quelque chose d’utile à dire.',
    exercise: {
      id: 'enquete-2', title: 'Les témoins', difficulty: 1, world: 'enquete',
      prompt: 'Affiche le `texte` des `temoignages` qui contiennent le mot `parapluie`. Lis-les bien : ils serviront jusqu’au bout.',
      hint: "`LIKE '%parapluie%'` trouve le mot n'importe où dans le texte.",
      solution: "SELECT texte\nFROM temoignages\nWHERE texte LIKE '%parapluie%';",
    },
    finding: 'Le propriétaire a commandé un thé, il était au bar à 2 h pile, et il est monté dans le train sous la pluie.',
    suspects: PASSENGERS,
  },
  {
    story: 'Première piste : le thé. Le barman a noté toutes les commandes.',
    exercise: {
      id: 'enquete-3', title: 'Un thé, s’il vous plaît', difficulty: 2, world: 'enquete',
      prompt: 'Affiche le `prenom` et le `nom` des passagers qui ont commandé un `Thé`, chacun une seule fois.',
      hint: 'Joins `passagers` et `consommations`. Une personne a pris deux thés : pense à `DISTINCT`.',
      solution: step3,
    },
    finding: 'Sept passagers ont pris un thé cette nuit.',
    suspects: ['Amina', 'Inès', 'Karim', 'Jeanne', 'Hugo', 'Nora', 'Paul'],
  },
  {
    story: 'Le parapluie a été trouvé à 02:40, et il n’y était pas encore à 01:00. Un thé bu bien avant ou bien après ne compte pas.',
    exercise: {
      id: 'enquete-4', title: 'À la bonne heure', difficulty: 1, world: 'enquete', starter: step3,
      prompt: 'Complète ta requête : ne garde que les thés commandés entre `01:00` et `02:40`, bornes comprises.',
      hint: "Ajoute `AND c.heure BETWEEN '01:00' AND '02:40'`.",
      solution: step4,
    },
    finding: 'Il reste quatre amateurs de thé nocturne.',
    suspects: ['Inès', 'Jeanne', 'Hugo', 'Nora'],
  },
  {
    story: 'À 2 h, le contrôleur a noté chaque passager assis à sa place. Le propriétaire, lui, lisait au comptoir : il ne peut pas être sur cette liste.',
    exercise: {
      id: 'enquete-5', title: 'Une place vide', difficulty: 3, world: 'enquete', starter: step4,
      prompt: 'Écarte les passagers qui figurent dans `controles` à l’heure `02:00`. Attention, un contrôle a aussi eu lieu à `23:30`.',
      hint: "Ajoute `AND NOT EXISTS (SELECT 1 FROM controles AS k WHERE …)`, avec le bon passager et la bonne heure.",
      solution: step5,
    },
    finding: 'Deux places étaient vides : celles de Jeanne et de Hugo.',
    suspects: ['Jeanne', 'Hugo'],
  },
  {
    story: 'Dernier indice : le parapluie était trempé. Il ne pleuvait pas dans toutes les gares.',
    exercise: {
      id: 'enquete-6', title: 'Sous la pluie', difficulty: 3, world: 'enquete', starter: step5,
      prompt: 'Ajoute la table `arrets` et ne garde que les passagers montés dans une gare où la `meteo` était à la `Pluie`.',
      hint: "`JOIN arrets AS a ON a.gare = p.montee`, puis `AND a.meteo = 'Pluie'`.",
      solution: step6,
    },
    finding: 'C’est Jeanne Leroux ! Elle retrouve son parapluie rouge sur le quai de Toulouse, et t’offre un thé.',
    suspects: ['Jeanne'],
  },
]

export const INVESTIGATION: Exercise[] = CLUES.map((clue) => clue.exercise)
