import { HOME, JLOT, SLOT, HOTEL, type P } from '../world/layout';
export type VKind = 'cycle' | 'ct100' | 'moto' | 'scooter' | 'moped' | 'cart' | 'tuk' | 'tractor' | 'lorry' | 'car' | 'cab' | 'van' | 'bus' | 'hand' | 'bowser' | 'harvester';
export interface VDef {
  si: string; /** 1× මාදිලියේ උපරිමය */ kmh: number; /** පසුපසට */ rev: number; /** හැරීමේ අවම අරය */ R: number; kg: number; slots: number; acc: number; brk: number; wb: number; w: number; l: number; h: number; wheel: number;
  /** ලීටර් / කි.මී */ fuel: number; tank: number; price: number; rent: number; two?: boolean; big?: boolean; field?: boolean; seats: number; mass: number; snd: 'none' | 'bike' | 'diesel'; note: string;
}
/** ක්‍රීඩාවට තෝරාගත් අගයන්. සැබෑ වාහනවල තාක්ෂණික දත්ත නොවේ. */
export const VEH: Record<VKind, VDef> = {
  cycle: { si: 'පාපැදිය', kmh: 32, rev: 4, R: 1.6, kg: 25, slots: 1, acc: 1.9, brk: 3.2, wb: 1.05, w: 0.55, l: 1.7, h: 1.1, wheel: 0.33, fuel: 0, tank: 0, price: 2400, rent: 40, two: true, field: true, seats: 0, mass: 80, snd: 'none', note: 'පල්ලමේදී පැඩල් ඕනෙ නෑ. නියරේ තල්ලු කරගෙන යන්න පුළුවන්.' },
  ct100: { si: 'CT 100', kmh: 105, rev: 6, R: 2.5, kg: 30, slots: 2, acc: 4.9, brk: 5.4, wb: 1.24, w: 0.7, l: 1.95, h: 1.15, wheel: 0.3, fuel: 0.05, tank: 8, price: 0, rent: 0, two: true, seats: 1, mass: 170, snd: 'bike', note: 'ගියර් හතරයි. පුහුණු පාරේදී 10× වේගය බලන්න.' },
  moto: { si: 'යතුරුපැදිය', kmh: 75, rev: 6, R: 2.5, kg: 35, slots: 2, acc: 3.8, brk: 5.4, wb: 1.24, w: 0.7, l: 1.95, h: 1.15, wheel: 0.3, fuel: 0.05, tank: 8, price: 16000, rent: 120, two: true, seats: 1, mass: 175, snd: 'bike', note: 'තෙත් මඩේ හෙමින් හැරෙන්න.' },
  scooter: { si: 'ස්කූටරය', kmh: 68, rev: 6, R: 2.2, kg: 20, slots: 1, acc: 3, brk: 4.8, wb: 1.2, w: 0.66, l: 1.75, h: 1.12, wheel: 0.22, fuel: 0.05, tank: 5, price: 14000, rent: 100, two: true, seats: 1, mass: 160, snd: 'bike', note: 'ස්වයංක්‍රීය ගියර්. ආසනය යට ගබඩාවක්.' },
  moped: { si: 'තැපැල් මෝපෙඩ් රථය', kmh: 52, rev: 6, R: 2.2, kg: 25, slots: 2, acc: 2.4, brk: 4.2, wb: 1.15, w: 0.8, l: 1.75, h: 1.1, wheel: 0.26, fuel: 0.04, tank: 4, price: 9000, rent: 80, two: true, seats: 0, mass: 130, snd: 'bike', note: 'දෙපස මලු දෙකේ බර සමබර කරන්න.' },
  cart: { si: 'මී ගව කරත්තය', kmh: 6, rev: 3, R: 3.8, kg: 300, slots: 10, acc: 0.55, brk: 1.4, wb: 2.6, w: 1.6, l: 4.6, h: 1.6, wheel: 0.62, fuel: 0, tank: 0, price: 8500, rent: 150, field: true, seats: 1, mass: 620, snd: 'none', note: 'ගවයාට සෙවණයි විවේකයයි දෙන්න.' },
  tuk: { si: 'ත්‍රිරෝද රථය', kmh: 55, rev: 12, R: 3, kg: 180, slots: 6, acc: 2.4, brk: 4.2, wb: 1.95, w: 1.3, l: 2.6, h: 1.7, wheel: 0.24, fuel: 0.09, tank: 8, price: 28000, rent: 260, seats: 2, mass: 480, snd: 'bike', note: 'මගීන් දෙදෙනෙක් හෝ භාණ්ඩ. වංගුවල හෙමින්.' },
  tractor: { si: 'ට්‍රැක්ටරය සහ ට්‍රේලරය', kmh: 30, rev: 8, R: 5, kg: 900, slots: 24, acc: 1.3, brk: 3.4, wb: 2, w: 1.9, l: 3.4, h: 2.1, wheel: 0.42, fuel: 0.22, tank: 30, price: 54000, rent: 480, field: true, big: true, seats: 0, mass: 1900, snd: 'diesel', note: 'මඩේත් ඇදෙනවා.' },
  lorry: { si: 'කුඩා ලොරිය', kmh: 68, rev: 12, R: 7, kg: 2000, slots: 50, acc: 1.7, brk: 4, wb: 3.2, w: 2, l: 5.4, h: 2.6, wheel: 0.42, fuel: 0.25, tank: 50, price: 85000, rent: 750, big: true, seats: 1, mass: 2600, snd: 'diesel', note: 'නවතින්න දුර ඕනෙ. ප්‍රධාන පාරෙන් විතරයි.' },
  car: { si: 'කුඩා මෝටර් රථය', kmh: 95, rev: 15, R: 4.6, kg: 90, slots: 4, acc: 2.8, brk: 5, wb: 2.3, w: 1.55, l: 3.6, h: 1.5, wheel: 0.29, fuel: 0.08, tank: 28, price: 62000, rent: 380, seats: 3, mass: 850, snd: 'bike', note: 'මගීන් තුන්දෙනෙකුට ඉඩ.' },
  cab: { si: 'ඩබල් කැබ් රථය', kmh: 85, rev: 15, R: 5.6, kg: 550, slots: 14, acc: 2.4, brk: 4.6, wb: 3, w: 1.8, l: 5, h: 1.8, wheel: 0.37, fuel: 0.13, tank: 50, price: 78000, rent: 570, big: true, seats: 4, mass: 1700, snd: 'diesel', note: 'රළු පාරට සුදුසුයි.' },
  van: { si: 'භාණ්ඩ වෑන් රථය', kmh: 76, rev: 12, R: 5, kg: 650, slots: 16, acc: 2.1, brk: 4.4, wb: 2.6, w: 1.75, l: 4.4, h: 2.1, wheel: 0.32, fuel: 0.12, tank: 45, price: 70000, rent: 420, big: true, seats: 1, mass: 1450, snd: 'diesel', note: 'වැස්සෙන් කෑම ආරක්ෂා වෙනවා.' },
  bus: { si: 'කුඩා බස් රථය', kmh: 62, rev: 10, R: 7.4, kg: 150, slots: 6, acc: 1.5, brk: 3.8, wb: 3.9, w: 2.1, l: 6.6, h: 2.7, wheel: 0.42, fuel: 0.26, tank: 60, price: 98000, rent: 800, big: true, seats: 20, mass: 3400, snd: 'diesel', note: 'නැවතුමේ දොර ඇර වහන්න.' },
  hand: { si: 'අත් ට්‍රැක්ටරය', kmh: 18, rev: 5, R: 3.2, kg: 280, slots: 9, acc: 1, brk: 2.6, wb: 2.2, w: 1.25, l: 3.6, h: 1.5, wheel: 0.34, fuel: 0.12, tank: 9, price: 26000, rent: 180, field: true, seats: 0, mass: 520, snd: 'diesel', note: 'මැද සන්ධියෙන් හැරෙනවා.' },
  bowser: { si: 'වතුර බවුසරය', kmh: 42, rev: 8, R: 7, kg: 1500, slots: 1, acc: 1.4, brk: 3.6, wb: 3.2, w: 2, l: 5.2, h: 2.4, wheel: 0.42, fuel: 0.27, tank: 50, price: 90000, rent: 700, big: true, seats: 1, mass: 2700, snd: 'diesel', note: 'අඩක් පිරුණු ටැංකියේ වතුර සෙලවෙනවා.' },
  harvester: { si: 'වී කපන යන්ත්‍රය', kmh: 16, rev: 5, R: 4.8, kg: 800, slots: 20, acc: 0.8, brk: 2.8, wb: 2.2, w: 2.5, l: 4.4, h: 2.7, wheel: 0.44, fuel: 0.4, tank: 60, price: 120000, rent: 950, field: true, big: true, seats: 0, mass: 2900, snd: 'diesel', note: 'වෙලට විතරයි. පාරේ හෙමින්.' },
};
export interface VSpec { id: string; kind: VKind; col: string; at: P; yaw: number; /** home: පවුලේ. නැත්නම් අයිතිකරුගේ නම */ owner: string; npc?: string; rent?: boolean }
const J = (x: number, z: number): P => [JLOT[0] + x, JLOT[1] + z], S = (x: number, z: number): P => [SLOT[0] + x, SLOT[1] + z];
/** ලෝකයේ ස්ථිර වාහන. අංක වෙනස් නොවේ. */
export const FLEET: VSpec[] = [
  { id: 'HOME_CYCLE', kind: 'cycle', col: '#2f7d4a', at: [HOME[0] - 5.95, HOME[1] + 5.3], yaw: 0.06, owner: 'home' },
  { id: 'HOME_CT100', kind: 'ct100', col: '#17181c', at: [HOME[0] + 7.7, HOME[1] + 4.4], yaw: 0.05, owner: 'home' },
  { id: 'DINESH_SCOOTER', kind: 'scooter', col: '#2f8fc0', at: [HOTEL[0] - 7.6, HOTEL[1] - 1.6], yaw: 2.4, owner: 'දිනේෂ්', npc: 'dinesh' },
  { id: 'HIRE_MOTO', kind: 'moto', col: '#a3271f', at: J(-7.5, -6), yaw: 0.6, owner: 'වැඩපොළ', npc: 'dinesh', rent: true },
  { id: 'HIRE_SCOOTER', kind: 'scooter', col: '#d9a21f', at: J(-5.6, -6), yaw: 0.6, owner: 'වැඩපොළ', npc: 'dinesh', rent: true },
  { id: 'HIRE_CYCLE', kind: 'cycle', col: '#a5402f', at: J(-9.2, -6), yaw: 0.6, owner: 'වැඩපොළ', npc: 'dinesh', rent: true },
  { id: 'POST_MOPED', kind: 'moped', col: '#c8402c', at: J(-3.8, -6), yaw: 0.6, owner: 'තැපැල් කාර්යාලය', rent: true },
  { id: 'HIRE_TUK', kind: 'tuk', col: '#2f7d3a', at: J(-1.4, -5.6), yaw: 0.6, owner: 'හන්දියේ රියැදුරු', rent: true },
  { id: 'HIRE_CAR', kind: 'car', col: '#e8e4da', at: J(2, -5), yaw: 0.6, owner: 'මාලිනී නැන්දාගේ මල්ලි', rent: true },
  { id: 'BAKERY_VAN', kind: 'van', col: '#f0d9a0', at: J(5.4, -4), yaw: 0.6, owner: 'බේකරිය', rent: true },
  { id: 'WIJE_LORRY', kind: 'lorry', col: '#2f5fa0', at: J(-8, 5), yaw: 1.7, owner: 'විජේ මුදලාලි', npc: 'wije', rent: true },
  { id: 'HIRE_BUS', kind: 'bus', col: '#b8322a', at: J(-7.4, 8.6), yaw: 1.7, owner: 'බස් සංගමය', rent: true },
  { id: 'SOMA_CART', kind: 'cart', col: '#8a5a34', at: [-163, 108], yaw: 0.9, owner: 'සෝමපාල මාමා', npc: 'somapala', rent: true },
  { id: 'SAM_TRACTOR', kind: 'tractor', col: '#b8322a', at: S(-8, -3), yaw: 0, owner: 'ගොවි සමිතිය', npc: 'renuka', rent: true },
  { id: 'SAM_HAND', kind: 'hand', col: '#d9731f', at: S(-4.6, -3), yaw: 0, owner: 'ගොවි සමිතිය', npc: 'renuka', rent: true },
  { id: 'SAM_CAB', kind: 'cab', col: '#5d6a4a', at: S(-0.8, -3), yaw: 0, owner: 'ගොවි සමිතිය', npc: 'renuka', rent: true },
  { id: 'SAM_BOWSER', kind: 'bowser', col: '#3a86a8', at: S(3.4, -3), yaw: 0, owner: 'ගොවි සමිතිය', npc: 'renuka', rent: true },
  { id: 'SAM_HARV', kind: 'harvester', col: '#d8b52f', at: S(8, -3), yaw: 0, owner: 'ගොවි සමිතිය', npc: 'renuka', rent: true },
];
export const FUEL_PRICE = 300, RENT_H = 6, HOME_FUEL = 1.5;
export const spec = (id: string) => FLEET.find((f) => f.id === id)!;

