// Cesta: nahoře mapa, pod ní výhled na to, co jede. Tam dvě nebo tři překvapení, zpátky nejvýš jedno a rychleji. Potom příjezd.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import type { WorldMap } from '../map/worldmap';
import { S, clamp, clockS, dayN, kdyS, sviti } from '../core/state';
import { R } from '../core/rng';
import { AUT } from '../data/auta';
import { upV } from '../data/tuning';
import { zahoukej } from '../game/houkani';
import { KRAJ } from '../data/kraje';
import { DRUH, misto, jeMale, kMestu, hlasMista, type Male } from '../data/mista';
import { naSmerovce } from '../game/odbocky';
import { audio } from '../audio/audio';
import { hrajVuz, maMotor } from '../audio/vozy';
import { jeSnih } from '../world/sezona';
import { minutCesty, odlozNaCestu, povrchV, rozjeto, stavCest, usekyCesty, vezeCo, type Cesta, type Povrch } from '../game/doprava';
import { jeSpoj, odkudVlak } from '../game/koleje';
import { jeExpres } from '../game/expres';
import { prepadeni, porucha, ledPraskl } from '../game/prepad';
import { vyber, naCeste, ujeto } from '../game/rezie';
import { cestujPo, nocNaCeste } from '../game/cestuj';
import { klidne } from '../core/pokouskach';
import { dohrajStret, zacniStret } from '../game/stret';
import { domov } from '../game/svet';
import { uOdstavne, vyklid, vystupTady } from '../game/nadrazi';
import { zOci, smiOci } from '../world/oci';
import { jeviste, potme } from '../world/jeviste';
import { jizda, Jizda, PRUH } from '../world/pohled-jizda';
import { prihoda } from './prihoda';
import { el, ic } from './kit';

