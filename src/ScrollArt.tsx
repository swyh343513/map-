import { useSeason } from './Season'

export function Pavilion() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 54"
      className="pavilion"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle
        cx="43"
        cy="14"
        r="10"
        fill="var(--season-primary)"
        opacity=".52"
        stroke="none"
      />
      <path d="M3 33Q14 14 23 28T42 29Q49 19 61 32" opacity=".5" />
      <path d="M30 5v5Q23 17 14 15Q23 22 46 15Q37 16 30 10M23 19v4m14-5v5M30 18Q23 27 9 24Q22 32 51 24Q38 26 30 18M17 28v10m7-9v9m12-9v9m7-10v10M10 39Q28 36 51 39M3 43h35m6 0h15M20 47h28m-21 4h8M6 10q4 0 5 3q2-4 6-4" />
    </svg>
  )
}
const paths = {
  search: 'M15 15l6 6M17 10a7 7 0 1 1-14 0a7 7 0 0 1 14 0M6 10q0-3 3-4',
  account: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 20c0-9 16-9 16 0Z',
  frame:
    'M3 9V5h5l2-2h5l2 2h4v4M3 14v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  globe:
    'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 4q-7 8 0 16 7-8 0-16M3 11q-6 7 10 4t8-7',
  walk: 'M5 13C1 3 9 1 10 7l-1 6ZM6 16l4-1q1 7-4 1M14 10C12 4 17 0 20 5l-1 6ZM14 13l4 1q-4 6-4-1',
  top: 'M2 7l10-5 10 5-10 5ZM3 12l9 5 9-5M3 17l9 5 9-5',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  reset: 'M4 10a8 8 0 1 1 1 7M3 4v7l6-1M12 8l2 6-5 1Z',
  eye: 'M2 12Q12-2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  off: 'M3 3l18 18M4 10l-2 2q6 8 13 6M9 6q7-2 13 6l-3 3',
  full: 'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
  book: 'M12 7Q7 4 2 5v14q6-1 10 2 4-3 10-2V5q-6-1-10 2v14',
  lake: 'M2 12q3-3 7 0t7 0t6 0M3 17q4-3 7 0t7 0h4M7 8a5 5 0 0 1 10 0',
  garden: 'M12 20V9m0 7Q3 16 3 10q7 0 9 6m0-5q9 0 9-8-8 0-9 8',
  sports:
    'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3v18M6 5q7 7 0 14M18 5q-7 7 0 14',
  dorm: 'M3 20V5h18v15ZM7 9h2m6 0h2M7 13h2m6 0h2M10 20v-4h4v4',
  gate: 'M3 6h18M5 9h14M6 6v14m12-14v14M3 20h6m6 0h6',
  lab: 'M8 3h8M10 3v7L4 20h16l-6-10V3M8 14h8',
  shop: 'M5 11v9h14v-9M2 10l3-6h14l3 6q-3 4-7 0-3 4-6 0-4 4-7 0M10 20v-5h4v5',
  hall: 'M2 9l10-6 10 6ZM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
}
export function Ink({ kind }: { kind: keyof typeof paths }) {
  return (
    <svg
      className="ink"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[kind]} />
    </svg>
  )
}
export function PlaceMark({ name }: { name: string }) {
  return (
    <Ink
      kind={
        /图书/.test(name)
          ? 'book'
          : /食|商业|锦熙|购物/.test(name)
            ? 'shop'
            : /体育|球|田径|游泳/.test(name)
              ? 'sports'
              : /宿舍|生活区|住宅/.test(name)
                ? 'dorm'
                : /校门|入口|出入口/.test(name)
                  ? 'gate'
                  : /实验|科研|卫星/.test(name)
                    ? 'lab'
                    : /林|园林|花园|生物园|梅园|花木/.test(name)
                      ? 'garden'
                      : /湖|桥|阁/.test(name)
                        ? 'lake'
                        : 'hall'
      }
    />
  )
}

