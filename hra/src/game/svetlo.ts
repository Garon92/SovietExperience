// Rozsvícení města: kamera odletí nahoru, od trafostanice se rozběhne vlna lamp a oken.
import { panOSvetle } from './panrec';
import { tma } from './nebe';
import type { Hra } from './base';
import { S, clamp, dayN, sviti as jeSvetlo, vyjasni } from '../core/state';
import { R, rng, hash } from '../core/rng';
import { makeNpc } from './people';
import { veta } from './lide';
import type { Unit } from './units';
import { misto, obecM } from '../data/mista';
import { naskoci, rozsvitLampu, rozsvitVse, zhasni, zhasniLampu, sviticiLampy } from '../world/pridane';
import { stavM, zatemneno } from './svet';
import { rozsvit, rozsv, jeHlavni } from './moc';
import { audio } from '../audio/audio';
import { SPD, wait } from './units';
import { oddech } from './oddech';
import { hrozba, jeCas, KDY, odolnost, rekniTmu, rozhodni, slovoT, uVypinace, vratSvetlo, Vysl, zhaslo, zprava } from './tma';
import { zachvej } from './strach';
import { zapis } from './denik';
import { SEFOVE } from '../data/nepratele';
import type { Vol } from '../data/events';
import { tvarPana } from '../ui/panfoto';
import { DAR } from '../data/moc';
import { KRAJ } from '../data/kraje';
import { MESTO } from '../data/cities';
/** Vyhláška platí hned: při zatemnění lampy a neony zhasnou, po odvolání zase naskočí. */
export function podleVyhlasky(G: Hra) {
  const E = G.city,
    sviti = jeSvetlo() && !zatemneno(S.city);
  if (!!E.sviti === sviti || E.typ) return;
  const pred = E.props.map(p => !!p.on);
  if (sviti) rozsvitVse(E, stavM(S.city));
  else zhasni(E);
  E.sviti = sviti;
  for (const k of new Set(E.props.filter((p, i) => pred[i] !== !!p.on).map(p => Math.floor(p.x / 38) + ',' + Math.floor(p.z / 38)))) G.view.chunk(k);
  G.proudDomu();
  G.outLamps();
}
/** Světlo se vrátilo nebo zhaslo samo, zatímco hráč stál ve městě: ulice i patro ukážou to, co mapa. */
export function srovnejSvetla(G: Hra) {
  const E = G.city;
  if (!E || E.typ || G.scena || !!E.sviti === (jeSvetlo() && !zatemneno(S.city))) return;
  podleVyhlasky(G);
  G.lit();
  if (!G.floor) G.look2();
}
/** Za kolik minut se setmí. V bílých nocích se počká aspoň na nejtemnější chvíli, přes půlnoc ne. */
function doTmy(): number {
  const h = (m: number) => ((S.t + m) / 60) % 24,
    zb = 1440 - (S.t % 1440) - 30;
  let naj = tma(h(0)),
    za = 0;
  if (naj >= 0.55) return 0;
  for (let m = 10; m <= zb; m += 10) {
    const k = tma(h(m));
    if (k >= 0.7) return m;
    if (k > naj + 0.03) ((naj = k), (za = m));
  }
  return za;
}
const CEKA = ['Tak co, půjde to?', 'Držím ti palce.', 'Mámo, dívej se nahoru.'],
  RADOST = ['Svítí to!', 'Hurá!', 'Mámo, podívej!', 'Tři roky jsem na to čekal{|a}.', 'I tramvaj!', 'Sláva!'];