const P100 = PRUH * 100;
export const CESCSS = `
.jed{position:absolute;left:50%;top:calc(18px + var(--st));transform:translateX(-50%);display:flex;gap:14px;align-items:center;padding:9px 18px;border-radius:4px;font:17px 'PT Mono';color:var(--t1);white-space:nowrap;z-index:6}.jed svg{font-size:22px;color:var(--zar2)}.jed b{font:400 18px 'Russo One'}.jed .jp{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--l2)}.jed .jp i{display:block;height:100%;width:100%;transform-origin:0 0;background:var(--zar)}
.jed.priv .jd::after{content:' · přívoz';color:var(--t2)}
.mp.ces{background:none;cursor:pointer}.mp.ces .hst{bottom:${P100}%}.mp.ces .jed{top:auto;bottom:${P100}%;transform:translate(-50%,50%)}.mp.ces .pri{top:36%}
.nacestach #ui>*:not(#wn):not(#ts){visibility:hidden!important}.nacestach #ui #ts{bottom:auto;top:calc(10px + var(--st));flex-direction:column}
.mp .cvy{position:absolute;left:0;right:0;bottom:0;height:${P100}%;pointer-events:none;box-shadow:inset 0 1px 0 #2a2318,inset 0 16px 22px -12px #000,inset 0 -30px 34px -22px #000}
.film .nz{position:absolute;left:7vw;bottom:17vh;text-shadow:0 2px 18px #000,0 0 3px #000;animation:nzin 5.6s 1.5s both}.film .nz b{display:block;font:400 min(9vw,64px)/1.05 'Russo One';letter-spacing:.02em;color:#f4ead0}.film .nz small{font:19px 'PT Mono';color:#d8c49a}@keyframes nzin{0%{opacity:0;transform:translateY(8px)}22%{opacity:1;transform:none}100%{opacity:1}}
.mp .cma{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .26s;z-index:5}.mp .cma.on{opacity:1}
.cnas{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);z-index:6;display:grid;justify-items:center;gap:7px;opacity:0;transition:opacity .25s;pointer-events:none;color:var(--t2);text-align:center}
.cnas.on{opacity:1}
.cnas svg{font-size:26px;color:var(--zar2)}
.cnas b{font:400 46px 'Russo One';color:#ffc772;font-variant-numeric:tabular-nums;text-shadow:0 0 22px #ffb45455}
.cnas small{font:18px 'PT Sans Narrow'}
`;
export interface Vyjezd {
  ui: Ui;
  /** okno s mapou */ e: HTMLElement;
  wm: WorldMap;
  /** hlas, za kterým se jede, cestou sílí; null = ztichne */ hlas: (k: number | null) => void;
}
/** `zem` = na přívozu se to stát nemůže. */
type Zastavka = { k: number; f: () => Promise<void>; zem?: boolean };
const cekej = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** Zpátky mezi svoje: domů nebo tam, kde už svítí. */
const mezi = (id: string) => id === domov() || kMestu(id) === kMestu(domov()) || sviti(kMestu(id));
/** Kolik vteřin je cesta vidět, když se nic nestane. */
export const doba = (c: Cesta) => (3.4 + Math.min(4.8, c.km / 420)) * (mezi(c.kam) ? 0.62 : 1);
/** Kolik překvapení smí na cestě nejvýš potkat a kolik jich doopravdy bude bez přepadení a poruch. */
export function kolik(c: Cesta): [number, number] {
  if (mezi(c.kam)) return [1, R.ch(c.km < 120 ? 0.2 : 0.45) ? 1 : 0];
  if (c.km < 90) return [2, R.ch(0.45) ? 1 : 0];
  if (c.km < 320) return [2, R.ch(0.4) ? 2 : 1];
  return [3, c.km > 900 && R.ch(0.45) ? 3 : 2];
}
/** Šance na led a na poruchu, jak je hráč opravdu potká: na cestu se vejde jen pár nepříjemností a lupiči mají přednost. */
export function rizika(c: Cesta): { led: number; por: number; strop: number } {
  const strop = mezi(c.kam) ? 1 : c.km < 320 ? 2 : 3,
    n = c.neb / 100,
    l = (c.led || 0) / 100,
    p = (c.por || 0) / 100;
  return {
    strop,
    led: Math.round(100 * l * (strop < 2 ? 1 - n : 1)),
    por: Math.round(100 * p * (strop < 2 ? (1 - n) * (1 - l) : strop < 3 ? 1 - n * l : 1))
  };
}
/** Nejbližší chvíle, kdy se jede po souši. Cesta, která po ní vůbec nevede, zůstane, jak je. */
export function naSouS(U: [number, Povrch][], k: number): number {
  const L = U.map(([a, p], i) => ({ a: a + 0.015, b: (U[i + 1]?.[0] ?? 1) - 0.015, p })).filter(q => q.p === 'zem' && q.b > q.a);
  if (!L.length || L.some(q => k >= q.a && k <= q.b)) return k;
  return L.map(q => clamp(k, q.a, q.b)).sort((a, b) => Math.abs(a - k) - Math.abs(b - k))[0];
}
/** Poslední chvíle, kdy se cestou ještě něco stane: potom už se jen dojíždí. */
export const KONEC = 0.96;
/** Seřadí zastávky a rozestoupí je, aby nešly hned po sobě. Žádná se přitom nesmí dostat za konec, tam by se už nestala. */
export function rozestup(L: { k: number }[]) {
  L.sort((a, b) => a.k - b.k);
  for (let i = 1; i < L.length; i++) L[i].k = Math.max(L[i].k, L[i - 1].k + 0.07);
  L.forEach((q, i) => (q.k = Math.min(q.k, KONEC - 0.07 * (L.length - 1 - i))));
}
/** Co se cestou stane a kdy; ví se to předem jen ve hře. Co patří na silnici, nestane se na přívozu. */
export function prekvapeni(G: Hra, c: Cesta, sit: (v: { s: any; k: any } | null) => Promise<void>, bude: () => boolean): Zastavka[] {
  const [max, n] = kolik(c),
    F: (() => Promise<void>)[] = [],
    U = usekyCesty(c, S.city),
    zem = new Set<() => Promise<void>>(),
    naZemi = (f: () => Promise<void>) => (zem.add(f), F.push(f)),
    // u cíle se bojuje jednou: komu už někdo jde po stopě, toho nepotká nikdo další, kdo by se chtěl prát
    jina = () => sit(vyber(G, 'cesta', { mirne: bude() })),
    lupici = () => (bude() ? jina() : sit(prepadeni(G, c)));
  // na ranveji se čeká u cíle: letadlo přistává jednou, a to až tam
  const pristani = !!c.auto && AUT[c.auto.t].kudy === 'vzduch';
  if (R.ch(c.neb / 100)) naZemi(lupici);
  if (c.led && R.ch(c.led / 100)) naZemi(() => sit(ledPraskl(G, c)));
  if (c.por && R.ch(c.por / 100)) naZemi(() => sit(porucha(G, c)));
  F.length = Math.min(F.length, max);
  while (F.length < n) F.push(jina);
  // rozloží se po celé cestě, ne na jednu hromadu
  R.shuf(F);
  const L: Zastavka[] = F.map((f, i) => {
    const k =
      pristani && f === lupici ? KONEC : c.noc && f === lupici ? nocNaCeste(c.den, c.ceka) : clamp((i + R.f(0.25, 0.85)) / F.length, 0.12, 0.9);
    return { k: zem.has(f) ? naSouS(U, k) : k, f, zem: zem.has(f) };
  });
  return L;
}

