import { useId } from 'react';
const resorts = [
  {
    ice: '#ffddc5',
    layers: ['#c282a1', '#74539e', '#3b4182', '#212656', '#121c40'],
    sky: ['#5656a8', '#fa94a2', '#ffdeb3'],
  },
  {
    ice: '#f7fffc',
    layers: ['#71bcd4', '#3c89ac', '#12638b', '#103f69', '#082a49'],
    sky: ['#125f96', '#75d3eb', '#eafffc'],
  },
  {
    ice: '#e8d7fb',
    layers: ['#946db9', '#544692', '#333873', '#272559', '#1a1642'],
    sky: ['#172252', '#775baf', '#e3a5de'],
  },
];
export function Scene({ n }: { n: number }) {
  const uid = 'ridge' + useId().replaceAll(':', '');
  const { ice, layers: c, sky } = resorts[n];
  const sun = [288, 120, 254][n];
  const ridge = [150, 242, 108][n];
  return (
    <svg
      aria-hidden="true"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 390 330"
      width="100%"
    >
      <defs>
        <linearGradient id={uid + 's'} x2="0" y2="1">
          {sky.map((v, j) => (
            <stop key={j} offset={j * 0.29} stopColor={v} />
          ))}
        </linearGradient>
        <linearGradient id={uid + 'b'} x2="0" y2="1">
          <stop stopColor={c[4]} stopOpacity="0" />
          <stop offset="1" stopColor={c[4]} />
        </linearGradient>
        <path
          d="M0 -50L-4 -34L-1 -36L-7 -25L-3 -26L-10 -16L-4 -18L-12 -6L-5 -8L-13 0H13L5 -8L12 -6L4 -18L10 -16L3 -26L7 -25L1 -36L4 -34Z"
          id={uid + 't'}
        />
      </defs>
      <rect fill={'url(#' + uid + 's)'} height="330" width="390" />
      {n === 2 &&
        Array.from({ length: 60 }, (_, j) => (
          <circle
            cx={Math.sin(j * 48) * 190 + 195}
            cy={Math.sin(j * 32) * 80 + 80}
            fill="white"
            key={j}
            r={(j % 3) * 0.3 + 0.4}
          />
        ))}
      {[72, 48, 31].map((r, i) => (
        <circle
          cx={sun}
          cy="85"
          fill={n === 2 ? '#fff7ff' : '#fff6d9'}
          key={i}
          opacity={[0.08, 0.16, 1][i]}
          r={r}
        />
      ))}
      <g fill={ice} opacity=".55">
        <path d="M-10 69Q48 65 69 73L138 75L-10 77ZM176 100L251 95L274 97L330 91L380 96Z" />
        <path d="M301 64L380 59L406 62ZM-20 125L52 120L120 126Z" />
      </g>
      <path
        d="M0 146L35 115L81 162L122 128L162 148L204 134L249 147L309 112L362 140L390 120V330H0Z"
        fill={c[0]}
      />
      <g transform={'translate(' + ridge + ' 0)'}>
        <path
          d="M-320 243L-170 129L-118 155L-77 125L-56 122L-24 93L-16 95L0 77L13 82L32 107L50 113L80 151L103 146L152 117L195 144L236 136L320 190V330H-310Z"
          fill={c[1]}
        />
        <path
          d="M-126 174L-77 125L-56 122L-24 93L-16 95L0 77L13 82L32 107L50 113L80 151L55 134L70 155L31 121L35 138L18 114L33 169L9 134L2 111L-10 135L-5 102L-22 131L-25 119L-56 168L-42 128L-78 156L-59 132Z"
          fill={ice}
        />
        <path d="M0 77L13 82L32 107L50 113L65 132L25 107L34 123L8 90L15 110Z" fill={sky[1]} />
        <path
          d="M97 153L152 117L195 144L155 129L163 142L150 134L126 155L136 137ZM-11 149L-4 135L-2 145L8 159L-10 153L-24 169Z"
          fill={ice}
          opacity=".75"
        />
      </g>
      <path d="M0 166Q115 152 243 202L390 144V330H0Z" fill={c[2]} />
      <path d="M0 177Q113 162 234 204L390 176V278H0Z" fill={ice} />
      <path d="M0 185Q130 166 282 226L112 196L182 211L20 202Z" fill={c[0]} />
      {[0, 1].map((i) => (
        <g fill={c[i + 3]} key={i}>
          {Array.from({ length: 63 }, (_, j) => {
            const x = j * 6.5,
              h = 197 + i * 31 + Math.sin(j / 9 + i * 3) * 18 + Math.sin(j * 31) * 3;
            return (
              <use
                href={'#' + uid + 't'}
                key={j}
                transform={
                  'translate(' +
                  x +
                  ' ' +
                  h +
                  ') scale(' +
                  (0.26 + 0.14 * Math.cos(j * 21) + i * (Math.abs(x - 195) / 270 + 0.08)) +
                  ')'
                }
              />
            );
          })}
          <path
            d={
              'M0 330 ' +
              Array.from(
                { length: 63 },
                (_, j) => 'L' + j * 6.5 + ' ' + (192 + i * 31 + Math.sin(j / 9 + i * 3) * 18),
              ).join(' ') +
              'V330Z'
            }
          />
        </g>
      ))}
      {n === 0 && (
        <g stroke="#362a54" strokeWidth="2">
          <path d="M0 20L390 150" />
          {[72, 228].map((x, i) => (
            <g
              key={x}
              transform={'translate(' + x + ' ' + (20 + x / 3) + ') scale(' + (i ? 0.8 : 1) + ')'}
            >
              <path d="M0 0V15M-6 -2L6 2" />
              <rect fill="#ed625b" height="24" rx="7" width="30" x="-15" y="14" />
              <path d="M-12 19H12V28H-12Z" fill="#f9d4bc" />
              <path d="M0 19V28" />
            </g>
          ))}
        </g>
      )}
      <rect fill={'url(#' + uid + 'b)'} height="170" width="390" y="160" />
    </svg>
  );
}

