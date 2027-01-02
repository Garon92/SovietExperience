// Co postava umí ve světě: dveře, sklepy, rozvaděče a výtahy, pasti, omráčení a obírání. UI se ptá, co jde, a řekne, co z toho udělat.
import { zBalkonuNaBalkon } from '../world/balkony';
import { stopaOpravy } from './okoli';
import { podMestem } from './podzemi';
import { MIN_VCHODU, opravVchod } from './obyvatele';
import { halaJde } from './tovarna';
import { poStavbe } from './pristav';
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import type { Game } from './game';
import { fk, hk } from './klice';
import type { Unit } from './units';
import type { Box, Door } from '../world/level';
import { E_WALL } from '../world/level';
import { obytny, jeByty, maVytah } from '../world/domy';
import {
  S,
  St,
  Past,
  add,
  mk,
  has,
  take,
  dost,
  spend,
  zaplat,
  it,
  mod,
  um,
  spolu,
  povol,
  cesta,
  stranka,
  clamp,
  stat,
  dnes,
  pouzij,
  maxHp,
  maJm,
  storm,
  dayN,
  kapsa
} from '../core/state';
import { FOES } from '../data/rules';
import { ITEMS } from '../data/items';
import { LOOT } from '../data/items';
import { R, rng, hash } from '../core/rng';
import { hod, STROP } from '../core/stesti';
import { cvic } from './vyvoj';
import { povest } from './rezie';
import { pouzijVenku } from './venku';
import { dejUc } from './ucinky';
import { okraden } from './moc';
import { audio } from '../audio/audio';
import { say, type Npc } from './people';
import { jeSidlo } from './sefove';
import { hlidky, hlidkyKdo } from './obsazeni';
import { mn } from '../core/rod';
import type { Bld } from '../world/panelak';
import { odpracuj, stranou } from './prace';
import { RANA, rana } from './plizeni';
/** Jedna možnost v malém okénku. p = šance, no = proč to nejde. */
export interface Volba {
  id: string;
  cs: string;
  ic: string;
  t: string;
  p?: number;
  /** pod čím si kostka pamatuje smůlu */ kl?: string;
  /** z čeho se šance skládá: [popis, body] */ z?: [string, number][];
  no?: string;
  pozn?: string;
  zle?: boolean;
}
const ma = (i: string) => has(S.inv, i) > 0 || Object.values(S.eq).some(s => s?.i === i);
const kopat = () => ['krumpac', 'lopatka', 'kladivo'].find(ma);
/** Pojistky jsou od vchodu: podzemí pod městem má vlastní agregát. */
export const vTme = (G: Game) => {
  const F = G.floor;
  return !!F && !podMestem(F) && (G.house(F.b.id, F.sec).tma || 0) > S.t;
};
/** Hráče teď nikdo cizí neuvidí: ve vchodě je po pojistkách tma, nebo je kolem kouř. */
export const skryty = (G: Game) => vTme(G) || (S.stats.kourdo || 0) > S.t;
/** Koho hráč uspal, ten nic nevidí, neslyší a nepozdraví. */
export const uspany = (u: { spi?: number }) => (u.spi || 0) > S.t;
/** Kdo je za dveřmi, když máš dobré uši. */
const KDO: Record<string, [jeden: string, vic: string]> = {
  najemnik: ['nájemník', 'nájemníci'],
  najemnice: ['nájemnice', 'nájemnice'],
  dva: ['nájemník', 'dva nájemníci'],
  lide: ['živý člověk', 'živí lidé'],
  lupici: ['zloděj', 'zloději'],
  krysy: ['krysa', 'krysy'],
  psi: ['pes', 'smečka psů'],
  marod: ['jeden ozbrojený', 'ozbrojení'],
  domovnik: ['domovník', 'domovník a jeho lidé']
};
/** Kdo je v bytě za dveřmi doopravdy: živí, bez hráčových lidí. */
export const zaDvermi = (G: Game, d: Door): Unit[] =>
  G.units.filter(u => u.st !== 'mrtvy' && !u.crew && u.side !== 'druh' && G.floor!.room(u.x, u.z)?.flat === d.flat);
