/** Requêtes animées : chaque animation est une suite d'images que l'interface relie par des mouvements. */

export type Tone = 'scan' | 'keep' | 'drop' | 'a' | 'b' | 'c' | 'result'

export interface AnimatedRow {
  /** Une ligne garde son identifiant d'une image à l'autre : c'est ce qui la fait bouger. */
  id: string
  cells: string[]
  slot: number
  side?: 'left' | 'right'
  tone?: Tone
}

export interface Frame {
  caption: string
  /** En-têtes : ceux de la table, ou ceux des deux tables côte à côte. */
  columns: string[] | { left: string[]; right: string[] }
  rows: AnimatedRow[]
}

export interface QueryAnimation {
  sql: string
  /** Extrait de base sur lequel porte l'animation. Les tests y exécutent `sql`. */
  setup: string
  /** Dans la dernière image, les lignes de ton `result` sont le résultat de la requête. */
  frames: Frame[]
}

const TRAINS = [
  { nom: 'Mistral', type: 'TGV', places: 510 },
  { nom: 'Cévenol', type: 'Intercités', places: 380 },
  { nom: 'Capitole', type: 'TGV', places: 460 },
  { nom: 'Goéland', type: 'TER', places: 220 },
  { nom: 'Comète', type: 'TGV', places: 556 },
  { nom: 'Cigogne', type: 'TER', places: 200 },
]
const TRAINS_SQL = `CREATE TABLE trains (nom, type, places); INSERT INTO trains VALUES ${TRAINS.map((t) => `('${t.nom}','${t.type}',${t.places})`).join(',')};`
const TYPES = [...new Set(TRAINS.map((t) => t.type))]
const TYPE_TONE: Record<string, Tone> = { TGV: 'a', Intercités: 'b', TER: 'c' }
const countOf = (type: string) => TRAINS.filter((t) => t.type === type).length

function where(): QueryAnimation {
  const columns = ['nom', 'type', 'places']
  const row = (i: number, slot: number, tone?: Tone): AnimatedRow => ({ id: `t${i}`, cells: [TRAINS[i].nom, TRAINS[i].type, String(TRAINS[i].places)], slot, tone })
  const passes = (i: number) => TRAINS[i].type === 'TGV'
  const all = TRAINS.map((_, i) => i)
  return {
    setup: TRAINS_SQL,
    sql: "SELECT nom, type, places\nFROM trains\nWHERE type = 'TGV';",
    frames: [
      { caption: 'Au départ, la table entière. WHERE va contrôler les lignes une par une.', columns, rows: all.map((i) => row(i, i)) },
      ...all.map((current) => ({
        caption: `${TRAINS[current].nom} : le type est ${TRAINS[current].type}. ${passes(current) ? 'La condition est vraie, la ligne reste.' : 'La condition est fausse, la ligne sort.'}`,
        columns,
        rows: all.filter((i) => i >= current || passes(i)).map((i) => row(i, i, i > current ? undefined : passes(i) ? 'keep' : 'drop')),
      })),
      { caption: 'Il reste les 3 lignes qui remplissent la condition.', columns, rows: all.filter(passes).map((i, slot) => row(i, slot, 'result')) },
    ],
  }
}

function orderBy(): QueryAnimation {
  const columns = ['nom', 'places']
  const all = TRAINS.map((_, i) => i)
  const sorted = [...all].sort((a, b) => TRAINS[b].places - TRAINS[a].places)
  const row = (i: number, slot: number, tone?: Tone): AnimatedRow => ({ id: `t${i}`, cells: [TRAINS[i].nom, String(TRAINS[i].places)], slot, tone })
  return {
    setup: TRAINS_SQL,
    sql: 'SELECT nom, places\nFROM trains\nORDER BY places DESC;',
    frames: [
      { caption: 'Au départ, les lignes sont dans l’ordre de la table.', columns, rows: all.map((i) => row(i, i)) },
      ...sorted.slice(0, -1).map((best, n) => {
        const placed = sorted.slice(0, n + 1)
        const rest = all.filter((i) => !placed.includes(i))
        return {
          caption: `${n === 0 ? 'Le plus grand nombre de places' : 'Le plus grand parmi ceux qui restent'} : ${TRAINS[best].nom}, ${TRAINS[best].places}.`,
          columns,
          rows: [...placed.map((i, slot) => row(i, slot, 'keep')), ...rest.map((i, k) => row(i, n + 1 + k))],
        }
      }),
      { caption: 'Ce sont les mêmes lignes : seul leur ordre a changé.', columns, rows: sorted.map((i, slot) => row(i, slot, 'result')) },
    ],
  }
}

