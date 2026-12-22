/** Base d'entraînement : un réseau ferroviaire fictif (villes réelles, chiffres inventés). */

export interface TableInfo {
  name: string
  description: string
  columns: { name: string; type: string; note?: string }[]
}

export const TABLES: TableInfo[] = [
  {
    name: 'gares',
    description: 'Les gares du réseau',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'nom', type: 'TEXT' },
      { name: 'ville', type: 'TEXT' },
      { name: 'region', type: 'TEXT' },
      { name: 'quais', type: 'INTEGER', note: 'nombre de quais' },
    ],
  },
  {
    name: 'trains',
    description: 'Le matériel roulant',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'nom', type: 'TEXT' },
      { name: 'type', type: 'TEXT', note: 'TGV, Intercités, TER, Nuit' },
      { name: 'vitesse_max', type: 'INTEGER', note: 'en km/h' },
      { name: 'places', type: 'INTEGER' },
      { name: 'mise_en_service', type: 'INTEGER', note: 'année' },
    ],
  },
  {
    name: 'trajets',
    description: 'Les circulations de la semaine',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'train_id', type: 'INTEGER', note: '→ trains.id' },
      { name: 'depart_id', type: 'INTEGER', note: '→ gares.id' },
      { name: 'arrivee_id', type: 'INTEGER', note: '→ gares.id' },
      { name: 'jour', type: 'TEXT', note: 'AAAA-MM-JJ' },
      { name: 'heure', type: 'TEXT', note: 'HH:MM' },
      { name: 'duree_min', type: 'INTEGER', note: 'en minutes' },
      { name: 'distance_km', type: 'INTEGER' },
      { name: 'retard_min', type: 'INTEGER', note: 'NULL si pas encore arrivé' },
    ],
  },
  {
    name: 'voyageurs',
    description: 'Les clients',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'prenom', type: 'TEXT' },
      { name: 'nom', type: 'TEXT' },
      { name: 'age', type: 'INTEGER' },
      { name: 'ville', type: 'TEXT' },
      { name: 'carte', type: 'TEXT', note: 'NULL si aucune carte' },
    ],
  },
  {
    name: 'billets',
    description: 'Les billets vendus',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'voyageur_id', type: 'INTEGER', note: '→ voyageurs.id' },
      { name: 'trajet_id', type: 'INTEGER', note: '→ trajets.id' },
      { name: 'classe', type: 'INTEGER', note: '1 ou 2' },
      { name: 'prix', type: 'REAL', note: 'en euros' },
      { name: 'note', type: 'INTEGER', note: 'de 1 à 5, NULL sans avis' },
    ],
  },
  {
    name: 'personnel',
    description: 'Les salariés des gares',
    columns: [
      { name: 'id', type: 'INTEGER', note: 'clé primaire' },
      { name: 'prenom', type: 'TEXT' },
      { name: 'nom', type: 'TEXT' },
      { name: 'poste', type: 'TEXT' },
      { name: 'salaire', type: 'INTEGER', note: 'mensuel, en euros' },
      { name: 'gare_id', type: 'INTEGER', note: '→ gares.id' },
      { name: 'chef_id', type: 'INTEGER', note: '→ personnel.id, NULL en haut' },
    ],
  },
]

const SCHEMA = `
CREATE TABLE gares (id INTEGER PRIMARY KEY, nom TEXT NOT NULL, ville TEXT NOT NULL, region TEXT NOT NULL, quais INTEGER NOT NULL);
CREATE TABLE trains (id INTEGER PRIMARY KEY, nom TEXT NOT NULL, type TEXT NOT NULL, vitesse_max INTEGER NOT NULL, places INTEGER NOT NULL, mise_en_service INTEGER NOT NULL);
CREATE TABLE trajets (id INTEGER PRIMARY KEY, train_id INTEGER NOT NULL REFERENCES trains(id), depart_id INTEGER NOT NULL REFERENCES gares(id), arrivee_id INTEGER NOT NULL REFERENCES gares(id), jour TEXT NOT NULL, heure TEXT NOT NULL, duree_min INTEGER NOT NULL, distance_km INTEGER NOT NULL, retard_min INTEGER);
CREATE TABLE voyageurs (id INTEGER PRIMARY KEY, prenom TEXT NOT NULL, nom TEXT NOT NULL, age INTEGER NOT NULL, ville TEXT NOT NULL, carte TEXT);
CREATE TABLE billets (id INTEGER PRIMARY KEY, voyageur_id INTEGER NOT NULL REFERENCES voyageurs(id), trajet_id INTEGER NOT NULL REFERENCES trajets(id), classe INTEGER NOT NULL, prix REAL NOT NULL, note INTEGER);
CREATE TABLE personnel (id INTEGER PRIMARY KEY, prenom TEXT NOT NULL, nom TEXT NOT NULL, poste TEXT NOT NULL, salaire INTEGER NOT NULL, gare_id INTEGER NOT NULL REFERENCES gares(id), chef_id INTEGER REFERENCES personnel(id));
`

