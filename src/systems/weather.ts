import type { GameState } from '../core/state';
import { nextRandom } from '../core/rng';
export const WEATHER_SI = ['පැහැදිලි අහස', 'වලාකුළු', 'මඳ වැසි', 'තද වැසි'];
export const WEATHER_ICON = ['☀️', '⛅', '🌦️', '🌧️'];
/** දවසකට කාල කොටස් හතරයි: රෑ, උදේ, දවල්, හවස. */
export function rollDayWeather(s: Pick<GameState, 'rng' | 'weather'>, day: number): number[] {
  const p0 = (day - 1) % 48 < 24 ? 0.4 : 0.15;
  const out: number[] = [];
  let dry = s.weather.dryDays;
  for (let i = 0; i < 4; i++) {
    const p = Math.min(0.7, p0 + Math.max(0, dry - 4) * 0.02);
    const r = nextRandom(s), k = nextRandom(s);
    if (r < p) { out.push(k < 0.62 ? 2 : 3); dry = 0; } else out.push(k < 0.4 ? 1 : 0);
  }
  return out;
}
/** පැයකට එක් පියවරක් පමණක් මාරු වේ. හිරු සහ කුණාටුව අතර පනින්නේ නැත. */
export function stepWeather(s: GameState, hour: number) {
  const target = s.weather.slots[Math.floor(hour / 6)] ?? 0;
  s.weather.now += Math.sign(target - s.weather.now);
  const w = s.weather.now;
  s.weather.wet = Math.min(1, Math.max(0, s.weather.wet + (w === 3 ? 0.5 : w === 2 ? 0.3 : hour > 6 && hour < 18 ? -0.12 : -0.05)));
}
export const weatherLabel = (s: GameState) => (s.weather.now < 2 && s.weather.wet > 0.45 ? 'වැස්සෙන් පසු තෙත් බිම' : WEATHER_SI[s.weather.now]);
