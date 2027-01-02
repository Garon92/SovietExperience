import { PO, dodelej } from './core/pokouskach';
import { PROPS } from './world/props';
import { stopaOpravy } from './game/okoli';
import { novyCrew } from './game/domov';
import { rng as rngX } from './core/rng';
import { VZTCSS } from './ui/vztahy';
import * as VZTAHY from './game/vztahy';
import { pripravSvatbu, slavnost } from './game/svatba';
import { ITEMS } from './data/items';
import { KRAMY } from './data/kram';
// Start: titul s vypínačem, výběr postavy, ovládání a hlavní smyčka.
import { KRAMCSS } from './ui/kram';
import * as KRM from './game/kram';
import * as PULT from './game/pult';
import { jedeVlak, naVlaku, vlakU } from './game/souprava';
import { zvenku } from './game/vlak-pohled';
import { tikTitulu, vlakVen } from './game/vlak-obraz';
import { soupravaZa } from './world/vagony3d';
import { celyVlak } from './world/vlak-celek';
import { AUTA3D, DEF_AUTA } from './world/auta3d';
import { fotoStroj, OBR, fotoLoko, fotoOdkud, fotoVagonu, fotoVylep } from './ui/vagon3d';
import { GB } from './render/geo';
import { Mesh } from 'three';
import { nastup, vystup } from './game/jizda-vlaku';
import { adresa } from './game/adresa';
import { Engine, MOODS } from './render/engine';
import { vzorky } from './render/vzorky';
import { Hlidac } from './render/hlidac';
import { WU } from './render/materials';
import { Hra } from './game/base';
import { doNich } from './game/misto';
import { VERZE, DOMU } from './core/verze';
import { Ui, cityName } from './ui/ui';
import { CSS, textures } from './ui/css';
import { FONTS, el, ic } from './ui/kit';
import { audio, peek } from './audio/audio';
import { POV } from './data/postava';
import { KRAJ } from './data/kraje';
import { VYVCSS } from './ui/vyvoj';
import { PREDCSS } from './ui/prerozdel';
import { PASCSS, pasOkno } from './ui/pas';
import { BOJCSS, bojKlavesa } from './ui/boj';
import { DRZCSS } from './ui/drz';
import { BYTCSS } from './ui/zarid';
import { ODNCSS } from './ui/odnest';
import { ULICECSS } from './ui/ulice';
import * as MOJEU from './game/mojeulice';
import * as STAN from './game/stanice';
import * as ZARID from './game/zarid';
import { kamUkol } from './ui/kam';
import { chuzeMin, minutChuze, minutKam } from './game/adresa';
import { neznamy } from './ui/cityplan';
import { UCHOCSS } from './ui/ucho';
import { PLIZCSS } from './ui/pliz';
import { hodKamen, zeTmy } from './game/plizeni';
import { VCHCSS, soused } from './ui/vchod';
import { ROZCSS } from './ui/rozhovor';
import { makeNpc } from './game/people';
import { vyber } from './game/rezie';
import * as MOC from './game/moc';
import * as MISTA from './data/mista';
import * as OBCH from './game/obchod';
import * as VYPR from './game/vyprava';
import { novyClovek } from './game/lide';
import { RECEPTY } from './data/kraft';
import { SITM } from './data/situace';
import { odpovez, moznosti } from './game/rozhovor';
import { PRICSS } from './ui/prihoda';
import { PFCSS } from './ui/panfoto';
import { PHCSS, panHlas } from './ui/panhlas';
import { ZARCSS } from './game/daleko';
import { NEKCSS } from './game/neklid';
import { NHCSS } from './ui/nochud';
import { MysZOci, OCICSS } from './ui/zoci';
import { Z, kamMiri, otoc } from './game/zoci';
import { jdiVolne, stujVolne } from './game/chuze';
import { zkusJev } from './game/nevysvetlene';
import { denPanu, nastavTah, pamet } from './game/pani';
import { prijeli } from './game/tahy';
import { denTmy, nocT, ohrozene, svetloSeZmenilo } from './game/tma';
import { svetylka } from './world/svetylka';
import { LIDCSS } from './ui/lidi';
import { ZPRCSS } from './ui/noviny';
import { DILCSS } from './ui/dilna';
import { HRNCSS } from './ui/hrnec';
import { NASCSS } from './ui/naslouch';
import { MERCSS } from './ui/mer';
import { ZAMCSS } from './ui/zamek';
import { STUCSS } from './ui/studio';
import { ZAPCSS } from './ui/zapisnik';
import { TOVCSS } from './ui/tovarna';
import { PRECSS } from './ui/prehled';
import { RIZCSS } from './ui/rizeni';
import { VYBCSS } from './ui/vyber';
import { RAKCSS } from './ui/raketa';
import { FILMCSS } from './world/film';
import { zOci } from './world/oci';
import { Orbita } from './world/orbita';
import { VYZKUM } from './data/vyroba';
import { vyzkumHotov } from './game/tovarna';
import { udalost } from './game/vyzkum';
import { TRHCSS } from './ui/trh';
import { MOSCSS } from './ui/moskva';
import { MPLCSS } from './ui/moskva-plan';
import * as MOSO from './ui/moskva';
import * as MOS from './game/moskva';
import * as MOSV from './game/moskva-vez';
import * as MOSU from './game/moskva-ulice';
import * as MOSM from './game/moskva-metro';
import * as MOST from './game/moskva-tunely';
import * as MOSP from './ui/moskva-plan';
import { MAPCSS } from './ui/mapa';
import { TRASACSS } from './ui/trasa';
import { BURZACSS } from './ui/burza';
import { NADMCSS } from './ui/nadmapou';
import { ODJCSS } from './ui/odjinud';
import { CESCSS } from './ui/cesta';
import { GARCSS } from './ui/garaz';
import { druzinaSem } from './game/parta';
import { KARTYCSS, karty } from './ui/karty';
import { FOTOCSS, fotiSe, fotky, fotorezim, smiFotit } from './ui/foto';
import { VLAKCSS, vagony } from './ui/vlak';
import { VJZCSS } from './ui/vlak-lista';
import { NKLCSS } from './ui/naklad';
import { TRATCSS } from './ui/trat';
import { ZDRCSS } from './ui/zdroje';
import { ZASTCSS, oslava, uvolnit, zastavkaOkno } from './ui/zastavka';
import { VANCSS, vanOkno, preckej } from './ui/vanice';
import { udelejVchod } from './game/umim';
import * as VAN from './game/vanice';
import * as SLI from './game/slidy';
import { SLIDY } from './data/slidy';
import { SLCSS } from './ui/slidy';
import { PODZCSS } from './ui/podzemi';
import * as PODZ from './game/podzemi';
import { najdiMisto, pridej } from './world/pridane';
import * as zast from './game/zastavky';
import * as stojan from './game/stojan';
import { klicTrati, opraveno, sousedi, trate } from './game/koleje';
import { odVlaku } from './data/mista';
import { NADCSS } from './ui/nadrazi';
import { NDCSS } from './ui/novydomov';
import { OMSTCSS } from './ui/omeste';
import * as steh from './game/stehovani';
import * as koleje from './game/koleje';
import * as nadr from './game/nadrazi';
import * as doprava from './game/doprava';
import { MOCCSS } from './ui/moc';
import { BATCSS } from './ui/batoh';
import { MENCSS, meritko, volby, klavesyOkno, vyberOdlozenou, prevezmi, NEKAM, type Prevzeti } from './ui/menu';
import { PRENOSCSS, prenosOkno, prijemTitul, zOdkazu } from './ui/prenos';
import { Ukazatel, naCo } from './ui/ukazatel';
import { jed, klavesa, pise } from './ui/kit';
import { prepniSam } from './game/samo';
import { semeno, misto } from './data/mista';
import { velikost, zapomen } from './game/mesto';
import { ulozSvaz } from './game/obchod';
import { dojdi, domuPak, napadni } from './game/misto';
import { prestup, dorazil, dovitej, dojed, nove, objev } from './game/cestuj';
import { dohrajStret } from './game/stret';
import * as PRAV from './game/pravidla';
import { okolo, pouzijVenku } from './game/venku';
import { kmM, srovnejSane, srovnejVlek } from './game/doprava';
import { srovnejDily } from './game/dilna';
import { srovnejVyzkum } from './game/vyzkum';
import { srovnejDeti } from './game/vztahy';
import { srovnejLidi } from './game/domacnost';
import { srovnejHlasy } from './game/hlasy';
import { srovnejStavby } from './game/moc';
import { srovnejPristav } from './game/pristav';
import { naladaVenku, mokro } from './game/nebe';
import { OBYCSS } from './ui/obyvatele';
import { SILCSS } from './ui/silueta';
import { UVOCSS } from './ui/uvod';
import { ZACCSS } from './ui/zacatky';
import { vyberOkno, zacniZac, zacTu, zalozZac } from './game/zacatky';
import { ZAC } from './data/zacatky';
import { PRISCSS } from './ui/pristav';
import { POHCSS, klavesaV } from './ui/pohlednice';
import { VYDCSS } from './ui/vydani';
import { SNIMEKCSS } from './ui/snimek';
import { VYSCSS } from './ui/moskva-vystava';
import { vyplatVystavu } from './game/moskva-vystava';
import * as POH from './game/pohlednice';
import { POHLEDY } from './data/pohlednice';
import * as OBD from './game/obdobi';
import * as OSU from './game/osudy';
import * as PR from './game/pristav';
import * as OB from './game/obyvatele';
import * as OS from './game/osady';
import { zacniUvod } from './game/uvod';
import { kdeBydli } from './game/dluznik';
import { bezHry, kusy, loadIdb, novejsi, obdobi, odloz, odlozene, odlozPred, staraHra, sviti, uschovej } from './core/state';
import { cloud, cloudOpen, cloudTake, cloudHold } from './core/cloud';
import { hook, S, setS, setRaw, srovnej, Save, Pas, newSave, loadRaw, save, dayN, cityS, it, kg, maxKg, pocasi } from './core/state';
import { Game } from './game/game';
import { smerKlaves } from './game/klavesami';
import { lerp, clamp, hash } from './core/rng';
import { VEL } from './data/hlasy';
import { wait, SPD } from './game/units';
import { predej } from './game/stafeta';
import * as EV from './data/events';
import * as ZAST from './data/zastavky';
import { jeVidet } from './game/svet';
const st = document.createElement('style');
st.textContent =
  FONTS +
  jed(
    CSS +
      PASCSS +
      VYVCSS +
      PREDCSS +
      BOJCSS +
      DRZCSS +
      BYTCSS +
      ODNCSS +
      ULICECSS +
      UCHOCSS +
      PLIZCSS +
      VCHCSS +
      ROZCSS +
      PRICSS +
      PFCSS +
      PHCSS +
      ZARCSS +
      NEKCSS +
      NHCSS +
      OCICSS +
      LIDCSS +
      OBYCSS +
      SILCSS +
      UVOCSS +
      ZACCSS +
      PRISCSS +
      POHCSS +
      VYDCSS +
      SNIMEKCSS +
      VYSCSS +
      ZPRCSS +
      DILCSS +
      HRNCSS +
      TOVCSS +
      PRECSS +
      RIZCSS +
      VYBCSS +
      RAKCSS +
      FILMCSS +
      TRHCSS +
      MAPCSS +
      TRASACSS +
      NADMCSS +
      BURZACSS +
      ODJCSS +
      CESCSS +
      KARTYCSS +
      FOTOCSS +
      PRENOSCSS +
      GARCSS +
      VLAKCSS +
      VJZCSS +
      NKLCSS +
      TRATCSS +
      ZDRCSS +
      ZASTCSS +
      VANCSS +
      SLCSS +
      PODZCSS +
      KRAMCSS +
      VZTCSS +
      NADCSS +
      NDCSS +
      OMSTCSS +
      MOCCSS +
      BATCSS +
      MENCSS +
      NASCSS +
      MERCSS +
      ZAMCSS +
      STUCSS +
      ZAPCSS +
      MOSCSS +
      MPLCSS
  );
