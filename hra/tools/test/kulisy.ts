// Nic není jen kulisa: v kině je kam koukat, u pultu stojí jeden prodavač a jen v otevírací době, do lavice se sedá čelem k tabuli, houpačka se houpe a stroj řekne, proč stojí.
import { nova, konec, over } from './svet';
import { kusy, S } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { PEVNE } from '../../src/data/nabytek';
import { PROVOZ } from '../../src/data/provoz';
import { nove } from '../../src/game/cestuj';
import { mistaKSezeni, opora } from '../../src/game/cinnost';
import { jeVidet } from '../../src/game/odpocinek';
import { brzdy } from '../../src/game/planovac';
import { denStavby, pozemky, STAVENI, zacniStavbu } from '../../src/game/pristav';
import { obchodVDome, rozpis, sluzbaNejde, tikProvoz, zrusProvoz } from '../../src/game/provoz';
import { postav } from '../../src/game/svet';
import { VENKU_D } from '../../src/game/venku';
import { mistaZvirete } from '../../src/game/zver';
import { Hybe, kteryZaves } from '../../src/world/hybe';
import { Floor } from '../../src/world/interior';
import { houpackaJe } from '../../src/world/props-street';
import { hash, rng } from '../../src/core/rng';
import { stavStroje } from '../../src/ui/stroj';

const VEREJNE = ['kino', 'gastronom', 'trznice', 'skola', 'poliklinika', 'kotelna'],
  uhel = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Bod v souřadnicích věci: x podél, z dopředu. */
const v = (p: any, x: number, z: number): [number, number] => {
  const dx = x - p.x,
    dz = z - p.z,
    s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  return [c * dx - s * dz, s * dx + c * dz];
};

// ——— co si hráč postaví, to funguje na každém pozemku ———
let kin = 0,
  otocenych = 0;
for (const m of ['vorkuta', 'tula', 'kutaisi', 'karaganda', 'jakutsk', 'saratov']) {
  const { G } = nova(m, 4242);
  G.c.lidi = 90;
  const E0 = G.city;
  for (const k of VEREJNE) {
    const d = STAVENI.find(s => s.k === k)!;
    for (const q of pozemky(G, d).slice(0, k === 'kino' ? 6 : 2)) {
      G.city = E0;
      G.c.pristav = [];
      G.c.druhy = [];
      S.t = 17 * 1440 + 720;
      S.store = d.cena.map(([i, n]: [string, number]) => kusy(i, n)) as any;
      if (!zacniStavbu(G, d, q)) {
        over(false, `${m}: ${k} nejde začít stavět`);
        continue;
      }
      const a = G.c.pristav!.at(-1)! as any;
      S.t = (a.do - 1) * 1440 + 60 * 11;
      denStavby([]);
      const E = (G.city = postav(G.c)),
        b = E.blds.find(b => b.id === a.b)!,
        kde = `${m}, ${k} (${b.dir})`,
        patra: Floor[] = [];
      for (let f = 0; f < b.floors && (!f || patra[f - 1].up); f++)
        patra.push(
          new Floor(b, 0, f, G.c.seed, { own: new Set(), fixed: {}, gone: G.c.gone, kraj: G.c.kraj, ...(G as any).svetlaPatra(b.id, 0, f) } as any)
        );
      if (k === 'kino') {
        const F = patra.find(f => f.puts.some(p => (p.k as string) === 'platno'));
        over(F, `${kde}: není tu plátno`);
        if (F) {
          kin++;
          const pl = F.puts.find(p => (p.k as string) === 'platno')!,
            R0 = F.rooms[pl.room],
            zde = F.puts.filter(p => p.room === pl.room),
            rady = zde.filter(p => (p.k as string) === 'sedadla'),
            str = zde.find(p => p.k === 'promitacka');
          if (pl.ry) otocenych++;
          over(rady.length > 1, `${kde}: v sále je ${rady.length} řad`);
          for (const s of rady)
            for (const [x, z, ry] of mistaKSezeni(s as never)) {
              const [bok, dal] = v(pl, x, z);
              over(
                dal > 1.5 && Math.abs(bok) < 9 && uhel(ry - pl.ry - Math.PI) < 0.1,
                `${kde}: sedadlo nekouká na plátno (${bok.toFixed(1)}; ${dal.toFixed(1)})`
              );
            }
          // řady stojí souměrně: těžiště je na ose plátna
          const os = rady.reduce((a, s) => a + v(pl, s.x, s.z)[0], 0) / rady.length;
          over(Math.abs(os) < 2.2, `${kde}: řady jsou ${os.toFixed(1)} mimo osu plátna`);
          for (const p of zde.filter(p => p.k === 'piano')) {
            const [bok, dal] = v(pl, p.x, p.z);
            over(dal < 0 || Math.abs(bok) > 3 || dal > 8, `${kde}: piano stojí před plátnem (${bok.toFixed(1)}; ${dal.toFixed(1)})`);
          }
          over(str && v(pl, str.x, str.z)[1] > 3 && uhel(str.ry - pl.ry - Math.PI) < 0.1, `${kde}: promítačka nemíří na plátno`);
          over(R0, kde);
          over(!sluzbaNejde({ c: G.c }, 'film').includes('Plátno'), `${kde}: film nejde pustit`);
        }
      }
      if (k === 'skola')
        for (const F of patra)
          for (const p of F.puts.filter(p => (p.k as string) === 'lavice_skolni')) {
            const t = F.puts.find(q => q.room === p.room && (q.k as string) === 'tabule');
            if (t) over(uhel(p.ry - t.ry) < 0.1 && v(t, p.x, p.z)[1] > 0.5, `${kde}: lavice je k tabuli zády`);
          }
      if (k === 'gastronom' || k === 'trznice') {
        // skutečný prodavač stojí jinde než kdokoli z návštěvníků a mimo otevírací dobu tu není
        const F = patra[0],
          H: any = {
            c: G.c,
            units: [],
            floor: F,
            me: { x: -9, z: -9 },
            npc: (o: any, p: any) => (H.units.push(o), Object.assign(o, { x: p[0], z: p[1] }))
          };
        for (const h of [2, 5.5, 6.5, 10, 14, 18.5, 19.5, 23]) {
          S.t = Math.floor(S.t / 1440) * 1440 + h * 60;
          H.units = [];
          obchodVDome(H, F);
          const u = H.units[0];
          over(!!u === (h >= 6 && h < 19), `${kde}: v ${h} h ${u ? 'prodává' : 'nikdo neprodává'}`);
          for (const q of rozpis(G as any, F, h))
            over(!u || q.m.p[0] !== u.x || q.m.p[1] !== u.z || q.m.sedi, `${kde}: ${q.r.id} stojí v ${h} h na místě prodavače`);
        }
      }
      for (const F of patra) F.dispose();
      G.city = E0;
    }
  }
}
// kolik pozemků pro kino města nabídnou, na to má vliv i nábřeží: tady jde jen o to, aby jich bylo dost na vyzkoušení
over(kin >= 20, `kin bylo jen ${kin}`);
over(otocenych > 0, 'žádné kino nemá plátno na boční zdi');

