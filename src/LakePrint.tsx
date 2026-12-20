import { useSeason } from './Season'

// Layered cut-paper view of the lakeside. Reuse the shoreline for its reflection.
export function LakePrint() {
  const { theme, season } = useSeason()
  const snow = season === 'winter'
  const rows = (n: number) => Array.from({ length: n }, (_, i) => i)
  return (
    <svg
      className="lake-print"
      viewBox="0 0 900 540"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="print-sky" x2="0" y2="1">
          <stop stopColor={theme.sky} />
          <stop offset=".65" stopColor={theme.mist} />
        </linearGradient>
        <linearGradient id="print-lake" x2="0" y2="1">
          <stop stopColor={theme.water} />
          <stop offset="1" stopColor={theme.outside} />
        </linearGradient>
        <linearGradient id="print-paper">
          <stop stopColor={theme.paper} />
          <stop offset=".42" stopColor={theme.paper} stopOpacity="0" />
        </linearGradient>
        <g id="print-tree">
          <path d="M-3 0 0-69 4 0" fill="#685544" />
          <path
            d="M0-13Q-55-13-34-46Q-44-71-19-74Q-12-105 10-91Q34-95 30-67Q49-57 35-43Q57-15 0-13"
            fill="currentColor"
          />
          <path
            d="M-37-47Q-19-46-13-66Q3-54 24-80Q7-104-15-87L-23-73Q-42-69-37-47"
            fill={snow ? 'white' : '#fff5bb'}
            opacity={snow ? 0.84 : 0.32}
          />
          <path
            d="M1-9V-67m0 30-18-17M1-29l19-22"
            fill="none"
            stroke="#354a42"
            strokeWidth="2"
            opacity=".47"
          />
        </g>
        <g id="print-pavilion">
          <path fill="#244c4c" d="M0-142Q-34-99-101-112Q-85-93-58-91H58Q85-93 101-112Q34-99 0-142" />
          <path
            fill={snow ? '#f7fcff' : '#48716d'}
            d="M0-148Q-46-111-104-118Q-61-91 0-108Q61-91 104-118Q46-111 0-148"
          />
          <path stroke="#314c48" strokeWidth="5" d="M0-147v-16" />
          <circle cy="-162" r="4" fill="#e1a45e" />
          <path stroke="#a94d34" strokeWidth="8" d="M-58-94V0M-33-94V0M33-94V0M58-94V0" />
          <path stroke="#ffce86" strokeWidth="4" d="M-69-88H69M-58-78H58" />
          <path stroke="#7b3931" strokeWidth="6" d="M-71-83H71M-68-19H68" />
          {[-53, 53].map((x) => (
            <g key={x} transform={`translate(${x} -62)`}>
              <path stroke="#be6c38" strokeWidth="2" d="M0-14V20" />
              <ellipse rx="8" ry="10" fill="#d0553b" />
              <ellipse rx="4" ry="10" fill="#f99c4c" />
            </g>
          ))}
          <path d="M-80 0H80L73-10H-73" fill="#f5e0b8" />
        </g>
        <g id="print-bank">
          {rows(27).map((i) => (
            <use
              key={i}
              href="#print-tree"
              color={theme.leaves[i % 4]}
              transform={`translate(${i * 36} 346) scale(${0.41 + 0.08 * ((i * 17) % 7)})`}
            />
          ))}
          <path d="M0 320Q179 308 396 352L677 343Q773 306 900 324V364H0" fill={theme.leaves[0]} />
          <path d="M32 345H704V366H32" fill={theme.water} />
          <path d="M311 355Q470 281 625 355" stroke="#687675" strokeWidth="18" fill="none" />
          <path d="M311 348Q470 273 625 348" stroke="#fff3d3" strokeWidth="15" fill="none" />
          {rows(13).map((i) => (
            <path
              key={i}
              d={`M${314 + i * 25} ${305 + Math.pow(i - 6, 2)}v-17`}
              stroke="#fdf5dc"
              strokeWidth="4"
            />
          ))}
          <path d="M311 328Q470 252 625 328" stroke="#fff8e4" strokeWidth="4" fill="none" />
          <path d="M550 366Q552 331 619 335Q786 318 900 301V366" fill="#657665" />
          <path d="M563 347Q607 327 703 336L900 290V347" fill={snow ? '#f7fcff' : theme.leaves[1]} />
          <use href="#print-pavilion" transform="translate(663 330) scale(1.12)" />
          {[774, 854, 833, 893, 285, 218].map((x, i) => (
            <use
              key={x}
              href="#print-tree"
              color={theme.flowers[i % 4]}
              transform={`translate(${x} ${350 - i * 4}) scale(${[1, 1.9, 1.3, 1.52, 0.92, 1.3][i]})`}
            />
          ))}
        </g>
      </defs>
      <rect width="900" height="540" fill="url(#print-sky)" />
      <circle cx="528" cy="139" r="69" fill="#fff3cc" opacity=".95" />
      <g fill="none" stroke="#fffdf2" opacity=".76" strokeLinecap="round" strokeWidth="5">
        <path d="M350 122h143m-105-10h46m132 44h107m-93 9h32M180 80h120m420 23h85" />
      </g>
      <path
        d="M0 210 114 181 198 205 287 175 378 216 521 169 650 220 742 174 844 141 900 158V320H0"
        fill={theme.ink}
        opacity=".16"
      />
      <path d="M0 245Q161 172 307 240T610 237T900 217V362H0" fill={theme.leaves[0]} opacity=".49" />
      <rect y="353" width="900" height="187" fill="url(#print-lake)" />
      <use href="#print-bank" transform="translate(0 603) scale(1 -.65)" opacity=".24" />
      <use href="#print-bank" />
      {rows(55).map((i) => (
        <path
          key={i}
          d={`M${(i * 287) % 921} ${367 + ((i * 13) % 165)}h${15 + ((i * 29) % 65)}`}
          stroke="white"
          strokeWidth={(i % 3) + 1}
          opacity=".46"
          strokeLinecap="round"
        />
      ))}
      <path d="M900 416Q771 417 705 472T451 540H900" fill={theme.leaves[0]} />
      {rows(8).map((i) => (
        <use
          key={i}
          href="#print-tree"
          color={theme.leaves[(i + 1) % 4]}
          transform={`translate(${612 + i * 52} ${595 - i * 14}) scale(${i * 0.31 + 0.62})`}
        />
      ))}
      <path d="M900 17Q762 63 720 46Q760 65 817 51L749 112Q781 81 824 67L900 56" fill="#625955" />
      {rows(25).map((i) => (
        <circle
          key={i}
          cx={715 + i * 9}
          cy={(i * 61) % 72}
          r={20 + ((i * 13) % 24)}
          fill={theme.flowers[i % 4]}
        />
      ))}
      <g stroke={theme.ink} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M387 155q12-5 23 3 2-10 14-14m-76 19q11-3 15 3 1-6 9-10m28 29q9-4 15 1 1-6 9-10" />
      </g>
      {rows(snow ? 80 : 22).map((i) => (
        <ellipse
          key={i}
          cx={(i * 271) % 900}
          cy={(i * 157) % 536}
          rx={snow ? 2.6 : 4}
          ry="2"
          fill={theme.drift}
          transform={`rotate(-30 ${(i * 271) % 900} ${(i * 157) % 536})`}
        />
      ))}
      <rect className="print-fade" width="900" height="540" fill="url(#print-paper)" />
    </svg>
  )
}
