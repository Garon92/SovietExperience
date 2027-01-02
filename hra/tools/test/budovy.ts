// Veřejné budovy uvnitř: patra na sebe sedí, do každé místnosti se dá dojít, nic není prázdné a dvě školy nejsou stejné.
import { DOMY, pudorysy } from '../../src/world/domy';
import { CHODBOVE } from '../../src/world/pudorysy2';
import { PODOBY_VSE } from '../../src/world/zarizeni-verejne';
import { VYJEVY } from '../../src/world/vyjevy';
import { Zarizovac } from '../../src/world/najemnici';
import { PROPS } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
import { RT_CS } from '../../src/world/plan';
import type { BK, Bld } from '../../src/world/panelak';
import { hash, rng } from '../../src/core/rng';
import { newSave, setS } from '../../src/core/state';
import { Game } from '../../src/game/game';
import { POV } from '../../src/data/postava';

const DRUHY =
    'skola poliklinika nemocnice urad hotel lazne nadrazi kasarna laborator veznice elektrarna kulturak tovarna gastronom kino sklad trznice hangar dul lod p5 vez stalinka'.split(
      ' '
    ) as BK[],
  /** tudy se jen prochází, prázdno tam patří */ PRUCHOD = new Set(['schody', 'chodba', 'chodba_h', 'chodba_b', 'chodba_l', 'paluba']),
  KRAJE = ['sever', 'stred', 'asie', 'pobalti', 'ukraj'];
let zle = 0,
  pater = 0,
  mistnosti = 0;
const vady = new Map<string, number>(),
  chyba = (t: string) => (zle++, vady.set(t, (vady.get(t) || 0) + 1)),
  byly = new Set<string>(),
  videt = new Map<string, number>(),
  prazdne = new Map<string, [number, number]>();
setS(null as any);
const start = Game.fresh('vorkuta', 5, 1, 'zima' as any, { kraj: 'sever', vel: 2, prvni: true } as any);
newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: 'sever', str: [], a: { ...(POV as any).hornik.a } } as any, 5, 'vorkuta', start);

