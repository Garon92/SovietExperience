// Co hráč slyší kolem sebe: věci, které samy zní, kroky podle toho, po čem se jde, dveře podle toho, z čeho jsou, a zvuky zdálky, které patří k hodině, roční době a kraji.
// Tma je tišší než světlo: bez proudu nehučí trafo, lampy ani ledničky, a tak je slyšet to ostatní.
import { strana as vedle } from '../core/strana';
import { naSoli } from '../world/solna';
import type { Game } from './game';
import type { Unit } from './units';
import type { PropKind } from '../world/props';
import { audio, type Sfx, type ZvukVeci } from '../audio/audio';
import { S, cityS, clamp, hour, kg, maxKg, obdobi, storm, temp, vitr } from '../core/state';
import { hash, R } from '../core/rng';
import { kMestu } from '../data/mista';
import { jezdiVlaky } from './koleje';
import { cM, viM, vMoskve } from './moskva';
import { mokro, tma } from './nebe';
import type { Kde } from './zvuk';
import { JDOU } from '../world/hodiny';
import { hrajeZBaterie } from './venku';

// ——— věci, které zní ———
/** [zvuk, odkud je slyšet (m), podmínka, síla]; proud = jen když jde elektřina, hori = jen když v tom hoří. */
type Zni = [ZvukVeci, number, ('proud' | 'motor' | 'hori' | 'den' | 'leto' | 'vecer' | 'mraz' | 'jdou')?, number?];
const VENKU: Partial<Record<PropKind, Zni>> = {
    ohniste: ['ohen', 13, 'hori'],
    barel: ['ohen', 11, 'hori', 0.8],
    jama_ohen: ['ohen', 14, 'hori'],
    trafostanice: ['trafo', 13, 'proud'],
    transformator: ['trafo', 11, 'proud'],
    stozar_vn: ['trafo', 9, 'proud', 0.5],
    vyveska: ['neon', 8, 'proud'],
    hodiny_ulice: ['hodiny', 7, 'jdou', 0.8],
    kasna: ['voda', 13, 'proud'],
    pumpa: ['kapka', 6, undefined, 0.7],
    kolonka: ['kapka', 6, undefined, 0.8],
    vodojem: ['kapka', 9, undefined, 0.8],
    automat_voda: ['neon', 5, 'proud', 0.7],
    vcelin: ['vcely', 10, 'leto'],
    rozhlas: ['reproduktor', 24, 'den'],
    generator: ['generator', 18, 'motor'],
    jerab: ['lano', 20],
    jerab_vez: ['lano', 22],
    sibenice_vlajka: ['lano', 13],
    vlajky: ['lano', 13],
    stozar: ['lano', 15],
    antena_talir: ['lano', 15, undefined, 0.8],
    barka: ['lano', 11, undefined, 0.7],
    lodka: ['lano', 9, undefined, 0.6],
    teplovod_brana: ['pruvan', 9, 'mraz', 0.6]
  },
  UVNITR: Partial<Record<PropKind, Zni>> = {
    kamna: ['ohen', 8, 'hori'],
    kamna_plech: ['ohen', 8, 'hori'],
    pec_ruska: ['ohen', 9, 'hori'],
    kotel_kuchyn: ['kotel', 9, 'hori'],
    kotel_parni: ['kotel', 14, 'hori'],
    ohniste_jurta: ['ohen', 9, 'hori'],
    pec_tavici: ['kotel', 15, 'proud'],
    lednice: ['lednice', 6, 'proud'],
    mrazak: ['lednice', 7, 'proud'],
    mraznicka_lab: ['lednice', 7, 'proud'],
    radiotocka: ['radio', 8, 'vecer', 0.8],
    umyvadlo: ['kapka', 5, undefined, 0.7],
    vana: ['kapka', 5, undefined, 0.8],
    bazen: ['voda', 13, 'proud', 0.7],
    vana_lecebna: ['voda', 7, 'proud', 0.6],
    rozvadec: ['trafo', 6, 'proud', 0.7],
    rozvodna: ['trafo', 10, 'proud'],
    transformator: ['trafo', 11, 'proud'],
    salovy_pocitac: ['trafo', 9, 'proud', 0.7],
    turbina: ['generator', 17, 'proud'],
    generator: ['generator', 16, 'proud'],
    ventilator: ['pruvan', 7, 'proud'],
    pokladna: ['hodiny', 4, 'proud', 0.6],
    hodiny_zed: ['hodiny', 7],
    hodinovy_stroj: ['hodiny', 13],
    hodinar_stul: ['hodiny', 6, undefined, 0.8],
    akvarium: ['voda', 5, 'proud', 0.45],
    automat_voda: ['neon', 5, 'proud', 0.7],
    kasna: ['voda', 9, 'proud', 0.8]
  },
  /** Domácí hodiny visí nad tím, co v bytě stojí nejspíš. */
  HODINY: PropKind[] = ['stenka', 'knihovna', 'linka', 'truhla_malovana'];
