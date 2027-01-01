/** Kudy je na obraze doprava. Šikmo i shora je to pořád +x −z, z očí podle toho, kam se hráč dívá. */
export const vpravo = { x: 1, z: -1 };
/** Jak daleko vpravo je místo, které leží o `dx`, `dz` od hráče: odtamtud je ho slyšet. */
export const strana = (dx: number, dz: number) => dx * vpravo.x + dz * vpravo.z;
/** Hráč se dívá z očí tímhle směrem (0 = podél +z); bez čísla zase šikmo. */
export function koukaSe(yaw?: number) {
  vpravo.x = yaw === undefined ? 1 : -Math.cos(yaw) * Math.SQRT2;
  vpravo.z = yaw === undefined ? -1 : Math.sin(yaw) * Math.SQRT2;
}
const SIPKY = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
/** Šipka k místu o `dx`, `dz` od hráče tak, jak je na obraze; z očí je nahoru rovně před hráčem. */
export function sipka(dx: number, dz: number): string {
  const sikmo = vpravo.x === 1 && vpravo.z === -1,
    a = Math.atan2((dz * vpravo.x - dx * vpravo.z) * (sikmo ? 0.5 : 1), strana(dx, dz));
  return SIPKY[(Math.round((a / Math.PI) * 4) + 8) % 8];
}
