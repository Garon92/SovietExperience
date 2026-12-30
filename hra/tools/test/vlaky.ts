// Vlaky: vlastní vlak nikde neuvázne, ať mu chybí lidé, palivo, materiál nebo je rozbitý. Čeho je víc, s tím jede rychleji. node tools/test/spust.mjs vlaky
import '../../src/game/obdobi';
import { Game } from '../../src/game/game';
import { POV } from '../../src/data/postava';
import { semeno } from '../../src/data/mista';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { AUTA, naSkluz, veVete } from '../../src/data/auta';
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, cityS, mk, has } from '../../src/core/state';
import { postav } from '../../src/game/svet';
import { useky, klicTrati, opraveno, cenaUseku, opravUsek, naPraci, mzda, rozbiteNa } from '../../src/game/koleje';
import { denKm, planCesty, spalPalivo, POLEN } from '../../src/game/doprava';
import { cestuj } from '../../src/game/cestuj';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t)));
const G: any = {
  domaci: () => [],
  get c() {
    return cityS();
  },
  power: () => 1,
  haldyU: () => [],
  occZaklad: Game.prototype.occZaklad,
  load() {
    this.city = postav(this.c, false);
  },
  yv: {},
  yard: { live: () => false, setZone() {}, naloz() {}, prebytek: 0, mereno: true, y: { m: [] } },
  ui: { toast() {} },
  vzkazy: [],
  catchUp: () => 0
};
for (const k of ['enterFloor', 'rebuild', 'xp', 'save', 'checkGoals', 'fotoZnovu', 'chceKourit']) G[k] = () => {};
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m) } as any);
function zacni(kraj = 'jakut') {
  setS(null as any);
  const seed = 123458,
    k = KRAJ[kraj];
  semeno(seed);
  const c = Game.fresh(k.start, seed, 1, k.biome, { kraj: k.id, vel: velikost(MESTO[k.start]), prvni: true } as any);
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: k.id, str: [], a: { ...POV.hornik.a } } as any, seed, k.start, c);
  S.uvod = undefined as any;
  S.hp = 100;
  S.inv = [];
  S.store = [mk('tusonka', 200)];
  S.trate = [];
  S.rub = 0;
  G.vzkazy = [];
  return c;
}
const parta = (k: number) =>
  (S.parta = Array.from({ length: k }, (_, i) => ({ id: 'c' + i, name: 'P' + i, lvl: 5, ver: 50, mood: 1, rysy: [], dov: {}, job: 'hleda' })) as any);
const stroj = (t: string, st = 90): any => {
  const a = { id: 'zk', t, kde: S.city, st, up: [], vag: [], nak: [] };
  S.auta = [a] as any;
  return a;
};
const HOTOVE = useky().map(([a, b]) => klicTrati(a, b));
const MAT = (k: number) => [mk('ocel', 400 * k), mk('prkna', 800 * k), mk('hrebiky', 800 * k)].filter(s => s.n > 0),
  VLASTNI = AUTA.filter(d => d.kudy === 'koleje' && d.id !== 'spoj'),
  // kam se dá od startu po kolejích dojet, blízko i daleko
  CILE: Record<string, string[]> = { jakut: ['aldan', 'tynda'], sever: ['uchta', 'leningrad'], stred: ['moskva', 'charkov'] };