/** Lidé, kteří se přišli podívat. Stojí kolem, než světla naskočí, a zůstanou i potom. */
function dav(G: Hra, n: number): Unit[] {
  const me = G.me,
    o: Unit[] = [],
    r = rng(hash(G.c.seed + '/dav'));
  // kdo tu ve tmě číhal, před davem uteče
  for (const u of [...G.units])
    if (u.side === 'zly' && !u.raid && u.dist(me) < 45) {
      u.dispose();
      G.units = G.units.filter(q => q !== u);
    }
  G.street = G.units;
  for (let t = 0; t < 400 && o.length < n; t++) {
    const a = r.f(0, 6.283),
      d = r.f(2.4, 4.5 + t / 70),
      x = Math.round(me.x + Math.cos(a) * d),
      z = Math.round(me.z + Math.sin(a) * d);
    if (!G.lvl.free(x, z) || G.occu(x, z) || o.some(q => Math.hypot(q.x - x, q.z - z) < 1.3)) continue;
    const id = `z${dayN()}n:9${o.length}`;
    if (G.c.met[id] || G.c.dead[id]) continue;
    const u = G.npc(makeNpc(id, hash(id + G.c.seed)), [x, z], G.units, 0);
    u.face(me.x, me.z);
    u.ry = u.tr;
    u.place();
    if (o.length % 4 === 3) u.play('kouri');
    o.push(u);
  }
  return o;
}
/** Prostředek domu. */
const stredD = (b: Hra['city']['blds'][number]): [number, number] => [b.x + (b.dir ? b.D : b.L) / 2, b.z + (b.dir ? b.L : b.D) / 2];
const kus = (v: number) => Math.floor(v / 38);
/** Vlna světla: po vrstvách od hráče ven naskakují lampy a okna. Tma jde opačně, od posledních domů k němu. */
async function vlna(
  G: Hra,
  o: { x: number; z: number; pred: Map<string, any>; po: Map<string, any>; doslo: Set<number>; tma?: boolean; kam?: (k: number) => void }
) {
  const E = G.city,
    { x, z, tma: T } = o,
    d = (a: number, b: number) => Math.hypot(a - x, b - z),
    // svítí hned přesně to, co bude svítit, až se sem hráč vrátí
    L = T ? sviticiLampy(E, x, z) : naskoci(E, stavM(S.city)).sort((a, b) => d(a.x, a.z) - d(b.x, b.z)),
    B = E.blds.map(b => ({ b, d: d(...stredD(b)) })).sort((a, b) => a.d - b.d),
    ted = new Map(o.pred),
    konec = Math.max(L.length ? d(L[L.length - 1].x, L[L.length - 1].z) : 0, B.length ? B[B.length - 1].d : 0),
    krok = Math.max(5, konec / (T ? 22 : 34)),
    N = Math.ceil(konec / krok) + 1;
  if (T) (L.reverse(), B.reverse());
  for (let n = 0, i = 0, j = 0; (i < L.length || j < B.length) && n < 60; n++) {
    const r = T ? konec - (n + 1) * krok : (n + 1) * krok,
      uz = (q: number) => (T ? q >= r : q < r),
      zm = new Set<string>();
    while (i < L.length && uz(d(L[i].x, L[i].z))) {
      (T ? zhasniLampu : rozsvitLampu)(E, L[i]);
      zm.add(kus(L[i].x) + '/' + kus(L[i].z));
      i++;
    }
    for (const k of zm) {
      const [a, b] = k.split('/').map(Number);
      G.view.rechunk({ x: a * 38 + 1, z: b * 38 + 1 });
    }
    let okna = false;
    while (j < B.length && uz(B[j].d)) {
      const q = B[j++].b;
      if (T) o.doslo.delete(q.id);
      else o.doslo.add(q.id);
      G.proudDomu(o.doslo);
      for (const [k, c] of T ? o.pred : o.po)
        if (k.startsWith(q.id + '/') && (T ? !o.po.has(k) && ted.delete(k) : !ted.has(k))) {
          if (!T) ted.set(k, c);
          okna = true;
        }
    }
    if (okna) G.view.setLit(new Map(ted));
    if (!T) {
      // se světlem ustupuje i mlha
      G.view.reveal(x, z, r * 1.7);
      G.view.see((a, b) => (d(a, b) < r * 1.25 + 8 ? 1 : 0));
    }
    if (zm.size || okna) {
      G.outLamps();
      audio.sfx(T ? 'pojistky' : 'light_on', T ? { vol: 0.1 + (0.5 * n) / N, rate: 0.75 } : { vol: Math.max(0.12, 0.6 - n * 0.05) });
    }
    // kamera letí s vlnou, kousek za ní
    o.kam?.(Math.min(1, Math.max(0, (n - 2) / Math.max(1, N * 0.8))));
    await wait(T ? 190 : n < 3 ? 260 : 150);
  }
}
/** Zapne město, ve kterém hráč stojí. Vrátí, jestli se to povedlo. */
export async function rozsvitScena(G: Hra): Promise<boolean> {
  const id = obecM(S.city);
  // co si vzala tma, to se nahazuje u trafostanice novými pojistkami
  if (G.floor || G.mode !== 'volno' || G.lock || zhaslo(id) || !rozsv(G, id).jde) return false;
  const E = G.city,
    me = G.me,
    x0 = me.px,
    z0 = me.pz,
    pred = new Map(G.view.lit);
  G.lock = true;
  G.me.path = [];
  G.ui.close();
  // vypínač se zvedá, až když je tma: ve dne by to nikdo neviděl. Do večera se zapojuje a lidi nosí jídlo.
  const cekat = doTmy();
  await G.dim(1, 420);
  if (cekat) {
    G.ui.banner('Večer', 'Lidé nosí polévku a čekají');
    G.pass(cekat, { rest: true, fire: true });
    // kdo se večera nedožil, pro toho se nesvítí
    if (G.poSmrti()) {
      await G.dim(0, 300);
      return false;
    }
    S.food = Math.max(S.food, 78);
    S.water = Math.max(S.water, 78);
    S.warm = Math.max(S.warm, 82);
  }
  vyjasni(300);
  const lide = dav(G, 7 + (MESTO[id]?.pop || 1));
  G.look2();
  G.moodNow(0.01);
  if (cekat) await wait(1900);
  await G.dim(0, 700);
  if (lide[0]) G.ui.float(lide[0].head, veta(R.pick(CEKA), !!lide[0].npc?.f), '#ffe2b0', true);
  await wait(1500);
  const v = rozsvit(G, id);
  // okna, která přibydou, protože se do města vracejí lidé
  G.lit();
  const po = new Map(G.view.lit);
  G.view.setLit(pred);
  const doslo = new Set<number>();
  G.proudDomu(doslo);
  audio.sfx('pojistky');
  G.me.play('search');
  await wait(700);
  audio.sfx('clank');
  G.e.flash = 0.35;
  // kam se kamera podívá: kde je pohromadě nejvíc oken
  const oken = new Map<number, number>();
  for (const k of po.keys()) oken.set(+k.split('/')[0], (oken.get(+k.split('/')[0]) || 0) + 1);
  let kam: [number, number] = [E.w / 2, E.h / 2],
    naj = 0;
  for (const a of E.blds) {
    const p = stredD(a),
      n = E.blds.reduce((s, b) => {
        const q = stredD(b),
          d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return s + (d < 48 ? (oken.get(b.id) || 0) * (1 - d / 64) : 0);
      }, 0);
    if (n > naj) ((naj = n), (kam = p));
  }
  const ppm = Math.max(8, G.basePpm() * 0.36),
    let_ = (k: number, z = 1) => {
      const u = k * k * (3 - 2 * k);
      G.scena = { x: x0 + (kam[0] - x0) * u, z: z0 + (kam[1] - z0) * u, ppm: ppm * z };
    };
  document.body.classList.add('scena');
  let_(0);
  G.moodNow(1.2);
  audio.sfx('horn', { vol: 0.4 });
  await wait(900);
  await vlna(G, { x: x0, z: z0, pred, po, doslo, kam: k => let_(k) });
  G.view.see(() => 1);
  G.view.setLit(po);
  E.sviti = true;
  G.proudDomu();
  let_(1);
  await wait(900);
  const m = MESTO[id];
  G.ui.banner(misto(id)!.cs + ' svítí', v.got.join(' · '));
  audio.slavnost('mesto');
  audio.sfx('potlesk', { vol: 0.5 });
  G.me.play('idle');
  // pomalu zpátky do výšky, ať je vidět co nejvíc světel
  for (let i = 0; i < 26; i++) {
    let_(1, 1 - i * 0.011);
    await wait(130);
  }
  document.body.classList.remove('scena');
  G.scena = null;
  G.moodNow(1.5);
  // zpátky mezi lidi: ti, co čekali, se radují
  panOSvetle(G, id);
  const rad = R.shuf(RADOST);
  R.shuf(lide).forEach((u, i) => {
    u.play(i % 3 ? 'talk' : 'idle');
    if (i < 4) setTimeout(() => G.units.includes(u) && G.ui.float(u.head, veta(rad[i], !!u.npc?.f), '#ffe2b0', true), 700 + i * 650);
    setTimeout(() => u.st !== 'mrtvy' && u.klidne(), 6500 + i * 400);
  });
  G.lock = false;
  G.spawnStreet(true);
  G.view.reveal(x0, z0, 60);
  G.packSeen();
  G.look2();
  G.ui.hud();
  if (v.kraj) {
    await wait(900);
    G.ui.banner(KRAJ[v.kraj].cs + ' svítí celý', DAR[v.kraj].cs + ': ' + DAR[v.kraj].t);
    audio.slavnost('kraj');
  } else if (jeHlavni(id)) G.ui.toast(`Hlavní město svítí. ${KRAJ[m.kraj].cs} je na dosah`, 'crown', 2);
  G.save();
  return true;
}