export const kdoTam = (G: Game, d: Door) => {
  const F = G.floor!,
    L = zaDvermi(G, d),
    o = G.occ(F.b.id, F.sec, F.f, d.flat),
    // ze dvou nájemníků může zbýt jen jeden z nich
    [jeden, vic] = KDO[o === 'dva' && L.length === 1 && L[0].id.endsWith(':1') ? 'najemnice' : o] || ['někdo', 'někdo'];
  return !L.length ? 'nikdo' : (L.length > 1 ? vic : jeden) + (L.every(uspany) ? ', spí' : '');
};
// ——— dveře ———
export function dvere(G: Game, d: Door): Volba[] {
  const F = G.floor!,
    h = G.house(F.b.id, F.sec),
    o: Volba[] = [],
    ck = G.crowKind(),
    ticho = G.rule('ticho');
  if (d.brick) {
    const silou = S.a.sil >= 10 || um('tezZed') || cesta('hromotluk');
    if (silou) o.push({ id: 'zed', cs: 'Prorazit', ic: 'fist', t: 'Cihly nevydrží. Uslyší to celý dům.', zle: true });
    if (ma('dynamit'))
      o.push({ id: 'dynamit', cs: 'Dynamit', ic: 'burst', t: 'Rána jako za války.', pozn: String(has(S.inv, 'dynamit')), zle: true });
    // potichu to jde i silnému: jestli má být klid, nebo rychlost, to si vybere hráč
    o.push({ id: 'kopat', cs: 'Rozebrat zeď', ic: 'brick', t: 'Hodina práce, ale potichu.', no: kopat() ? '' : 'chce to krumpáč nebo palici' });
    return o;
  }
  o.push({
    id: 'zvonit',
    cs: 'Zaklepat',
    ic: 'klepat',
    t: 'Slušnost. Živí lidé otevřou, ostatní se aspoň ozvou.',
    // kdo neotevřel, neotevře ani za minutu
    no: S.t - (h.rung?.[d.id] ?? -99) < 45 ? 'teď neotevřou' : ''
  });
  if (!d.lock) {
    o.push({ id: 'otevrit', cs: 'Otevřít', ic: 'door', t: 'Je odemčeno.' });
    return o;
  }
  const w = has(S.inv, 'drat'),
    jiste = dratDrzi();
  o.push({
    id: 'drat',
    cs: 'Šperhák',
    ic: 'lock',
    t: 'Potichu: kdo je uvnitř, o tobě neví.' + (jiste ? ' Drát ti zůstane.' : ' Drát se při tom zničí.'),
    p: G.lockChance(d),
    kl: 'zamek',
    z: G.lockRozpis(d),
    no: w || ma('paklice') ? '' : 'chybí drát',
    pozn: 'drát ' + w
  });
  const tise = um('tezPaka') && !(h.paka === S.t || h.paka);
  o.push({
    id: 'pacidlo',
    cs: ck === 'pacidlo' ? 'Páčidlo' : ck === 'sekera' ? 'Sekera' : 'Vykopnout',
    ic: ck === 'pacidlo' ? 'crow' : ck === 'sekera' ? 'swords' : 'leg',
    t: tise ? 'Jednou za vchod to jde úplně potichu.' : 'Rychlé, ale s ránou: kdo je uvnitř, čeká na tebe, a kdo je poblíž, přijde.',
    p: G.crowChance(d),
    kl: 'paceni',
    z: G.crowRozpis(d),
    pozn: tise ? 'potichu' : 'rámus',
    zle: ticho && !tise
  });
  const kl = has(S.inv, 'klice');
  if (kl || h.klic)
    o.push({
      id: 'klice',
      cs: h.klic ? 'Klíč už máš' : 'Zkusit klíče',
      ic: 'key',
      t: h.klic
        ? 'Jeden klíč otevře celý vchod.'
        : 'Potichu, klíč po klíči. Klíče ti zůstanou. Znovu to na stejných dveřích jde, až najdeš další svazek.',
      p: h.klic ? 100 : sanceKlice(d),
      kl: 'klice',
      no: !h.klic && (h.kl?.[d.id] || 0) >= kl ? 'žádný sem nesedl' : '',
      pozn: h.klic ? '' : mn(kl, 'svazek', 'svazky', 'svazků')
    });
  // od sousedů to jde, jen když na patře nějací jsou: kde visí balkony, tam přes zábradlí, jinak z okna do okna
  const sousedi = S.a.mrs >= 6 && F.f > 0 && jeByty(F.b) ? F.lvl.doors.filter(x => x.kind === 'byt' && x.flat !== d.flat) : [];
  if (sousedi.length) {
    const vedle = sousedi.some(x => x.open || (!x.lock && !x.brick)),
      balkon = sousedi.some(x => zBalkonuNaBalkon(F.b, F.sec, F.f, x.flat, d.flat));
    o.push({
      id: 'balkon',
      cs: balkon ? 'Přes balkon' : 'Oknem',
      ic: 'run',
      t: balkon ? 'Od sousedů přes zábradlí. Nikdo nic neuslyší.' : 'Od sousedů z okna do okna, po parapetech. Nikdo nic neuslyší.',
      p: vedle && storm() < 0.5 ? 100 : undefined,
      no: storm() >= 0.5 ? 've vánici by to byl pád' : vedle ? '' : 'nejdřív se dostaň k sousedům'
    });
  }
  if (um('zamKouzlo') && !dnes('kouzlo')) o.push({ id: 'kouzlo', cs: 'Kouzlo', ic: 'star', t: 'Jednou za den otevřeš cokoliv.', p: 100 });
  if (ma('kyselina'))
    o.push({ id: 'kyselina', cs: 'Kyselina', ic: 'acid', t: 'Zámek se rozpustí. Nikdo nic neuslyší.', p: 100, pozn: has(S.inv, 'kyselina') + '×' });
  if (ma('svarecka')) o.push({ id: 'svarecka', cs: 'Svářečka', ic: 'hori', t: 'Panty odříznuté jako nic.', p: 100, pozn: 'smrad' });
  return o;
}
/** Co se neotvírá jen tak: trezor, hrob a kamenná rakev. */
type Zvlast = 'trezor' | 'hrob' | 'sarkofag';
export const zvlast = (b: Box): Zvlast | '' => {
  const k = b.kind as string;
  return k === 'hrob' || k === 'sarkofag' ? k : b.tbl === 'trezor' ? 'trezor' : '';
};
/** Ikona, nadpis a co se s tím dá dělat. */
export function schranka(G: Game, b: Box): [string, string, Volba[]] {
  const z = zvlast(b);
  if (z === 'hrob') {
    const n = has(S.inv, 'svicka'),
      hori = G.city.props[hrobU(G, b)]?.on;
    return [
      'hrob',
      b.cs,
      [
        {
          id: 'svicka',
          cs: 'Zapálit svíčku',
          ic: 'svicka',
          t: 'Chvíle ticha. Svědomí i strach ze tmy se uklidní.',
          no: hori ? 'už tu hoří' : n ? '' : 'nemáš svíčku',
          pozn: n + '×'
        },
        // koho hráč sám pohřbil, toho nechá být
        ...(G.city.props[hrobU(G, b)]?.txt
          ? []
          : [
              {
                id: 'kopat',
                cs: 'Vykopat',
                ic: 'lopata',
                t: 'Co dali mrtvému s sebou. Když tě někdo uvidí, město ti to nezapomene.',
                no: kopat() ? '' : 'chce to krumpáč, lopatku nebo palici',
                pozn: '1 h'
              }
            ])
      ]
    ];
  }
  if (z === 'sarkofag')
    return [
      'hrobka',
      b.cs,
      [
        {
          id: 'viko',
          cs: 'Odsunout víko',
          ic: 'fist',
          t: 'Kámen o kámen. Uslyší to celá stavba.',
          no: S.a.sil >= 7 || ma('pacidlo') || um('tezZed') ? '' : 'chce to sílu 7 nebo páčidlo',
          pozn: 'rámus',
          zle: G.rule('ticho')
        }
      ]
    ];
  return ['safe', 'Trezor', trezor(G)];
}
/** Svíčka na hrobě: ulehčí svědomí a zůstane tam hořet. */
export async function svicka(G: Game, b: Box) {
  const i = hrobU(G, b);
  if (i >= 0) await pouzijVenku(G as any, i);
}
const hrobU = (G: Game, b: Box) =>
  G.city.props.findIndex(p => (p.k as string) === 'hrob' && Math.abs(p.x - b.x - b.w / 2) < 0.8 && Math.abs(p.z - b.z - b.d / 2) < 0.8);
