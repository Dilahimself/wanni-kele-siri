import type { ItemId } from './items';
export type CropId = 'bean' | 'okra' | 'gourd' | 'brinjal' | 'chilli';
export interface CropDef { si: string; seed: ItemId; out: ItemId; days: number; regrow: number; harvests: number; base: number; wet: [number, number]; support?: string }
export const CROPS: Record<CropId, CropDef> = {
  bean: { si: 'බෝංචි', seed: 'seedBean', out: 'bean', days: 5, regrow: 2, harvests: 3, base: 9, wet: [38, 80], support: 'ආධාරක' },
  okra: { si: 'බණ්ඩක්කා', seed: 'seedOkra', out: 'okra', days: 4, regrow: 2, harvests: 3, base: 10, wet: [30, 78] },
  gourd: { si: 'පතෝල', seed: 'seedGourd', out: 'gourd', days: 7, regrow: 3, harvests: 2, base: 6, wet: [40, 84], support: 'මැස්ස' },
  brinjal: { si: 'වම්බටු', seed: 'seedBrinjal', out: 'brinjal', days: 6, regrow: 2, harvests: 3, base: 9, wet: [35, 80] },
  chilli: { si: 'මිරිස්', seed: 'seedChilli', out: 'chilli', days: 6, regrow: 2, harvests: 3, base: 9, wet: [28, 68] },
};
export const cropFromSeed = (id: ItemId) => (Object.keys(CROPS) as CropId[]).find((c) => CROPS[c].seed === id);
