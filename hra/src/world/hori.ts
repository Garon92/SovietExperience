// Co hoří otevřeným ohněm. Kde hráč takový plamen vidí, tam se u něj ohřeje a uvaří si.
const OHNE = new Set<string>(['barel', 'ohniste', 'polni_kuchyne', 'ohen_nabytek', 'kamna_plech', 'pec_ruska', 'kotel_kuchyn', 'ohniste_jurta']);
/** Místa u sudů, kde se teď opravdu hřeje. */
export const uOhnu = (E: { spots: { x: number; z: number; t: string }[]; props: { k: string; x: number; z: number; on?: boolean }[] }) => {
  const L = E.props.filter(hori);
  return E.spots.filter(s => s.t === 'barel' && L.some(p => Math.hypot(p.x - s.x, p.z - s.z) < 6));
};
export const jeOhen = (k: string) => OHNE.has(k);
export const hori = (p: { k: string; on?: boolean; off?: boolean; broken?: boolean }) => OHNE.has(p.k) && !!p.on && !p.off && !p.broken;