/** Vykopat hrob: hodina práce. Kdo to vidí, ten to roznese. */
export async function vykopat(G: Game) {
  audio.sfx('clank', { vol: 0.5 });
  if (!(await prace(G, 2400, 'Kopání', 'attack', 60))) return false;
  S.nrg = clamp(S.nrg - 9, 0, 100);
  cvic('tez', 30, 'hrob');
  stat('hrobu');
  const w = G.units.find(
    u =>
      (u.side === 'npc' || u.a.look.kind === 'najemnik') &&
      !u.crew &&
      u.st !== 'mrtvy' &&
      u.cin !== 'spi' &&
      u.dist(G.me) < 16 &&
      G.lvl.los([u.x, u.z], [G.me.x, G.me.z], true)
  );
  if (w) {
    G.ui.float(w.head, R.pick(['Nech je spát!', 'Hyeno!', 'Že se nestydíš!']), '#a9d2ff');
    povest('m', -8);
    G.ui.toast('Viděli tě u hrobu. Pověst −8', 'eye', -1);
  }
  return true;
}
/** Kamenné víko. */
export async function viko(G: Game) {
  audio.sfx('clank');
  if (!(await prace(G, 1900, 'Víko', 'attack', 12))) return false;
  G.e.shake = 0.35;
  S.nrg = clamp(S.nrg - 5, 0, 100);
  cvic('tez', 40, 'viko');
  G.calm(-10, 'Rána', 'hrobka');
  rana(G, G.me.x, G.me.z, RANA.dum);
  return true;
}
/** Komu drát při odemykání nepraskne: ukazuje to okénko a podle toho se i platí. */
export const dratDrzi = () => um('zamDrat') || povol('zlodejka') || has(S.inv, 'paklice') > 0;
/** Jak na trezor: stejné okénko jako u dveří. */
export function trezor(G: Game): Volba[] {
  const o: Volba[] = [],
    w = has(S.inv, 'drat'),
    jiste = dratDrzi();
  if (S.kody) o.push({ id: 'kod', cs: 'Zadat kód', ic: 'safe', t: 'Číslo od někoho, kdo ho znal. Otevře jeden trezor.', p: 100 });
  o.push({
    id: 'drat',
    cs: 'Šperhák',
    ic: 'lock',
    t: 'Dvanáct minut hmatání.' + (jiste ? ' Drát ti zůstane.' : ' Drát se při tom zničí.'),
    p: G.sanceTrezor(),
    kl: 'trezor',
    z: G.trezorRozpis(),
    no: w || ma('paklice') ? '' : 'chybí drát',
    pozn: 'drát ' + w
  });
  if (has(S.inv, 'vrtak'))
    o.push({
      id: 'vrtat',
      cs: 'Provrtat',
      ic: 'diamant',
      t: 'Diamant projde vším. Korunka se při tom zničí a je to slyšet.',
      p: 100,
      pozn: 'korunek ' + has(S.inv, 'vrtak'),
      zle: G.rule('ticho')
    });
  if (S.a.sil >= 8)
    o.push({ id: 'silou', cs: 'Vyrvat panty', ic: 'fist', t: 'Povolí určitě, ale uslyší to celý dům.', p: 100, pozn: 'rámus', zle: G.rule('ticho') });
  if (um('zamKouzlo') && !dnes('kouzlo')) o.push({ id: 'kouzlo', cs: 'Kouzlo', ic: 'star', t: 'Jednou za den otevřeš cokoliv.', p: 100 });
  return o;
}
/** Jestli některý klíč sedne: záleží na zámku a na tom, kolik svazků hráč nosí. */
export const sanceKlice = (d: Door) => Math.round([95, 34, 20, 8][d.lock] * [0, 1, 1.6, 2, 2.3][Math.min(4, has(S.inv, 'klice'))]);
// ——— vchod: sklep, rozvaděč, výtah, schránky ———
/** Vchody hned vedle. */
export const vedlejsi = (b: Bld, sec: number) => [sec - 1, sec + 1].filter(s => s >= 0 && s < b.tpl.length);
/** Výtah mají jen vysoké domy. */
export { maVytah };
export function vchod(G: Game): Volba[] {
  const F = G.floor!,
    h = G.house(F.b.id, F.sec),
    o: Volba[] = [],
    B = F.b,
    byty = obytny(B),
    kop = kopat(),
    znam = povol('hornik') || um('zamDruhy'),
    proud = povol('elektrikar') || um('zamProud'),
    umim = proud || S.dov.mec >= 25,
    dil = has(S.inv, 'soucastky') + has(S.store, 'soucastky') >= 2,
    /** dolů se dá normálně sejít po schodech: zasypaná je jen jedna kóje */ sklep = !!F.down;
  // dům, který postavil hráč, nemá pod sebou nic a po nikom tu nic nezbylo: jen po těch, kdo ho stavěli
  if (h.druh)
    o.push({
      id: 'zbytky',
      cs: 'Bedna po stavitelích',
      ic: 'crate',
      t: 'Co na stavbě zbylo, to nechali pod schody.',
      no: h.sklep ? 'už je prázdná' : ''
    });
  if (byty && !h.druh)
    o.push({ id: 'schranky', cs: 'Schránky', ic: 'dopis', t: 'Pošta, kterou už nikdo nevyzvedne.', no: h.schr ? 'už jsou prázdné' : '' });
  if (!h.druh)
    o.push({
      id: 'sklep',
      cs: sklep ? 'Zasypaná kóje' : 'Sklep',
      ic: 'dolu',
      t: sklep
        ? znam
          ? 'Za sutí zůstaly zásoby. Víš, kudy k nim.'
          : 'Za sutí zůstaly zásoby. Hodina kopání.'
        : znam
          ? 'Víš, kudy dolů.'
          : 'Vchod je zasypaný. Hodina kopání.',
      no: h.sklep ? (sklep ? 'už je vybraná' : 'už je vybraný') : znam || kop ? '' : 'chce to krumpáč, lopatku nebo palici',
      pozn: znam ? '15 min' : '1 h'
    });
  // sklepy na sebe navazují: z prostředního vchodu se dá na obě strany, z krajního jen na jednu
  if (um('zamDruhy') && !h.druh)
    for (const s of vedlejsi(B, F.sec))
      o.push({ id: 'chodbou:' + s, cs: `Sklepem do ${s + 1}. vchodu`, ic: 'sipka', t: 'Vyjdeš ve vedlejším vchodě. Nikdo tě neuvidí.' });
  const tma = (h.tma || 0) > S.t,
    tece = G.tece(F.b.id, F.sec);
  if (tece || tma)
    o.push({
      id: 'proud',
      cs: tma ? 'Zapnout pojistky' : 'Vypnout pojistky',
      ic: 'bolt',
      t: tma
        ? 'Proud se vrátí.' + (G.city.sviti ? '' : ' Odkud sem teče, to nikdo neví.')
        : (G.city.sviti || h.mine ? '' : 'Proud sem pořád teče. ') +
          (um('zamProud') ? 'Do zítřka' : 'Na tři hodiny') +
          ' bude tma. Sousedi si tě nevšimnou, ostatní uvidí hůř.',
      no: umim ? '' : 'chce to elektrikáře nebo mechaniku 25'
    });
  if (h.mine) {
    const no = G.c.haly?.[F.b.id + '/' + F.sec] ? '' : halaJde(G, F.b.id + '/' + F.sec);
    o.unshift({
      id: 'hala',
      cs: 'Hala',
      ic: 'hala',
      t: 'Prázdná patra vyrábějí ze skladu do skladu.',
      no,
      pozn: G.c.haly?.[F.b.id + '/' + F.sec] ? G.c.haly[F.b.id + '/' + F.sec].n + ' p.' : ''
    });
  }
  const top = (B.top?.[F.sec] ?? B.floors) - 1;
  if (!h.mine && (um('obcVchod') || cesta('kupec')) && G.c.base && !jeSidlo(G.c, B, F.sec)) {
    const c = cenaVchodu(G);
    o.unshift({
      id: 'koupit',
      cs: 'Koupit celý vchod',
      ic: 'keys',
      t: 'Podepíšou a do večera jsou pryč.',
      no: S.rub >= c ? '' : `chybí ${Math.ceil(c - S.rub)} ₽`,
      pozn: `${c} ₽`
    });
  }
  if (h.vytah || (maVytah(B) && top > 2))
    o.push(
      h.vytah
        ? { id: 'vytah', cs: 'Výtah', ic: 'up', t: 'Jede. Zastaví, kde řekneš.', no: tma ? 'pojistky jsou vypnuté' : tece ? '' : 'nejde sem proud' }
        : {
            id: 'vytah',
            cs: 'Opravit výtah',
            ic: 'up',
            t: 'Potom vyjedeš do kteréhokoliv patra.',
            no: !tece
              ? 'nejde sem proud'
              : povol('elektrikar')
                ? ''
                : !umim
                  ? 'chce to elektrikáře nebo mechaniku 25'
                  : dil
                    ? ''
                    : 'chybí dvě součástky',
            pozn: povol('elektrikar') ? 'zadarmo' : '2 součástky'
          }
    );
  return o;
}
/** Jedna vzácnější drobnost, jaká bývá v téhle schránce. Neprohledává ji, takže nic jiného z ní nemůže přijít nazmar. */
export function drobnost(tbl: string): St {
  const L = LOOT[tbl].filter(x => !ITEMS[x[0]].slot && ITEMS[x[0]].q >= 2),
    i = R.w(Object.fromEntries(L.map(x => [x[0], x[1]])));
  return mk(i, R.int(1, L.find(x => x[0] === i)![2] || 1));
}
export const koristZ = (G: Game, tbl: string, n = 0) => {
  const L = G.roll({ id: 'x', kind: 'krabice', cs: '', x: G.me.x, z: G.me.z, w: 1, d: 1, tbl, seed: 1 } as any);
  while (L.length < n) L.push(...G.roll({ id: 'x', kind: 'krabice', cs: '', x: 0, z: 0, w: 1, d: 1, tbl, seed: 1 } as any));
  return L;
};
async function prace(G: Game, ms: number, cs: string, anim: 'search' | 'attack', min: number) {
  G.lock = true;
  G.me.play(anim);
  const ok = await G.ui.busy(ms, cs);
  G.lock = false;
  G.me.play('idle');
  if (ok) G.pass(min);
  return ok && G.mode === 'volno';
}
/** Kolik stojí vchod bez boje: patra a nebezpečí čtvrti. */
export const cenaVchodu = (G: Game) => {
  const F = G.floor!;
  return Math.round(((spolu('obcVchod') ? 0.67 : 1) * ((F.b.top?.[F.sec] ?? F.b.floors) * 160 + 420 + G.c.danger * 170)) / 10) * 10;
};
export async function udelejVchod(G: Game, id: string, kam = 0) {
  const F = G.floor!,
    h = G.house(F.b.id, F.sec),
    znam = povol('hornik') || um('zamDruhy');
  if (id === 'koupit') {
    const c = cenaVchodu(G);
    if (S.rub < c || G.lock) return;
    audio.sfx('trade');
    const [b, sec] = [F.b.id, F.sec];
    G.lock = true;
    // platí se, bere se vchod i utíká čas najednou: hra zavřená během stmívání nic z toho neutrhne
    void G.fade(() => {
      G.lock = false;
      kapsa(-c);
      cvic('obc', 90, 'vchod');
      (G as any).capture(b, sec);
      G.enterFloor(b, sec, 0, 'vchod');
      G.pass(60);
      G.save();
    }, 420);
    return;
  }
  if (id === 'el' || id === 'top') {
    const [b, sec] = [F.b.id, F.sec];
    audio.sfx(id === 'el' ? 'clank' : 'repair');
    if (
      !(await prace(
        G,
        id === 'el' ? 1900 : 2600,
        id === 'el' ? 'Pojistky a dráty' : 'Kotel a trubky',
        id === 'el' ? 'search' : 'attack',
        MIN_VCHODU[id]
      ))
    )
      return;
    if (!opravVchod(G as any, b, sec, id)) return void G.ui.toast('Materiál mezitím došel', 'hammer', -1);
    cvic('mec', 40, 'oprava');
    G.xp(40);
    stopaOpravy(G, b, sec, id);
    G.checkGoals();
    G.save();
    return;
  }
  if (id === 'schranky') {
    audio.sfx('paper');
    if (!(await prace(G, 900, 'Schránky', 'search', 6))) return;
    h.schr = 1;
    G.calm(-2, 'Cizí pošta', 'dopis');
    cvic('zam', 14, 'schranky');
    vezmi(G, koristZ(G, 'schranky', 1), 'Schránky');
  } else if (id === 'zbytky') {
    audio.sfx('clank');
    if (!(await prace(G, 900, 'Bedna po stavitelích', 'search', 6))) return;
    h.sklep = 1;
    vezmi(G, poStavbe(h.druh!, F.b.tpl.length), 'Po stavitelích');
  } else if (id === 'sklep') {
    audio.sfx('clank');
    const kde = F.down ? 'Zasypaná kóje' : 'Sklep';
    if (!(await prace(G, znam ? 1100 : 2400, kde, 'attack', znam ? 15 : 60))) return;
    h.sklep = 1;
    stat('sklepy');
    S.nrg = clamp(S.nrg - (znam ? 3 : 9), 0, 100);
    cvic('tez', 30, 'sklep');
    G.xp(12);
    vezmi(G, koristZ(G, 'sklep', 2), kde);
    G.vSklepe();
  } else if (id === 'chodbou') {
    const s = vedlejsi(F.b, F.sec);
    if (!s.length) return;
    audio.sfx('door');
    const cil = s.includes(kam) ? kam : s[s.length - 1];
    void G.fade(() => {
      G.enterFloor(F.b.id, cil, 0, 'vchod');
      G.pass(4);
    });
    cvic('tic', 30, 'chodbou');
  } else if (id === 'proud') {
    // co hráč chtěl, to platí: kdyby se proud vrátil sám, než domaká pojistky, znovu ho nevypne
    const zapnout = (h.tma || 0) > S.t;
    audio.sfx('clank', { vol: 0.5 });
    if (!(await prace(G, 900, 'Rozvaděč', 'search', 4))) return;
    if (zapnout) h.tma = 0;
    else {
      const dlouho = um('zamProud');
      h.tma = S.t + (dlouho ? 1440 : 180);
      G.ui.banner('Tma v celém vchodě', (dlouho ? 'Do zítřka' : 'Na tři hodiny') + ' si tě sousedi nevšimnou, ostatní uvidí hůř');
      cvic('mec', 34, 'proud');
      for (const u of G.units)
        if (u.st === 'sedi') {
          u.st = 'klid';
          u.moving = true;
        }
    }
    audio.sfx('pojistky');
    G.tmaVeVchode();
  } else if (id === 'vytah') {
    if (!h.vytah) {
      const C: [string, number][] = povol('elektrikar') ? [] : [['soucastky', 2]];
      if (!dost([S.inv, S.store], C)) return;
      audio.sfx('build');
      // díly se vezmou až hotovou prací: přerušená nic nestojí
      if (!(await prace(G, 1700, 'Výtah', 'attack', 25)) || !zaplat([S.inv, S.store], C)) return;
      h.vytah = 1;
      audio.sfx('pojistky');
      cvic('mec', 52, 'vytah');
      G.xp(20);
      // bez proudu je jen opravený: proč zatím stojí, to se hráč dozví hned
      const stoji = (h.tma || 0) > S.t ? 'až nahodíš pojistky' : G.tece(F.b.id, F.sec) ? '' : 'až sem půjde proud';
      G.ui.toast(stoji ? `Výtah je opravený. Pojede, ${stoji}` : 'Výtah jede', 'up', 2);
      G.opraveno(F.b.id + '/' + F.sec);
    } else {
      audio.sfx('vytah');
      (G as unknown as { bezDarku?(kam: number): void }).bezDarku?.(kam);
      void G.fade(() => {
        G.enterFloor(F.b.id, F.sec, kam, 'vytah');
        G.pass(1);
        (G as unknown as { jelVytahem?(): void }).jelVytahem?.();
      });
    }
  }
  G.save();
}
/** Nabídne kořist v okénku, jako by to byla schránka. */
export function vezmi(G: Game, L: St[], cs: string) {
  const b = {
    id: 'pytel|' + (G.floor ? G.floor.lvl.id : 'ulice') + '|' + G.me.x + ',' + G.me.z + '|' + cs,
    kind: 'kufr',
    cs,
    x: G.me.x,
    z: G.me.z,
    w: 1,
    d: 1,
    tbl: 'kufr',
    seed: 1,
    h: 0.3
  } as any;
  if (!L.length) {
    G.ui.toast(cs + ': nic', 'search');
    return;
  }
  G.c.boxes[b.id] = L;
  G.ui.loot(b, L, true);
  setTimeout(() => G.bags(), 1200);
}
// ——— zdi ———
/** Stěna před hráčem, kterou jde prorazit do vedlejší místnosti. */
export function stena(G: Game): { x: number; z: number; side: 'N' | 'W'; k: string } | null {
  const F = G.floor;
  if (!F || !(um('tezZed') || cesta('hromotluk') || ma('kladivo')) || G.isHome()) return null;
  const L = F.lvl,
    { x, z } = G.me,
    a = G.me.ry,
    smer: [number, number][] = [
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 0]
    ];
  let b: any = null,
    bd = 0.55;
  for (const [dx, dz] of smer) {
    if (L.edge(x, z, dx, dz) !== E_WALL || !L.in(x + dx, z + dz) || !L.free(x + dx, z + dz)) continue;
    if (L.doorAt(x, z, dx, dz)) continue;
    const s = Math.sin(a) * dx + Math.cos(a) * dz;
    if (s < bd) continue;
    bd = s;
    const [X, Z, side] = dz === -1 ? [x, z, 'N'] : dz === 1 ? [x, z + 1, 'N'] : dx === -1 ? [x, z, 'W'] : [x + 1, z, 'W'];
    b = { x: X, z: Z, side, k: ['zed', L.id, X, Z, side].join('|') };
  }
  return b;
}
export async function probourej(G: Game, w: NonNullable<ReturnType<typeof stena>>) {
  G.lock = true;
  G.me.play('attack');
  audio.sfx('clank', { vol: 1 });
  const ok = await G.ui.busy(um('tezZed') ? 800 : 1700, 'Zeď');
  G.lock = false;
  G.me.play('idle');
  if (ok === false || G.mode !== 'volno') return;
  G.pass(um('tezZed') ? 4 : 18);
  if (G.poSmrti()) return;
  S.nrg = clamp(S.nrg - 6, 0, 100);
  (G.c.gone ||= {})[w.k] = 1;
  audio.sfx('build');
  G.e.shake = 0.9;
  G.calm(G.rule('ticho') ? -30 : -14, 'Rána', 'brick');
  cvic('tez', 55, 'zed');
  add(S.inv, mk('cihly', 2));
  stat('zdi');
  G.rebuild();
  G.look2();
  rana(G, G.me.x, G.me.z, RANA.dum);
  G.sense();
  G.save();
}
// ——— pasti ———
const PASTI: Record<Past['t'], [string, string]> = { past: ['Železná past', 'trap'], mina: ['Mina', 'mina'], drat: ['Natažený drát', 'wire'] };
let GEO: Record<string, THREE.BufferGeometry> = {};
const model = (t: Past['t']) => {
  if (!GEO[t]) {
    const g = new GB(7);
    if (t === 'drat')
      g.tube(
        [
          [-0.45, 0.16, 0],
          [0.45, 0.16, 0]
        ],
        0.012,
        '#9a968a',
        { seg: 4 }
      );
    else
      g.lathe(
        t === 'mina'
          ? [
              [0.24, 0],
              [0.26, 0.06],
              [0.2, 0.09],
              [0.07, 0.1],
              [0.06, 0.13]
            ]
          : [
              [0.3, 0],
              [0.31, 0.04],
              [0.22, 0.05],
              [0.2, 0.02]
            ],
        t === 'mina' ? '#4a5236' : '#5c5850',
        { seg: 12, j: 0.1 }
      );
    if (t === 'past')
      for (let i = 0; i < 10; i++) g.at(Math.cos(i * 0.628) * 0.26, 0.04, Math.sin(i * 0.628) * 0.26, g => g.box(0.04, 0.1, 0.02, '#8a857a'), i);
    GEO[t] = g.build();
  }
  const m = new THREE.Mesh(GEO[t], wmat({ grunge: 0.5 }));
  m.castShadow = true;
  return m;
};
/** Kouzelný zámek už dnes byl? S parametrem ho rovnou spotřebuje. */
export const dnesKouzlo = (ted = false) => {
  if (ted) pouzij('kouzlo');
  return dnes('kouzlo') > 0;
};
const kdeId = (G: Game) => (G.floor ? G.floor.lvl.id : 'ulice');
/** Vlastní i objevené pasti v místě, kde hráč je. */
export function kresliPasti(G: Game) {
  const id = kdeId(G),
    r = G.floor ? G.floor.root : G.view.root;
  for (const m of G.pastiM) m.removeFromParent();
  G.pastiM = [];
  for (const p of G.c.pasti || []) {
    if (p.k !== id) continue;
    const m = model(p.t);
    m.position.set(p.x + 0.5, G.lvl.y + 0.01, p.z + 0.5);
    r.add(m);
    G.pastiM.push(m);
  }
}
/** `s` = kus z batohu, ze kterého past bude: spotřebuje se, až když leží. */
export function polozPast(G: Game, t: Past['t'], s: St) {
  const { x, z } = G.me;
  if (!S.inv.includes(s) || !odpracuj(G as never, um('ticPast') ? 0 : 6)) return;
  take(S.inv, s);
  (G.c.pasti ||= []).push({ k: kdeId(G), x, z, t, moje: 1 });
  audio.sfx('clank', { vol: 0.4 });
  cvic('mec', 32, 'past');
  if (!um('ticPast')) {
    G.me.play('search');
    setTimeout(() => G.mode === 'volno' && G.me.play('idle'), 900);
  }
  kresliPasti(G);
  G.ui.toast(PASTI[t][0] + ' leží', PASTI[t][1], 1);
}
/** Cizí pasti: v bytech zlodějů a ozbrojenců, čím nebezpečnější město, tím častěji. Vždycky stejné místo. */
export function nastrazene(G: Game) {
  const F = G.floor;
  G.skryte = [];
  if (!F || G.c.danger < 2) return;
  const h = G.house(F.b.id, F.sec);
  if (h.mine) return;
  for (const fl of F.flats) {
    const o = G.occ(F.b.id, F.sec, F.f, fl.n);
    if (o !== 'lupici' && o !== 'marod') continue;
    const id = fk(F.b.id, F.sec, F.f, fl.n) + ':past',
      r = rng(hash(G.c.seed + id));
    if (G.c.hot?.[id] || !r.ch(0.22 + G.c.danger * 0.03)) continue;
    const C = F.rooms
      .filter(q => q.flat === fl.n && (q.type === 'predsin' || q.type === 'chodba' || q.type === 'garsonka'))
      .flatMap(q => q.cells)
      .filter(p => F.lvl.free(...p));
    if (!C.length) continue;
    const p = r.pick(C);
    G.skryte.push({ id, x: p[0], z: p[1], t: r.ch(G.c.danger > 4 ? 0.3 : 0.08) ? 'mina' : r.ch(0.5) ? 'past' : 'drat' });
  }
}
/** Jak daleko si hráč pasti všimne. */
const vsimne = () =>
  1.6 + S.dov.tic / 30 + (stranka('sest') ? 2.5 : 0) + (S.a.ste >= 6 ? 0.6 : 0) + (povol('veteran') ? 1.2 : 0) + (S.torch ? 0.4 : 0);