/** Čekání na vlak: potmě běží nádražní hodiny až k odjezdu. Klik ho přeskočí. */
async function naNastupisti(e: HTMLElement, c: Cesta, cek: number, den: (d: number) => void) {
  const x = el(
      `<div class="cnas">${ic('clock')}<b>${clockS()}</b><small>Čekáš na ${jeExpres(c.auto) ? 'expres' : 'vlak'}, odjezd ${kdyS(S.t + cek)}</small></div>`
    ),
    b = x.querySelector('b')!,
    T = 1400 + Math.min(1400, cek / 2),
    t0 = performance.now();
  let dal = false;
  const pryc = () => (dal = true);
  e.append(x);
  e.addEventListener('pointerdown', pryc);
  audio.sfx('gong', { vol: 0.35 });
  requestAnimationFrame(() => x.classList.add('on'));
  for (let q = 0; q < 1 && !dal && e.isConnected;) {
    await cekej(50);
    q = Math.min(1, (performance.now() - t0) / T);
    // hodiny se rozběhnou a před odjezdem zase zpomalí
    const t = S.t + cek * q * q * (3 - 2 * q);
    b.textContent = clockS(t);
    den(dayN(t));
  }
  b.textContent = clockS(S.t + cek);
  den(dayN(S.t + cek));
  e.removeEventListener('pointerdown', pryc);
  x.classList.remove('on');
  await cekej(dal ? 60 : 260);
  x.remove();
}
/** Vyjede se: od zavření karty na mapě až po první kroky v cíli. */
export async function vyjed({ ui, e, wm, hlas }: Vyjezd, c: Cesta) {
  const G = ui.G as unknown as Hra,
    E = G.e,
    kd = misto(c.kam)!,
    od = S.city,
    cim = c.auto?.t,
    kudy = c.auto ? AUT[c.auto.t].kudy : '',
    boje: [string, number][] = [],
    tma = el('<div class="cma"></div>'),
    // jen k přečtení: co jede, kam a kolikátého je
    pruh = el(`<div class="jed pl">${ic(c.ic)}<b>${kd.cs}</b><span class="jd"></span><span class="jp"><i></i></span></div>`),
    jd = pruh.querySelector('.jd') as HTMLElement,
    jp = pruh.querySelector('.jp i') as HTMLElement,
    d0 = dayN(),
    // na nástupišti se jen stojí: pohyb, příhody i podíl cesty se počítají až od odjezdu
    cek = c.ceka || 0,
    jede = () => Math.max(1, minutCesty(c) - cek),
    s = doba(c),
    zije = () => e.isConnected;
  let minul = false,
    J: Jizda | null = null,
    svet: ReturnType<typeof jeviste> | null = null,
    den = d0,
    k = 0;
  const zatmi = async (na: boolean) => {
      tma.classList.toggle('on', na);
      await cekej(280);
    },
    /** Výhled skončí a svět se vrátí; může se zavolat i dvakrát. */ sklid = () => {
      if (!svet) return;
      E.reziser = null;
      svet.vrat();
      svet = null;
    };
  // zkratka ubere jen z toho, co ještě zbývá ujet
  naCeste(c, min => {
    const T = c.den * 1440 - cek,
      m = Math.max(0, Math.min(min, (T - (c.zk || 0)) * (1 - k) - 10));
    c.zk = (c.zk || 0) + m;
    if (S.nacestu?.jede) S.nacestu.jede.c.zk = c.zk;
    return m;
  });
  // co se na cestu spotřebuje, jde stranou hned: po cestě už se to nedá rozdat ani ztratit podruhé
  odlozNaCestu(c);
  document.body.classList.add('nacestach');
  e.append(tma, pruh);
  jd.textContent = `den ${d0}`;
  jp.style.transform = 'scaleX(0)';
  // klávesa cestu popožene, ale volby v příhodě na cestě patří příhodě
  ui.klav = () => ui.cur !== 'event' && (wm.pospes(3), true);
  ui.zpet = () => (wm.pospes(3), true);
  await zatmi(true);
  const U = usekyCesty(c, od);
  let t = 0;
  /** Výhled na jeden úsek cesty: silnice, řeka nebo moře. Na přívozu stojí všichni na palubě. */
  const ukaz = (u: number) => {
    if (!zije()) return;
    sklid();
    J = null;
    const povrch = U[u]?.[1] || 'zem',
      dil = (U[u + 1]?.[0] ?? 1) - (U[u]?.[0] ?? 0);
    pruh.classList.toggle('priv', povrch !== 'zem' && kudy !== 'voda');
    try {
      J = jizda(G as any, {
        auto: cim,
        up: c.auto && upV(c.auto),
        st: c.auto?.st,
        // kolik je naloženo, ne na kolika hromádkách to leží: stejně jako u auta, které stojí na ulici
        nak: c.auto ? clamp(vezeCo(c.auto) / (AUT[c.auto.t].bedny || 1)) : 0,
        vag: c.auto?.vag,
        vlek: c.vlek && { t: c.vlek.t, up: upV(c.vlek), st: c.vlek.st },
        lyze: !c.auto && c.vyst.includes('lyze'),
        led: stavCest(od, c.kam) === 'led',
        parom: povrch !== 'zem',
        povrch,
        usek: u,
        od,
        kam: c.kam,
        den: jede() / 1440,
        odj: S.t + cek,
        // směrovka stojí jen u cesty, která se jede celá po zemi
        smer: c.odb && U.length === 1 ? { k: c.odbK ?? 0.5, cs: naSmerovce(c.odb) } : undefined,
        // krajiny je tolik, kolik se jí za ten úsek mine
        s: s * dil
      });
    } catch (x) {
      // výhled je navíc: bez něj se jede po mapě
      console.warn('výhled', x);
    }
    if (J) {
      const Z = (J as Jizda).z;
      (J as Jizda).kde.k = k;
      svet = jeviste(G as any, Z);
      svet.prehod();
      E.reziser = dt => {
        t += dt;
        svet!.drz();
        const q = Z.tik(t, k, Math.min(dt, 0.05));
        E.nalada(Z.nalada);
        svet!.divej(q);
        E.fade.value = 0;
      };
      if (!e.classList.contains('ces')) {
        e.classList.add('ces');
        e.append(el('<div class="cvy"></div>'));
      }
      ui.wn.classList.remove('dim');
    }
  };
  if (zije()) {
    ukaz(0);
    wm.resize();
  }
  const sit = async (v: { s: any; k: any; probehla?: () => void } | null) => {
      if (!v || !zije()) return;
      if (J) J.kde.stoji = true;
      // zahouká jen stroj, který má píšťalu; ostatní je slyšet, jak zastavují
      if (kudy === 'koleje' && maMotor(cim)) zahoukej(c.auto && { ...c.auto, up: upV(c.auto) }, 0.3);
      else if (!J) hrajVuz('stuj', cim, jeSnih());
      // napřed je vidět, že se zastavilo, a pak proč
      await cekej(J ? 620 : 120);
      // co se rozhodne, to platí: od té chvíle se cesta dojede, i kdyby se hra zavřela
      const vv = { ...v, probehla: () => (v.probehla?.(), rozjeto(c)) },
        r = zije() ? await prihoda(ui as any, e, vv, 'cesta', b => rozjeto(c, b)) : {};
      if (r.boj) boje.push(r.boj);
      if (J) J.kde.stoji = false;
      ui.hud();
    },
    L = prekvapeni(G, c, sit, () => boje.length > 0),
    noc = nocNaCeste(c.den, cek);
  // dlouhá cesta poprvé: na chvíli je hráč doopravdy za volantem. Osobní vlak, loď ani letadlo neřídí
  if (
    !jeSpoj(c.auto) &&
    c.km - 2 * (c.voda || 0) > 220 &&
    noc >= 0 &&
    povrchV(U, noc) === 'zem' &&
    kudy !== 'voda' &&
    kudy !== 'vzduch' &&
    smiOci(G as any, 'vuz') &&
    (!S.oci?.vuz || (c.km > 900 && !mezi(c.kam) && R.ch(0.16)))
  )
    L.push({
      k: noc,
      zem: true,
      f: async () => {
        await zatmi(true);
        const moje = E.reziser;
        E.reziser = null;
        E.fade.value = 1;
        e.style.visibility = 'hidden';
        ui.wn.classList.remove('dim');
        await zOci(G as any, 'vuz', {
          auto: cim,
          up: c.auto ? upV(c.auto) : undefined,
          mesto: c.kam,
          zbyva: c.km * (1 - noc),
          potme: true,
          cas: S.t + c.den * 1440 * noc
        });
        e.style.visibility = '';
        E.reziser = moje;
        E.fade.value = 0;
        if (!moje) ui.wn.classList.add('dim');
        await zatmi(false);
      }
    });
  rozestup(L);
  for (const q of L) if (q.zem) q.k = naSouS(U, q.k);
  // na nábřeží se setmí a kolem je voda; na druhém břehu zase země
  U.slice(1).forEach(([kdy], i) =>
    L.push({
      k: kdy,
      f: async () => {
        await zatmi(true);
        ukaz(i + 1);
        if (kudy !== 'voda') audio.sfx('horn', { vol: 0.3, rate: 0.7 });
        await zatmi(false);
      }
    })
  );
  L.sort((a, b) => a.k - b.k);
  if (cek > 20 && zije()) await naNastupisti(e, c, cek, d => (jd.textContent = `den ${(den = d)}`));
  hrajVuz('jed', cim, jeSnih());
  audio.scene('cesta', { danger: clamp(c.neb / 100, 0.05, 1), motor: maMotor(cim) });
  void zatmi(false);
  const rychle = () => wm.pospes(3);
  e.addEventListener('pointerdown', rychle);
  if (zije())
    await wm.travel(
      c.kam,
      s * 1000,
      L.filter(q => q.k <= KONEC),
      (q, stoji) => {
        k = q;
        ujeto(q);
        if (J) J.kde.k = q;
        if (stoji) return;
        jp.style.transform = `scaleX(${q.toFixed(3)})`;
        // den podle hodin: kolik už se ujelo a kolik zabraly zastávky
        den = Math.max(den, dayN(S.t + cek + jede() * q));
        jd.textContent = `den ${den}`;
        // kdo směrovku jen mine, ten aspoň ví, k čemu vedla
        if (c.odb && c.odb !== c.kam && !minul && q >= (c.odbK ?? 0.5)) {
          minul = true;
          const m = misto(c.odb) as Male | undefined;
          if (m) ui.toast(`Stranou od cesty: ${m.cs}`, DRUH[m.typ]?.ic || 'map');
        }
        hlas(q);
      }
    );
  // ——— příjezd ———
  hlas(null);
  await zatmi(true);
  E.fade.value = 1;
  sklid();
  naCeste(null);
  document.body.classList.remove('nacestach');
  // než se v novém městě rozední, je tma a v ní nemá svítit lišta
  document.body.classList.add('scena');
  let nov = false,
    dal = () => {};
  G.lock = true;
  const r = await klidne(
    cestujPo(G, c, (n, f) => {
      nov = n;
      dal = f;
    })
  ).finally(() => (G.lock = false));
  ui.close();
  if (r !== 'ok') {
    document.body.classList.remove('scena');
    void G.dim(0, 500);
    return void ui.toast(r, 'food', -1);
  }
  G.lock = true;
  try {
    await prijezd(G, c, od, nov, dal, boje);
  } finally {
    G.lock = false;
    document.body.classList.remove('scena');
    if (E.fade.value > 0.5) void G.dim(0, 400);
  }
}
/** Poprvé z očí, jindy shora: vystoupí se tam, kde to zastavilo, a teprve pak se ozvou zprávy. */
async function prijezd(G: Hra, c: Cesta, od: string, nov: boolean, dal: () => void, boje: [string, number][]) {
  const kd = misto(S.city)!,
    koleje = c.auto && AUT[c.auto.t].kudy === 'koleje',
    kraj = KRAJ[kd.kraj]?.cs || '',
    podtitul = (kraj && kraj !== kd.cs ? `${kraj} · ` : '') + `den ${dayN()}`;
  if (koleje) {
    const st = jeSpoj(c.auto) ? vystupTady(G as any, odkudVlak(c.pres) || kMestu(od), jeExpres(c.auto)) : uOdstavne(G.city);
    if (st) {
      G.naUlici(st.p, st.ry);
      vyklid(G as any, [st.p], 17);
      G.view.reveal(st.p[0], st.p[1], 24);
    }
  }
  await potme(G as any);
  if (boje.length) {
    dal();
    G.lock = false;
    void G.dim(0, 700);
    G.ui.banner(kd.cs, podtitul);
    await cekej(1500);
    // když zrovna něco začalo, počká se, až to skončí
    if (G.mode !== 'volno') return dohrajStret(G);
    G.ui.toast(boje[0][1] > 1 ? 'Šli za tebou až k městu' : 'Šlo to za tebou až k městu', 'swords', -1);
    return zacniStret(G);
  }
  // k hlasu a domů má příjezd svoji vlastní chvíli
  if ((nov && hlasMista(S.city)) || S.city === domov()) {
    dal();
    G.lock = false;
    void G.dim(0, 900);
    return G.ui.banner(kd.cs, podtitul);
  }
  // z okna kupé se kouká jen ten, koho veze někdo jiný
  const vlakem = jeSpoj(c.auto) && !(S.vlakK ||= []).includes(kd.kraj);
  if (vlakem && smiOci(G as any, 'vlak')) {
    S.vlakK!.push(kd.kraj);
    await zOci(G as any, 'vlak', { potme: true });
    G.lock = true;
  } else if (nov && !jeMale(S.city)) {
    // z očí jen tam, kde to za to stojí: první cizí město, nový kraj, milionové město. Jinde stačí pohled shora
    const velke = !S.oci?.mesto || kd.pop >= 5 || Object.keys(S.cities).filter(q => misto(q)?.kraj === kd.kraj).length < 2;
    if (!velke || !(await zOci(G as any, 'mesto', { napis: [kd.cs, podtitul] }))) await rozhled(G, kd.cs, podtitul);
  }
  G.lock = false;
  if (G.e.fade.value > 0.5) {
    void G.dim(0, 800);
    G.ui.banner(kd.cs, podtitul);
  }
  dal();
}
/** První pohled na nové město: ticho, z dálky jen střechy, a pak kamera sjede k jedinému světlu, a to je hráčovo. Klik ho přeskočí. */
async function rozhled(G: Hra, cs: string, pod: string) {
  const x = G.me.px,
    z = G.me.pz,
    kryt = el('<div style="position:fixed;inset:0;z-index:61;cursor:pointer"></div>');
  let hned = false;
  const klik = (ev: Event) => {
    ev.stopPropagation();
    ev.preventDefault();
    hned = true;
  };
  kryt.addEventListener('pointerdown', klik);
  addEventListener('keydown', klik, true);
  document.body.append(kryt);
  document.body.classList.add('scena');
  audio.ztis?.(0.8, 0.4);
  const S0 = (G.scena = { x, z, ppm: G.basePpm() * 0.46, y: 0.9 });
  G.e.snap(x, 0.9, z);
  G.e.ppm = S0.ppm;
  void G.dim(0, 1300);
  G.ui.banner(cs, pod);
  const t0 = performance.now(),
    MS = 4200;
  while (!hned && G.scena === S0 && G.mode === 'volno' && !G.rd) {
    const t = clamp((performance.now() - t0 - 900) / MS);
    S0.ppm = G.basePpm() * (0.46 + 0.54 * t * t * (3 - 2 * t));
    if (t >= 1) break;
    await new Promise(r => requestAnimationFrame(r));
  }
  audio.ztis?.(0, 1.5);
  removeEventListener('keydown', klik, true);
  kryt.remove();
  document.body.classList.remove('scena');
  if (G.scena === S0) G.scena = null;
}