type Zdroj = { id: string; x: number; z: number; zn: Zni; p?: { on?: boolean; off?: boolean; zhasle?: boolean; txt?: string } };
let zdroje: Zdroj[] = [],
  /** pro kterou ulici nebo patro seznam platí a dokdy */ ceho: unknown = null,
  plati = 0;
/** Co ve městě svítí výbojkou nebo zářivkou. */
const VYBOJKA = new Set(
  'lampa_ulice poutac kiosek reflektor tramvaj trolejbus telefon_boudy automat_voda plakatovaci_sloup tabule_cti cekarna jerab jerab_vez rampa metro nadrazi letni_kino'.split(
    ' '
  )
);
/** Kapající kohoutek není v každém bytě a neon nebručí každý: rozhodne číslo věci. */
const vzacne: Partial<Record<ZvukVeci, number>> = { kapka: 3, lano: 2, radio: 3 };
function najdi(G: Game) {
  const F = G.floor,
    o: Zdroj[] = [],
    T = F ? UVNITR : VENKU;
  for (const [i, p] of (F ? F.puts : G.city.props).entries()) {
    const zn = T[p.k],
      n = zn && vzacne[zn[0]];
    // co patří k tomu jedinému, co ve městě svítí, má svůj hlas dohromady (`majak`)
    const { off, vl } = p as { off?: boolean; vl?: boolean };
    if (zn && !off && !vl && (!n || hash(p.k + i + '.' + Math.round(p.x)) % n === 0)) o.push({ id: (F ? 'p' : 'u') + i, x: p.x, z: p.z, zn, p });
  }
  if (F) {
    const byl = new Set<number>();
    for (const [i, p] of F.puts.entries()) {
      const b = F.rooms[p.room]?.flat;
      if (!b || byl.has(b) || !HODINY.includes(p.k)) continue;
      byl.add(b);
      o.push({ id: 'h' + i, x: p.x, z: p.z, zn: ['hodiny', 6, undefined, 0.9] });
    }
    // zářivky bručí tam, kde jich visí celá řada
    if (F.lamps.length > 5)
      for (const [i, l] of F.lamps.entries()) if (i % 3 === 0) o.push({ id: 'l' + i, x: l.x, z: l.z, zn: ['neon', 5, 'proud', 0.5], p: l });
  } else
    // svíčka, oheň ani lucerna nebzučí
    for (const [i, l] of G.city.lamps.filter(l => VYBOJKA.has(String((l.od as { k?: string } | undefined)?.k))).entries())
      if (i % 2 === 0) o.push({ id: 'l' + i, x: l.x, z: l.z, zn: ['neon', 5, 'proud', 0.55], p: l });
  return o;
}
/** Vybere, co je z místa hráče slyšet nejvíc; za zdí a za rohem je to slabší a temnější. */
export function kolem(G: Game, kde: Kde) {
  const F = G.floor,
    me = G.me;
  if (!me || G.mode === 'konec' || G.scena) return void audio.kolem([]);
  const kus = F || G.city;
  if (kus !== ceho || S.t > plati || S.t < plati - 400) {
    ceho = kus;
    plati = S.t + 60;
    zdroje = najdi(G);
  }
  const doma = G.isHome(),
    proud = !!G.city.sviti,
    h = hour(),
    zima = obdobi() === 0,
    T = temp(),
    plat = (z: Zdroj) => {
      const c = z.zn[2];
      // zastavené hodiny netikají
      if (c === 'jdou') return z.p?.txt === JDOU;
      if (c === 'proud') return (proud || (!!F && doma)) && z.p?.on !== false;
      // ohniště, o které se nikdo nestará, nepraská, dokud ho hráč nerozdělá
      if (c === 'hori') return !z.p?.zhasle && (!!z.p?.on || (!F && !!G.city.ohen && z.p?.on !== false && z.zn[0] === 'ohen'));
      // agregát si proud dělá sám
      if (c === 'motor') return !!z.p?.on;
      // na baterii hraje tlampač, i když město nesvítí
      if (c === 'den') return (proud && z.p?.on !== false && h > 6 && h < 21.5) || (!F && hrajeZBaterie(+z.id.slice(1)));
      if (c === 'leto') return obdobi() === 2 && h > 7 && h < 20 && mokro() < 0.2;
      if (c === 'vecer') return (proud || doma) && h > 15 && h < 23;
      if (c === 'mraz') return T < -5;
      return z.zn[0] === 'kapka' ? T > -3 || !!F : z.zn[0] !== 'lano' || vitr() > 0.3;
    },
    // venkovní voda v mrazu neteče
    L = zdroje
      .map(z => ({ z, d: Math.hypot(z.x + 0.5 - me.px, z.z + 0.5 - me.pz) }))
      .filter(({ z, d }) => d < z.zn[1] && plat(z) && !(z.zn[0] === 'voda' && !F && (zima || T < -2)))
      .map(({ z, d }) => ({ z, d, v: (1 - d / z.zn[1]) ** 1.4 * (z.zn[3] ?? 1) }))
      .sort((a, b) => b.v - a.v),
    /** od jednoho zvuku nejvýš dva zdroje, jinak se z ulice stane úl */ n: Partial<Record<ZvukVeci, number>> = {},
    o: Parameters<typeof audio.kolem>[0] = [],
    div = !F && G.mode === 'volno' ? G.city.div : null;
  if (div) o.push(...majak(G, div));
  for (const { z, v } of L) {
    const k = z.zn[0];
    if (o.length > 4) break;
    if ((n[k] = (n[k] || 0) + 1) > (k === 'neon' || k === 'hodiny' || k === 'ohen' ? 1 : 2)) continue;
    const vid = G.lvl.los([me.x, me.z], [Math.floor(z.x), Math.floor(z.z)], true);
    o.push({ id: z.id, k, v: v * (vid ? 1 : 0.62), pan: strana(G, z.x, z.z), tlum: vid ? 0 : F ? 0.55 : 0.4 });
  }
  // co nemá místo, je všude: průvan v prázdném domě, kapky ve sklepě, tání z okapů
  if (F && !doma && !proud && (kde === 'chodba' || kde === 'hala')) o.push({ id: 'pruvan', k: 'pruvan', v: 0.3, pan: -0.3, tlum: 0.25 });
  if (kde === 'sklep' || kde === 'metro') o.push({ id: 'kape', k: 'kapka', v: 0.55, pan: 0.35, tlum: 0.1 });
  if (!F && obdobi() === 1 && T > 1 && h > 7 && h < 20) o.push({ id: 'taje', k: 'kapka', v: 0.45, pan: -0.4 });
  audio.kolem(o.slice(0, 6));
}
/** Jak daleko se nese to jediné, co ve městě ještě svítí. */
const DOSAH = 28;
/** Kdo jde ve tmě za zvukem, dojde ke světlu: už na kraji je slyšet, odkud to jde, a zblízka přibudou výšky. */
function majak(G: Game, q: { k: string; x: number; z: number }): Parameters<typeof audio.kolem>[0] {
  const d = Math.hypot(q.x + 0.5 - G.me.px, q.z + 0.5 - G.me.pz);
  if (d >= DOSAH) return [];
  const v = (0.42 + 0.58 * (1 - d / DOSAH) ** 1.6) * Math.min(1, (DOSAH - d) / 3),
    vid = d < 6 || G.lvl.los([G.me.x, G.me.z], [q.x, q.z]);
  return [{ id: 'div ' + S.city, k: `div_${q.k}`, v, pan: strana(G, q.x, q.z), tlum: 0.35 * (d / DOSAH) + (vid ? 0 : 0.18) }];
}
/** Na které straně obrazu to je (kamera se dívá šikmo). */
const strana = (G: Game, x: number, z: number) => clamp(vedle(x - G.me.px, z - G.me.pz) / 18, -0.85, 0.85);

