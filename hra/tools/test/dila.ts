// Velké stavby rostou na svém místě od základů po hotové dílo, na trati se dá všude dojít a v budovách sedí lidé tam, kde mají.
import { nova, konec, over } from './svet';
import { S, dayN, kusy, type St } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { STAVBY5, ST5 } from '../../src/data/moc';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { naUseku, vrakZ } from '../../src/data/zastavky';
import { useky } from '../../src/game/koleje';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { Game } from '../../src/game/game';
import * as M from '../../src/game/moc';
import { mista } from '../../src/game/misto';
import { rozpis } from '../../src/game/provoz';
import { popisUVeci, U_VECI, V_DOMECH } from '../../src/game/uveci';
import { vagonZ } from '../../src/game/zastavky';
import { lepsiNaDruha, proDruha } from '../../src/ui/porovnej';
import { ITEMS } from '../../src/data/items';
import { GB } from '../../src/render/geo';
import { rng } from '../../src/core/rng';
import { hlubina, hotove, MENSI, parcela, stavbaNaMisto, type Nove } from '../../src/world/pridane';
import { addProp, propBox, PROPS, type PropKind } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
import { DOMY, pudorysy } from '../../src/world/domy';
import { bod } from '../../src/game/cinnost';
import type { BK, Bld } from '../../src/world/panelak';

const LETO = 18 * 1440 + 720;
const kryje = (R: number[][] | undefined, a: number, b: number, c: number, d: number) =>
  (R || []).some(q => a < q[2] && c > q[0] && b < q[3] && d > q[1]);

