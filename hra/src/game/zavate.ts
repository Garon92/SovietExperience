// Město ve velké vánici a pár dní po ní: závěje u domů, auta pod sněhem, prokopaná cesta ke dveřím a lano přes dvůr.
import type { City } from '../core/state';
import type { Estate, Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { S, obdobi } from '../core/state';
import { hash, rng } from '../core/rng';
import { najdiMisto, pridej } from '../world/pridane';
import { propBox, PROPS } from '../world/props';
import { sezona } from '../world/sezona';
import { jeMale } from '../data/mista';
import { vezmi } from './kulisy';
import { domov, maDomov } from './svet';
import { maU } from './vanice';

/** Kolik dní po vánici zůstane město zaváté. */
const LEZI = 5;
/** Co má právě být ve městě vidět: 0 nic, 1 zuří, 2 už několik desítek hodin, 3 přešla. Čísla navíc: lano a odházené dveře. */
export function klicZavati(c: City | undefined): number {
  if (!S || !c?.kraj) return 0;
  const v = S.van,
    p = S.povan;
  if (v?.zac && v.kr === c.kraj && S.t < v.do) return (S.t - v.od > 960 ? 2 : 1) + (maU('lano', c.id) ? 10 : 0) + (v.dv && c.id === domov() ? 20 : 0);
  if (v && maU('lano', c.id)) return 10;
  return p && p.kr === c.kraj && S.t - p.d < LEZI * 1440 && sezona(c.kraj, obdobi()).snih > 0.3 ? 3 : 0;
}
/** Rozmístí závěje. Vždycky stejně po celou jednu vánici, jen jich přibývá. */
export function zavej(c: City, E: Estate) {
  const kl = (E.van = klicZavati(c)),
    k = kl % 10;
  if (!kl || E.typ === 'objekt' || !E.entries.length) return;
  const r = rng(hash(`${c.seed}/van/${S.van?.od ?? S.povan?.od}`)),
    doma = maDomov(c),
    he = doma ? E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec) : undefined,
    od: P2 = E.start || E.entries[0].out,
    [bx, bz] = he?.out || od,
    // u vlastních dveří musí zůstat, kudy projít
    vyhni = (x: number, z: number) => !!he && Math.hypot(x - bx, z - bz) < 9,
    dej = (kind: string, x: number, z: number, ry: number, max = 10): Prop | null => {
      // ani na stroje, ani těsně k nim: na dvoře se má dát pracovat i ve vánici
      const m = najdiMisto(E, kind, x, z, { max, vyhni, ry, odDvora: 1 });
      if (!m) return null;
      const n = E.lvl.boxes.length,
        j = pridej(E, kind, m[0], m[1], ry);
      if (PROPS[kind as keyof typeof PROPS].solid && !E.lvl.path(od, he?.out || E.entries[E.entries.length - 1].out, { near: true, max: 60000 })) {
        vezmi(E, j);
        E.lvl.boxes.length = n;
        return null;
      }
      return E.props[j];
    };
  if (k) {
    const vic = Math.min(1, E.entries.length / 24),
      n = Math.round((jeMale(c.id) ? 8 : 14 + 22 * vic) * (k === 1 ? 0.6 : 1)),
      L = E.entries.map(e => e.out).sort((a, b) => Math.hypot(a[0] - bx, a[1] - bz) - Math.hypot(b[0] - bx, b[1] - bz));
    for (let i = 0; i < n; i++) {
      // polovina kolem domova, ať je vánice vidět hned za dveřmi
      const e = i % 2 ? L[Math.min(L.length - 1, r.int(0, Math.min(7, L.length - 1)))] : r.pick(L),
        a = r.f(0, 6.28),
        q = r.f(5, 13),
        druh = r.w({ zavej_hreben: 5, zavej_vlnky: 4, zavej_auto: k === 1 ? 0.6 : 2 });
      dej(druh, e[0] + Math.cos(a) * q, e[1] + Math.sin(a) * q, Math.floor(r() * 2) * (Math.PI / 2));
    }
  }
  if (!he) return;
  const dvur = E.dvur?.(),
    vedle = he.side === 'W',
    P = (dal: number, bok: number): P2 => (vedle ? [bx + dal, bz + bok] : [bx + bok, bz + dal]),
    naVolnu = (x: number, z: number) => E.lvl.in(x, z) && !E.lvl.solid[E.lvl.i(x, z)] && !E.lvl.vozy?.has(E.lvl.i(x, z)) && !dvur?.has(E.lvl.i(x, z)),
    volno = (kind: string, x: number, z: number, ry: number) => {
      const b = propBox({ k: kind, x, z, ry } as any);
      for (let j = b.z; j < b.z + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) if (!naVolnu(i, j)) return false;
      return true;
    };
  // cesta prokopaná od dveří: po stranách stojí stěny ze sněhu
  if (k)
    for (const [bok, ry] of [
      [-2.5, vedle ? Math.PI / 2 : 0],
      [2.5, vedle ? -Math.PI / 2 : Math.PI]
    ]) {
      const [x, z] = P(2, bok),
        X = Math.floor(x) + 0.5,
        Z = Math.floor(z) + 0.5,
        [mx, mz] = vedle ? [X - 0.5, Z] : [X, Z - 0.5];
      if (volno('zavej_bok', mx, mz, ry)) {
        const j = pridej(E, 'zavej_bok', mx, mz, ry);
        if (!E.lvl.path(od, he.out, { near: true, max: 60000 })) vezmi(E, j);
      }
    }
  if (kl % 20 >= 10) {
    // lano od dveří přes dvůr a u kolíků lucerny
    for (let i = 0; i < 4; i++) {
      const [x, z] = P(4.5 + i * 4, 1.5);
      if (naVolnu(Math.floor(x), Math.floor(z))) pridej(E, 'lano_kul', x, z, vedle ? 0 : -Math.PI / 2);
    }
    for (const q of [6, 14]) {
      const [x, z] = P(q, 2.5);
      if (volno('lucerna_snih', Math.floor(x) + 0.5, Math.floor(z) + 0.5, 0))
        pridej(E, 'lucerna_snih', Math.floor(x) + 0.5, Math.floor(z) + 0.5, 0, { on: true });
    }
  }
}