// ——— kroky ———
type Povrch = 'snih' | 'zaves' | 'asfalt' | 'mokro' | 'voda' | 'beton' | 'drevo' | 'kov' | 'sterk' | 'trava' | 'blato' | 'led' | 'koberec';
/** [zvuk, hlasitost, výška] */
const KROK: Record<Povrch, [Sfx, number, number]> = {
  snih: ['step_snow', 1, 1],
  zaves: ['krok_hluboky', 1.05, 1],
  asfalt: ['krok_asfalt', 0.95, 1],
  mokro: ['krok_mokro', 0.95, 1],
  voda: ['krok_voda', 1, 1],
  beton: ['krok_beton', 0.9, 1],
  drevo: ['krok_drevo', 0.95, 1],
  kov: ['krok_kov', 0.8, 1],
  sterk: ['krok_sterk', 0.9, 1],
  trava: ['krok_trava', 1, 1],
  blato: ['krok_blato', 1, 1],
  led: ['krok_led', 0.95, 1],
  koberec: ['step_floor', 0.55, 0.85]
};
const DREVENE = new Set(['drevak', 'chalupa', 'gastronom', 'skola']),
  KOVOVE = new Set(['lod', 'elektrarna']);
/** Po čem se na tomhle místě jde. */
export function povrch(G: Game, x: number, z: number): Povrch {
  const F = G.floor;
  if (F) {
    const B = F.b.kind as string,
      r = F.room(x, z);
    if (KOVOVE.has(B)) return 'kov';
    if (F.f < 0) return mokro() > 0.3 && hash(x + ',' + z) % 4 === 0 ? 'mokro' : 'beton';
    if (B === 'jurta') return 'koberec';
    if (!r || r.type === 'schody') return DREVENE.has(B) ? 'drevo' : 'beton';
    if (/koupelna|zachod|wc|kuchyn/.test(r.type)) return 'beton';
    if (F.puts.some(p => (p.k === 'kober_zem' || p.k === 'koberec_dlouhy') && Math.abs(p.x - x) < 1.3 && Math.abs(p.z - z) < 1.1)) return 'koberec';
    return r.flat || DREVENE.has(B) ? 'drevo' : 'beton';
  }
  const c = G.city,
    s = c.splat,
    i = s.pole(x, z),
    tvrde = s.d[i] > 90 || s.d[i + 2] > 90,
    pesina = s.d[i + 1] > 150,
    m = mokro(),
    T = temp();
  if (c.lavky?.some(([a, b, e, f]) => x >= a && z >= b && x < e && z < f)) return 'drevo';
  if (naSoli(c, x, z)) return 'sterk';
  if (c.led && c.voda?.some(([a, b, e, f]) => x >= a && z >= b && x < e && z < f)) return 'led';
  if (c.koleje?.some(([a, b, e, f]) => Math.abs(b - f) < Math.abs(a - e) ? Math.abs(z - b) < 2 && x >= Math.min(a, e) && x <= Math.max(a, e) : Math.abs(x - a) < 2 && z >= Math.min(b, f) && z <= Math.max(b, f))) return 'sterk'; // prettier-ignore
  if (c.biome.snow > 0.3) return tvrde || pesina ? 'snih' : 'zaves';
  if (tvrde) return m > 0.55 && hash(x + ':' + z) % 3 === 0 ? 'voda' : m > 0.25 ? 'mokro' : T < -4 && hash(x + ':' + z) % 7 === 0 ? 'led' : 'asfalt';
  if (m > 0.35 && T > 0) return 'blato';
  if (pesina) return c.biome.snow > 0.05 && T < 0 ? 'snih' : 'sterk';
  return c.biome.snow > 0.05 && T < 0 ? 'snih' : 'trava';
}
let krokuC = 0,
  dech = 0;
