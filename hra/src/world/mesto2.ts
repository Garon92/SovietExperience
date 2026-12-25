// Města druhé generace: kraj dá stavebnici, velikost a povaha města čtvrti, semínko všechno ostatní.
import type { Estate } from './estate';
import { Stavitel, Ctv } from './stavitel';
import { CTVRTE } from './ctvrte';
import { STAV, KrajStav, zeme } from './stavebnice';
import { MALA } from './mala';
import { sezona } from './sezona';
export interface MestoO {
  kraj: string;
  /** 1 malé místo, 2 střední, 3 velké */ vel: number;
  /** druh malého místa */ typ?: string;
  ruin?: number;
  /** roční období 0 až 3 */ obd?: number;
  /** povaha města (cities.ts) */ tags?: string[];
  /** další čtvrť velkého města: 0 je střed */ cast?: number;
  /** první město hry: má hotový domov, dvůr a haldy */ prvni?: boolean;
  /** jméno azbukou na stélu u vjezdu */ jm?: string;
}
const PI = Math.PI,
  VYS: Record<string, number> = {
    domov: 5,
    vezaky: 4,
    sidliste: 3,
    zricenina: 3,
    metro_ct: 3,
    ledova: 3,
    zona: 3,
    hutni: 3,
    rady: 2.5,
    stare_mesto: 2,
    namesti: 2,
    nemocnicni: 2,
    skolni: 1.6,
    tovarni: 2,
    dulni: 2,
    kosmicka: 2.4,
    vezenska: 1.6,
    vedecka: 1.6,
    vojenska: 1.4,
    hraze: 1.8
  },
  BYDLI = ['domov', 'sidliste', 'rady', 'vezaky', 'stare_mesto', 'ledova', 'metro_ct'],
  Z_TAGU: Record<string, string> = {
    uhli: 'dulni',
    ocel: 'hutni',
    ropa: 'ropna',
    jadro: 'zona',
    armada: 'vojenska',
    vesmir: 'kosmicka',
    velkomesto: 'metro_ct'
  };