export function Bough({ cat = false }: { cat?: boolean }) {
  const { season } = useSeason()
  const spring = season === 'spring',
    winter = season === 'winter',
    autumn = season === 'autumn'
  return (
    <svg
      className={cat ? 'cat-sprig' : 'bough'}
      viewBox="0 0 180 114"
      aria-hidden="true"
      fill="none"
    >
      {cat && winter ? (
        <g fill="#b35944" stroke="#ffeaca" strokeWidth="2">
          <path d="M18 57Q42 74 74 56L70 68Q48 84 22 69Z" />
          <path d="M62 63l21 23-10 7-18-23Z" />
          <path d="M68 83l8-6m-5 10 8-6" />
        </g>
      ) : (
        <>
          {!cat && (
            <>
              <path
                d="M185 7Q120 10 106 28T52 56Q16 83 26 92T96 80Q161 70 185 7"
                fill="var(--season-primary)"
                opacity=".13"
              />
              <path
                d="M181 9Q139 15 99 46L22 73Q74 53 97 44L132 22Z"
                fill={winter ? '#7a6f59' : '#8c6851'}
              />
              <path
                d="M130 25Q118 48 97 74M72 55Q66 33 42 26M95 46Q76 51 53 84M152 17l-18 39"
                stroke="#886a51"
                strokeWidth="1.5"
              />
              {season === 'summer' && (
                <path
                  d="M5 91q25-4 69 1t85-1M35 99h78m-55 6h39"
                  stroke="#61afbb"
                  strokeWidth="1.6"
                />
              )}
            </>
          )}
          {(cat
            ? [
                [136, 52, 30],
                [159, 36, -15],
              ]
            : [
                [32, 69, -36],
                [58, 82, 33],
                [54, 32, -44],
                [78, 51, 2],
                [101, 73, 29],
                [108, 40, -62],
                [136, 55, -12],
                [145, 19, 72],
                [36, 27, 45],
              ]
          ).map(([x, y, a], i) => (
            <g
              key={i}
              transform={`translate(${x} ${y}) rotate(${a}) scale(${i % 3 === 0 ? 0.68 : 1})`}
              opacity={i % 2 ? 0.93 : 0.78}
            >
              {spring ? (
                <>
                  {[0, 72, 144, 216, 288].map((r) => (
                    <path
                      key={r}
                      transform={'rotate(' + r + ')'}
                      d="M0 0C-13-10-6-19 0-14C7-19 12-9 0 0"
                      fill={i % 2 ? '#ec91a2' : '#ffb6c0'}
                      stroke="#f6c4cb"
                    />
                  ))}
                  <circle r="3.5" fill="#b15354" />
                  <path d="M0 0l3-6M0 0l-5 2m5-2 5 4" stroke="#ffe3a8" />
                </>
              ) : winter ? (
                <>
                  {Array.from({ length: 16 }, (_, j) => (
                    <path
                      key={j}
                      d="M0 0Q7 12 1 26"
                      transform={`rotate(${j * 11 - 80})`}
                      stroke={j % 2 ? '#527e6f' : '#83a28c'}
                      strokeWidth="2"
                    />
                  ))}
                  <path d="M-20 5Q-8-9 9 0l11 6-16-2-9 4Z" fill="#fff" />{' '}
                </>
              ) : autumn ? (
                <>
                  <path
                    d="M0 0Q-27 12-18 20L-4 24 0 12 2 25Q32 24 18 10Z"
                    fill={i % 2 ? '#e7aa30' : '#e6c153'}
                  />
                  <path d="M0 0l-11 19m11-19 10 20" stroke="#fff1bc" />
                </>
              ) : (
                <>
                  <path
                    d="M0 0Q-24 18 3 33Q19 9 0 0"
                    fill={i % 2 ? '#438d83' : '#8fad61'}
                  />
                  <path d="M0 0Q3 20 3 29" stroke="#cce4a4" />
                </>
              )}
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
