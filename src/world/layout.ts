/** ගමේ සැලැස්ම. x නැගෙනහිරට, z දකුණට. මීටරවලින්. */
export type P = [number, number];
export const HALF = 600;
export const HOME: P = [-110, 104];
export const SHOP: P = [-19, -21];
export const BANYAN: P = [13, -22];
export const TANK = { x: -130, z: -300, rx: 135, rz: 90 };
export const SLUICE: P = [-130, -203.6];
export const DOCK: P = [-62, -231];
export const TEMPLE: P = [270, -110];
export const ROCK: P = [430, -410];
export const PELA: P = [118, 92];
export const WELL: P = [-125.5, 117.5];
export const VAKKADA: P = [-219, 48];
export const FISH: P = [-227.6, 50.8];
export const SAMITHI: P = [-262, 10];
/** නානාගේ හෝටලය, මුරපොළ, පරණ පැල් මඩුව සහ කතාවේ ලකුණු ඇති තැන් */
export const HOTEL: P = [28, 15]; export const HOTEL_ROT = -2.2;
export const POLICE: P = [30, 64];
export const MADUWA: P = [384, -374]; export const MADUWA_ROT = 0.55;
export const PILLAR: P = [244, -98];
/** හන්දියේ වැඩපොළ අංගනය, සමිතියේ යන්ත්‍ර අංගනය, පිට්ටනිය, කමත, පරණ මෝල */
export const JLOT: P = [-41, 12]; export const SLOT: P = [-168, -4]; export const GROUND: P = [-14, 48];
export const MARKET: P = [32, -40]; export const SCHOOL: P = [106, 253]; export const KITE: P = [-70, -90]; export const HOP: P = [-72, 50];
export const PUMP: P = [-34, 15]; export const BUSSTOP: P = [15, 1.5];
/** කිලෝමීටර් 1.6ක ධාවන වටය. පළමු කොටස මීටර් 350ක කෙළින් පාරක්. */
export const TRACK: P[] = [[-462, -130], [-462, -20], [-462, 80], [-462, 180], [-462, 236], [-474, 270], [-506, 286], [-542, 272], [-562, 236], [-564, 170], [-549, 100], [-562, 30], [-564, -60], [-555, -150], [-565, -240], [-555, -330], [-562, -400], [-546, -444], [-512, -460], [-478, -444], [-463, -400], [-470, -320], [-462, -230], [-462, -130]];
export const START: P = [-462, 60]; export const KAMATHA: P = [-444, 62]; export const MILL: P = [-538, -186];
export const STAKES: P[] = [[-224.6, 59], [-224.6, 78], [-224.6, 104]];
export const STEPS: P = [-90, -226];
export const TREE_CLUE: P = [303, -221]; export const ROCK_CLUE: P = [320, -297]; export const REED_CLUE: P = [349, -337];
export const TAMARIND: P = [150, 128];
export const DIGS: P[] = [[-215.5, 92], [-215.5, 112], [-214.5, 131]];
/** දේශීය ලක්ෂ්‍යයක් ලෝකයට */
export const local = ([x, z]: P, rot: number, lx: number, lz: number): P => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
export const BEDS: P[] = [0, 1, 2].flatMap((r) => [[-96.4, 97 + r * 5], [-91.4, 97 + r * 5]] as P[]);
export const ROADS: { w: number; pts: P[]; id: string }[] = [
  { id: 'south', w: 5.6, pts: [[0, 0], [8, 40], [28, 95], [60, 150], [90, 250], [96, 400], [84, 640]] },
  { id: 'home', w: 3.2, pts: [[0, 0], [-34, 32], [-66, 74], [-84, 122], [-104, 127], [-126, 131], [-160, 124], [-190, 98], [-206, 76], [-214, 62]] },
  { id: 'bund', w: 4.4, pts: [[0, 0], [-22, -50], [-26, -110], [-20, -170], [-6, -222], [4, -262]] },
  { id: 'east', w: 5, pts: [[0, 0], [52, -14], [112, 6], [176, 2], [214, -44], [238, -86], [252, -92]] },
  { id: 'west', w: 4, pts: [[0, 0], [-60, -8], [-130, 6], [-208, 24], [-300, 22], [-430, 20], [-640, 40]] },
  { id: 'forest', w: 2.2, pts: [[214, -44], [236, -160], [300, -230], [330, -310], [392, -360]] },
  { id: 'north', w: 2.6, pts: [[4, -262], [30, -330], [70, -420], [60, -640]] },
  { id: 'lane', w: 2.6, pts: [[-26, -110], [-60, -118], [-92, -104], [-112, -70], [-104, -34], [-92, -3]] },
  { id: 'track', w: 6.6, pts: TRACK },
];
/** වැව් බැම්ම දිගේ ඇවිදින මාර්ගය */
export const BUND_PATH: P[] = Array.from({ length: 21 }, (_, i) => { const a = -0.12 + (i / 20) * (Math.PI + 0.24); return [TANK.x + Math.cos(a) * TANK.rx * 1.075, TANK.z + Math.sin(a) * TANK.rz * 1.085]; });
export const STREAM: P[] = [[150, -640], [118, -440], [92, -300], [74, -180], [58, -80], [56, -14], [66, 40], [52, 92], [22, 122], [-50, 178], [-150, 236], [-290, 300], [-450, 350], [-640, 420]];
export const CANAL: P[] = [[-130, -199], [-134, -160], [-160, -110], [-194, -60], [-207, 0], [-208, 50], [-206, 110], [-200, 170], [-214, 262]];
/** වක්කඩෙන් උඩ ලියැද්දට යන කාණුව */
export const DITCH: P[] = [[-208, 48], [-219, 48], [-228.5, 48.6]];

