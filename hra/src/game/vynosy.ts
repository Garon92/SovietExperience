// Co dává obsazená budova: každá jiná pomoc, aby měl smysl každý dům na mapě.
import { ucelDomu } from '../world/domy';
import { vynosMoskvy } from './moskva';
import type { Hra } from './base';
import { S, City, clamp, stat, kapsa } from '../core/state';
import { R } from '../core/rng';
import { okoli, misto } from '../data/mista';
import type { BK } from '../world/panelak';
import { zrusUc } from './ucinky';
import { vynosDaru } from './dary';
import { jeDomov } from './svet';
import { povest } from './rezie';
import { slysel } from './obchod';
import { lezi, pridejZdravi, zivoty } from './parta';
import { prijdou } from './obyvatele';
import { domov } from './svet';
interface Vynos {
  /** jedna věta do vysvětlivky */ t: string;
  /** věci za den */ L?: [string, number][];
  /** jednou za kolik dní něco navíc */ ob?: [number, string, number];
  ob2?: [number, string, number];
  f?: (G: Hra, c: City, N: string[]) => void;
  /** co udělá s hráčem samotným: jen když tu to ráno opravdu je */ ja?: () => void;
}
/** Film, lázeň i hudbu si užije jen ten, kdo je doma: ne ten na výpravě ani v zajetí. */
const nalada = (c: City, n: number) => c.crew.forEach(q => q.vyp || (q.mood = Math.min(3, (q.mood || 0) + n)));
/** Kolik kW dá budova městu; dvůr si vyrábí svoje. */
export const PROUD_DOMU: Record<string, number> = { elektrarna: 120, kotelna: 20 };
/**
 * Kolik kW dají městu obsazené budovy, podle druhu: každá budova jednou, ať má vchodů kolik chce.
 * Kde zůstali pracovat zachránění lidé, tam je druhá směna a proudu dvakrát tolik.
 */
export function proudBudov(G: Hra, c: City): Record<string, [n: number, kw: number]> {
  const B = new Map<string, [string, number]>();
  for (const [k, h] of Object.entries(c.houses)) {
    const d = h.mine && druhDomu(G, c, k),
      kw = (d && PROUD_DOMU[d]) || 0,
      b = k.split('/')[0];
    if (kw) B.set(b, [d as string, Math.max(B.get(b)?.[1] || 0, kw * (h.lide ? 2 : 1))]);
  }
  const o: Record<string, [number, number]> = {};
  for (const [d, kw] of B.values()) o[d] = [(o[d]?.[0] || 0) + 1, (o[d]?.[1] || 0) + kw];
  return o;
}
/** Kolik z proudu, který město má, dávají budovy. */
export const kwBudov = (c: City) =>
  c.kwb ? Object.values(c.kwb).reduce((a, q) => a + q[1], 0) : (c.druhy || []).reduce((a, k) => a + (PROUD_DOMU[k] || 0), 0);