meritko();
addEventListener('resize', meritko);
// Dva prsty na trackpadu by přiblížily celé okno i s lištami. To nejde, a kdo už přiblížený je, může odkudkoliv zpátky,
// i nad mapou, která si jinak kolečko bere pro sebe
addEventListener(
  'wheel',
  ev => {
    if (!ev.ctrlKey) return;
    if ((visualViewport?.scale || 1) > 1.01 && ev.deltaY >= 0) ev.stopImmediatePropagation();
    else ev.preventDefault();
  },
  { capture: true, passive: false }
);
addEventListener('gesturestart', ev => (visualViewport?.scale || 1) <= 1.01 && ev.preventDefault(), { passive: false });
hook.pred = () => {
  // ukládá se celý den, ne půlka
  dodelej();
  G.yard?.naloz();
  if (!title) G.zapisKde();
  ulozSvaz();
};
udalost.hotovo = u => vyzkumHotov(G, u);
kdeBydli.byt = () => G.volnyByt() || '';
kdeBydli.kde = k => adresa(G, k);
hook.nacteno = () => {
  Object.assign(PO, { smi: () => !SPD.sim, g: null, dluh: 0 });
  semeno(S.seed);
  for (const id of Object.keys(S.cities)) misto(id);
  // hudba i trh se po načtení řídí tím, co opravdu svítí
  svetloSeZmenilo();
};
zapomen.nove = (id, seed, danger, m) => {
  return Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 });
};
document.head.append(st);
textures();
const app = document.getElementById('app')!,
  uiEl = el('<div id="ui"></div>');
app.append(uiEl);
const P = new URLSearchParams(location.search);
/** Bez WebGL 2 hra nejde spustit. Řekne to, ať nezůstane jen blikat tečka. */
const obraz = () => {
  try {
    return new Engine(app, P.has('q') ? (+P.get('q')! as any) : undefined);
  } catch (x) {
    document.getElementById('nac')?.remove();
    app.append(
      el(
        `<div style="position:fixed;inset:0;display:grid;place-content:center;gap:10px;text-align:center;font:18px 'PT Mono',monospace;color:#b3a67f"><b style="font:28px 'Russo One',sans-serif;color:var(--t1)">Hra potřebuje WebGL 2</b>Zapni v prohlížeči hardwarovou akceleraci.</div>`
      )
    );
    throw x;
  }
};
const e = obraz();
e.vzorky = () => vzorky(e);
e.jas = volby.jas;
if (volby.q != null && !P.has('q')) {
  e.setQ(volby.q);
  e.userQ = true;
}
app.append(uiEl);
const ui = new Ui(uiEl),
  G = new Hra(e, ui);