/** Které čtvrti město dostane, od nejdůležitější. */
function vyberCtvrti(m: Stavitel, K: KrajStav, n: number, o: MestoO, voda: boolean): string[] {
  const r = m.r,
    L: string[] = [],
    dej = (k: string) => L.length < n && !L.includes(k) && CTVRTE[k] && (k !== 'pristav' || voda) && L.push(k),
    t = o.tags || [];
  if (o.prvni) dej('domov');
  dej('namesti');
  // bydlení: podle toho, čím kraj bydlí
  const b = r.w({ sidliste: 45, rady: 26, vezaky: K.byt.vez ? 18 : 0, stare_mesto: K.byt.mestan ? 16 : 0 });
  if (!o.prvni || n > 4) dej(o.kraj === 'jakut' ? 'ledova' : b);
  const zt = r.shuf(t.map(x => Z_TAGU[x]).filter(Boolean));
  if (t.includes('pristav')) dej('pristav');
  for (const k of zt.slice(0, n > 4 ? 3 : 2)) dej(k);
  // kraj si řekne o svoje; důl dostane město i bez uhlí jen někdy
  for (const k of r.shuf(K.musi)) if (!(k === 'dulni' && !t.includes('uhli') && r.ch(0.35))) dej(k);
  if (n > 4) dej(r.pick(['sidliste', 'rady', 'vezaky'].filter(k => k !== b && (k !== 'vezaky' || K.byt.vez))));
  for (let i = 0; i < 40 && L.length < n; i++) dej(r.w(K.ctvrti));
  for (const k of ['skolni', 'nemocnicni', 'tovarni', 'garaze', 'zricenina', 'rady', 'sidliste']) dej(k);
  // aspoň jedna čtvrť, kde se dá usadit
  if (!L.some(k => BYDLI.includes(k))) L[L.length - 1] = 'sidliste';
  return L;
}
/** Velké a střední město. */
function mesto(seed: number, o: MestoO): Estate {
  const K = STAV[o.kraj] || STAV.stred,
    obd = o.obd ?? 0,
    s = sezona(o.kraj, obd),
    r0 = seed ^ 0x51f3,
    vel = Math.max(2, Math.min(3, o.vel)),
    pr = new Stavitel(r0, 1, 1, zeme(o.kraj, obd), o.kraj, 0, vel).r,
    t = o.tags || [],
    chceVodu = t.includes('pristav') || pr.ch(K.voda),
    more = chceVodu && (!!K.more || pr.ch(0.5)),
    reka = chceVodu && !more,
    svisle = !reka && pr.ch(0.42),
    zavrene = t.includes('jadro') && t.includes('armada');
  // rozměry čtvrtí
  const P: Ctv[] = [],
    silnice: [number, number, number, number, boolean][] = [],
    voda: [number, number, number, number][] = [],
    KR = 7, // okraj mapy
    CH = 4, // chodník a rezerva kolem silnice
    HL = 8,
    VE = 6;
  let W: number,
    H: number,
    start: [number, number],
    ry = 0;
  if (!svisle) {
    const sl = vel === 3 ? 3 : 2,
      a = Array.from({ length: sl }, () => pr.int(62, 76)),
      b0 = vel === 3 && pr.ch(0.4) ? 2 : sl;
    W = KR * 2 + a.reduce((x, y) => x + y, 0) + (sl - 1) * (VE + CH * 2);
    const h1 = pr.int(50, 58),
      h2 = pr.int(48, 57),
      zm = KR + h1 + CH;
    let x = KR;
    a.forEach((w, i) => {
      P.push({ x0: x, z0: KR, x1: x + w, z1: KR + h1 });
      x += w;
      if (i < sl - 1) {
        silnice.push([x + CH, 0, x + CH + VE, zm + 1, false]);
        x += VE + CH * 2;
      }
    });
    silnice.push([0, zm, W, zm + HL, true]);
    let z = zm + HL + CH;
    // řeka středem: přes ni jen po mostě, v zimě po ledě
    const mosty: number[] = [];
    if (reka) {
      const rz = z + 1,
        rh = pr.int(13, 17),
        n = vel === 3 ? 2 : 1;
      for (let i = 0; i < n; i++) mosty.push(Math.round(W * (n === 1 ? pr.f(0.35, 0.65) : 0.28 + i * 0.42 + pr.f(-0.05, 0.05))));
      let x0 = 0;
      for (const mx of mosty) {
        voda.push([x0, rz, mx - 4, rz + rh]);
        x0 = mx + 4;
        silnice.push([mx - 3, zm + HL - 1, mx + 3, rz + rh + CH + 2, false]);
      }
      voda.push([x0, rz, W, rz + rh]);
      z = rz + rh + CH + 1;
    }
    // dolní řada má jiné dělení, ulice se nepotkají
    const L = W - KR * 2,
      d: number[] = [];
    if (b0 === 2) d.push(Math.round((L * pr.f(0.42, 0.58)) as number));
    else for (let i = 1; i < b0; i++) d.push(Math.round((L * i) / b0 + pr.f(-7, 7)));
    let x0 = KR;
    for (let i = 0; i <= d.length; i++) {
      const x1 = i < d.length ? KR + d[i] : W - KR;
      P.push({ x0, z0: z, x1, z1: z + h2, voda: more ? 'J' : undefined });
      if (i < d.length) {
        silnice.push([x1 + CH, reka ? z - 3 : zm + HL - 1, x1 + CH + VE, z + h2 + (more ? 0 : KR), false]);
        x0 = x1 + VE + CH * 2;
      }
    }
    z += h2;
    if (more) {
      voda.push([0, z + 1, W, z + 26]);
      z += 26;
    } else z += KR;
    H = z;
    start = [W - 7, Math.round(zm + HL / 2)];
    ry = PI;
  } else {
    const rd = vel === 3 ? 3 : 2,
      w1 = pr.int(64, 80),
      w2 = pr.int(64, 80),
      xm = KR + w1 + CH,
      sloup = (x0: number, w: number, n: number, hs: number[], v?: 'J') => {
        let z = KR;
        for (let i = 0; i < n; i++) {
          P.push({ x0, z0: z, x1: x0 + w, z1: z + hs[i], voda: i === n - 1 ? v : undefined });
          z += hs[i];
          if (i < n - 1) {
            const zz = z + CH;
            silnice.push(x0 < xm ? [0, zz, xm + 1, zz + VE, false] : [xm + HL - 1, zz, xm + HL + CH + w + KR, zz + VE, false]);
            z += VE + CH * 2;
          }
        }
        return z;
      },
      hs1 = Array.from({ length: rd }, () => pr.int(47, 58)),
      soucet = hs1.reduce((a, b) => a + b, 0),
      k = Math.max(0, pr.int(-6, 6)),
      hs2 = hs1.map((h, i) => (i === 0 ? h + k : i === rd - 1 ? h - k : h));
    W = xm + HL + CH + w2 + KR;
    const konec = sloup(KR, w1, rd, hs1, more ? 'J' : undefined);
    sloup(xm + HL + CH, w2, rd, hs2, more ? 'J' : undefined);
    void soucet;
    H = konec + (more ? 26 : KR);
    if (more) voda.push([0, konec + 1, W, H]);
    silnice.push([xm, 0, xm + HL, more ? konec + 1 : H, true]);
    start = more ? [Math.round(xm + HL / 2), 6] : [Math.round(xm + HL / 2), H - 6];
    ry = PI / 2;
  }
  const m = new Stavitel(seed, Math.round(W), Math.round(H), zeme(o.kraj, obd), o.kraj, o.ruin ?? 0.35, vel),
    r = m.r;
  m.lampy = K.lampa;
  m.E.led = s.led;
  m.E.obd = obd;
  m.E.start = start;
  for (const q of voda) m.voda(...q, s.led);
  for (const [a, b, c, d] of silnice) m.silnice(Math.max(0, a), Math.max(0, b), Math.min(m.w, c), Math.min(m.h, d));
  m.drzi(start[0] - 9, start[1] - 4, start[0] + 9, start[1] + 4);
  // čtvrti na místa: vysoké dozadu, otevřené dopředu, přístav k vodě
  const volne = P.slice(),
    hod = (q: Ctv) => q.z0 / m.h + (q.x0 / m.w) * 0.45,
    L = vyberCtvrti(m, K, P.length, o, more);
  const umisti = (k: string, kde: Ctv[]) => {
    const c = CTVRTE[k],
      sedi = kde.filter(q => q.x1 - q.x0 >= c.min[0] && q.z1 - q.z0 >= c.min[1]),
      z = (sedi.length ? sedi : kde).slice().sort((a, b) => (hod(a) - hod(b)) * ((VYS[k] ?? 1) >= 2 ? 1 : -1))[0];
    if (!z) return;
    volne.splice(volne.indexOf(z), 1);
    return z;
  };
  const kde: [string, Ctv][] = [],
    ord = L.slice().sort((a, b) => (a === 'pristav' ? -1 : b === 'pristav' ? 1 : Math.abs((VYS[b] ?? 1) - 1.8) - Math.abs((VYS[a] ?? 1) - 1.8)));
  for (const k of ord) {
    const q = umisti(k, k === 'pristav' ? volne.filter(q => q.voda) : volne);
    if (q) kde.push([k, q]);
  }
  if (zavrene) zed(m, start, svisle);
  for (const [k, q] of kde) {
    m.ctvrt(q, k, CTVRTE[k].cs);
    CTVRTE[k].f(m, q, K);
  }
  ulice(m, K, silnice);
  vjezd(m, start, svisle, ry, o.jm);
  m.obrubniky();
  return dokonci(m);
}
/** Zavřené město: zeď s jedinou branou u příjezdu. */
function zed(m: Stavitel, [x, z]: [number, number], svisle: boolean) {
  if (svisle) {
    const zz = z > m.h / 2 ? z - 11 : z + 11;
    m.pas('plot', 2, zz, x - 7, zz, 3, 0, { free: false });
    m.pas('plot', x + 7, zz, m.w - 2, zz, 3, 0);
    m.vec('hlidkova_vez', x - 8, zz + (z > m.h / 2 ? -3 : 3), 0, { on: true });
    m.vec('zavora', x, zz, 0, { free: true });
    m.misto(x + 3, zz + (z > m.h / 2 ? -3 : 3), 'brana');
  } else {
    const xx = x - 11;
    m.pas('plot', xx, 2, xx, z - 7, 3, PI / 2);
    m.pas('plot', xx, z + 7, xx, m.h - 2, 3, PI / 2);
    m.vec('hlidkova_vez', xx - 3, z - 8, 0, { on: true });
    m.vec('zavora', xx, z, PI / 2, { free: true });
    m.misto(xx - 3, z + 2, 'brana');
  }
}
/** Co stojí na silnicích: vraky, zátarasy, lampy, zastávky. */
export function ulice(m: Stavitel, K: KrajStav, S: [number, number, number, number, boolean][]) {
  const r = m.r,
    st = m.E.start!,
    da = (x: number, z: number) => Math.hypot(x - st[0], z - st[1]) > 16,
    velke = new Set(['autobus', 'trolejbus', 'tramvaj', 'bmp', 'kontejnery', 'cisterna']);
  for (const [x0, z0, x1, z1, hl] of S) {
    const sv = x1 - x0 < z1 - z0,
      len = sv ? z1 - z0 : x1 - x0,
      s = sv ? (x0 + x1) / 2 : (z0 + z1) / 2,
      ws = (sv ? x1 - x0 : z1 - z0) / 2;
    // lampy po obou stranách, pár z nich ještě svítí
    for (let a = 9, i = 0; a < len - 5; a += r.int(17, 24), i++) {
      const o = i % 2 ? ws + 1.5 : -ws - 1.5,
        x = sv ? s + o : x0 + a,
        z = sv ? z0 + a : s + o;
      if (m.volno(Math.round(x - 0.5), Math.round(z - 0.5), Math.round(x + 0.5), Math.round(z + 0.5)))
        m.lampa(x, z, sv ? (o > 0 ? -PI / 2 : PI / 2) : o > 0 ? PI : 0, r.ch(hl ? 0.4 : 0.2));
    }
    // vraky a stroje
    let a = r.int(10, 22),
      vel = 0;
    while (a < len - 10) {
      const k = r.pick(K.ulice),
        x = sv ? s + r.f(-ws + 1, ws - 1) * 0.6 : x0 + a,
        z = sv ? z0 + a : s + r.f(-ws + 1, ws - 1) * 0.6;
      if (da(x, z) && !(velke.has(k) && (vel > 1 || !hl)))
        if (m.vec(k, x, z, sv === r.ch(0.85) ? PI / 2 : 0, { broken: r.ch(0.4), on: r.ch(0.12) }) && velke.has(k)) vel++;
      a += r.int(14, 30);
    }
    // zátaras: ježci a pytle, někdo za nimi topí
    if (hl && r.ch(0.75)) {
      const b = len * r.f(0.3, 0.6);
      for (let i = -1; i < 2; i++) m.vec('jezek', sv ? s + i * 2.4 : x0 + b, sv ? z0 + b : s + i * 2.4);
      m.vec('pytle', sv ? s - 1 : x0 + b - 3, sv ? z0 + b - 3 : s - 1.5, sv ? 0 : PI / 2);
      m.vec('barel', sv ? s + 2 : x0 + b - 3, sv ? z0 + b - 3 : s + 1.8, 0, { on: true });
      m.misto(sv ? s : x0 + b - 4.5, sv ? z0 + b - 4.5 : s, 'silnice');
    }
    // drobnosti na chodníku
    for (const k of r
      .shuf(['zastavka', 'budka', 'poutac', 'rozhlas', 'plakatovaci_sloup', 'automat_voda', 'kvas', 'telefon_boudy', 'sachy'])
      .slice(0, hl ? 6 : 2)) {
      const b = r.f(12, len - 12),
        // co má lícovou stranu, stojí na odvrácené straně ulice: kouká do ulice i na hráče
        o = (r.ch(0.5) && !['poutac', 'automat_voda', 'telefon_boudy', 'budka', 'kvas'].includes(k) ? 1 : -1) * (ws + 2.4);
      const x = sv ? s + o : x0 + b,
        z = sv ? z0 + b : s + o,
        on = r.ch(0.4);
      // u vjezdu stojí jméno města a nic ho nesmí zakrýt
      if (Math.hypot(x - m.E.start![0], z - m.E.start![1]) > 15) m.vec(k, x, z, sv ? (o > 0 ? -PI / 2 : PI / 2) : o > 0 ? PI : 0, { on });
    }
    if (r.ch(0.6)) m.misto(sv ? s : x0 + len * r.f(0.2, 0.8), sv ? z0 + len * r.f(0.2, 0.8) : s, 'silnice');
  }
}
/** Vjezd do města: stéla, auto a místo, kde hráč vystoupí. */
export function vjezd(m: Stavitel, [x, z]: [number, number], svisle: boolean, ry: number, txt?: string) {
  const E = m.E;
  if (svisle) {
    const dol = z > m.h / 2;
    E.auto = { x: x - 1.6, z: z + (dol ? 1 : -1), ry };
    m.vec('stela_mesto', x + 9, z + (dol ? -3 : 4), 0, { on: true, txt });
    E.start = [x + 2, z + (dol ? -3 : 3)];
  } else {
    E.auto = { x: x + 1, z: z - 1.6, ry };
    m.vec('stela_mesto', x - 4, z - 8, 0, { on: true, txt });
    E.start = [x - 3, z + 1];
  }
  m.zaber(
    Math.round(E.auto.x - (svisle ? 1 : 2.5)),
    Math.round(E.auto.z - (svisle ? 2.5 : 1)),
    Math.round(E.auto.x + (svisle ? 1 : 2.5)),
    Math.round(E.auto.z + (svisle ? 2.5 : 1))
  );
}
/** Tržiště je tam, kde stojí víc stánků pohromadě, ne u kiosku před metrem. */
function trhDopredu(E: Estate) {
  const T = E.spots.filter(s => s.t === 'trh'),
    kolem = (s: { x: number; z: number }) => T.filter(q => Math.hypot(q.x - s.x, q.z - s.z) < 24).length,
    n = T.slice().sort((a, b) => kolem(b) - kolem(a))[0];
  if (!n || n === T[0]) return;
  const i = E.spots.indexOf(T[0]),
    j = E.spots.indexOf(n);
  E.spots[i] = n;
  E.spots[j] = T[0];
}
/** Poslední úpravy: volná místa pro lidi, start na volné dlaždici, dveře bez překážek. */
export function dokonci(m: Stavitel): Estate {
  const E = m.E,
    L = m.lvl;
  if (E.led) for (const i of m.hladina) L.solid[i] = L.low[i] = 0;
  m.uklid();
  m.nastenka();
  const volne = (x: number, z: number) => L.in(x, z) && !L.solid[L.i(x, z)],
    najdi = (x: number, z: number): [number, number] => {
      for (let d = 0; d < 14; d++)
        for (let a = -d; a <= d; a++)
          for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && volne(x + a, z + b)) return [x + a, z + b];
      return [x, z];
    };
  E.start = najdi(Math.round(E.start![0]), Math.round(E.start![1]));
  for (const e of E.entries) {
    const [a, b] = e.out;
    for (const [x, z] of [e.out, e.tiles[0], [a + (e.side === 'W' ? 1 : 0), b + (e.side === 'W' ? 0 : 1)]] as [number, number][])
      if (L.in(x, z)) L.solid[L.i(x, z)] = 0;
  }
  // kam se od příjezdu nedá dojít, tam lidé nebývají
  const D = L.dosah(E.start[0], E.start[1]);
  E.spots = E.spots
    .map(q => {
      const [x, z] = najdi(q.x, q.z);
      return { x, z, t: q.t };
    })
    .filter(q => D[L.i(q.x, q.z)]);
  // pár zákoutí navíc, ať není na malém místě pusto
  for (let i = 0; E.spots.length < 9 && i < 300; i++) {
    const x = m.r.int(8, L.w - 9),
      z = m.r.int(8, L.h - 9);
    if (!volne(x, z) || !D[L.i(x, z)] || E.spots.some(q => Math.hypot(q.x - x, q.z - z) < 15) || Math.hypot(E.start[0] - x, E.start[1] - z) < 20)
      continue;
    E.spots.push({ x, z, t: m.r.pick(['ranni', 'ulicka', 'silnice', 'zahrada']) });
  }
  // domov druhé generace si hráč vybere sám; zatím ukazuje na první byt
  if (m.domov) {
    E.home = m.domov;
    // u nejbližšího sudu čeká první člověk
    const h = E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)!.out,
      d = (q: { x: number; z: number; t: string }) => Math.hypot(q.x - h[0], q.z - h[1]) + (q.t === 'barel' ? 0 : 60);
    E.spots.sort((a, b) => d(a) - d(b));
    trhDopredu(E);
    return E;
  }
  trhDopredu(E);
  const e = E.entries.find(e => D[L.i(...e.out)]) || E.entries[0];
  E.home = e ? { b: e.b, sec: e.sec, floor: 0, flat: 0 } : { b: 0, sec: 0, floor: 0, flat: 0 };
  return E;
}
export function makeMesto(seed: number, o: MestoO): Estate {
  if (o.vel === 1 || o.typ) {
    const obd = o.obd ?? 0,
      K = STAV[o.kraj] || STAV.stred;
    return dokonci((MALA[o.typ || 'vesnice'] || MALA.vesnice)(seed, K, { ...o, obd }, sezona(o.kraj, obd)));
  }
  return mesto(seed, o);
}
