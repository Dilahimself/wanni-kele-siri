/** චලන අගයන් (09.10) */
export const SPEED = { slow: 1.5, walk: 3.6, run: 8.5, fast: 11, crouch: 1.1, g: 18, jump: 1.6, leap: 6.5, boot: { walk: 5.5, run: 13, fast: 17, jump: 2.1, leap: 9 } };
/** වේගයෙන් යද්දී බිත්ති හරහා නොයන්න ගමන කුඩා කොටස්වලට කඩයි */
export function stepSplit(x0: number, z0: number, n: { x: number; z: number }, max: number, hit: (q: { x: number; z: number }) => void) { const dx = n.x - x0, dz = n.z - z0, k = Math.max(1, Math.ceil(Math.hypot(dx, dz) / max)), q = { x: x0, z: z0 }; for (let i = 0; i < k; i++) { q.x += dx / k; q.z += dz / k; hit(q); } n.x = q.x; n.z = q.z; }