pripravSvatbu(G as any);
ui.G = G;
(window as any).se = {
  EV,
  cloud,
  e,
  ui,
  G,
  audio,
  /** co zvuk zrovna dělá, pro zkoušky */ zvuk: peek,
  SPD,
  IT: it,
  kg,
  maxKg,
  /** noc zvenku: testy a fotky si řeknou, co má přijít */ noc: {
    nastavTah,
    prijeli,
    zkusJev,
    denPanu,
    denTmy,
    ohrozene,
    pamet,
    svetylka,
    panHlas,
    nocT
  },
  /** cesty zvenku: koleje, vlaky ve městě a doprava pro zkoušky a fotky */ cesta: { koleje, nadr, doprava, steh, obchod: OBCH },
  T: {
    stopaOpravy,
    vyberOkno: (G: any, z: any) => vyberOkno.f(G, z),
    ZAC,
    prepocti: OB.prepocti,
    VYZKUM,
    PR,
    OB,
    OS,
    orbita: (druz: any, delka?: number) =>
      new Orbita({ sviti: jeVidet, osady: Object.keys(S.moc.osady), ved: S.moc.ved, kde: S.city.split('#')[0], zima: obdobi() === 0, druz }, delka),
    nove,
    prestup,
    dorazil,
    PRAV,
    okolo,
    pouzijVenku,
    pocasi,
    mokro,
    naladaVenku,
    zOci,
    makeNpc,
    vlakU,
    vlakAkce: { nastup, vystup },
    vlakVen,
    zast,
    zastavkaOkno,
    vanice: VAN,
    slidy: SLI,
    podz: PODZ,
    KRM,
    PULT,
    KRAMY,
    VZTAHY,
    PROPS,
    MOJEU,
    STAN,
    ZARID,
    kamUkol,
    chuzeMin,
    minutChuze,
    minutKam,
    domuPak,
    vchodVeta: neznamy,
    slavnost,
    novyCrewT: novyCrew,
    rngT: rngX,
    ITEMS,
    najdiMisto,
    pridej,
    slidyD: SLIDY,
    vanOkno,
    udelejVchod,
    preckej,
    uvolnit,
    oslava,
    stojan,
    /** souprava zvenku na zkušebním místě, pro fotky */ vystavVagony(V: string[], x: number, z: number, t = '', up: string[] = []) {
      const g = new GB(3);
      if (t) celyVlak(g, t, V, { st: 90, up, nak: 0.6, on: true, bezKoleji: true });
      else soupravaZa(g, 0, V, { on: true, up });
      const m = new Mesh(g.build(), G.view.pm);
      m.position.set(x, 0, z);
      m.castShadow = m.receiveShadow = true;
      G.view.root.add(m);
    },
    /** uložená hra tam a zpátky, jako po obnovení stránky; `kde` = místo, na kterém má hráč stát */ znovu(kde?: any) {
      this.nacti(JSON.stringify(S), kde);
      ui.hud();
    },
    /** otevře hru z tohohle zápisu */ nacti(t: string, kde?: any) {
      setS(srovnej(JSON.parse(t))!);
      S.kde = kde;
      G.load();
    },
    objev,
    vagony,
    karty,
    fotorezim,
    fotky,
    prenosOkno,
    druzinaSem,
    OBR,
    fotoStroj: (t: string, up: string[], zad = false) => fotoStroj(t, 90, up, G.view.pm, zad),
    fotoLoko: (t: string, up: string[], st = 90) => fotoLoko({ t, st, up }, G.view.pm),
    fotoVylep: (t: string, up: string[], z: any, vag: string[] = [], w = 1650, h = 480) => fotoVylep({ t, st: 90, up, vag }, G.view.pm, z, [w, h]),
    fotoVagonu: (id: string, up: string[], i = 0) => fotoVagonu(id, G.view.pm, up, i),
    /** vlak nebo auto odkudkoliv */ fotoOdkud: (a: any, od: number[], na: number[], uhel = 25, px: [number, number] = [1400, 700]) =>
      fotoOdkud({ st: 90, up: [], ...a }, G.view.pm, px, od, na, uhel),
    // sousední města po kolejích, tratě k nim hned spravené
    kolejeZ: () => {
      const m = odVlaku(S.city);
      for (const k of sousedi(m)) if (!opraveno(m, k)) trate().push(klicTrati(m, k));
      return sousedi(m);
    },
    vyber,
    SITM,
    novyClovek,
    RECEPTY,
    kusy,
    odpovez,
    moznosti,
    MOC,
    MISTA,
    OBCH,
    VYPR,
    MOS: { ...MOS, ...MOSU, ...MOSV, ...MOSO, ...MOSM, ...MOST, ...MOSP, misto0: () => misto(MOS.domovM())!.cs },
    POH,
    POHLEDY,
    OBD,
    OSU,
    ZAST
  },
  get S() {
    return S;
  }
};
/** Postava pro pozadí titulu a pro zkoušky. */
const vychozi = (cls: string): Pas => ({
  cls,
  name: 'Viktor Sokolov',
  zena: cls === 'doktorka' || cls === 'zlodejka',
  tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
  rod: P.get('kraj') || 'sever',
  str: [],
  a: { ...POV[cls].a }
});
try {
  const v = JSON.parse(localStorage.getItem('se.vol') || 'null');
  if (v) {
    ui.vol = v;
    audio.setMusic(v.m);
    audio.setSfx(v.s);
  }
} catch {}
// ——— titul ———
let title = true,
  camT = 0;
ui.show(false);
e.fade.value = 1;
if (!P.has('auto')) audio.prep();
/** Poslední hra ze zálohy. Čte se hned od začátku, ať na ni titul nečeká. */
let zaloha = loadIdb(),
  plnoRek = false,
  nicT = -1e9;