const KUSU = +(process.env.N || 14);
for (const kind of DRUHY) {
  const d = DOMY[kind],
    // úřad má dvě různá průčelí a nejvíc podob, chce větší vzorek
    N = kind === 'urad' ? KUSU * 2 : KUSU,
    podoby = new Set<string>();
  for (let s = 0; s < N; s++) {
    const r = rng(hash(kind + s)),
      floors = r.int(...d.p),
      pl = pudorysy(kind, r, 1, floors, {}),
      T = pl.patra?.[0] || pl.tpl,
      kraj = KRAJE[s % KRAJE.length],
      b = {
        id: s,
        kind,
        x: 0,
        z: 0,
        dir: 0,
        L: T[0].rows[0].length,
        D: T[0].rows.length,
        floors,
        ...pl,
        secW: 16,
        seed: r.int(1, 1e9),
        ruin: r.f(0, 0.9),
        // v malých městech bývá pošta i v domku obchodu
        name: (kind === 'gastronom' ? [...d.n!, 'ПОЧТА'] : d.n)?.[s % (d.n!.length + +(kind === 'gastronom'))],
        no: 12,
        styl: kraj,
        y0: 0
      } as unknown as Bld;
    const byt = !!d.byty; // u bytových domů jen sklep, byty hlídá zkouška byty
    podoby.add((byt ? pl.pod! : T).map(t => t.rows.map(q => [...q].map(c => t.map[c]).join()).join('|')).join('#'));
    if (!byt && (b.L !== d.L || b.D !== d.D)) chyba(`${kind}: půdorys ${b.L}×${b.D} místo ${d.L}×${d.D}`);
    let schody = '';
    const vyjevy = new Set<string>();
    if (!byt)
      T.forEach((t, f) => {
        const S = t.rows.map((q, z) => [...q].map((c, x) => (c === '0' ? `${x},${z}` : '')).join('')).join(' ');
        if (f && S !== schody) chyba(`${kind}: schody v ${f}. patře nenavazují`);
        schody = S;
        if (t.rows.some(q => q.length !== b.L)) chyba(`${kind}: ${f}. patro má křivé zdi`);
        for (const c of new Set(t.rows.join(''))) if (!t.map[c] || !RT_CS[t.map[c]]) chyba(`${kind}: místnost ${c} (${t.map[c]}) nemá jméno`);
      });
    for (let f = -(pl.pod?.length && kind !== 'dul' ? 1 : 0); f < (byt ? 0 : schody.trim() ? T.length : 1); f++) {
      const F = new Floor(b, 0, f, 900 + s, { kraj } as any) as any,
        od = f > 0 ? F.down?.at || F.up?.at : F.exit?.[1] || F.up?.at;
      pater++;
      for (const q of F.lvl.doors) F.setDoor(q, false);
      if (!od) chyba(`${kind} ${f}: není kudy vejít`);
      for (const R of F.rooms) {
        mistnosti++;
        byly.add(R.type);
        if (b.name) byly.add(b.name + ' ' + R.type);
        const P = F.puts.filter((p: any) => p.room === R.id),
          volne = R.cells.filter((c: any) => F.lvl.free(...c));
        if (od && volne.length && !volne.some((c: any) => F.lvl.mine(() => F.lvl.path(od, c, { shut: true })) != null))
          chyba(`${kind} ${f}: do místnosti ${R.type} se nedá dojít`);
        if (!volne.length) chyba(`${kind} ${f}: ${R.type} je zastavěná celá`);
        if (PRUCHOD.has(R.type)) continue;
        const q = prazdne.get(R.type) || [0, 0];
        q[1]++;
        if (P.length < Math.min(3, R.cells.length / 6)) q[0]++;
        prazdne.set(R.type, q);
      }
      if (F.vyjev) {
        const { v, room } = F.vyjev;
        if (vyjevy.has(v.i)) chyba(`${kind}: výjev ${v.i} je v jednom domě dvakrát`);
        vyjevy.add(v.i);
        videt.set(v.i, (videt.get(v.i) || 0) + 1);
        if (F.puts.filter((p: any) => p.room === room).length < 2) chyba(`${kind} ${f}: výjev ${v.i} se do místnosti nevešel`);
      }
      F.dispose();
    }
  }
  // dvě stejné budovy vedle sebe jsou výjimka: čím víc pater, tím spíš se liší
  const cil = CHODBOVE[kind] ? 0.85 : Math.min(0.3, 3 / N);
  if (podoby.size < N * cil) chyba(`${kind}: z ${N} budov je jen ${podoby.size} různých`);
}
for (const [t, [a, n]] of prazdne) if (n > 3 && a / n > 0.2) chyba(`${t}: prázdná v ${a} případech z ${n}`);
// zvláštní výjev patří k příběhu a ukáže se jen tam, kam ho příběh dá (test:vydani)
for (const v of VYJEVY) if (!v.zvl && !videt.has(v.i)) chyba(`výjev ${v.i} se nikde neukázal`);
// každý krok každé podoby musí být čitelný, i když na něj losování zrovna nepřišlo
const Z = new Zarizovac({ place: () => null, lvl: { edge: () => 0, in: () => true } } as any, { cells: [] } as any, rng(1), true);
for (const [t, L] of [...Object.entries(PODOBY_VSE), ...VYJEVY.map(v => [v.i, [v.s]] as [string, string[][]])])
  for (const P of L)
    for (const s of P) {
      const q = /^# ([a-z_]+)( \d+){4}$/.exec(s);
      try {
        if (q ? !(q[1] in PROPS) : (Z.krok(s), false)) chyba(`${t}: neznámá věc ${q![1]}`);
      } catch (e: any) {
        chyba(`${t}: ${e.message}`);
      }
    }
for (const t of Object.keys(PODOBY_VSE)) if (!byly.has(t.replace('+', ''))) chyba(`${t.replace('+', '')}: místnost v žádné budově není`);
for (const [t, n] of [...vady].slice(0, 25)) console.log('CHYBA ' + t + (n > 1 ? ` (${n}×)` : ''));
console.log(zle ? `chyb: ${zle}` : `veřejné budovy v pořádku: ${pater} pater, ${mistnosti} místností, ${byly.size} druhů, výjevů ${videt.size}`);
if (zle) process.exitCode = 1;
