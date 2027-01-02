// Boj běží sám: hráčův tah odehraje zbraní, kterou zrovna drží. Granáty ani léky neutrácí a v nebezpečí vrátí velení.
import type { Fight } from './combat';
import type { Unit } from './units';
import { SPD, wait } from './units';
import { S, it, maxHp } from '../core/state';
import { ITEMS } from '../data/items';
import { DOSAH_HODU } from '../data/boj';

type Tah = { u: Unit; v: number };
/** Proč to samo nejde. Prázdné znamená, že jde. */
export function samNe(F: Fight): string {
  if (F.foes.some(u => u.foe?.boss)) return 'Tohohle si pohlídej ' + (S.zena ? 'sama' : 'sám');
  if (S.hp < maxHp() * 0.4) return `Jsi zraněn${S.zena ? 'á' : 'ý'}, dál to veď ty`;
  if (F.zCizich()) return 'Zbyly jen náboje ze zakázky, dál to veď ty';
  return '';
}
/** Zapne nebo vypne. Dokud běží samo, je boj aspoň dvakrát rychlejší. */
export function prepniSam(F: Fight, on = !F.sam) {
  if (on) {
    const ne = samNe(F);
    if (ne) return void F.G.ui.toast(ne, 'swords', -1);
    F.hazi = null;
  }
  F.sam = on;
  SPD.sam = on ? 2 : 1;
  if (!F.over) F.G.ui.combat(true);
}
const vzd = (a: { x: number; z: number }, x: number, z: number) => Math.hypot(a.x - x, a.z - z);
/** Kam se dá za `ap` akcí dojít, aby platilo `f`; vybere nejmenší číslo, které `f` vrátí. */
function kam(F: Fight, ap: number, f: (x: number, z: number, c: number) => number | null): [number, number] | null {
  let n: [number, number] | null = null,
    m = Infinity;
  for (const [k, c] of F.reach) {
    if (!c || c > ap) continue;
    const [x, z] = k.split(',').map(Number),
      v = f(x, z, c);
    if (v != null && v < m) {
      m = v;
      n = [x, z];
    }
  }
  return n;
}
/** Jeden krok: uhnout granátu, udeřit, dojít blíž, nebo skončit tah. */
async function krok(F: Fight) {
  const G = F.G,
    me = G.me,
    L = F.foes.filter(u => u.st !== 'mrtvy'),
    bezi = L.filter(u => !u.uteka),
    cile = bezi.length ? bezi : L;
  if (!cile.length) return F.done();
  // letí sem granát: pryč z kruhu, nebo za roh. Každý sahá jinak daleko a před čím hráče chrání výstroj, tomu neuhýbá
  const chrani: Record<string, boolean> = { kour: true, zar: S.eq.oblicej?.i === 'svarbryle', plyn: S.eq.oblicej?.i === 'gp5' },
    H = L.filter(u => u.plan?.t === 'hod')
      .map(u => ({ ...u.plan!, h: ITEMS[u.foe!.hod || 'molotov'].hod! }))
      .filter(p => !chrani[p.h]),
    hori = (x: number, z: number) => H.some(p => vzd(p, x, z) <= DOSAH_HODU[p.h] && G.lvl.los([p.x, p.z], [x, z], true));
  if (hori(me.x, me.z)) {
    const q = kam(F, F.ap, (x, z, c) => (hori(x, z) ? null : c));
    if (q) return F.click(...q);
  }
  // v ruce prázdno a ve druhé něco použitelného je
  const w = S.eq[S.hold],
    jina = S.hold === 'zbran' ? 'zbran2' : 'zbran',
    w2 = S.eq[jina],
    ma = (s?: typeof w) => !!s && (!it(s).ammo || F.maNaRanu(s));
  if (!ma(w) && ma(w2)) {
    S.hold = jina;
    G.dress();
    F.calc();
    return F.G.ui.combat(true);
  }
  const d = F.d(),
    cena = F.cost(),
    zdalky = !!d.ammo && (d.rng || 1) > 2;
  // k tomu, u koho za chvíli něco vybuchne, se nechodí: udeří se z bezpečného místa, a když žádné není, počká se venku
  const venku = H.length > 0 && !hori(me.x, me.z),
    bezpecne = (u: Unit): [number, number] | null | undefined =>
      venku && hori(...F.konecK(u)) ? kam(F, F.ap - F.cost(), (x, z, c) => (!hori(x, z) && F.dosahneZ(x, z, u) ? c : null)) : undefined;
  let n: Tah | null = null;
  for (const u of cile) {
    let ch = F.chance(u),
      k = 1;
    if (!ch && !zdalky) {
      const p = F.cesta([u.x, u.z], true);
      // hned za zavřenými dveřmi: otevře je a udeří
      const dv = !p && F.dvereK(u);
      if ((!p && !(dv && !dv.d.lock)) || bezpecne(u) === null) continue;
      k = F.stihne(u) ? 0.7 : 0.3 / (1 + (p || (dv as { p: unknown[] }).p).length / 12);
      ch = 70;
    }
    if (!ch) continue;
    const [a, b] = F.odhad(u),
      e = (a + b) / 2,
      v = ((ch / 100) * Math.min(e, u.hp + 6) * Math.min(1.5, 0.75 + (e / Math.max(1, u.hp)) * 0.7) * k) / cena;
    if (!n || v > n.v) n = { u, v };
  }
  const nabit = zdalky && !!w && F.nabito(w) < (d.use || 1);
  if (n && (nabit ? F.ap >= F.prebitAp() : F.ap >= cena || (!zdalky && n.u.dist(me) > 1.5))) {
    const q = !zdalky && !F.chance(n.u) ? bezpecne(n.u) : undefined;
    return q ? F.click(...q) : F.attack(n.u);
  }
  // střelec nevidí na nikoho: najde místo, odkud uvidí, a když žádné není, jde blíž
  if (!n && zdalky) {
    const u = cile.sort((a, b) => a.dist(me) - b.dist(me))[0],
      R = d.rng || ITEMS.pistole.rng!,
      q =
        kam(F, F.ap - cena, (x, z, c) => (vzd(u, x, z) <= R && vzd(u, x, z) > 2 && !hori(x, z) && G.lvl.los([x, z], [u.x, u.z], true) ? c : null)) ||
        kam(F, F.ap, (x, z, c) => (hori(x, z) || vzd(u, x, z) < 2 || vzd(u, x, z) >= vzd(u, me.x, me.z) - 0.5 ? null : vzd(u, x, z) + c * 0.05));
    if (q) return F.click(...q);
  }
  return F.done();
}
/** Volá se každý snímek; kroky se nepřekrývají. */
export function samo(F: Fight) {
  if (!F.sam || F.krokuje || !F.my || F.busy || F.over || F.G.ui.cur) return;
  const ne = samNe(F);
  if (ne) {
    prepniSam(F, false);
    return void F.G.ui.toast(ne, 'swords', -1);
  }
  F.krokuje = true;
  void (async () => {
    try {
      await wait(140);
      if (!F.sam || !F.my || F.busy || F.over) return;
      // přebít se dá i zadarmo: počítá se tedy i to, co je v zásobníku
      const stav = () => [F.ap, F.round, S.hold, S.eq[S.hold]?.z, F.G.me.x, F.G.me.z, ...F.foes.map(u => u.hp)].join(),
        pred = stav();
      await krok(F);
      // krok, který nic nezměnil, by se opakoval donekonečna
      if (F.my && !F.busy && !F.over && pred === stav()) await F.done();
    } catch (e) {
      console.error(e);
      prepniSam(F, false);
    } finally {
      F.krokuje = false;
    }
  })();
}
