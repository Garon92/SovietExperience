// Pohled z očí v okně hry: tečka uprostřed a víčka, myš, která točí hlavou, co je zrovna na mušce, a značky rozmístěné v prostoru.
import { uvodSmer } from './uvod';
import { clamp } from '../core/rng';
import { ic, el, vh, vw, U } from './kit';
import { Z, otoc } from '../game/zoci';
import { jeLuzko } from '../game/cinnost';
import { obsazeno } from '../game/luzka';
import { SPOTREBICE } from '../data/rules';
import type { Box, Door } from '../world/level';
import { telaSchodu } from '../world/podesta';
import { PROPS } from '../world/props';
import { delat } from '../game/venku';
import type { Unit } from '../game/units';
import type { Mach } from '../core/state';
import type { Cil } from './ukazatel';
import type { Mk, Ui } from './ui';
import { STROJE, type StrojKind } from '../world/stroje';

export const OCICSS = `
#zvic{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none}#zvic i{position:absolute;left:-10%;right:-10%;height:62%;background:#050403}#zvic i:first-child{top:0;border-radius:0 0 50% 50%/0 0 14% 14%;transform:translateY(calc((var(--v) - 1)*100%))}#zvic i:last-child{bottom:0;border-radius:50% 50% 0 0/14% 14% 0 0;transform:translateY(calc((1 - var(--v))*100%))}
#zmus{position:fixed;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#f4ead0;opacity:.62;box-shadow:0 0 3px #000,0 0 0 1px #0007;pointer-events:none;display:none;transition:width .12s,height .12s,margin .12s,background .12s,opacity .12s}
#zmus.cil{width:13px;height:13px;margin:-6.5px;background:#0000;opacity:1;box-shadow:0 0 0 2px var(--zar2),0 0 9px #000c,inset 0 0 3px #0009}#zmus.zly{box-shadow:0 0 0 2px #f0694a,0 0 9px #000c,inset 0 0 3px #0009}
#zrad{position:fixed;left:50%;bottom:17%;transform:translateX(-50%);padding:5px 13px;border-radius:3px;background:#0e0d0ad0;color:var(--t1);font:15px 'PT Sans Narrow';white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .35s;display:flex;gap:7px;align-items:center}#zrad.on{opacity:1}#zrad svg{font-size:18px}
#zpop{position:fixed;left:50%;top:50%;transform:translate(-50%,26px);display:none;gap:6px;align-items:center;font:15px 'PT Sans Narrow';color:var(--t0);text-shadow:0 1px 3px #000,0 0 8px #000;white-space:nowrap;pointer-events:none}#zpop.on{display:flex}#zpop svg{font-size:17px;color:var(--zar2)}
body.ocik,body.ocik canvas,body.ocik .mk{cursor:none!important}
#ui.zoci #zvic{display:block}#ui.zoci #zmus{display:block}
#ui.zoci .mk{touch-action:none}#ui.zoci .mk>span{opacity:.74;box-shadow:0 0 0 1px #2d281999,0 1px 6px #0009}#ui.zoci .mk.e>span{opacity:.34;transform:scale(.72)}#ui.zoci .mk em{opacity:0;transition:opacity .12s}
#ui.zoci .mk.mir{z-index:3}#ui.zoci .mk.mir>span{opacity:1;transform:scale(1.22);background:var(--p4);box-shadow:0 0 0 2px var(--zar2),0 2px 10px #000a}#ui.zoci .mk.mir.x>span{background:#8a2416;box-shadow:0 0 0 2px #f0694a,0 2px 10px #000a}#ui.zoci .mk.mir em{opacity:1}
`;

