// Čísla věci v dílně: co umí teď, o kolik se změní a co přidá která úprava právě tomuhle kusu.
import { it, St } from '../core/state';
import { KRIT } from '../data/boj';
import { niciSe, UPR } from '../data/dilna';
import { akciNaRanu } from '../game/vystroj';
export const dvoj = (v: number, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toString().replace('.', ',');
/** Co které číslo znamená: bublina u řádku i u suroviny. */
export const VYZ: Record<string, string> = {
  rána: 'Kolik zdraví sebere jeden zásah.',
  'akcí na útok': 'Kolik akcí z tahu spolkne jeden útok. Míň je líp.',
  dostřel: 'Na kolik metrů dostřelíš.',
  přesnost: 'Přičítá se k šanci, že zasáhneš.',
  'kritická rána': `Šance na ránu ×${String(KRIT).replace('.', ',')}.`,
  zásobník: 'Kolik výstřelů dáš bez přebití.',
  'dávek bez přebití': 'Jeden útok spolkne víc nábojů. V závorce je, kolik se jich vejde do zásobníku.',
  'na ledu': 'V mrazu se na ulici při běhu klouže a pád stojí celý tah.',
  ochrana: 'O kolik je menší každá rána, kterou dostaneš.',
  teplo: 'O kolik stupňů větší zimu na sobě vydržíš.',
  nosnost: 'O kolik víc uneseš.',
  tichost: 'Čím víc, tím později si tě všimnou.',
  'proti záření': 'Kolik záření tahle věc zadrží.',
  hluk: 'Hlasitá rána přivolá další. Míň je líp.',
  'zásek v mrazu': 'Šance, že venku pod −18° zbraň místo výstřelu selže.',
  zásek: 'Přičítá se k šanci, že zbraň selže. Zanedbaná selhává sama od sebe.',
  krvácení: 'Šance, že zasažený bude krvácet.',
  váha: 'Co táhneš s sebou.',
  výdrž: 'Jak pomalu se věc ničí. 200 % vydrží dvakrát déle.'
};
export interface Cislo {
  n: string;
  /** jak je to teď */ x: string;
  /** o kolik se to změní */ dl: number;
  /** 1 = víc je líp, −1 = míň je líp */ dobre: number;
  /** jednotka u změny */ u: string;
}
/** Kolikrát se vystřelí, než dojde zásobník. */
export const davek = (d: { mag?: number; use?: number }) => Math.floor((d.mag || 0) / (d.use || 1));
/** Co věc umí a o kolik se to změní z `a` na `b`. */
export function cisla(a: any, b: any): Cislo[] {
  const R: Cislo[] = [],
    r1 = (v: number) => Math.round(v * 10) / 10,
    n = (v: any) => v || 0,
    ra = (k: string, x: string, dl: number, dobre: number, u = '') => R.push({ n: k, x, dl: r1(dl), dobre, u }),
    zm = (o: any) => Math.max(0, 8 - (o.mz ?? 5)) * 1.7;
  if (b.dmg) ra('rána', `${b.dmg[0]}–${b.dmg[1]}`, Math.round((b.dmg[0] + b.dmg[1] - a.dmg[0] - a.dmg[1]) / 2), 1);
  if (b.ap && b.slot) ra('akcí na útok', '' + akciNaRanu(b), akciNaRanu(b) - akciNaRanu(a), -1);
  if (b.rng > 2) ra('dostřel', b.rng + ' m', b.rng - a.rng, 1, ' m');
  if (b.dmg) {
    ra('přesnost', (n(b.hit) >= 0 ? '+' : '−') + Math.abs(n(b.hit)) + ' %', n(b.hit) - n(a.hit), 1, ' %');
    ra('kritická rána', n(b.crit) + ' %', n(b.crit) - n(a.crit), 1, ' %');
  }
  if (n(b.ef?.krvaci) || n(a.ef?.krvaci)) ra('krvácení', n(b.ef?.krvaci) + ' %', n(b.ef?.krvaci) - n(a.ef?.krvaci), 1, ' %');
  if (b.mag && (b.use || 1) > 1) ra('dávek bez přebití', `${davek(b)} (${b.mag} nábojů)`, davek(b) - davek(a), 1);
  else if (b.mag) ra('zásobník', '' + b.mag, b.mag - a.mag, 1);
  if (n(b.arm) || n(a.arm)) ra('ochrana', dvoj(n(b.arm), 1), n(b.arm) - n(a.arm), 1);
  if (n(b.heat) || n(a.heat)) ra('teplo', dvoj(n(b.heat), 1) + '°', n(b.heat) - n(a.heat), 1, '°');
  if (n(b.cap) || n(a.cap)) ra('nosnost', n(b.cap) + ' kg', n(b.cap) - n(a.cap), 1, ' kg');
  if (b.slot === 'nohy') ra('na ledu', b.led ? 'drží' : 'kloužou', 0, 1);
  if (n(b.quiet) || n(a.quiet)) ra('tichost', '' + n(b.quiet), n(b.quiet) - n(a.quiet), 1);
  if (n(b.ochr) || n(a.ochr)) ra('proti záření', n(b.ochr) + ' %', n(b.ochr) - n(a.ochr), 1, ' %');
  // tichý = dům neprobudí: střela do šesti, rána rukou do pěti
  if (b.dmg && b.noise) ra('hluk', b.noise <= (b.ammo ? 6 : 5) ? 'tichý' : b.noise < 12 ? 'střední' : 'velký', b.noise - n(a.noise), -1);
  if (b.ammo) {
    ra('zásek v mrazu', Math.round(zm(b)) + ' %', Math.round(zm(b)) - Math.round(zm(a)), -1, ' %');
    const jb = Math.round(n(b.jam)),
      ja = Math.round(n(a.jam));
    if (jb || ja) ra('zásek', (jb > 0 ? '+' : jb < 0 ? '−' : '') + Math.abs(jb) + ' %', jb - ja, -1, ' %');
  }
  ra('váha', dvoj(b.kg, 1) + ' kg', b.kg - a.kg, -1, ' kg');
  // boty, batoh a rukavice se ranami neničí: výdrž by u nich nic neznamenala
  if (niciSe(b)) {
    const w = Math.round(100 / (b.ot ?? 1));
    ra('výdrž', w + ' %', w - Math.round(100 / (a.ot ?? 1)), 1, ' %');
  }
  return R;
}
export const zmena = (c: Cislo) => (c.dl > 0 ? '+' : '−') + dvoj(Math.abs(c.dl), 1);
/** Co úprava udělá s tímhle kusem: slovem to, co se nedá změřit, a k tomu skutečný rozdíl v číslech. Jakost a opotřebení už jsou v nich. */
export function prinos(s: St, id: string): string {
  const bez = (s.up || []).filter(u => u !== id),
    u = UPR[id],
    L = cisla(it({ ...s, up: bez }), it({ ...s, up: [...bez, id] })).filter(c => c.dl && c.n !== 'hluk' && !(c.n === 'váha' && Math.abs(c.dl) < 0.5));
  return [u.slo, ...L.map(c => `${c.n} ${zmena(c)}${c.u}`)].filter(Boolean).join(', ') || 'teď nic nepřidá';
}
