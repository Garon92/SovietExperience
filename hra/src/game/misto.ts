// Místa ve městě, kam se dá poslat jedním klikem z mapy: tržiště, auta, nádraží, nádrž…
import { kVagonu, lideVeVagonu, veVagonu, zaklepej } from './vagon';
import type { Hra } from './base';
import { S, cityS, dayN } from '../core/state';
import type { P2 } from '../world/level';
import type { Entry } from '../world/estate';
import type { Unit } from './units';
import { autaTu } from './obchod';
import { AUT, poKoleji } from '../data/auta';
import { uCekarny, zajizdi } from './nadrazi';
import { otevriHlas } from './uhlasu';
import { kdeStat, pohNaPlanu, uPohledu } from './pohlednice';
import { kolikJe, odlozeno, uNohou, type Odlozeno } from './odlozene';
import { jmenoDomu, jmenoPatra } from '../world/domy';
import { naVlaku } from './souprava';
import { DRUHY_P } from '../data/podzemi';
import { druhTady, jmenoMistnosti, vylez, vylezyDole } from './podzemi';
import { txTrafa } from '../world/pridane';
import { spech, zautoc } from './plizeni';
import { KRAJ } from '../data/kraje';
import { svitiPav } from './moskva-vystava';
import { ST5 } from '../data/moc';
import { MENSI } from '../world/pridane';
import { propBox, type PropKind } from '../world/props';
import { mn } from '../core/rod';
import { mistaNaPlan } from './vzpominky';
import { adresa } from './adresa';
/** Je k-tá trafostanice téhle čtvrti opravená? Ptá se záznamu města, ne nápisu z doby, kdy se město stavělo. */
export const opravenaT = (k: number) => !!((cityS().trafo || 0) & (1 << k));
export interface Misto {
  id: string;
  cs: string;
  ic: string;
  p: P2;
  t: string;
  /** odložené věci na ulici: která hromádka nebo skříň se má otevřít */ vec?: string;
  /** odložené věci v domě: po patrech, v čem přesně leží */ uvnitr?: Odlozeno;
  /** kam klik dovede, když to není rovnou k té věci */ kam?: string;
}
export function mista(G: Hra): Misto[] {
  const o: Misto[] = [],
    C = G.city,
    t = C.spots.find(s => s.t === 'trh');
  if (t) o.push({ id: 'trh', cs: 'Tržiště', ic: 'scales', p: [t.x, t.z], t: 'Zboží, zakázky a peníze.' });
  const nd = uCekarny(C);
  if (nd)
    o.push({
      id: 'nadrazi',
      cs: 'Nádraží',
      ic: 'train',
      p: nd,
      t: zajizdi() ? 'Staví tu vlaky. Je tu jízdní řád, jízdenky i tvoje vlaky.' : 'Vlaky sem nejezdí, trať je rozbitá. Tady se domluví oprava.'
    });
  // nástěnek může být ve městě víc, ta hlavní visí u trhu
  const kTrhu = (p: { x: number; z: number }) => (t ? Math.hypot(p.x - t.x, p.z - t.z) : 0),
    n = C.props.filter(p => (p.k as string) === 'nastenka' && !p.off).sort((a, b) => kTrhu(a) - kTrhu(b))[0];
  if (n) o.push({ id: 'nastenka', cs: 'Nástěnka', ic: 'quest', p: [Math.floor(n.x), Math.floor(n.z) + 1], t: 'Lístky s prací a odměnou.' });
  const a = C.spots.find(s => s.t === 'auta') || C.spots.find(s => s.t === 'garaze');
  if (a)
    o.push({
      id: 'auta',
      cs: 'Autoplac',
      ic: 'truck',
      p: [a.x, a.z],
      t: autaTu().length ? 'Auta na prodej, opravy a správa tvých aut.' : 'Auta na prodej a na cestu.'
    });
  // vlastní auto parkuje u domu nebo tam, kde ho hráč nechal
  for (const v of G.vozy?.L.values() || [])
    if (!v.vrak && !poKoleji(v.t))
      o.push({
        id: 'voz' + v.id,
        cs: S.auta?.find(a => a.id === v.id)?.jm || AUT[v.t].cs,
        ic: AUT[v.t].ic,
        p: [Math.round(v.x - 0.5), Math.round(v.z - 0.5)],
        t: v.t === 'lod' ? 'Kotví tu.' : 'Tady stojí.'
      });
  for (const s of C.spots)
    if ((s as any).cs)
      o.push({
        id: s.t,
        cs: (s as any).cs,
        ic: (s as any).ic || 'eye',
        p: [s.x, s.z],
        t: s.t.startsWith('trafo') ? txTrafa(opravenaT(+s.t.slice(5))) : (s as any).tx || ''
      });
  const v = veVagonu(G.c) && C.props.find(p => p.okl === 'vagon' && !p.off);
  if (v)
    o.push({
      id: 'vagon',
      cs: 'Vagon z vlaku',
      ic: 'train',
      p: kVagonu(C, v)[0] || [Math.floor(v.x), Math.floor(v.z) + 2],
      t: `${lideVeVagonu(G.c)} na opravený vchod.`
    });
  // byty, které jejich lidé otevřeli ostatním
  for (const q of mistaNaPlan(G.c)) {
    const [b, s] = q.k.split('/').map(Number),
      e = C.entries.find(e => e.b === b && e.sec === s);
    if (e) o.push({ id: 'lid' + q.k, cs: q.cs, ic: q.ic, p: [e.out[0], e.out[1]], kam: 'ke vchodu', t: `${adresa(G, q.k)}. Vede: ${q.jm}.` });
  }
  // pavilony výstaviště: dovnitř se nechodí, ale ke každému se dá dojít
  for (const q of C.vyst?.pav || [])
    o.push({
      id: 'pav' + q.k,
      cs: KRAJ[q.k].cs,
      ic: KRAJ[q.k].ic,
      p: [Math.floor(q.x), Math.floor(q.z)],
      t: svitiPav(q.k) ? 'Pavilon svítí.' : 'Pavilon je tmavý.'
    });
  // kudy se leze do podzemí; zrezlé poklopy se ukážou, až povolí
  const D = druhTady(),
    pz = D && G.c.pz;
  if (pz)
    for (const i of pz.o)
      if (pz.p[i])
        o.push({
          id: 'podz' + i,
          cs: DRUHY_P[D].cs,
          ic: 'podzemi',
          p: [Math.round(pz.p[i][0]), Math.round(pz.p[i][1]) + 1],
          t: pz.x ? 'Podzemím se odtud dostaneš k ostatním poklopům.' : 'Poklopem se tu dá slézt pod město.'
        });
  // velké stavby: kde rostou a jak dlouho to ještě potrvá
  for (const x of S.moc?.st || []) {
    const D = ST5[x.id],
      q = G.c.nove?.find(q => q[4] !== undefined && q[1] >= 0 && (q[0] === D.prop || q[0] === MENSI[D.prop]));
    // u hotové rampy už stojí její vlastní značka
    if (!q || (x.hotovo && D.prop === 'rampa')) continue;
    const { x: X, z: Z, w, h } = propBox({ k: q[0] as PropKind, x: q[1], z: q[2], ry: q[3] }),
      okraj: P2[] = [];
    for (let i = X - 1; i <= X + w; i++) okraj.push([i, Z + h], [i, Z - 1]);
    for (let j = Z; j < Z + h; j++) okraj.push([X + w, j], [X - 1, j]);
    const p = okraj
      .filter(([i, j]) => C.lvl.in(i, j) && C.lvl.free(i, j))
      .sort((a, b) => Math.hypot(a[0] - q[1], a[1] - Z - h) - Math.hypot(b[0] - q[1], b[1] - Z - h))[0];
    o.push({
      id: 'stavba' + x.id,
      cs: D.cs,
      ic: D.ic,
      p: p || [Math.floor(q[1]), Math.floor(q[2])],
      t: x.hotovo
        ? D.t
        : `${D.f[x.f][0]}, ${x.f + 1}. ze ${D.f.length}. ${x.do ? `Ještě ${mn(Math.max(1, x.do - dayN()), 'den', 'dny', 'dní')}.` : 'Čeká na materiál.'}`
    });
  }
  for (const q of pohNaPlanu(G)) o.push({ id: 'poh' + q.p.id, cs: q.p.cs, ic: 'foto', p: [q.x, q.z], t: 'Máš odtud pohlednici.' });
  odlozeno(G.c).forEach((q, i) => {
    const en = q.dum && C.entries.find(e => e.b === q.dum![0] && e.sec === q.dum![1]),
      b = q.box ? C.lvl.boxes.find(b => b.id === q.box) : undefined,
      p = q.p || en?.out || (b && ([Math.round(b.x + b.w / 2 - 0.5), b.z + b.d] as const)),
      patra = [...(q.patra || [])].sort((a, b) => a[0] - b[0]),
      // na jednom patře stačí patro, na víc patrech se řekne, kolik toho kde je
      kde =
        patra.length > 1 ? patra.map(([f, L]) => `${jmenoPatra(f)} ${L.reduce((a, s) => a + s.n, 0)}×`).join(', ') : jmenoPatra(patra[0]?.[0] || 0);
    if (p)
      o.push({
        id: 'odl' + i,
        cs: 'Odložené věci',
        ic: 'crate',
        p: [p[0], p[1]],
        vec: q.k,
        uvnitr: q.dum && q,
        kam: !q.dum
          ? undefined
          : !vTomDome(G, q)
            ? 'ke vchodu'
            : q.v!.has(G.floor!.f)
              ? 'až k nim'
              : nejbliz(G, q)
                ? `na ${jmenoPatra(nejbliz(G, q))}`
                : 'do přízemí',
        t:
          kolikJe(q.L) +
          '. ' +
          (q.dum
            ? vTomDome(G, q) && q.v!.has(G.floor!.f)
              ? `Tady na patře: ${veCem(G, q.v!.get(G.floor!.f)!)}.${patra.length > 1 ? ` Celkem ${kde}.` : ''}`
              : `${jmenoDomu(C.blds[q.dum[0]], q.dum[1])}, ${kde}.`
            : b
              ? `${b.cs} na ulici.`
              : 'Leží na ulici.')
      });
  });
  return o;
}
/** Stojí hráč v tom domě a vchodě, kde ty věci leží? */
const vTomDome = (G: Hra, q: Odlozeno) => !!G.floor && !naVlaku() && G.floor.b.id === q.dum![0] && G.floor.sec === q.dum![1];
/** Patro s jeho věcmi, na které je to odsud nejmíň schodů. */
const nejbliz = (G: Hra, q: Odlozeno) => [...q.v!.keys()].sort((a, b) => Math.abs(a - G.floor!.f) - Math.abs(b - G.floor!.f))[0];
/** V čem na tomhle patře jeho věci leží: „Pračka (koupelna), Skříň (ložnice)“. */
const veCem = (G: Hra, K: string[]) =>
  K.map(k => {
    const b = G.lvl.boxes.find(b => b.id === k),
      r = b && jmenoMistnosti(G.floor!.rooms[b.room!]?.type);
    return !b || k.startsWith('pytel') ? 'hromádka na zemi' : b.cs.toLowerCase() + (r ? ` (${r.toLowerCase()})` : '');
  }).join(', ');