hook.plno = nic => {
  // jednou stačí; dokud se hra nemá kam uložit vůbec, připomene se každé čtyři minuty
  if (title || (nic ? performance.now() - nicT < 240000 : plnoRek)) return;
  if (nic) nicT = performance.now();
  else plnoRek = true;
  ui.toast(
    nic ? 'Hra se nemá kam uložit. Dej ji do souboru: nastavení, Přenést hru' : 'Úložiště prohlížeče je plné. Hra se ukládá do zálohy',
    'save',
    -1
  );
};
/** Pozadí titulu. Uložená hra, která se nedá postavit, ho nesmí zastavit: jinak by nešlo začít ani novou. */
function pozadi(old = loadRaw()) {
  try {
    backdrop(old);
  } catch (x) {
    console.error(x);
    bezHry();
    backdrop(null);
  }
}
/** Vlastní město v noci, z oken svítí jen to tvoje. */
function backdrop(old: Save | null) {
  if (old) setS(old);
  else fresh(vychozi('hornik'), 777);
  G.load();
  // hra se zavřela ve vlaku: na titulu stojí ten vlak, s krajinou a rozsvícenými vagony
  if (naVlaku() && G.floor) {
    for (const o of [G.me.a.root, G.ring, G.mark, ...G.units.map(u => u.a.root)]) o.visible = false;
    e.setMood({ ...MOODS.noc, sunI: 2.1, hemI: 1.2, vig: 0.7, snow: 1 }, 0.01);
    e.snap(G.me.px + 3, G.floor.y, G.me.pz + 1);
    return;
  }
  G.view.cut(null);
  G.podzem(false);
  // hra se načetla doma v bytě: na titulu je dům celý, ne otevřený
  WU.uRez.value.set(0, 0, -1, -1);
  WU.uJama.value.set(0, 0, -1, -1);
  if (G.floor) G.floor.root.visible = false;
  G.me.a.root.visible = false;
  for (const u of G.units) u.a.root.visible = false;
  e.snowRect.value.set(0, 0, -1, -1);
  G.view.revealAll();
  G.view.setLit(new Map([...G.view.lit].filter(([k, c], i) => G.c.own.includes(k) || (c === 0x7db8ff ? i % 3 === 0 : i % 4 === 0))));
  // kde někdo svítí, tam se i topí
  G.view.kour.topi(
    [...G.view.lit.keys()].map(k => [+k.split('/')[0], +k.split('/')[1], 1]),
    true
  );
  G.view.kour.jas = 5;
  e.lamps = G.city.lamps.slice();
  e.setMood({ ...MOODS.noc, sunI: 2.1, hemI: 1.5, vig: 0.7, snow: 1 }, 0.01);
  const b = G.city.blds[G.c.base.b] || G.city.blds[0],
    s = G.city.start || [G.city.w / 2, G.city.h / 2];
  if (b) e.snap(b.x + (b.dir ? b.D : b.L) / 2 + 6, 5, b.z + (b.dir ? b.L : b.D) + 6);
  else e.snap(s[0], 5, s[1]);
}
function fresh(p: Pas, seed: number) {
  const k = KRAJ[p.rod];
  newSave(p, seed, k.start, Game.fresh(k.start, seed, 1, k.biome, { kraj: k.id, vel: velikost(misto(k.start)!), prvni: true }));
  // rodák z Uralu zná jedno město, které na mapě není
  if (p.rod === 'ural') PRAV.prozrad(k.start, kmM);
  if (p.zac && ZAC[p.zac].kr.includes(p.rod)) zalozZac(p.zac);
}
async function titleScreen() {
  title = true;
  ui.show(false);
  ui.close();
  document.getElementById('ti')?.remove();
  const t = el(`<div id="ti"><div class="sw"><i></i><i></i></div><div class="hn">ROZSVIŤ</div></div>`);
  await document.fonts.ready;
  document.getElementById('nac')?.remove();
  uiEl.append(t);
  const sw = t.querySelector('.sw') as HTMLElement;
  await new Promise<void>(r => {
    const f = () => {
      sw.classList.add('on');
      r();
    };
    sw.addEventListener('click', f, { once: true });
    addEventListener('keydown', f, { once: true });
  });
  audio.start();
  audio.sfx('light_on');
  await wait(260);
  sw.style.transition = 'opacity .5s';
  sw.style.opacity = '0';
  t.querySelector('.hn')!.remove();
  audio.scene('title');
  const t0 = performance.now();
  const s = () => {
    const k = Math.min(1, (performance.now() - t0) / 2600);
    e.fade.value = 1 - k * k * (3 - 2 * k);
    if (k < 1 && title) requestAnimationFrame(s);
  };
  s();
  await wait(900);
  sw.remove();
  const loc = await zdejsi(),
    cs = await Promise.race([sky, wait(4500).then(() => undefined)]);
  if (cs && cs.last > (loc?.last || 0) + 3000) {
    // na jiném zařízení běží jiný svět nebo jiná větev: zdejší se neztratí, a když ji není kam schovat, hra se zeptá
    if (await uschovej(loc, cs)) setRaw(cs);
    else late = cs;
  }
  const old = loadRaw(),
    stara = staraHra(),
    jine = (await Promise.race([odlozene(old?.seed), wait(1500).then(() => [])])).length,
    L = 'SOVIET',
    M = 'EXPERIENCE';
  t.append(
    el(
      `<div class="lg"><h1><b>${[...L].map((c, i) => `<span class="fz" style="animation-delay:${(0.1 + ((i * 7) % 6) * 0.13).toFixed(2)}s">${c}</span>`).join('')}</b><br>${[...M].map((c, i) => `<span class="fz" style="animation-delay:${(0.5 + ((i * 7) % 10) * 0.11).toFixed(2)}s">${c}</span>`).join('')}</h1><p class="sum"></p></div>`
    )
  );
  for (let i = 0; i < 4; i++) setTimeout(() => audio.sfx('static', { vol: 0.35, rate: 1.6 }), 200 + i * 330);
  setTimeout(() => vetaVSumu(t.querySelector('.sum')!, kdoVola(old)), 1300);
  await wait(1500);
  const m = el(
    `<div class="mn">${old ? `<button class="bt g" data-g="go">${ic('bulb')}Pokračovat · den ${dayN(old.t)}</button>` : ''}<button class="bt ${old ? '' : 'g'}" data-g="new">${ic(old ? 'boots' : 'bulb')}Nová hra</button>${jine ? `<button class="bt" data-g="hry">${ic('book')}Odložené hry · ${jine}</button>` : ''}<button class="bt" data-g="odjinud">${ic('mobil')}Přinést hru odjinud</button>${!old && stara ? `<p class="st">${stara.name || 'Tvoje hra'}, den ${stara.den}: ta hra je ze starého světa. Zůstala uložená, tady začínáš znovu.</p>` : ''}</div>`
  );
  m.style.animation = 'fd .8s both';
  t.append(m);
  t.append(el(`<div class="dol"><a href="${DOMU}">← garon.cz</a><span>verze ${VERZE}</span></div>`));
  m.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('[data-g]') as HTMLElement;
    if (!b) return;
    audio.sfx('clank');
    if (b.dataset.g === 'go') {
      // přesně ta hra, která je na tlačítku; novější jen tehdy, když se mezitím hrála vedle v jiném okně
      const ted = loadRaw();
      setS(ted?.seed === old!.seed ? novejsi(old, ted)! : old!);
      start(t, false);
    } else if (b.dataset.g === 'odjinud') nahraj(t, prijemTitul);
    else if (b.dataset.g === 'hry') nahraj(t, vyberOdlozenou);
    else void novaHra(t, b);
  });
  // foťák telefonu otevřel hru z kódu na druhém zařízení
  if (zOdkazu()) nahraj(t, prijemTitul);
}
/**
 * Poslední hra na tomhle zařízení. Do plného úložiště se nová verze nevejde, leží pak jen v záloze:
 * vyhraje ta zapsaná později a ta druhá zůstane po ruce.
 */
async function zdejsi(): Promise<Save | null> {
  const loc = loadRaw(),
    z = await Promise.race([zaloha, wait(5000).then(() => undefined)]);
  if (z === undefined) {
    // záloha se neozvala včas: když je v ní dál než tady, hra se zeptá
    void zaloha.then(s => {
      if (s && (s.last || 0) > (loc?.last || 0)) {
        late = s;
        lateTady = true;
      }
    });
    return loc;
  }
  if (!z || novejsi(loc, z) === loc) return loc;
  if (loc && (loc.seed !== z.seed || loc.t > z.t) && !(await uschovej(loc, z))) {
    late = z;
    lateTady = true;
    return loc;
  }
  setRaw(z);
  return z;
}
/** Kdo je právě slyšet v uložené hře: tím se hráč vrací tam, kde přestal. Jinak jen to, o co v celé hře jde. */
function kdoVola(old: Save | null): string {
  const h = (old?.hl?.L || []).filter(h => h.st !== 2 && VEL[h.id]).sort((a, b) => (b.s || 0) - (a.s || 0))[0];
  return h ? VEL[h.id].v : 'Ve tmě někdo volá.';
}
/** Věta se vynořuje ze šumu po slovech, stejně jako v rádiu. */
function vetaVSumu(e: HTMLElement, t: string) {
  const W = t.split(' ').slice(0, 14),
    P = W.map((_, i) => i).sort((a, b) => (hash(W[a] + a) % 97) - (hash(W[b] + b) % 97)),
    je = new Set<number>();
  P.forEach((i, n) =>
    setTimeout(
      () => {
        if (!e.isConnected) return;
        je.add(i);
        e.textContent = W.map((w, j) => (je.has(j) ? w : '…'))
          .filter((w, j, a) => w !== '…' || a[j - 1] !== '…')
          .join(' ');
        if (n % 2 === 0) audio.sfx('static', { vol: 0.2, rate: 1.2 + (n % 5) * 0.12 });
      },
      260 + n * Math.min(300, 2400 / P.length)
    )
  );
}
/** Hra uložená na claude.ai z jiného zařízení. */
const sky = cloudOpen();
let started = false,
  late: Save | null = null,
  /** ta novější hra není z jiného zařízení, ale ze zdejší zálohy */ lateTady = false;