type V3 = { x: number; y: number; z: number };
/** Kam až paprsek z očí potká kvádr; Infinity = mine ho. */
function kvadr(o: V3, d: V3, a: [number, number, number], b: [number, number, number]): number {
  let t0 = 0,
    t1 = Infinity;
  const O = [o.x, o.y, o.z],
    D = [d.x, d.y, d.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-6) {
      if (O[i] < a[i] || O[i] > b[i]) return Infinity;
      continue;
    }
    const p = (a[i] - O[i]) / D[i],
      q = (b[i] - O[i]) / D[i];
    t0 = Math.max(t0, Math.min(p, q));
    t1 = Math.min(t1, Math.max(p, q));
  }
  return t1 >= t0 ? t0 : Infinity;
}
/** Jak blízko paprsek mine svislou postavu (r = tloušťka); vrací vzdálenost, nebo Infinity. */
function telo(o: V3, d: V3, x: number, z: number, y0: number, y1: number, r: number): number {
  const l = d.x * d.x + d.z * d.z;
  if (l < 1e-5) return Math.hypot(x - o.x, z - o.z) < r ? 0.1 : Infinity;
  const t = ((x - o.x) * d.x + (z - o.z) * d.z) / l;
  if (t <= 0 || Math.hypot(o.x + d.x * t - x, o.z + d.z * t - z) > r) return Infinity;
  // zblízka jde paprsek dolů strmě: stačí, když tělo protne kdekoliv v jeho tloušťce
  const k = r / Math.sqrt(l),
    A = o.y + d.y * (t - k),
    B = o.y + d.y * (t + k);
  return Math.max(A, B) > y0 && Math.min(A, B) < y1 ? t : Infinity;
}
/** Je na to místo z očí vidět? Přes zeď se na nic nemíří ani neukazuje. */
const vidno = (ui: Ui, x: number, z: number, zed?: number, vec?: number) => {
  const { o } = ui.G.e.paprsekOka(0, 0);
  return ui.G.lvl.volnyPohled(o.x, o.z, x, z, zed, vec);
};

/** Je z něj vidět hlava, nebo aspoň jedno rameno? Kdo stojí celý za zdí, na toho se nekouká ani nemluví. */
const vidnoKoho = (ui: Ui, x: number, z: number) => {
  const { o } = ui.G.e.paprsekOka(0, 0),
    d = Math.hypot(x - o.x, z - o.z) || 1,
    [a, b] = [((z - o.z) / d) * 0.24, ((o.x - x) / d) * 0.24];
  return [0, 1, -1].some(s => ui.G.lvl.volnyPohled(o.x, o.z, x + a * s, z + b * s, 0.05, 0.9));
};
/** Kouká na hráče aspoň kus toho vozu? Vlastní korba svoji značku nezakrývá, cizí auto a zeď ano. */
const vidnoVuz = (ui: Ui, id: string) => {
  const V = ui.G.vozy,
    v = V?.L.get(id);
  if (!v) return false;
  const { o } = ui.G.e.paprsekOka(0, 0);
  return v.telo
    .map(q => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2])
    .sort((a, b) => Math.hypot(a[0] - o.x, a[1] - o.z) - Math.hypot(b[0] - o.x, b[1] - o.z))
    .some(([x, z]) => ui.G.lvl.volnyPohled(o.x, o.z, x, z, 0.5, 0.95));
};
/** Je značka v obraze a nic ji nepřekrývá? */
const vObraze = (ui: Ui, s: { x: number; y: number }) =>
  s.x >= 20 &&
  s.x <= vw() - 20 &&
  s.y >= 14 &&
  s.y <= vh() - 14 &&
  !ui.cover.some(b => s.x > b.left - 13 && s.x < b.right + 13 && s.y > b.top - 13 && s.y < b.bottom + 13);