// ——— otevírací doba platí i pro toho, kdo stojí uvnitř ———
{
  const { G } = nova('tula', 4242),
    d = STAVENI.find(s => s.k === 'gastronom')!;
  G.c.lidi = 90;
  S.t = 17 * 1440 + 720;
  S.store = d.cena.map(([i, n]: [string, number]) => kusy(i, n)) as any;
  zacniStavbu(G, d, pozemky(G, d)[0]);
  const a = G.c.pristav!.at(-1)! as any;
  S.t = (a.do - 1) * 1440 + 60 * 5;
  denStavby([]);
  G.city = postav(G.c);
  const F = new Floor(
    G.city.blds.find((b: any) => b.id === a.b)!,
    0,
    0,
    G.c.seed,
    { own: new Set(), fixed: {}, gone: G.c.gone, kraj: G.c.kraj, ...(G as any).svetlaPatra(a.b, 0, 0) } as any
  );
  G.floor = F;
  G.mode = 'volno';
  const pult = () => G.units.find((u: any) => /:pult$/.test(u.id)),
    bez = (s: number) => {
      for (let i = 0; i < s * 10; i++) {
        tikProvoz(G as any, 0.1);
        for (const u of [...G.units]) u.tick?.(0.1);
      }
    };
  G.visRooms = new Set(F.rooms.map(r => r.id));
  zrusProvoz();
  G.units = [];
  bez(4);
  over(!pult(), 'v pět ráno je za pultem prodavač');
  S.t += 90;
  bez(40);
  const u1 = pult();
  over(u1, 'v půl sedmé nikdo nepřišel otevřít, i když hráč čeká uvnitř');
  G.units = [];
  obchodVDome(G as any, F);
  const u2 = pult();
  over(u1 && u2 && u1.id === u2.id && u1.x === u2.x && u1.z === u2.z, 'kdo počká uvnitř, najde jiného prodavače než ten, kdo přijde později');
  S.t = Math.floor(S.t / 1440) * 1440 + 19.5 * 60;
  bez(60);
  over(!pult(), 'v půl osmé večer prodavač pořád stojí za pultem');
  zrusProvoz();
}