const trail =
  'M62 343 Q55 324 87 319 T123 292 C139 264 79 261 92 227 S145 218 168 207 C202 190 151 148 190 136 S232 187 259 183 Q305 178 317 133 C334 99 263 111 269 64';
export function Trail() {
  const id = useId().replaceAll(':', '');
  return (
    <svg
      aria-hidden="true"
      height="100%"
      preserveAspectRatio="none"
      viewBox="0 0 390 570"
      width="100%"
    >
      <defs>
        <linearGradient id={id} x2="1" y2="1">
          <stop stopColor="#b7ddce" />
          <stop offset=".5" stopColor="#e0edd5" />
          <stop offset="1" stopColor="#96c8bb" />
        </linearGradient>
        <path
          d="M0 -6 L-4 3 H4 Z M0 1 V6"
          fill="#518c77"
          id={id + 'f'}
          stroke="#518c77"
          strokeLinejoin="round"
          strokeWidth="1.2"
        />
      </defs>
      <rect fill={'url(#' + id + ')'} height="570" width="390" />
      <path
        d="M60 -8Q79 52 98 53C134 55 130 119 164 99S229 23 255 50S317 76 331 99S351 161 404 142V-8Z"
        fill="#faf6e8"
      />
      <path
        d="M30 -8Q44 63 94 68S111 140 160 122S228 41 246 65S292 82 312 116S340 196 404 179V-8Z"
        fill="#f3f0db"
        opacity=".65"
      />
      <path
        d="M-9 30C-5 81 80 84 63 135S-42 218 26 294S54 359 -8 430Z M145 520C120 404 213 364 250 344S226 273 302 254S379 238 390 172V570H120Z"
        fill="#82be9d"
        opacity=".52"
      />
      <g fill="none" stroke="#457e6b" strokeOpacity=".17" strokeWidth=".85">
        {Array.from({ length: 36 }, (_, n) => (
          <path
            d="M-8 -35 Q51 68 96 64 C149 65 102 153 170 117 S216 45 252 71S304 86 317 121 S324 191 403 178"
            key={n}
            transform={'translate(0 ' + (n * 13 - 151) + ')'}
          />
        ))}
      </g>
      <path
        d="M-12 155C83 136 41 276 152 255 S227 313 215 389S345 366 350 575"
        fill="none"
        stroke="#77c5db"
        strokeWidth="6"
      />
      <path
        d="M158 238 C185 242 200 273 226 273 S263 326 228 334 S151 303 168 292 S125 268 133 255 Q138 237 158 238"
        fill="#8dd3e4"
        stroke="#65b9d1"
      />
      {[
        [32, 90],
        [324, 299],
        [238, 385],
        [51, 244],
        [150, 338],
        [358, 227],
        [81, 146],
        [63, 42],
        [300, 241],
      ].map(([a, b]) => (
        <g key={a} opacity=".46">
          {[
            [0, 0],
            [-11, 10],
            [12, 9],
            [1, 17],
          ].map(([dx, dy]) => (
            <use href={'#' + id + 'f'} key={dx} x={a + dx} y={b + dy} />
          ))}
        </g>
      ))}
      <g fill="none" strokeLinecap="round">
        <path d="M-5 380L62 343L-6 275M122 575L62 343" stroke="white" strokeWidth="8" />
        <path d={trail} stroke="white" strokeWidth="9" />
        <path d={trail} stroke="var(--nkzw-accent-fill)" strokeWidth="5" />
      </g>
    </svg>
  );
}