const DATA = `
INSERT INTO gares VALUES
(1,'Gare de Lyon','Paris','Île-de-France',22),
(2,'Montparnasse','Paris','Île-de-France',28),
(3,'Part-Dieu','Lyon','Auvergne-Rhône-Alpes',12),
(4,'Saint-Charles','Marseille','Provence-Alpes-Côte d''Azur',16),
(5,'Saint-Jean','Bordeaux','Nouvelle-Aquitaine',14),
(6,'Matabiau','Toulouse','Occitanie',11),
(7,'Lille-Flandres','Lille','Hauts-de-France',17),
(8,'Gare de Nantes','Nantes','Pays de la Loire',10),
(9,'Gare de Strasbourg','Strasbourg','Grand Est',13),
(10,'Gare de Rennes','Rennes','Bretagne',9),
(11,'Gare de Dijon','Dijon','Bourgogne-Franche-Comté',8),
(12,'Gare de Brest','Brest','Bretagne',5),
(13,'Saint-Roch','Montpellier','Occitanie',6),
(14,'Nice-Ville','Nice','Provence-Alpes-Côte d''Azur',7),
(15,'Gare de Grenoble','Grenoble','Auvergne-Rhône-Alpes',4);
INSERT INTO trains VALUES
(1,'Mistral','TGV',320,510,2012),
(2,'Capitole','TGV',300,460,2007),
(3,'Comète','TGV',320,556,2019),
(4,'Cévenol','Intercités',200,380,1998),
(5,'Étoile','Intercités',200,420,2003),
(6,'Goéland','TER',160,220,2015),
(7,'Cigogne','TER',160,200,2010),
(8,'Bourguignon','TER',140,180,2001),
(9,'Lune bleue','Nuit',160,240,1995),
(10,'Vagabond','Nuit',160,260,2021);
INSERT INTO trajets VALUES
(1,1,1,3,'2026-03-02','07:00',118,430,4),
(2,1,3,1,'2026-03-02','10:30',120,430,0),
(3,1,1,4,'2026-03-03','08:15',190,775,12),
(4,2,2,5,'2026-03-02','09:05',125,540,0),
(5,2,5,2,'2026-03-02','17:40',128,540,25),
(6,2,2,6,'2026-03-04','07:30',260,790,7),
(7,3,1,13,'2026-03-03','12:10',200,750,3),
(8,3,2,8,'2026-03-04','06:50',131,390,0),
(9,3,8,2,'2026-03-04','19:20',133,390,41),
(10,3,2,10,'2026-03-05','08:00',90,365,2),
(11,4,3,13,'2026-03-03','14:20',175,330,18),
(12,4,6,4,'2026-03-05','11:00',235,400,9),
(13,5,5,6,'2026-03-02','13:45',130,245,0),
(14,5,6,5,'2026-03-06','16:10',132,245,NULL),
(15,5,8,5,'2026-03-05','09:25',290,335,33),
(16,6,10,12,'2026-03-03','18:05',135,250,5),
(17,6,12,10,'2026-03-04','06:15',138,250,1),
(18,6,10,8,'2026-03-06','12:30',75,110,NULL),
(19,7,9,11,'2026-03-04','10:40',140,330,6),
(20,7,11,9,'2026-03-05','15:55',142,330,15),
(21,8,11,3,'2026-03-02','08:35',126,195,11),
(22,8,3,11,'2026-03-06','19:10',122,195,NULL),
(23,9,1,6,'2026-03-03','21:45',480,710,52),
(24,9,9,4,'2026-03-05','20:30',560,800,28),
(25,3,7,3,'2026-03-06','07:20',180,690,NULL),
(26,1,4,1,'2026-03-06','18:00',192,775,NULL);
INSERT INTO voyageurs VALUES
(1,'Amina','Benali',34,'Lyon','Liberté'),
(2,'Louis','Marchand',67,'Paris','Senior'),
(3,'Chloé','Perrin',22,'Rennes','Jeune'),
(4,'Malik','Diallo',29,'Marseille',NULL),
(5,'Sophie','Garnier',45,'Bordeaux','Liberté'),
(6,'Théo','Lambert',19,'Toulouse','Jeune'),
(7,'Inès','Moreau',38,'Paris',NULL),
(8,'Hugo','Fontaine',52,'Nantes',NULL),
(9,'Jeanne','Leroux',71,'Dijon','Senior'),
(10,'Karim','Haddad',41,'Lyon','Liberté'),
(11,'Manon','Roussel',25,'Lille','Jeune'),
(12,'Paul','Mercier',58,'Strasbourg',NULL),
(13,'Léa','Blanchard',31,'Paris','Liberté'),
(14,'Yann','Le Goff',47,'Brest',NULL),
(15,'Camille','Dupuis',27,'Montpellier','Jeune'),
(16,'Marc','Petit',63,'Bordeaux','Senior'),
(17,'Fatou','Ndiaye',36,'Paris',NULL),
(18,'Lucas','Meyer',24,'Strasbourg','Jeune'),
(19,'Élise','Caron',55,'Lille',NULL),
(20,'Nora','Lemoine',43,'Nice',NULL);
INSERT INTO personnel VALUES
(1,'Hélène','Vasseur','Directrice',6200,1,NULL),
(2,'Bruno','Costa','Chef de gare',4100,3,1),
(3,'Sarah','Klein','Cheffe de gare',4250,9,1),
(4,'Julien','Arnaud','Chef de gare',3950,5,1),
(5,'Mehdi','Saïdi','Aiguilleur',2900,3,2),
(6,'Claire','Boyer','Guichetière',2150,3,2),
(7,'Thomas','Weber','Aiguilleur',3050,9,3),
(8,'Lucie','Schmitt','Guichetière',2200,9,3),
(9,'Olivier','Faure','Conducteur',3300,5,4),
(10,'Nadia','Rahmani','Conductrice',3450,5,4),
(11,'Pierre','Joly','Agent d''entretien',1950,5,4),
(12,'Alice','Renard','Assistante',2600,1,1);
`