export interface Field { id: string; poly: P[]; kind: 'young' | 'green' | 'gold' | 'flood' | 'mud' | 'own'; y: number; cx: number; cz: number }
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function region(name: string, x0: number, z0: number, cols: number, rows: number, w: number, d: number, seed: number, skip: (c: number, r: number) => boolean, own?: [number, number]): Field[] {
  const corner = (c: number, r: number): P => {
    const e = c === 0 || r === 0 || c === cols || r === rows ? 0.25 : 1;
    return [x0 + c * w + (hash(c + seed, r) - 0.5) * w * 0.42 * e, z0 + r * d + (hash(c, r + seed) - 0.5) * d * 0.5 * e];
  };
  const out: Field[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (skip(c, r)) continue;
    const poly = [corner(c, r), corner(c + 1, r), corner(c + 1, r + 1), corner(c, r + 1)];
    const k = hash(c * 3.1 + seed, r * 7.7), isOwn = own && own[0] === c && own[1] === r;
    out.push({ id: `${name}${c}_${r}`, poly, kind: isOwn ? 'own' : k < 0.3 ? 'gold' : k < 0.58 ? 'green' : k < 0.82 ? 'young' : 'flood', y: 0, cx: poly.reduce((a, p) => a + p[0], 0) / 4, cz: poly.reduce((a, p) => a + p[1], 0) / 4 });
  }
  return out;
}
export const FIELDS: Field[] = [
  ...region('w', -430, 34, 7, 4, 29.7, 29, 3, (c) => c < 0, [6, 0]),
  ...region('n', -430, -74, 7, 3, 29.5, 28, 11, (c, r) => c > 4 && r === 2 && c < 6),
  ...region('e', 78, 22, 5, 4, 27, 25, 23, (c, r) => c === 0 && r === 0),
  ...region('m', 78, -110, 4, 4, 27, 25, 31, (c, r) => c === 3 && r > 1),
  ...region('s', -30, 66, 2, 1, 24, 28, 47, () => false),
].filter((f) => f.id !== 'n5_2');
export const OWN_FIELD = FIELDS.find((f) => f.kind === 'own')!;

