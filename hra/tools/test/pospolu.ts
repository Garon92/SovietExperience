// Verze 2.34.0: věci ve městě patří k sobě. Letní stánek je v zimě zavřený, domy mají čísla po ulicích, do sousedovy zdi se nedívá
// POZOR, PROZRAZUJE: dole jsou místa z vysílání a co na nich má stát.
// žádné okno, za pult se vejde prodavač, v kuchyni je jedna lednice a zavřené město má bránu na mapě i v příběhu.
import { konec, nova, over } from './svet';
import { S } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { okoli } from '../../src/data/mista';
import { ZAVR } from '../../src/game/sila';
import { Floor } from '../../src/world/interior';
import { E_WIN } from '../../src/world/level';

nova('vorkuta', 4242);
const M = (CITIES as any[]).filter((_, i) => i % 3 === 0 || ZAVR.has(CITIES[i].id));
let stanku = 0,
  slepych = 0,
  pultu = 0,
  zaPult = 0,
  kuchyni = 0,
  bran = 0,
  vysilacu = 0;
for (const obd of [0, 2]) {
  S.t = (obd ? 18 : 4) * 1440 + 720;
  for (const c of M) {
    // proud a jídlo: na náměstí přibudou stánky podle toho, jak se městu daří
    const E = postav(nove(c.id), false);
    over(E.obd === obd, `${c.cs}: období ${E.obd}, čekalo se ${obd}`);
    for (const p of E.props) {
      if (p.k !== 'stanek_melouny' || p.off) continue;
      stanku++;
      over((p.txt === 'zima') === (obd === 0), `${c.cs}: stánek s ovocem je ${obd ? 'v létě zavřený' : 'v zimě otevřený'}`);
      over(obd !== 0 || (!p.on && !E.lamps.some(l => l.od === p)), `${c.cs}: zavřený stánek svítí`);
    }
    if (obd) continue;
    // ——— čísla po ulicích ———
    const C = E.blds.map(b => b.no);
    over(new Set(C).size === C.length, `${c.cs}: dva domy mají stejné číslo`);
    over(
      E.entries.every(e => e.no === E.blds[e.b].no),
      `${c.cs}: na vchodu je jiné číslo než na domě`
    );
    if (ZAVR.has(c.id)) {
      bran++;
      over(
        E.props.some(p => /^(zavora|brana|kpp)/.test(p.k)),
        `${c.cs}: zavřené město nemá bránu`
      );
    }
    // ——— do sousedovy zdi nevede okno ———
    for (const b of E.blds) {
      const obch = b.kind === 'gastronom' && pultu < 40;
      if (!(b.slep && slepych < 60) && !obch && kuchyni > 400) continue;
      const F = new Floor(b, 0, 0, b.seed, { kraj: c.kraj } as any),
        L = F.lvl;
      if (b.slep) {
        slepych++;
        const u = (x: number, z: number) => b.slep!.some(q => x >= q[0] && x < q[2] && z >= q[1] && z < q[3] && q[4] > 0);
        for (let z = L.oz; z < L.oz + L.h; z++)
          for (let x = L.ox; x < L.ox + L.w; x++) {
            over(!(L.edge(x, z, 0, -1) === E_WIN && u(x, z - 1)), `${c.cs} dům ${b.no}: okno vede do sousedovy zdi`);
            over(!(L.edge(x, z, -1, 0) === E_WIN && u(x - 1, z)), `${c.cs} dům ${b.no}: okno vede do sousedovy zdi`);
          }
      }
      if (obch) {
        const P = F.puts.filter(p => (p.k as string) === 'pult_obchod');
        if (P.length) pultu++;
        if (
          P.some(p => {
            const x = p.x - Math.cos(p.ry) * 0.6 - Math.sin(p.ry),
              z = p.z + Math.sin(p.ry) * 0.6 - Math.cos(p.ry),
              R = F.rooms.find(r => r.id === p.room)!;
            return R.cells.some(([a, q]) => Math.hypot(a + 0.5 - x, q + 0.5 - z) < 0.9 && L.free(a, q));
          })
        )
          zaPult++;
      }
      for (const R of F.rooms)
        if (R.type === 'kuchyn') {
          kuchyni++;
          const n = F.puts.filter(p => p.room === R.id && (p.k as string) === 'lednice').length;
          over(n < 2, `${c.cs} dům ${b.no}: ${n} lednice v jedné kuchyni`);
        }
      F.dispose();
    }
  }
}
over(stanku > 40, `stánků k měření jen ${stanku}`);
over(slepych > 20, `domů stěnou na stěně jen ${slepych}`);
over(pultu > 15 && zaPult >= pultu * 0.9, `za pult se vejde prodavač jen v ${zaPult} z ${pultu} prodejen`);
over(kuchyni > 60, `kuchyní k měření jen ${kuchyni}`);
over(bran > 3, `zavřených měst k měření jen ${bran}`);
// ——— co se o místě říká, to na něm stojí ———
S.t = 18 * 1440 + 720;
for (const sem of [4242, 611, 90210]) {
  S.seed = sem;
  const M = (id: string) => {
      const c = nove(id);
      return { c, E: postav(c, false) };
    },
    n = (id: string, ...k: string[]) => M(id).E.props.filter(p => k.includes(p.k) && !p.off),
    kolik = (id: string, ma: number, ...k: string[]) => {
      const L = n(id, ...k);
      over(L.length === ma, `${id}, svět ${sem}: ${k} je ${L.length}, mluví se o ${ma}`);
      return L;
    };
  over(kolik('toljatti~povolzi5', 40, 'ziguli').filter(p => p.on).length === 1, `${sem}: bliká jiný počet aut než jedno`);
  kolik('cherson~ukraj4', 6, 'zil', 'kamaz');
  kolik('termez~asie3', 12, 'bazar', 'stan_voj');
  kolik('smolensk~stred2', 0, 'vlak', 'lokomotiva');
  over(n('smolensk~stred2', 'vagon_osobni').length > 3, `${sem}: zvláštní vlak nemá vagony`);
  over(
    n('suchumi~kavkaz1', 'klec_ven').every(p => p.broken),
    `${sem}: některá klec je zavřená`
  );
  const [st] = n('semipalatinsk~kazach3', 'stul_hostina');
  over(
    n('semipalatinsk~kazach3', 'zidle').some(p => Math.hypot(p.x - st.x, p.z - st.z) < 3.5),
    `${sem}: u stolu není volná židle`
  );
  const [v] = n('magadan~dalny3', 'kamaz');
  over(
    n('magadan~dalny3', 'briza').some(p => Math.abs(p.x - v.x) < 7 && Math.abs(p.z - v.z) < 2),
    `${sem}: náklaďák se nemá o co opřít`
  );
  for (const q of okoli('poltava').concat(okoli('vilnius'), okoli('gorkij'))) {
    if (!q.id.includes('~vys_')) continue;
    const { c, E } = M(q.id),
      b = E.blds.find(b => b.name === 'РАДИО')!,
      F = new Floor(b, 0, 0, b.seed, { kraj: c.kraj } as any);
    vysilacu++;
    over(
      F.puts.some(p => (p.k as string) === 'pult') && F.puts.some(p => (p.k as string) === 'gramofon'),
      `${q.id}, svět ${sem}: v domku u stožáru se nemělo odkud vysílat`
    );
    F.dispose();
  }
}
over(vysilacu > 5, `vysílačů k měření jen ${vysilacu}`);
console.log(`stánků ${stanku}, slepých stěn ${slepych}, pultů ${zaPult}/${pultu}, kuchyní ${kuchyni}, bran ${bran}`);
konec();
