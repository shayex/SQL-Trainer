export interface Station {
  id: number
  nom: string
  ville: string
  /** Position sur le dessin de la carte, en longitude et latitude. Les deux gares de Paris sont un peu écartées. */
  lon: number
  lat: number
}

export const STATIONS: Station[] = [
  { id: 1, nom: 'Gare de Lyon', ville: 'Paris', lon: 2.55, lat: 48.75 },
  { id: 2, nom: 'Montparnasse', ville: 'Paris', lon: 2.12, lat: 48.9 },
  { id: 3, nom: 'Part-Dieu', ville: 'Lyon', lon: 4.86, lat: 45.76 },
  { id: 4, nom: 'Saint-Charles', ville: 'Marseille', lon: 5.38, lat: 43.3 },
  { id: 5, nom: 'Saint-Jean', ville: 'Bordeaux', lon: -0.556, lat: 44.826 },
  { id: 6, nom: 'Matabiau', ville: 'Toulouse', lon: 1.454, lat: 43.611 },
  { id: 7, nom: 'Lille-Flandres', ville: 'Lille', lon: 3.07, lat: 50.636 },
  { id: 8, nom: 'Gare de Nantes', ville: 'Nantes', lon: -1.542, lat: 47.217 },
  { id: 9, nom: 'Gare de Strasbourg', ville: 'Strasbourg', lon: 7.735, lat: 48.585 },
  { id: 10, nom: 'Gare de Rennes', ville: 'Rennes', lon: -1.672, lat: 48.103 },
  { id: 11, nom: 'Gare de Dijon', ville: 'Dijon', lon: 5.027, lat: 47.323 },
  { id: 12, nom: 'Gare de Brest', ville: 'Brest', lon: -4.48, lat: 48.388 },
  { id: 13, nom: 'Saint-Roch', ville: 'Montpellier', lon: 3.88, lat: 43.605 },
  { id: 14, nom: 'Nice-Ville', ville: 'Nice', lon: 7.262, lat: 43.705 },
  { id: 15, nom: 'Gare de Grenoble', ville: 'Grenoble', lon: 5.715, lat: 45.191 },
]
