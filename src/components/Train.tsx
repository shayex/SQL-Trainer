import type { CSSProperties, ReactNode } from 'react'
import type { CoachId, EngineId, Paint, Train } from '../../shared/train.ts'

/** Les couleurs du train passent par trois variables, lues par `.t-body`, `.t-shade` et `.t-band`. */
export const paintStyle = (paint: Paint) => ({ '--body': paint.body, '--shade': paint.shade, '--band': paint.band }) as CSSProperties

/** Les roues reposent sur y = 369, les caisses commencent vers y = 302. */
function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  const spoke = r * 0.6
  return (
    <>
      <circle cx={x} cy={y} r={r} className="p-dark" />
      <circle cx={x} cy={y} r={r * 0.62} className="t-rim" />
      <path className="t-rim t-spokes" d={`M${x - spoke} ${y}H${x + spoke}M${x} ${y - spoke}V${y + spoke}`} />
    </>
  )
}

function Bogie({ x }: { x: number }) {
  return (
    <>
      <rect x={x} y="354" width="44" height="8" rx="3" className="p-dark" />
      <Wheel x={x + 9} y={361} r={8} />
      <Wheel x={x + 35} y={361} r={8} />
    </>
  )
}

const windows = (xs: number[], width: number) => xs.map((x) => <rect key={x} x={x} y="316" width={width} height="15" rx="3" className="p-window" />)
const BAND = <rect y="314" width="198" height="19" className="t-band" />

const COACH: Record<CoachId, () => ReactNode> = {
  voyageurs: () => <>{BAND}{windows([16, 44, 72, 100, 128, 156], 22)}</>,
  bar: () => (
    <>
      <rect x="14" y="314" width="112" height="19" rx="3" fill="#ffe09a" />
      <path d="M34 333v-6h12v6zM70 333v-9h12v9z" fill="#8a4b08" />
      <path d="M10 310h120l5 7H5z" fill="#fff" />
      <path d="M10 310h15l-2 7H5zM40 310h15v7H38zM70 310h15v7H70zM100 310h15l2 7h-15z" fill="#cf3520" />
      {windows([148], 32)}
    </>
  ),
  panoramique: () => (
    <>
      {BAND}
      <path d="M14 305C16 284 30 280 46 280H152C168 280 182 284 184 305z" fill="#a9e0e6" />
      <path d="M20 292C26 284 34 283 46 283H100L88 305H16z" fill="#fff" opacity="0.55" />
      <path d="M56 280v25M99 280v25M142 280v25" className="t-frame" />
      {windows([16, 58, 101, 144], 37)}
    </>
  ),
  couchettes: () => (
    <>
      {[14, 52, 90].map((x) => (
        <g key={x}>
          <rect x={x} y="315" width="26" height="18" rx="4" fill={x === 52 ? '#ffe09a' : '#1d2c5c'} />
          <path d={`M${x} 315h9q-1 10-9 14z`} fill="#fff" opacity="0.8" />
        </g>
      ))}
      <circle cx="156" cy="324" r="13" fill="#1d2c5c" />
      <path d="M160 314a10.5 10.5 0 1 0 4 16a9 9 0 0 1-4-16z" fill="#ffe09a" />
    </>
  ),
  piscine: () => (
    <>
      {BAND}
      <path d="M14 302q14-9 28 0t28 0t28 0t28 0t28 0t28 0V312H14z" fill="#5cc8dc" />
      <path d="M14 306q14-7 28 0t28 0t28 0t28 0t28 0t28 0" fill="none" stroke="#fff" strokeWidth="2" opacity="0.8" />
      <path d="M58 302V268" stroke="#fff" strokeWidth="3" />
      <path d="M32 276C36 260 80 260 84 276z" fill="#fff" />
      <path d="M46 276C48 262 54 262 58 262V276zM70 276C70 264 64 262 58 262C74 262 82 268 84 276z" fill="#cf3520" />
      <circle cx="128" cy="300" r="9" className="t-body" stroke="#fff" strokeWidth="4" />
      {windows([16, 44, 72, 100, 128, 156], 22)}
    </>
  ),
}

export function Coach({ x, kind, name }: { x: number; kind: CoachId; name: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <Bogie x={18} />
      <Bogie x={136} />
      <rect width="198" height="54" y="302" rx="7" className="t-body" />
      <path d="M0 340h198v9a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" className="t-shade" />
      {COACH[kind]()}
      {name && <text x="99" y="352" className="t-name">{name}</text>}
      <rect x="198" y="342" width="6" height="6" className="p-dark" />
    </g>
  )
}