/** Rozebrat se dá i klikem na celou věc, ale jen když hráč vidí, že se to stane: má tam značku, nebo popisek u zaměřovače. */
const rozebrat = (ui: Ui, k: string): Mk | undefined => {
  const r = ui.marks.get(k);
  return r && r.vi !== false && (vede || vObraze(ui, ui.kde(...r.m.p))) ? r.m : undefined;
};
/** Kde se doma dá spát, tam klik na lůžko znamená lehnout si, i když značka visí nad jiným. */
const luzko = (ui: Ui, b: Box): Mk | undefined => {
  if (!jeLuzko(b.kind as string) || !ui.G.floor) return;
  const M = [...ui.marks.values()].map(r => r.m).filter(m => m.k.startsWith('bed')),
    x = b.x + b.w / 2,
    z = b.z + b.d / 2,
    m: Mk = {
      k: 'bed:' + b.id,
      p: [x, ui.G.lvl.y + 1.5, z],
      ic: 'bed',
      c: '',
      l: 'Spát',
      f: () => void ui.G.act(ui.G.boxTiles(b), true, () => ui.rest())
    },
    tu = M.find(m => Math.hypot(m.p[0] - x, m.p[2] - z) < 0.1);
  if (tu) return tu;
  // v posteli někdo leží: lehnout si jde jinam, a když je kam, hra to řekne
  return obsazeno(ui.G, { x, z })
    ? { ...m, l: 'Obsazeno', f: () => ui.toast(M.length ? 'Tady už někdo leží. Volno je vedle' : 'Tady už někdo leží', 'bed', -1) }
    : m;
};
/** Strom, lavice nebo jiná věc na ulici, na kterou se hráč dívá, ať má značku, nebo ne. Číslo ve městě; `undefined` = na nic takového. */
export function vecNaMusce(ui: Ui): number | undefined {
  const G = ui.G,
    mys = ui.namireno?.mys;
  if (!mys || G.floor || G.mode !== 'volno') return;
  const oko = Z.on && G.e.zOci ? G.e.paprsekOka(...mys) : null,
    y = G.lvl.y;
  let v: number | undefined,
    min = oko ? 26 : 1;
  G.city.props.forEach((p, i) => {
    if (Math.abs(p.x - G.me.px) > 9 || Math.abs(p.z - G.me.pz) > 9 || !delat(p)) return;
    const { w, d, h } = PROPS[p.k],
      vrch = Math.min(3.2, h);
    let q: number;
    if (oko) {
      const { o, d: s } = oko,
        t = (p.x - o.x) * s.x + (p.z - o.z) * s.z;
      if (t <= 0.15) return;
      const a = clamp(o.y + s.y * t, y, y + vrch);
      q = Math.hypot(o.x + s.x * t - p.x, o.y + s.y * t - a, o.z + s.z * t - p.z) < 0.35 + Math.min(w, d) / 4 ? t : 99;
    } else {
      // shora a šikmo: kmen od země po výšku člověka
      q = 9;
      for (const vy of [0, 0.5, 1]) {
        const b = G.e.worldToScreen(p.x, y + vy * Math.min(2, vrch), p.z);
        q = Math.min(q, Math.hypot(b.x - mys[0], b.y - mys[1]) / Math.max(20, G.e.ppm * 0.4));
      }
    }
    if (q < min) ((min = q), (v = i));
  });
  return v;
}
/** Co má hráč na mušce: nejbližší věc, kterou paprsek z očí potká. Podle téhož se svítí značka, ukazuje cedulka i rozhoduje kliknutí. */
export function ciloZOci(ui: Ui, sx: number, sy: number): Cil {
  const G = ui.G,
    L = G.lvl,
    y = L.y,
    { o, d } = G.e.paprsekOka(sx, sy),
    zn = (k: string) => ui.marks.get(k)?.m,
    c: Cil = { x: 0, z: 0, px: 0, pz: 0, u: null, m: null, b: null, h: null, zn: null, mimo: true };
  let min = 1e9;
  const ber = (t: number, x: Partial<Cil>, /** že je na to vidět, se už ví */ jiste = false) => {
    if (t >= min || t > 60 || (!jiste && !vidno(ui, o.x + d.x * t, o.z + d.z * t))) return;
    min = t;
    Object.assign(c, { u: null, m: null, b: null, h: null, zn: null, dv: false }, x);
  };
  // zem pod paprskem: jen kam je opravdu vidět
  const p = G.e.screenToPlane(sx, sy, y),
    tz = d.y < -0.01 ? (y - o.y) / d.y : 1e9;
  c.px = p.x;
  c.pz = p.z;
  c.x = Math.floor(p.x);
  c.z = Math.floor(p.z);
  c.mimo = tz > 60 || !L.in(c.x, c.z) || !vidno(ui, p.x, p.z, 0, 0.7);
  if (G.mode === 'boj') return c;
  for (const u of G.units) {
    if (!u.vis || u.st === 'mrtvy') continue;
    const clovek = u.a.look.kind === 'clovek' || u.a.look.kind === 'najemnik',
      t = telo(o, d, u.px, u.pz, u.y, u.y + (clovek ? (u.st === 'sedi' ? 1.35 : 1.9) : 1.1), clovek ? 0.42 : 0.55);
    if (t < 1e9 && vidnoKoho(ui, u.px, u.pz)) ber(t, { u, zn: zn('u' + u.id) }, true);
  }
  const skrin = (b: Box) => {
    const t = kvadr(o, d, [b.x + 0.04, y, b.z + 0.04], [b.x + b.w - 0.04, y + Math.max(0.35, b.h || 0.8), b.z + b.d - 0.04]);
    if (t > 40) return;
    const own = G.isStore(b),
      // klik na model nikdy neubere vlastní nábytek: doma se lehne nebo otevře sklad, rozebírá se jen kladívkem
      m =
        (own && G.empty(b) ? luzko(ui, b) : null) ||
        zn('b' + b.id) ||
        (own && (!SPOTREBICE.has(b.kind as string) || G.vlastniVyrobek(b)) ? null : rozebrat(ui, 'x' + b.id));
    if (!m && ((G.floor && !G.visRooms.has(b.room!)) || (G.empty(b) && !own))) return;
    ber(t, { b: m ? null : b, zn: m });
  };
  for (const b of L.boxes) if (Math.abs(b.x - G.me.x) < 16 && Math.abs(b.z - G.me.z) < 16) skrin(b);
  const dvere = (q: Door, mriz = false) => {
    const m = zn('d' + q.id),
      N = q.side === 'N';
    // vnitřní dveře značku nemají: kdo na ně klikne, jde na krok za práh a otevřou se mu samy
    if (!m && (q.kind !== 'vnitrni' || q.open || q.brick || !!q.mriz !== mriz)) return;
    // otevřenými dveřmi se kouká a chodí: zavře je klik na křídlo odsunuté ke zdi nebo na ikonu, ne do prázdné zárubně
    const [a, b]: [number, number][] = q.open
      ? N
        ? [
            [q.x - 0.14, q.z - 0.9],
            [q.x + 0.16, q.z - 0.04]
          ]
        : [
            [q.x - 0.9, q.z + 0.84],
            [q.x - 0.04, q.z + 1.14]
          ]
      : N
        ? [
            [q.x, q.z - 0.12],
            [q.x + 1, q.z + 0.12]
          ]
        : [
            [q.x - 0.12, q.z],
            [q.x + 0.12, q.z + 1]
          ];
    ber(
      kvadr(o, d, [a[0], y, a[1]], [b[0], y + 2.15, b[1]]),
      m ? { zn: m } : { x: q.x - (!N && o.x > q.x ? 1 : 0), z: q.z - (N && o.z > q.z ? 1 : 0), mimo: false, dv: true }
    );
  };
  L.doors.forEach(q => dvere(q));
  // auto, letadlo i vlak se berou celé: klikne se na korbu, ne na bod uprostřed
  for (const v of (!G.floor && G.vozy?.L.values()) || []) {
    const r = ui.marks.get('voz' + v.id);
    if (!r || r.vi === false) continue;
    for (const q of v.telo) ber(kvadr(o, d, [q[0], y + q[4], q[1]], [q[2], y + q[5], q[3]]), { zn: r.m }, true);
  }
  const od = !G.floor && G.vozy?.odst,
    ro = od && ui.marks.get('odst');
  if (od && ro && ro.vi !== false) for (const q of od.telo) ber(kvadr(o, d, [q[0], y + q[4], q[1]], [q[2], y + q[5], q[3]]), { zn: ro.m }, true);
  // vchod je celý otvor, obě křídla: z ulice dovnitř i z přízemí ven
  const F = G.floor,
    vstup = (T: [number, number][], naX: boolean, hr: number, m?: Mk) => {
      if (!m) return;
      const X = T.map(t => t[0]),
        Z = T.map(t => t[1]),
        [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X) + 1, Math.min(...Z), Math.max(...Z) + 1];
      ber(naX ? kvadr(o, d, [hr - 0.12, y, z0], [hr + 0.12, y + 2.2, z1]) : kvadr(o, d, [x0, y, hr - 0.12], [x1, y + 2.2, hr + 0.12]), { zn: m });
    };
  if (!F) for (const e of G.city.entries) vstup(e.tiles, e.side === 'W', e.side === 'W' ? e.tiles[0][0] : e.tiles[0][1], zn('e' + e.b + '/' + e.sec));
  else if (F.exit) {
    const [x, z] = F.exit[0],
      naX = !!F.side;
    if (!L.in(naX ? x + 1 : x, naX ? z : z + 1)) vstup(F.exit, naX, (naX ? x : z) + 1, zn('ex'));
  }
  // schody jsou celé schodiště, ne jen místo pod šipkou
  for (const [s, k] of [
    [F?.up, 'up'],
    [F?.down, 'dn']
  ] as const) {
    const m = s && zn(k);
    if (!m || !ui.marks.get(k)!.vi) continue;
    // nahoru stoupají po stupních, dolů je od podlahy díra
    const P = F!.podesta;
    if (P) {
      // stejný návrh, podle kterého je schodiště postavené: stupně, podesta i rameno, které se z ní vrací
      for (const [q, h0, h1] of telaSchodu(P, k === 'up')) ber(kvadr(o, d, [q[0], y + h0, q[1]], [q[0] + 1, y + h1, q[1] + 1]), { zn: m }, true);
      continue;
    }
    for (const [a, b] of s!.tiles) {
      const h = k === 'up' ? 0.35 + 0.55 * Math.hypot(a - s!.at[0], b - s!.at[1]) : 0.05;
      ber(kvadr(o, d, [a, y - (k === 'up' ? 0 : 1.6), b], [a + 1, y + h, b + 1]), { zn: m }, true);
    }
  }
  if (!G.floor && G.yard) {
    for (const m of G.yard.y.m as Mach[]) {
      if (m.k === 'plot' || Math.hypot(m.x - G.me.x, m.z - G.me.z) > 22) continue;
      const [w, h] = G.yard.size(m.k, m.r),
        vys = STROJE[m.k as StrojKind]?.h || 0,
        t = Math.min(
          kvadr(o, d, [m.x + 0.1, y, m.z + 0.1], [m.x + w - 0.1, y + (w * h > 1 ? 1.7 : 0.9), m.z + h - 0.1]),
          // sloup a reflektor se berou po celé výšce, ale jen po dříku: vedle něj se míří na to, co stojí za ním
          w * h < 2 && vys > 2 ? kvadr(o, d, [m.x + 0.34, y, m.z + 0.34], [m.x + 0.66, y + vys, m.z + 0.66]) : 1e9
        );
      if (t < 1e9 && G.seesM(m)) ber(t, { m, zn: zn('m' + m.id) || zn('o' + m.id) });
    }
    if (!G.rd)
      for (const h of G.yard.heaps) {
        const t = kvadr(o, d, [h.x + 0.3, y, h.z + 0.3], [h.x + 2.7, y + 0.9, h.z + 2.7]);
        if (t < 30) ber(t, { h, zn: zn('h' + h.x + ',' + h.z) });
      }
  }
  // zbytek drží jen značka: kamna, postel, schody, studna. Bere se podle toho, jak blízko ní se hráč dívá
  for (const r of ui.marks.values()) {
    if (/^(b(?!ed)|x|u\d|d\d)/.test(r.m.k) && r.m.k !== 'domu') continue;
    const [x, v, z] = r.m.p,
      t = (x - o.x) * d.x + (v - o.y) * d.y + (z - o.z) * d.z;
    if (t <= 0.15 || t > 26) continue;
    // od podlahy po značku: kdo se dívá na postel, nemusí mířit nad ni
    const a = clamp(o.y + d.y * t, y + 0.25, v + 0.15),
      q = Math.hypot(o.x + d.x * t - x, o.y + d.y * t - a, o.z + d.z * t - z);
    if (q < 0.5 + t * 0.012 && r.vi !== false) ber(t + q * 1.6 + 0.2, { zn: r.m }, true);
  }
  // skrz mříž je vidět: bere se, jen když za ní nic není
  if (min === 1e9 && c.mimo) for (const q of L.doors) if (q.mriz) dvere(q, true);
  // kdo míří rovnou na ikonu, chce právě ji, i když je za ní něco jiného
  let blizko = 1;
  for (const r of ui.marks.values()) {
    if (r.vi === false || r.e.classList.contains('pod')) continue;
    const q = Math.hypot(r.x - sx / U.k, r.y - sy / U.k) / (r.k ? 17 * r.k : 17);
    if (q >= blizko) continue;
    blizko = q;
    Object.assign(c, { u: null, m: null, b: null, h: null, dv: false }, { zn: r.m });
  }
  return c;
}