sky.then(s => {
  if (s && started && s.last > cloud.seen) {
    cloudHold();
    late = s;
    lateTady = false;
  }
});
cloud.newer = s => {
  late = s;
  lateTady = false;
};
cloud.velka = () => ui.toast('Na přenos mezi počítači je hra moc velká. V prohlížeči se ukládá dál', 'save', -1);
setInterval(() => {
  if (!late || title || G.mode !== 'volno' || G.lock || ui.cur) return;
  const s = late,
    tady = lateTady;
  late = null;
  ui.newer(
    s,
    async () => {
      G.save();
      if (!(await uschovej(S, s))) return void ui.toast(NEKAM, 'save', -1);
      setRaw(s);
      setS(s);
      if (!tady) cloudTake(s.last);
      void start(document.createElement('i'), false);
    },
    // odmítnutá záloha zůstane mezi návraty o den
    () => (tady ? void (s.seed === S.seed ? odlozPred(s) : odloz(s)) : cloudTake(s.last)),
    tady
  );
}, 700);
/** Hra ze souboru rovnou z titulu: pro toho, kdo přichází z jiné adresy nebo z jiného počítače. */
function nahraj(t: HTMLElement, vyber: (e: HTMLElement, hotovo: Prevzeti, krome?: number) => void) {
  const V = [...t.querySelectorAll('.lg,.mn')] as HTMLElement[],
    o = el(`<div class="chs"><div class="w pl"><button class="ib x">${ic('x')}</button><div class="in"></div></div></div>`),
    zpet = () => {
      removeEventListener('keydown', esc);
      o.remove();
      for (const v of V) v.style.display = '';
    },
    esc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') zpet();
    };
  for (const v of V) v.style.display = 'none';
  t.append(o);
  addEventListener('keydown', esc);
  o.addEventListener('click', ev => {
    if (ev.target !== o && !(ev.target as HTMLElement).closest('.x')) return;
    audio.sfx('close');
    zpet();
  });
  vyber(
    o.querySelector('.in')!,
    async s => {
      if (!(await prevezmi(s))) return (ui.toast(NEKAM, 'save', -1), false);
      removeEventListener('keydown', esc);
      void start(t, false);
      return true;
    },
    loadRaw()?.seed
  );
}
/** Rozehraná hra se před novou odloží stranou. Když to nejde, přepíše se až po druhém kliknutí. */
async function novaHra(t: HTMLElement, b: HTMLElement) {
  const o = loadRaw();
  if (o && !b.dataset.jo && !(await odloz(o))) {
    b.dataset.jo = '1';
    b.innerHTML = ic('skull') + 'Opravdu smazat a začít znovu?';
    return;
  }
  choose(t);
}
/** Nová hra: nejdřív pas. */
function choose(t: HTMLElement) {
  const lg = t.querySelector('.lg') as HTMLElement,
    mn = t.querySelector('.mn') as HTMLElement;
  lg.style.display = mn.style.display = 'none';
  pasOkno(t, {
    seed: Math.floor(Math.random() * 1e9),
    zpet: () => {
      lg.style.display = mn.style.display = '';
    },
    hotovo: async p => {
      // rozehraná hra se odloží, nová ji nesmí přepsat
      await odloz(loadRaw());
      fresh(p, P.has('seed') ? +P.get('seed')! : Math.floor(Math.random() * 1e6));
      void start(t, true);
    }
  });
}
/** Ve stejném světě začne někdo nový. Kdo žil, zůstane jako náčelník; kdo zemřel, má hrob. */
ui.stafeta = () => {
  const old: any = S,
    zije = !old.tvrdy || old.hp > 0,
    t = el('<div id="ti"></div>');
  uiEl.append(t);
  ui.show(false);
  // než se rozhodne, kdo hraje dál, svět stojí
  const stoji = G.mode === 'volno';
  if (stoji) ((G.mode = 'okno'), (ui.cur = 'pas'));
  const pust = () => {
    if (!stoji) return;
    ui.cur = '';
    G.mode = 'volno';
  };
  pasOkno(t, {
    seed: Math.floor(Math.random() * 1e9),
    stafeta: old.name || 'předchůdce',
    zpet: () => {
      t.remove();
      ui.show(true);
      pust();
      // po smrti je zase na výběr to, co předtím
      if (!zije) ui.dead();
    },
    hotovo: p => {
      pust();
      predej(p, old);
      // od téhle chvíle hraje někdo nový: předává se jen jednou
      void start(t, false).then(() => save());
    }
  });
};
async function start(t: HTMLElement, neu: boolean) {
  let uvod = false,
    nejde = false;
  started = true;
  if (cloud.on) cloudTake(Math.max(cloud.seen, ((await Promise.race([sky, wait(1)])) as Save | null)?.last || 0));
  else if (!neu) cloud.seen = S.last || 0;
  t.style.pointerEvents = 'none';
  t.style.transition = 'opacity .5s';
  t.style.opacity = '0';
  // pod mizejícím titulem nesmí probliknout prázdná lišta
  ui.show(false);
  await G.fade(() => {
    title = false;
    t.remove();
    G.view?.dispose();
    (G as any).view = undefined;
    try {
      if (!neu)
        (srovnejSane(),
          srovnejDily(),
          srovnejVyzkum(),
          srovnejDeti(),
          srovnejLidi(),
          srovnejHlasy(),
          srovnejStavby(),
          srovnejPristav(),
          srovnejVlek());
      G.load(neu);
    } catch (x) {
      // uložená hra se nedá postavit: nic se nepřepíše a titul nabídne novou
      if (neu) throw x;
      console.error(x);
      title = nejde = true;
      return;
    }
    // krám patří k domovu: kdo mezitím bydlí jinde, má ho tam zavřený
    KRM.kramDoma();
    // a uprostřed slavnosti: co se rozsvítilo, to se i vyplatí
    vyplatVystavu(G);
    // u brány města ještě někdo čeká, až se s ním hráč domluví
    // a kdo hru zavřel na cestě, ten teď dojede
    if (!neu) (dojed(G) || dovitej(G), dohrajStret(G));
    // co po sobě nechaly chyby starších verzí
    MOC.srovnejPany(G);
    VYPR.srovnejVypravy();
    const mrtvy = !neu && !!S.tvrdy && S.hp <= 0;
    uvod = !mrtvy && zacniUvod(G);
    const off = neu || mrtvy ? [] : G.offline();
    G.mode = 'volno';
    G.lock = false;
    ui.show(true);
    ui.hud();
    if (G.poKonci()) return;
    if (neu && S.prolog) void zacniZac(G);
    if (off.length) ui.news(off, 'Mezitím');
  }, 520);
  if (nejde) {
    ui.onNew();
    return void ui.toast('Tahle hra se nedá otevřít. Uložená zůstala, začni novou', 'save', -1);
  }
  if (neu) {
    if (!uvod && !S.prolog) ui.banner(cityName(G.c.id), 'Válka skončila. Topení taky.');
    save();
  }
  if (G.mode !== 'konec') G.music();
}
ui.odZnova = () => void start(document.createElement('i'), false);
ui.onNew = () => {
  zaloha = loadIdb();
  pozadi();
  e.fade.value = 1;
  titleScreen();
};
// ——— ovládání ———
let down: { x: number; y: number; t: number; ox: number; oy: number; m: boolean; p: boolean } | null = null,
  lastT = 0,
  lastX = 0,
  lastY = 0;
const pts = new Map<number, [number, number]>();
let pinch = 0;
const cv = e.r.domElement,
  mys = new Ukazatel(ui, cv),
  hlava = (ui.mysOci = new MysZOci(ui, cv));