export function hledejPasti(G: Game) {
  for (const p of G.skryte)
    if (!p.vidi && Math.hypot(p.x - G.me.x, p.z - G.me.z) <= vsimne() && G.lvl.los([G.me.x, G.me.z], [p.x, p.z], true)) {
      p.vidi = 1;
      const m = model(p.t);
      m.position.set(p.x + 0.5, G.lvl.y + 0.01, p.z + 0.5);
      G.floor!.root.add(m);
      p.m = m;
      G.ui.toast('Pozor, ' + PASTI[p.t][0].toLowerCase(), PASTI[p.t][1], -1);
      if (G.mode === 'volno' && G.me.path.some(q => q[0] === p.x && q[1] === p.z)) {
        G.me.path = [];
        G.goalAct = null;
      }
    }
}
export const sancePast = () => Math.round(clamp(48 + S.dov.tic * 0.35 + S.dov.mec * 0.35 + S.a.mrs * 3 + (um('ticPast') ? 40 : 0), 5, STROP));
export function zneskodni(G: Game, p: Skryta) {
  G.act([[p.x, p.z]], true, async () => {
    if (!G.skryte.includes(p)) return G.ui.toast('Past mezitím sklapla', 'trap', -1);
    G.me.face(p.x, p.z);
    if (!um('ticPast') && !(await prace(G, 1200, 'Past', 'search', 6))) return;
    const h = hod(sancePast(), 'past');
    (G.c.hot ||= {})[p.id] = 1;
    G.skryte = G.skryte.filter(q => q !== p);
    p.m?.removeFromParent();
    if (h.ok) {
      const i = p.t === 'drat' ? 'drat' : p.t;
      add(S.inv, mk(i, 1));
      audio.sfx('loot');
      G.ui.toast(it(i).cs + ' je tvoje', PASTI[p.t][1], 1);
      cvic('tic', 48, 'past');
      cvic('mec', 34, 'past2');
      G.xp(8);
    } else sklapla(G, p.t, G.me.x, G.me.z, null);
  });
}
export interface Skryta {
  id: string;
  x: number;
  z: number;
  t: Past['t'];
  vidi?: number;
  m?: THREE.Object3D;
}
/** Past sklapla: na hráče (u = null), nebo na někoho jiného. */
export function sklapla(G: Game, t: Past['t'], x: number, z: number, u: Unit | null) {
  const y = G.lvl.y,
    P: [number, number, number] = [x + 0.5, y + 1.2, z + 0.5];
  if (t === 'mina') {
    // výbuch jde do okolí, ale ne skrz zeď; stejně jako u granátu
    const zasah = (w: Unit) => Math.max(Math.abs(w.x - x), Math.abs(w.z - z)) <= 1 && G.lvl.los([x, z], [w.x, w.z]);
    audio.sfx('explosion');
    G.e.shake = 1.6;
    G.e.flash = 0.7;
    if (G.floor) G.calm(-35, 'Výbuch', 'burst');
    for (const w of [...G.units]) {
      // hlídka z domu a vojáci jsou jen zastoupení: jejich rány by se nikam nezapsaly
      if (w.st === 'mrtvy' || !zasah(w) || w.side === 'npc' || (w.side === 'druh' && !w.crew)) continue;
      G.zranU(w, R.int(26, 44) * (w === u ? 1.2 : 0.7));
    }
    if (zasah(G.me)) {
      G.hurt(R.int(18, 30) * (u ? 0.6 : 1));
      dejUc('krvaci', 600);
    }
    G.ui.float(P, 'BUM!', '#ff9a4a', true);
    // kdo výbuch přežil, jde se podívat, co to bylo
    if (G.mode === 'volno') rana(G, x, z, RANA.dum);
    return;
  }
  audio.sfx('clank', { vol: 0.9 });
  if (u) {
    G.zranU(u, t === 'past' ? R.int(12, 22) : R.int(3, 7));
    u.slow = 3;
    u.path = [];
    if (t === 'past') u.fx.krvaci = 3;
    G.ui.float(P, t === 'past' ? 'Cvak!' : 'Zakopl', '#ffd86a');
    return;
  }
  G.me.path = [];
  G.goalAct = null;
  if (t === 'past') {
    G.hurt(R.int(8, 15));
    // jaká rána to je, rozhodne past; komu se nic neláme, ten zlomeninu prostě nemá, krvácet kvůli tomu nezačne
    const zlom = R.ch(0.35);
    if (!zlom || !um('lecHoji')) dejUc(zlom ? 'zlom' : 'krvaci', 900);
    G.ui.toast('Past!', 'trap', -1);
  } else {
    G.hurt(3);
    G.ui.toast('Zakopl' + (S.zena ? 'a' : '') + ' jsi', 'wire', -1);
    rana(G, x, z, RANA.dvere);
  }
}
/** Hráč došlápl: není tu cizí past? Vrátí, jestli sklapla. */
export function dosahl(G: Game): boolean {
  const p = G.skryte.find(q => q.x === G.me.x && q.z === G.me.z);
  if (!p || um('ticPast')) return false;
  (G.c.hot ||= {})[p.id] = 1;
  G.skryte = G.skryte.filter(q => q !== p);
  p.m?.removeFromParent();
  sklapla(G, p.t, p.x, p.z, null);
  return true;
}
/** Leží tu cizí past, o které hráč ví a na které by mu sklapla noha? */
export const vidiPast = (G: Game, x: number, z: number) => !um('ticPast') && G.skryte.some(p => p.vidi && p.x === x && p.z === z);
/** Cizí došlápl na vlastní past hráče. */
export function doslapl(G: Game, u: Unit) {
  const L = G.c.pasti;
  if (!L?.length || u.side !== 'zly' || u.st === 'mrtvy') return;
  const id = kdeId(G),
    i = L.findIndex(p => p.k === id && p.x === u.x && p.z === u.z);
  if (i < 0) return;
  const [p] = L.splice(i, 1);
  G.naraz(() => {
    sklapla(G, p.t, p.x, p.z, u);
    stat('pasti');
    cvic('mec', 40, 'sklapla');
    kresliPasti(G);
  });
}
export const mojePast = (G: Game) => (G.c.pasti || []).filter(p => p.k === kdeId(G));
export function seberPast(G: Game, p: Past) {
  G.act([[p.x, p.z]], true, () => {
    // než se k ní došlo, mohl do ní někdo šlápnout
    if (!mojePast(G).includes(p)) return G.ui.toast('Past mezitím sklapla', 'trap', -1);
    if (!odpracuj(G as never, um('ticPast') ? 0 : 3)) return;
    G.c.pasti = G.c.pasti!.filter(q => q !== p);
    add(S.inv, mk(p.t === 'drat' ? 'drat' : p.t, 1));
    audio.sfx('loot');
    kresliPasti(G);
  });
}
// ——— zezadu ———
/** Stojí hráč (nebo ten, kdo zrovna útočí) soupeři za zády? */
export const zezadu = (G: Game, u: Unit, kdo: Unit = G.me) => {
  const a = Math.atan2(kdo.px - u.px, kdo.pz - u.pz);
  let d = Math.abs(a - u.ry) % 6.283;
  if (d > 3.1416) d = 6.283 - d;
  return d > 1.75;
};
const lidsky = (u: Unit) => u.a.look.kind === 'clovek' || u.a.look.kind === 'najemnik';
export const smiOmracit = (G: Game, u: Unit) =>
  // kdo se připlíží, ten to zvládne i bez školy, ale jen zezadu
  (um('ticOmrac') || (G.me.pliz && zezadu(G, u))) &&
  u.side === 'zly' &&
  u.st !== 'mrtvy' &&
  lidsky(u) &&
  !u.elite &&
  !u.foe?.boss &&
  u.foe?.id !== 'domovnik' &&
  u.dist(G.me) < 7;
