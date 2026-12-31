// POZOR, PROZRAZUJE: nájezd na domov, u kterého hráč není. Nad domem je záře, v rádiu křik a chvíle na rozmyšlenou: doběhnout, věřit dvoru, zaplatit.
// Kdo na to nereaguje, tomu se noc dopočítá stejnou šancí, jakou by viděl. Nikdy se neztratí nic, co by nešlo získat zpátky.
import { kresliPasti } from './umim';
import { S, City, has } from '../core/state';
import { R } from '../core/rng';
import { bezimDomu, zaNoci } from './noc';
import { dLon } from '../data/cities';
import { misto, obecM } from '../data/mista';
import { TAHY, Tah } from '../data/najezdy';
import type { Vol } from '../data/events';
import { audio } from '../audio/audio';
import { el } from '../ui/kit';
import { tvarPana } from '../ui/panfoto';
import type { Hra } from './base';
import { SPD, wait } from './units';
import { oddech } from './oddech';
import { cestuj, doCasti, doCastiJak } from './cestuj';
import { cim, planCesty, Cesta } from './doprava';
import { domov } from './svet';
import { bezHrace, kdyPrijde, panD, stopaT, tahNoci } from './pani';
import { cenaKlidu, dvorekZdalky, odhad, ubrani } from './obrana';
import { cisla, Kontext, odpovedi, poNoci } from './tahy';
import { nocT } from './tma';
import { oken } from './obyvatele';

export const ZARCSS = `
#zare{position:absolute;inset:0;pointer-events:none;z-index:1;animation:zare 7s ease-in-out both}#zare i{position:absolute;inset:0;background:radial-gradient(ellipse 62% 46% at var(--zx) var(--zy),var(--zb),transparent 72%);mix-blend-mode:screen;animation:zarb .31s steps(2) infinite alternate}
@keyframes zare{0%,100%{opacity:0}18%,74%{opacity:.62}}@keyframes zarb{from{opacity:.78}to{opacity:1}}
`;
/** Záře na obzoru tím směrem, kde je domov. Stejný směr, jakým by hráč musel jít. */
export function zare(G: Hra, barva: string) {
  if (SPD.sim || G.floor) return;
  const d = domov(),
    g = S.city === d ? G.gate() : null,
    a = misto(S.city),
    b = misto(d);
  let x = 0.5,
    y = 0;
  if (g) {
    const p = G.e.worldToScreen(g[0], 1, g[1]),
      [cx, cy] = [G.e.w / 2, G.e.h / 2],
      m = Math.max(Math.abs(p.x - cx) / cx, Math.abs(p.y - cy) / cy, 0.001);
    [x, y] = [0.5 + (p.x - cx) / cx / m / 2, 0.5 + (p.y - cy) / cy / m / 2];
  } else if (a && b) {
    // sever je nahoře i na mapě, takže záře svítí tam, kam by hráč jel
    const dx = dLon(a.lon, b.lon),
      dy = (a.lat - b.lat) * 1.7,
      m = Math.max(Math.abs(dx), Math.abs(dy), 0.001);
    [x, y] = [0.5 + dx / m / 2, 0.5 + dy / m / 2];
  }
  const e = el(`<div id="zare" style="--zx:${Math.round(x * 100)}%;--zy:${Math.round(y * 100)}%;--zb:${barva}"><i></i></div>`);
  document.getElementById('zare')?.remove();
  (G.ui as any).root.append(e);
  setTimeout(() => e.remove(), 7100);
}
const barvaZare = (k: string, t: Tah) => (TAHY[t].jak === 'ohen' ? '#ff7a24' : TAHY[t].jak === 'nic' ? '#8fb6da' : panD(k).b);

/** Hráč je ve stejném městě, ale daleko: uvidí záři a smí doběhnout. */
export async function doma(G: Hra, k: string, t: Tah): Promise<void> {
  const g = G.gate(),
    dal = g ? Math.max(12, Math.hypot(G.me.x - g[0], G.me.z - g[1])) : 60;
  const ven = g
    ? () => {
        G.pass(Math.min(25, Math.round(dal * 0.28)));
        if (G.mode === 'konec') return;
        // doběhne na kraj dvora, ne doprostřed něj
        G.naUlici([g[0], g[1]], 0);
        G.look2();
        G.live();
      }
    : null;
  await rozhodni(G, G.c, k, t, ven);
}
/** Je to domů blízko? Vrátí, čím se to dá stihnout, a za kolik minut. */
function domuJde(): { min: number; jed(G: Hra): Promise<void> | void } | null {
  const d = domov();
  // po městě se dá doběhnout jen mezi čtvrtěmi; na osadu za městem je to cesta jako každá jiná
  if (obecM(d) === obecM(S.city) && d !== S.city)
    return {
      min: 0,
      jed: async G => {
        const J = doCastiJak(G, d)
          .filter(j => !j.ne)
          .sort((a, b) => a.min - b.min)[0];
        if (J) await doCasti(G, d, J.id, undefined, J.vuz);
      }
    };
  return null;
}
function jizdou(G: Hra): Cesta | null {
  return (
    cim()
      .map(a => planCesty(G, domov(), a))
      .filter(c => !c.ne && c.den * 1440 <= 110 && !(c.pal && c.pal[2] < c.pal[1]))
      .sort((a, b) => a.den - b.den)[0] || null
  );
}
/** Hráč je v jiném městě a na domov dnes jdou: odpoledne se to dozví z rádia, v noci uvidí záři. Volá se jednou za vteřinu. */
let pta = -1,
  rek = -1,
  /** ve které hře to platí: po načtení se rozhoduje znovu */ hra: unknown = null;