// ——— kdo přijde o oporu, ten vstane; svíčka na parapetu se nestěhuje ———
{
  const { G } = nova('tula', 4242),
    P = { k: 'pohovka', x: 5, z: 5, ry: 0, broken: false } as any,
    [x, z] = mistaKSezeni(P)[0],
    u: any = { px: x, pz: z, x: Math.floor(x), z: Math.floor(z), cin: 'sit' };
  over(G, 'svět');
  over(opora({ puts: [P] } as any, u), 'kdo sedí na pohovce, má oporu');
  over(!opora({ puts: [] } as any, u), 'na odnesené pohovce se dá sedět dál');
  over(!opora({ puts: [{ ...P, broken: true }] } as any, u), 'na rozbité pohovce se dá sedět dál');
  over(PEVNE.has('svicka'), 'svíčka od okna se dá odnést i bez parapetu');
}

// ——— zvířata: kočka u tepla, pes u dveří, a každé na volném místě ———
{
  let bytu = 0;
  for (const m of ['vorkuta', 'tula', 'karaganda']) {
    const { G } = nova(m, 77),
      B = G.c.base;
    if (B.b < 0) continue;
    const F = new Floor(G.city.blds[B.b], B.sec, B.floor, G.c.seed, {
      own: new Set([B.flat]),
      fixed: { [B.flat]: G.c.puts[Object.keys(G.c.puts)[0]] },
      kraj: G.c.kraj
    } as any);
    for (const k of ['pes', 'kocka'] as const) {
      const M = mistaZvirete(G as any, F, k);
      over(M.length > 1, `${m}: ${k} doma nemá kde být`);
      over(
        M.every(q => F.lvl.free(...q.p) && F.room(...q.p)?.flat === B.flat),
        `${m}: ${k} leží mimo byt nebo v nábytku`
      );
      // ve dveřích pes nepřekáží
      if (k === 'pes')
        for (const d of F.lvl.doors.filter(d => d.kind === 'byt' && d.flat === B.flat))
          for (const [a, b] of [
            [d.x, d.z],
            [d.x - +(d.side === 'W'), d.z - +(d.side === 'N')]
          ])
            over(!M.some(q => q.p[0] === a && q.p[1] === b), `${m}: pes leží ve dveřích`);
      bytu++;
    }
    F.dispose();
  }
  over(bytu >= 4, `bytů se zvířaty bylo jen ${bytu}`);
}

// ——— venku: lavice míří k tabuli, na co se dá sednout, na to se sedne, houpačka a kolotoč se hýbou ———
{
  let lavic = 0,
    houp = 0;
  nova('tula', 4242);
  for (const m of Object.keys(MESTO).filter((_, i) => i % 5 === 2)) {
    const E = postav((S.cities[m] ||= nove(m)));
    const T = E.props.filter(p => (p.k as string) === 'tabule' && !p.off);
    for (const p of E.props) {
      if (p.off || p.broken) continue;
      if ((p.k as string) === 'lavice_skolni') {
        const t = T.find(t => Math.hypot(t.x - p.x, t.z - p.z) < 14);
        if (t) (lavic++, over(uhel(p.ry - t.ry) < 0.2 && v(t, p.x, p.z)[1] > 0, `${m}: venkovní lavice je k tabuli zády`));
      }
      if ((p.k as string) === 'houpacka' && houp++ < 60) {
        // sedá se jen na celé prkénko a houpe se právě to
        for (const x of [-1, 1]) {
          const i = kteryZaves(p as never, x),
            { utrz } = houpackaJe(rng(((p.seed ^ hash(p.k)) >>> 0) + 1), p.broken),
            h = new Hybe({ ...p } as never, null as never);
          over(!(utrz && i), `${m}: sedá se na utržené prkénko`);
          h.roztoc(i, 0.5);
          let max = 0;
          for (let t = 0; t < 60; t++) (h.krok(0.05), (max = Math.max(max, Math.abs(h.uhel(i)))));
          over(max > 0.3 && max < 0.7, `${m}: houpačka se rozhoupala na ${max.toFixed(2)}`);
          over(Math.abs(h.uhel(1 - i)) < 0.35, `${m}: houpe se i druhé prkénko`);
          h.pust();
          for (let t = 0; t < 400; t++) h.krok(0.05);
          const a = h.uhel(i);
          h.krok(0.05);
          over(Math.abs(a - h.uhel(i)) < 1e-6, `${m}: houpačka se nikdy nezastaví`);
          h.dispose();
        }
      }
    }
  }
  over(lavic > 20, `lavic venku bylo jen ${lavic}`);
  over(houp > 5, `houpaček bylo jen ${houp}`);
  const K = new Hybe({ k: 'kolotoc', x: 0, z: 0, ry: 0, seed: 5 } as never, null as never);
  K.roztoc(0, 2.4);
  for (let t = 0; t < 60; t++) K.krok(0.05);
  over(K.uhel() > 1, 'kolotoč se netočí');
  for (const k of ['sedadla', 'lavice_skolni', 'lavicka', 'houpacka', 'kolotoc']) over(VENKU_D[k] && jeVidet(k), `${k}: venku se na to nedá sednout`);
  over(VENKU_D.kulecnik, 'kulečník venku je jen na koukání');
  over(PROVOZ.kino, 'kino má provoz');
}

