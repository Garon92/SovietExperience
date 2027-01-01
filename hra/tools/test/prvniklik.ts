// Nakládání z otevřeného batohu: kdo má doma kus navíc, tomu se na jedno kliknutí nikdy nenaloží míň. Napřed jde zásoba z domova,
// zbytek dávky z batohu, popisek řekne kolik, a dokud batoh otevřený není, nesáhne se na něj. Vykládat doma samo má každý vůz svoje.
import { has, kusy, S, type St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import * as K from '../../src/game/koleje';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import * as C from '../../src/core/state';
import { konec, nova, over } from './svet';

const vlak = (t = 'parni', nak: St[] = []): O.Auto => ({ id: 'v1', t, kde: S.city, st: 100, nak, up: [], vag: [] }) as unknown as O.Auto,
  vec = (i: string, n: number): St[] => (n ? [kusy(i, n)] : []),
  KOLEJE = Object.keys(AUT).filter(t => AUT[t].kudy === 'koleje' && AUT[t].pali),
  SILNICE = Object.keys(AUT).filter(t => AUT[t].kudy !== 'koleje' && AUT[t].pali && AUT[t].bedny > 12);
over(KOLEJE.length > 0 && SILNICE.length > 2, `vozů je málo: ${KOLEJE} ${SILNICE}`);
let situaci = 0;
/** Naloží jednou a vrátí, na jak dlouho to pak stačí, kolik ubylo z batohu a z domova. */
function klik(t: string, z: N.Zasoba, doma: [string, number][], batoh: [string, number][], otevreny: boolean) {
  nova('vorkuta', 171995);
  S.trate = K.useky().map(([x, y]) => K.klicTrati(x, y));
  const a = vlak(t);
  S.auta = [a] as any;
  S.store = doma.flatMap(([i, n]) => vec(i, n));
  S.inv = batoh.flatMap(([i, n]) => vec(i, n));
  const suma = (L: St[]) => L.reduce((n, s) => n + s.n, 0),
    [d0, b0] = [suma(S.store), suma(S.inv)],
    zB = otevreny ? N.zBatohu(a, z) : 0,
    chce = N.davkaZ(a, z, otevreny),
    vice = N.dopln(a, z, otevreny);
  situaci++;
  return { m: N.vydrzi(a, z), vice, zB, doma: d0 - suma(S.store), batoh: b0 - suma(S.inv), chce };
}
for (const t of [...KOLEJE, ...SILNICE]) {
  const p = AUT[t].pali![0],
    trat: [string, number][] = [
      ['ocel', 60],
      ['prkna', 60],
      ['hrebiky', 60]
    ],
    Z: [N.Zasoba, [string, number][], [string, number][]][] = [
      ['pal', [[p, 1]], [[p, 9]]],
      ['pal', [[p, 3]], [[p, 400]]],
      ['jidlo', [['tusonka', 1]], [['tusonka', 12]]],
      ['jidlo', [['brambory', 1]], [['tusonka', 12]]],
      ['jidlo', [['tusonka', 1]], [['chleb', 20]]]
    ];
  if (KOLEJE.includes(t)) Z.push(['trat', trat.map(([i]) => [i, 1]), trat]);
  for (const [z, navic, batoh] of Z) {
    const bez = klik(t, z, [], batoh, true),
      s = klik(t, z, navic, batoh, true),
      zav = klik(t, z, navic, batoh, false),
      jak = `${t}, ${z}, doma ${navic.map(q => q.join(' ')).join(' ')}, v batohu ${batoh.map(q => q.join(' ')).join(' ')}: `;
    over(bez.batoh > 0, jak + 'z otevřeného batohu se nevzalo nic');
    // z jiného jídla může na tytéž tři dny vyjít o kousek jinak: míň než tři dny ale nesmí
    over(
      s.m >= Math.min(bez.m, z === 'jidlo' ? 3 : Infinity) - 1e-6,
      jak + `s kusem navíc vystačí na ${s.m.toFixed(2)}, bez něj na ${bez.m.toFixed(2)}`
    );
    over(s.batoh === s.zB, jak + `popisek říká ${s.zB} z batohu, ubylo ${s.batoh}`);
    over(s.vice === s.doma + s.batoh, jak + `naložilo se ${s.vice}, ubylo ${s.doma} a ${s.batoh}`);
    // co je doma, jde první; batoh jen dorovná zbytek dávky
    if (z !== 'jidlo' || navic[0][0] === batoh[0][0])
      over(!s.batoh || s.doma === navic.reduce((n, q) => n + q[1], 0), jak + `z batohu se bralo, i když doma zbylo`);
    over(!zav.batoh, jak + `zavřený batoh přišel o ${zav.batoh}`);
  }
}
// ═════════ kolik je doma a kolik v batohu, celá škála ═════════
for (const doma of [0, 1, 2, 5, 9, 40])
  for (const u of [0, 1, 4, 9, 40]) {
    const a = klik(SILNICE[0], 'pal', [[AUT[SILNICE[0]].pali![0], doma]], [[AUT[SILNICE[0]].pali![0], u]], true),
      chce = a.chce[0][1];
    over(a.vice === Math.min(chce, doma + u), `doma ${doma}, u sebe ${u}: naložilo se ${a.vice} z ${chce}`);
    over(a.batoh === Math.max(0, Math.min(chce, doma + u) - doma), `doma ${doma}, u sebe ${u}: z batohu ${a.batoh}`);
    over(a.chce[0][2] === doma + u, `doma ${doma}, u sebe ${u}: popisek ukazuje k mání ${a.chce[0][2]}`);
  }
// ═════════ zamčené v batohu zůstane ═════════
{
  nova('vorkuta', 171995);
  const a = vlak(SILNICE[0]),
    p = AUT[SILNICE[0]].pali![0];
  S.auta = [a] as any;
  S.store = [];
  S.inv = [kusy(p, 20)];
  S.zamky = [p];
  over(!N.dopln(a, 'pal', true) && has(S.inv, p) === 20, 'zamčené palivo z batohu odešlo');
}
// ═════════ staré uložení se společnou volbou: vykládají dál všechny vozy, a pak si to každý řídí sám ═════════
{
  nova('vorkuta', 171995);
  S.auta = [vlak(KOLEJE[0]), { ...vlak(SILNICE[0]), id: 'a2' }] as any;
  S.vylV = 1;
  const q = C.srovnej(JSON.parse(JSON.stringify(S)))!;
  over(q.auta!.every(a => a.vyl === 1) && !q.vylV, 'společná volba se na vozy nepřenesla');
  delete q.auta![0].vyl;
  const r = C.srovnej(JSON.parse(JSON.stringify(q)))!;
  over(!r.auta![0].vyl && r.auta![1].vyl === 1, 'vypnuto u vlaku, ale po načtení je to jinak');
}
over(situaci > 60, `vyzkoušených nakládání ${situaci}`);
konec();