// ——— 1. každé město, kde se dá stavět, má parcelu; hráz jde od břehu ke břehu ———
{
  nova('vorkuta', 4242);
  S.t = LETO;
  for (const c of CITIES) {
    if (c.kraj === 'moskva') continue;
    const L = STAVBY5.filter(s => s.smi(c));
    if (!L.length) continue;
    const E = postav(nove(c.id));
    for (const s of L) {
      const q = parcela(E, s.prop),
        T = `${s.cs}, ${c.cs}`;
      if (s.id === 'prehrada') over(hlubina(E).length, `${T}: hráz tam, kde není řeka`);
      // na pár místech řeku lemují mosty a mola tak hustě, že se hráz nevejde; hra to řekne a nic nezačne
      if (!q) {
        if (s.id !== 'prehrada') over(0, `${T}: není kam`);
        continue;
      }
      const b = propBox({ k: q[0] as PropKind, x: q[1], z: q[2], ry: q[3] });
      over(!kryje(E.roads, b.x, b.z, b.x + b.w, b.z + b.h) || s.id === 'prehrada', `${T}: stojí na silnici`);
      if (s.id === 'prehrada') {
        const R = hlubina(E).find(r => kryje([r], b.x, b.z, b.x + b.w, b.z + b.h))!;
        over(R, `${T}: hráz mimo vodu`);
        const pres = R[2] - R[0] >= R[3] - R[1];
        over(
          pres
            ? (b.z <= R[1] || R[1] <= 1) && (b.z + b.h >= R[3] || R[3] >= E.h - 1)
            : (b.x <= R[0] || R[0] <= 1) && (b.x + b.w >= R[2] || R[2] >= E.w - 1),
          `${T}: hráz nesahá na břeh ${b.x},${b.z},${b.w}x${b.h} řeka ${R}`
        );
      }
      if (s.id === 'trat')
        over(
          kryje(
            E.koleje!.map(k => [k[0] - 46, k[1] - 46, k[2] + 46, k[3] + 46]),
            b.x,
            b.z,
            b.x + b.w,
            b.z + b.h
          ),
          `${T}: lokomotiva daleko od kolejí`
        );
    }
  }
}
// ——— 2. od prvního dne do posledního je to jedna parcela, a po cestě pryč a zpátky taky ———
for (const [mesto, id] of [
  ['tula', 'elektrarna'],
  ['kaluga', 'elektrarna'],
  ['saratov', 'prehrada'],
  ['kyjev', 'trat'],
  ['kyjev', 'vysilac'],
  ['kaluga', 'kosmodrom']
]) {
  const { G } = nova(mesto, 4242),
    s = ST5[id],
    T = `${s.cs}, ${mesto}`;
  S.t = LETO;
  S.svit = { ...S.svit, [mesto]: 1 };
  for (const f of ['stavbaVeMeste', 'vystav', 'neTady', 'bezDvora', 'rubble'] as const) G[f] = (Game.prototype as any)[f];
  G.load();
  G.me = { ...G.me, x: 2, z: 2 };
  const x = M.zacniStavbu(G, s)!;
  over(x, `${T}: nejde začít (${M.stavbaNe(s, mesto)})`);
  if (!x) continue;
  if (id === 'trat') over(x.kam && M.kdeStavba(x).includes('→'), `${T}: neřekne, kam vede`);
  const najdi = (E: any) =>
      E.props.filter(
        (p: any) =>
          !p.off && (p.k === s.prop || p.k === MENSI[s.prop]) && (id === 'kosmodrom' || (p.x === M.parcelaS(x)!.q[1] && p.z === M.parcelaS(x)!.q[2]))
      ),
    kde = najdi(G.city).map((p: any) => [p.x, p.z, p.ry].join());
  over(kde.length === 1, `${T}: stavba je tu ${kde.length}×`);
  let videl = '';
  for (let f = 0; f < s.f.length; f++) {
    const p = najdi(G.city)[0];
    over(p && /^(st|op)\d$/.test(p.txt || '') && p.txt.endsWith(String(f)), `${T}: v etapě ${f} vypadá jako ${p?.txt}`);
    over(p && [p.x, p.z, p.ry].join() === kde[0], `${T}: etapa ${f} je jinde`);
    over(p.txt !== videl, `${T}: etapa ${f} vypadá jako ta před ní`);
    videl = p.txt;
    // zápisník chce jen to, co ještě chybí, a zaplacená etapa nic
    over(M.chybiStavbe(x).length === M.cenaFaze(s, f).length, `${T}: zápisník v etapě ${f} neřekne, co chybí`);
    S.inv = M.cenaFaze(s, f).map(([i, n]) => kusy(i, n));
    over(M.navez(G, x) > 0 && x.do, `${T}: etapa ${f} se nerozběhla`);
    over(!M.chybiStavbe(x).length, `${T}: po zaplacení etapy ${f} chce zápisník materiál znovu`);
    const E = postav(S.cities[mesto]);
    over(
      najdi(E).length === 1 && [najdi(E)[0].x, najdi(E)[0].z, najdi(E)[0].ry].join() === kde[0],
      `${T}: po návratu do města stojí etapa ${f} jinde`
    );
    const pin = mista(G).find(m => m.id === 'stavba' + id);
    if (id !== 'kosmodrom' || M.parcelaS(x)!.q[1] >= 0)
      over(pin && G.city.lvl.free(pin.p[0], pin.p[1]), `${T}: stavba není na plánu nebo se k ní nedá dojít`);
    while (!x.hotovo && x.do && dayN() < x.do) ((S.t += 1440), M.denMoci(G, []));
  }
  over(x.hotovo, `${T}: nedostavělo se`);
  const p = najdi(G.city)[0];
  over(p && p.on && (p.txt || '') === hotove(s.prop) && [p.x, p.z, p.ry].join() === kde[0], `${T}: hotové stojí jinde nebo jinak (${p?.txt})`);
  over(!G.city.props.some((q: any) => !q.off && q.k === 'staveniste' && q.x === p.x), `${T}: zbylo staveniště`);
}
// ——— 3. etapy se liší i na pohled: díla přibývá ———
for (const s of STAVBY5)
  for (const k of [s.prop, MENSI[s.prop]].filter(Boolean)) {
    const vyska = (txt: string) => {
      const g = new GB(5);
      addProp(g, k as PropKind, 5, { on: true, txt });
      let n = 0;
      // výšku dělá zdivo, ne jeřáb: počítají se plochy
      for (let i = 1; i < g.pos.length; i += 3) n = Math.max(n, g.pos[i]);
      over(g.pos.every(Number.isFinite), `${k} ${txt}: kresba má díru`);
      return [n, g.pos.length];
    };
    const V = ['st0', 'st1', 'st2', 'st3'].map(vyska);
    for (let i = 1; i < 4; i++) over(V[i][1] !== V[i - 1][1], `${k}: etapy ${i - 1} a ${i} vypadají stejně`);
    over(PROPS[k as PropKind].solid, `${k}: dá se projít skrz`);
  }