/** Billets générés de façon déterministe : toujours les mêmes 90 lignes. */
function tickets(): string {
  let seed = 20260302
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  // [distance, trajet déjà arrivé] dans l'ordre des identifiants de trajets
  const km = [430, 430, 775, 540, 540, 790, 750, 390, 390, 365, 330, 400, 245, 245, 335, 250, 250, 110, 330, 330, 195, 195, 710, 800, 690, 775]
  const pending = new Set([14, 18, 22, 25, 26])
  const rows: string[] = []
  for (let id = 1; id <= 90; id++) {
    const traveller = 1 + Math.floor(rand() * 18)
    const trip = 1 + Math.floor(rand() * km.length)
    const klass = rand() < 0.3 ? 1 : 2
    const price = (km[trip - 1] * (klass === 1 ? 0.16 : 0.1) * (0.7 + rand() * 0.6) + 4).toFixed(2)
    const score = rand()
    const note = pending.has(trip) || score < 0.25 ? 'NULL' : String(1 + Math.floor(rand() * 5))
    rows.push(`(${id},${traveller},${trip},${klass},${price},${note})`)
  }
  return `INSERT INTO billets VALUES\n${rows.join(',\n')};`
}

export const BASE_SQL = SCHEMA + DATA + tickets()

/**
 * Second jeu de données, appliqué par-dessus le premier au moment de valider. Il n'est jamais
 * montré : il sert à refuser les réponses écrites en dur (SELECT 26 au lieu de COUNT(*)).
 */
export const VARIANT_SQL = `
INSERT INTO gares VALUES (16,'Gare de Metz','Metz','Grand Est',15),(17,'Gare de Quimper','Quimper','Bretagne',3),(18,'Saint-Agne','Toulouse','Occitanie',2);
UPDATE gares SET quais = quais + 1 WHERE id % 2 = 0;
INSERT INTO trains VALUES (11,'Alizé','TGV',310,530,2023),(12,'Papillon','Tram-train',100,190,2018);
INSERT INTO trajets VALUES
(27,11,2,8,'2026-03-05','10:05',129,390,17),
(28,12,16,9,'2026-03-03','09:15',52,160,22),
(29,4,13,3,'2026-03-06','15:45',178,330,NULL),
(30,2,2,6,'2026-03-04','14:25',265,790,8),
(31,6,8,10,'2026-03-06','18:20',76,110,NULL);
UPDATE trajets SET retard_min = 44 WHERE id = 24;
UPDATE trajets SET retard_min = 19 WHERE id = 8;
UPDATE trajets SET retard_min = NULL WHERE id = 20;
INSERT INTO voyageurs VALUES (21,'Sacha','Colin',33,'Lyon',NULL),(22,'Aline','Lefebvre',69,'Paris','Senior'),(23,'Maël','Riou',21,'Quimper','Jeune'),(24,'Joël','Tanguy',50,'Rennes',NULL);
DELETE FROM billets WHERE id % 9 = 0;
UPDATE billets SET prix = ROUND(prix * 1.13 + 1.5, 2) WHERE id % 4 = 1;
INSERT INTO billets VALUES (91,21,28,2,17.35,4),(92,22,1,1,96.8,5),(93,23,17,2,24.15,2),(94,21,3,2,71.45,3),(95,22,27,1,71.9,NULL);
INSERT INTO personnel VALUES (13,'Rémi','Gallet','Aiguilleur',3125,5,4),(14,'Zoé','Hamel','Conductrice',3550,9,3),(15,'Samir','Lopez','Contrôleur',2750,3,2);
UPDATE personnel SET salaire = salaire + 85 WHERE id IN (5, 11);
`