/** වේග මාදිලි. 10× තමයි පෙරනිමිය (09.12). */
export type SpeedK = 1 | 5 | 10; export const SPEEDS: SpeedK[] = [1, 5, 10]; export const DEF_K: SpeedK = 10;
export type KitId = 'rack' | 'lamps' | 'mud' | 'rcam' | 'sensor' | 'work' | 'align';
export const KIT: Record<KitId, { icon: string; si: string; price: number; note: string; fits: (k: VKind) => boolean }> = {
  rack: { icon: '🧺', si: 'බඩු රඳවනය', price: 600, note: 'දළ බර 20%ක් වැඩියෙන්, තව එක තැනක්', fits: () => true },
  lamps: { icon: '🔦', si: 'අමතර පහන්', price: 450, note: 'රෑට දෙගුණයක් දුරට පේනවා', fits: (k) => k !== 'cart' },
  mud: { icon: '🛞', si: 'මඩ ටයර්', price: 900, note: 'මඩේදී ලිස්සන්නේ අඩුවෙන්', fits: (k) => k !== 'cart' },
  rcam: { icon: '📺', si: 'පසු තිරය', price: 1200, note: 'ඉස්සරහට යද්දීත් පිටිපස්ස පේනවා', fits: (k) => k !== 'cart' && k !== 'cycle' },
  sensor: { icon: '📡', si: 'ආපසු සංවේදක', price: 700, note: 'පිටිපස්සේ දෙයක් ළං වෙද්දී හඬ දෙනවා', fits: (k) => k !== 'cart' },
  work: { icon: '💡', si: 'පසු වැඩ පහන්', price: 350, note: 'රෑට පස්සට ගනිද්දී එළිය', fits: (k) => k !== 'cart' && k !== 'cycle' },
  align: { icon: '📐', si: 'ට්‍රේලර් ආධාරකය', price: 800, note: 'පස්සට ගනිද්දී ට්‍රේලරය කෙළින් තියනවා', fits: (k) => k === 'tractor' || k === 'hand' },
};
/** රථයේ මුල සිට ඇති උපකරණ */
export const BASE_KIT: Partial<Record<VKind, KitId[]>> = { tuk: ['sensor'], lorry: ['rcam', 'work'], cab: ['mud', 'lamps'], van: ['sensor'], bus: ['rcam'], bowser: ['sensor'], harvester: ['work'] };
/** ඇමිණුම් ලක්ෂ්‍යය (රථයේ මැද සිට), දිග, පළල */
export const TRAIL: Partial<Record<VKind, { at: number; len: number; w: number }>> = { tractor: { at: -1.95, len: 2.9, w: 1.7 }, hand: { at: 0.35, len: 1.9, w: 1.15 } };