for (const [kraj, L] of Object.entries(CILE))
  for (const kam of L.filter(m => MESTO[m]))
    for (const d of VLASTNI) {
      const kde = `${KRAJ[kraj].start} → ${kam}, ${d.cs}`;
      zacni(kraj);
      const plan = (o: { p?: number; mat?: number; pal?: number; drevo?: number; st?: number; trat?: 0 | 1 }) => {
        parta(Math.min(o.p ?? 3, d.mist - 1));
        S.trate = (o.trat ?? 1) ? HOTOVE : [];
        S.store = [mk('tusonka', 200)];
        S.store.push(...MAT(o.mat ?? 0));
        if (d.pali && (o.pal ?? 1)) S.store.push(mk(d.pali[0], Math.ceil(3000 * (o.pal ?? 1))));
        if (o.drevo) S.store.push(mk('drevo', o.drevo));
        return planCesty(G, kam, stroj(d.id, o.st));
      };
      const vse = plan({});
      if (vse.ne && /nevedou|nejsou/.test(vse.ne)) continue;
      // jede se vždycky, ať chybí cokoliv
      for (const trat of [0, 1] as const)
        for (const p of [0, 1, 3])
          for (const mat of [0, 0.05, 6])
            for (const pal of [0, 0.02, 1])
              for (const st of [2, 90]) {
                const c = plan({ trat, p, mat, pal, st });
                over(
                  !c.ne && Number.isFinite(c.den) && c.den > 0 && c.den < 400,
                  `${kde}: ${JSON.stringify({ trat, p, mat, pal, st })} → ${c.ne} ${c.den}`
                );
                over(!c.pal || c.pal[1] <= c.pal[2] + 1e-9, `${kde}: spálí víc, než má`);
              }
      // čím víc toho má, tím dřív je tam
      over(plan({ p: 0 }).den >= vse.den - 1e-9, `${kde}: sám je rychlejší než s partou`);
      if ((d.lidi || 1) > 1) over(plan({ p: 0 }).den > vse.den * 1.15, `${kde}: sám jede stejně rychle jako s posádkou`);
      over(plan({ st: 2 }).den > vse.den * 1.5, `${kde}: polámaný stroj jede jako nový`);
      // „za den“ v oknech říká totéž co plán cesty: mezi stavy se mění o stejný díl, ať je venku jakkoliv
      const rychlost = (o: Parameters<typeof plan>[0]): [number, number] => {
          const q = plan(o).rych.find(r => r[0] === 'celkem');
          return [q ? parseInt(q[1]) : d.km, denKm(S.auta![0] as any)];
        },
        [v0, o0] = rychlost({});
      for (const o of [{ p: 0 }, { p: 1 }, { st: 2 }, { p: 0, st: 2 }]) {
        const [v1, o1] = rychlost(o);
        over(Math.abs(v1 / v0 - o1 / o0) < 0.02, `${kde}: ${JSON.stringify(o)} jede ${v1}/${v0}, okno říká ${o1}/${o0}`);
      }
      if (d.pali) {
        const bez = plan({ pal: 0 });
        over(bez.den > vse.den * 1.8 && bez.sucho, `${kde}: bez paliva jede stejně rychle`);
        if (d.pali[0] === 'uhli') over(plan({ pal: 0, drevo: 9000 }).den < bez.den * 0.7, `${kde}: dřevo v kotli nehoří`);
      }
      const [m0, m1, m2] = [0, 0.05, 6].map(mat => plan({ trat: 0, mat }).den);
      // komu rozbitá trať skoro nevadí, toho oprava zdrží: je to práce navíc, ne zkratka
      if (d.krokem) over(m0 >= m1 - 1e-9 && m1 >= m2 - 1e-9, `${kde}: s materiálem je to pomalejší: ${m0} ${m1} ${m2}`);
      if (d.krokem) over(m0 > m2 * 1.8, `${kde}: bez materiálu je to stejně rychlé: ${m0} ${m2}`);
    }