// ——— tma si přišla, nebo ji hráč zahnal ———
/** Město zhaslo a hráč v něm stojí: tma jde od posledních domů k němu a poslední lampa zhasne nad ním. */
export async function zhasniScena(G: Hra) {
  const E = G.city,
    me = G.me;
  if (G.floor || SPD.sim) {
    // uvnitř stačí, že se zachvějí lampy a venku je najednou ticho
    zhasni(E);
    E.sviti = false;
    G.lit();
    if (!SPD.sim) {
      audio.sfx('pojistky', { rate: 0.75 });
      zachvej(G, me.px, me.pz, 14, 1400);
    }
    return;
  }
  const pred = new Map(G.view.lit),
    x = me.px,
    z = me.pz,
    ppm = G.basePpm();
  E.sviti = false;
  G.lit();
  const po = new Map(G.view.lit);
  G.view.setLit(pred);
  const doslo = new Set(E.blds.map(b => b.id));
  G.proudDomu(doslo);
  G.lock = true;
  me.path = [];
  G.ui.close();
  document.body.classList.add('scena');
  const kam = (k: number, z0 = 1) => {
    const u = k * k * (3 - 2 * k);
    G.scena = { x, z, ppm: ppm * (0.46 + 0.5 * u) * z0 };
  };
  kam(0);
  await wait(900);
  await vlna(G, { x, z, pred, po, doslo, tma: true, kam });
  zhasni(E);
  G.view.setLit(po);
  G.proudDomu();
  G.outLamps();
  audio.ztis(0, 3);
  audio.srdce(0.6, 7);
  await wait(1700);
  document.body.classList.remove('scena');
  G.scena = null;
  G.lock = false;
  G.spawnStreet(true);
  G.look2();
  G.ui.hud();
  G.save();
}
/**
 * Nahodí město, které si tma vzala: jedna pojistka a vlna světla. Poprvé to byla sláva, teď je to úleva.
 * `prace` = kolik minut to trvalo. Město je hráčovo hned: kdyby se světlo mělo o půlnoci vrátit samo, práce nepřijde vniveč.
 */