export interface HouseSpec { x: number; z: number; rot: number; w: number; d: number; wall: string; roof: string; type?: 'hip' | 'gable' }
/** අලංකරණ ගෙවල්. මුල් ගෙදර සහ කඩය වෙනම. */
export const HOUSES: HouseSpec[] = [
  { x: -46, z: -66, rot: 0.5, w: 9, d: 6.5, wall: '#f1e7d3', roof: '#f07f48', type: 'gable' },
  { x: -88, z: -58, rot: -0.4, w: 8, d: 6, wall: '#efe3c8', roof: '#e07440', type: 'hip' },
  { x: -140, z: -46, rot: 0.9, w: 8, d: 6.4, wall: '#e6d3b0', roof: '#f58a52', type: 'gable' },
  { x: -72, z: -140, rot: 0.2, w: 7.4, d: 6, wall: '#f4ecdc', roof: '#ea7a44', type: 'hip' },
  { x: 24, z: -128, rot: -1.1, w: 8, d: 6, wall: '#e9d9bf', roof: '#de7040', type: 'gable' },
  { x: -58, z: 34, rot: 2.3, w: 7.6, d: 6, wall: '#dfe6d6', roof: '#f07f48', type: 'gable' },
  { x: -152, z: 92, rot: 0.2, w: 7.4, d: 6, wall: '#f0dfc0', roof: '#e67642', type: 'hip' },
  { x: 104, z: 190, rot: -1.3, w: 9, d: 6.5, wall: '#f3ead9', roof: '#f07f48', type: 'gable' },
  { x: 50, z: 214, rot: 1.4, w: 10, d: 7, wall: '#e4eef0', roof: '#e87844', type: 'hip' },
  { x: 118, z: 262, rot: -1.5, w: 14, d: 7, wall: '#f4ecd8', roof: '#f07f48', type: 'gable' },
  { x: 186, z: -128, rot: 0.6, w: 7.6, d: 6, wall: '#efe0c4', roof: '#e07440', type: 'gable' },
  { x: -262, z: 9, rot: 0, w: 10, d: 6, wall: '#f1e4c6', roof: '#ea7a44', type: 'hip' },
  { x: 40, z: 45, rot: -1.9, w: 7.4, d: 6, wall: '#f2e2c2', roof: '#f28450', type: 'hip' },
  { x: POLICE[0], z: POLICE[1], rot: -Math.PI / 2, w: 8, d: 5.6, wall: '#dfe9ee', roof: '#d8693c', type: 'gable' },
];
/** භූමිය සමතලා කරන තැන් [x,z,අරය] */
export const PADS: [number, number, number][] = [
  [HOME[0], HOME[1] + 2, 24], [0, -6, 22], [SHOP[0], SHOP[1], 10], [TEMPLE[0], TEMPLE[1], 27], [WELL[0], WELL[1], 6], [HOTEL[0], HOTEL[1], 10], [MADUWA[0], MADUWA[1], 9], [JLOT[0], JLOT[1], 13], [SLOT[0], SLOT[1], 14], [GROUND[0], GROUND[1], 13], [MARKET[0], MARKET[1], 11], [KAMATHA[0], KAMATHA[1], 10], [MILL[0], MILL[1], 9],
  ...HOUSES.map((h) => [h.x, h.z, 9] as [number, number, number]),
];
export const inPoly = (x: number, z: number, p: P[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const segDist = (x: number, z: number, a: P, b: P): [number, number] => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0; return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
/** Catmull-Rom සුමට වක්‍රය */
export function smooth(pts: P[], step = 4): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2, n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]); return out;
}
/** පාර සහ දිය මාර්ග කැපෙන තැන්වල පාලම් */
export interface Bridge { x: number; z: number; ang: number; w: number; len: number; big: boolean }
export function findBridges(): Bridge[] {
  const out: Bridge[] = [];
  for (const r of ROADS) for (const [ln, w] of [[STREAM, 13], [CANAL, 6.4]] as [P[], number][]) {
    const a = smooth(r.pts), b = smooth(ln);
    for (let i = 0; i < a.length - 1; i++) for (let j = 0; j < b.length - 1; j++) {
      const [x1, y1] = a[i], [x2, y2] = a[i + 1], [x3, y3] = b[j], [x4, y4] = b[j + 1], d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
      if (Math.abs(d) < 1e-9) continue;
      const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
      if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push({ x: x1 + (x2 - x1) * t, z: y1 + (y2 - y1) * t, ang: Math.atan2(x2 - x1, y2 - y1), w: w > 8 ? r.w + 0.8 : Math.max(2.6, r.w * 0.95), len: w, big: w > 8 });
    }
  }
  return out;
}

/** ගමෙන් පිටත කිලෝමීටර් 4ක හිස් පුහුණු පාර. ධාවන වටයේ මෙනුවෙන් යයි. */
export const STRIP = { x: 3000, z0: -2000, z1: 2000, half: 13, y: 6 }; export const onStrip = (x: number) => x > 1500;
