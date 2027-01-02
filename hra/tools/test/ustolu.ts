// Společná večeře a dárky: co člověk řekne, to zazní, kdo jedl, ten nemá hlad, a co patří zákazníkovi, to se nikdy nedá jedním klikem.
// Všechno platí stejně pro souseda i pro parťáka.
import { S, add, dayN, has, kusy, mk } from '../../src/core/state';
import { R, rng } from '../../src/core/rng';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { CO_DAR, JIDLO_DARY } from '../../src/data/lide';
import { denDoma } from '../../src/game/domov';
import { jakMu, moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { naucJidlo, uvar } from '../../src/game/hrnec';
import { novyClovek, tajD, tajRec, veta } from '../../src/game/lide';
import { nabidky, naZak, procZak, vezmiZak, zeZasilky } from '../../src/game/obchod';
import { zapomenLidi } from '../../src/game/people';
import { moznosti, odpovez, ZE_ZAK } from '../../src/game/rozhovor';
import { bez, konec, nova, over } from './svet';

const svet = (id: string, t: number): any => {
  zapomenLidi();
  Object.assign(R, rng(817));
  const { G } = nova(id, 4242) as any;
  G.isHome = () => true;
  Object.assign(S, { t, food: 20, hrnec: [], odKoho: {}, inv: [], parta: [], zak: [] });
  S.dov.var = 18;
  return G;
};
const clovek = (G: any, je: (c: any) => boolean): { u: any; c: any } => {
  for (let n = 1; n < 20000; n++) {
    const c = novyClovek(S.city + '/c' + n, rng(n), G.c.kraj) as any;
    if (!je(c)) continue;
    const u = {
      npc: { id: c.id, name: c.name, f: c.f, c, goods: [], hot: {}, rub: 20, mood: 1, gave: 0 },
      x: 1,
      z: 1,
      st: 'klid',
      a: { look: {} },
      play: bez,
      klidne: bez
    };
    G.units = [u];
    return { u, c };
  }
  throw Error('takový člověk není');
};
const obycejny = (c: any) => !c.prani && !c.taj && !c.rysy.some((k: string) => ['verny', 'stridmy', 'kuchar'].includes(k));
const borsc = (G: any) => {
  add(S.inv, mk('varic', 1));
  for (const i of ['repa', 'maso', 'brambory']) add(S.inv, mk(i, 1));
  uvar(G, ['repa', 'maso', 'brambory']);
};
let reci = 0,
  zasilek = 0;
for (const { start: id } of KRAJE_SVAZU) {
  // ——— co řekne u stolu ———
  for (const taj of ['vina', 'dezerter'])
    for (const kde of ['parta', 'ulice'])
      for (const prani of ['spolecnost', '']) {
        const G = svet(id, 17 * 1440 + 17 * 60),
          { u, c } = clovek(G, c => c.taj === taj);
        c.prani = prani || undefined;
        c.pn = undefined;
        const q = kde === 'parta' ? G.recruit(u.npc, 'parta') : null,
          kdo = `${id}, ${kde}, ${taj}, ${prani || 'bez přání'}`,
          nab = (s = '') => (q ? moznostiDruh(G, q, s) : moznosti(G, u, s)),
          rec = (i: string) => (q ? odpovezDruh(G, q, i) : odpovez(G, u, i));
        const slova = tajRec(c),
          co = veta(tajD(c)!.cs, c.f);
        naucJidlo('borsc', c);
        borsc(G);
        over(!nab('spolu').find(m => m.id === 'vecere')?.off, `${kdo}: ke stolu se nejde posadit`);
        const r = rec('vecere') as any;
        over(!!c.tajz && r.t.includes(slova) && (r.pozn || []).includes(co), `${kdo}: svěřil se, ale nezaznělo to: ${r.t} ${r.pozn}`);
        over(!c.prani, `${kdo}: přání zůstalo`);
        over(
          nab().some(m => m.id.startsWith('taj:')),
          `${kdo}: na přiznání nejde odpovědět`
        );
        reci++;
      }
  // ——— kdo jedl, nemá hlad ———
  for (const kdy of ['parta', 'napřed večeře, potom parta']) {
    const G = svet(id, 17 * 1440 + 17 * 60),
      { u } = clovek(G, obycejny);
    let q = kdy === 'parta' ? G.recruit(u.npc, 'parta') : null;
    const rano = () => {
      S.t = dayN() * 1440;
      denDoma(G, [], bez);
    };
    if (q) {
      rano();
      S.t += 17 * 60;
      over(jakMu(G, q).k === 'hlad', `${id}: bez snídaně hlad nemá`);
    }
    borsc(G);
    const r = q ? odpovezDruh(G, q, 'vecere') : odpovez(G, u, 'vecere');
    over(r.ok && !has(S.inv, 'esus'), `${id}: nenajedli se`);
    q ||= G.recruit(u.npc, 'parta');
    over(jakMu(G, q).k !== 'hlad', `${id}, ${kdy}: po večeři má pořád hlad`);
    const ver = q.ver;
    rano();
    over(q.ver >= ver, `${id}, ${kdy}: ráno po společné večeři klesla věrnost z ${ver} na ${q.ver}`);
  }
  // ——— dárek ze zásilky ———
  {
    const G = svet(id, 12 * 60),
      { u, c } = clovek(G, obycejny);
    for (let d = 1; d <= 20; d += 2) {
      S.t = (d - 1) * 1440 + 720;
      Object.assign(S, { zak: [], inv: [], parta: [] });
      G.c.zak = G.c.zakD = undefined;
      const L = nabidky().filter(z => ['odvoz', 'tajny'].includes(z.typ) && [...CO_DAR, ...JIDLO_DARY].includes(z.i) && !procZak(z, 'batoh'));
      for (const z0 of L)
        for (const navic of [0, 1])
          for (const jak of ['dárek', 'přání']) {
            const z = structuredClone(z0),
              kdo = `${id}, den ${d}, ${z.i}, ${jak}, navíc ${navic}`;
            S.t = (d - 1) * 1440 + 720;
            Object.assign(S, { zak: [], inv: [], parta: [], store: [] });
            G.c.crew = [];
            G.c.zak = [z];
            G.c.zakD = dayN();
            c.prani = jak === 'přání' ? 'vec' : undefined;
            c.pn = jak === 'přání' ? z.i : undefined;
            c.mesto = S.city;
            over(!vezmiZak(G, z, 'batoh'), `${kdo}: zakázka nejde vzít`);
            if (navic) add(S.inv, kusy(z.i, 1));
            const q = G.recruit(u.npc, 'parta'),
              svuj =
                jak === 'dárek'
                  ? moznostiDruh(G, q, 'dat').find(m => m.im === z.i)!
                  : moznostiDruh(G, q).find(m => m.cs.startsWith('Dát:') && m.im === z.i)!;
            over(!!svuj && !svuj.off, `${kdo}: v nabídce není`);
            over(svuj.id.startsWith('>zas:') === !navic, `${kdo}: ${navic ? 'vlastní kus chce potvrdit' : 'svěřený kus jde dát jedním klikem'}`);
            if (!navic) {
              over(zeZasilky(z.i, 1) === 1, `${kdo}: poslední kus není svěřený`);
              const P = moznostiDruh(G, q, svuj.id.slice(1));
              over(
                svuj.pod === ZE_ZAK && P.length === 1 && P[0].zl === true && P[0].pod!.includes('pokuta') && P[0].t!.includes('propadne'),
                `${kdo}: chybí varování`
              );
              over(has(S.inv, z.i) === z.n, `${kdo}: otevřením varování něco ubylo`);
              const ver = q.ver;
              over(!!odpovezDruh(G, q, P[0].id).ok && naZak(z.i, z) === z.n - 1 && q.ver > ver, `${kdo}: po potvrzení se nedalo`);
            } else over(!!odpovezDruh(G, q, svuj.id).ok && naZak(z.i, z) >= z.n, `${kdo}: dárek ukrojil ze zásilky`);
            zasilek++;
          }
    }
  }
}
over(reci === 8 * KRAJE_SVAZU.length && zasilek > 60, `řečí ${reci}, zásilek ${zasilek}`);
konec();