/** U kterých skrýší už hráč na tuhle značku byl. Než se zajde ke všem, k žádné se nevrací. */
let obesel: string[] = [];
/** Ke svým věcem v domě, ve kterém hráč je: po schodech na to patro a rovnou k nim. S každým dalším kliknutím k jiným. */
function vDome(G: Hra, q: Odlozeno, beh: boolean) {
  const F = G.floor!,
    f = q.v!.has(F.f) ? F.f : nejbliz(G, q);
  if (f !== F.f) return G.naPatro(f, beh, () => vDome(G, q, beh));
  const L = G.lvl,
    ja: P2 = [G.me.x, G.me.z],
    K = q
      .v!.get(f)!
      .map(k => {
        const b = L.boxes.find(b => b.id === k),
          // skříň, kterou mezitím někdo odnesl, stála tam, co má v názvu
          p = (b ? [b.x, b.z] : (/(\d+),(\d+)(\||$)/.exec(k) || [0, ...ja]).slice(1, 3).map(Number)) as P2;
        // měří se k celému nábytku, stejně jako když ho hráč otvírá: pohovka má dvě pole a stačí dojít k jednomu
        return { k, b, p, d: L.mine(() => L.path(ja, b ? G.boxTiles(b) : p, { near: true, shut: true }))?.length ?? 999 };
      })
      .sort((a, b) => a.d - b.d),
    dal = () => K.find(x => x.d < 999 && !obesel.includes(x.k));
  // u čeho hráč právě stojí, to už našel; když obešel všechno, začíná se znovu
  if (K.length > 1 && !dal()) obesel = K.filter(x => !x.d).map(x => x.k);
  const cil = (K.length > 1 && (K.find(x => x.d > 0 && x.d < 999 && !obesel.includes(x.k)) || dal())) || K[0];
  obesel.push(cil.k);
  if (cil.b) void G.search(cil.b, beh);
  else G.act(L.in(...cil.p) ? [cil.p] : [ja], true, () => {}, beh);
}
/** Už hráč ten dům aspoň z jedné strany viděl? Neznámé domy jsou na plánu jen půdorys. */
export function znamDum(G: Hra, b: { id: number; x: number; z: number; dir: number; L: number; D: number }): boolean {
  const l = G.city.lvl,
    M = G.view.mask,
    w = b.dir ? b.D : b.L,
    h = b.dir ? b.L : b.D,
    vid = (x: number, z: number) => {
      const X = Math.floor(b.x + x),
        Z = Math.floor(b.z + z);
      return l.in(X, Z) && M[l.i(X, Z) * 4 + 1] > 60;
    };
  for (let i = -1; i <= w; i += 3) if (vid(i, -1) || vid(i, h)) return true;
  for (let j = -1; j <= h; j += 3) if (vid(-1, j) || vid(w, j)) return true;
  return b.id === G.c.base.b;
}
/** Dojde na místo a otevře, co tam je. */
export function dojdi(G: Hra, id: string, beh = spech(G)) {
  if (naVlaku()) return zVlakuPak(G, () => dojdi(G, id, beh));
  const m = mista(G).find(x => x.id === id);
  if (!m) return;
  if (id.startsWith('lid')) return keDverim(G, { out: m.p }, beh);
  // pohlednice se nefotí ze středu budovy, ale odkudkoliv, odkud to sedí
  if (id.startsWith('poh')) {
    const p = id.slice(3),
      tady = () => {
        const q = uPohledu(G);
        return !!q?.tady && q.p.id === p;
      },
      hotovo = () => tady() && otevri(G, id);
    return zvenku(G, () => (tady() ? hotovo() : G.act(kdeStat(G, p), false, hotovo, beh)), undefined, beh);
  }
  // ke svým věcem až na dosah, a otevřou se právě ty, na které se na plánu kliklo, i když je vedle jiná hromádka
  if (m.uvnitr && vTomDome(G, m.uvnitr)) return vDome(G, m.uvnitr, beh);
  if (m.vec) return zvenku(G, () => keSvemu(G, m, beh), m.p, beh);
  const voz = id.startsWith('voz') && G.vozy?.L.get(id.slice(3));
  if (voz)
    return zvenku(
      G,
      () =>
        G.act(
          voz.pl.map(i => [i % G.city.lvl.w, Math.floor(i / G.city.lvl.w)] as P2),
          true,
          () => otevri(G, id),
          beh
        ),
      undefined,
      beh
    );
  zvenku(
    G,
    () =>
      G.act(
        [
          [m.p[0], m.p[1]],
          [m.p[0] + 1, m.p[1]],
          [m.p[0], m.p[1] + 1],
          [m.p[0] - 1, m.p[1]],
          [m.p[0], m.p[1] - 1]
        ],
        true,
        () => otevri(G, id),
        beh
      ),
    m.p,
    beh
  );
}
/** Dojde k odložené hromádce nebo skříni na ulici a otevře ji. Stoupne si tam, odkud i batoh ukáže právě ji. */
function keSvemu(G: Hra, m: Misto, beh: boolean) {
  const L = G.city.lvl,
    k = m.vec!,
    b = L.boxes.find(b => b.id === k);
  if (!b) return void G.act(G.around1(m.p[0], m.p[1]), false, () => {}, beh);
  const q = (
    [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0]
    ] as P2[]
  )
    .map(([x, z]): P2 => [b.x + x, b.z + z])
    .filter(
      ([x, z]) => L.in(x, z) && L.free(x, z) && uNohou(G as any, x, z) === k && L.path([x, z], [b.x, b.z], { near: true, max: 40 })?.length === 0
    );
  if (!q.length || !L.mine(() => L.path([G.me.x, G.me.z], q, { near: false, shut: true }))) return void G.search(b, beh);
  G.act(q, false, () => void G.search(b, beh), beh);
}
/** Dojde k místu na ulici, a když je u něj, udělá `pak`. */
export const dojdiK = (G: Hra, [x, z]: P2, pak = () => {}) => zvenku(G, () => G.act(G.around1(x, z), false, pak, spech(G)), [x, z]);
/** Dojde ke dveřím vchodu a zůstane před nimi stát. */
export const keDverim = (G: Hra, en: { out: P2 }, beh = spech(G)) => zvenku(G, () => G.act(en.out, false, () => {}, beh), en.out, beh);
/** Do svého domu: ulicí ke vchodu a dovnitř. */
export const doDomu = (G: Hra, en: Entry, beh = spech(G)) => zvenku(G, () => G.act(en.out, false, () => G.enter(en), beh), en.out, beh);
/** Až k sobě domů a tam `pak`: ulicí ke vchodu, po schodech na své patro a ke svým dveřím. `adresa` = do kterého z vlastních bytů, když na tom záleží. */
export function domuPak(G: Hra, pak: () => void, beh = spech(G), adresa?: string) {
  const [b0, s0, f0, n0] = (adresa || '').split('/').map(Number),
    b = adresa ? { b: b0, sec: s0, floor: f0, flat: n0 } : cityS().base,
    F = G.floor;
  if (adresa ? F?.b.id === b.b && F.sec === b.sec && F.f === b.floor && G.room()?.flat === b.flat : G.isHome()) return pak();
  const en = G.city.entries.find(e => e.b === b.b && e.sec === b.sec),
    dal = () => domuPak(G, pak, beh, adresa);
  if (!en) return;
  if (!F || F.b.id !== b.b || F.sec !== b.sec)
    return zvenku(
      G,
      () =>
        G.act(
          en.out,
          false,
          () => {
            G.enter(en);
            az(G, () => !!G.floor, dal);
          },
          beh
        ),
      en.out,
      beh
    );
  if (F.f !== b.floor) {
    if (!adresa && F.f >= 0 && F.f < b.floor) G.kSobe(beh);
    else G.naPatro(b.floor, beh, () => {});
    return az(G, () => G.floor?.f === b.floor, dal);
  }
  const d = G.lvl.doors.find(d => d.kind === 'byt' && d.flat === b.flat);
  if (!d) return pak();
  G.atDoor(d, beh);
  az(G, () => (adresa ? G.room()?.flat === b.flat : G.isHome()), pak);
}
/** Proč se odsud nedá vyrazit do ulic rovnou: z metra a ze štoly se musí napřed ven. '' = dá. */
export function procNeVen(G: Hra, kam?: P2): string {
  const F = G.floor;
  if (naVlaku()) return S.vlak?.j ? 'Vlak jede' : '';
  if (!F || F.f >= 0 || (F.up && F.b.stanic == null)) return '';
  const v = vylezyDole(G, kam)[0];
  return v && v.i >= 0 ? '' : 'Nejdřív vyjdi ven';
}
/** Udělá něco venku; kdo je v domě, nejdřív z něj vyjde. Klik nebo klávesa cestu zruší. */
/** Z vlaku se nejdřív vystoupí a cesta začne až na nástupišti. Za jízdy to nejde a hra to řekne. */
function zVlakuPak(G: Hra, jdi: () => void) {
  G.exit();
  if (S.vlak?.j) return;
  az(G, () => !naVlaku() && !G.lock && !G.floor, jdi);
}
export function zvenku(
  G: Hra,
  jdi: () => void,
  /** kam se venku jde: z podzemí se vyleze tím poklopem, od kterého je to blíž */ kam?: P2,
  beh = spech(G)
) {
  if (naVlaku()) return zVlakuPak(G, jdi);
  if (!G.floor) return jdi();
  const F = G.floor,
    b = cityS().base,
    v = vylezyDole(G, kam)[0];
  if (v && v.i >= 0) {
    G.act(v.at, false, () => vylez(G, v.i), beh);
    return az(G, () => !G.floor && !G.lock, jdi);
  }
  // ze sklepa i ze štoly se vyjde po schodech, z metra vede cesta jinudy
  const ne = procNeVen(G, kam);
  if (ne) return G.ui.toast(ne, 'exit', -1);
  // s nepřítelem na dohled se nezmizí rovnou: musí se dojít až ke dveřím
  if (!G.hrozi() && F.f >= 0 && ((F.b.id === b.b && F.sec === b.sec) || !F.f)) G.exit();
  else G.ven(beh);
  az(G, () => !G.floor, jdi);
}
/** Pustí se do soupeře. Kdo je moc daleko, k tomu napřed doběhne, i když se hýbe. */
export function napadni(G: Hra, u: Unit) {
  if (G.mode !== 'volno' || G.lock) return;
  const boj = () => zautoc(G, u),
    dost = () => G.naDosah(u),
    // až těsně k němu: místo jen „poblíž“ může být za zdí ve vedlejším pokoji
    bez = () => ((x = u.x), (z = u.z), G.act([u.x, u.z], true, () => {}, spech(G) || !!u.angry));
  let x = 0,
    z = 0;
  if (dost()) return boj();
  if (!bez()) return;
  const konec = () => {
      clearInterval(t);
      removeEventListener('pointerdown', konec, true);
      removeEventListener('keydown', konec, true);
    },
    t = setInterval(() => {
      if (G.mode !== 'volno' || u.st === 'mrtvy' || u.side !== 'zly' || !G.units.includes(u)) return konec();
      if (G.lock) return;
      if (dost()) return (konec(), boj());
      if ((!G.me.path.length || Math.hypot(u.x - x, u.z - z) > 2) && !bez()) konec();
    }, 120);
  setTimeout(() => {
    addEventListener('pointerdown', konec, true);
    addEventListener('keydown', konec, true);
  }, 50);
}
/** Při nájezdu: rovnou na toho nejbližšího, kdo ještě neutíká. */
export function doNich(G: Hra) {
  const L = (G.rd?.foes || []).filter(u => u.st !== 'mrtvy' && u.side === 'zly'),
    q = (u: Unit) => u.dist(G.me) + (u.raid?.flee ? 30 : 0);
  if (L.length) napadni(G, L.sort((a, b) => q(a) - q(b))[0]);
}
/** Počká, až platí `kdy`, a pak udělá `pak`. Klik, klávesa, rvačka nebo zastavení to zruší. */
export function az(G: Hra, kdy: () => boolean, pak: () => void) {
  const t0 = performance.now(),
    konec = () => {
      clearInterval(t);
      removeEventListener('pointerdown', zrus, true);
      removeEventListener('keydown', zrus, true);
    },
    zrus = () => {
      if (!G.ui.cur) konec();
    };
  let stoji = 0;
  const t = setInterval(() => {
    // po cestě se objevil někdo zlý, nebo se postava zastavila
    if (G.ui.cur === 'rules') return void (stoji = 0);
    stoji = G.lock || G.goalAct || G.me.path.length ? 0 : stoji + 60;
    if (G.mode !== 'volno' || stoji > 1800 || performance.now() - t0 > 120000) return konec();
    if (G.lock || !kdy()) return;
    konec();
    setTimeout(pak, 260);
  }, 60);
  setTimeout(() => {
    addEventListener('pointerdown', zrus, true);
    addEventListener('keydown', zrus, true);
  }, 50);
}
export function otevri(G: Hra, id: string) {
  if (G.mode !== 'volno') return;
  if (id === 'trh') G.ui.trh();
  else if (id === 'auta') G.ui.auta();
  else if (id.startsWith('voz')) G.ui.auta(id.slice(3));
  else if (id === 'nastenka') G.ui.board();
  else if (id === 'nadrazi') G.ui.nadrazi();
  else if (id === 'hlas') void otevriHlas(G);
  else if (id === 'vagon') zaklepej(G);
  else if (id === 'rampa') G.ui.rampa();
  else if (id.startsWith('trafo')) G.ui.trafo(+id.slice(5));
  else if (id.startsWith('poh')) G.ui.pohled(id.slice(3));
  else if (id.startsWith('pav')) (G.ui as any).vystava(id.slice(3));
  else if (id.startsWith('stavba')) G.ui.velkeStavby();
}
void S;
