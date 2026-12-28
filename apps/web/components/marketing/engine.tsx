import { Pause, Play } from 'lucide-react';

// The planes use a 2:1 isometric projection. Separate the traces and hardware
// so only the moving layers and the packets need to animate.
const lid =
  'M-185 -10 L-20 -93 Q0 -103 20 -93 L185 -10 Q205 0 185 10 L20 93 Q0 103 -20 93 L-185 10 Q-205 0 -185 -10Z';
const edge =
  'M-195 0 Q-195 5 -185 10 L-20 93 Q0 103 20 93 L185 10 Q195 5 195 0 V32 Q195 37 185 42 L20 125 Q0 135 -20 125 L-185 42 Q-195 37 -195 32Z';
const seam = 'M-195 0 Q-195 5 -185 10 L-20 93 Q0 103 20 93 L185 10 Q195 5 195 0';
const wires = [
  'M-452 50l112 56h76l110 55',
  'M-450 85l185 93v34l189 95',
  'M-440 130l184 92v36l152 76',
  'M-430 414l128-64v-32l163-82',
  'M-390 426l114-57v-29l164-82',
  'M-265 490l84-42v-64l131-66',
  'M440 46 298 117v34l-160 80',
  'M420 20 270 95v44l-170 85',
  'M443 128l-126 63v28l-142 71',
  'M470 398 270 298v-36l-131-66',
  'M400 416 249 340h-74L92 299',
  'M375 450 219 372h-75l-110-55',
  'M-50 0l133 67v70',
  'M211 10l-61 31v54L12 164',
];
const ribs = Array.from({ length: 28 }, (_, i) => i * 4.6);
export function Engine({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'engine compact' : 'engine'}>
      {!compact && (
        <label className="motion-control icon-button">
          <input type="checkbox" className="sr-only" aria-label="Pause animation" />
          <Pause size={15} aria-hidden />
          <Play size={15} aria-hidden />
        </label>
      )}
      <svg viewBox="-340 0 680 510" aria-hidden="true" className="machine">
        <defs>
          <linearGradient id="alloy" x1="0" x2="1" y1=".1" y2=".8">
            <stop stopColor="#545a63" />
            <stop offset=".29" stopColor="#34383e" />
            <stop offset=".63" stopColor="#25292f" />
            <stop offset="1" stopColor="#17191e" />
          </linearGradient>
          <linearGradient id="polish">
            {[
              '#57585c',
              '#272a2f',
              '#17191d',
              '#25272c',
              '#36373a',
              '#65676c',
              '#292c30',
              '#07090c',
              '#14161a',
              '#0b0d0f',
              '#46494f',
            ].map((color, i) => (
              <stop
                key={i}
                offset={[0, 0.035, 0.28, 0.41, 0.47, 0.5, 0.53, 0.61, 0.85, 0.97, 1][i]}
                stopColor={color}
              />
            ))}
          </linearGradient>
          <linearGradient id="rim">
            {[
              '#c0c1c2',
              '#51565d',
              '#949699',
              '#6b6e74',
              '#eeeeea',
              '#63656b',
              '#35383b',
              '#a9adb2',
            ].map((color, i) => (
              <stop
                key={i}
                offset={[0, 0.08, 0.24, 0.38, 0.5, 0.61, 0.85, 1][i]}
                stopColor={color}
              />
            ))}
          </linearGradient>
          <linearGradient id="amber">
            {[
              '#ffe1bb',
              '#fa5919',
              '#e43a00',
              '#ff8950',
              '#ffda90',
              '#ff6418',
              '#af2603',
              '#ff5500',
              '#ffbb72',
            ].map((color, i) => (
              <stop
                key={i}
                offset={[0, 0.04, 0.28, 0.47, 0.5, 0.54, 0.78, 0.97, 1][i]}
                stopColor={color}
              />
            ))}
          </linearGradient>
          <linearGradient id="glass" x2=".3" y2="1">
            <stop stopColor="#e33300" />
            <stop offset=".55" stopColor="#ff5811" />
            <stop offset="1" stopColor="#ffad62" />
          </linearGradient>
          <pattern id="board" width="70" height="35" patternUnits="userSpaceOnUse">
            <path d="M0 0 70 35M0 35 70 0" fill="none" stroke="currentColor" strokeWidth=".65" />
          </pattern>
          <pattern id="etch" width="12" height="6" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r=".9" fill="#fff" opacity=".24" />
            <circle cx="9" r=".9" fill="#fff" opacity=".24" />
          </pattern>
          <pattern id="fibers" width="4" height="4" patternUnits="userSpaceOnUse">
            <path stroke="#ffd9b8" strokeWidth="1" opacity=".62" d="M1 0v4" />
          </pattern>
          <filter id="blur" x="-50%" y="-60%" width="200%" height="220%">
            <feGaussianBlur stdDeviation="13" />
          </filter>
          <g id="chassis">
            <path d={edge} fill="url(#polish)" stroke="#0b0c0d" />
            <path d={lid} fill="url(#alloy)" stroke="url(#rim)" strokeWidth="1.5" />
            <path
              d={seam}
              fill="none"
              stroke="#050609"
              strokeWidth="3"
              transform="translate(0,26)"
            />
            <path
              d={seam}
              fill="none"
              stroke="url(#rim)"
              strokeWidth=".75"
              opacity=".6"
              transform="translate(0,29)"
            />
            <g transform="matrix(1 -.5 0 1 40 93)" strokeWidth="2.4" strokeLinecap="round">
              {ribs.map((x) => (
                <path key={x} d={`M${x} 0v10`} stroke="#050507" />
              ))}
              {ribs.map((x) => (
                <path key={x} d={`M${x + 1.6} 0v10`} stroke="#65676b" strokeWidth=".65" />
              ))}
            </g>
            <g transform="matrix(1 .5 0 1 -164 29)">
              <rect width="56" height="13" rx="4" fill="#0c0e10" stroke="#44474a" />
              {[9, 21, 33, 45].map((x) => (
                <circle
                  className="led"
                  key={x}
                  cx={x}
                  cy="6.5"
                  r="2.6"
                  fill="#ff8248"
                  style={{ animationDelay: x * 40 + 'ms' }}
                />
              ))}
              <path d="M108 4h18m-18 5h18" stroke="#77787c" strokeWidth="1.6" />
            </g>
          </g>
        </defs>
        <g className="routes">
          <path d="M-530 -20h1060v560H-530z" fill="url(#board)" opacity=".17" />
          {wires.map((d, i) => (
            <g key={d} fill="none">
              <path d={d} stroke="currentColor" strokeWidth="1" opacity=".48" />
              <path
                d={d}
                className="packet"
                pathLength="100"
                stroke="var(--brand)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="6 94"
                style={{ animationDelay: -i * 1.37 + 's', animationDuration: 3 + (i % 4) + 's' }}
              />
            </g>
          ))}
          {[
            [-302, 318],
            [-264, 106],
            [-181, 384],
            [270, 95],
            [249, 340],
            [317, 219],
            [144, 372],
            [-256, 258],
          ].map(([x, y]) => (
            <circle
              key={x}
              cx={x}
              cy={y}
              r="4"
              fill="var(--canvas)"
              stroke="var(--brand)"
              strokeWidth="1.5"
            />
          ))}
        </g>
        <g transform="translate(0 328)">
          <path
            d={lid}
            fill="#000"
            opacity=".45"
            filter="url(#blur)"
            transform="translate(0 53) scale(1.06)"
          />
          <use href="#chassis" />
          <path
            d={lid}
            fill="url(#glass)"
            transform="scale(.89)"
            opacity=".7"
            filter="url(#blur)"
          />
          <path d={lid} fill="#1a1211" stroke="#ff6d2b" transform="scale(.91)" />
          <path d={lid} fill="url(#etch)" transform="scale(.88)" />
        </g>
        <g className="middle-plane">
          <g transform="translate(0 238)">
            <path d={edge} fill="#ff580b" filter="url(#blur)" opacity=".58" />
            <path d={edge} fill="url(#amber)" stroke="#ffb66f" strokeWidth="1.5" />
            <path d={edge} fill="url(#fibers)" />
            <path d={lid} fill="url(#glass)" stroke="#ffcb95" strokeWidth="2" />
            <path d={lid} fill="url(#board)" color="#ffe7c5" opacity=".8" />
            <path d={lid} transform="scale(.92)" fill="none" stroke="#ffe2b0" strokeWidth="1.4" />
            <path
              d={lid}
              transform="translate(0 -5) scale(.85)"
              fill="#711c00"
              opacity=".8"
              filter="url(#blur)"
            />
            {[5, 25, 30].map((y) => (
              <path
                key={y}
                d={seam}
                transform={`translate(0 ${y})`}
                fill="none"
                stroke="#ffe1b8"
                opacity=".7"
              />
            ))}
          </g>
        </g>
        <g className="top-plane">
          <g transform="translate(0 143)">
            <path
              d={lid}
              fill="#401400"
              opacity=".6"
              filter="url(#blur)"
              transform="translate(0 52) scale(.98)"
            />
            <use href="#chassis" />
            <path d={lid} fill="url(#etch)" transform="scale(.97)" opacity=".65" />
            <path d={lid} fill="none" stroke="url(#rim)" transform="scale(.92)" opacity=".72" />
            <path d={lid} fill="#191b1f" stroke="url(#rim)" transform="scale(.62)" />
            <path
              d={lid}
              fill="url(#alloy)"
              stroke="#070707"
              transform="translate(0 -3) scale(.59)"
            />
            <g fill="#ff793e" transform="translate(-56 -40) scale(3.1 2.1)">
              <path d="M3 8 18 1l15 7-15 7zM3 12l15 7 15-7v7l-15 7-15-7zM3 23l15 7 15-7v6l-15 7-15-7z" />
            </g>
            {[
              [0, -78],
              [0, 78],
              [-155, 0],
              [155, 0],
            ].map(([x, y]) => (
              <g key={x + ',' + y} transform={`translate(${x} ${y})`}>
                <ellipse rx="5" ry="2.8" fill="#101113" stroke="#777" />
                <path d="M-2 1 2 -1" stroke="#888" />
              </g>
            ))}
          </g>
        </g>
      </svg>
    </div>
  );
}