// ——— 4. trať: od příjezdu se v každém období dojde ke každému domu, most stojí, závora hlídá cestu ———
{
  nova('vorkuta', 4242);
  const Z = useky().flatMap(u => naUseku(u[0], u[1])),
    L = (t: string, n: number) => Z.filter(z => z.typ === t).slice(0, n);
  for (const po of [false, true])
    for (const den of [4, 18]) {
      S.t = den * 1440 + 720;
      for (const z of [...L('z_most', 30), ...L('z_prejezd', 14), ...L('z_vrak', 16)]) {
        S.zast = po ? ({ [z.id]: 1 } as any) : {};
        const E = postav(nove(z.id)),
          D = E.lvl.dosah(E.start![0], E.start![1]),
          T = `${z.cs} ${z.id}, den ${den}${po ? ', opraveno' : ''}`,
          je = (k: string) => E.props.filter(p => (p.k as string) === k && !p.off);
        for (const e of E.entries) over(D[E.lvl.i(...e.out)], `${T}: k domu se nedá dojít`);
        if (z.typ === 'z_most') over(je('most_trat').length === 1 && !!je('most_trat')[0].broken === !po, `${T}: most chybí nebo nesedí jeho stav`);
        if (z.typ === 'z_prejezd') {
          const R = E.roads.find(q => q[3] - q[1] > q[2] - q[0])!;
          over(je('zavora').length === 2, `${T}: závor je ${je('zavora').length}`);
          for (const p of je('zavora')) {
            const [a] = bod(p as any, 0, 0.55),
              [b] = bod(p as any, 2.3, 0.55);
            over(b > R[0] && b < R[2] && Math.abs(b - (R[0] + R[2]) / 2) < Math.abs(a - (R[0] + R[2]) / 2), `${T}: rameno závory míří od cesty`);
            over(!po || !p.broken, `${T}: po opravě je závora zlomená`);
          }
        }
        if (z.typ === 'z_vrak') {
          over(vagonZ(z).id === vrakZ(z.id), `${T}: dostaneš jiný vagon`);
          over(po ? !je('vagon_vrak').length : je('vagon_vrak')[0]?.txt === vrakZ(z.id), `${T}: u kolejí neleží vagon, který se dá zachránit`);
          over(je('vagon_nakladni').length && je('vagon_lezi').length, `${T}: s vrakem zmizely i cizí vagony`);
        }
      }
    }
}
// ——— 5. budovy: učí se děti, které mají učitelku, u stolu je židle a v kostele se kouká k oltáři ———
{
  const { G } = nova('tula', 4242),
    dum = (kind: BK, s: number, styl: string): Bld => {
      const r = rng(s * 77 + 5),
        floors = r.int(...DOMY[kind].p),
        pl = pudorysy(kind, r, 1, floors, {}),
        T = pl.patra?.[0] || pl.tpl;
      return { id: 0, kind, x: 0, z: 0, dir: 0, L: T[0].rows[0].length, D: T[0].rows.length, floors, ...pl, styl, ruin: 0.3, lit: 1, seed: s } as any;
    },
    patra = (b: Bld, zije: boolean) =>
      Array.from({ length: b.floors }, (_, f) => new Floor(b, 0, f, 900 + b.seed, { kraj: b.styl, zije, gone: {} } as any));
  S.cities.tula.lidi = 90;
  let deti = 0,
    stolu = 0,
    lavic = 0;
  for (let s = 0; s < 16; s++) {
    const kraj = KRAJE_SVAZU[s % KRAJE_SVAZU.length].id;
    S.cities.tula.pristav = [{ b: 0, k: 'skola', ok: 1 }] as any;
    for (const F of patra(dum('skola', s, kraj), true)) {
      const L = rozpis(G as any, F, 10),
        uci = new Set(L.filter(q => q.r.sl === 'hodina').map(q => q.m.room));
      for (const q of L.filter(q => q.r.dite)) {
        const R = F.rooms.find(R => R.id === q.m.room)!;
        deti++;
        over((R.type as string) !== 'trida' || uci.has(R.id), `škola ${s}: dítě sedí ve třídě bez učitelky`);
      }
      for (const id of uci) {
        const zaku = L.filter(q => q.r.dite && q.m.room === id && q.m.na === 'lavice_skolni').length,
          mist = F.puts.filter(p => (p.k as string) === 'lavice_skolni' && p.room === id && !p.broken).length * 2;
        over(L.some(q => q.r.dite && q.m.room === id) || mist < 4, `škola ${s}: učitelka učí prázdnou třídu (${mist} míst)`);
        over(mist < 4 || zaku < mist, `škola ${s}: hráč si nemá kam sednout`);
      }
    }
    for (const zije of [true, false])
      for (const kind of ['hotel', 'kino', 'nadrazi', 'skola'] as BK[])
        for (const F of patra(dum(kind, s, kraj), zije))
          for (const R of F.rooms.filter(R => (R.type as string) === 'jidelna')) {
            const V = F.puts.filter(p => p.room === R.id),
              st = V.filter(p => p.k === 'stul' && !p.broken),
              u = st.filter(t => V.some(z => z.k === 'zidle' && Math.abs(z.x - t.x) < 1 && Math.abs(z.z - t.z) < 1.1));
            stolu += st.length;
            over(
              zije ? u.length === st.length : !st.length || u.length,
              `${kind} ${s}, jídelna${zije ? ' obydlená' : ''}: židli má ${u.length} stolů z ${st.length}`
            );
          }
    for (const styl of ['kavkaz', 'pobalti']) {
      const F = patra(dum('kostel', s, styl), false)[0],
        O = F.rooms.find(R => (R.type as string) === 'oltar'),
        N = F.rooms.find(R => (R.type as string) === 'chram');
      if (!O || !N) continue;
      const k = [(O.x0 + O.x1 - N.x0 - N.x1) / 2, (O.z0 + O.z1 - N.z0 - N.z1) / 2];
      for (const p of F.puts.filter(p => p.room === N.id && (p.k as string) === 'lavice_kostel')) {
        lavic++;
        const [a, b] = bod(p as any, 0, 1);
        over((a - p.x) * k[0] + (b - p.z) * k[1] > 0, `kostel ${s} (${styl}): lavice zády k oltáři`);
      }
    }
  }
  over(deti > 20 && stolu > 20 && lavic > 20, `málo k měření: ${deti} dětí, ${stolu} stolů, ${lavic} lavic`);
}
// ——— 6. popisek u věci řekne, co se stane, a výběr pro parťáka začíná tím, co by vybrala hra ———
for (const k of U_VECI) over((popisUVeci(k)!.min > 0 || !V_DOMECH.includes(k)) && popisUVeci(k)!.t.length > 8, `${k}: popisek neřekne, co to dá`);
{
  nova('vorkuta', 4242);
  const r = rng(12);
  for (const sl of ['zbran', 'hlava', 'telo', 'vesta', 'boty', 'batoh'])
    for (let i = 0; i < 30; i++) {
      const D = Object.keys(ITEMS).filter(id => ITEMS[id].slot === sl);
      if (!D.length) break;
      const L = Array.from({ length: 15 }, () => ({ ...kusy(r.pick(D), 1), q: r.int(0, 3) }) as St),
        v = lepsiNaDruha(sl, L);
      over(L.slice().sort(proDruha(sl)).slice(0, 12).includes(v!), `${sl}: mezi nejlepšími chybí kus, který by hra vybavila`);
    }
}
konec();