/** Myš patří hlavě: hráč si ji nechá vzít kliknutím nebo klávesou, okna si ji samy vrátí a pak ji zase pustí zpátky. */
export class MysZOci {
  /** hráč si myš nepustil sám: hra si ji bere, kdykoliv se dívá z očí */ private chce = false;
  private dalsi = 0;
  /** měla ji hra naposledy? Událost chodí i dvakrát za sebou a podruhé už nic neznamená */ private mela = false;
  /** pustila ji hra sama, kvůli oknu nebo boji */ private sami = false;
  /** prohlížeč myš vůbec půjčovat neumí (dotyk, rám bez svolení): hlava se točí tažením */ nejde = false;
  constructor(
    private ui: Ui,
    private cv: HTMLElement
  ) {
    document.addEventListener('pointerlockchange', () => {
      const ma = this.drzi;
      if (ma === this.mela) return;
      this.mela = ma;
      // pustil ji hráč sám (Esc): dokud neklikne nebo nevykročí, má kurzor volný
      if (!ma && !this.sami) this.chce = false;
      this.sami = false;
    });
    // po návratu do okna to zkusí znovu
    addEventListener('focus', () => (this.nejde = !this.cv.requestPointerLock));
  }
  get drzi() {
    return document.pointerLockElement === this.cv;
  }
  private chyba(x?: Error) {
    // hned po Esc ji prohlížeč vteřinu nepůjčí a bez okna v popředí taky ne: zkusí se to za chvíli znovu
    this.dalsi = performance.now() + 700;
    if (x?.name === 'NotSupportedError') this.nejde = true;
  }
  /** Okno, nabídka nad hlavou, stavění ani boj si myš neberou. */
  get smi() {
    const ui = this.ui;
    return Z.on && ui.G.mode === 'volno' && !ui.cur && !ui.G.scena && !ui.root.querySelector('.pop2');
  }
  vezmi() {
    if (this.nejde || !this.cv.requestPointerLock || !matchMedia('(any-pointer:fine)').matches) return void (this.nejde = true);
    this.chce = true;
    // než se oči otevřou, není ještě co brát: vezme si ji první snímek potom
    if (this.smi) this.zkus();
  }
  /** Hlava poslouchá myš a míří se středem obrazu. */
  get vede() {
    return this.drzi || this.volna;
  }
  /** Hráč o myš stojí, ale prohlížeč ji ještě nepůjčil: hlava se za ní točí i tak. */
  get volna() {
    return this.chce && !this.nejde && !this.drzi && this.smi;
  }
  private zkus() {
    const ted = performance.now();
    if (ted < this.dalsi) return;
    this.dalsi = ted + 400;
    try {
      const p = this.cv.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.((x: Error) => this.chyba(x));
    } catch (x) {
      this.chyba(x as Error);
    }
  }
  pohyb(ev: PointerEvent) {
    // po přepnutí oken umí prohlížeč poslat skok přes půl obrazovky: hlavou to netrhne
    if (Math.abs(ev.movementX) < 420 && Math.abs(ev.movementY) < 420) otoc(ev.movementX, ev.movementY);
  }
  tik() {
    if (this.drzi && !this.smi) {
      this.sami = true;
      document.exitPointerLock();
    } else if (!this.drzi && this.chce && this.smi && document.hasFocus()) this.zkus();
  }
}

