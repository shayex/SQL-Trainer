/** L'affiche d'accueil : un train qui franchit un viaduc. */
const SPAN = 132
const ARCHES = Array.from({ length: 14 }, (_, i) => i * SPAN - 60)

const viaduct = (inset: number, shift: number) =>
  `M-60 372H1800V640H-60Z ${ARCHES.map((x) => {
    const left = x + inset + shift
    const right = x + SPAN - inset + shift
    const r = (right - left) / 2
    return `M${left} 640V${400 + r}A${r} ${r} 0 0 1 ${right} ${400 + r}V640Z`
  }).join(' ')}`

function Coach({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="22" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect x="138" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect width="198" height="54" y="304" rx="7" className="p-train" />
      <path d="M0 344h198v7a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7z" className="p-train-shade" />
      <rect y="316" width="198" height="18" className="p-band" />
      {[16, 44, 72, 100, 128, 156].map((wx) => <rect key={wx} x={wx} y="318" width="22" height="14" rx="3" className="p-window" />)}
    </g>
  )
}

function Engine({ x, flip = false }: { x: number; flip?: boolean }) {
  return (
    <g transform={flip ? `translate(${x + 210} 0) scale(-1 1)` : `translate(${x} 0)`}>
      <rect x="22" y="356" width="40" height="10" rx="4" className="p-dark" />
      <rect x="122" y="356" width="40" height="10" rx="4" className="p-dark" />
      <path d="M7 304H104C152 304 186 326 206 345C212 352 208 358 198 358H7a7 7 0 0 1-7-7V311a7 7 0 0 1 7-7z" className="p-train" />
      <path d="M0 344H205C212 352 208 358 198 358H7a7 7 0 0 1-7-7z" className="p-train-shade" />
      <path d="M0 316H138C152 321 162 327 170 334H0z" className="p-band" />
      <path d="M118 312C142 315 158 324 168 333H132C124 333 118 328 118 322z" className="p-window" />
      {[16, 48, 80].map((wx) => <rect key={wx} x={wx} y="318" width="22" height="14" rx="3" className="p-window" />)}
      <circle cx="194" cy="346" r="4" fill="#fff" />
    </g>
  )
}

export function Poster() {
  return (
    <svg className="poster" viewBox="0 -140 1600 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="p-sky-top" />
          <stop offset="0.7" className="p-sky-low" />
        </linearGradient>
      </defs>
      <rect y="-140" width="1600" height="760" fill="url(#sky)" />
      <circle cx="1240" cy="170" r="74" className="p-sun" />
      <path d="M0 400C120 330 190 300 290 330C380 270 470 250 560 318C660 290 760 330 850 300C960 210 1060 190 1150 262C1250 210 1370 250 1440 300C1510 280 1560 290 1600 310V620H0Z" className="p-far" />
      <path d="M1068 206C1100 206 1128 240 1150 262C1130 300 1090 330 1040 350C1060 300 1070 250 1068 206Z M560 318C540 300 520 285 500 276C505 310 480 340 440 370H620Z" className="p-far-shade" />
      <path d="M0 440C180 360 320 400 480 430C680 380 820 390 980 440C1160 380 1380 390 1600 430V620H0Z" className="p-mid" />
      <path d="M0 520C200 470 360 500 560 530C780 480 1000 500 1180 540C1340 500 1480 500 1600 520V620H0Z" className="p-near" />
      <g className="p-moving">
        <Engine x={0} flip />
        <Coach x={214} />
        <Coach x={416} />
        <Coach x={618} />
        <Coach x={820} />
        <Engine x={1022} />
      </g>
      <path d={viaduct(20, 0)} fillRule="evenodd" className="p-stone-shade" />
      <path d={viaduct(12, -8)} fillRule="evenodd" className="p-stone" />
      <path d="M-60 366H1700V378H-60Z" className="p-stone-edge" />
      <path d="M-60 398H1700V403H-60Z" className="p-stone-shade" />
      <path d="M0 600C240 560 420 570 640 592C900 560 1160 570 1600 590V620H0Z" className="p-front" />
      {[[60, 1.2], [150, 0.9], [232, 1.05], [1330, 1], [1418, 1.3], [1520, 0.95]].map(([x, s]) => (
        <g key={x} transform={`translate(${x} 600) scale(${s})`}>
          <path d="M0 -120C26 -84 34 -44 30 0H-30C-34 -44 -26 -84 0 -120Z" className="p-front" />
          <path d="M0 -120C26 -84 34 -44 30 0H6C16 -44 12 -84 0 -120Z" className="p-front-shade" />
        </g>
      ))}
    </svg>
  )
}
