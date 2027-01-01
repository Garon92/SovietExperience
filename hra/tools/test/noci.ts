// POZOR, PROZRAZUJE: celé noci naživo od večera do rána: doma v bytě, na dvoře, na druhém konci města, v jiném městě a ve spánku.
// V každém okně se vybere náhodná odpověď. Hledá pády, zaseknutí, noc bez konce a ztrátu, která se nedá vrátit.
import { G as G0, ui as ui0, spi, boj, nemackej } from './robot';
import { S, dayN, kdeSviti, maxHp, mk, add } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { hash, rng } from '../../src/core/rng';
import { volby } from '../../src/core/volby';
import { CITIES } from '../../src/data/cities';
import { nocT } from '../../src/game/tma';
import { kdyPrijde, nastavTah, panDomova, tahNoci, vzalCloveka, vzalStroj } from '../../src/game/pani';
import { zpetOkno } from '../../src/game/tahy';
import { TAHY, Tah } from '../../src/data/najezdy';
import { domov, maDomov } from '../../src/game/svet';
import { prestup } from '../../src/game/cestuj';
import { kMestu } from '../../src/data/mista';
import { staneSeDomovem } from '../../src/game/osady';
import { klicTrati, naTrati, sousedi, trate } from '../../src/game/koleje';
import { lampyVlaku, uNastupiste } from '../../src/game/nadrazi';
import { jeNapeti } from '../../src/game/neklid';
import { obytny } from '../../src/world/domy';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any;
type Kde = 'byt' | 'dvur' | 'mesto' | 'jinde' | 'spi';
export interface Zapis {
  mesto: string;
  den: number;
  kde: Kde;
  tah: string;
  /** co hráč v oknech viděl a co zvolil */ okna: string[];
  jak: string;
  s: number;
}
const V: { noci: Zapis[]; vady: string[]; ted: string } = { noci: [], vady: [], ted: '' };
w.Nn = V;
w.odehrajBoj = boj;
const vada = (t: string) => V.vady.push(`${V.ted}: ${t}`.slice(0, 500));
addEventListener('error', e => vada('CHYBA ' + (e.error?.stack || e.message).slice(0, 400)));
addEventListener('unhandledrejection', e => vada('SLIB ' + String((e.reason as any)?.stack || e.reason).slice(0, 400)));
const SPATNE = /undefined|NaN|\[object|\{|\}|null|Infinity/;

/** Postaví na dvoře pár strojů podle toho, jak daleko hráč je: nic, dílna, závod se zbraněmi. */
function zavod(stupen: number) {
  const Y = G.yard,
    g = G.gate();
  if (!Y || !g || !stupen) return;
  const K =
    stupen === 1 ? ['pec', 'sklad', 'kotel'] : ['pec', 'pec', 'pec', 'sklad', 'kotel', 'sloup', 'kulomet', 'pec', 'pec', 'kulomet', 'reflektor'];
  for (const k of K)
    ven: for (let r = 2; r < 17; r++)
      for (let a = 0; a < 24; a++) {
        const x = Math.round(g[0] + Math.cos((a / 24) * 6.283) * r),
          z = Math.round(g[1] + Math.sin((a / 24) * 6.283) * r);
        if (Y.why(k, x, z, 0) || Y.cells({ k, x, z, r: 0 }).some(([p, q]: [number, number]) => Y.at.has(q * 1000 + p))) continue;
        Y.put(k, x, z, 0);
        break ven;
      }
  Y.index();
  G.solids();
}
let byl = false,
  vlaku = 0;
/** Jedna vteřina hry a pár minut na hodinách. */
async function krok(min: number) {
  if (min && G.mode === 'volno' && !G.lock && !ui.cur && !G.rd) G.pass(min, { flow: true });
  const pred = !!G.rd || jeNapeti();
  for (let i = 0; i < 22; i++) G.update(0.046);
  // skončil-li nájezd právě teď, vlak, který čekal za městem, už smí
  const ticho = pred && (!!G.rd || jeNapeti());
  // vlak smí stát u nástupiště, ale do ticha před nájezdem a do nájezdu nesmí přijet
  const je = lampyVlaku(G.city).length > 0;
  if (je && !byl) {
    vlaku++;
    if (ticho && !uNastupiste()) vada('vlak přijel do nájezdu');
  }
  byl = je;
  await spi(4);
}
/** Vybere v otevřeném okně jednu z možností, které jdou. */
async function odpovez(r: () => number, Z: Zapis) {
  const P = document.querySelector('.pri, .phr');
  if (!P) return false;
  const t = (P.textContent || '').trim();
  if (SPATNE.test(t)) vada('díra v textu: ' + t.slice(0, 160));
  const B = [...P.querySelectorAll('button, [data-i], [data-o]')].filter(
    b => !(b as HTMLButtonElement).disabled && !b.classList.contains('ne')
  ) as HTMLElement[];
  if (!B.length) return false;
  const b = B[Math.floor(r() * B.length)],
    cs = (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 46);
  if (cs) Z.okna.push(cs);
  b.click();
  await spi(30);
  return true;
}
async function doKlidu() {
  for (let i = 0; i < 30 && (ui.cur || G.lock || G.mode !== 'volno'); i++) {
    if (G.F) G.F.end('zkouška', true);
    ui.close();
    if (i > 12) ((G.lock = false), (G.mode = 'volno'));
    await krok(0);
  }
  document.querySelectorAll('.pri').forEach(q => q.remove());
  S.hp = maxHp();
  S.food = S.water = S.warm = S.nrg = 85;
}
async function noc(i: number, kde: Kde) {
  const r = rng(7000 + i * 31),
    Z: Zapis = { mesto: S.city, den: dayN(), kde, tah: '', okna: [], jak: '', s: 0 };
  V.ted = `noc ${i} ${kde} ${S.city} den ${dayN()}`;
  await doKlidu();
  const D = domov();
  if (S.city !== D) {
    prestup(G, D, 0);
    await krok(0);
    await doKlidu();
  }
  // večer: buď hned vedle domu, nebo tam, kde má hráč dnes být
  const n0 = nocT() + 1;
  S.t = n0 * 1440 + 720 + 6.5 * 60;
  S.rub += 60;
  add(S.inv, mk('tusonka', 2));
  const c = S.cities[D];
  if (kde === 'jinde') {
    const L = CITIES.filter(m => m.id !== D);
    prestup(G, L[Math.floor(r() * L.length)].id, 0);
    await krok(0);
    await doKlidu();
  }
  if (G.floor && kde !== 'byt' && kde !== 'spi') {
    G.exit();
    for (let k = 0; k < 40 && (G.floor || G.lock); k++) await krok(0);
  }
  if (kde === 'dvur') G.naUlici(G.gate(), 0);
  if (kde === 'mesto') {
    const g = G.gate();
    for (let k = 0; k < 4000; k++) {
      const x = Math.floor(r() * G.lvl.w),
        z = Math.floor(r() * G.lvl.h),
        d = Math.hypot(x - g[0], z - g[1]);
      if (d < 60 || d > 110 || !G.lvl.free(x, z)) continue;
      G.naUlici([x, z], 0);
      break;
    }
  }
  if (kde === 'byt' || kde === 'spi') await domu();
  G.look2();
  Z.mesto = S.city;
  // samy od sebe chodí jednou za pár dní; tady má každá druhá až třetí noc svůj tah, ať se vystřídají všechny
  if (i % 5 !== 0 && panDomova(c)) nastavTah(c, (Object.keys(TAHY) as Tah[])[(i * 5 + Math.floor(i / 5)) % 16]);
  const svetlo0 = kdeSviti().length,
    pozvan = kdyPrijde(c, nocT());
  if (pozvan) Z.tah = tahNoci(c, nocT()).t;
  const lidi0 = c.crew.length,
    stroje0 = c.yard?.m.length || 0,
    h0 = S.t;
  let stoji = 0,
    tS = S.t;
  for (let k = 0; k < 900; k++) {
    if (G.mode === 'boj') {
      await boj();
      continue;
    }
    if (document.querySelector('.pri, .phr')) {
      await odpovez(r, Z);
      await krok(0);
      continue;
    }
    if (ui.cur && ui.cur !== 'event') {
      ui.close();
      await krok(0);
      continue;
    }
    const h = (S.t % 1440) / 60;
    if (h >= 6 && h < 12 && !G.rd && S.t - h0 > 300) break;
    if (kde === 'spi' && G.mode === 'volno' && !G.lock && !G.rd && (h > 21 || h < 5) && G.isHome()) {
      const p = G.sleep(8);
      for (let q = 0; q < 400; q++) {
        await krok(0);
        if (document.querySelector('.pri, .phr')) await odpovez(r, Z);
        if (!G.lock && !document.querySelector('.pri')) break;
      }
      void p;
      continue;
    }
    await krok(G.rd ? 0 : 5);
    // stojí čas a nic se neděje: zaseknutá noc
    if (S.t === tS && !G.rd) stoji++;
    else ((stoji = 0), (tS = S.t));
    if (stoji > 90) {
      vada(`noc stojí: mode=${G.mode} lock=${G.lock} okno=${ui.cur} rd=${!!G.rd} t=${((S.t % 1440) / 60).toFixed(1)}`);
      break;
    }
  }
  if (G.rd) vada('ráno a nájezd pořád běží: ' + G.rd.tah + ' ' + G.rd.foes.length);
  if (!(S.hp > 0)) vada('ráno bez života');
  if (kdeSviti().length < svetlo0 - 1) vada('za noc zhaslo víc než jedno město');
  const c1 = S.cities[D],
    pani = Object.values(S.pani || {}),
    drzi = pani.reduce((a, p) => a + (p.ma || []).filter(x => x.typ === 'clovek').length, 0);
  if (c1.crew.length + drzi < lidi0 - 1) vada(`zmizeli lidé: ${lidi0} → ${c1.crew.length}, u pánů ${drzi}`);
  Z.jak = `${c1.yard?.byl === Z.tah && c1.yard?.raid === n0 ? 'byl' : pozvan ? 'nepřišel' : 'klid'} hp${Math.round(S.hp)} stroje ${stroje0}→${c1.yard?.m.length || 0} lidi ${lidi0}→${c1.crew.length}`;
  // kdo je ráno polomrtvý, u toho je hned vidět proč
  if (S.hp < maxHp() * 0.5)
    Z.jak += ` ztráta: záření ${Math.round(S.rad)} jídlo ${Math.round(S.food)} voda ${Math.round(S.water)} teplo ${Math.round(S.warm)} ${JSON.stringify(S.uc)}`;
  Z.s = Math.round(S.t - h0);
  V.noci.push(Z);
}
async function domu() {
  if (!G.isHome()) G.domu();
  for (let k = 0; k < 40 && (G.lock || !G.floor); k++) await krok(0);
  if (!G.isHome()) vada('domů to nejde');
}
/** Koho a co si pán odvezl, to jde dostat zpátky: otevře se okno, výkupné se zaplatí a člověk i stroj jsou zase na místě. */
async function zpatky() {
  V.ted = 'výkupné ' + S.city;
  await doKlidu();
  if (S.city !== domov()) {
    prestup(G, domov(), 0);
    await krok(0);
    await doKlidu();
  }
  await domu();
  const c = S.cities[domov()],
    k = panDomova(c),
    r = rng(hash('výkupné' + S.city)),
    Z = { okna: [] } as unknown as Zapis,
    q = c.crew.find(x => !x.vyp),
    m = c.yard?.m.find(x => x.k === 'pec');
  if (!k) return;
  S.rub += 9000;
  for (const typ of ['clovek', 'stroj'] as const) {
    if (typ === 'clovek') {
      if (!q) continue;
      vzalCloveka(k, q);
    } else {
      if (!m) continue;
      c.yard!.m = c.yard!.m.filter(x => x !== m);
      G.yard.index();
      G.solids();
      vzalStroj(k, m, 'Pec');
    }
    // pán může mít z předchozích nocí i něco jiného, mluví se o tom posledním
    const rub = S.rub,
      x = S.pani![k].ma!.at(-1)!;
    // co čeká ve frontě z předchozích nocí, by se otevřelo místo výkupného
    for (let i = 0; i < 80 && (G as any).prihCeka?.size; i++) {
      if (document.querySelector('.pri, .phr')) await odpovez(r, Z);
      else if (ui.cur) ui.close();
      await krok(0);
      await spi(40);
    }
    await doKlidu();
    if (!zpetOkno(G, k, x.id)) vada('o zajatci se nemluví: ' + typ);
    // okno umí počkat, až se zavře to předchozí; cizí příhody se cestou odbudou
    const naVykup = () => [...document.querySelectorAll('.pri')].find(x => /výkupné/.test(x.textContent || ''));
    for (let i = 0; i < 160 && !naVykup(); i++) {
      if (document.querySelector('.pri, .phr')) await odpovez(r, Z);
      else if (ui.cur) ui.close();
      await krok(0);
      await spi(40);
    }
    const P = naVykup(),
      b = [...(P?.querySelectorAll('button, [data-i]') || [])].find(x => /výkupné/.test(x.textContent || '')) as HTMLElement | undefined;
    if (SPATNE.test(P?.textContent || '')) vada('díra v textu: ' + P!.textContent!.slice(0, 160));
    if (!b)
      vada(`výkupné není na výběr: ${(P?.textContent || 'okno se neotevřelo').slice(0, 120)} (${G.mode} ${G.lock} ${ui.cur} ${ui.st.on} ${S.city})`);
    b?.click();
    for (let i = 0; i < 40 && S.pani?.[k]?.ma?.includes(x); i++) await spi(40);
    await doKlidu();
    if (S.pani?.[k]?.ma?.includes(x)) vada('zaplaceno a nic se nevrátilo: ' + typ);
    if (b && S.rub >= rub) vada('výkupné nic nestálo');
    if (typ === 'clovek' && q!.vyp) vada('člověk je pořád pryč');
    if (typ === 'stroj' && !c.yard!.m.includes(m!)) vada('stroj se nevrátil na svoje místo, i když je volné');
  }
}
/** `od` = číslo první noci, `n` = kolik jich je; každá stránka začne v jiném kraji a postupně sílí. */
w.nociZkus = async (od: number, n: number, dif = 1) => {
  nemackej();
  SPD.k = 9;
  w.se.e.frame = () => {};
  w.klidOken = 1;
  // tady se nekreslí, a pohled z očí čeká na snímky
  volby.oci = 0;
  S.goals.uvod = 1;
  S.dif = dif as any;
  await doKlidu();
  if (G.floor) {
    G.exit();
    for (let k = 0; k < 60 && (G.floor || G.lock); k++) await krok(0);
  }
  S.t = 1440 * (1 + (od % 5) * 3) + 900;
  const KDE: Kde[] = ['byt', 'dvur', 'mesto', 'jinde', 'spi'];
  for (let i = 0; i < n; i++) {
    if (i === 1) {
      zavod(1);
      // kus světla kolem domova, ať je kam sahat
      const m = CITIES.find(q => q.id === kMestu(domov())) || CITIES[0],
        L = [...CITIES].sort((a, b) => Math.hypot(a.lat - m.lat, (a.lon - m.lon) * 0.5) - Math.hypot(b.lat - m.lat, (b.lon - m.lon) * 0.5));
      for (const q of L.slice(1, 11)) (S.svit ||= {})[q.id] = 1 as any;
    }
    if (i === 2) {
      zavod(2);
      for (let k = 0; k < 4; k++) G.c.crew.push(G.novyCrew(null));
    }
    try {
      await noc(od + i, KDE[(od + i) % 5]);
    } catch (e) {
      vada('PÁD ' + String((e as Error).stack || e).slice(0, 400));
    }
  }
  if (n > 2) await zpatky().catch(e => vada('PÁD ' + String(e?.stack || e).slice(0, 400)));
  return JSON.stringify(V);
};

/** Zabydlí se v tomhle místě a udělá z něj domov. */
async function zabydli(id: string): Promise<boolean> {
  V.ted = 'domov ' + id;
  await doKlidu();
  if (S.city !== id) {
    prestup(G, id, 0);
    await krok(0);
    await doKlidu();
  }
  if (maDomov(G.c)) {
    staneSeDomovem(G.c);
    return true;
  }
  for (const [i, n] of [
    ['zarovka', 90],
    ['prkna', 900],
    ['drat', 300],
    ['hrebiky', 300]
  ] as [string, number][])
    add(S.inv, mk(i, n));
  const cekej = async (p: unknown) => {
    let hotovo = false;
    void Promise.resolve(p).then(() => (hotovo = true));
    for (let k = 0; k < 80 && (!hotovo || G.lock); k++) await krok(0);
  };
  for (const [i, b] of (G.city.blds as any[]).entries()) {
    if (!obytny(b)) continue;
    await cekej(G.enterFloor(i, 0, b.floors > 1 ? 1 : 0, b.floors > 1 ? 'nahoru' : 'vchod'));
    const F = G.floor;
    if (!F) continue;
    for (const u of G.units.filter((u: any) => u.side === 'zly' || (u.npc && !u.npc.hired))) G.units.splice(G.units.indexOf(u), 1);
    for (const f of F.flats) {
      if (G.canSettle(F.b.id, F.sec, F.f, f.n) !== 'ok') continue;
      G.me.at(...(F.rooms.find((r: any) => r.flat === f.n)?.cells[0] || [G.me.x, G.me.z]));
      await cekej(G.settle(f.n));
      if (G.c.base.b < 0) continue;
      staneSeDomovem(G.c);
      return true;
    }
  }
  vada('nejde se tu zabydlet');
  return false;
}
/** Pro fotky: domov v tomhle místě a na dvoře pár strojů. */
w.nociDoma = async (id: string) => {
  nemackej();
  const k0 = SPD.k;
  SPD.k = 9;
  w.se.e.frame = () => {};
  const ok = await zabydli(id);
  if (G.floor) {
    G.exit();
    for (let k = 0; k < 60 && (G.floor || G.lock); k++) await krok(0);
  }
  zavod(2);
  SPD.k = k0;
  delete w.se.e.frame;
  return { ok, gate: G.gate(), vady: V.vady };
};
/** Dvě noci v každém z těch míst jako doma: na dvoře a v bytě. `koleje` = trať je opravená a jezdí vlaky. */
w.nociMista = async (L: string[], koleje: boolean, dif = 1) => {
  nemackej();
  SPD.k = 9;
  w.se.e.frame = () => {};
  w.klidOken = 1;
  volby.oci = 0;
  S.goals.uvod = 1;
  // první vlak ve hře má vlastní záběr a ten na chvíli zastaví čas
  S.stats.vlakPrvni = 1;
  S.dif = dif as any;
  S.t = 1440 * 9 + 900;
  let i = 1;
  for (const id of L) {
    try {
      if (!(await zabydli(id))) continue;
      const m = kMestu(id);
      if (koleje) for (const v of sousedi(m)) if (!trate().includes(klicTrati(m, v))) trate().push(klicTrati(m, v));
      if (koleje && !naTrati(m)) vada('sem koleje nevedou');
      if (G.floor) {
        G.exit();
        for (let k = 0; k < 60 && (G.floor || G.lock); k++) await krok(0);
      }
      if (!G.gate()) vada('domov nemá vrata');
      zavod(2);
      while (G.c.crew.length < 3) G.c.crew.push(G.novyCrew(null));
      // ať se zkouší noc, ne hlad a zima v prázdném bytě
      G.c.stations.kamna = 2;
      for (const [q, k] of [
        ['tusonka', 40],
        ['drevo', 80]
      ] as [string, number][])
        add(S.store, mk(q, k));
      for (const kde of ['dvur', 'byt'] as Kde[]) await noc(i++, kde);
      // co nechali na dvoře a co ne, to se v dalším místě neplete
      S.hp = maxHp();
    } catch (e) {
      vada('PÁD ' + String((e as Error).stack || e).slice(0, 400));
    }
  }
  return JSON.stringify({ ...V, vlaku });
};