export const sanceOmracit = (G: Game, u: Unit) =>
  um('ticOmrac') && (zezadu(G, u) || (u as any).spi > S.t)
    ? 100
    : // hromotluka jen tak někdo neuspí
      Math.round(clamp((zezadu(G, u) ? 52 : 38) + mod('quiet') * 0.25 + S.a.mrs * 3 - clamp((u.max / maxHp() - 0.7) * 30, 0, 34), 5, 88));
/** Dojde až k němu. Kdo mezitím popošel, za tím hráč jde dál; když mu uteče, nic se nestalo a pokus se nepočítá. */
function kNemu(G: Game, u: Unit, smi: (G: Game, u: Unit) => boolean, f: () => void, krat = 4) {
  G.act([[u.x, u.z]], true, () => {
    if (!G.units.includes(u) || u.st === 'mrtvy') return;
    const p = G.lvl.mine(() => G.lvl.path([G.me.x, G.me.z], [[u.x, u.z]], { near: true, shut: true }));
    if (smi(G, u) && p && !p.length) return f();
    if (krat > 0 && smi(G, u) && p) return kNemu(G, u, smi, f, krat - 1);
    G.ui.toast('Už je pryč', 'walk', -1);
  });
}
export function omrac(G: Game, u: Unit) {
  kNemu(G, u, smiOmracit, () => {
    G.me.face(u.x, u.z);
    G.me.play('attack');
    setTimeout(() => G.mode === 'volno' && G.me.play('idle'), 700);
    if (hod(sanceOmracit(G, u), 'omrac').ok) {
      audio.sfx('hit', { vol: 0.4 });
      G.ui.float(u.head, 'Dobrou noc.', '#a9d2ff');
      G.potichu(u);
      cvic('tic', 62, 'omrac');
    } else {
      G.ui.float(u.head, '!', '#ff6a4a', true);
      u.angry = true;
      G.fight(false, u);
    }
  });
}
export const sanceOkrast = (G: Game, u: Unit) =>
  Math.round(
    clamp(
      30 +
        mod('quiet') * 0.25 +
        S.a.mrs * 4 +
        S.a.ste * 2 +
        (zezadu(G, u) ? 18 : 0) +
        (u.npc ? 0 : u.st === 'sedi' ? 16 : 0) +
        (maJm('kapsar') ? 34 : 0),
      5,
      97
    )
  );