// ——— stroje: důvodů je tolik, kolik strojů stojí, a čekání se nehlásí jako porucha ———
{
  const { G } = nova('tula', 4242);
  const Y = G.yard as any;
  over(Y, 'dvůr');
  if (Y) {
    const M: any[] = [];
    for (let z = 1; z < G.city.h - 4 && M.length < 4; z++)
      for (let x = 1; x < G.city.w - 4 && M.length < 4; x++) if (!Y.why('pec', x, z, 0)) M.push(Y.put('pec', x, z, 0));
    over(M.length === 4, 'čtyři pece se vešly');
    Y.run(5);
    const stav: [string, string][] = [
      ['ceka', 'uhli'],
      ['ceka', 'uhli'],
      ['ceka', 'srot'],
      ['jede', '']
    ];
    M.forEach((m, i) => Object.assign(Y.rt.get(m), { us: stav[i][0], um: stav[i][1], use: 0 }));
    const b = brzdy(Y).find(b => b.k === ('pec' as any))!;
    over(b && b.duv.reduce((a, d) => a + d.n, 0) === 3, `pece: stojí tři, důvody mluví o ${b?.duv.reduce((a, d) => a + d.n, 0)}`);
    over(
      b?.duv[0].proc === 'ceka:uhli' && b.duv[0].n === 2 && b.duv[1]?.proc === 'ceka:srot',
      `pece: ${JSON.stringify(b?.duv.map(d => [d.proc, d.n]))}`
    );
    over(
      b?.duv.every(d => (Y.rt.get((d.kde as any).m).us + ':' + Y.rt.get((d.kde as any).m).um).startsWith(d.proc)),
      'důvod ukazuje na jiný stroj'
    );
    // bez proudu se to řekne a po jeho návratu se jede dál; vozíky bez práce nejsou porucha
    const ui: any = { G },
      kam = (k: string) => {
        for (let z = 1; z < G.city.h - 5; z++) for (let x = 1; x < G.city.w - 5; x++) if (!Y.why(k, x, z, 0)) return Y.put(k, x, z, 0);
      };
    for (const k of ['opravna', 'vozovna']) {
      const m = kam(k);
      over(m, `${k} se nevešla`);
      if (!m) continue;
      Y.run(5);
      const r = Y.rt.get(m);
      Object.assign(r, { us: r.st, um: r.miss, uv: 0 });
      over(r.st === 'stoji' && /proud/i.test(stavStroje(ui, m)[0]), `${k} bez proudu hlásí „${stavStroje(ui, m)[0]}“ (${r.st})`);
      Y.satM = (q: any) => (q === m ? 1 : 0);
      Y[k === 'opravna' ? 'udrzba' : 'vozy'](m, r, 0.1);
      over(r.st !== 'stoji', `${k} se po návratu proudu nerozjela`);
      const hlasi = () => (Object.assign(r, { us: r.st, um: r.miss, uv: 0 }), stavStroje(ui, m));
      if (k === 'vozovna') {
        over(r.st === 'plno' && hlasi()[1] === 'ok', `vozíky bez práce hlásí chybu: ${hlasi()[0]}`);
        // vozík stojí u vrat s nákladem, na který není místo
        Object.assign(r.vz[0], { st: 2, s: 0, n: 0, zi: 'ocel', zn: 4 });
        for (const w of r.vz.slice(1)) w.st = 0;
        Y.misto = () => 0;
        Y.vozy(m, r, 0.01);
        over(r.st === 'plno' && /ocel/i.test(hlasi()[0]), `vozíky s nákladem hlásí „${hlasi()[0]}“`);
        delete Y.misto;
      }
      delete Y.satM;
    }
  }
}
konec();