function distinct(): QueryAnimation {
  const columns = ['type']
  const home = (i: number) => TRAINS.findIndex((t) => t.type === TRAINS[i].type)
  const row = (i: number, slot: number, tone?: Tone): AnimatedRow => ({ id: `t${i}`, cells: [TRAINS[i].type], slot, tone })
  const all = TRAINS.map((_, i) => i)
  return {
    setup: TRAINS_SQL,
    sql: 'SELECT DISTINCT type\nFROM trains;',
    frames: [
      { caption: 'Six trains, donc six types, avec des répétitions.', columns, rows: all.map((i) => row(i, i)) },
      ...all.map((current) => ({
        caption: home(current) === current ? `${TRAINS[current].type} : première apparition, on la garde.` : `${TRAINS[current].type} : déjà vu, il rejoint le premier et disparaît.`,
        columns,
        rows: all.filter((i) => i >= current || home(i) === i).map((i) => row(i, i === current ? home(i) : i, i > current ? undefined : i === current && home(i) !== i ? 'drop' : 'keep')),
      })),
      { caption: 'Il reste une ligne par valeur différente.', columns, rows: TYPES.map((type, slot) => row(TRAINS.findIndex((t) => t.type === type), slot, 'result')) },
    ],
  }
}

function groupRows(): { start: AnimatedRow[]; sorted: AnimatedRow[] } {
  const row = (i: number, slot: number, tone?: Tone): AnimatedRow => ({ id: `t${i}`, cells: [TRAINS[i].type, TRAINS[i].nom], slot, tone })
  const order = TYPES.flatMap((type) => TRAINS.map((_, i) => i).filter((i) => TRAINS[i].type === type))
  return { start: TRAINS.map((_, i) => row(i, i)), sorted: order.map((i, slot) => row(i, slot, TYPE_TONE[TRAINS[i].type])) }
}
const groupRow = (type: string, slot: number, tone: Tone): AnimatedRow => ({ id: `g-${type}`, cells: [type, String(countOf(type))], slot, tone })

function groupBy(): QueryAnimation {
  const { start, sorted } = groupRows()
  const columns = ['type', 'nom']
  return {
    setup: TRAINS_SQL,
    sql: 'SELECT type, COUNT(*) AS nombre\nFROM trains\nGROUP BY type;',
    frames: [
      { caption: 'Au départ, une ligne par train.', columns, rows: start },
      { caption: 'On repère le type de chaque ligne.', columns, rows: start.map((row) => ({ ...row, tone: TYPE_TONE[row.cells[0]] })) },
      { caption: 'Les lignes du même type se rangent ensemble : ce sont les groupes.', columns, rows: sorted },
      { caption: 'Chaque groupe devient une seule ligne, et COUNT(*) dit combien il en contenait.', columns: ['type', 'nombre'], rows: TYPES.map((type, slot) => groupRow(type, slot, 'result')) },
    ],
  }
}

function having(): QueryAnimation {
  const { sorted } = groupRows()
  const columns = ['type', 'nombre']
  const kept = TYPES.filter((type) => countOf(type) >= 2)
  return {
    setup: TRAINS_SQL,
    sql: 'SELECT type, COUNT(*) AS nombre\nFROM trains\nGROUP BY type\nHAVING COUNT(*) >= 2;',
    frames: [
      { caption: 'GROUP BY a déjà rangé les lignes par type.', columns: ['type', 'nom'], rows: sorted },
      { caption: 'Chaque groupe devient une ligne avec son compte.', columns, rows: TYPES.map((type, slot) => groupRow(type, slot, TYPE_TONE[type])) },
      { caption: 'HAVING contrôle les groupes : il en faut au moins 2. Intercités n’en a qu’un.', columns, rows: TYPES.map((type, slot) => groupRow(type, slot, kept.includes(type) ? 'keep' : 'drop')) },
      { caption: 'Il reste les groupes qui remplissent la condition.', columns, rows: kept.map((type, slot) => groupRow(type, slot, 'result')) },
    ],
  }
}