// ——— rozbitá trať s materiálem: cestou se spraví a zaplatí přesně podle karty ———
for (const d of VLASTNI) {
  zacni();
  parta(1);
  // na otevřené drezíně by hráč bez kabátu v lednu umrzl: jede se v létě
  if (!d.krokem && d.teplo < 20) S.t += 15 * 1440;
  const a = stroj(d.id);
  S.store.push(...MAT(1), mk('uhli', 900), mk('ropa', 900), mk('kanystr', 90));
  const pred = (i: string) => has(S.store, i),
    c = planCesty(G, 'aldan', a),
    mel = (c.oprava?.co || []).map(([i, k]) => [i, pred(i) - k] as [string, number]);
  over(c.oprava?.vse && c.oprava.U.length === rozbiteNa(c.pres!).length, `${d.cs}: oprava cestou ${JSON.stringify(c.oprava)}`);
  const jak = cestuj(G, c, () => {});
  over(jak === 'ok' && S.city === 'aldan', `${d.cs}: nedojel, ${jak}, ${S.city}`);
  over(opraveno('jakutsk', 'aldan'), `${d.cs}: trať po cestě není spravená`);
  const sklad = S.cities.jakutsk.sklad || [];
  for (const [i, k] of mel) over(has(sklad, i) + has(a.nak, i) === k, `${d.cs}: ${i} zbylo ${has(sklad, i) + has(a.nak, i)} místo ${k}`);
}
// ——— bez materiálu: těžký vlak projede, trať zůstane, jaká byla ———
for (const t of ['parni', 'vlak']) {
  zacni();
  const a = stroj(t);
  S.store.push(mk('uhli', 900), mk('ropa', 900));
  const jak = cestuj(G, planCesty(G, 'aldan', a), () => {});
  over(jak === 'ok' && S.city === 'aldan', `${t}: bez materiálu nedojel: ${jak}`);
  over(!opraveno('jakutsk', 'aldan'), `${t}: trať se spravila z ničeho`);
}
// ——— na úseku dělá četa: vlak na ni počká, nikdo nepřeskakuje dny ———
{
  zacni();
  parta(2);
  const a = stroj('parni');
  S.store.push(...MAT(1), mk('uhli', 900));
  over(opravUsek('jakutsk', 'aldan') === 'ok' && naPraci('jakutsk', 'aldan'), 'četa nevyrazila');
  const p = naPraci('jakutsk', 'aldan')!,
    c = planCesty(G, 'aldan', a),
    hot = p.do - 1 - S.t / 1440;
  over(!c.ne && c.ceta?.length === 1, `vlak na četu nečeká: ${c.ne} ${JSON.stringify(c.ceta)}`);
  over(c.den > hot && c.den < hot + 3, `čekání na četu: hotovo za ${hot}, vlak tam je za ${c.den}`);
  over(cestuj(G, c, () => {}) === 'ok' && opraveno('jakutsk', 'aldan') && !naPraci('jakutsk', 'aldan'), 'po příjezdu trať hotová není');
}
// ——— četu jde poslat i bez vlastních lidí: za mzdu ———
{
  zacni();
  S.store.push(...MAT(1));
  const m = mzda('jakutsk', 'aldan');
  over(m > 0 && opravUsek('jakutsk', 'aldan') !== 'ok', 'četa vyrazila zadarmo');
  S.rub = m;
  over(opravUsek('jakutsk', 'aldan') === 'ok' && S.rub === 0, `mzda ${m}, zbylo ${S.rub}`);
  zacni();
  parta(1);
  over(mzda('jakutsk', 'aldan') === 0, 'vlastní lidé chtějí mzdu');
}
// ——— dřevo v kotli: napřed uhlí, pak polena ———
{
  zacni();
  S.store = [mk('uhli', 10), mk('drevo', 40)];
  spalPalivo('uhli', 15, stroj('parni'));
  over(
    has(S.store, 'uhli') === 0 && has(S.store, 'drevo') === 40 - 5 * POLEN,
    `po patnácti uhlí zbylo ${has(S.store, 'uhli')} uhlí a ${has(S.store, 'drevo')} polen`
  );
}
// ——— „auto“ se říká jen autu: vlak, sáně, loď i letadlo mají ve větách svoje jméno ———
for (const d of AUTA) {
  const auto = d.kudy === 'silnice' && !naSkluz(d.id) && d.id !== 'kolo';
  for (const p of ['z', 'v', 'do', 'ceho', 'plne'] as const) over(/aut[aeoě]/i.test(veVete(d.id, p)) === auto, `${d.cs}: „${veVete(d.id, p)}“`);
}
void cenaUseku;
console.log(zle ? `${zle} chyb z ${n}` : `vlak nikde neuvázne: ${n} situací`);
if (zle) process.exitCode = 1;
