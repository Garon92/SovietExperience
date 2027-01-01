// Města: kraj dá stavebnici, počet obyvatel počet domů, povaha města čtvrti a semínko všechno ostatní.
import { podDomy, velkeDvory, vynech } from './dvorky';
import { koncUlic, podjezdy, zabradli, type Estate } from './estate';
import { pridej } from './pridane';
import { PLODINY, Stavitel, Ctv } from './stavitel';
import { CTVRTE } from './ctvrte';
import { MESTSKE_CTVRTE, trzik } from './ctvrte-mesto';
import { STAV, KrajStav, zeme } from './stavebnice';
import { rozvrh, Ulice, Pruh } from './rozvrh';
import { trat } from './trat-mesta';
import type { Povaha } from '../data/mista';
import type { BK, Bld } from './panelak';
import { DOMY } from './domy';
import { PROPS } from './props';
import { rng, Rng } from '../core/rng';
import { TRATOVA, stavZast } from './mala-trat';
import { MALA } from './mala';
import type { Konec } from './hlasova';
import type { VystO } from './moskva-vystava';
import { postavDiv } from './divy';
import { sezona } from './sezona';
import { mestoMoskvy } from './moskva';
Object.assign(CTVRTE, MESTSKE_CTVRTE);
export interface MestoO {
  kraj: string;
  /** 1 malé místo, 2 město, 3 velké město */ vel: number;
  /** kolik domů tu má stát */ n?: number;
  /** druh malého místa */ typ?: string;
  ruin?: number;
  /** roční období 0 až 3 */ obd?: number;
  /** povaha města (cities.ts) */ tags?: string[];
  /** další část velkého města: 0 je střed */ cast?: number;
  /** hlídá ho brána (rozhoduje game/sila.ts) */ zavrene?: boolean;
  /** čím je ta část známá */ povaha?: Povaha;
  /** první město hry: má hotový domov, dvůr a haldy */ prvni?: boolean;
  /** jméno azbukou na stélu u vjezdu */ jm?: string;
  /** pevně dané čtvrti (zkušebna) */ ctvrti?: string[];
  /** hlas, který sem vedl, je už vyřízený, nebo je zastávka opravená */ po?: boolean;
  /** jak ten hlas skončil */ konec?: Konec;
  /** trať je tu přehrazená nebo zapadlá */ zatar?: 'pan' | 'zavej';
  /** který vagon tu leží vedle kolejí a dá se zachránit */ vuz?: string;
  /** true = podél města vede trať, false = koleje sem nevedou a nádraží tu není */ trat?: boolean;
  /** voda u města je řeka: trať přes ni vede po mostě dál, u moře má konečnou */ most?: boolean;
  /** co ve městě ještě svítí, viz divy.ts */ div?: string;
  /** výstaviště: které kraje svítí */ vyst?: VystO;
  /** Moskva: dostavět prázdná místa (game/svet.ts husta) */ husto?: boolean;
  /** kde má hráč svoje věci: tam se nestaví */ zab?: [number, number, number, number][];
}
const PI = Math.PI,
  VYS: Record<string, number> = {
    domov: 5,
    vezaky: 4,
    mikrorajon: 3.6,
    sidliste: 3,
    trida: 3,
    blok: 2.8,
    zricenina: 3,
    staveniste: 3,
    metro_ct: 3,
    ledova: 3,
    zona: 3,
    hutni: 3,
    rady: 2.5,
    univerzita: 2.2,
    stare_mesto: 2,
    namesti: 2,
    nemocnicni: 2,
    lesik: 2,
    tovarni: 2,
    dulni: 2,
    kosmicka: 2.4,
    vezenska: 1.6,
    vedecka: 1.6,
    skolni: 1.6,
    hraze: 1.8,
    vojenska: 1.4,
    obchodni: 1.4
  },
  Z_TAGU: Record<string, string> = { uhli: 'dulni', ocel: 'hutni', ropa: 'ropna', jadro: 'zona', armada: 'vojenska', vesmir: 'kosmicka' },
  /** čtvrti u vody a naopak ty, které potřebují rovinu */
  U_VODY = new Set(['pristav', 'nabrezi']),
  VOLNE = new Set(['stadion', 'rybnik', 'lesik', 'pole', 'staveniste']),
  /** co se smí zahustit, když domů chybí */
  HUSTE = ['mikrorajon', 'sidliste', 'blok', 'rady', 'kolonie', 'chalupy', 'vezaky', 'stare_mesto', 'naves', 'ledova', 'trida', 'tovarni', 'skolni'],
  /** menší domy do proluk: co v kraji stojí, a když nic, tak činžák */
  MENSI = (K: KrajStav): BK[] => {
    const L = K.rady.filter(k => !RADOVE.has(k));
    return L.length ? L : ['mestan'];
  },
  /** domy, které mívají víc vchodů vedle sebe */
  RADOVE = new Set<BK>(['p5', 'p9', 'stalinka']),
  /** kde se bydlí */
  BYDLI = new Set([
    'domov',
    'sidliste',
    'rady',
    'vezaky',
    'stare_mesto',
    'ledova',
    'metro_ct',
    'blok',
    'trida',
    'mikrorajon',
    'kolonie',
    'chalupy',
    'medresova',
    'horska',
    'univerzita'
  ]);
