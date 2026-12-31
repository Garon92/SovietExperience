// POZOR, PROZRAZUJE: koho hráč potká venku. Každé místo na ulici má svoje lidi a svoje nebezpečí, den co den jiné.
import { vetaTrhu } from './vliv';
import { cekaNaVlak, vdecni, zakaznik, znamyVe } from './oziveni';
import { naNastupisti, zajizdi } from './nadrazi';
import { opravenaZ, zatarZ } from './zastavky';
import { panD } from './pani';
import { nikdoNestoji, veta } from './lide';
import { DRUH } from '../data/nepratele';
import type { Game } from './game';
import type { Level, P2 } from '../world/level';
import { S, City, dayN, neb, navic, hour, storm } from '../core/state';
import { rng, hash, clamp } from '../core/rng';
import type { Stav } from '../world/pridane';
import { FOES } from '../data/rules';
import { makeNpc, pozvany } from './people';
import { zacni } from './cinnost';
import { kupciDoma } from './vysilani';
import { maDomov, prvni, stavM } from './svet';
/** kdo, váha, přírůstek za nebezpečí, od, do, jen v noci (1) nebo ve dne (2) */
type Kdo = [string, number, number, number, number, (1 | 2)?];
const ZLE = ['lupic', 'maroder', 'pes', 'vlk', 'vojak'];
export const MISTA: Record<string, Kdo[]> = {
  barel: [
    ['clovek', 58, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['nic', 18, 0, 0, 0],
    ['lupic', 10, 3, 1, 2]
  ],
  silnice: [
    ['nic', 34, 0, 0, 0],
    ['pes', 18, 0, 2, 3],
    ['clovek', 18, 0, 1, 1],
    ['lupic', 12, 4, 1, 2],
    ['maroder', 0, 4, 1, 3],
    ['vlk', 26, 0, 2, 3, 1]
  ],
  hriste: [
    ['nic', 42, 0, 0, 0],
    ['clovek', 24, 0, 1, 1],
    ['pes', 20, 3, 2, 3],
    ['gopnik', 8, 2, 1, 2],
    ['vlk', 24, 0, 2, 3, 1]
  ],
  garaze: [
    ['clovek', 26, 0, 1, 1],
    ['obchodnik', 14, 0, 1, 1],
    ['lupic', 24, 4, 1, 2],
    ['pes', 18, 0, 2, 3],
    ['nic', 22, 0, 0, 0]
  ],
  zahrada: [
    ['clovek', 46, 0, 1, 1, 2],
    ['pes', 16, 0, 1, 2],
    ['nic', 30, 0, 0, 0],
    ['krysa', 14, 0, 2, 3],
    ['lupic', 6, 3, 1, 2, 1]
  ],
  krater: [
    ['nic', 26, 0, 0, 0],
    ['maroder', 16, 5, 1, 3],
    ['ozarpes', 6, 3, 1, 2],
    ['pes', 22, 0, 2, 4],
    ['stalker', 10, 2, 1, 2],
    ['clovek', 14, 0, 1, 1]
  ],
  vojaci: [
    ['vojak', 42, 4, 1, 3],
    ['strazny', 16, 3, 1, 1],
    ['nic', 14, 0, 0, 0],
    ['snajpr', 0, 2, 1, 1],
    ['maroder', 10, 3, 2, 3]
  ],
  ulicka: [
    ['gopnik', 26, 2, 2, 3],
    ['rvac', 6, 2, 1, 1],
    ['lupic', 22, 3, 1, 2],
    ['clovek', 24, 0, 1, 1],
    ['nic', 22, 0, 0, 0]
  ],
  ranni: [
    ['clovek', 56, 0, 1, 2],
    ['najemnice', 14, 0, 1, 2],
    ['nic', 16, 0, 0, 0],
    ['lupic', 8, 3, 1, 2]
  ],
  park: [
    ['clovek', 30, 0, 1, 2, 2],
    ['pes', 24, 2, 2, 3],
    ['nic', 30, 0, 0, 0],
    ['vlk', 34, 0, 2, 4, 1],
    ['gopnik', 8, 2, 1, 2]
  ],
  nadrazi: [
    ['clovek', 42, 0, 1, 2],
    ['obchodnik', 18, 0, 1, 1],
    ['lupic', 14, 3, 1, 2],
    ['pes', 12, 0, 2, 3],
    ['nic', 12, 0, 0, 0]
  ],
  tovarna: [
    ['lupic', 24, 3, 1, 3],
    ['clovek', 22, 0, 1, 1],
    ['pes', 18, 0, 2, 3],
    ['maroder', 6, 5, 1, 2],
    ['ostraha', 6, 3, 1, 1],
    ['plechovy', 0, 1.6, 1, 1],
    ['nic', 18, 0, 0, 0]
  ],
  dul: [
    ['havir', 20, 2, 1, 2],
    ['clovek', 34, 0, 1, 2],
    ['pes', 14, 0, 2, 3],
    ['lupic', 10, 3, 1, 2],
    ['nic', 16, 0, 0, 0]
  ],
  ropa: [
    ['vrtar', 22, 3, 1, 2],
    ['lupic', 18, 3, 1, 2],
    ['clovek', 26, 0, 1, 1],
    ['metac', 4, 2, 1, 1],
    ['pes', 12, 0, 2, 3],
    ['nic', 14, 0, 0, 0]
  ],
  pila: [
    ['clovek', 30, 0, 1, 1],
    ['vlk', 20, 2, 2, 4],
    ['medved', 4, 1.4, 1, 1],
    ['lupic', 14, 3, 1, 2],
    ['nic', 24, 0, 0, 0]
  ],
  pristav: [
    ['paserak', 18, 3, 1, 2],
    ['clovek', 30, 0, 1, 2],
    ['obchodnik', 18, 0, 1, 1],
    ['krysa', 12, 0, 2, 4],
    ['gopnik', 8, 2, 1, 3],
    ['nic', 14, 0, 0, 0]
  ],
  kolchoz: [
    ['clovek', 42, 0, 1, 2],
    ['pes', 16, 0, 1, 3],
    ['lupic', 12, 3, 1, 2],
    ['krysa', 8, 0, 2, 4],
    ['nic', 18, 0, 0, 0]
  ],
  zona: [
    ['ozarpes', 26, 3, 1, 3],
    ['stalker', 22, 2, 1, 2],
    ['vlk', 12, 0, 2, 3],
    ['laborant', 4, 2, 1, 1],
    ['nic', 20, 0, 0, 0]
  ],
  ves: [
    ['clovek', 66, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['pes', 8, 0, 1, 2],
    ['nic', 10, 0, 0, 0],
    ['lupic', 2, 2, 1, 2]
  ],
  metro: [
    ['clovek', 32, 0, 1, 1],
    ['metrar', 14, 3, 1, 2],
    ['obchodnik', 12, 0, 1, 1],
    ['lupic', 18, 2, 1, 2],
    ['nic', 18, 0, 0, 0]
  ],
  kostel: [
    ['clovek', 62, 0, 1, 2],
    ['obchodnik', 8, 0, 1, 1],
    ['nic', 22, 0, 0, 0],
    ['krysa', 6, 0, 2, 3]
  ],
  hroby: [
    ['nic', 40, 0, 0, 0],
    ['krysa', 16, 0, 2, 3],
    ['clovek', 16, 0, 1, 1, 2],
    ['omrzlik', 26, 2, 1, 2, 1],
    ['pes', 14, 0, 2, 3]
  ],
  hostina: [
    ['clovek', 68, 0, 1, 3],
    ['obchodnik', 22, 0, 1, 1],
    ['nic', 8, 0, 0, 0]
  ],
  ustav: [
    ['laborant', 24, 3, 1, 2],
    ['clovek', 28, 0, 1, 1],
    ['ostraha', 12, 3, 1, 2],
    ['plechovy', 0, 2, 1, 1],
    ['nic', 18, 0, 0, 0]
  ],
  bazar: [
    ['obchodnik', 62, 0, 1, 1],
    ['clovek', 28, 0, 1, 2],
    ['gopnik', 4, 2, 1, 2],
    ['nic', 6, 0, 0, 0]
  ],
  letiste: [
    ['maroder', 18, 4, 1, 3],
    ['vojak', 18, 3, 1, 2],
    ['clovek', 24, 0, 1, 1],
    ['pes', 14, 0, 2, 3],
    ['nic', 18, 0, 0, 0]
  ],
  tabor: [
    ['clovek', 34, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['maroder', 24, 4, 2, 3],
    ['lupic', 18, 2, 2, 3],
    ['nic', 6, 0, 0, 0]
  ],
  konvoj: [
    ['maroder', 26, 4, 2, 3],
    ['vojak', 18, 3, 1, 2],
    ['lupic', 18, 0, 2, 3],
    ['clovek', 16, 0, 1, 1],
    ['pes', 12, 0, 2, 3],
    ['nic', 8, 0, 0, 0]
  ],
  brana: [
    ['ostraha', 28, 3, 1, 2],
    ['strazny', 24, 2, 1, 2],
    ['vojak', 20, 2, 1, 2],
    ['nic', 18, 0, 0, 0]
  ],
  vrtulnik: [
    ['maroder', 50, 0, 1, 2],
    ['vojak', 18, 5, 1, 1],
    ['vlk', 14, 0, 2, 3],
    ['nic', 18, 0, 0, 0]
  ],
  // stánky kousek od prodejce: kupující a klid, od toho je to trh
  trh: [
    ['nic', 48, 0, 0, 0],
    ['clovek', 52, 0, 1, 1]
  ],
  jine: [
    ['nic', 34, 0, 0, 0],
    ['pes', 24, 0, 2, 3],
    ['clovek', 18, 0, 1, 1],
    ['lupic', 12, 4, 1, 2],
    ['vlk', 18, 0, 2, 3, 1],
    ['maroder', 0, 3, 1, 2]
  ]
};
/** Potká tu hráč někoho takového častěji než výjimečně? Podle míst, která město má; počítají se i ti, kdo k druhu patří. */
export const zijeTu = (G: Game, f: string): boolean =>
  G.city.spots.some(s =>
    (MISTA[s.t] || MISTA.jine).some(q => {
      const kr = FOES[q[0]]?.kr;
      return (q[0] === f || DRUH[q[0]] === f) && q[1] + q[2] * (neb(G.c) - 1) >= 6 && !(kr?.length && G.c.kraj && !kr.includes(G.c.kraj));
    })
  );
/** Jak se místům říká, když hráč někoho hledá. */
const U_MIST: Record<string, string> = {
  barel: 'u sudů s ohněm',
  silnice: 'u silnice',
  hriste: 'na hřišti',
  garaze: 'mezi garážemi',
  zahrada: 'v zahradách',
  krater: 'u kráteru',
  vojaci: 'u vojenských zátarasů',
  ulicka: 'v postranních uličkách',
  ranni: 'na ulici',
  park: 'v parku',
  nadrazi: 'u nádraží',
  tovarna: 'u továrny',
  dul: 'u dolu',
  ropa: 'u naftových vrtů',
  pila: 'u pily',
  pristav: 'v přístavu',
  kolchoz: 'u kolchozu',
  zona: 'v zóně',
  ves: 've vsi',
  metro: 'u metra',
  kostel: 'u kostela',
  hroby: 'na hřbitově',
  bazar: 'na bazaru',
  letiste: 'na letišti',
  tabor: 'v táboře',
  konvoj: 'u konvoje',
  brana: 'u brány',
  vrtulnik: 'u vrtulníku',
  jine: 'na okraji města'
};
const V_DOMECH: Record<string, string> = { krysa: 've sklepích a v bytech', najemnik: 'v bytech', lupic: 'v bytech', maroder: 'v bytech' };
/** Kde ho tady hráč nejspíš potká: dvě nejjistější místa a jestli jen v noci. */
export function kdeZije(G: Game, f: string): string {
  const M = new Map<string, number>();
  let noc = true;
  for (const s of G.city.spots)
    for (const q of MISTA[s.t] || MISTA.jine) {
      const kr = FOES[q[0]]?.kr,
        v = q[1] + q[2] * (neb(G.c) - 1);
      if ((q[0] !== f && DRUH[q[0]] !== f) || v < 6 || (kr?.length && G.c.kraj && !kr.includes(G.c.kraj))) continue;
      const m = U_MIST[s.t] || U_MIST.jine;
      M.set(m, (M.get(m) || 0) + v);
      if (q[5] !== 1) noc = false;
    }
  const L = [...M]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(x => x[0]);
  if (V_DOMECH[f] && (f === 'krysa' || f === 'najemnik' || L.length < 2)) (L.unshift(V_DOMECH[f]), L.splice(2));
  return L.join(' a ') + (noc && M.size && !V_DOMECH[f] ? ', v noci' : '');
}
/** Kdo má na ulici směnu: ve dne jiní než v noci. Noc patří dni, kdy začala. */
export function smena(G: Game): { d: number; noc: boolean; k: string } {
  const noc = G.night() > 0.5,
    d = noc && hour() < 12 ? dayN() - 1 : dayN();
  return { d, noc, k: d + (noc ? 'n' : '') };
}
/** Rozestaví lidi a tvory kolem míst, která město má. Do `mimo` nikoho nového nepostaví, tam se hráč zrovna dívá. */
export function rozestav(G: Game, mimo?: (x: number, z: number) => boolean) {
  const c = G.c,
    E = G.city,
    { d, noc, k: sm } = smena(G),
    /** každé místo a každý člověk má svou kostku: kdo zmizí, ten ostatním nic nepřehodí */ kostka = (k: string | number) =>
      rng(hash(c.seed + '/ulice/' + sm + '/' + k)),
    vanice = storm() > 0.45,
    L = E.lvl,
    ulice = G.street,
    trh = E.spots.find(s => s.t === 'trh'),
    volne = (x: number, z: number) => L.free(x, z) && !ulice.some(u => u.x === x && u.z === z) && !(G.me && G.me.x === x && G.me.z === z);
  const stoji = (k: string) => ulice.some(u => u.id === k);
  const put = (s: { x: number; z: number }, q: number, k: string): P2 => {
    const r = kostka('kde' + k);
    for (let t = 0; t < 40; t++) {
      const x = s.x + r.int(-q, q),
        z = s.z + r.int(-q, q);
      if (volne(x, z)) return [x, z];
    }
    return [s.x, s.z];
  };
  nikdoNestoji(ulice);
  // na místo za hlasem nikdo nezabloudí: kdo tam je, toho tam postaví hlas sám
  if (E.vlastni) return;
  if (trh && !c.dead['trh'] && !ulice.some(u => u.id === 'trh')) {
    // na tržišti stojí pořád stejný člověk, dokud nezmizí
    const n = makeNpc('trh', hash('trh' + c.seed), true),
      pred = n.c!.id.endsWith('~') && S.lide[n.c!.id.slice(0, -1)];
    // stánek po tom, koho odvedli nebo kdo umřel, převezme někdo jiný
    n.line =
      pred && !n.c!.pam.length ? veta(`${pred.name.split(' ')[0]}? O ${pred.f ? 'té' : 'tom'} se tu nemluví. Co potřebuješ?`, n.c!.f) : vetaTrhu(noc);
    G.npc(n, volne(trh.x, trh.z) ? [trh.x, trh.z] : put(trh, 2, 'trh'), ulice, 0);
  }
  // rozsvícené město žije: víc lidí, míň vlků. Vystrašené se schovává a ulice patří jiným
  const st = stavM(c.id),
    // opravená zastávka má svého strážného a lidé se k ní stahují
    kl = opravenaZ(c.id),
    // a kde hráč lidem pomohl, tam se jich odváží ven víc a za rohem jich čeká míň
    zna = znamyVe(c),
    lidiK = (kl ? 1.7 : st ? 1.5 * clamp((100 - st.strach) / 60, 0.3, 1.6) : 1) * (1 + 0.8 * zna),
    zleK = (kl ? 0.18 : st ? clamp(0.2 + st.strach / 75, 0.3, 1.5) : 1) * (1 - 0.45 * zna);
  // kolik smeček a kolik zlých skupin najednou ulice unese
  let zver = 0,
    zle = 0;
  // kdo přehradil trať, ten u zátarasu stojí
  const zt = zatarZ(c.id);
  if (zt?.t === 'pan' && E.zatar) {
    const L = panD(zt.kr).s;
    for (let j = 0; j < 4; j++) {
      const k = `zt${zt.od}:${j}`;
      if (!c.dead[k] && !stoji(k)) G.foe(L[j % L.length], k, put({ x: E.zatar[0] + 3, z: Math.round(E.zatar[1]) - 3 }, 3, k), ulice, 0, 'bloudi', 4);
    }
  }
  const he = maDomov(c) ? E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out : null,
    start = E.start;
  E.spots.forEach((s, i) => {
    if (s === trh || (s as any).cs) return;
    const id = 's' + sm + ':' + i,
      r = kostka(i);
    // dokud hráč s nikým nemluvil, u sudu před domem vždycky někdo stojí
    const ceka = i === 0 && prvni(c) && !S.stats.mluvil,
      poprve = prvni(c) && d === 1,
      klid = poprve && !!he && Math.hypot(s.x - he[0], s.z - he[1]) < 30,
      // u vjezdu nikdo nečíhá, hráč se nejdřív rozhlédne
      vjezd = !he && !!start && Math.hypot(s.x - start[0], s.z - start[1]) < 16;
    // kolem živého prodejce se nerve ani nekrade; opuštěné tržiště a stánky daleko od něj patří komukoliv
    const uTrhu = !!trh && !c.dead['trh'] ? Math.hypot(s.x - trh.x, s.z - trh.z) : 1e9,
      T = MISTA[s.t === 'trh' && uTrhu > 30 ? 'jine' : s.t] || MISTA.jine,
      W: Record<string, number> = {};
    T.forEach((q, j) => {
      const mir = q[0] === 'clovek' || q[0] === 'obchodnik' || q[0] === 'nic';
      let w = Math.max(0, q[1] + q[2] * (neb(c) - 1));
      if (q[5] && (q[5] === 1) !== noc) w *= q[5] === 1 ? 0.15 : 0.4;
      if ((klid || vjezd || uTrhu < 14) && !mir) w = 0;
      if (q[0] !== 'nic') w *= mir ? lidiK : zleK;
      // v noci a ve vánici zůstanou venku jen ti, co mají oheň; kde svítí lampy, tam se lidi nebojí
      if (mir && q[0] !== 'nic' && s.t !== 'barel') w *= (noc ? (st ? 0.5 : 0.15) : 1) * (vanice ? 0.3 : 1);
      // co v kraji nežije, to tu nebude
      const kr = FOES[q[0]]?.kr;
      if (kr?.length && c.kraj && !kr.includes(c.kraj)) w = 0;
      W[j] = w;
    });
    const q = ceka || (poprve && i === 0) ? (['clovek', 1, 0, 1, 1] as Kdo) : T[+r.w(W)];
    if (!q || q[0] === 'nic') return;
    if (q[0] !== 'clovek' && q[0] !== 'obchodnik') {
      if (['pes', 'vlk', 'krysa', 'medved', 'ozarpes'].includes(q[0]) && ++zver > (noc ? 2 : 1) + (c.vel === 3 ? 1 : 0)) return;
      if (++zle > Math.min(3 + Math.floor(neb(c)), 3 + Math.floor(d / 2)) + (c.vel === 3 ? 2 : 0)) return;
    }
    // vylosováno je vždycky stejně, ať už tam někdo chybí, nebo se tam hráč zrovna dívá
    if (c.met[id] || c.dead[id] || mimo?.(s.x, s.z)) return;
    const n0 = r.int(q[3], q[4]),
      n =
        n0 +
        (ZLE.includes(q[0])
          ? navic(
              c,
              id,
              [...Array(n0).keys()].some(j => c.dead[id + ':' + j])
            )
          : 0);
    if (q[0] === 'clovek' || q[0] === 'obchodnik') {
      for (let j = 0; j < n; j++) {
        const k = j ? id + 'n' + j : id;
        if (!c.met[k] && !c.dead[k] && !stoji(k)) G.npc(makeNpc(k, hash(k + c.seed), q[0] === 'obchodnik'), put(s, j ? 2 : 1, k), ulice, 0);
      }
      return;
    }
    for (let j = 0; j < n; j++) {
      const k = id + ':' + j;
      if (!c.dead[k] && !stoji(k)) G.foe(ZLE.includes(q[0]) ? G.koho(q[0] as any, k) : q[0], k, put(s, 3, k), ulice, 0, 'bloudi', n);
    }
  });
  if (he && svolaniObchodnici(c, noc)) {
    // silná vysílačka: obchodníci čekají kousek od dveří, ale nestojí v nich
    const r = kostka('kupci'),
      M: P2[] = [];
    for (let a = -5; a <= 5; a++)
      for (let b = -5; b <= 5; b++) if (Math.hypot(a, b) > 2.2 && volne(he[0] + a, he[1] + b)) M.push([he[0] + a, he[1] + b]);
    r.shuf(M)
      .slice(0, kupciDoma(c.id) || r.ch(0.4) ? 2 : 1)
      .forEach((p, j) => {
        const k = `s${sm}:v${j}`;
        if (c.met[k] || c.dead[k] || stoji(k)) return;
        // kdo na ně čeká přede dveřmi, uvidí je přicházet
        const od = mimo?.(p[0], p[1]) && zdalky(L, p, mimo, volne);
        const n = makeNpc(k, hash(k + c.seed), true),
          u = G.npc(kupciDoma(c.id) ? pozvany(n, j) : n, od ? od[0] : p, ulice, 0);
        if (od) u.goto(od.slice(1));
      });
  }
  if (!noc && !vanice) {
    vdecni(G, kostka, put, mimo);
    if (trh && !c.dead['trh']) {
      const k = 'zk' + sm,
        p = put(trh, 3, k);
      if (!c.met[k] && !c.dead[k] && !stoji(k) && !mimo?.(...p)) zakaznik(G, kostka(k), trh, k, p);
    }
    const M = zajizdi() && naNastupisti(E);
    if (M && M.length && !M.some(p => mimo?.(...p))) cekaNaVlak(G, kostka('vlak'), M, sm);
  }
  if (st) chodci(G, st, mimo);
}
/** Cesta k `p` odněkud, kam hráč nevidí. Když z žádné strany nevede, null: objeví se rovnou na místě. */
function zdalky(L: Level, p: P2, mimo: (x: number, z: number) => boolean, volne: (x: number, z: number) => boolean): P2[] | null {
  for (let d = 30; d <= 44; d += 7)
    for (let a = 0; a < 12; a++) {
      const x = Math.round(p[0] + Math.cos(a * 0.5236) * d),
        z = Math.round(p[1] + Math.sin(a * 0.5236) * d);
      if (!L.in(x, z) || mimo(x, z) || !volne(x, z)) continue;
      const c = L.path([x, z], p, { max: 6000 });
      if (c?.length && c.length < d * 2.2) return [[x, z], ...c];
    }
  return null;
}
/** Vysílačka třetího stupně nebo pozvánka do éteru přivede obchodníky až před dům. Za tmy a ve vánici nikdo nejde. */
export const svolaniObchodnici = (c: City, noc = false) => ((c.stations.vysilacka || 0) > 2 || kupciDoma(c.id)) && !noc && storm() <= 0.45;
/** Kolemjdoucí rozsvíceného města. Když dochází jídlo, stojí frontu. */
function chodci(G: Game, st: Stav, mimo?: (x: number, z: number) => boolean) {
  const c = G.c,
    E = G.city,
    L = E.lvl,
    { noc, k: d } = smena(G),
    r = rng(hash(c.seed + '/chodci/' + d)),
    T = E.spots.find(s => s.t === 'trh'),
    [x, z] = T ? [T.x, T.z] : [Math.round(E.w / 2), Math.round(E.h / 2)],
    volne = (a: number, b: number) => L.free(a, b) && !G.street.some(u => u.x === a && u.z === b) && !(G.me && G.me.x === a && G.me.z === b),
    dej = (k: string, p: P2, chodi: boolean, ry?: number) => {
      if (c.met[k] || c.dead[k] || mimo?.(p[0], p[1]) || G.street.some(u => u.id === k)) return;
      const n = makeNpc(k, hash(k + c.seed)),
        u = G.npc(n, p, G.street, 0);
      if (chodi) {
        u.st = 'bloudi';
        u.spd = 1.35;
      }
      if (ry != null) u.ry = u.tr = ry;
      return u;
    },
    n = Math.round((1.5 + st.lide / 22) * clamp((110 - st.strach) / 70, 0.3, 1.3) * (noc ? 0.55 : 1) * (storm() > 0.45 ? 0.3 : 1));
  for (let k = 0; k < Math.min(7, n); k++) {
    // každý má svou kostku: kdo odešel, ten ostatní nepřemístí
    const r = rng(hash(c.seed + '/chodci/' + d + '/' + k));
    for (let t = 0; t < 30; t++) {
      const a = x + r.int(-13, 13),
        b = z + r.int(-13, 13);
      if (!volne(a, b)) continue;
      dej(`z${d}:${k}`, [a, b], true);
      break;
    }
  }
  if (st.jidlo < 40 && !noc) {
    // fronta: od výdejního okénka se táhne řada, každý kouká předchozímu na záda a nikdo přesně neví, na co stojí
    const P = G.street.find(u => u.id === 'trh') || { x, z },
      kolik = st.jidlo < 25 ? 6 : 4,
      smery: P2[] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1]
      ],
      rada = (m: number): P2[] | null => {
        let nej: P2[] | null = null,
          nd = 1e9;
        for (let q = -3; q <= 3; q++)
          for (let w = -3; w <= 3; w++)
            for (const [a, b] of smery) {
              const o = Math.hypot(q, w),
                // řada vede od okénka pryč, ne kolem obchodníka
                vz = o + (q * a + w * b < 0 ? 4 : 0) + r() * 0.6,
                M = [...Array(m).keys()].map(i => [P.x + q + a * i, P.z + w + b * i] as P2);
              if (o >= 1 && vz < nd && M.every(p => volne(...p))) ((nd = vz), (nej = M));
            }
        return nej;
      },
      M = rada(kolik) || rada(3) || [];
    M.forEach((p, i) => {
      const [a, b] = i ? M[i - 1] : [P.x, P.z],
        u = dej(`f${d}:${i}`, p, false);
      // kdo čeká, ten má co dělat: od řady ho neodvolá oheň, lavička ani lopata
      if (u) zacni(u, i && r.ch(0.25) ? 'kouri' : 'idle', Math.atan2(a - p[0], b - p[1]));
    });
  }
}