/** Vlastní krok: čím těžší náklad a horší rána, tím je pomalejší, hlubší a nerovný. */
export function krokZvuk(G: Game, u: Unit, beh: boolean) {
  const F = G.floor,
    [k, v, r] = KROK[povrch(G, u.x, u.z)],
    tezky = kg() > maxKg(),
    ran = S.hp < 40,
    bos = !!F && !S.boots,
    sila = v * (beh ? 0.5 : bos ? 0.12 : 0.3) * (u.pliz ? 0.45 : 1) * (tezky ? 1.2 : 1);
  krokuC++;
  if (ran && krokuC % 2) audio.sfx('vlece', { vol: 0.3 });
  else audio.sfx(k, { vol: sila, rate: r * (tezky ? 0.9 : 1) * (beh ? 1.05 : 1) });
  // batoh, řemeny a kabát o sebe šustí, pod nákladem vrzají pořád
  if (tezky || krokuC % (beh ? 3 : 5) === 0)
    audio.sfx(tezky || R.ch(0.5) ? 'vybava' : 'satek', { vol: (tezky ? 0.24 : 0.13) * (beh ? 1.4 : 1), pan: R.f(-0.15, 0.15) });
  // v mrazu je slyšet vlastní dech, po běhu nejvíc
  if (!F && temp() < -6 && performance.now() > dech) {
    dech = performance.now() + (beh ? 2600 : 6800) * R.f(0.85, 1.4);
    audio.sfx('dech_mraz', { vol: beh ? 0.34 : 0.16 });
  }
}
/** Krok, který hráč ve tmě nebo za zdí jen slyší. Kdo stojí, slyší nejdál; kdo běží, slyší hlavně sebe. Vánice kroky přehluší. */
function neviden(G: Game, u: Unit, d: number, dal: number) {
  const me = G.me;
  if (u.side === 'druh' || G.mode !== 'volno' || G.sees(u) || (!G.floor && tma() < 0.55)) return;
  // doma jsou cizí jen ti, kdo přišli ublížit
  if (u.side !== 'zly' && G.isHome()) return;
  const kam = dal * (me.moving ? (me.run ? 0.4 : 0.72) : 1) * (G.floor ? 1 : 1 - 0.4 * storm());
  if (d > kam || d < 1.5) return;
  G.ui.krokVeTme(u.id, u.px, G.lvl.y, u.pz, d, kam);
  if (!S.goals.sluch) {
    S.goals.sluch = 1;
    G.ui.toast('Slyšíš kroky. Když se zastavíš, uslyšíš dál', 'ear');
  }
}
/** poslední cizí krok: kdy a jak silný */
let posledni = [0, 0];
/** Kroky ostatních: slyšet jsou i za zdí a dřív, než je vidět, kdo to jde. */
export function krokCizi(G: Game, u: Unit) {
  const me = G.me,
    k = u.a.look.kind;
  if (!me || u.st === 'mrtvy' || G.mode === 'konec') return;
  const d = Math.hypot(u.px - me.px, u.pz - me.pz),
    dal = G.floor ? 13 : 17,
    lidsky = k === 'clovek' || k === 'najemnik';
  neviden(G, u, d, dal * (lidsky ? 1 : 0.85));
  if (d > dal || (!lidsky && R.ch(0.5))) return;
  const ted = performance.now(),
    [zv, v, r] = KROK[povrch(G, u.x, u.z)],
    vid = G.lvl.los([me.x, me.z], [u.x, u.z], true),
    vol = v * (1 - d / dal) ** 1.5 * (lidsky ? 0.24 : 0.13) * (u.side === 'druh' ? 0.6 : 1) * (vid ? 1 : 0.75);
  // dav je slyšet jako dupot, ne jako každá noha zvlášť; blíž má přednost
  if (ted - posledni[0] < 80 && vol < posledni[1] * 1.4) return;
  posledni = [ted, vol];
  audio.sfx(zv, { vol, rate: r * (lidsky ? 0.95 : 1.3), pan: strana(G, u.px, u.pz), tlum: vid ? 0 : 0.45 });
}