export function zDalky(G: Hra): void {
  if (hra !== S) {
    hra = S;
    pta = rek = -1;
  }
  const c = S.cities[domov()],
    n = nocT();
  if (!c?.yard || S.city === c.id || pta === n || G.mode !== 'volno' || G.lock || G.ui.cur || G.rd) return;
  // kdo přečkal poledne, tomu začala nová noc; co se doma stalo té minulé, se ale musí dozvědět
  const M: string[] = [];
  zaNoci(M, true);
  G.morning.push(...M);
  const at = kdyPrijde(c, n);
  if (!at) return;
  if (S.t < at) {
    // stopy u domova někdo z lidí nahlásí, takže se dá stihnout návrat
    if (rek !== n && at - S.t < 480 && (c.lidi || c.crew.some(q => !q.vyp))) {
      rek = n;
      G.ui.toast(`Z domova: ${stopaT(c, tahNoci(c, n).t).toLowerCase()}`, 'radio', -1);
      audio.sfx('eter_klik');
    }
    return;
  }
  pta = n;
  const { k, t } = tahNoci(c, n);
  if (S.t - at > 240 || TAHY[t].jak === 'nic') {
    const N: string[] = [];
    zaNoci(N);
    G.morning.push(...N);
    return;
  }
  const J = domuJde(),
    j = J ? null : jizdou(G);
  void rozhodni(
    G,
    c,
    k,
    t,
    J || j
      ? () => {
          // dvůr na hráče počká: rozhodne se, až dorazí
          c.yard!.arm = n;
          bezimDomu(n);
          if (J) void J.jed(G);
          else if (j) void cestuj(G, j);
        }
      : null
  );
}
/** Společné okno: záře, tři čísla a co s tím. */
async function rozhodni(G: Hra, c: City, k: string, t: Tah, ven: (() => void) | null) {
  const d = c.id === S.city ? G.dvorek() : dvorekZdalky(c),
    o = odhad(d, t),
    okna = oken(c);
  let jde = false,
    hotovo = false;
  const q: Kontext = {
    G,
    k,
    t,
    p: ubrani(o),
    houka: d.bezi('sirena') > 0,
    cena: cenaKlidu(d.sklad, okna),
    // tady dosáhne hráč jen do batohu, tak se i palivo vybírá z něj
    ma: i => has(S.inv, i),
    konec: jak => {
      hotovo = true;
      G.konecU(c, k, t, jak);
    },
    dvur: drzi => {
      hotovo = true;
      const N = bezHrace(d, k, t, o.n, drzi);
      if (c.id === S.city) {
        G.yard.index();
        G.solids();
        kresliPasti(G as any);
      }
      if (drzi) G.xp(15 + o.n * 4);
      return N.slice(1).join('. ').replace(/\.\./g, '.');
    }
  };
  zare(G, barvaZare(k, t));
  audio.sfx('eter_klik');
  setTimeout(() => audio.sfx('horn', { vol: 0.35 }), 350);
  const m = misto(c.id);
  // nejdřív chvíli jen záře: okno by ji zakrylo. Kdo je zrovna zabraný, tomu se počká, než zvedne hlavu
  if (!SPD.sim)
    for (let i = 0; i < 40; i++) {
      await wait(i ? 500 : 1700);
      if (G.mode === 'konec') return void q.dvur(R.ch(q.p / 100));
      if (G.mode === 'volno' && !G.lock && !G.ui.cur && oddech()) break;
    }
  await G.ui.situace(
    {
      s: {
        id: 'noc_daleko',
        kde: ['ulice'],
        ic: TAHY[t].ic,
        obr: k ? tvarPana(k) : undefined,
        t:
          c.id === S.city
            ? 'Nad tvým dvorem je záře. A ulicí běží cizí kroky, od ní.'
            : `${m ? m.cs + ': ' : ''}v rádiu je doma křik. A nad obzorem záře.`,
        pas: cisla(t, o.n, q.p),
        o: odpovedi(q, ven ? () => (jde = true) : null, 'daleko') as Vol[]
      },
      k: {}
    } as any,
    'ulice'
  );
  if (jde) return void ven!();
  if (!hotovo) q.dvur(R.ch(q.p / 100));
  poNoci(G, k);
  G.checkGoals();
  G.save();
  G.ui.hud();
}
