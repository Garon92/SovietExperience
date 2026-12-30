// Přestavba patra na halu: do domu se dá vejít, každý sál má dveře, stroje v něm stojí a lidí ubude přesně tolik, kolik hra řekla.
import { konec, nova, over, presun } from './svet';
import { S } from '../../src/core/state';
import { postav } from '../../src/game/svet';
import { CITIES } from '../../src/data/cities';
import { DO_HALY, HALA } from '../../src/data/vyroba';
import { Floor } from '../../src/world/interior';
import { jeByty, jeDum, obytny, patro } from '../../src/world/domy';
import { bezPricek } from '../../src/world/hala';
import { bytuVe, mista, mistNaPatre, patraHaly, prepocti } from '../../src/game/obyvatele';
import { dalsiPatro } from '../../src/game/tovarna';
import { STROJE } from '../../src/world/stroje';
import type { Bld } from '../../src/world/panelak';

/** Dá se ode dveří dojít do všech sálů? Dveře se počítají jako otevřené. */
function dojde(F: Floor, od: [number, number][], kde: string) {
  const L = F.lvl;
  for (const d of L.doors) {
    d.open = true;
    L.setEdge(d.x, d.z, d.side, 0);
  }
  const s = od.find(p => L.free(...p));
  over(s, `${kde}: za dveřmi se nedá stát`);
  if (!s) return;
  const D = L.dosah(...s);
  for (const R of F.rooms.filter(R => (R.type as string) === 'hala')) {
    const jde = R.cells.filter(([x, z]) => L.free(x, z) && D[L.i(x, z)]).length,
      volno = R.cells.filter(([x, z]) => L.free(x, z)).length;
    over(jde > 0 && jde >= volno * 0.8, `${kde}: do sálu ${R.ch} (${R.cells.length} polí) se dostaneš jen na ${jde} z ${volno}`);
  }
}
const { G } = nova('vorkuta', 4242),
  byl: Record<string, number> = {};
let domu = 0,
  stroju = 0;