const ENGINE: Record<EngineId, () => ReactNode> = {
  rapide: () => (
    <>
      <Bogie x={18} />
      <Bogie x={112} />
      <path d="M7 302H104C152 302 186 325 206 344C212 351 208 356 198 356H7a7 7 0 0 1-7-7V309a7 7 0 0 1 7-7z" className="t-body" />
      <path d="M0 341H203C211 351 208 356 198 356H7a7 7 0 0 1-7-7z" className="t-shade" />
      <path d="M0 314H136C152 320 162 326 170 333H0z" className="t-band" />
      <path d="M118 310C142 313 158 322 168 332H132C124 332 118 327 118 321z" className="p-window" />
      {windows([16, 48, 80], 22)}
      <circle cx="194" cy="346" r="4" fill="#fff" />
    </>
  ),
  electrique: () => (
    <>
      <Bogie x={14} />
      <Bogie x={140} />
      <path d="M66 296L88 272L110 296M52 270H124" fill="none" stroke="#0b2f38" strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 298H186L198 326V349a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V326z" className="t-body" />
      <path d="M0 340H198v9a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" className="t-shade" />
      <path d="M0 328H198V336H0z" className="t-band" />
      <path d="M158 305H183L192 325H158zM40 305H15L6 325H40z" className="p-window" />
      <path d="M58 306H140V322H58z" className="t-shade" />
      <path d="M62 310H136M62 314H136M62 318H136" className="t-grille" />
      <circle cx="188" cy="346" r="5" fill="#ffe9ad" />
    </>
  ),
  vapeur: () => (
    <>
      <g className="t-smoke">{[0, 0.8, 1.6].map((delay) => <circle key={delay} cx="171" cy="262" r="12" style={{ animationDelay: `-${delay}s` }} />)}</g>
      <path d="M8 344H206V352H8z" className="p-dark" />
      <path d="M160 300V276H156V268H186V276H182V300z" className="p-dark" />
      <path d="M102 300a14 14 0 0 1 28 0z" className="t-band" />
      <path d="M58 298H172V342H58z" className="t-body" />
      <path d="M58 326H172V342H58z" className="t-shade" />
      <path d="M84 298v44M142 298v44" className="t-hoop" />
      <path d="M168 295H190a10 10 0 0 1 10 10V332a10 10 0 0 1-10 10H168z" className="p-dark" />
      <circle cx="200" cy="304" r="6" fill="#ffe9ad" />
      <path d="M4 280H62V346H4z" className="t-body" />
      <path d="M4 326H62V346H4z" className="t-shade" />
      <path d="M-6 272H70L64 281H0z" className="p-dark" />
      <rect x="15" y="290" width="34" height="22" rx="3" className="p-window" />
      <path d="M200 344H222L206 364H198z" className="t-shade" />
      {[30, 74, 118].map((x) => <Wheel key={x} x={x} y={353} r={16} />)}
      {[158, 186].map((x) => <Wheel key={x} x={x} y={358} r={11} />)}
      <path d="M30 358H146" stroke="#d9e4e6" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  fusee: () => (
    <>
      <g transform="translate(-6 0)">
        <path d="M4 314C-6 317 -12 324 -17 329C-12 334 -6 341 4 344z" fill="#ffb84d" />
        <path d="M4 321C-2 323 -6 326 -9 329C-6 332 -2 335 4 337z" fill="#fff4d2" />
      </g>
      <Bogie x={34} />
      <Bogie x={120} />
      <path d="M20 304L-4 280H34L62 300zM20 350L4 366H40L62 352z" className="t-shade" />
      <path d="M4 303H120C166 303 200 314 222 329C200 346 166 356 120 356H4z" className="t-body" />
      <path d="M4 336H210C186 350 156 356 120 356H4z" className="t-shade" />
      <path d="M168 309C190 314 208 321 222 329C208 338 190 346 168 351C176 338 176 322 168 309z" className="t-band" />
      {[52, 90, 128].map((x) => (
        <g key={x}>
          <circle cx={x} cy="322" r="11" className="t-band" />
          <circle cx={x} cy="322" r="7.5" className="p-window" />
        </g>
      ))}
    </>
  ),
}

export function Engine({ kind }: { kind: EngineId }) {
  return ENGINE[kind]()
}

/** Le convoi entier. La locomotive commence à `x`, les voitures suivent à sa gauche. */
export function Convoy({ train, x, coaches }: { train: Train; x: number; coaches: number }) {
  return (
    <g style={paintStyle(train.paint)}>
      {Array.from({ length: coaches }, (_, i) => <Coach key={i} x={x - 204 * (i + 1)} kind={train.coach} name={train.name} />)}
      <g transform={`translate(${x} 0)`}><Engine kind={train.engine} /></g>
    </g>
  )
}
