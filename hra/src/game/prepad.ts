// POZOR, PROZRAZUJE: co se stane na cestě: přepadení a porucha složené podle kraje, nákladu a toho, čím se jede.
import { FOES } from '../data/rules';
import { ks } from '../core/rod';
import type { Hra } from './base';
import { S, mod, clamp, val, stat, has, um, take, obdobi } from '../core/state';
import { R } from '../core/rng';
import { misto } from '../data/mista';
import { AUT } from '../data/auta';
import { Cesta, naOcich } from './doprava';
import { poRuce } from './obchod';
import { ranaU, stupen } from '../data/tuning';
import { kolikV, prorazV, skodaV } from './sila-vlaku';
import { mytoV } from './vliv';
import { sezona } from '../world/sezona';
import type { Vol, Fx } from '../data/events';
/** Kdo v kraji číhá u cesty: nepřítel, kolik jich je a co říkají. */
const KDO: Record<string, [string, [number, number], string[]][]> = {
  stred: [
    ['maroder', [2, 4], ['Přes cestu leží strom. Čerstvě pokácený.', 'Zátaras z pneumatik. Hoří.']],
    ['strazny', [2, 3], ['Stůl přes cestu. Na něm pušky a čaj.', 'Závora. Dva chlapi leští nové hlavně.']]
  ],
  moskva: [
    ['maroder', [2, 4], ['Přes okruh leží trolejbusy. Schválně.']],
    ['metrar', [2, 3], ['Z kanálu lezou lidé a mávají.']]
  ],
  sever: [
    ['lovec', [2, 3], ['Ve sněhu stopy. Vedou k tobě.']],
    ['omrzlik', [2, 4], ['Stojí na silnici. Nehýbou se. Pak ano.']]
  ],
  povolzi: [
    ['maroder', [2, 4], ['Most hlídají. Prý je jejich.']],
    ['paserak', [2, 3], ['Člun bez světel přirazil ke břehu.']]
  ],
  ural: [
    ['ostraha', [2, 3], ['Závora. Nápis: DÁL SE STŘÍLÍ.']],
    ['maroder', [3, 4], ['U huti čekají chlapi s trubkami.']]
  ],
  zsibir: [
    ['vrtar', [2, 3], ['Cestu přehradil bagr. Motor běží.']],
    ['maroder', [2, 4], ['Na mostě přes bažinu hoří sudy.']]
  ],
  vsibir: [
    ['lovec', [2, 3], ['Z tajgy vyšel výstřel. Varovný.']],
    ['medved', [1, 1], ['Uprostřed cesty sedí medvěd.']]
  ],
  jakut: [
    ['omrzlik', [2, 3], ['V mlze někdo jde. Pomalu.']],
    ['vlk', [3, 5], ['Vlci běží vedle tebe už hodinu.']]
  ],
  dalny: [
    ['paserak', [2, 4], ['Džípy. Japonské. Blokují cestu.']],
    ['maroder', [2, 4], ['Z příkopu se zvedli chlapi. Čekali na tebe.']]
  ],
  jih: [
    ['kozak', [2, 4], ['Mýto. Vybírají ho na koních.']],
    ['gopnik', [3, 4], ['„Oheň máš?“ A už jsou kolem tebe.']]
  ],
  ukraj: [
    ['stalker', [2, 3], ['Masky, dozimetry, samopaly.']],
    ['maroder', [2, 4], ['Na silnici leží panenka. Past.']]
  ],
  pobalti: [
    ['partyzan', [2, 4], ['Les ztichl. Pak někdo zahvízdal.']],
    ['maroder', [2, 3], ['Na křižovatce chybí značky. Schválně.']]
  ],
  kavkaz: [
    ['horal', [2, 4], ['Klan zavřel průsmyk. Chce slovo.']],
    ['maroder', [2, 4], ['Kámen spadl před auto. Druhý za něj.']]
  ],
  kazach: [
    ['jezdec', [2, 4], ['Prach na obzoru. Jezdci.']],
    ['maroder', [2, 3], ['Karavana stojí. Lidé ne.']]
  ],
  asie: [
    ['basmac', [2, 4], ['Z dun vyjeli jezdci v šátcích.']],
    ['paserak', [2, 3], ['Velbloudi, bedny, pušky.']]
  ]
};
/** Na kolejích, na vodě a na ranveji číhá někdo jiný a jinak. */
const JINDE: Record<string, [string, string[]]> = {
  koleje: ['maroder', ['Na kolejích leží kláda. Čerstvě pokácená.', 'Návěst svítí červeně. U ní stojí lidé s pytli.']],
  voda: ['paserak', ['Člun bez světel jede podél tebe.', 'Přes plavební dráhu je natažené lano.']],
  vzduch: ['paserak', ['Na ranveji stojí džípy. Čekají na tebe.']]
};
const NARAZ: Record<string, [string, string]> = {
  silnice: ['Uskočili. Zrcátko ne.', 'Náraz. Auto stojí a oni jdou.'],
  koleje: ['Kláda letěla dál než oni.', 'Lokomotiva zůstala stát. Oni ne.'],
  voda: ['Lano prasklo. Zmizeli za zádí.', 'Lano drželo. Už lezou na palubu.'],
  vzduch: ['Kola se zase odlepila. Druhé přistání vyšlo.', 'Džíp stál uprostřed dráhy.'],
  kolo: ['Uskočili. Dál už to bylo z kopce.', 'Chytili tě za nosič.'],
  sane: ['Uskočili. Psi ani nezpomalili.', 'Postroj se zamotal. Už jsou u tebe.'],
  sobi: ['Uskočili. Paroží mělo přednost.', 'Postroj se zamotal. Už jsou u tebe.']
};
/** Samotnému medvědovi se neříká „oni“. */
const SAM: Record<string, string> = {
  'Projet je': 'Projet kolem něj',
  'Obejít je potichu': 'Obejít ho potichu',
  'Uskočili. Zrcátko ne.': 'Uskočil. Zrcátko ne.',
  'Uskočili. Dál už to bylo z kopce.': 'Uskočil. Dál už to bylo z kopce.',
  'Uskočili. Psi ani nezpomalili.': 'Uskočil. Psi ani nezpomalili.',
  'Náraz. Auto stojí a oni jdou.': 'Náraz. Auto stojí a on jde.',
  'Chytili tě za nosič.': 'Chytil tě za nosič.',
  'Postroj se zamotal. Už jsou u tebe.': 'Postroj se zamotal. Už je u tebe.',
  'Prošel jsi jim za zády.': 'Prošel jsi mu za zády.',
  'Křuplo to. Už se dívají.': 'Křuplo to. Už se dívá.',
  'Mají dost. Ty taky.': 'Má dost. Ty taky.',
  'Chtějí víc než maso.': 'Chce víc než maso.'
};
const F = (t: string, x: Partial<Fx> = {}): Fx => ({ t, ...x });
/** Přepadení. Škoda i mýto rostou s cenou nákladu. */
export function prepadeni(G: Hra, c: Cesta): { s: any; k: any } {
  const kr = misto(R.ch(0.5) ? c.kam : S.city)?.kraj || 'stred',
    kudy = c.auto ? AUT[c.auto.t].kudy : 'silnice',
    lod = kudy !== 'silnice',
    [kdo, [a, b], vety] = lod ? [JINDE[kudy][0], [2, 4], JINDE[kudy][1]] : R.pick(KDO[kr] || KDO.stred),
    zvire = kdo === 'vlk' || kdo === 'medved',
    n = kdo === 'medved' ? 1 : clamp(Math.round((R.int(a, b) + (S.parta.length > 1 ? 1 : 0)) * (kudy === 'koleje' ? kolikV(c.auto) : 1)), 1, 6),
    naraz = NARAZ[c.auto && NARAZ[c.auto.t] ? c.auto.t : kudy],
    mt = (t: string) => (n === 1 && SAM[t]) || t,
    cena = naOcich(c.auto),
    myto = Math.max(15, Math.round((cena * R.f(0.05, 0.1) + 12) / 5) * 5),
    boj: [string, number] = [kdo, n],
    ub = (k: number) => () => {
      if (!c.auto) return;
      c.auto.st = clamp(c.auto.st - k * ranaU(c.auto.up) * skodaV(c.auto), 3, 100);
      return `${AUT[c.auto.t].cs} ${Math.round(c.auto.st)} %`;
    },
    o: Vol[] = [];
  if (c.auto)
    o.push({
      cs: lod ? 'Plný výkon' : mt('Projet je'),
      ic: 'volant',
      // klín na čele odhodí kládu i s tím, kdo ji tam dal
      p: Math.min(95, Math.round(38 + S.dov.riz * 0.45 + prorazV(c.auto))),
      ok: F(mt(naraz[0]), { fce: ub(4), xp: 25 }),
      no: F(mt(naraz[1]), { fce: ub(18), boj })
    } as Vol);
  else
    o.push({
      cs: mt('Obejít je potichu'),
      ic: 'quiet',
      p: 40,
      m: 'quiet',
      ok: F(mt('Prošel jsi jim za zády.'), { xp: 25, dov: ['tic', 1] as any }),
      no: F(mt('Křuplo to. Už se dívají.'), { boj })
    } as Vol);
  if (zvire)
    o.push({
      cs: 'Hodit maso',
      ic: 'meat',
      p: 88,
      da: [['maso', 1]],
      dar: 1,
      ok: F(mt('Mají dost. Ty taky.')),
      no: F(mt('Chtějí víc než maso.'), { boj })
    } as Vol);
  else {
    if (mytoV() < 0)
      o.push({
        cs: 'Ukázat glejt',
        ic: 'razitko',
        p: 72,
        ok: F('Přečetli jméno a uhnuli z cesty.', { xp: 20 }),
        no: F('Číst neumí. Střílet ano.', { boj })
      } as Vol);
    else
      o.push({
        cs: 'Zaplatit mýto',
        ic: 'coin',
        p: 100,
        rub: myto,
        ok: F(lod ? 'Peníze spočítali. Cesta je volná.' : 'Peníze spočítali. Závora jde nahoru.')
      } as Vol);
    o.push({
      cs: 'Domluvit se',
      ic: 'conv',
      p: 34,
      m: 'talk',
      ok: F('Znají tvého bratrance. Žádného nemáš.', { xp: 30, pov: { ['k:' + kr]: 2 } as any }),
      no: F('Řeči je nezajímají.', { boj })
    } as Vol);
  }
  o.push({ cs: 'Bojovat', ic: 'swords', p: 100, vp: (n > 1 ? n + '× ' : '') + FOES[kdo].cs.toLowerCase(), ok: F('Tak pojďte.', { boj }) } as Vol);
  stat('prepadeni');
  const motor = !!c.auto && !['kolo', 'sane', 'sobi'].includes(c.auto.t),
    snih = sezona(kr, obdobi()).snih > 0.2,
    t = R.pick(vety).replace(snih ? '' : 'Ve sněhu', snih ? '' : 'V blátě');
  return {
    s: {
      id: 'prepad',
      kde: ['cesta'],
      ic: zvire ? 'wolf' : 'bandita',
      t: motor ? t : t.replace('před auto. Druhý za něj', 'před tebe. Druhý za tebe'),
      o
    },
    k: {}
  };
}
/** Porucha: opravit díly, umem, nebo časem. */
export function porucha(G: Hra, c: Cesta): { s: any; k: any } {
  const a = c.auto!,
    // na silnici pomůže jen to, co jede s ním: batoh a tenhle vůz, ne sklad doma
    veze = (i: string) => has(S.inv, i) + has(a.nak, i),
    n = clamp(Math.round(AUT[a.t].bedny / 9) + 1, 1, 6),
    vety: Record<string, string[]> = {
      ropa: ['Motor zakašlal a je ticho.', 'Něco pod kapotou zpívá. Falešně.', 'Kouř. Bílý. To je špatná barva.'],
      uhli: ['Lokomotiva syčí tam, kde nemá.', 'Tlak v kotli šel dolů. Rychle.'],
      maso: ['Spřežení se zamotalo a pere se.'],
      rukou: ['Čep páky praskl. Pumpuješ naprázdno.', 'Osa se zadřela. Kolo jen klouže.', 'Povolil převod. Páka jde, drezína ne.']
    },
    // co nemá motor, tomu nemá co zakašlat: ruční drezína má jen páku, převod a osy
    t = R.pick(AUT[a.t].pali ? vety[AUT[a.t].pali![0]] || vety.ropa : vety.rukou),
    ub = (k: number) => () => {
      a.st = clamp(a.st - k, 3, 100);
      return `${AUT[a.t].cs} ${Math.round(a.st)} %`;
    },
    o: Vol[] = [
      {
        cs: `Vyměnit díl (${n}×)`,
        ic: 'wrench',
        p: 100,
        da: [['soucastky', n]],
        ok: F('Šroub navíc? Bude se hodit.', { h: 1, fce: () => void (a.st = clamp(a.st + 6, 0, 100)) })
      } as Vol,
      {
        cs: veze('naradi') ? 'Kufřík a kletba' : 'Drát a kletba',
        ic: 'wire',
        p: Math.min(96, Math.round(30 + S.dov.mec * 0.6 + (veze('naradi') ? 28 : 0))),
        ok: F('Drží to. Nikdo neví proč.', { h: 2, xp: 30, dov: ['mec', 1] as any }),
        no: F('Drát praskl. Kletba ne.', { h: 5, warm: -18, fce: ub(12) })
      } as Vol,
      {
        cs: 'Čekat na pomoc',
        ic: 'wait',
        p: 62,
        ok: F(
          {
            silnice: 'Zastavil traktorista. Nechtěl nic.',
            koleje: 'Přijela drezína. Dva chlapi, jeden klíč.',
            voda: 'Rybář tě vzal do vleku. Nechtěl nic.',
            vzduch: 'Sednout do pole šlo. Traktorista měl nářadí.'
          }[AUT[a.t].kudy],
          { h: 7, warm: -10 }
        ),
        no: F('Nikdo se neukázal. Celou noc.', { h: 14, warm: -30, food: -14 })
      } as Vol
    ];
  if (AUT[a.t].kudy === 'silnice' && veze('vodka'))
    o.splice(2, 0, {
      cs: 'Vodka řidiči kamionu',
      ic: 'vodka',
      p: 90,
      da: [['vodka', 1]],
      dar: 1,
      ok: F('Za hodinu hotovo. Za láhev.', { h: 1 }),
      no: F('Vypil ji a odjel.', { h: 3 })
    } as Vol);
  void G;
  void mod;
  void um;
  stat('poruchy');
  return { s: { id: 'porucha', kde: ['cesta'], ic: 'oprava', t, o }, k: {} };
}
/** Led pod autem povolil. Kdo skočí včas, přijde jen o náklad. */
export function ledPraskl(G: Hra, c: Cesta): { s: any; k: any } {
  const a = c.auto!,
    // co půjde pod led, se spočítá stejně předem i doopravdy
    pujde = (k: number) => a.nak.filter(s => val(s) > 0).map(s => [s, Math.ceil(s.n * k)] as const),
    kusuPod = (k: number) => pujde(k).reduce((n, q) => n + q[1], 0),
    lehci = kusuPod(0.35),
    pryc = (k: number) => () => {
      let n = 0;
      for (const [s, m] of pujde(k)) {
        take(a.nak, s, m);
        n += m;
      }
      a.st = clamp(a.st - 22 * k - 8, 3, 100);
      return n ? `Pod ledem ${n === 1 ? 'zůstal' : n < 5 ? 'zůstaly' : 'zůstalo'} ${ks(n)} nákladu` : `Auto ${Math.round(a.st)} %`;
    },
    o: Vol[] = [
      {
        cs: 'Plyn až na podlahu',
        ic: 'volant',
        p: Math.round(34 + S.dov.riz * 0.5),
        ok: F('Břeh. Za tebou jen voda.', { xp: 35, dov: ['riz', 4] as any }),
        no: F('Kola protočila vodu.', { warm: -45, fce: pryc(0.6) })
      } as Vol,
      lehci
        ? ({
            cs: 'Vyházet náklad',
            ic: 'bag',
            p: 88,
            vp: `−${ks(lehci)}`,
            ok: F('Lehčí auto led unesl.', { fce: pryc(0.35) }),
            no: F('Málo a pozdě.', { warm: -30, fce: pryc(0.7) })
          } as Vol)
        : // s prázdnou korbou není co vyhodit
          ({
            cs: 'Vyskočit a jít vedle',
            ic: 'boots',
            p: 88,
            ok: F('Bez řidiče bylo o osmdesát kilo lehčí. Stačilo to.', { fce: pryc(0.35) }),
            no: F('Došel jsi na břeh dřív než auto.', { warm: -30, fce: pryc(0.7) })
          } as Vol),
      {
        cs: 'Lano a naviják',
        ic: 'rope',
        p: 92,
        da: [['lano', 1]],
        ok: F('Dvě hodiny. Ale venku je celé.', { h: 2, warm: -15 }),
        no: F('Lano prasklo.', { warm: -40, fce: pryc(0.5) })
      } as Vol
    ];
  void G;
  stat('led');
  return { s: { id: 'led', kde: ['cesta'], ic: 'led', t: 'Led zazpíval. Pak se pod koly prohnul.', o }, k: {} };
}
