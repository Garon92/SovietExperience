// Co hráč dostal od lidí, to se nesmí s jeho příchodem vylidnit; malá místa ukážou i ty, o kterých se tam mluví;
// a co je na vlaku vidět zvenku, je vidět i zevnitř.
import { S, dayN } from '../../src/core/state';
import { konec, nova, over } from './svet';
import { MESTO } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { skupiny } from '../../src/game/obsazeni';
import { roleV } from '../../src/game/provoz';
import { VYNOS } from '../../src/game/vynosy';
import { obytne } from '../../src/game/pristav';
import { kolemHlasu, svatebni } from '../../src/game/hloucek';
import { hl, vel } from '../../src/game/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { MOCNE } from '../../src/data/hlasy-moc';
import { denZdi } from '../../src/game/divy';
import { naPerone } from '../../src/world/jizda-vlaku';
import { OTEVRENE, DRUHY_VOZU, kresliVuz, strojUvnitr } from '../../src/world/vozy-pancir';
import { VAGONY } from '../../src/data/vagony';
import { PROPS } from '../../src/world/props';
import { hk } from '../../src/game/klice';
const KLID = /^(clovek|obchodnik)$/;
// ——— převzatá budova: klidní lidé zůstanou, nepřátelé ne, a kde se vydělává, tam někdo je ———
const videt = new Set<string>();
for (const [n, id] of Object.keys(MESTO).entries()) {
  if (n % 6) continue;
  const { G } = nova('saratov', 900 + n);
  S.cities[id] ||= nove(id);
  const c = (G.c = S.cities[id]),
    E = (G.city = postav(c));
  for (const { b: i, sec } of E.entries) {
    const b = E.blds[i];
    if (obytne({ k: b.kind }) || (c.base?.b === i && c.base.sec === sec)) continue;
    const k = hk(i, sec),
      kde = `${id} ${b.kind}`;
    // kde sídlí pán města, tam se napřed bojuje s ním
    const pan = c.sef === k;
    for (let f = 0; f < b.floors && !pan; f++) {
      delete c.houses[k];
      const pred = skupiny(c, b, sec, f)
        .filter(q => KLID.test(q.kdo))
        .map(q => q.kdo)
        .sort();
      c.houses[k] = { klid: 90, mine: true } as any;
      const po = skupiny(c, b, sec, f).map(q => q.kdo);
      over(
        po.every(q => KLID.test(q)),
        `${kde}: po převzetí tu zůstal ${po.find(q => !KLID.test(q))}`
      );
      over([...po].sort().join() === pred.join(), `${kde}, patro ${f}: žili tu ${pred}, po převzetí ${po}`);
    }
    c.houses[k] = { klid: 90, mine: true } as any;
    over(!VYNOS[b.kind as keyof typeof VYNOS] || roleV(G, b, sec, 0).length, `${kde}: vynáší a nikdo v ní nepracuje`);
    (c.houses[k] as any).lide = 1;
    over(
      roleV(G, b, sec, 0).some(r => r.id === 'zachr'),
      `${kde}: zachránění nejsou vidět`
    );
    videt.add(b.kind);
  }
}
over(videt.size > 12, `prošlo jen ${videt.size} druhů budov`);
// ——— kdo je u hlasu: přesně tolik lidí, o kolika se mluví ———
for (const { id: p } of [...MALE, ...MOCNE])
  for (const jinak of [0, 1])
    for (const m of ['saratov', 'vorkuta', 'tula', 'omsk']) {
      const { G } = nova(m, 77),
        id = `m:${p}:77:${m}:${jinak}`;
      hl().L = [{ id, sl: 0, od: S.t, do: S.t + 9999, ver: 1 }] as any;
      const v = vel(id);
      if (!v?.maly) continue;
      G.city = postav(G.c);
      const sp = v.maly.spolu;
      if (!G.city.spots.some((s: any) => s.t === 'hlas')) continue;
      const L = kolemHlasu(G);
      over(L.length === (sp?.n || 0), `${p}${jinak ? ' jinak' : ''} v ${m}: má tu být ${sp?.n || 0} lidí, je ${L.length}`);
      over(new Set(L.map(q => q.id)).size === L.length, `${p} v ${m}: dva se stejným jménem`);
      const s = G.city.spots.find((s: any) => s.t === 'hlas');
      over(
        L.every(q => q.p.every(Number.isInteger) && (q.uvnitr || Math.hypot(q.p[0] - s.x, q.p[1] - s.z) < (sp?.par ? 3 : 8))),
        `${p} v ${m}: stojí daleko od toho, kdo volal: ${JSON.stringify(L.map(q => q.p))}, volal ${s.x},${s.z}, u ${sp?.u}`
      );
      over(
        L.every(q => q.uvnitr || G.city.lvl.free(...q.p)),
        `${p} v ${m}: někdo stojí ve věci`
      );
    }
over(svatebni(true).head !== svatebni(false).head, 'svatební dvojice vypadá stejně');
// ——— zeď hledaných: přivede jednoho a jen jednou ———
{
  const { G } = nova('saratov', 5);
  G.c.zed = dayN();
  const N: string[] = [];
  denZdi(N);
  over(G.c.zed === (N.length ? -1 : dayN()), 'komu nebylo kde bydlet, ten se už nikdy neozval');
  // vchod plný volných bytů
  for (const { b, sec } of G.city.entries.slice(0, 4))
    G.c.houses[hk(b, sec)] = { klid: 100, rules: [], known: true, mine: true, left: 0, el: 1, top: 1, byt: 14 } as any;
  if (!N.length) denZdi(N);
  over(N.length === 1 && G.c.zed === -1, `zeď přivedla ${N.length} lidí`);
  S.t += 1440 * 9;
  denZdi(N);
  over(N.length === 1, 'zeď přivádí lidi pořád dokola');
}
// ——— nástupiště: každé město má své a nic na něm nestojí přes sebe ———
{
  const V = new Set<string>();
  for (const [id, m] of Object.entries(MESTO)) {
    const L = naPerone({ jm: id.toUpperCase(), lidi: (m as any).lidi || 50000 });
    V.add(JSON.stringify(L));
    over(L.filter(q => q[0] === ('cedule_stanice' as any)).length === 1, `${id}: na nástupišti chybí jméno`);
    over(
      L.every(q => PROPS[q[0]]),
      `${id}: neznámá věc na nástupišti`
    );
    over(
      L.every(q => q[2] >= 0.4 && q[2] < 6),
      `${id}: něco stojí mimo nástupiště`
    );
  }
  over(V.size > Object.keys(MESTO).length * 0.9, `jen ${V.size} různých nástupišť`);
}
// ——— otevřený vůz nemá zevnitř okna ani stěny a stojí na něm totéž co zvenku ———
for (const v of VAGONY) {
  const plosina = ['plosina', 'cisterna'].includes(DRUHY_VOZU[v.id]?.s);
  over(OTEVRENE.has(v.r) === plosina, `${v.id}: zvenku ${plosina ? 'otevřený' : 'krytý'}, zevnitř naopak`);
  if (plosina) over(!v.okna?.length, `${v.id}: otevřený vůz má okna`);
  for (const q of v.veci || []) over(PROPS[(q as any)[0] as keyof typeof PROPS], `${v.id}: neznámá věc ${(q as any)[0]}`);
}
over(typeof kresliVuz === 'function' && typeof strojUvnitr === 'function', 'kreslení vozů chybí');
konec();