export async function vratScena(G: Hra, prace = 0) {
  const id = obecM(S.city),
    E = G.city,
    me = G.me;
  if (G.floor || G.mode !== 'volno' || G.lock || !zhaslo(id)) return;
  const pred = new Map(G.view.lit),
    x = me.px,
    z = me.pz,
    ppm = G.basePpm();
  vratSvetlo(id, true);
  if (prace) G.pass(prace);
  // čas utekl i s hráčem: světlo svítí, jen na slávu už není nálada
  if ((G.mode as string) !== 'volno' || G.F) return srovnejSvetla(G);
  G.xp(70);
  zapis('bulb', `${MESTO[id].cs}: zase světlo`);
  if (zatemneno(S.city)) return void G.ui.toast('Nahozeno. Svítit se smí, až odvoláš zatemnění', 'bulb', 1);
  E.sviti = true;
  G.lit();
  const po = new Map(G.view.lit);
  G.view.setLit(pred);
  const doslo = new Set<number>();
  G.proudDomu(doslo);
  audio.sfx('pojistky');
  if (!SPD.sim) {
    G.lock = true;
    document.body.classList.add('scena');
    G.e.flash = 0.3;
    G.scena = { x, z, ppm: ppm * 0.92 };
    await wait(500);
    await vlna(G, { x, z, pred, po, doslo, kam: k => (G.scena = { x, z, ppm: ppm * (0.92 - 0.42 * k * k * (3 - 2 * k)) }) });
    await wait(1100);
    document.body.classList.remove('scena');
    G.scena = null;
    G.lock = false;
  } else rozsvitVse(E, stavM(S.city));
  G.view.see(() => 1);
  G.view.setLit(po);
  G.proudDomu();
  G.outLamps();
  G.look2();
  G.ui.banner(misto(id)!.cs + ' zase svítí', 'Lidé se vracejí domů');
  audio.sfx('potlesk', { vol: 0.3 });
  G.spawnStreet(true);
  G.ui.hud();
  G.save();
}
/** Noc, na kterou se už hráče na vypínač ptala. */
let ptala = -1;
/** Hráč je ve městě, na které právě sahá tma: rozhodne se u vypínače. Nejhůř město na pár dní zhasne. */
export async function prijdeTma(G: Hra) {
  const h = S.tma?.hr;
  if (!h || ptala === h.n || G.mode !== 'volno' || G.lock || G.ui.cur || G.rd || G.F || !oddech()) return;
  ptala = h.n;
  // hráč tu mezitím zapustil kořeny nebo kolem všechno svítí: nikdo nepřijde
  if (!hrozba()) return void rozhodni();
  const jiste = S.dif === 0 || (S.tma!.st[h.m] || 0) >= h.n,
    q = odolnost(h.m, h.k),
    F = SEFOVE[h.k];
  zachvej(G, G.me.px, G.me.pz, 40, 2600);
  audio.sfx('pojistky', { vol: 0.4, rate: 0.7 });
  if (jiste) {
    const v = rozhodni(true);
    await wait(2600);
    if (v) G.ui.toast(zprava(v), 'bulb', 1);
    return;
  }
  let bije = false;
  await wait(2200);
  if ((G.mode as string) !== 'volno' || G.lock || G.ui.cur || G.F) return void (ptala = -1);
  let v: Vysl | null | undefined;
  // jak to dopadlo, platí hned s volbou: kdo stránku zavře dřív, než si odpověď přečte, o nic nepřijde
  const ano = () => void (v = rozhodni(true)),
    ne = () => void (v = rozhodni(false)),
    p = (n: number) => clamp(q.p + n, 5, 95),
    o: Vol[] = [
      {
        cs: 'Postavit se k vypínači',
        ic: 'fist',
        p: 100,
        vp: 'jdou sem',
        ok: { t: 'Vyšli ze tmy a šli rovnou k tobě.', boj: [F.s[0], 2 + (S.dif || 0) + (S.lvl > 12 ? 1 : 0)], fce: () => void (bije = true) }
      },
      {
        cs: 'Zapálit po ulici ohně',
        ic: 'fire',
        p: p(34),
        da: [['drevo', 5]],
        ok: { t: 'Oheň nejde vypnout. Tma to ví.', fce: ano },
        no: { t: 'Ohně zhasly jeden po druhém. Bez větru.', fce: ne }
      },
      {
        cs: 'Vytáhnout lidi z domů',
        ic: 'people',
        p: p(12),
        m: 'talk',
        ok: { t: 'Stáli všichni na ulici a drželi se za ruce.', fce: ano, dov: ['rec', 4] },
        no: { t: 'Nikdo neotevřel.', fce: ne }
      },
      { cs: 'Schovat se a čekat', ic: 'moon', p: 100, vp: slovoT(q.p), ok: { t: 'Počítáš lampy. Pět. Čtyři.', fce: () => void (v = rozhodni()) } }
    ];
  await G.ui.situace(
    { s: { id: 'tma_tady', kde: ['mesto'], ic: 'bulb', t: 'Od posledních domů zhasíná jedna lampa po druhé.', obr: tvarPana(h.k), o } as any, k: {} },
    G.floor ? 'dum' : 'ulice'
  );
  // kdo se postavil k vypínači, ten o městě rozhodne v boji: uteče-li nebo padne, vezme si ho tma
  if (bije && G.F) {
    const F = G.F,
      po = async (jak: string) => {
        const v = rozhodni(jak === 'vyhra' || jak === 'klid');
        await wait(SPD.sim ? 0 : 600);
        await dopadlo(G, v);
      };
    G.poStretu = jak => void po(jak);
    uVypinace.ted = () => G.F === F;
    return;
  }
  // okno smetlo něco jiného, nebo se nikdo neukázal: rozhodne ta noc sama
  await dopadlo(G, v === undefined ? rozhodni(bije || undefined) : v);
}
/** Jak to s městem dopadlo: vydrželo, nebo přijde tma. */
async function dopadlo(G: Hra, v: Vysl | null) {
  if (!v) return;
  if (v.jak === 'zhasla') {
    // po útěku se hráč teprve dostává ven, padlý se probudí už ve tmě
    if (G.mode === 'volno' && !G.lock) await zhasniScena(G);
    if (S.hp > 0) G.ui.banner(MESTO[v.m].cs, 'Tma. Pojistka v trafostanici to spraví');
  } else if (!G.F) G.ui.toast(zprava(v), 'bulb', 1);
  G.save();
}
/** Jednou za vteřinu: přišla ta noc? Kdo u toho stojí, ten rozhoduje. Ostatní se to dozví ráno. */
export function krokTmy(G: Hra) {
  if (jeCas() && !uVypinace.ted()) {
    const h = S.tma!.hr!;
    if (obecM(S.city) === h.m && S.t < h.n * 1440 + 720 + KDY + 200) void prijdeTma(G);
    else {
      const v = rozhodni();
      if (v) G.morning.push(zprava(v));
    }
  }
  rekniTmu(G);
}