const dotyk = () => matchMedia('(pointer:coarse)').matches;
let vic: HTMLElement | null = null,
  /** hlavu vede myš a míří se středem obrazu */ vede = false,
  mus: HTMLElement,
  pop: HTMLElement,
  rad: HTMLElement,
  cekaRady = 0,
  /** co naposled ukazovalo tlačítko; po načtení zatím nic */ sel: boolean | undefined;
/** Tečka, víčka a rada: jednou za snímek. */
export function ociFrame(ui: Ui, dt: number, mys: MysZOci | undefined) {
  if (!vic?.isConnected) {
    vic = el('<div id="zvic"><i></i><i></i></div>');
    mus = el('<div id="zmus"></div>');
    rad = el(`<div id="zrad">${ic('eye')}<span>Klikni a rozhlížej se myší. Esc ji zase pustí.</span></div>`);
    ui.root.prepend(vic);
    pop = el('<div id="zpop"></div>');
    ui.mk.after(mus, pop, rad);
  }
  const on = Z.on || Z.vicka > 0;
  if (!on) {
    document.body.classList.remove('ocik');
    vede = false;
  }
  if (ui.root.classList.contains('zoci') !== on) ui.root.classList.toggle('zoci', on);
  if (ui.G.me && ui.jdouOci !== sel) {
    // tlačítko ukazuje pohled, který platí právě teď
    sel = ui.jdouOci;
    ui.znackaShora();
  }
  if (!on) return;
  uvodSmer(ui, dt);
  vic.style.setProperty('--v', Z.vicka.toFixed(3));
  const volno = !!mys?.smi && Z.vicka === 0 && !ui.G.lock;
  vede = volno && mys!.vede;
  const c = vede ? ui.namireno : null;
  mus.style.opacity = vede ? '' : '0';
  // kurzor by se tloukl s tečkou uprostřed
  document.body.classList.toggle('ocik', vede);
  const co = !!c && (!!c.zn || !!c.u || !!c.m || !!c.b || !!c.h || !!c.dv);
  mus.className = co ? (c!.u?.side === 'zly' ? 'cil zly' : 'cil') : '';
  popisek(ui, c);
  cekaRady = volno && !vede && !mys!.nejde && !dotyk() ? cekaRady + dt : 0;
  rad.classList.toggle('on', cekaRady > 0.7);
}

