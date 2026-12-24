import type { Mount } from '@shop/contracts';
import type { ReactNode } from 'react';
import { mountLabels } from '@/features/catalog/labels';
import { aboutMounts } from '../mounts';

export const mountColours = {
  case: '#8fa1b7',
  plate: '#17233a',
  board: '#2f7d5b',
  soft: '#f2b233',
  metal: '#cf3820',
};
const TOP = '#a9b8ca';
const { case: BOTTOM, plate: PLATE, board: BOARD, soft: SOFT } = mountColours;
const METAL = mountColours.metal;

const [WIDTH, HEIGHT] = [360, 148];
const switches = [100, 140, 180, 220, 260];

/** How one end of the plate is held. The other end is its mirror image. */
interface End {
  /** Where the plate and the circuit board end on the left. */
  plate: number;
  board: number;
  /** Stands still, behind what moves and in front of it. */
  behind?: ReactNode;
  front?: ReactNode;
  /** Moves with the plate. */
  moves?: ReactNode;
  /** The halves of the case. One is enough if nothing has to come between. */
  top?: string;
  bottom: string;
}

const screw = (x: number, from: number, to: number) => (
  <path
    d={`M${x} ${from}V${to}m-6 0h12`}
    fill="none"
    stroke={METAL}
    strokeWidth="4.5"
  />
);
const pad = (x: number, y: number, width: number, height: number) => (
  <rect {...{ x, y, width, height }} rx="2.5" fill={SOFT} />
);

const ends: Record<Mount, End> = {
  'integrated-plate': {
    plate: 60,
    board: 70,
    top: 'M12 40q0-14 14-14h48v14H70v22h110v6H12z',
    bottom: 'M12 71h26v43h142v18H30q-18 0-18-18z',
  },
  tray: {
    ...{ plate: 72, board: 72 },
    bottom: 'M12 40q0-14 14-14h26v88h128v18H30q-18 0-18-18z',
    behind: <path d="M112 89h16v26h-16z" fill={BOTTOM} />,
    front: screw(120, 104, 80),
  },
  top: {
    ...{ plate: 40, board: 72 },
    top: 'M12 40q0-14 14-14h48v14H70v21H12z',
    bottom: 'M12 65h16v49h152v18H30q-18 0-18-18z',
    front: screw(54, 46, 78),
  },
  sandwich: {
    ...{ plate: 20, board: 72 },
    top: 'M12 40q0-14 14-14h48v14H66v21H12z',
    bottom: 'M12 69h46v45h122v18H30q-18 0-18-18z',
    front: screw(38, 40, 100),
  },
  bottom: {
    ...{ plate: 40, board: 78 },
    top: 'M12 40q0-14 14-14h48v14H34v22H12z',
    bottom: 'M12 66h16v3h40v45h112v18H30q-18 0-18-18z',
    front: screw(52, 88, 50),
  },
  'isolated-top': {
    ...{ plate: 42, board: 76 },
    top: 'M12 40q0-14 14-14h48v14H70v13H12z',
    bottom: 'M12 57h16v57h152v18H30q-18 0-18-18z',
    moves: pad(38, 54.5, 32, 21),
    front: screw(54, 44, 83),
  },
  gasket: {
    ...{ plate: 36, board: 76 },
    top: 'M12 40q0-14 14-14h48v14H66v11H30v11H12z',
    bottom: 'M12 66h18v11h36v37h114v18H30q-18 0-18-18z',
    front: (
      <>
        {pad(36, 51.5, 28, 9.5)}
        {pad(36, 67.5, 28, 9.5)}
      </>
    ),
  },
  'pcb-gasket': {
    ...{ plate: 78, board: 38 },
    top: 'M12 40q0-14 14-14h48v14H66v32H30v-2H12z',
    bottom: 'M12 74h18v26h36v14h114v18H30q-18 0-18-18z',
    front: (
      <>
        {pad(36, 72.5, 28, 9.5)}
        {pad(36, 89.5, 28, 10)}
      </>
    ),
  },
  'leaf-spring': {
    ...{ plate: 44, board: 78 },
    top: 'M12 40q0-14 14-14h48v14H70v8H28v18H12z',
    behind: (
      <path
        d="M28 96h12q26 0 26-14t-14-14"
        fill="none"
        stroke={METAL}
        strokeWidth="4.5"
      />
    ),
    bottom: 'M12 70h16v44h152v18H30q-18 0-18-18z',
  },
  'o-ring': {
    ...{ plate: 62, board: 62 },
    bottom: 'M12 40q0-14 14-14h26v88h128v18H30q-18 0-18-18z',
    moves: <circle cx="62" cy="75.5" r="9.5" fill={SOFT} />,
  },
  spring: {
    ...{ plate: 40, board: 78 },
    top: 'M12 40q0-14 14-14h48v14H70v8H28v18H12z',
    bottom: 'M12 70h16v32h40v12h112v18H30q-18 0-18-18z',
    behind: (
      <path
        d="M42 100l24-4-24-6 24-5-24-6 24-5-24-4"
        fill="none"
        stroke={METAL}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    ),
  },
};

/** Cut through a keyboard from front to back, with the edges drawn larger. */
export function MountDrawing({
  mount,
  isTyping,
  className,
}: {
  mount: Mount;
  /** Lets the plate go down as far as it does in this mount. */
  isTyping?: boolean;
  className?: string;
}) {
  const end = ends[mount];
  const both = (part: ReactNode) => (
    <>
      {part}
      <g transform={`matrix(-1 0 0 1 ${WIDTH} 0)`}>{part}</g>
    </>
  );
  const bar = (from: number, y: number, height: number, fill: string) => (
    <rect {...{ x: from, y, height, fill }} width={WIDTH - 2 * from} rx="1" />
  );

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`${mountLabels[mount]}, cut through from front to back`}
      className={className}
    >
      {both(
        <>
          <path d={end.bottom} fill={BOTTOM} />
          {end.behind}
        </>,
      )}
      <g
        className={isTyping ? 'mount-typing' : undefined}
        style={{ '--give': `${aboutMounts[mount].give}px` } as object}
      >
        {both(end.moves)}
        {bar(end.board, 83, 5.5, BOARD)}
        {mount !== 'integrated-plate' && bar(end.plate, 62, 5, PLATE)}
        {switches.map((x) => (
          <g key={x}>
            <path
              d={`M${x - 12} 62v-15q0-3 3-3h18q3 0 3 3v15zm2 5h20v16h-20z`}
              fill="#dfe6ee"
            />
            <path
              d={`M${x - 18} 42l4-22q1-4 5-4h18q4 0 5 4l4 22z`}
              fill="#fff"
              stroke="#17233a"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </g>
      {both(
        <>
          {end.top && <path d={end.top} fill={TOP} />}
          {end.front}
        </>,
      )}
    </svg>
  );
}