/** Tah drží plátno, i když ukazatel vyjede z okna. Než se myš chytí nebo pustí, prohlížeč to odmítne: klik kvůli tomu nepropadne. */
function chyt(ev: PointerEvent) {
  try {
    cv.setPointerCapture?.(ev.pointerId);
  } catch {
    // bez držení se dá klikat dál
  }
}
cv.addEventListener('pointerdown', ev => {
  if (!title && ui.zar.on) {
    chyt(ev);
    return ui.zar.down(ev);
  }
  if (!title && ui.st.on) {
    chyt(ev);
    ui.st.down(ev);
    return;
  }
  // myš drží hlava: míří se středem obrazu a stisk sám patří až puštění
  if (!title && hlava.vede) return void (down = { x: 0, y: 0, t: performance.now(), ox: 0, oy: 0, m: false, p: ev.button === 2 });
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  chyt(ev);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
    down = null;
  } else down = { x: ev.clientX, y: ev.clientY, t: performance.now(), ox: e.offset.x, oy: e.offset.y, m: false, p: ev.button === 2 };
});
cv.addEventListener('pointermove', ev => {
  if (!title && ui.zar.on) return ui.zar.move(ev);
  if (!title && ui.st.on) return ui.st.move(ev);
  if (!title && (hlava.drzi || (hlava.volna && ev.pointerType === 'mouse'))) return hlava.pohyb(ev);
  if (ev.pointerType === 'mouse' && !title) down?.m ? mys.pryc() : mys.pohyb(ev.clientX, ev.clientY);
  if (!pts.has(ev.pointerId)) return;
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
  if (pts.size === 2 && pinch) {
    const [a, b] = [...pts.values()],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (Z.on) Z.f = clamp((Z.f * pinch) / d, 30, 72);
    else G.zoom = clamp((G.zoom * d) / pinch, 0.55, 2.2);
    pinch = d;
  } else if (down) {
    const dx = ev.clientX - down.x,
      dy = ev.clientY - down.y;
    if (!down.m && Math.hypot(dx, dy) > 9) {
      down.m = true;
      if (Z.on) [lastX, lastY] = [ev.clientX, ev.clientY];
    }
    if (down.m && Z.on) {
      // tažením se točí hlavou: prstem na dotyku, myší, když ji prohlížeč nepůjčí
      otoc(ev.clientX - lastX, ev.clientY - lastY, 0.0052);
      [lastX, lastY] = [ev.clientX, ev.clientY];
    } else if (down.m) {
      e.offset.set(clamp(down.ox - dx, -innerWidth * 0.6, innerWidth * 0.6), clamp(down.oy + dy, -innerHeight * 0.6, innerHeight * 0.6));
    }
  }
});
const up = (ev: PointerEvent) => {
  if (!title && ui.zar.on) return ui.zar.up(ev);
  if (!title && ui.st.on) {
    pts.clear();
    down = null;
    return ui.st.up(ev);
  }
  pts.delete(ev.pointerId);
  if (pts.size < 2) pinch = 0;
  if (!down || title) {
    down = null;
    return;
  }
  const d = down;
  down = null;
  if (d.m || ev.type === 'pointercancel') return;
  const zOci = hlava.vede;
  // první kliknutí do pohledu z očí jen vezme myš, nikam se kvůli němu nejde
  if (!hlava.drzi && hlava.smi && !hlava.nejde && ev.pointerType === 'mouse') {
    hlava.vezmi();
    if (!zOci) return;
  }
  const now = performance.now(),
    dbl = now - lastT < 320 && Math.hypot(ev.clientX - lastX, ev.clientY - lastY) < 30;
  lastT = now;
  lastX = ev.clientX;
  lastY = ev.clientY;
  if (d.p && G.mode === 'boj') return pravyBoj(ev.clientX, ev.clientY);
  if (zOci) return tap(innerWidth / 2, innerHeight / 2, dbl || ev.shiftKey || d.p, ev.shiftKey || d.p);
  tap(ev.clientX, ev.clientY, dbl || ev.shiftKey || d.p, ev.shiftKey || d.p);
};
/** Pravé tlačítko v boji: vybere soupeře, podruhé přehodí, kam se míří. Jinde zruší hod. */
function pravyBoj(sx: number, sy: number) {
  const u = naCo(ui, sx, sy).u,
    F = G.F;
  if (!F) return;
  if (u && F.foes.includes(u)) {
    if (F.cil === u) bojKlavesa(ui, 'q');
    F.cil = u;
    ui.combat(true);
    audio.sfx('click', { vol: 0.4 });
  } else bojKlavesa(ui, 'escape');
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
// z očí jsou značky přes půl obrazu: kdo na nějaké začne táhnout prstem, chce se rozhlédnout, ne na ni klepnout
let tah: { id: number; x: number; y: number; m: boolean } | null = null;
uiEl.addEventListener('pointerdown', ev => {
  tah = Z.on && !title && (ev.target as HTMLElement).closest('.mk') ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, m: false } : null;
});
uiEl.addEventListener('pointermove', ev => {
  if (!tah || tah.id !== ev.pointerId || !Z.on || !ev.buttons) return;
  const dx = ev.clientX - tah.x,
    dy = ev.clientY - tah.y;
  if (!tah.m && Math.hypot(dx, dy) < 9) return;
  if (tah.m) otoc(dx, dy, 0.0052);
  Object.assign(tah, { x: ev.clientX, y: ev.clientY, m: true });
});
uiEl.addEventListener(
  'click',
  ev => {
    if (tah?.m) ev.stopPropagation();
    tah = null;
  },
  true
);
cv.addEventListener('contextmenu', ev => ev.preventDefault());
// v oknech: pravé tlačítko vedle okna ho zavře, nabídka prohlížeče se objeví jen u textu
uiEl.addEventListener('contextmenu', ev => {
  const t = ev.target as HTMLElement;
  if (t.closest('input,textarea')) return;
  ev.preventDefault();
  const li = t.closest<HTMLElement>('#gl [data-li]');
  if (li) return ui.kListku(+li.dataset.li!);
  if (t.id === 'wn' && ui.cur && !['captured', 'dead', 'event'].includes(ui.cur)) {
    audio.sfx('close', { vol: 0.5 });
    ui.close();
  }
});
cv.addEventListener('pointerleave', () => mys.pryc());
cv.addEventListener(
  'wheel',
  ev => {
    ev.preventDefault();
    if (!title && Z.on) Z.f = clamp(Z.f * Math.exp(ev.deltaY * 0.0009), 30, 72);
    else if (!title) G.zoom = clamp(G.zoom * Math.exp(-ev.deltaY * 0.0012), ui.st.on ? 0.45 : 0.55, 2.2);
  },
  { passive: false }
);
/** Klepnutí do světa: postava, schránka, dveře, nebo místo na zemi. */
function tap(sx: number, sy: number, run: boolean, prave = false) {
  if (!G.me || G.mode === 'konec' || G.mode === 'okno') return;
  if (performance.now() - ui.busyOd > 400) ui.cancel = true;
  const { u: bu, m, h, b: box, x, z, zn, mimo } = naCo(ui, sx, sy);
  if (G.mode === 'boj') {
    if (G.F?.sam) return prepniSam(G.F, false);
    if (bu && G.F?.foes.includes(bu)) G.F.attack(bu);
    // kdo se do rvačky neplete, na toho se neútočí, a hráč kvůli němu nikam nejde
    else if (bu && !G.F?.hazi && G.F?.mimo(bu)) ui.toast('Do boje se zatím neplete', 'eye');
    // kdo klikne na parťáka, myslí jeho, ne zem, kterou má za zády
    else if (bu && bu !== G.me) G.F?.click(bu.x, bu.z);
    else G.F?.click(x, z);
    return;
  }
  // z očí: co má značku, to se použije stejně, jako když se klikne na ni
  if (zn && !(bu && prave)) {
    audio.sfx('click', { vol: 0.5 });
    return zn.f(run);
  }
  if (bu) {
    // pravé tlačítko na vlastního člověka znamená běžet k němu, ne ho zdržovat
    if (bu.side === 'npc' || (bu.side === 'druh' && !run)) return G.talk(bu);
    if (bu.side === 'zly') {
      if (G.me.pliz) return zeTmy(G, bu, prave);
      if (bu.a.look.kind === 'najemnik' && !bu.angry) return soused(ui, bu);
      return napadni(G, bu);
    }
  }
  if (m)
    return void G.act(
      G.yard.cells(m),
      true,
      () => {
        const [a, b] = G.yard.mid(m);
        G.me.face(a - 0.5, b - 0.5);
        ui.st.machine(m);
      },
      run
    );
  if (h) return G.dig(h as any);
  if (box) return void G.search(box, run);
  // do nebe ani za zeď se nejde
  if (mimo) return;
  ui.close();
  G.walk(x, z, run);
}
const keys = new Set<string>();
/** Okno, kde je na výběr jediné tlačítko (křížek se nepočítá): to se zmáčkne i z klávesnice. */
const jedine = (): HTMLButtonElement | null => {
  const L = ui.cur ? [...uiEl.querySelectorAll<HTMLButtonElement>('#wn button:not(.ib.x)')].filter(b => b.getClientRects().length) : [];
  return L.length === 1 && !L[0].disabled && !L[0].dataset.off ? L[0] : null;
};
/** Vybírá hráč v okně tlačítka klávesou Tab? Klik myší to zase zruší, ať po něm Enter dělá to co vždycky. */
let tabem = false;
/** Rámeček kolem vybraného tlačítka je jen pro toho, kdo vybírá Tabem. Po kliknutí myší by zůstal svítit s první klávesou. */
const tabuje = (ano: boolean) => uiEl.classList.toggle('tabem', (tabem = ano));
addEventListener('pointerdown', () => tabuje(false), true);
/** Tab obíhá jen to, co je v otevřeném okně: značky ve světě ani lišta pod ním na řadu nepřijdou. */
function tabOkna(zpet: boolean) {
  const L = [...uiEl.querySelectorAll<HTMLElement>('#wn :is(button,a[href],input,select,textarea,[tabindex="0"])')].filter(
    b => b.getClientRects().length && !(b as HTMLButtonElement).disabled
  );
  if (!L.length) return;
  const i = L.indexOf(document.activeElement as HTMLElement),
    b = L[i < 0 ? (zpet ? L.length - 1 : 0) : (i + (zpet ? -1 : 1) + L.length) % L.length];
  b.focus({ focusVisible: true } as FocusOptions);
  b.scrollIntoView({ block: 'nearest' });
}
addEventListener('keydown', ev => {
  if (ev.key === 'Tab') tabuje(true);
  if (ev.key === 'Tab' && !title && ui.cur && !fotiSe()) {
    ev.preventDefault();
    return tabOkna(ev.shiftKey);
  }
  // co se píše do jména nebo do hledání, to nesmí zároveň otvírat okna a rozsvěcet baterku; jen Escape zůstává všem stejný
  if (title || !G.me || fotiSe() || (pise(ev) && ev.key !== 'Escape')) return;
  const k = klavesa(ev);
  keys.add(k);
  // Shift zmáčknutý dřív, než hra dostala klávesnici, platí taky
  if (ev.shiftKey) keys.add('shift');
  if (ev.repeat) return;
  if (k === 'f1' || k === '?') {
    ev.preventDefault();
    if (ui.cur === 'klavesy') ui.close();
    else if (!['event', 'dead', 'captured'].includes(ui.cur)) ui.odskoc('Zpátky', () => klavesyOkno(ui));
    return;
  }
  // co si hráč vybral Tabem, to Enter nebo mezerník zmáčkne, ať je v jakémkoliv okně. Zkratky okna platí, jen když nic vybrané není
  const vybrane =
    (k === 'enter' || k === ' ') &&
    tabem &&
    ui.cur &&
    (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('#wn :is(button,a[href],[tabindex="0"])');
  if (vybrane) {
    ev.preventDefault();
    return vybrane.click();
  }
  // okno, které má vlastní klávesy (ladění přijímače, mapa), si je bere první; Esc zůstává všem stejný
  if (ui.cur && k !== 'escape' && ui.klav?.(k, ev)) return void ev.preventDefault();
  // pohled z očí a zpátky: jen když se chodí, jinde patří Q něčemu jinému
  if (k === 'q' && !ui.cur && !ev.ctrlKey && !ev.metaKey && ui.jdouOci) return ui.prepniShora(true);
  // pohled shora a zpátky: při chůzi, v boji i při stavění
  if (k === 'e' && !ui.cur && !ev.ctrlKey && !ev.metaKey) return ui.prepniShora();
  // kdo si ze stroje odskočil do jiného okna, vrátí se k tomu stroji, a ne rovnou ke stavění
  if (k === 'escape' && ui.st.on && ui.cur && ui.zpet?.()) return void audio.sfx('close', { vol: 0.5 });
  // příhoda nebo zprávy nad stavěním se ovládají stejně jako jindy
  if (ui.st.on && !(G.mode === 'okno' && !['vyzkum', 'prehled'].includes(ui.cur))) {
    if (ui.st.keydown(k, ev)) ev.preventDefault();
    return;
  }
  if (ui.zar.on && G.mode === 'volno') {
    if (ui.zar.keydown(k)) ev.preventDefault();
    return;
  }
  if (G.mode === 'boj' && !ui.cur && bojKlavesa(ui, k)) {
    ev.preventDefault();
    return;
  }
  // výsledek příhody má jediné tlačítko: zavře ho Escape, mezerník i Enter
  const dal = ui.cur === 'event' ? uiEl.querySelectorAll<HTMLElement>('#wn [data-e]') : null;
  if (k === 'escape' && dal?.length === 1) return dal[0].click();
  // u stolu se sázkou by focení partii rozpustilo
  if (k === 'u' && (ui.cur === 'karty' || ui.cur === 'pult'))
    return ui.toast(ui.cur === 'karty' ? 'Fotit půjde, až dohrajete' : 'Fotit půjde, až zavřeš krám', 'foto', -1);
  if (k === 'u' && smiFotit(ui) && (!ui.cur || !['event', 'dead', 'captured'].includes(ui.cur))) return fotorezim(ui);
  if (k === 'escape') {
    if (ui.cur && ui.zpet?.()) return void audio.sfx('close', { vol: 0.5 });
    if (ui.cur && !['captured', 'dead', 'event'].includes(ui.cur)) ui.close();
    else if (!ui.cur) ui.menu();
    return;
  }
  if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    // okno, které právě vyskočilo samo, neodklikne mezerník, který ještě sbíral věci
    if (['event', 'rules', 'news', 'settle'].includes(ui.cur) && performance.now() - ui.odkdy < 450) return;
    if (ui.cur === 'event') {
      // rozhodnutí se nesmí odkliknout omylem při sbírání: jen když je co jediné
      if (dal?.length === 1) dal[0].click();
      return;
    }
    const b = uiEl.querySelector('#wn .bt:not(:disabled):not(.ceka)') as HTMLElement;
    if (b && ['loot', 'rules', 'news', 'dead', 'settle'].includes(ui.cur)) {
      b.click();
      return;
    }
    // prázdnou skříň mezerník jen zavře a na věci, které se teprve objevují, počká: „Dát sem něco“ se mačká jen schválně
    if (ui.cur === 'loot') {
      if (!uiEl.querySelector('#wn .bt')) ui.close();
      return;
    }
    const j = jedine();
    if (j) return j.click();
    // co je za otevřeným oknem, na to klávesa nesáhne
    if (ui.cur) return;
    // při nájezdu je nejbližší věc ten, kdo na dvoře krade
    if (G.rd && !G.floor && G.mode === 'volno') doNich(G);
    else ui.nejblizsi()?.f(false);
    return;
  }
  const a = (
    {
      i: 'bag',
      k: 'postava',
      b: 'stavba',
      h: 'base',
      m: 'map',
      n: 'rest',
      l: 'moc',
      p: 'radio',
      j: 'zapisnik',
      t: 'torch',
      f: 'torch',
      x: 'boots',
      c: 'pliz',
      '1': 'w1',
      '2': 'w2'
    } as any
  )[k];
  if (a && zacTu() && !['bag', 'postava', 'torch', 'boots', 'pliz', 'w1', 'w2'].includes(a)) return;
  if (ui.cur && k >= '1' && k <= '9') {
    const n = [...uiEl.querySelectorAll('#wn .o .num, #wn .pk .num')].find(x => x.textContent === k);
    if (n) return void (n.closest('.o,[data-p]') as HTMLElement).click();
    const j = k === '1' ? jedine() : null;
    if (j) return j.click();
    if (ui.cur !== 'loot' && ui.cur !== 'door') return;
  }
  if (k === 'o' && zacTu()) return;
  if (k === 'o' && !ui.cur && G.mode === 'volno') return void dojdi(G, 'trh');
  // kamínek letí k myši; bez myši kousek před hráče
  if (k === 'g' && !ui.cur && G.mode === 'volno') {
    const c = mys.kde();
    return void hodKamen(G, ...(c || ([Math.round(G.me.x + Math.sin(G.me.ry) * 7), Math.round(G.me.z + Math.cos(G.me.ry) * 7)] as [number, number])));
  }
  if (k === 'v' && !ui.cur && jedeVlak()) return void zvenku(G);
  if (k === 'v') return klavesaV(ui);
  if (k === 'z' && !ui.cur && G.mode === 'volno' && G.floor && G.isHome()) return ui.byt.open();
  if (k === 'z' && !ui.cur && G.mode === 'volno' && !G.lock && MOJEU.jdeUlice(G as any)) return ui.ulc.open();
  if (a) ui.cmd(a);
});
addEventListener('keyup', ev => keys.delete(klavesa(ev)));
addEventListener('blur', () => keys.clear());
/** tímhle stiskem už se do dveří nebo na schody vešlo: dál se jde až po novém */ let prosel = false;
function wasd(dt: number) {
  if (ui.st.on || ui.zar.on) {
    const q = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    (ui.st.on ? ui.st : ui.zar).pan =
      G.mode === 'okno' ? [0, 0] : [q('d', 'arrowright') - q('a', 'arrowleft'), q('w', 'arrowup') - q('s', 'arrowdown')];
    return;
  }
  let u = 0,
    r = 0;
  if (keys.has('w') || keys.has('arrowup')) u++;
  if (keys.has('s') || keys.has('arrowdown')) u--;
  if (keys.has('d') || keys.has('arrowright')) r++;
  if (keys.has('a') || keys.has('arrowleft')) r--;
  // z očí šipky do stran otáčejí hlavu, ukročí se písmeny
  const zoc = Z.on;
  if (zoc) {
    const t = (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0);
    r = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    if (t && !ui.cur) otoc(t * dt * 2.3, 0, 1);
    // kdo po Esc zase vykročí, ten se chce i rozhlížet
    if ((u || r) && !hlava.vede && hlava.smi && !hlava.nejde) hlava.vezmi();
  }
  if (!u && !r) prosel = false;
  // u dveří, do kterých se právě opřel, se hráč zastaví a okno mu zůstane
  const smi = (u || r) && G.mode === 'volno' && !G.lock && (!ui.cur || ((ui.cur === 'loot' || ui.cur === 'door') && !prosel));
  Z.rucne = zoc && !!smi;
  if (!smi) return stujVolne(G);
  // do vchodu a ke dveřím dojde sám, i když klávesu pořád drží
  if (prosel && !G.me.volne && G.me.path.length) return;
  if (ui.cur) ui.close();
  const run = keys.has('shift'),
    s = zoc ? null : smerKlaves(u, r),
    v = s || kamMiri(u, r),
    l = Math.hypot(v[0], v[1]) || 1,
    k = jdiVolne(G, { v: [v[0] / l, v[1] / l], run, mriz: s || undefined, novy: !prosel }, dt);
  if (!k) return;
  // do dveří, na schody a ven se vejde stejně, jako když se na ně klikne
  prosel = true;
  stujVolne(G);
  if (k.co === 'dvere') G.atDoor(k.d, run);
  else if (k.co === 'vchod') ui.vejdi(k.en, run);
  else if (k.co === 'schody') G.stairs(k.nahoru);
  else if (!jedeVlak()) G.exit();
}
// ——— smyčka ———
const hlidac = new Hlidac(e);
let last = performance.now(),
  /** vteřiny od posledního nakresleného snímku */ odKresby = 0,
  /** naposled se mířilo středem obrazu */ mireno = false;