export const VYNOS: Partial<Record<BK | 'letiste', Vynos>> = {
  gastronom: {
    t: 'každý den chleba a konzerva',
    L: [
      ['chleb', 1],
      ['tusonka', 1]
    ]
  },
  trznice: { t: 'nájem ze stánků', f: (_, c, N) => prachy(16 + c.danger * 4, 'Tržnice', N) },
  skola: { t: 'zkušenosti každé ráno', f: G => G.xp(20) },
  poliklinika: { t: 'obvazy a prášky', L: [['obvaz', 1]], ob: [2, 'prasky', 1] },
  kotelna: { t: `dřevo, teplejší noci a ${PROUD_DOMU.kotelna} kW pro město`, L: [['drevo', 2]] },
  kino: { t: 'lidem doma se zvedne nálada', f: (_, c, N) => (nalada(c, 0.12), prachy(7, 'Kino', N)) },
  nemocnice: {
    t: 'léky a rychlejší hojení',
    L: [['obvaz', 1]],
    ob: [3, 'penicilin', 1],
    f: (G, c) => {
      for (const q of c.crew) {
        // k tomu, kdo je pryč nebo v zajetí, se sestra nedostane
        if (q.vyp) continue;
        if (lezi(q)) q.zran! -= 720;
        else if (q.hp) pridejZdravi(G, q, zivoty(q) * 0.5);
      }
    }
  },
  urad: { t: 'propustky a dobré jméno', ob: [5, 'propustka', 1], f: () => povest('m', 1) },
  hotel: {
    t: 'nájem a občas noví sousedé',
    f: (_, c, N) => (prachy(18, 'Hotel', N), c.id === domov() && R.ch(0.3) && void prijdou(c, R.int(1, 2), N, 'Z hotelu: '))
  },
  lazne: {
    t: 'kdo je doma, toho léčí z ozáření a zvedne mu náladu',
    f: (_, c) => nalada(c, 0.08),
    ja: () => void (S.rad = clamp(S.rad - 12, 0, 100))
  },
  kulturak: { t: 'hudba a lepší nálada', f: (_, c) => nalada(c, 0.18) },
  tovarna: {
    t: 'součástky a ocel',
    L: [
      ['soucastky', 2],
      ['ocel', 1]
    ]
  },
  sklad: { t: 'zapomenuté bedny', ob: [2, '?', 1] },
  stodola: {
    t: 'obilí a brambory',
    L: [
      ['obili', 2],
      ['brambory', 2]
    ]
  },
  hangar: { t: 'díly z letadel', L: [['soucastky', 1]], ob: [2, 'hlinik', 1] },
  letiste: { t: 'petrolej z cisteren a hliník z křídel', L: [['ropa', 1]], ob: [2, 'hlinik', 1] },
  nadrazi: { t: 'měď a zprávy z trati', ob: [2, 'cu', 2], f: (_, c, N) => (prachy(9, 'Nádraží', N), void slysel(2, c.id)) },
  kasarna: { t: 'náboje', L: [['naboje9', 6]], ob: [2, 'naboje762', 8] },
  kostel: { t: 'svíčky, a když jsi ve městě, čisté svědomí', ob: [2, 'svicka', 1], ja: () => void zrusUc('svedomi') },
  medresa: { t: 'bavlna a moudrost', L: [['bavlna', 1]], f: G => G.xp(12) },
  metro: { t: 'kabely a měď z tunelů', L: [['cu', 1]], ob: [2, 'kabel', 1] },
  bunkr: {
    t: 'konzervy na sto let',
    L: [
      ['tusonka', 1],
      ['suchary', 1]
    ],
    ob: [3, 'filtr', 1]
  },
  dul: { t: 'uhlí každý den', L: [['uhli', 5]] },
  lod: { t: 'čerstvé ryby', L: [['ryba', 2]] },
  elektrarna: { t: `proud pro město, ${PROUD_DOMU.elektrarna} kW` },
  laborator: { t: 'elektronky a čipy', ob: [2, 'elektronka', 1], ob2: [5, 'cip', 1], f: G => G.xp(10) },
  veznice: { t: 'dráty a klid v okolí', L: [['drat', 1]] },
  benzinka: { t: 'nafta každý den a občas kanystr benzínu', L: [['ropa', 2]], ob: [2, 'kanystr', 1] }
};
const NAHODA = ['tusonka', 'sul', 'mydlo', 'baterie', 'prkna', 'latka', 'cement', 'lozisko', 'guma', 'papir', 'trubka', 'kompot'];
function prachy(n: number, kdo: string, N: string[]) {
  kapsa(n);
  const i = N.findIndex(x => x.startsWith('Vybráno: '));
  if (i < 0) N.push(`Vybráno: ${n} ₽`);
  else N[i] = `Vybráno: ${parseInt(N[i].slice(9)) + n} ₽`;
  void kdo;
}
/** Denní výnos všech obsazených budov ve městě. */
export function vynosDomu(
  G: Hra,
  c: City,
  get: (i: string, n?: number) => void,
  N: string[],
  den: number,
  /** hráč tu to ráno nebyl: na něm samotném se nic nezmění */ bezTebe = false
) {
  if (jeDomov(c)) {
    vynosDaru(get, den);
    vynosMoskvy(get, den);
  }
  for (const [k, h] of Object.entries(c.houses)) {
    if (!h.mine) continue;
    const kind = druhDomu(G, c, k),
      v = kind && VYNOS[kind as BK];
    if (!v) continue;
    // kde pracují lidé, které odtud hráč dostal, tam je všeho dvakrát tolik
    for (let j = 0; j < (h.lide ? 2 : 1); j++) {
      for (const [i, n] of v.L || []) get(i, n);
      for (const o of [v.ob, v.ob2]) if (o && den % o[0] === 0) get(o[1] === '?' ? R.pick(NAHODA) : o[1], o[2]);
      v.f?.(G, c, N);
      if (!bezTebe) v.ja?.();
    }
  }
}
/** Co k jídlu dají budovy a dary za jedno ráno jistě. Jen spočítá, nic nepřidá; co se losuje, s tím se počítat nedá. */
export function jisteRano(G: Hra, c: City, den: number): [string, number][] {
  const L: [string, number][] = [],
    get = (i: string, n = 1) => void L.push([i, n]);
  if (jeDomov(c)) {
    vynosDaru((i, n) => get(i, n), den, true);
    vynosMoskvy(get, den);
  }
  for (const [k, h] of Object.entries(c.houses)) {
    const v = h.mine && VYNOS[druhDomu(G, c, k) as BK];
    if (!v) continue;
    for (let j = 0; j < (h.lide ? 2 : 1); j++) {
      for (const [i, n] of v.L || []) get(i, n);
      for (const o of [v.ob, v.ob2]) if (o && den % o[0] === 0 && o[1] !== '?') get(o[1], o[2]);
    }
  }
  return L;
}
/** Co je to za dům. Z dálky vidět není, platí, co se zapsalo při odchodu. */
const druhDomu = (G: Hra, c: City, k: string) => {
  const b = c.id === S.city && !c.bez && G.city.blds[+k.split('/')[0]];
  return b ? ucelDomu(b) : c.houses[k].druh;
};
/** Než hráč odejde: které budovy tu drží, ať se jejich výnos dá počítat i bez něj. */
export function zapisDruhy(G: Hra) {
  for (const [k, h] of Object.entries(G.c.houses)) {
    const b = h.mine && G.city?.blds[+k.split('/')[0]];
    if (b) h.druh = ucelDomu(b);
  }
}
/** Co dá osada místo toho, co platí jen doma. */
const V_OSADE: Partial<Record<string, string>> = { hotel: 'nájem a do města víc lidí, noví sousedé chodí jen tam, kde máš domov' };
/** `c` = město, kterého se to týká: osada z některých budov nemá totéž, co domov. */
export const coDa = (kind: string, c?: City) => (c && !jeDomov(c) && V_OSADE[kind]) || VYNOS[kind as BK]?.t || '';
/** Kolik budov daného druhu tu hráč drží. */
export const drzi = (G: { c: City; city: { blds: { kind: string }[] } }, kind: string) =>
  Object.entries(G.c.houses).filter(([k, h]) => h.mine && G.city.blds[+k.split('/')[0]]?.kind === kind).length;