/** Kdo má kapsy vybrané, v těch chvíli nic nebude. Pamatuje si to město, ne postava na patře: ta se po schodech postaví znovu. */
const KAPSA_DNI = 14;
export const smiOkrast = (G: Game, u: Unit) =>
  um('ticKapsa') &&
  // vlastním lidem se do kapes nesahá; ti na dvoře ani nemají zapsané, co u sebe mají
  !u.crew &&
  !u.npc?.hired &&
  u.st !== 'mrtvy' &&
  lidsky(u) &&
  !(dayN() - (G.c.okr?.[u.id] ?? -99) < KAPSA_DNI) &&
  !u.npc?.hot?.obran &&
  (u.side === 'npc' || (u.side === 'zly' && !u.angry)) &&
  u.dist(G.me) < 7;
/** Tahle kapsa je vybraná, ať se do ní sahalo z rozhovoru, nebo mlčky. */
export function kapsaPryc(G: Game, u: Unit) {
  if (u.npc) (u.npc.hot ||= {}).obran = 1;
  const O = (G.c.okr ||= {});
  for (const k in O) if (dayN() - O[k] >= KAPSA_DNI) delete O[k];
  O[u.id] = dayN();
}
/** Co z kapsy vypadne: jeden kus a pár rublů, které ten člověk opravdu má. */
export function zKapsy(n: Npc): { g: St | null; r: number } {
  const g = n.goods.length ? take(n.goods, R.pick(n.goods), 1) : null,
    r = Math.min(Math.floor(n.rub || 0), R.int(2, 12));
  n.rub -= r;
  kapsa(r);
  if (g) add(S.inv, g);
  return { g, r };
}
/** Něco z cizí kapsy opravdu má: počítá se to a svědomí se ozve pokaždé stejně, ať to bylo mlčky, nebo při řeči. */
export function ukradl(u: Unit) {
  okraden(u.id);
  if (stranka('svedomi')) dejUc('svedomi', 900);
}
export function okrad(G: Game, u: Unit) {
  kNemu(G, u, smiOkrast, () => {
    kapsaPryc(G, u);
    G.me.face(u.x, u.z);
    G.me.play('search');
    setTimeout(() => G.mode === 'volno' && G.me.play('idle'), 800);
    G.pass(1);
    if (G.poSmrti()) return;
    if (hod(sanceOkrast(G, u), 'kapsa').ok) {
      let s: St | null = null,
        rub = 0;
      if (u.npc) ({ g: s, r: rub } = zKapsy(u.npc));
      else {
        if (u.foe) s = mk(R.pick(FOES[u.foe.id].loot)[0], 1, 20);
        rub = R.int(2, 9 + G.c.danger * 2);
        kapsa(rub);
        if (s) add(S.inv, s);
      }
      audio.sfx('loot');
      G.ui.float(
        G.me.head,
        [s && it(s).cs, rub && rub + ' ₽']
          .filter(Boolean)
          .map(x => '+' + x)
          .join(', ') || 'Prázdno',
        '#f0dca0'
      );
      cvic('tic', 50, 'kapsa');
      if (s || rub) ukradl(u);
      return;
    }
    if (u.npc) {
      u.npc.mood -= 3;
      G.ui.float(u.head, R.pick(['Zloděj!', 'Kam hrabeš?', 'Ruce pryč!']), '#ffb09a');
      G.zlodej(u);
    } else {
      G.ui.float(u.head, say('najemnik'), '#a9d2ff');
      G.calm(-16, 'Přistižen' + (S.zena ? 'a' : ''), 'hand');
      u.angry = R.ch(0.5);
    }
  });
}
// ——— střelba do oken ———
/** Hlídka v okně: kdo umí střílet z ulice, sundá ji dřív, než vejde. */
export function oknem(G: Game, b: number, sec: number): string {
  const B = G.city.blds[b],
    top = B.top?.[sec] ?? B.floors;
  for (let f = 0; f < Math.min(top, 5); f++) for (const n of [1, 2]) if (hlidky(G, b, sec, f, n).length) return fk(b, sec, f, n);
  return '';
}
/** Čím se dá střílet z ulice do okna. */
export const puskaDoOkna = () =>
  (['zbran', 'zbran2'] as const).map(q => S.eq[q]).find(s => s && it(s).rng! > 6 && it(s).ammo && has(S.inv, it(s).ammo!) + (s.z || 0) > 0);