/** Kolik čtvrtí město má. Průměrně tři až čtyři domy na čtvrť, městečka méně. */
export const pocetCtvrti = (n: number) => (n < 6 ? 2 : n < 9 ? 3 : n < 13 ? 4 : n < 18 ? 5 : n < 23 ? 6 : n < 27 ? 7 : n < 30 ? 8 : 9);
/** Které čtvrti město dostane, od nejdůležitější. Čím město je (přístav, posádka, elektrárna), o to nikdy nepřijde: ustoupí obyčejná čtvrť, a když
 *  žádná není, dostane město jednu navíc. */
function vyberCtvrti(r: Rng, K: KrajStav, n: number, B: number, o: MestoO, more: boolean): string[] {
  const L: string[] = [],
    t = o.tags || [],
    dej = (k: string) => {
      if (L.length < B && !L.includes(k) && CTVRTE[k] && (!U_VODY.has(k) || more) && !(k === 'nadrazni' && o.trat === false)) L.push(k);
    },
    velke = n >= 17,
    stred = !o.cast,
    jadro = new Set<string>(),
    /** čím město je: nic jiného tohle místo nedostane */
    pevne = (k: string) => {
      dej(k);
      if (L.includes(k)) jadro.add(k);
    },
    // čím kraj bydlí: řady, chalupy, věžáky nebo staré uličky
    bydleni = () =>
      r.w({
        sidliste: 30,
        rady: 24,
        mikrorajon: velke ? 34 : 6,
        vezaky: K.byt.vez && n > 9 ? 18 : 0,
        blok: velke ? 24 : 5,
        kolonie: velke ? 8 : 30,
        chalupy: n < 12 ? 26 : 5,
        stare_mesto: K.byt.mestan && n > 10 ? 18 : 0
      });
  if (o.prvni) pevne('domov');
  if (stred) pevne(n >= 9 ? 'namesti' : 'naves');
  // jádro: co město živí. Metro mají velkoměsta, jinde se o něj Střed postará sám
  const zt = r.shuf(t.map(x => Z_TAGU[x]).filter(Boolean));
  if (t.includes('pristav') && (stred || o.povaha === 'r')) pevne('pristav');
  if (stred) {
    if (t.includes('velkomesto')) pevne('metro_ct');
    for (const k of zt.slice(0, n > 20 ? 3 : n >= 9 || B > 2 ? 2 : 1)) pevne(k);
    // kraj si řekne o svoje; důl dostane město i bez uhlí jen někdy
    for (const k of r.shuf(K.musi)) if (!(k === 'dulni' && !t.includes('uhli') && r.ch(0.5)) && (n > 7 || !zt.length)) dej(k);
  }
  const P: Record<string, string[]> = {
    s: ['mikrorajon', 'vezaky', 'sidliste', 'obchodni', 'skolni', 'stadion', 'nemocnicni', 'rady', 'garaze', 'staveniste'],
    p: [zt[0] || 'tovarni', 'kolonie', 'tovarni', 'mikrorajon', 'vozovna', 'nadrazni', 'blok', 'garaze', 'sidliste', 'skolni', zt[1] || 'rady'],
    v: ['blok', 'stare_mesto', 'kostelni', 'trida', 'bazarova', 'chalupy', 'park', 'rady', 'zricenina', 'skolni'],
    u: ['univerzita', 'vedecka', 'mikrorajon', 'lesik', 'obchodni', 'blok', 'skolni', 'stadion', 'park', 'rady'],
    r: ['nabrezi', 'nadrazni', 'blok', 'mikrorajon', 'tovarni', 'kolonie', 'rady', 'obchodni', 'garaze', 'kostelni'],
    d: ['dulni', 'kolonie', 'chalupy', 'tovarni', 'rady', 'sidliste', 'nadrazni', 'garaze', 'obchodni', 'skolni'],
    n: ['nadrazni', 'trida', 'obchodni', 'blok', 'vozovna', 'mikrorajon', 'metro_ct', 'park', 'rady']
  };
  if (o.povaha && P[o.povaha]) {
    const k = P[o.povaha].filter(k => !(k === 'stare_mesto' && !K.byt.mestan) && !(k === 'vezaky' && !K.byt.vez));
    // čím je část známá, to v ní bude vždycky; zbytek pokaždé jinak
    for (const x of k.slice(0, stred ? 3 : 4)) dej(x);
    if (!stred) for (const x of r.shuf(k.slice(4))) dej(x);
  } else if (!stred) for (const x of r.shuf(P.s)) dej(x);
  // každé město někde bydlí a to větší má i třídu, obchodní dům a školu
  const bydlet = Math.max(1, Math.round(B * 0.34) - L.filter(k => BYDLI.has(k)).length);
  for (let i = 0; i < bydlet; i++) dej(o.kraj === 'jakut' && !L.includes('ledova') ? 'ledova' : bydleni());
  if (more && n > 8 && r.ch(t.includes('pristav') ? 0.35 : 0.8)) dej('nabrezi');
  if (velke) for (const k of r.shuf(['trida', 'obchodni', 'univerzita', 'skolni', 'mikrorajon', 'stadion'])) if (r.ch(0.55)) dej(k);
  if (t.includes('zima') && n > 5 && r.ch(0.35)) dej('letiste');
  for (let i = 0; i < 40 && L.length < B; i++)
    dej(r.ch(0.72) ? r.w(K.ctvrti) : r.ch(0.5) ? bydleni() : r.pick(['skolni', 'stadion', 'letiste', 'park', 'garaze', 'staveniste']));
  for (const k of ['rady', 'sidliste', 'kolonie', 'skolni', 'tovarni', 'garaze', 'zricenina']) dej(k);
  // na návsi se bydlí taky, malému městu tak vedle ní zbude místo na to, čím žije
  if (!L.some(k => BYDLI.has(k) || k === 'naves')) {
    let i = L.length - 1;
    while (i >= 0 && jadro.has(L[i])) i--;
    L[i < 0 ? L.length : i] = n < 12 ? 'rady' : 'sidliste';
  }
  return L;
}
/** Rozdělí domy mezi čtvrti: nejdřív obvyklý počet, pak se přidává nebo ubírá, dokud součet nesedí. */
function rozdel(r: Rng, L: string[], n: number): number[] {
  const D = L.map(k => CTVRTE[k].d),
    Q = D.map(d => d[1]);
  const soucet = () => Q.reduce((a, b) => a + b, 0);
  for (let t = 0; t < 400 && soucet() !== n; t++) {
    const d = Math.sign(n - soucet()),
      A = Q.map((_, i) => i).filter(i => (d > 0 ? Q[i] < D[i][2] : Q[i] > D[i][0]));
    if (A.length) {
      // přidává se nejdřív tam, kde se bydlí
      const B = A.filter(i => BYDLI.has(L[i]) === d > 0),
        S = B.length && r.ch(0.75) ? B : A;
      Q[r.pick(S)] += d;
    } else {
      // když domů není dost ani na nejmenší počet, ubírá se tam, kde se nebydlí; bez jediného domu nezůstane nic
      const Z = Q.map((_, i) => i).filter(i => (d > 0 ? BYDLI.has(L[i]) || L.length < 3 : Q[i] > 1)),
        N = Z.filter(i => d > 0 || (L[i] !== 'naves' && !BYDLI.has(L[i]))),
        S = N.length ? N : Z.length || d > 0 ? Z : Q.map((_, i) => i).filter(i => Q[i] > 0);
      if (!S.length) break;
      Q[r.pick(S)] += d;
    }
  }
  return Q;
}
/** Dostaví chybějící domy do mezer: nejdřív do obytných čtvrtí, vždycky s ulicí kolem dokola. Vrátí, kolik se jich nevešlo. */
export function dostav(m: Stavitel, K: KrajStav, kde: [string, Ctv][], n: number, trida: number): number {
  const r = m.r,
    // louka, břeh a staveniště zůstanou volné, dokud je místo jinde
    poradi = (k: string) => {
      const i = HUSTE.indexOf(k);
      return k === 'domov' ? 60 : VOLNE.has(k) ? 50 : i < 0 ? 30 : i;
    },
    Q = kde.slice().sort((a, b) => poradi(a[0]) - poradi(b[0])),
    druhy: BK[] = trida < 2 ? [K.chalupy, K.rady[0], 'drevak'] : [...K.rady, 'p5', K.chalupy];
  // zorané pole je taky zabrané: dům na něm stojí, až když se jinam nevejde
  const pole = m.E.props.filter(p => PLODINY.has(p.k)),
    naPoli = (x0: number, z0: number, x1: number, z1: number) => pole.some(p => p.x > x0 - 2 && p.x < x1 + 2 && p.z > z0 - 1 && p.z < z1 + 1);
  const zkus = (k: BK, q: Ctv, dir: 0 | 1, okraj: number, sekci: number): Bld | null => {
    const d = DOMY[k],
      w = dir ? d.D : d.L * sekci,
      h = dir ? d.L * sekci : d.D;
    for (let z = q.z0 + 1; z + h < q.z1 - 1; z += 2)
      for (let x = q.x0 + 1; x + w < q.x1 - 1; x += 2) {
        if (!m.volno(x - okraj, z - okraj, x + w + okraj, z + h + okraj) || m.drzeno(x - 1, z - 1, x + w + (dir ? 3 : 1), z + h + (dir ? 1 : 3)))
          continue;
        if (okraj > 1 && naPoli(x, z, x + w, z + h)) continue;
        const b = m.dum(k, x, z, dir, { n: sekci });
        if (b) return b;
      }
    return null;
  };
  // co je v cestě a dá se odklidit, ustoupí: drobnosti se do čtvrti vejdou i vedle
  for (const okraj of [3, 2, 1])
    for (const k of okraj > 1 ? druhy : [K.chalupy, 'drevak' as BK, 'kotelna' as BK])
      for (const [ct, q] of Q) {
        if (n <= 0) return 0;
        if (okraj > 1 && poradi(ct) > 40) continue;
        for (const dir of [0, 1] as (0 | 1)[]) {
          if (n <= 0) return 0;
          m.kvota = 1;
          // panelák má být řada, ne kostka: ve městě se napřed zkusí dva až tři vchody, jeden zbude tam, kam se delší nevejde
          let b: Bld | null = null;
          if (okraj > 1 && RADOVE.has(k) && trida > 1)
            for (let s = Math.min(r.w({ 1: 14, 2: 46, 3: trida > 2 ? 40 : 12 }) as any as number, n); s > 1 && !b; s--) b = zkus(k, q, dir, okraj, s);
          // samotný panelák o jednom vchodu je kostka: ve městě místo něj častěji stojí menší dům, který tam patří
          if (!b && k === 'p5' && okraj > 1 && trida > 2 && r.ch(0.6)) b = zkus(r.pick(MENSI(K)), q, dir, okraj, 1);
          b ||= zkus(k, q, dir, okraj, 1);
          if (b) {
            // delší dům vydá za dva, ať město nemá víc bytů, než unese
            n -= b.tpl.length > 2 ? 2 : 1;
            m.odDveri(b, [(q.x0 + q.x1) / 2, q.z1 - 2]);
          }
        }
      }
  return Math.max(0, n);
}
/** Velké město má aspoň jednu obytnou věž, a to tam, kde ji je vidět: u křižovatky. */
function vezNaRoh(m: Stavitel, kde: [string, Ctv][]) {
  if (m.E.blds.some(b => b.kind === 'vez')) return;
  const d = DOMY.vez,
    R = m.E.roads,
    // kde se ulice kříží
    X: [number, number][] = [];
  for (const [i, a] of R.entries())
    for (const b of R.slice(i + 1))
      if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])
        X.push([(Math.max(a[0], b[0]) + Math.min(a[2], b[2])) / 2, (Math.max(a[1], b[1]) + Math.min(a[3], b[3])) / 2]);
  let naj: [number, number, number] | null = null;
  for (const [ct, q] of kde)
    if (BYDLI.has(ct) && ct !== 'domov' && ct !== 'chalupy' && ct !== 'horska')
      for (let z = q.z0 + 1; z + d.D < q.z1 - 1; z += 2)
        for (let x = q.x0 + 1; x + d.L < q.x1 - 1; x += 2) {
          if (!m.volno(x - 3, z - 3, x + d.L + 3, z + d.D + 3) || m.drzeno(x - 1, z - 1, x + d.L + 1, z + d.D + 3)) continue;
          const v = Math.min(400, ...X.map(p => Math.hypot(p[0] - x - d.L / 2, p[1] - z - d.D / 2)));
          if (!naj || v < naj[0]) naj = [v, x, z];
        }
  if (!naj) return;
  m.kvota = 1;
  const b = m.dum('vez', naj[1], naj[2], 0, { n: 1, p: m.r.int(12, 14) });
  if (b) {
    const v = m.vchod(b);
    m.odDveri(b, [v[0], v[1] + 6]);
  }
}
/** Město: od čtyř domů po třicet. Větší se skládá z několika částí. */
function mesto(seed: number, o: MestoO): Estate {
  const K = STAV[o.kraj] || STAV.stred,
    obd = o.obd ?? 0,
    s = sezona(o.kraj, obd),
    r0 = rng(seed ^ 0x51f3),
    n = Math.max(3, o.n ?? (o.vel > 2 ? 28 : 14)),
    trida = n >= 27 ? 4 : n >= 17 ? 3 : n >= 8 ? 2 : 1,
    t = o.tags || [],
    // město na velké řece ji má na mapě vždycky: teče středem, nebo podél nábřeží
    reka = t.includes('reka'),
    chceVodu = t.includes('pristav') || o.povaha === 'r' || reka || r0.ch(K.voda),
    // městečko, které má dvě tváře (přístav a posádka), dostane čtvrť navíc, ať se vejdou obě
    B = o.ctvrti?.length ?? pocetCtvrti(n) + +(n < 9 && !o.cast && [...Object.keys(Z_TAGU), 'pristav'].filter(k => t.includes(k)).length > 1),
    more = chceVodu && (t.includes('pristav') || (reka ? B < 4 : !!K.more || r0.ch(0.5))),
    L = o.ctvrti ?? vyberCtvrti(r0, K, n, B, o, more),
    // zavřené město hlídá brána: stejná města zná i příběh při příjezdu (game/sila.ts)
    zavrene = o.zavrene ?? (t.includes('armada') && (t.includes('jadro') || t.includes('vesmir'))),
    V = rozvrh(r0, L.length, {
      svisle: r0.ch(0.42),
      reka: chceVodu && !more && B > 3,
      more,
      male: n < 9,
      huste: n >= 22,
      zed: zavrene,
      trat: o.trat,
      most: o.most
    });
  const m = new Stavitel(seed, V.w, V.h, zeme(o.kraj, obd), o.kraj, o.ruin ?? 0.35, n >= 22 ? 3 : 2),
    r = m.r;
  m.lampy = K.lampa;
  m.tags = new Set(t);
  m.div = o.div;
  m.jm = o.jm;
  vynech(m, o.div);
  m.metro = t.includes('velkomesto') && !L.includes('metro_ct');
  m.E.led = s.led;
  m.E.obd = obd;
  m.E.start = V.start;
  for (const q of V.voda) m.voda(...q, s.led);
  for (const [a, b, c, d] of V.S) m.silnice(Math.max(0, a), Math.max(0, b), Math.min(m.w, c), Math.min(m.h, d));
  m.drzi(V.start[0] - 9, V.start[1] - 4, V.start[0] + 9, V.start[1] + 4);
  if (V.trat) trat(m, V.trat, V.S, V.start, o.jm);
  // čtvrti na místa: vysoké dozadu, otevřené dopředu, přístav k vodě
  const volne = V.P.slice(),
    hod = (q: Ctv) => q.z0 / m.h + (q.x0 / m.w) * 0.45;
  const umisti = (k: string, kde: Ctv[]) => {
    const c = CTVRTE[k],
      sedi = kde.filter(q => q.x1 - q.x0 >= c.min[0] && q.z1 - q.z0 >= c.min[1]),
      z = (sedi.length ? sedi : kde).slice().sort((a, b) => (hod(a) - hod(b)) * ((VYS[k] ?? 1) >= 2 ? 1 : -1))[0];
    if (!z) return;
    volne.splice(volne.indexOf(z), 1);
    return z;
  };
  const kde: [string, Ctv][] = [],
    ord = L.slice().sort((a, b) => +U_VODY.has(b) - +U_VODY.has(a) || Math.abs((VYS[b] ?? 1) - 1.8) - Math.abs((VYS[a] ?? 1) - 1.8));
  for (const k of ord) {
    const u = volne.filter(q => q.voda),
      q = umisti(k, U_VODY.has(k) && u.length ? u : volne);
    if (q) kde.push([k, q]);
  }
  // políčka navíc: les, rybník, pole, hřiště; podle kraje a velikosti
  const priroda = r0.shuf(
    [
      ...(['asie', 'kazach', 'jakut'].includes(o.kraj) ? [] : ['lesik', 'rybnik']),
      ...(['sever', 'jakut'].includes(o.kraj) ? [] : ['pole']),
      n > 8 ? 'stadion' : 'lesik',
      n > 12 ? 'staveniste' : 'rybnik'
    ].filter(k => !L.includes(k))
  );
  for (const q of volne.slice()) kde.push([priroda.pop() || 'lesik', q]);
  // domy se dělí, až když je jasné, co kde bude: i pole chce stodolu a jeřáb má nad čím stát
  const kv = rozdel(
    r0,
    kde.map(q => q[0]),
    n
  );
  if (zavrene) zed(m, V.start, V.svisle, V.trat);
  // ve velkoměstě jezdí metro do každé čtvrti: kde nemá náměstí ani třídu, tam stojí stanice u ulice
  if (m.metro && !kde.some(q => q[0] === 'trida' || q[0] === 'obchodni')) stanice(m, V.S);
  // nejdřív všechny domy a velké věci, porost a cestičky až nakonec
  m.fronta = [];
  let zbyva = 0;
  for (const [i, [k, q]] of kde.entries()) {
    const pred = m.E.blds.length,
      chtel = kv[i];
    m.kvota = chtel + (VOLNE.has(k) ? 0 : Math.min(zbyva, Math.max(0, CTVRTE[k].d[2] - chtel)));
    m.ctvrt(q, k, CTVRTE[k].jm?.(m) ?? CTVRTE[k].cs);
    CTVRTE[k].f(m, q, K);
    zbyva += chtel - (m.E.blds.length - pred);
  }
  if (trida > 2 && !zavrene) vezNaRoh(m, kde);
  dostav(m, K, kde, n - m.E.blds.length, trida);
  m.kvota = Infinity;
  // na třídu ani do své vlastní čtvrti se nemusela vejít
  if (t.includes('velkomesto') && !m.E.blds.some(b => b.kind === 'metro')) stanice(m, V.S);
  if (!m.E.spots.some(q => q.t === 'trh')) {
    const p = m.volnyKout(15, 9, m.w / 2, m.h / 2);
    if (p) trzik(m, p[0] + 8, p[1] + 3);
  }
  if (o.div) {
    const T = m.E.spots.find(q => q.t === 'trh');
    m.E.div = postavDiv(m, o.div, V.start, T ? [T.x, T.z] : [m.w / 2, m.h / 2]) || undefined;
  }
  podDomy(m);
  velkeDvory(
    m,
    kde.map(q => q[1])
  );
  m.dosad();
  ulice(m, K, V.S);
  vjezd(m, V.start, V.svisle, V.ry, o.jm);
  m.obrubniky();
  const E = dokonci(m);
  zaMostem(m, V.S);
  uVody(m);
  return E;
}
/** Ulice, která končí u vody, má na konci zábradlí a lampu: dál už je jen řeka nebo moře. Staví se do hotového města a co tam stálo, ustoupí. */
function uVody(m: Stavitel) {
  const E = m.E;
  for (const { x0, x1, z } of koncUlic(E)) {
    const n = Math.round((x1 - x0) / 4),
      a = Math.round((x0 + x1) / 2 - n * 2),
      Z = Math.floor(z) - 1;
    m.smaz(
      E.props.filter(p => {
        const q = m.obrys(p);
        return !p.off && q[0] < a + n * 4 && q[2] > a && q[1] < Z + 1 && q[3] > Z - 1;
      })
    );
    for (let i = 0; i < n; i++) pridej(E, 'zabradli', a + 2 + i * 4, Z + 0.5);
  }
}
/** Most končí na břehu, ulice na jih začínají jinde: podél vody je spojí nábřeží, ať silnice nekončí v plotě. */
function zaMostem(m: Stavitel, S: Ulice[]) {
  const sv = (q: Ulice) => q[2] - q[0] < q[3] - q[1];
  for (const v of m.E.voda || []) {
    const z = v[3];
    for (const b of S.filter(q => sv(q) && q[1] < v[1] && q[3] > z && q[3] < z + 9 && (Math.abs(q[0] - v[2]) < 3 || Math.abs(q[2] - v[0]) < 3))) {
      const s = (b[0] + b[2]) / 2,
        c = (q: Ulice) => (q[0] + q[2]) / 2,
        k = S.filter(q => q !== b && sv(q) && q[1] > z && q[1] < z + 5).sort((p, q) => Math.abs(c(p) - s) - Math.abs(c(q) - s))[0];
      const x0 = k && Math.min(b[0], k[0]),
        x1 = k && Math.max(b[2], k[2]);
      if (k && !m.E.roads.some(q => q[1] === z + 1 && q[0] <= x0 && q[2] >= x1)) m.nabrezi(x0, z + 1, x1, z + 5);
    }
  }
}
/** Stanice metra u ulice, co nejblíž ke středu čtvrti: vchodem k chodníku, před ním hodiny. */
function stanice(m: Stavitel, S: Ulice[]) {
  const K: [number, number, 0 | 1][] = [];
  for (const [x0, z0, x1, z1] of S) {
    if (x1 - x0 < z1 - z0) for (let z = z0 + 4; z < z1 - 12; z += 2) K.push([x0 - 12, z, 1], [x0 - 14, z, 1]);
    else for (let x = x0 + 4; x < x1 - 12; x += 2) K.push([x, z0 - 12, 0], [x, z0 - 14, 0]);
  }
  // když je u ulic plno, vejde se aspoň do dvora
  if (m.E.blds.length) for (let x = 6; x < m.w - 16; x += 4) for (let z = 6; z < m.h - 16; z += 4) K.push([x, z, 0]);
  const d = ([x, z]: [number, number, 0 | 1]) => Math.hypot(x + 5 - m.w / 2, z + 5 - m.h / 2);
  for (const [x, z, dir] of K.sort((a, b) => d(a) - d(b))) {
    const b = m.dum('metro', x, z, dir, { ruin: m.ruin * 0.5 });
    if (!b) continue;
    m.misto(dir ? b.x + 10 : b.x + 5, dir ? b.z + 5 : b.z + 10, 'metro');
    m.vec('hodiny_ulice', dir ? b.x + 9 : b.x - 1, dir ? b.z - 1 : b.z + 9, dir ? PI / 2 : 0, { on: true });
    return;
  }
}
/** Zavřené město: zeď s jedinou branou u příjezdu. */
function zed(m: Stavitel, [x, z]: [number, number], svisle: boolean, t?: Pruh) {
  // kudy vede trať, tam ve zdi zůstane mezera
  const dop = (k: number) => k - 2 - (t && t.svisle === svisle ? 13 : 0);
  if (svisle) {
    const zz = z > m.h / 2 ? z - 11 : z + 11;
    m.pas('plot', 2, zz, x - 7, zz, 3, 0, { free: false });
    m.pas('plot', x + 7, zz, dop(m.w), zz, 3, 0);
    m.vec('hlidkova_vez', x - 8, zz + (z > m.h / 2 ? -3 : 3), 0, { on: true });
    m.vec('zavora', x, zz, 0, { free: true });
    m.misto(x + 3, zz + (z > m.h / 2 ? -3 : 3), 'brana');
  } else {
    const xx = x - 11;
    m.pas('plot', xx, 2, xx, z - 7, 3, PI / 2);
    m.pas('plot', xx, z + 7, xx, dop(m.h), 3, PI / 2);
    m.vec('hlidkova_vez', xx - 3, z - 8, 0, { on: true });
    m.vec('zavora', xx, z, PI / 2, { free: true });
    m.misto(xx - 3, z + 2, 'brana');
  }
}
/** Co stojí na silnicích: vraky, zátarasy, lampy, zastávky. */
export function ulice(m: Stavitel, K: KrajStav, S: Ulice[]) {
  const r = m.r,
    st = m.E.start!,
    da = (x: number, z: number) => Math.hypot(x - st[0], z - st[1]) > 16,
    velke = new Set(['autobus', 'trolejbus', 'tramvaj', 'bmp', 'kontejnery', 'cisterna']);
  for (const [x0, z0, x1, z1, hl] of S) {
    const sv = x1 - x0 < z1 - z0,
      len = sv ? z1 - z0 : x1 - x0,
      s = sv ? (x0 + x1) / 2 : (z0 + z1) / 2,
      ws = (sv ? x1 - x0 : z1 - z0) / 2;
    // lampy po obou stranách, pár z nich ještě svítí
    for (let a = 9, i = 0; a < len - 5; a += r.int(17, 24), i++) {
      const o = i % 2 ? ws + 1.5 : -ws - 1.5,
        x = sv ? s + o : x0 + a,
        z = sv ? z0 + a : s + o;
      if (m.volno(Math.round(x - 0.5), Math.round(z - 0.5), Math.round(x + 0.5), Math.round(z + 0.5)))
        m.lampa(x, z, sv ? (o > 0 ? -PI / 2 : PI / 2) : o > 0 ? PI : 0, r.ch(hl ? 0.4 : 0.2));
    }
    // vraky a stroje
    let a = r.int(10, 22),
      vel = 0;
    while (a < len - 10) {
      const k = r.pick(K.ulice),
        x = sv ? s + r.f(-ws + 1, ws - 1) * 0.6 : x0 + a,
        z = sv ? z0 + a : s + r.f(-ws + 1, ws - 1) * 0.6;
      if (da(x, z) && !(velke.has(k) && (vel > 1 || !hl)))
        if (m.vec(k, x, z, sv === r.ch(0.85) ? PI / 2 : 0, { broken: r.ch(0.4), on: r.ch(0.12) }) && velke.has(k)) vel++;
      a += r.int(14, 30);
    }
    // zátaras: ježci a pytle, někdo za nimi topí
    if (hl && r.ch(0.75)) {
      const b = len * r.f(0.3, 0.6);
      for (let i = -1; i < 2; i++) m.vec('jezek', sv ? s + i * 2.4 : x0 + b, sv ? z0 + b : s + i * 2.4);
      m.vec('pytle', sv ? s - 1 : x0 + b - 3, sv ? z0 + b - 3 : s - 1.5, sv ? 0 : PI / 2);
      m.vec('barel', sv ? s + 2 : x0 + b - 3, sv ? z0 + b - 3 : s + 1.8, 0, { on: true });
      m.misto(sv ? s : x0 + b - 4.5, sv ? z0 + b - 4.5 : s, 'silnice');
    }
    // drobnosti na chodníku
    for (const k of r
      .shuf(['zastavka', 'budka', 'poutac', 'rozhlas', 'plakatovaci_sloup', 'automat_voda', 'kvas', 'telefon_boudy', 'sachy'])
      .slice(0, hl ? 6 : 2)) {
      const b = r.f(12, len - 12),
        // co má lícovou stranu, stojí na odvrácené straně ulice: kouká do ulice i na hráče
        o = (r.ch(0.5) && !['poutac', 'automat_voda', 'telefon_boudy', 'budka', 'kvas'].includes(k) ? 1 : -1) * (ws + 2.4);
      const x = sv ? s + o : x0 + b,
        z = sv ? z0 + b : s + o,
        on = r.ch(0.4);
      // u vjezdu stojí jméno města a nic ho nesmí zakrýt
      if (Math.hypot(x - m.E.start![0], z - m.E.start![1]) > 15) m.vec(k, x, z, sv ? (o > 0 ? -PI / 2 : PI / 2) : o > 0 ? PI : 0, { on });
    }
    if (r.ch(0.6)) m.misto(sv ? s : x0 + len * r.f(0.2, 0.8), sv ? z0 + len * r.f(0.2, 0.8) : s, 'silnice');
  }
}
/** Městská stéla na prvním volném místě z nabídky. Před ní musí zůstat kus volna, ať je jméno vidět. */
function stela(m: Stavitel, txt: string | undefined, kde: [number, number][]) {
  const D = PROPS.stela_mesto,
    volno = (x: number, z: number, vpredu: number) => m.volno(x - D.w / 2 - 0.5, z - D.d / 2 - 0.5, x + D.w / 2 + 0.5, z + D.d / 2 + vpredu),
    lezi = (Q: number[][] | undefined, x: number, z: number) =>
      !!Q?.some(q => x + D.w / 2 > q[0] && x - D.w / 2 < q[2] && z + D.d / 2 > q[1] && z - D.d / 2 < q[3]);
  // napřed místo, které nikomu nepatří, pak i kraj cestičky, a když jinak nejde, tak těsně u zdi
  for (const [vpredu, cesty] of [
    [4, 0],
    [2, 0],
    [1, 0],
    [4, 1],
    [1, 1]
  ])
    for (const [x, z] of kde)
      if (volno(x, z, vpredu) && !lezi(m.E.roads, x, z) && (cesty || !lezi(m.res, x, z)) && m.vec('stela_mesto', x, z, 0, { on: true, txt })) return;
}
/** Vjezd do města: stéla, auto a místo, kde hráč vystoupí. */
export function vjezd(m: Stavitel, [x, z]: [number, number], svisle: boolean, ry: number, txt?: string) {
  const E = m.E,
    krok = Array.from({ length: 30 }, (_, i) => i);
  if (svisle) {
    const dol = z > m.h / 2;
    E.auto = { x: x - 1.6, z: z + (dol ? 1 : -1), ry };
    // jméno města musí stát vždycky: když je u silnice plno, posune se kus dál nebo na druhou stranu
    stela(
      m,
      txt,
      krok.flatMap(k => [9, 11, -5, -7, 14, -10].map((o): [number, number] => [x + o, z + (dol ? -3 - k : 4 + k)]))
    );
    E.start = [x + 2, z + (dol ? -3 : 3)];
  } else {
    E.auto = { x: x + 1, z: z - 1.6, ry };
    const vl = x < m.w / 2 ? 1 : -1;
    stela(
      m,
      txt,
      krok.flatMap(k => [-8, -10, 7, 9, -13, 12].map((o): [number, number] => [x - 4 + vl * k, z + o]))
    );
    E.start = [x - 3, z + 1];
  }
  m.zaber(
    Math.round(E.auto.x - (svisle ? 1 : 2.5)),
    Math.round(E.auto.z - (svisle ? 2.5 : 1)),
    Math.round(E.auto.x + (svisle ? 1 : 2.5)),
    Math.round(E.auto.z + (svisle ? 2.5 : 1))
  );
}
/** Tržiště je tam, kde stojí víc stánků pohromadě, ne u kiosku před metrem. */
function trhDopredu(E: Estate) {
  const T = E.spots.filter(s => s.t === 'trh'),
    kolem = (s: { x: number; z: number }) => T.filter(q => Math.hypot(q.x - s.x, q.z - s.z) < 24).length,
    n = T.slice().sort((a, b) => kolem(b) - kolem(a))[0];
  if (!n || n === T[0]) return;
  const i = E.spots.indexOf(T[0]),
    j = E.spots.indexOf(n);
  E.spots[i] = n;
  E.spots[j] = T[0];
}
/** Poslední úpravy: volná místa pro lidi, start na volné dlaždici, dveře bez překážek. */
/** Čísla domů po ulicích: na jedné straně sudá, na druhé lichá, a jdou za sebou. `od` = které domy se číslují. */
export function cisla(E: Estate, od = 0) {
  const nove = E.blds.slice(od),
    prvni = od ? Math.max(0, ...E.blds.slice(0, od).map(b => b.no)) + 1 : Math.min(...nove.map(b => b.no)),
    kde = nove.map((b, i) => {
      const x = b.x + (b.dir ? b.D : b.L) / 2,
        z = b.z + (b.dir ? b.L : b.D) / 2;
      let naj = [1e9, 0, i, i % 2];
      E.roads.forEach((q, u) => {
        const lezi = q[2] - q[0] > q[3] - q[1],
          d = Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3]));
        if (d < naj[0]) naj = [d, u, lezi ? x : z, +(lezi ? z > (q[1] + q[3]) / 2 : x > (q[0] + q[2]) / 2)];
      });
      return { b, ul: naj[1], a: naj[2], str: naj[3] };
    });
  kde.sort((p, q) => p.ul - q.ul || p.a - q.a);
  const dal = [prvni + (prvni % 2), prvni + 1 - (prvni % 2)];
  for (const { b, str } of kde) {
    b.no = dal[str];
    dal[str] += 2;
  }
  for (const e of E.entries) e.no = E.blds[e.b].no;
}
/** Domy stěnou na stěně: do sousedovy zdi se okna nedělají. */
function slepeStiny(E: Estate) {
  const O = (b: Bld): [number, number, number, number] => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)];
  for (const b of E.blds) {
    const [x0, z0, x1, z1] = O(b),
      S = E.blds
        .filter(q => q !== b && q.kind !== 'jurta')
        .map(q => [...O(q), Math.min(...(q.top || [q.floors]), q.floors)] as [number, number, number, number, number])
        .filter(q => q[0] < x1 && q[2] > x0 - 1 && q[1] < z1 && q[3] > z0 - 1);
    if (S.length) b.slep = S;
  }
}
export function dokonci(m: Stavitel): Estate {
  const E = m.E,
    L = m.lvl;
  if (E.led) for (const i of m.hladina) L.solid[i] = L.low[i] = 0;
  // po prknech se přes vodu přejde v každém ročním období
  for (const [x0, z0, x1, z1] of E.lavky || [])
    for (let z = Math.round(z0); z < Math.round(z1); z++)
      for (let x = Math.round(x0); x < Math.round(x1); x++) if (L.in(x, z) && m.hladina.has(L.i(x, z))) L.solid[L.i(x, z)] = L.low[L.i(x, z)] = 0;
  for (const i of m.mel) L.solid[i] = L.low[i] = 0;
  podjezdy(E);
  zabradli(E);
  m.uklid();
  m.nastenka();
  const volne = (x: number, z: number) => L.in(x, z) && !L.solid[L.i(x, z)],
    najdi = (x: number, z: number): [number, number] => {
      for (let d = 0; d < 14; d++)
        for (let a = -d; a <= d; a++)
          for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && volne(x + a, z + b)) return [x + a, z + b];
      return [x, z];
    };
  E.start = najdi(Math.round(E.start![0]), Math.round(E.start![1]));
  for (const e of E.entries) {
    const [a, b] = e.out;
    for (const [x, z] of [e.out, e.tiles[0], [a + (e.side === 'W' ? 1 : 0), b + (e.side === 'W' ? 0 : 1)]] as [number, number][])
      if (L.in(x, z)) L.solid[L.i(x, z)] = 0;
  }
  slepeStiny(E);
  cisla(E);
  m.prujdi(E.start);
  m.odeDveri();
  m.odeKoleji();
  m.vyslapej();
  // kam se od příjezdu nedá dojít, tam lidé nebývají
  const D = L.dosah(E.start[0], E.start[1]);
  E.spots = E.spots
    .map(q => {
      const [x, z] = najdi(q.x, q.z);
      return { x, z, t: q.t };
    })
    .filter(q => D[L.i(q.x, q.z)]);
  // pár zákoutí navíc, ať není na malém místě pusto
  for (let i = 0; E.spots.length < 9 && i < 300; i++) {
    const x = m.r.int(8, L.w - 9),
      z = m.r.int(8, L.h - 9);
    if (!volne(x, z) || !D[L.i(x, z)] || E.spots.some(q => Math.hypot(q.x - x, q.z - z) < 15) || Math.hypot(E.start[0] - x, E.start[1] - z) < 20)
      continue;
    E.spots.push({ x, z, t: m.r.pick(['ranni', 'ulicka', 'silnice', 'zahrada']) });
  }
  // domov druhé generace si hráč vybere sám; zatím ukazuje na první byt
  if (m.domov) {
    E.home = m.domov;
    // u nejbližšího sudu čeká první člověk
    const h = E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)!.out,
      d = (q: { x: number; z: number; t: string }) => Math.hypot(q.x - h[0], q.z - h[1]) + (q.t === 'barel' ? 0 : 60);
    E.spots.sort((a, b) => d(a) - d(b));
    trhDopredu(E);
    return E;
  }
  trhDopredu(E);
  const e = E.entries.find(e => D[L.i(...e.out)]) || E.entries[0];
  E.home = e ? { b: e.b, sec: e.sec, floor: 0, flat: 0 } : { b: 0, sec: 0, floor: 0, flat: 0 };
  return E;
}
export function makeMesto(seed: number, o: MestoO): Estate {
  if (o.vel === 1 || o.typ) {
    const obd = o.obd ?? 0,
      K = STAV[o.kraj] || STAV.stred;
    const E = dokonci((MALA[o.typ || 'vesnice'] || MALA.vesnice)(seed, K, { ...o, obd }, sezona(o.kraj, obd)));
    if ((o.typ || '') in TRATOVA) {
      stavZast(E, !!o.po, K.lampa, o.zatar);
      E.zt = (o.po ? 1 : 0) + (o.zatar || '');
    }
    return E;
  }
  return o.kraj === 'moskva' && !o.ctvrti ? mestoMoskvy(seed, o) : mesto(seed, o);
}