// ——— dveře ———
/** Čím dveře jsou, tím zní. */
export function dvereZvuk(kind: string | undefined, o: { vol?: number; pan?: number; dovnitr?: boolean; f?: number } = {}) {
  const k = kind || '',
    zv: Sfx = (o.f ?? 0) < 0 || k === 'bunkr' || k === 'dul' ? 'dvere_sklep' : /tovarna|sklad|stodola|hangar|garaz|depo/.test(k) ? 'vrata' : /lod|elektrarna|kotelna|veznice|laborator|kasarna|metro/.test(k) ? 'dvere_kov' : o.dovnitr ? 'dvere_byt' : 'door'; // prettier-ignore
  audio.sfx(zv, { vol: o.vol ?? 1, pan: o.pan });
}

// ——— z dálky ———
type Misto = { kde: Kde; noc: boolean; sviti: boolean; doma: boolean; h: number; T: number; G: Game };
/** Zvuk, kdy smí přijít, za jak dlouho nejdřív a nejpozději (vteřiny), hlasitost, zdušení. */
type Dal = [Sfx, (m: Misto) => boolean, number, number, number, number, number?];
const venku = (m: Misto) => m.kde === 'venku',
  cizi = (m: Misto) => !m.doma && !venku(m) && m.kde !== 'metro';