/** Hráč vešel do čtvrti: poprvé se zapíše do plánu města. */
export function ctvrtTady(G: Hra) {
  if (G.floor) return;
  const L = G.city.ctvrti;
  if (!L?.length) return;
  const x = G.me.x,
    z = G.me.z,
    q = L.find(q => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1);
  if (!q) return;
  const k = 'ctv:' + q.x0 + ',' + q.z0;
  if (G.c.met[k]) return;
  G.c.met[k] = 1;
  stat('ctvrti');
  const zb = L.filter(p => !G.c.met['ctv:' + p.x0 + ',' + p.z0]).length;
  G.ui.ctvrt(q.cs, zb ? `neznáš ještě ${zb} ${zb === 1 ? 'čtvrť' : zb < 5 ? 'čtvrti' : 'čtvrtí'} města` : 'znáš celé město');
  G.xp(zb ? 8 : 45);
  if (!zb) {
    povest('m', 3);
    // kdo projde celé město, zjistí, kam vedou cesty z něj
    const m = okoli(S.city.split(/[~#]/)[0]).find(m => !S.zna?.includes(m.id));
    if (m) {
      (S.zna ||= []).push(m.id);
      G.ui.toast('Na mapě: ' + (misto(m.id)?.cs || m.cs), 'map', 1);
    }
  }
}