/** Co se klikem stane, když to neříká značka přímo v obraze: věc je moc blízko, nebo ji má někdo jiný. */
function popisek(ui: Ui, c: Cil | null) {
  const r = c?.zn && ui.marks.get(c.zn.k),
    b = !!c?.b && ui.prazdna(c.b),
    t = c?.zn ? (r && !r.e.classList.contains('pod') ? '' : ic(c.zn.ic) + c.zn.l) : b ? ic('crate') + 'Sklad' : '';
  ui.setHtml(pop, t);
  pop.classList.toggle('on', !!t);
}

/** Značky v prostoru: bližší je větší, za zády ani za zdí není žádná a na mušce je jen jedna. */
export function znackyZOci(ui: Ui) {
  const me = ui.G.me,
    c = ui.namireno?.zn?.k,
    P: { l: number; r: number; t: number; b: number }[] = [],
    V = [...ui.marks.values()].map(r => ({ r, d: Math.hypot(r.m.p[0] - me.px, r.m.p[2] - me.pz) })).sort((a, b) => a.d - b.d),
    i = V.findIndex(q => q.r.m.k === c);
  if (i > 0) V.unshift(...V.splice(i, 1));
  for (const { r, d } of V) {
    const s = ui.kde(...r.m.p),
      mir = r.m.k === c,
      k = clamp(4.2 / (d + 1.2), 0.5, 1.12),
      bok = 15 * k;
    let hid = r.vi === false || !vObraze(ui, s);
    const y0 = s.y;
    for (let n = 0; n < 5 && !hid; n++) {
      const q = P.find(q => s.x - bok < q.r && s.x + bok > q.l && s.y - bok < q.b && s.y + bok > q.t);
      if (!q) break;
      s.y = q.t - bok - 1;
    }
    // co by muselo daleko od své věci, se radši neukáže
    if (y0 - s.y > 70 * k) hid = true;
    if (!hid) P.push({ l: s.x - bok, r: s.x + bok, t: s.y - bok, b: s.y + bok });
    r.x = s.x;
    r.y = s.y;
    r.k = mir ? Math.max(1, k) : k;
    const C = r.e.classList;
    C.toggle('pod', hid);
    C.toggle('mir', mir && !hid);
    C.remove('pres', 'dal');
    r.e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) scale(${r.k.toFixed(3)})`;
  }
}
/** Kolik metrů kolem značky zabírá ta věc sama: schodiště a auta jsou velká a svou značku by zakryla. */
const VELKE: Record<string, number> = { up: 6, dn: 6, ven: 6, domu: 6, h: 2.6 };
/** Po každém přepočtu značek: která věc je za zdí. Míří se pořád, ale tohle stačí párkrát za vteřinu. */
export function zaZdi(ui: Ui) {
  for (const r of ui.marks.values())
    r.vi =
      !Z.on ||
      (/^u\d/.test(r.m.k)
        ? vidnoKoho(ui, r.m.p[0], r.m.p[2])
        : r.m.k.startsWith('voz')
          ? vidnoVuz(ui, r.m.k.slice(3))
          : vidno(ui, r.m.p[0], r.m.p[2], 0.45, VELKE[r.m.k.replace(/\d.*/, '')] || 1.9));
}