function join(left: boolean): QueryAnimation {
  const travellers = left ? ['Amina', 'Malik', 'Yann'] : ['Amina', 'Malik', 'Chloé']
  const tickets = left
    ? [{ who: 2, price: 45 }, { who: 1, price: 62 }, { who: 1, price: 31 }]
    : [{ who: 2, price: 45 }, { who: 1, price: 62 }, { who: 3, price: 28 }, { who: 1, price: 31 }]
  const offset = Math.max(travellers.length, tickets.length) + 1
  const columns = { left: ['id', 'prenom'], right: ['voyageur_id', 'prix'] }
  type Pair = { who: number; ticket: number | null }
  const pairs = travellers.flatMap((_, v): Pair[] => {
    const own = tickets.map((_, b) => b).filter((b) => tickets[b].who === v + 1)
    return own.length ? own.map((ticket) => ({ who: v, ticket })) : left ? [{ who: v, ticket: null }] : []
  })
  const picture = (active: Pair | null, results: number): AnimatedRow[] => [
    ...travellers.map((name, v): AnimatedRow => ({ id: `v${v}`, side: 'left', cells: [String(v + 1), name], slot: v, tone: active?.who === v ? 'scan' : undefined })),
    ...tickets.map((ticket, b): AnimatedRow => ({ id: `b${b}`, side: 'right', cells: [String(ticket.who), String(ticket.price)], slot: b, tone: active?.ticket === b ? 'scan' : undefined })),
    ...pairs.slice(0, results).map((pair, r): AnimatedRow => ({ id: `r${r}`, cells: [travellers[pair.who], pair.ticket === null ? 'NULL' : String(tickets[pair.ticket].price)], slot: offset + r, tone: 'result' })),
  ]
  return {
    setup: `CREATE TABLE voyageurs (id, prenom); CREATE TABLE billets (voyageur_id, prix);
      INSERT INTO voyageurs VALUES ${travellers.map((name, v) => `(${v + 1},'${name}')`).join(',')};
      INSERT INTO billets VALUES ${tickets.map((t) => `(${t.who},${t.price})`).join(',')};`,
    sql: `SELECT v.prenom, b.prix\nFROM voyageurs AS v\n${left ? 'LEFT JOIN' : 'JOIN'} billets AS b ON b.voyageur_id = v.id;`,
    frames: [
      { caption: 'Deux tables : les voyageurs à gauche, les billets à droite. Le résultat se construit en dessous.', columns, rows: picture(null, 0) },
      ...pairs.map((pair, r) => ({
        caption:
          pair.ticket === null
            ? `${travellers[pair.who]} n’a aucun billet. LEFT JOIN le garde quand même, avec NULL.`
            : `${travellers[pair.who]} porte le numéro ${pair.who + 1}, comme ce billet à ${tickets[pair.ticket].price} € : les deux lignes s’attachent.`,
        columns,
        rows: picture(pair, r + 1),
      })),
      {
        caption: left ? 'Tous les voyageurs sont là. Avec un simple JOIN, Yann aurait disparu.' : 'Amina a deux billets, elle apparaît donc deux fois.',
        columns,
        rows: picture(null, pairs.length),
      },
    ],
  }
}

export const ANIMATIONS = {
  distinct: distinct(),
  where: where(),
  'order-by': orderBy(),
  'group-by': groupBy(),
  having: having(),
  join: join(false),
  'left-join': join(true),
} satisfies Record<string, QueryAnimation>

export type AnimationId = keyof typeof ANIMATIONS
