export type ItemId =
  | 'udalla' | 'bottle' | 'torch' | 'paddySeed' | 'rice' | 'dhal' | 'coconut' | 'homeMeal' | 'riceDhal' | 'fishBun' | 'waterBottle' | 'biscuit'
  | 'seedBean' | 'seedOkra' | 'seedGourd' | 'seedBrinjal' | 'seedChilli' | 'compost'
  | 'bean' | 'okra' | 'gourd' | 'brinjal' | 'chilli' | 'cashew' | 'kottu' | 'tea';
export interface ItemDef {
  si: string; icon: string; kg: number; price: number; kind: 'tool' | 'food' | 'seed' | 'crop' | 'stuff';
  desc: string; /** ක්‍රීඩා ලකුණු. සැබෑ පෝෂණ අගයන් නොවේ. */ sat?: number; protein?: number; water?: number; keepDays?: number; stock?: number;
}
export const ITEMS: Record<ItemId, ItemDef> = {
  udalla: { si: 'උදැල්ල', icon: '⛏️', kg: 1.6, price: 0, kind: 'tool', desc: 'පරණ වුණත් තලේ තාම හොඳයි.' },
  bottle: { si: 'වතුර බෝතලය', icon: '🫙', kg: 0.4, price: 0, kind: 'tool', desc: 'ළිඳෙන් පුරවාගන්න. වාර හතරක් බොන්න පුළුවන්.' },
  torch: { si: 'විදුලි පන්දම', icon: '🔦', kg: 0.3, price: 0, kind: 'tool', desc: 'රෑට පාර බලාගන්න.' },
  paddySeed: { si: 'බිත්තර වී මල්ල', icon: '🌾', kg: 3, price: 0, kind: 'stuff', desc: 'ඊළඟ වගා වාරයට ආච්චි පරිස්සම් කරපු බිත්තර වී.' },
  rice: { si: 'සහල්', icon: '🍚', kg: 1, price: 120, kind: 'stuff', desc: 'ගෙදර උයන්න.', stock: 20 },
  dhal: { si: 'පරිප්පු', icon: '🥣', kg: 0.5, price: 90, kind: 'stuff', desc: 'බත් එක්ක උයන්න.', stock: 16 },
  coconut: { si: 'පොල් ගෙඩිය', icon: '🥥', kg: 0.7, price: 80, kind: 'stuff', desc: 'හොද්දට කිරි මිරිකන්න.', stock: 14 },
  homeMeal: { si: 'ආච්චිගේ බත් මුල', icon: '🍛', kg: 0.4, price: 0, kind: 'food', desc: 'කෙසෙල් කොළේ ඔතපු බත් එකක්.', sat: 48, protein: 12, water: 4, keepDays: 3 },
  riceDhal: { si: 'බත් සහ පරිප්පු', icon: '🍛', kg: 0.4, price: 0, kind: 'food', desc: 'ගෙදර උයපු උණු බත් එක.', sat: 50, protein: 14, water: 5, keepDays: 1 },
  fishBun: { si: 'මාළු පාන්', icon: '🥯', kg: 0.15, price: 120, kind: 'food', desc: 'උදේම පෝරණුවෙන් ගෙනා එකක්.', sat: 20, protein: 6, keepDays: 2, stock: 10 },
  biscuit: { si: 'බිස්කට් පැකට්ටුව', icon: '🍪', kg: 0.1, price: 70, kind: 'food', desc: 'කුඹුරට යන ගමන් කන්න.', sat: 12, protein: 1, keepDays: 20, stock: 15 },
  waterBottle: { si: 'පිරිසිදු වතුර බෝතලයක්', icon: '💧', kg: 0.5, price: 80, kind: 'food', desc: 'පිපාසයට.', water: 45, sat: 0, keepDays: 40, stock: 12 },
  seedBean: { si: 'බෝංචි බීජ', icon: '🌱', kg: 0.05, price: 110, kind: 'seed', desc: 'දින 5යි. නැවත දෙවරක් නෙළන්න පුළුවන්.', stock: 6 },
  seedOkra: { si: 'බණ්ඩක්කා බීජ', icon: '🌱', kg: 0.05, price: 60, kind: 'seed', desc: 'දින 4යි. වාර තුනක් නෙළන්න පුළුවන්.', stock: 8 },
  seedGourd: { si: 'පතෝල බීජ', icon: '🌱', kg: 0.05, price: 180, kind: 'seed', desc: 'දින 7යි. මැස්සක් ඕනෙ.', stock: 4 },
  seedBrinjal: { si: 'වම්බටු බීජ', icon: '🌱', kg: 0.05, price: 100, kind: 'seed', desc: 'දින 6යි. වාර තුනක් නෙළන්න පුළුවන්.', stock: 6 },
  seedChilli: { si: 'මිරිස් බීජ', icon: '🌱', kg: 0.05, price: 120, kind: 'seed', desc: 'දින 6යි. වතුර වැඩි වුණොත් අකමැතියි.', stock: 6 },
  compost: { si: 'කොම්පෝස්ට් පොහොර', icon: '🪴', kg: 1, price: 90, kind: 'stuff', desc: 'පාත්තියක පෝෂණය ඉහළ දමයි.', stock: 10 },
  bean: { si: 'බෝංචි', icon: '🫛', kg: 0.1, price: 125, kind: 'crop', desc: 'අලුත නෙළපු බෝංචි.', keepDays: 5 },
  okra: { si: 'බණ්ඩක්කා', icon: '🫛', kg: 0.1, price: 104, kind: 'crop', desc: 'ළපටි බණ්ඩක්කා.', keepDays: 5 },
  gourd: { si: 'පතෝල', icon: '🥒', kg: 0.4, price: 320, kind: 'crop', desc: 'දිග පතෝල.', keepDays: 5 },
  brinjal: { si: 'වම්බටු', icon: '🍆', kg: 0.2, price: 132, kind: 'crop', desc: 'දිළිසෙන වම්බටු.', keepDays: 6 },
  chilli: { si: 'අමු මිරිස්', icon: '🌶️', kg: 0.05, price: 140, kind: 'crop', desc: 'හොඳට සැරයි.', keepDays: 7 },
  kottu: { si: 'කොත්තු', icon: '🍲', kg: 0.4, price: 220, kind: 'food', desc: 'තලේ උඩින්ම දුන්න උණු කොත්තු එකක්.', sat: 55, protein: 18, keepDays: 1 },
  tea: { si: 'කිරි තේ', icon: '🍵', kg: 0.2, price: 50, kind: 'food', desc: 'නානාගේ උණු තේ එකක්.', sat: 6, water: 14, keepDays: 1 },
  cashew: { si: 'කජු පුහුලම්', icon: '🥭', kg: 0.1, price: 40, kind: 'food', desc: 'ගෙදර කජු ගසෙන් කැඩූ එකක්.', sat: 6, water: 6, keepDays: 2 },
};
export const SHOP_LIST: ItemId[] = ['seedOkra', 'seedBean', 'seedBrinjal', 'seedChilli', 'seedGourd', 'compost', 'rice', 'dhal', 'coconut', 'fishBun', 'biscuit', 'waterBottle'];
export const SELLABLE: ItemId[] = ['bean', 'okra', 'gourd', 'brinjal', 'chilli', 'rice', 'dhal', 'coconut'];
