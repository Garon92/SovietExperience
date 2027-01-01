// Odkud se co vezme: palivo na cestu napřed z domova, z batohu a z vozu, kterým se jede, ze stojících vozů až když to nestačí. Plán to
// řekne předem. Rádio neprodá stálou zásobu vozu ani svěřený náklad. Drát v náhledu je týž, který po postavení opravdu vede proud,
// a v hale se svítí, jen když do ní proud opravdu teče.
import { has, kusy, S, spend, type St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { HALA, STAVBY } from '../../src/data/vyroba';
import { ZBOZI } from '../../src/data/zbozi';
import * as D from '../../src/game/doprava';
import { dosahy } from '../../src/game/dosah';
import * as K from '../../src/game/koleje';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import { Yard } from '../../src/game/yard';
import { STROJE, type StrojKind } from '../../src/world/stroje';
import { konec, nova, over } from './svet';

const vuz = (t: string, nak: St[] = [], o: object = {}): O.Auto => ({ id: t + S.auta!.length, t, kde: S.city, st: 100, nak, up: [], ...o }) as any;

// ═════════ palivo: každé auto s každým, v obou pořadích ═════════
const TYPY = Object.keys(AUT).filter(t => AUT[t].pali),
  PALI = (t: string) => AUT[t].pali![0];
let dvojic = 0;
for (const jede of TYPY)
  for (const stoji of TYPY)
    for (const prvni of [0, 1]) {
      const i = PALI(jede);
      const { G } = nova('vorkuta', 171995);
      S.auta = [] as any;
      S.trate = K.useky().map(([x, y]) => K.klicTrati(x, y));
      const kolej = (t: string) => (AUT[t].kudy === 'koleje' ? { vag: [] as string[] } : {}),
        a = vuz(jede, [kusy(i, 400)], kolej(jede)),
        b = { ...vuz(stoji, [kusy(i, 400)], kolej(stoji)), id: 'stoji' } as O.Auto;
      S.auta = (prvni ? [b, a] : [a, b]) as any;
      S.store = [kusy('tusonka', 30)];
      const c = D.planCesty(G, 'inta', a),
        jak = `${jede}, vedle stojí ${stoji}${prvni ? ' a je v seznamu první' : ''}: `;
      if (!c.pal || c.ne) continue;
      dvojic++;
      over(!D.zdrojePaliva(c).some(z => z.vuz), jak + 'plán chce brát ze stojícího');
      D.odlozNaCestu(c);
      over(has(b.nak, i) === 400, jak + `ze stojícího ubylo ${400 - has(b.nak, i)}`);
      over(has(a.nak, i) < 400 || (c.pal[0] === 'kanystr' && (a.nad || 0) > 0), jak + 'ze svého neubylo nic');
    }
over(dvojic > 30, `vyzkoušených dvojic ${dvojic}`);
// ═════════ co nestačí, to se vezme jinde, a plán předem řekne odkud, kolik a jestli tím sáhne na stálou zásobu ═════════
for (const sve of [0, 5, 400])
  for (const doma of [0, 8])
    for (const mit of [0, 390, 400]) {
      const { G } = nova('vorkuta', 171995);
      S.auta = [] as any;
      const a = vuz('kamaz', sve ? [kusy('ropa', sve)] : []),
        b = { ...vuz('kamaz', [kusy('ropa', 400)]), id: 'stoji', ...(mit ? { mit: { ropa: mit } } : {}) } as O.Auto;
      S.auta = [b, a] as any;
      S.store = [kusy('tusonka', 30), ...(doma ? [kusy('ropa', doma)] : [])];
      const c = D.planCesty(G, 'inta', a),
        jak = `vlastní ${sve}, doma ${doma}, stojící si drží ${mit}: `;
      if (!c.pal || c.ne) {
        over(false, jak + 'cesta nejde: ' + c.ne);
        continue;
      }
      const P = D.zdrojePaliva(c),
        z = P.find(q => q.vuz)?.n || 0,
        zasoba = D.zeZasoby(c).reduce((n, q) => n + q[1], 0),
        treba = c.pal[1];
      over(Math.abs(P.reduce((n, q) => n + q.n, 0) - treba) < 1e-6, jak + `plán dává dohromady ${P.map(q => q.n)}, je třeba ${treba}`);
      over(Math.abs(z - Math.max(0, treba - sve - doma)) < 1e-6, jak + `ze stojícího ${z} z ${treba}`);
      over(Math.abs(zasoba - Math.ceil(Math.max(0, z - (400 - mit)))) <= 1, jak + `na zásobu sáhne ${zasoba}`);
      D.odlozNaCestu(c);
      over(Math.abs(400 - has(b.nak, 'ropa') - z) < 1e-6, jak + `plán říkal ${z}, ubylo ${400 - has(b.nak, 'ropa')}`);
    }
// ═════════ rádio nabízí přesně to, co trh ═════════
for (const t of ['kamaz', 'vlak'])
  for (const i of ZBOZI.map(z => z.i))
    for (const [ma, mit] of [
      [150, 150],
      [300, 150],
      [100, 150],
      [300, 0]
    ]) {
      nova('vorkuta', 171995);
      S.auta = [] as any;
      const a = vuz(t, [kusy(i, ma)], t === 'vlak' ? { vag: ['nakladni'] } : {});
      S.auta = [a] as any;
      if (mit) N.nastavMit(a, i, mit);
      const chce = mit ? Math.max(0, ma - mit) : ma,
        jak = `${t}, ${i} ${ma}, stálá zásoba ${mit}: `;
      over(O.poslu(i) === chce, jak + `rádio pošle ${O.poslu(i)}`);
      over(O.poslu(i) === O.naProdej(a.id, i), jak + `trh ${O.naProdej(a.id, i)}, rádio ${O.poslu(i)}`);
      if (mit) {
        N.nastavMit(a, i, 0);
        over(O.poslu(i) === ma, jak + 'po zrušení zásoby se neprodá všechno');
      }
    }
// ═════════ drát: náhled a hotová stavba se shodnou a otočení nikoho neodpojí ═════════
{
  const { G } = nova('vorkuta', 171995),
    Y: Yard = G.yard,
    nac = (Object.keys(STAVBY) as StrojKind[]).filter(k => (STAVBY[k as never] as any).kw > 0 && STROJE[k]);
  let napric = 0,
    drat = 0;
  for (const k of nac) {
    if (Y.size(k, 0)[0] !== Y.size(k, 0)[1]) napric++;
    for (const zdroj of ['sloup', 'agregat'] as StrojKind[])
      for (let dx = 3; dx <= 11; dx++)
        for (const dz of [0, 2, 5]) {
          const site: boolean[] = [];
          for (const r of [0, 1, 2, 3]) {
            Y.y.m = [];
            Y.y.b = [];
            Y.put(zdroj, 40, 40, 0);
            Y.index();
            const [w, d] = Y.size(k, r),
              x = 40 + dx,
              z = 40 + dz,
              pred = dosahy(Y, k, x + w / 2, z + d / 2, undefined, r).L.some(q => q.t === 2),
              m = Y.put(k, x, z, r);
            Y.index();
            const po = Y.rt.get(m)!.net >= 0;
            over(pred === po, `${k} otočený ${r}, ${dx},${dz} od ${zdroj}: náhled ${pred}, proud ${po}`);
            drat += +po;
            // otočí se na místě kolem téhož rohu, střed se posune nejvýš o půl pole
            m.r = (r + 2) % 4;
            Y.index();
            over(Y.rt.get(m)!.net >= 0 === po, `${k}: čelem vzad přišel o proud`);
            site.push(po);
          }
        }
  }
  over(nac.length > 15 && napric >= 3 && drat > 500, `strojů ${nac.length}, napříč ${napric}, s proudem ${drat}`);
}
// ═════════ hala: svítí, jen když do ní opravdu teče proud ═════════
{
  const { G } = nova('vorkuta', 171995),
    Y: Yard = G.yard,
    k = S.cities[S.city].base.b + '/' + S.cities[S.city].base.sec,
    h = { k: 'dilna', rec: 0, n: 1, p: 0.1, st: 'jede', pa: [1] } as any,
    e = Y.vchod(k)!,
    krok = (n = 3) => {
      for (let j = 0; j < n; j++) (Y.step(0.1, 1), (S.t += 0.1));
    };
  G.c.haly = { [k]: h };
  Y.y.m = [];
  Y.y.b = [];
  Y.index();
  krok();
  over(!Y.halaSviti(k) && !Y.halaProud(k, h), 'bez sloupu se svítí');
  const sloup = Y.put('sloup', Math.round(e[0]) + 2, Math.round(e[1]) + 2, 0);
  Y.index();
  over(!Y.halaSviti(k), 'hned po postavení sloupu se svítí, i když k němu nic nevede');
  h.p = 0.1;
  krok();
  over((Y.halaNet.get(k) ?? -1) >= 0, 'sloup u vchodu k hale nevede');
  over(!Y.halaSviti(k) && Y.halaProud(k, h) === 0, `jen sloup: proud ${Y.halaProud(k, h)}, svítí ${Y.halaSviti(k)}`);
  const pul = Y.halaTempo(k, h),
    kotel = Y.put('kotel', sloup.x + 4, sloup.z + 1, 0);
  kotel.in = { uhli: 5 };
  Y.index();
  h.p = 0.1;
  krok(6);
  const dal = Y.halaProud(k, h);
  over(dal > 0.5 && Y.halaSviti(k), `s kotlem: proud ${dal.toFixed(2)}, svítí ${Y.halaSviti(k)}, kotel ${Y.rt.get(kotel)!.st}`);
  over(Y.halaTempo(k, h) > pul * 1.3, `tempo ${pul.toFixed(2)} → ${Y.halaTempo(k, h).toFixed(2)}`);
  // uhlí dojde: chvilku ještě dosvítí, pak zhasne a tempo spadne zpátky
  kotel.in = {};
  kotel.p = 0;
  for (let j = 0; j < 80; j++) {
    h.p = 0.1;
    kotel.in = {};
    krok(1);
  }
  over(!Y.halaSviti(k), `bez uhlí se svítí dál, proud ${Y.halaProud(k, h)}`);
  over(Math.abs(Y.halaTempo(k, h) - pul) < 0.01, 'bez uhlí zůstalo tempo');
  over(HALA.kw > 0, 'hala nic nebere');
}
void spend;
konec();