function loop(now: number) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000,
    dt = Math.min(0.05, raw);
  last = now;
  if (document.hidden) return;
  if (title) {
    camT += dt;
    const m = Math.min(innerWidth, innerHeight * 1.6);
    e.ppmGoal = clamp(m / 46, 13, 30);
    e.ppm = e.ppmGoal;
    e.offset.set(Math.sin(camT * 0.06) * 60, Math.cos(camT * 0.05) * 20 + innerHeight * 0.1);
    G.view?.tick(dt);
    tikTitulu(dt);
  } else if (G.me && fotiSe()) {
    // fotí se: svět stojí, hýbe se jen kamera, sníh a světla
    hlava.tik();
    ui.frame(0);
  } else if (G.me) {
    wasd(Math.min(0.1, raw));
    hlava.tik();
    // z očí se míří středem obrazu
    if (hlava.vede) ((mireno = true), mys.pohyb(innerWidth / 2, innerHeight / 2));
    else if (mireno) ((mireno = false), mys.pryc());
    // ani na zasekaném počítači se nechodí pomaleji: až do deseti snímků za vteřinu dojde každý stejně daleko
    G.update(Math.min(0.1, raw));
    // za chůze a při tahu soupeře se pohled vrátí k postavě
    if ((G.me.path.length || (G.F && !G.F.my)) && !down) {
      const k = 1 - Math.exp(-dt * 4);
      e.offset.x = lerp(e.offset.x, 0, k);
      e.offset.y = lerp(e.offset.y, 0, k);
    }
    ui.frame(dt);
    mys.tik();
  }
  // mapa zakryje celou obrazovku a město za ní se nekreslí; za oknem mu stačí 30 snímků a jinak 60 i na rychlejší obrazovce:
  // na stovce by grafika za chůze dělala dvakrát tolik a začala by zmeškávat
  odKresby += raw;
  // pohled z očí si město kreslí sám, i když je pod ním otevřená mapa
  const okno = !title && !!ui.cur && !e.reziser && ui.wn.classList.contains('dim');
  if (okno && (ui.cur === 'map' || ui.cur === 'radio')) return void (odKresby = 0);
  if (!title && odKresby < (okno && e.klidna ? 0.028 : 0.0095)) return;
  const od = odKresby;
  odKresby = 0;
  e.frame(Math.min(0.05, od));
  if (okno || e.reziser) return hlidac.zahod();
  const f = hlidac.snimek(od);
  if (f) (window as any).se.ms = Math.round(f * 1000);
}
addEventListener('pagehide', () => {
  if (!title) G.save();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !title) G.save();
});
setInterval(() => {
  if (!title && G.mode === 'volno' && !PO.g) G.save();
}, 20000);
if (P.has('auto')) {
  document.getElementById('nac')?.remove();
  fresh({ ...vychozi(P.get('auto') || 'hornik'), ...(P.has('zac') ? { zac: P.get('zac') as any } : {}) }, +(P.get('seed') || 777));
  title = false;
  G.load(true);
  zacniUvod(G, !P.has('uvod') && !P.has('zac'));
  G.mode = 'volno';
  if (P.has('zac')) void zacniZac(G);
  e.fade.value = 0;
  ui.show(true);
  ui.hud();
  if (!SPD.sim) void e.zahrej(5000);
  requestAnimationFrame(loop);
} else
  void (async () => {
    // v běžném úložišti nic není: na pozadí titulu má stát město ze zálohy, ne cizí
    const loc = loadRaw();
    pozadi(loc || (await Promise.race([zaloha, wait(1500).then(() => null)])));
    void e.zahrej(5000);
    requestAnimationFrame(loop);
    void titleScreen();
  })();
export { cityS };