export async function strelDoOkna(G: Game, k: string) {
  const w = puskaDoOkna(),
    [b, s, f, n] = k.split('/').map(Number),
    [cil, kdo] = hlidkyKdo(G, b, s, f, n)[0] || [],
    svitilo = G.svetloBytu(b, s, f, n) !== undefined;
  if (!cil) return void G.ui.toast('V okně už nikdo není', 'eye', -1);
  if (!w) return void G.ui.toast('Chce to pušku a náboj', 'gun', -1);
  // míří se dvě minuty, teprve potom padne rána
  if (!odpracuj(G as never, 2)) return;
  if (w.z) w.z--;
  else spend([S.inv], it(w).ammo!, 1);
  G.me.play('shoot' as any);
  audio.sfx('rifle');
  // padne ten, kdo za oknem opravdu stál: uvnitř už ho hráč nepotká
  G.c.dead[cil] = 1;
  cvic('str', 60, 'okno');
  G.xp(18);
  G.ui.toast(
    hlidky(G, b, s, f, n).length ? 'Zásah. Někdo tam ještě je' : svitilo ? 'Světlo v okně zhaslo' : 'Zásah. V okně už nikdo není',
    'target',
    1
  );
  G.killed(kdo!);
  stat('okna');
  setTimeout(() => G.mode === 'volno' && G.me.play('idle'), 700);
  G.lit();
  G.sense();
}
export { hk, maxHp };