const DALKY: Dal[] = [
  // noční vlak je slyšet i doma v posteli, ale jen tam, kde zase nějaký jezdí
  ['dal_vlak', m => m.noc && (venku(m) || m.doma) && jezdiVlaky(kMestu(cityS().id)), 150, 380, 0.22, 0.42],
  ['dal_roh', m => venku(m) && /dalny|pobalti|jih/.test(cityS().kraj || '') && !!m.G.city.voda?.length && (m.noc || m.h < 9), 70, 190, 0.2, 0.4],
  ['dal_led', m => venku(m) && m.T < -12 && !!m.G.city.voda?.length, 45, 140, 0.2, 0.42],
  // prázdný panelák pracuje: beton a trubky chladnou
  ['dal_dum', m => (venku(m) && m.noc && !m.sviti && vitr() > 0.25) || (cizi(m) && !m.sviti), 40, 130, 0.14, 0.3],
  ['dal_rana', m => m.noc && !m.sviti && venku(m), 80, 230, 0.12, 0.26],
  // nad hlavou někdo přejde, a pak už zase ne
  ['dal_kroky', m => cizi(m) && !m.sviti && (m.kde === 'chodba' || m.kde === 'byt'), 90, 260, 0.2, 0.34],
  ['vytah', m => m.kde === 'chodba' && /^(p9|vez)$/.test(m.G.floor?.b.kind || '') && m.noc, 110, 300, 0.2, 0.32, 0.55],
  [
    'tramvaj',
    m => venku(m) && m.sviti && m.h > 5 && m.h < 23 && m.G.city.props.some(p => p.k === 'tramvaj' || p.k === 'trolejbus'),
    50,
    150,
    0.16,
    0.34
  ],
  ['dal_metro', m => m.kde === 'metro' && m.sviti, 25, 70, 0.3, 0.5],
  // v hlavním městě jezdí pod ulicí dál, ať nahoře svítí, nebo ne
  ['dal_metro', m => (venku(m) || m.doma) && vMoskve(), 45, 130, 0.42, 0.62, 0.55]
];
const dalK: Record<number, number> = {};
let posl = '',
  klid = 0;
/** Opravené věžní hodiny odbíjejí: kdo zavře oči, ví, kolik je. */
function odbij(n: number, t: number, vol: number, tlum: number) {
  klid = t + n * 1.9 + 6;
  for (let i = 0; i < n; i++) setTimeout(() => audio.sfx('odbiti', { vol, pan: -0.3, tlum }), i * 1900);
}
/** Volá se párkrát za vteřinu. Když houstne napětí, svět mlčí: nic z dálky ho neruší. */
export function dalky(G: Game, kde: Kde) {
  const t = performance.now() / 1000;
  if (G.mode !== 'volno' || G.scena || audio.napnuto > 0.12 || t < klid) return;
  const m: Misto = { kde, noc: tma() > 0.7, sviti: !!G.city.sviti, doma: G.isHome(), h: hour(), T: temp(), G },
    zv = (k: Sfx, v: number, tlum = 0, ticho = R.f(7, 16)) => {
      klid = t + ticho;
      audio.sfx(k, { vol: v, pan: R.f(-0.75, 0.75), tlum });
    },
    uvnitr = venku(m) ? 0 : 0.6,
    ted = Math.floor(m.h) + ':' + S.city;
  // hodinové zvuky: v šest a v osmnáct houká továrna, v rozsvíceném městě se ozve znělka z tlampačů
  if (posl !== ted) {
    const prvni = !posl.endsWith(':' + S.city);
    posl = ted;
    const H = Math.floor(m.h),
      hala = m.sviti || G.city.blds.some(b => b.kind === 'tovarna' || b.kind === 'elektrarna'),
      c = cM();
    if (!prvni && kde !== 'sklep' && kde !== 'metro') {
      if (c !== null && viM(c, 'hodiny')) return odbij(H % 12 || 12, t, venku(m) ? 0.5 : 0.36, uvnitr);
      if ((H === 6 || H === 18) && hala) return zv('dal_sirena', venku(m) ? 0.4 : 0.26, uvnitr);
      if (m.sviti && (H === 7 || H === 12 || H === 20)) return zv('dal_gong', venku(m) ? 0.36 : 0.22, uvnitr);
    }
  }
  for (const [i, [k, kdy, a, b, v0, v1, tl]] of DALKY.entries()) {
    if (!kdy(m)) {
      // čeká se znovu od začátku, ať se po rozednění neozve všechno najednou
      delete dalK[i];
      continue;
    }
    dalK[i] ??= t + R.f(a * 0.4, b);
    if (t < dalK[i]) continue;
    dalK[i] = t + R.f(a, b);
    return zv(k, R.f(v0, v1), Math.max(tl || 0, uvnitr && kde !== 'metro' ? 0.45 : 0));
  }
}
