import { Fragment } from 'react'

/** Espaces insécables avant la ponctuation double et à l'intérieur des guillemets. */
const frenchSpaces = (text: string) => text.replace(/ (?=[:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0')

/** Affiche un texte où `code` et **gras** sont mis en forme. */
export function Text({ children }: { children: string }) {
  return children.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.length > 4 && part.startsWith('**')) return <strong key={i}>{frenchSpaces(part.slice(2, -2))}</strong>
    return <Fragment key={i}>{frenchSpaces(part)}</Fragment>
  })
}
