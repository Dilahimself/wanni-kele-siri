import type { ItemId } from '../data/items';
import { SHOP_LIST, ITEMS } from '../data/items';
import type { CropId } from '../data/crops';
import { rollDayWeather } from '../systems/weather';

import { newTreasures, type Treasures } from '../systems/treasure';
import { ensureFleet, newRoad, type RoadState } from '../systems/road';
export const SAVE_VERSION = 4;
export interface Slot { id: ItemId; qty: number; /** නරක් වන මුළු පැය ගණන */ exp?: number }
export interface Bed {
  id: number; tilled: boolean; crop: CropId | null; ageH: number; moisture: number; nutrition: number; weeds: number; damage: number;
  lastWatered: number; harvestsLeft: number; careSum: number; careN: number; dryH: number; wetH: number;
}
export type MissionStatus = 'locked' | 'available' | 'accepted' | 'done' | 'rewarded';
export interface Look { kind: 'boy' | 'girl'; name: string; skin: number; outfit: number; hair: number }
export interface GameState {
  v: number; seed: number; rng: number; /** ක්‍රීඩාව ඇරඹූ දා මධ්‍යම රාත්‍රියේ සිට ගත වූ මිනිත්තු */ minutes: number;
  weather: { now: number; slots: number[]; next: number[]; dryDays: number; wet: number };
  tank: { store: number; spilled: number };
  look: Look; pos: { x: number; z: number; yaw: number };
  needs: { health: number; stamina: number; food: number; water: number; rest: number; protein: number; starveH: number };
  money: number; bag: Slot[]; bottle: number; bucket: number; torchOn: boolean; shoes: boolean;
  beds: Bed[]; field: { cleared: boolean; water: number };
  shop: { mult: Partial<Record<ItemId, number>>; stock: Partial<Record<ItemId, number>>; nextRestock: number };
  trust: Record<string, number>; talked: Record<string, number>;
  missions: Record<string, { st: MissionStatus; done: string[] }>;
  clues: string[]; flags: Record<string, boolean>; txDone: string[]; ledger: { day: number; text: string }[];
  /** දැනට දිශාව පෙන්වන මෙහෙයුම */ track: string; voice: 'p1' | 'p2'; txs: Txn[]; loan: Loan | null; loans: number; /** මාලිනීගේ ණය පොත */ tab: { owe: number; due: number }; ending: Ending | null; /** හවුල් අස්වැන්නේ ඊළඟ සැපයුම් දිනය */ supply: { due: number; missed: boolean };
  /** වාහන, කුලිය, ඉල්ලාගැනීම් සහ සිද්ධි */ road: RoadState;
  /** සීයාගේ රහස් දහය */ tr: Treasures; /** ක්‍රීඩකයා සිතියමේ තෝරාගත් ඉලක්කය */ way: { x: number; z: number; si: string } | null;
  stats: { harvested: number; sold: number; earned: number; cashewDay: number };
}
/** සමිතියේ වගා ණය. පොලිය මුලට එක් වරක් පමණි. */
export interface Loan { kind: 'samithi' | 'red'; principal: number; interest: number; due: number; at: number; ext: boolean; /** රතු පොත: ඉතිරි වාරික දින */ plan?: number[] }
export interface Txn { at: number; who: string; what: string; amt: number; bal: number }
export type Ending = 'bissa' | 'havul' | 'secret';
export const START_MIN = 5 * 60 + 40;
export const hourOf = (s: GameState) => (s.minutes / 60) % 24;
export const dayOf = (s: GameState) => Math.floor(s.minutes / 1440) + 1;
export const totalHours = (s: GameState) => Math.floor(s.minutes / 60);
export const seasonOf = (day: number): 'maha' | 'yala' => ((day - 1) % 48 < 24 ? 'maha' : 'yala');
export const clamp = (v: number, a = 0, b = 100) => Math.min(b, Math.max(a, v));

export const emptyBed = (id: number): Bed => ({
  id, tilled: false, crop: null, ageH: 0, moisture: 26, nutrition: 80, weeds: 12, damage: 0, lastWatered: -1, harvestsLeft: 0, careSum: 0, careN: 0, dryH: 0, wetH: 0,
});
export function newGame(seed = 20261, look: Partial<Look> = {}): GameState {
  const s: GameState = {
    v: SAVE_VERSION, seed, rng: seed >>> 0, minutes: START_MIN,
    weather: { now: 0, slots: [0, 0, 0, 1], next: [0, 0, 0, 0], dryDays: 6, wet: 0.15 },
    tank: { store: 420, spilled: 0 },
    look: { kind: 'boy', name: 'සඳුන්', skin: 1, outfit: 0, hair: 0, ...look }, pos: { x: -110.2, z: 102.4, yaw: Math.PI },
    needs: { health: 100, stamina: 100, food: 72, water: 70, rest: 100, protein: 40, starveH: 0 },
    money: 2500, bottle: 1, bucket: 0, torchOn: false, shoes: false,
    bag: [{ id: 'bottle', qty: 1 }, { id: 'torch', qty: 1 }, { id: 'paddySeed', qty: 1 }, { id: 'homeMeal', qty: 4, exp: 24 * 4 }],
    beds: Array.from({ length: 6 }, (_, i) => emptyBed(i + 1)),
    field: { cleared: false, water: 0 },
    shop: { mult: {}, stock: Object.fromEntries(SHOP_LIST.map((i) => [i, ITEMS[i].stock ?? 10])), nextRestock: 4 },
    trust: { achchi: 60, malini: 35, ruwan: 35, somapala: 35, tharaka: 35, wije: 35, weda: 35, doctor: 35, nana: 35, jayasena: 35, niluka: 35, renuka: 35, dinesh: 35, sumana: 35 }, talked: {},
    missions: { m01: { st: 'accepted', done: [] }, ...Object.fromEntries(['m02', 'm02b', 'm03', 'm04', 'm05', 'm06', 'm07', 'm08', 'm09', 'm10', 'm11', 'm12', 'm13', 'm14', 'm15'].map((m) => [m, { st: 'locked' as MissionStatus, done: [] as string[] }])) },
    track: '', voice: look.kind === 'girl' ? 'p2' : 'p1', txs: [], loan: null, loans: 0, tab: { owe: 0, due: 0 }, ending: null, supply: { due: 0, missed: false }, road: newRoad(), tr: newTreasures(), way: null, clues: [], flags: {}, txDone: [], ledger: [], stats: { harvested: 0, sold: 0, earned: 0, cashewDay: 0 },
  };
  s.weather.next = rollDayWeather(s, 2);
  return ensureFleet(s);
}