// ——— 1. každý druh domu, ve kterém se bydlí, v každém kraji: přízemí, prostřední i nejvyšší patro ———
CITIES.filter((_, i) => i % 13 === 0).forEach((m, i) => {
  presun(G, m.id);
  const E = postav(S.cities[m.id], false);
  for (const b of E.blds as Bld[]) {
    if (!obytny(b) && !jeDum(b)) continue;
    const t = `${b.kind}|${m.kraj}|${b.tpl.length > 1}`;
    if ((byl[t] = (byl[t] || 0) + 1) > 1) continue;
    domu++;
    b.tpl.forEach((_, sec) => {
      const n = b.top?.[sec] ?? b.floors,
        k = DO_HALY[(domu + sec) % DO_HALY.length];
      for (const f of new Set([0, n >> 1, n - 1])) {
        const kde = `${m.cs}, ${b.kind} ${b.id}/${sec}, patro ${f}`,
          o = (hala: any) => ({ own: new Set(), fixed: {}, gone: {}, kraj: m.kraj, hala }) as any;
        let F: Floor, P: Floor;
        try {
          P = new Floor(b, sec, f, 77 + i, o(undefined));
          F = new Floor(b, sec, f, 77 + i, o({ h: { k, st: 'jede' }, proud: true }));
        } catch (e) {
          over(false, `${kde}: nedá se tam vejít (${String(e).slice(0, 80)})`);
          continue;
        }
        const S0 = F.rooms.filter(R => (R.type as string) === 'hala');
        over(S0.length, `${kde}: po přestavbě tu není žádný sál`);
        over(
          !F.rooms.some(R => !['hala', 'schody', 'skala', 'p_zem', 'v_dira'].includes(R.type as string)),
          `${kde}: zůstaly příčky (${F.rooms.map(R => R.type)})`
        );
        if (f === 0) {
          over(String(F.exit) === String(P.exit), `${kde}: vchod se přestavbou posunul`);
          dojde(F, F.exit as any, kde);
        } else
          dojde(
            F,
            [F.up, F.down].flatMap(q => (q ? [q.at as any] : [])),
            kde
          );
        over(String(F.up?.at) === String(P.up?.at) && String(F.down?.at) === String(P.down?.at), `${kde}: schody se posunuly`);
        const V = (F as any).hala?.stroje?.length ?? -1;
        stroju += Math.max(0, V);
        over(V !== 0 || !STROJE[k as keyof typeof STROJE], `${kde}: v hale nestojí jediný stroj (${k})`);
      }
    });
  }
});
over(domu > 30 && stroju > 150, `málo domů (${domu}) nebo strojů (${stroju})`);
// ——— 2. kolik míst ubude, to řekne hra předem, ať je to panelák, dřevák nebo chalupa ———
{
  let zmen = 0;
  for (const id of ['vorkuta', 'tula', 'kaunas', 'suchumi', 'alma-ata', 'norilsk']) {
    presun(G, id);
    const c = S.cities[id];
    const E = G.city;
    // bydlí se jen tam, kde má hráč domov: ať je kdekoliv, počty musí sedět
    c.base = { ...S.cities.vorkuta.base, b: E.blds.find((b: Bld) => obytny(b) || jeDum(b))!.id, sec: 0, floor: 0, flat: 1 };
    for (const b of (E.blds as Bld[]).filter(b => obytny(b) || jeDum(b)).slice(0, 14)) {
      const k = `${b.id}/0`;
      c.houses[k] = { mine: true, klid: 90, el: 1, top: 1, vod: 1, byt: 0 } as any;
      c.haly = {};
      prepocti(G as any);
      for (let i = 0; i < Math.min(HALA.max, 4); i++) {
        const f = dalsiPatro(G as any, k);
        if (f < 0) break;
        const pred = mista(c),
          rekla = mistNaPatre(G as any, k, f),
          h = (c.haly[k] ||= { k: 'dilna', rec: 0, n: 0, p: 0 } as any);
        patraHaly(G as any, k).push(f);
        h.n++;
        prepocti(G as any);
        const ubylo = pred - mista(c);
        // palandy se počítají až s prvním opraveným domem, ty se do patra nepletou
        over(ubylo === rekla, `${id}, ${b.kind} ${k}, patro ${f}: ubylo ${ubylo} míst, hra řekla ${rekla}`);
        if (ubylo) zmen++;
        if (jeDum(b)) over(bytuVe(G as any, b.id, 0) === 0, `${id}, ${b.kind}: celý dům je dílna a pořád se v něm bydlí`);
      }
      delete c.houses[k];
      c.haly = {};
    }
  }
  over(zmen > 30, `málo přestaveb, které někomu vzaly střechu (${zmen})`);
}
// ——— 3. hala po změně výrobku hned ví, na co čeká ———
{
  presun(G, 'vorkuta');
  const Y = (G as any).yard,
    c = S.cities.vorkuta;
  let jinak = 0;
  for (const k of DO_HALY) {
    const h: any = { k, rec: 0, n: 1, p: 0 };
    c.haly = { '0/0': h };
    S.store.length = 0;
    const R = Y.halaRec(h);
    if (!R) continue;
    const st = Y.stavHaly('0/0', h);
    over(
      R.in.length ? st === 'ceka:' + R.in[0][0] || st.startsWith('ceka:') || st === 'plno' : st !== '',
      `hala ${k}: s prázdným skladem hlásí ${st}`
    );
    over(h.p === 0, `hala ${k}: otázka na stav něco spotřebovala`);
    h.st = 'ceka:zadna_vec';
    if (Y.stavHaly('0/0', h) !== h.st) jinak++;
  }
  over(jinak > 3, `hala si pamatuje, co chybělo minulému výrobku (${jinak})`);
  c.haly = {};
}
// ——— 4. půdorysy samy: osa vchodu se vezme z domu, jaký byl, i kdyby v přízemí nebyly schody ———
{
  presun(G, 'suchumi');
  for (const b of (G.city.blds as Bld[]).filter(b => jeDum(b)).slice(0, 6)) {
    const t = patro(b, 0, 0),
      h = bezPricek(t, true, jeByty(b));
    over(typeof h.osa === 'number' && h.osa > 0, `${b.kind}: hala neví, kde má dveře`);
    over(h.rows.length === t.rows.length && h.rows.every((r, i) => r.length === t.rows[i].length), `${b.kind}: hala má jiný obvod než dům`);
  }
}
konec();
