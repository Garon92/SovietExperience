// Velká okna: batoh a postava, domov, rozhovor, obchod na vahách, mapa, nová úroveň, ranní zprávy.
import { vetaDne } from '../game/vetadne';
import { uloz } from '../game/lide';
import { poKoleji } from '../data/auta';
import { kramOkno } from './kram';
import { bodyUtulna, jdeZaridit, utulno } from '../game/zarid';
import { STUPNE_UTULNA } from '../data/nabytek';
import { STUPNE_U } from '../data/ulice';
import { krasa, stupenU } from '../game/mojeulice';
import { mista, oknaPaland } from '../game/obyvatele';
import { poctyHlidky } from '../game/hlidky';
import { uvodTicho } from '../game/uvod';
import { hlasTady } from '../game/hlasy';
import { jeNapeti } from '../game/neklid';
import { lideDoma, domyTab, osadaTab, najdiVchod } from './obyvatele';
import { domuPak } from '../game/misto';
import { pis, volby } from '../core/volby';
import { bezSverenych, smena, sverene, zeZasilky, type Auto } from '../game/obchod';
import { dluznik } from '../game/dluznik';
import { jedlici, porciVeSkladu } from '../game/domov';
import { LOZ_CS } from '../data/vyroba';
import { dohotov } from '../game/vyzkum';
import { cekaUroven, stropVl } from '../game/vyvoj';
import { STROP_PAS } from '../data/postava';
import { novinyHtml } from './noviny';
import { srovnej } from '../game/noviny';
import { kmCesty } from '../game/doprava';
import { maDomov, domov, jeOsada } from '../game/svet';
import { dniJidla, PORCI_TOBE, snedi } from '../game/obyvatele';
import { casOkno } from './cas';
import { hori, jeTreba, kdeCs, LAHVI, lihem, NADRZ, paliva, proud, tady, vTomhle, vydrzi } from '../game/stanice';
import { adresa, tipJob, zamceno } from '../game/adresa';
import type { City, Job } from '../core/state';
import { mn } from '../core/rod';
import { nabitoV } from '../game/kram';
import type { Hra } from '../game/base';
import type { Unit } from '../game/units';
import {
  S,
  mistoZbrani,
  St,
  it,
  add,
  take,
  has,
  spend,
  kg,
  maxKg,
  maxHp,
  mod,
  val,
  dayN,
  save,
  stat,
  mk,
  clamp,
  cityS,
  um,
  jeZam,
  stejnyKus,
  svoje,
  nosit,
  kapsa
} from '../core/state';
import { halaOkno, vyzkumOkno } from './tovarna';
import { T as TT } from './rozhovor';
import { ITEMS, Slot } from '../data/items';
import { bod, kartaT, pravidloT } from '../game/bonusy';
import { ATTR, Attr, PERKS, STATIONS, MYRULES, TRAIT } from '../data/rules';
import { drz } from './drz';
import { naVlaku } from '../game/souprava';
import { odstavene, vlakPro, vlakTady } from '../game/odstavna';
import { dni, el, ic, im, itm, por, pct, zamek, prazdno, prekresli, tahZbrani, trvaR } from './kit';
import { coChybi, cizich } from './zdroje';
import { audio } from '../audio/audio';
import { R } from '../core/rng';
import { cenaMisky, doplatek, doUctu, jmeno, say, tvrdost, vyuctuj, type Miska } from '../game/people';
import { WorldMap } from '../map/worldmap';
import { wait } from '../game/units';
import { KLID, cteSe, oddech, zavreno } from '../game/oddech';
import type { Npc } from '../game/people';
import { Kdo } from '../game/rezie';
import type { Sit, Kde } from '../data/situace';
import { prihoda, Vjev } from './prihoda';
import { rozhovor } from './rozhovor';
import { druhOkno } from './druh';
import { mujClovek } from '../game/parta';
import { lideTab } from './lidi';
import { zapisnikOkno } from './zapisnik';
import { oknoDilna } from './dilna';
import { trh, TrhTab } from './trh';
import { mapaSvazu } from './mapa';
import { nadraziOkno } from './nadrazi';
import { jizdenkyOkno } from './zastavka';
import { novyDomovOkno } from './novydomov';
import type { MapaS } from './mapa';
import type { Cesta } from '../game/doprava';
import { garaz } from './garaz';
import { vagony } from './vlak';
import { nakladOkno } from './naklad';
import { jeStroj } from '../game/tuning';
import { DRUH, jeMale, misto, obecM, type Male } from '../data/mista';
import * as O from '../game/osady';
import { jeDum, obytny } from '../world/domy';
import type { Tip } from './tip';
import { cityPlan } from './cityplan';
import { planPodz } from './podzemi';
import { dole } from '../game/podzemi';
import { HLAVNI } from '../data/moc';
import type { Save } from '../core/state';
import { FOES } from '../data/rules';
import { prohraOkno, konecOkno } from './vchod';
import { batohOkno, type Skrin } from './batoh';
import { poradiD } from '../data/druhy';
import { kolikSviti } from '../game/moskva-vystava';
import { menuOkno } from './menu';
import { ohlasStret, zacniStret } from '../game/stret';
/** Okna, po kterých se hudba vrací k tomu, co je venku. */
const HUDBA = ['trade', 'map', 'radio', 'talk', 'trh', 'auta'];
const SLOTS: [Slot, string, string][] = [
  ['hlava', 'head', 'Hlava'],
  ['oblicej', 'mask', 'Obličej'],
  ['telo', 'body', 'Tělo'],
  ['ruce', 'hand', 'Ruce'],
  ['vesta', 'armor', 'Vesta'],
  ['zbran', 'swords', 'Zbraň'],
  ['zbran2', 'gun', 'Druhá'],
  ['nohy', 'boots', 'Boty'],
  ['zada', 'bag', 'Záda'],
  ['svetlo', 'torch', 'Světlo']
];
const cOrd = (s: St) => poradiD(s.i) * 1000 - (s.q || 0) * 100 - it(s).q * 10;
export class Panels {
  bn!: HTMLElement;
  /** S kým hráč zrovna mluví a s kým obchoduje; čtou to vysvětlivky. */
  kdo: Npc | null = null;
  kup: Npc | null = null;
  /** Kolik rublů dělá hromádka na váze pod myší. */ cenaTu: (k: string) => number = () => 0;
  tip?: Tip;
  G!: Hra;
  wn!: HTMLElement;
  cur = '';
  wm: WorldMap | null = null;
  onNew: () => void = () => {};
  vol = { m: 0.8, s: 0.9 };
  hud() {}
  toast(_t: string, _i?: string, _q?: number) {}
  banner(_a: string, _b?: string) {}
  drawPlan(_k?: number): HTMLCanvasElement {
    return null as any;
  }
  pcmd(_a: string, _t?: HTMLElement) {}
  cmd(_a: string, _t?: HTMLElement) {}
  /** co udělat, až se okno zavře, a krok zpátky uvnitř okna */ po: (() => void) | null = null;
  zpet: (() => boolean) | null = null;
  /** kdy se otevřelo poslední velké okno: mezerník, který ještě sbíral věci, ho nesmí rovnou zavřít */ odkdy = 0;
  /** klávesy, kterým rozumí jen otevřené okno; vrátí, jestli si tu vzalo */ klav: ((k: string, ev: KeyboardEvent) => boolean) | null = null;
  /** otevřená mapa Svazu */ mapaS: MapaS | null = null;
  /** Hráč odchází jinam: okna, která patří k místu, se zavřou. */
  vyklid() {
    if (this.cur && !['event', 'news', 'captured', 'level', 'rules', 'uvod', 'dead', 'menu'].includes(this.cur)) this.close();
  }
  /** Obrazovku prohry zavře jen její tlačítko (prohra = true), jinak by hra zůstala stát bez okna. */
  close(prohra?: true) {
    if (this.cur === 'dead' && prohra !== true) return;
    const was = this.cur,
      po = this.po;
    zavreno(was);
    this.cur = '';
    this.po = this.zpet = this.klav = null;
    po?.();
    this.kdo = this.kup = null;
    this.tip?.hide();
    this.wm?.destroy();
    this.wm = null;
    if (this.wn) {
      this.wn.innerHTML = '';
      this.wn.className = '';
    }
    const G = this.G;
    if (G?.mode === 'okno') {
      G.mode = 'volno';
      if (HUDBA.includes(was)) G.music();
    }
    this.hud();
  }
  /** Okno otevřené z jiného okna: Esc a kulaté tlačítko vlevo nahoře vrátí o krok zpátky, křížek zavře všechno. */
  zpatky(kam: string, f: () => void, pred?: () => void) {
    const w = this.wn.querySelector('.w');
    if (!w) return;
    const jdi = () => {
      pred?.();
      this.close();
      f();
      return true;
    };
    const b = el(`<button class="ib zpt" ${TT('Zpátky', kam, [], 'Esc')}>${ic('zpet')}</button>`);
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      audio.sfx('close', { vol: 0.5 });
      jdi();
    });
    w.append(b);
    this.zpet = jdi;
  }
  /**
   * Odskočení z okna pro informaci: to původní se schová, jak je, a šipka nebo Esc ho vrátí na tomtéž místě i s tím,
   * co v něm hráč měl rozdělané. Křížek zavře obojí; stejně tak odchod na mapu nebo pěšky za něčím.
   * @param obnov překreslí původní okno, když se vedle mohlo něco změnit
   */
  odskoc(kam: string, f: () => void, obnov?: () => void) {
    const e = this.wn.querySelector<HTMLElement>(':scope > .w, :scope > .pop2');
    if (!e) return f();
    const { cur, po, zpet, klav, kdo, kup, wm } = this,
      /** malé okénko u věci svět nezastavuje */ stal = this.G.mode === 'okno',
      trida = this.wn.className,
      mimo = this.wn.onclick,
      /** kudy se k prvku v okně dojde: když se okno při návratu překreslí, najde se podle toho ten nový */
      kudy = (x: HTMLElement) => {
        const L: number[] = [];
        for (let y: HTMLElement = x; y !== e; y = y.parentElement!) L.unshift([...y.parentElement!.children].indexOf(y));
        return L;
      },
      jede = [...e.querySelectorAll<HTMLElement>('*')]
        .filter(x => x.scrollTop || x.scrollLeft)
        .map(x => [x, x.scrollTop, x.scrollLeft, kudy(x)] as const),
      // zůstává v dokumentu, aby se okno, které si samo běží, nevypnulo
      stranou = el('<div class="odlz" hidden></div>');
    let vraci = false;
    stranou.append(e);
    this.wn.parentElement!.append(stranou);
    this.cur = '';
    this.po = this.zpet = this.klav = this.kdo = this.kup = this.wm = null;
    const konec = () => {
      stranou.remove();
      wm?.destroy();
      zavreno(cur);
      po?.();
      if (HUDBA.includes(cur)) this.G.music();
    };
    f();
    if (!this.cur || this.cur === 'map') {
      if (!this.cur && this.G.mode === 'okno') this.close();
      return konec();
    }
    const sve = this.po;
    this.po = () => {
      sve?.();
      if (!vraci) konec();
    };
    this.zpatky(
      kam,
      () => {
        Object.assign(this, { cur, po, zpet, klav, kdo, kup, wm });
        if (stal && this.G.mode === 'volno') this.G.mode = 'okno';
        this.wn.className = trida;
        this.wn.append(e);
        this.wn.onclick = mimo;
        stranou.remove();
        this.odkdy = performance.now();
        // napřed posunout, teprve pak překreslit: okno si svoje místo pamatuje podle toho, kde právě je
        const posun = () =>
          jede.forEach(([x, t, l, L]) => {
            const y = x.isConnected ? x : L.reduce<Element | undefined>((q, i) => q?.children[i], e);
            if (y) ((y.scrollTop = t), (y.scrollLeft = l));
          });
        posun();
        obnov?.();
        posun();
        this.hud();
      },
      () => (vraci = true)
    );
  }
  /** Okno, které přišlo uprostřed příhody nebo prohry: počká, až skončí. */
  private ceka: { k: string; e: HTMLElement; /** hráč ho už četl a něco mu ho překrylo */ zpet?: true }[] = [];
  dalsi() {
    const c = this.ceka[0];
    if (!c) return;
    // zprávy se nehrnou hned po příhodě: počkají, až bude chvíli klid a volné ruce
    if (this.cur || this.G.mode !== 'volno' || this.G.lock || (c.k === 'news' && !c.zpet && !oddech())) {
      if (this.G.mode !== 'konec') setTimeout(() => this.ceka[0] === c && this.dalsi(), c.zpet ? 300 : 1500);
      return;
    }
    this.ceka.shift();
    this.odkdy = performance.now();
    this.cur = c.k;
    this.G.mode = 'okno';
    this.wn.className = 'on dim';
    this.wn.append(c.e);
    this.wn.onclick = c.e.querySelector('.x') ? ev => void (ev.target === this.wn && this.close()) : null;
    if (this.ceka.length) setTimeout(() => this.dalsi(), 1500);
  }
  /** Otevírá se jiné okno: přehled, který hráč ještě nezavřel, se odloží stranou a vrátí se po něm. */
  odsun(k: string) {
    const e = this.wn?.querySelector<HTMLElement>(':scope > .w');
    if (!e || this.cur === k || !cteSe(this.cur) || this.cur === 'level') return;
    this.ceka.unshift({ k: this.cur, e, zpet: true });
    e.remove();
    setTimeout(() => this.dalsi(), 300);
  }
  /** Velké okno: zastaví svět, zavře se křížkem, klepnutím vedle nebo Esc. */
  win(k: string, html: string, o: { x?: boolean; cls?: string } = {}) {
    const G = this.G,
      prohra = this.cur === 'dead',
      pozdeji = (prohra || this.cur === 'event') && ['news', 'captured', 'level', 'rules', 'uvod'].includes(k);
    if (!pozdeji && !prohra) {
      this.odsun(k);
      this.close();
      this.bn.innerHTML = '';
      this.cur = k;
      this.odkdy = performance.now();
      if (G?.mode === 'volno') G.mode = 'okno';
      this.wn.className = 'on dim';
    }
    const e = el(`<div class="w pl ${o.cls || ''}">${o.x === false ? '' : `<button class="ib x">${ic('x')}</button>`}<div class="in"></div></div>`);
    (e.querySelector('.in') as HTMLElement).innerHTML = html;
    if (pozdeji) this.ceka.push({ k, e });
    else if (!prohra) this.wn.append(e);
    if (o.x !== false)
      e.querySelector('.x')!.addEventListener('click', ev => {
        ev.stopPropagation();
        audio.sfx('close');
        this.close();
      });
    if (pozdeji || prohra) return e.querySelector('.in') as HTMLElement;
    if (o.x !== false) {
      this.wn.onclick = ev => {
        if (ev.target === this.wn) {
          audio.sfx('close');
          this.close();
        }
      };
    } else this.wn.onclick = null;
    return e.querySelector('.in') as HTMLElement;
  }
  cost(c: [string, number][], mam: (i: string) => number = i => this.G.count(i)) {
    return `<div class="cst">${c
      .map(([i, n]) => {
        const h = mam(i);
        return `<span class="c1 ${h >= n ? '' : 'no'}" ${TT(ITEMS[i].cs, h >= n ? '' : 'Kde to sehnat, řekne zápisník.', [
          ['třeba', n],
          ['máš', h],
          ...(cizich(i) ? [['svěřené, nepočítají se', cizich(i), -1] as [string, number, number]] : [])
        ])}>${im(i)}${h}/${n}</span>`;
      })
      .join('')}</div>`;
  }
  // ——— batoh a postava ———
  /** Batoh; `auto` = které auto má být vedle něj, `skrin` = do čeho se odkládá. */
  bag(auto?: string, skrin?: Skrin) {
    batohOkno(this as any, auto, skrin);
  }
  /** Nasadí kus. Co měl hráč na sobě, jde do batohu; při výměně doma ve skladu zůstane ve skladu. */
  equip(s: St, from: St[], misto?: Slot, stare: St[] = from === S.store ? S.store : S.inv) {
    const d = it(s);
    let q = d.slot!;
    if (q === 'zbran') q = misto || mistoZbrani(s);
    const old = S.eq[q],
      x = take(from, s);
    // co už v ruce ani v batohu není, to se nedá nasadit
    if (!x) return;
    S.eq[q] = from.includes(s) ? x : Object.assign(s, { n: 1 });
    // „Do ruky“ znamená, že se s ní hned bojuje
    if (q === 'zbran' || q === 'zbran2') S.hold = q;
    if (old) {
      add(stare, old);
      // náboje zůstaly ve staré: bez téhle věty by je hráč hledal v batohu
      const nb = nabitoV(old);
      if (nb && it(old).ammo === d.ammo) this.toast(`Ve zbrani ${it(old).cs} zůstalo ${mn(nb, 'náboj', 'náboje', 'nábojů')}`, 'gun');
    }
    this.G.dress();
    this.G.look2();
  }
  // ——— domov ———
  /** @param poRozebrani co se stane, když se tu věc rozebere: třeba že tím někdo vybral cizí skříň do dna */
  dilna(zal: 'vyrob' | 'vybava' = 'vyrob', s?: St, kde?: string, co?: string, poRozebrani?: () => void) {
    oknoDilna(this as any, zal, s, kde as any, co, poRozebrani);
  }
  /** @param kdo koho v záložce Lidé rovnou ukázat */
  base(tab = 'lide', kdo?: string) {
    // ve vlaku je z domova jen parta, ostatní zůstalo v bytě
    const vlak = naVlaku();
    if (vlak) tab = 'parta';
    const G = this.G,
      home = G.isHome(),
      c = G.c,
      dom = maDomov(c),
      osada = jeOsada(c);
    // s někým konkrétním se mluví na kartě party
    if (kdo && tab === 'lide') tab = 'parta';
    const e = this.win('base', `<div class="bs ${dom ? 'pev' : ''}"></div>`).firstElementChild as HTMLElement,
      draw = () => {
        const w = G.windows(),
          // lidé jedí jen ze skladu
          foodN = porciVeSkladu(),
          sni = Math.ceil(snedi(c)),
          ji = jedlici(c).length + sni,
          dnu = dniJidla(c, jedlici(c).length);
        let b = '';
        if (!dom && tab !== 'parta') b = this.bezDomova();
        else if (tab === 'stavba') {
          const u = utulno(c),
            smi = jdeZaridit(G as any);
          let byt = `<div class="dk byt"><span class="utl" ${TT('Útulno', 'V útulném bytě se líp vyspíš a parta je veselejší. Přidej nábytek, který tu ještě není.', [['teď', String(bodyUtulna(c))]])}>${ic('home')}<b>${STUPNE_UTULNA[u][1]}</b></span><button class="bt ${smi ? 'g' : ''}" data-zar="1" ${smi ? TT('Zařídit byt', 'Přenes nábytek, kam chceš, nebo vyrob nový.') : 'disabled ' + TT('Zařídit byt', 'Jde to jen ve vlastním bytě.')}>${ic('gauc')}Zařídit byt <kbd>Z</kbd></button></div>`;
          byt += `<div class="dk byt"><span class="utl" ${TT('Krása ulice', 'V hezčí ulici přibývá sousedů i zákazníků a lidé jsou veselejší.', [['teď', String(krasa(c))]])}>${ic('lampaU')}<b>${STUPNE_U[stupenU(c)][1]}</b></span><button class="bt ${G.floor && smi ? '' : 'g'}" data-uli="1" ${TT('Zařídit ulici', 'Rozmísti před domem lampy, lavičky, stromy a sochy.')}>${ic('lampaU')}Zařídit ulici${G.floor ? '' : ' <kbd>Z</kbd>'}</button></div>`;
          b = `${byt}<div class="gd scr">${STATIONS.map(s => {
            const l = c.stations[s.id] || 0,
              k = G.cenaStanice(s.id),
              po = !l && G.maZaklad(s.id),
              tu = l && tady(G, s.id),
              zde = tu && vTomhle(G, s.id),
              kde = l ? kdeCs(G, s.id) : '',
              sem = home && l && !zde,
              ne = !home
                ? 'Stavět jde jen doma.'
                : l && !tu
                  ? 'Vylepšit jde jen na místě. Stojí: ' + kde + '.'
                  : k && !G.can(k)
                    ? coChybi(i => G.count(i), k)
                    : '';
            return `<div class="cd pp"><h3>${ic(s.ic)}${s.cs}<span class="lv">${[1, 2, 3].map(i => `<i class="${l >= i ? 'f' : ''}"></i>`).join('')}</span></h3><p>${k ? (l ? 'Dál: ' : '') + s.fx[l] : s.fx[2]}</p>${po ? `<p class="kdes tu">${ic('check')}v bytě už stojí, stačí ho spravit</p>` : ''}${
              l ? `<p class="kdes ${zde ? 'tu' : ''}">${ic(zde ? 'check' : 'kam')}${zde ? 'stojí tady' : kde}</p>` : ''
            }${this.stavStanice(s.id, l)}${k ? this.cost(k) : ''}<div class="ac3">${
              k
                ? `<button class="bt ${ne ? '' : 'g'}" data-b="${s.id}" ${ne ? 'disabled ' + TT(l ? 'Vylepšit' : 'Postavit', ne) : TT(l ? 'Vylepšit' : po ? 'Zprovoznit' : 'Postavit', '', [trvaR(G.minutStanice(l))])}>${ic('hammer')}${l ? 'Vylepšit' : po ? 'Zprovoznit' : 'Postavit'}</button>`
                : ''
            }${sem ? `<button class="bt" data-pre="${s.id}" ${TT('Přestěhovat sem', 'Hodina práce, neztratí se nic.', [['teď stojí', kde]])}>${ic('hand')}Přestěhovat sem</button>` : ''}</div></div>`;
          }).join('')}</div>`;
        } else b = '<div class="tabh"></div>';
        const hr = G.hrozba();
        e.innerHTML = `<div style="display:flex;gap:14px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><h2>${ic(osada ? 'stan' : 'home').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} ${vlak ? 'PARTA' : osada ? 'OSADA' : 'DOMOV'}</h2>${
          !dom
            ? ''
            : `<span class="tag" ${TT('Rozsvícená okna', 'Kde se svítí, tam se bydlí. Světlo přitahuje lidi i nájezdníky.')}>${ic('window')}${w}</span><span class="tag" ${TT('Obrana a hrozba', hr.def < hr.atk ? 'Kdyby teď přišli, neubráníš se.' : 'Na nájezd teď stačíš.', poctyHlidky(G.hlidkaTed()))} style="${hr.def < hr.atk ? 'color:var(--zle)' : 'color:var(--dobre)'}">${ic('armor')}${hr.def} / ${hr.atk}</span><span class="tag" ${TT(
                'Jídlo ve skladu',
                ji
                  ? dnu < 1
                    ? 'Nestačí to ani na den.'
                    : 'Ráno si z něj vezme parta i lidé, kteří tu bydlí. Uvařené zvedne náladu.'
                  : 'Až tu bude někdo bydlet, bude jíst odsud.',
                ji
                  ? [
                      ['snědí za den', String(ji)],
                      ['vydrží', dni(dnu)],
                      ...(sni ? [['sousedé nechají tobě', mn(PORCI_TOBE, 'porci', 'porce', 'porcí')] as [string, string]] : [])
                    ]
                  : []
              )} style="${ji && dnu < 2 ? 'color:var(--zle)' : ''}">${ic('food')}${foodN}</span>${home ? '' : dom ? `<button class="bt sm" data-domu="1" ${TT('Jít domů', 'Stavět jde jen doma. Dojdeš až k sobě a okno se otevře znovu.')}>${ic('home')}Jít domů</button>` : ''}`
        }</div><div class="tabs">${[
          ['lide', dom && !osada ? 'people' : 'stan', dom && !osada ? 'Lidé' : osada ? 'Osada' : 'Bydlení'],
          ['parta', 'walk', 'Parta'],
          ['stavba', 'hammer', 'Vybavení'],
          ['domy', 'home', 'Domy'],
          // tyhle otevřou vlastní okno, proto stojí stranou a mají šipku
          ['kram', 'kram', 'Krám'],
          ['dilna', 'gears', 'Dílna'],
          ['vyzkum', 'vyzkum', 'Výzkum']
        ]
          .filter(t =>
            vlak
              ? t[0] === 'dilna' || t[0] === 'vyzkum'
              : t[0] === 'parta'
                ? S.parta.length + c.crew.length + (S.zver?.length || 0) + (S.vypravy?.length || 0)
                : t[0] === 'domy'
                  ? dom && !osada
                  : t[0] === 'stavba'
                    ? dom
                    : t[0] === 'kram'
                      ? dom && !osada && S.dom === c.id
                      : true
          )
          .map(
            t =>
              `<button class="tb ${tab === t[0] ? 'on' : ''} ${['dilna', 'vyzkum', 'kram'].includes(t[0]) ? 'tbo' : ''}" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>`
          )
          .join('')}</div>${b}`;
        const sc = e.querySelector('.scr') as HTMLElement;
        if (sc && !dom) sc.style.maxHeight = 'min(calc(var(--vh)*66),560px)';
        const th = e.querySelector('.tabh') as HTMLElement;
        if (th)
          if (tab === 'parta') lideTab(this as any, th, kdo);
          else if (tab === 'domy') domyTab(this as any, th);
          else if (osada) osadaTab(this as any, th);
          else lideDoma(this as any, th);
      };
    e.addEventListener('click', async ev => {
      ev.stopPropagation();
      const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement;
      let x = q('[data-t]');
      if (x) {
        const vchod = q('[data-vchod]')?.dataset.vchod;
        tab = x.dataset.t!;
        audio.sfx('paper', { vol: 0.4 });
        if (tab === 'dilna' || tab === 'vyzkum' || tab === 'kram') {
          if (tab === 'dilna') this.dilna();
          else if (tab === 'kram') kramOkno(this as any);
          else vyzkumOkno(this as any);
          return this.zpatky(jeOsada(G.c) ? 'Osada' : 'Domov', () => this.base());
        }
        draw();
        return vchod ? najdiVchod(e, vchod) : undefined;
      }
      if ((x = q('[data-b]')) && !x.disabled) {
        const id = x.dataset.b!;
        this.close();
        if (await G.build(id)) this.toast(STATIONS.find(s => s.id === id)!.cs + ': hotovo', 'hammer', 1);
        return;
      }
      if (q('[data-zar]')) return (this as any).cmd('zarid');
      if (q('[data-uli]')) return (this as any).cmd('ulice');
      if ((x = q('[data-mapa]'))) return this.map('zeme', x.dataset.mapa);
      if ((x = q('[data-osada]'))) {
        if (O.zalozOsadu(G as any)) {
          this.banner('Nová osada', misto(S.city)!.cs);
          this.hud();
          draw();
        }
        return;
      }
      if (q('[data-nov]')) return this.novyDomov(S.city);
      if (q('[data-lihem]')) {
        if (S.lihem) delete S.lihem;
        else S.lihem = 1;
        return draw();
      }
      if (q('[data-domu]')) {
        this.close();
        return domuPak(G as any, () => this.base(tab));
      }
      if ((x = q('[data-pre]')) && !x.disabled) {
        this.close();
        return void G.premisti(x.dataset.pre!);
      }
      if ((x = q('[data-hala]')) && !x.disabled) return this.odskoc('Domy', () => halaOkno(this as any, x!.dataset.hala!), draw);
      if ((x = q('[data-h]'))) {
        // z pravidla se vrací na tentýž dům: seznam na stejném místě a ve stejném pořadí
        // na telefonu se posouvá celá záložka, jinak jen seznam domů
        const roluje = () => ['#wn .tabh', '#wn .tabh .obd'].map(s => document.querySelector(s)).filter(q => !!q),
          y = Math.max(0, ...roluje().map(q => q.scrollTop)),
          rad = (e.querySelector('.tabh') as any)?._domy,
          domu = () => {
            this.base('domy');
            const h = document.querySelector('#wn .tabh') as any;
            if (!h) return;
            h._domy = rad;
            domyTab(this as any, h);
            for (const q of roluje()) q.scrollTop = y;
          };
        this.captured(x.dataset.h!, true, '', domu);
        this.zpatky('Domy', domu);
      }
    });
    draw();
  }
  /** Místo, kde hráč nebydlí: co z něj může být, kdo ho vede a kde má hráč domov. */
  bezDomova(): string {
    const G = this.G,
      d = S.cities[domov()],
      o = O.osada(S.city),
      v = O.vynosMista(S.city),
      denne = v ? `<p class="kdes">${im(v[0])}${ITEMS[v[0]].cs}: ${v[1]} denně</p>` : '',
      vyrabi = jeMale(S.city) && !!DRUH[(misto(S.city) as Male).typ]?.zb,
      byt = G.city.blds.some(b => obytny(b) || jeDum(b)),
      r = (i: string, t: string) => `<p class="kdes">${ic(i)}${t}</p>`,
      k = (i: string, h: string, t: string) => `<div class="cd pp"><h3>${ic(i)}${h}</h3>${t}</div>`,
      K: string[] = [];
    if (o) K.push(k('stan', 'Osada', `<p>Vede ji ${o.kdo}. Co se tu vyrobí, posílá domů.</p>${denne}`));
    else if (vyrabi) {
      const ne = O.osadaNe(G),
        ma = O.mamNaOsadu();
      K.push(
        k(
          'stan',
          'Založit osadu',
          `<p>Zůstanou tu lidé a co vyrobí, pošlou domů.</p>${denne}${this.cost(O.CENA_OSADY)}${
            ne
              ? r('tower', ne[0].toUpperCase() + ne.slice(1)) + (byt && d ? r('bulb', 'Nebo rozsviť prázdný byt, zabírat pak nic nemusíš') : '')
              : `<div class="ac3"><button class="bt ${ma ? 'g' : ''}" data-osada="1" ${ma ? '' : 'disabled'} ${TT('Založit osadu', ma ? 'Správce se najde.' : 'Na tohle ještě nemáš materiál.')}>${ic('stan')}Založit</button></div>`
          }`
        )
      );
    }
    if (byt)
      K.push(
        k(
          'bulb',
          'Zabydlet se tady',
          `<p>${
            o
              ? 'Osada zůstane, jen v ní budeš mít svůj byt.'
              : d
                ? vyrabi
                  ? 'Bude z toho osada hned, i když tu ostatní domy nejsou tvoje. Povede ji správce a co vyrobí, pošle domů.'
                  : 'Bude z toho osada, povede ji správce. Domov si z ní můžeš udělat hned potom.'
                : 'Vejdi do prázdného bytu a klikni na žárovku.'
          }</p>${!o && d ? denne : ''}${this.cost(G.flatCost(), bezSverenych)}${d ? r('door', 'Vejdi do prázdného bytu a klikni na žárovku') : ''}`
        )
      );
    if (!K.length) K.push(k('stan', 'Bydlet se tu nedá', '<p>Žádný byt tu není a vyrábět tu není co.</p>'));
    if (d)
      K.push(
        k(
          'home',
          misto(d.id)?.cs || '',
          `${r('kam', Math.round(kmCesty(S.city, d.id)) + ' km odsud')}${r('people', 'bydlí tam lidí: ' + (d.lidi || 0))}<div class="ac3"><button class="bt" data-mapa="${d.id}">${ic('map')}Ukázat na mapě</button></div>`
        )
      );
    return `<div class="gd scr">${K.join('')}</div>`;
  }
  /** Čím stanice žije: kamna topí dřevem a uhlím, generátor pálí benzín. */
  stavStanice(id: string, l: number): string {
    const G = this.G,
      x = (t: string, zle = false) => `<p class="kdes ${zle ? 'zle' : ''}">${t}</p>`;
    if (!l) return '';
    if (id === 'kamna') {
      // tolik, kolik opravdu vydrží teď: kdo hlídá kamna, šetří, a vánice to táhne komínem
      const h = paliva().reduce((a, [i, n]) => a + (vydrzi(G, i) * n) / 60, 0);
      return x(
        ic('fire') +
          (hori(G) ? 'hoří' : jeTreba(G) ? 'studená' : 'je teplo, netopí se') +
          (h ? `, palivo na ${h > 72 ? dni(Math.floor(h / 24)) : Math.round(h) + ' h'}` : ', chybí dřevo nebo uhlí'),
        !h
      );
    }
    if (id === 'palanda') {
      const m = mista(G.c),
        v = Math.max(0, m - (G.c.lidi || 0));
      // kde se to projeví: sám hráč vidí jen palandu u sebe
      const o = oknaPaland(G.c);
      return x(
        ic('people') +
          (m
            ? `spí na nich lidé u sousedů, volných míst ${v}${o ? `, svítí díky nim ${mn(o, 'okno', 'okna', 'oken')}` : ''}`
            : 'začnou platit, až opravíš první dům'),
        !m
      );
    }
    if (id === 'generator')
      return (
        x(
          ic('bolt') +
            (proud(G.c) > 1 ? 'běží' : 'stojí') +
            `, benzín ${G.count('kanystr')}, kanystr na ${NADRZ} dny` +
            (jeOsada(G.c) ? '. Když tu nejsi, stojí' : ''),
          proud(G.c) === 1
        ) +
        (um('varPalenka')
          ? `<p class="kdes"><button class="tb ${lihem() ? 'on' : ''}" data-lihem="1" ${TT(
              'Pálenka do generátoru',
              lihem()
                ? 'Když dojde benzín, vezme si generátor o půlnoci pálenku. Klikni a nechá ji být.'
                : 'Teď pálenku nebere. Klikni a vezme si ji, až dojde benzín.',
              [
                ['místo kanystru', mn(LAHVI, 'láhev', 'láhve', 'lahví')],
                ['máš', String(G.count('vodka'))]
              ]
            )}>${ic('vodka')}${lihem() ? 'Bere i pálenku' : 'Pálenku nebere'}</button></p>`
          : '')
      );
    return '';
  }
  /** Zápisník: úkoly, kronika, katalog věcí, soupeři a čísla. */
  zapisnik(tab?: 'ukoly' | 'kronika' | 'veci' | 'souperi' | 'cisla', vec?: string) {
    zapisnikOkno(this as any, tab, vec);
  }
  // ——— čas ———
  rest() {
    casOkno(this as any);
  }
  // ——— nová úroveň ———
  lvlCeka = false;
  /** Je kolem klid na to, vybírat si novou úroveň? Kde někdo volá o pomoc nebo venku všechno ztichlo, tam ne. */
  klid = () => !jeNapeti() && (this.G.isHome() || !hlasTady());
  /** @param sama okno se otevírá samo, ne klepnutím hráče: hned po jiném takovém okně počká */
  level(sama = false) {
    // první večer se hráči nic nevysvětluje: úroveň počká, až dole cvakne proud a v rádiu někdo promluví
    if (uvodTicho()) return void (this.lvlCeka = true);
    // uprostřed jiného okna, stavění nebo nájezdu nová úroveň počká, jen se ohlásí
    if (
      (this.cur && this.cur !== 'level') ||
      (this as any).st?.on ||
      (this.G.rd && this.G.mode !== 'boj') ||
      document.body.classList.contains('kino') ||
      !!this.bn.innerHTML ||
      (sama && !oddech()) ||
      !this.klid() ||
      this.G.plizi
    ) {
      this.toast('Úroveň ' + S.lvl, 'up', 2);
      this.lvlCeka = true;
      // čeká-li jen na klid, připomene se, i když hráč zrovna stojí
      if (!oddech()) setTimeout(() => this.hud(), KLID + 100);
      return;
    }
    this.lvlCeka = false;
    if (this.G.mode === 'boj' || !cekaUroven()) return;
    // body, které zbyly z pasu, jdou první: jsou to jen vlastnosti, zvyk přijde až s opravdovou úrovní
    const zPasu = (S.pasB || 0) > 0;
    if (!zPasu) S.pick = this.G.offer(S.pick);
    const e = this.win('level', '', { x: true }),
      /** v pase končí vlastnosti na deseti, s body z něj to platí i později; za úrovně jdou výš */ strop = () =>
        !zPasu ? stropVl() : (Object.keys(ATTR) as Attr[]).some(q => S.a[q] < STROP_PAS) ? STROP_PAS : stropVl(),
      plna = (k: Attr) => S.a[k] >= strop(),
      bodPasu = (k: Attr) => {
        const pred = maxHp();
        S.a[k]++;
        S.pasB!--;
        dohotov();
        S.hp = Math.min(maxHp(), S.hp + Math.max(0, maxHp() - pred));
        audio.sfx('level_up');
        this.G.save();
        this.hud();
        if (S.pasB) return draw();
        this.close();
        if (S.pts) this.level();
      },
      hotovo = (id?: string) => {
        S.a[a!]++;
        if (id) S.perks[id] = (S.perks[id] || 0) + 1;
        S.pts--;
        S.pick = undefined;
        dohotov();
        S.hp = Math.min(maxHp(), S.hp + 10);
        audio.sfx('level_up');
        this.close();
        this.G.save();
        if (S.pts) this.level();
      };
    let a: Attr | null = null;
    /** Karty zvyků ukazují čísla i s vlastností, kterou si hráč zrovna vybral: tak to bude, až zvyk vezme. */
    const sVybranou = <T>(f: () => T): T => {
      S.a[a!]++;
      try {
        return f();
      } finally {
        S.a[a!]--;
      }
    };
    /** Karty na stole k vybrané vlastnosti. */
    let K: string[] = [];
    const draw = () => {
      e.innerHTML =
        `<h2 style="text-align:center;font-size:30px;color:var(--zar2);margin-bottom:14px">${zPasu ? 'BODY Z PASU' : 'ÚROVEŇ ' + Math.max(1, S.lvl - S.pts + 1)}</h2>${
          !zPasu && S.pts > 1
            ? `<div class="mono luc" style="position:absolute;left:16px;top:16px;opacity:.75">ještě ${mn(S.pts - 1, 'další', 'další', 'dalších')}</div>`
            : ''
        }` +
        (!a
          ? `<div class="mono" style="text-align:center;margin-bottom:10px">Vlastnost +1${zPasu ? ` · ${S.pasB! > 1 && S.pasB! < 5 ? 'zbývají' : 'zbývá'} ${mn(S.pasB!, 'bod', 'body', 'bodů')}` : ''}</div><div class="atr" style="width:min(560px,calc(var(--vw)*90))">${(Object.keys(ATTR) as Attr[]).map((k, i) => `<button class="o" data-a2="${k}" ${plna(k) ? 'disabled' : ''}><i class="num">${i + 1}</i>${ic(ATTR[k][1])}<span>${ATTR[k][0]}<br><small>${ATTR[k][2]}</small></span><span class="p">${S.a[k]}${strop() < 1e9 ? `<em>z ${strop()}</em>` : ''}</span></button>`).join('')}</div>`
          : `<div class="mono" style="text-align:center;margin-bottom:10px"><button class="tb" data-zp="1" ${TT('Zpátky', 'Vybrat jinou vlastnost.', [], 'Esc')} style="margin-right:12px;display:inline-flex;vertical-align:middle">${ic('zpet')}${ATTR[a][0]} +1</button>a k tomu jeden zvyk</div><div class="pk" style="width:min(640px,calc(var(--vw)*92))">${K.map(
              (id, i) => {
                const p = PERKS.find(x => x.id === id)!;
                return `<button class="pp q${p.q} pop" style="animation-delay:${i * 0.12}s" data-p="${id}"><i class="num">${i + 1}</i><span style="color:var(--q${p.q});filter:brightness(.75)">${ic(p.ic)}</span>${p.cs}${(p.max || 1) > 1 ? `<i class="kolz">${(S.perks[id] || 0) + 1} z ${p.max}</i>` : ''}<small>${sVybranou(
                  () => [...kartaT(p), ...tahZbrani(p.m.ap || 0)]
                )
                  .map(x => x.t + (x.z ? `<em>${x.z}</em>` : ''))
                  .join('<br>')}</small></button>`;
              }
            ).join('')}</div>`);
      this.zpet = a ? () => ((a = null), draw(), true) : null;
    };
    draw();
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement;
      if (q('[data-zp]')) return void this.zpet?.();
      let x = q('[data-a2]');
      if (x) {
        if (zPasu) return bodPasu(x.dataset.a2 as Attr);
        a = x.dataset.a2 as Attr;
        audio.sfx('click');
        K = this.G.offerK(a);
        if (!K.length) return hotovo();
        K.forEach((id, i) => setTimeout(() => audio.sfx(PERKS.find(p => p.id === id)!.q >= 2 ? 'loot_rare' : 'loot', { vol: 0.6 }), i * 120));
        return draw();
      }
      if ((x = q('[data-p]')) && a) hotovo(x.dataset.p!);
    });
  }
  // ——— rozhovor ———
  talk(u: Unit) {
    const q = mujClovek(u);
    if (q) druhOkno(this as any, q, u);
    else if (u.npc?.c) rozhovor(this as any, u);
  }
  // ——— tržiště a autoplac ———
  trh(tab?: TrhTab) {
    trh(this as any, tab);
  }
  auta(kdo?: string) {
    // vlak má svoje okno: soupravu, náklad, výbavu i nátěr
    const v = kdo ? ((S.auta || []) as Auto[]).find(a => a.id === kdo) : undefined;
    if (v && !v.vrak && jeStroj(v.t)) return vagony(this as any, v);
    // starý stroj na kolejích se spravuje na nádraží: tam je vidět i to, za kolik je nový
    if (v?.vrak && poKoleji(v.t)) return nadraziOkno(this as any, false, v.t);
    garaz(this as any, kdo);
  }
  /** Odpojené vagony na nádraží: když tu stojí vlak, rovnou jeho souprava, jinak nádraží. */
  odstavene() {
    const a =
      odstavene(S.city)
        .map(o => vlakPro(o.v))
        .find(Boolean) || vlakTady();
    if (a) vagony(this as any, a);
    else nadraziOkno(this as any, false, 'odst');
  }
  /** Náklad vlaku nebo auta: co má jet s ním a co zůstane doma. */
  naklad(kdo: string) {
    const v = ((S.auta || []) as Auto[]).find(a => a.id === kdo);
    if (!v) return;
    if (jeStroj(v.t)) vagony(this as any, v, 'naklad');
    else nakladOkno(this as any, v);
  }
  // ——— obchod: váhy ———
  trade(u: Unit) {
    const G = this.G,
      n = u.npc!,
      my = new Map<St, number>(),
      his = new Map<St, number>();
    n.hot ||= {};
    audio.scene('trade');
    const e = this.win('trade', '<div class="trd"></div>', {}).firstElementChild as HTMLElement;
    this.kdo = this.kup = n;
    // obchod je jen kus rozhovoru: dá se vrátit, a pak třeba ještě pozvat
    this.zpatky('K rozhovoru', () => !n.gone && !n.left && G.units.includes(u) && this.talk(u));
    let msg = n.trait === 'lakomy' ? 'Zadarmo nic.' : 'Tak co máš?';
    /** Rozdíl v rublech: kladný platí hráč, záporný ten druhý. Dopočítá se sám, dokud se tu rublům věří. */
    const berou = !smena();
    let rub = 0;
    const doplat = () => {
      rub = berou && volby.rub !== 0 && my.size + his.size ? doplatek(ucet().plati, S.rub, n.rub || 0) : 0;
    };
    /** Co leží na obou miskách stejné, to se vyruší: za tutéž věc nikdo nic nedoplácí. */
    const ciste = () => {
      const a = new Map(my),
        b = new Map(his);
      for (const s of a.keys())
        for (const q of b.keys()) {
          const k = Math.min(a.get(s) || 0, b.get(q) || 0);
          if (k > 0 && stejnyKus(s, q) && String(s.u || '') === String(q.u || '')) (a.set(s, a.get(s)! - k), b.set(q, b.get(q)! - k));
        }
      for (const M of [a, b]) for (const [s, k] of M) if (!k) M.delete(s);
      return [a, b];
    };
    const ucet = () => vyuctuj(n, ...(ciste().map(M => [...M]) as [Miska, Miska])),
      thr = () => tvrdost(n),
      ok = () => {
        const u = ucet();
        // za nic se nic nedává, i kdyby to byla jen drobnost
        return (u.dava > 0 || rub > 0) && u.plati <= rub + 0.01;
      },
      /** Za kolik rublů je na misce věc `s`, když jich tam z `od` bude `na`: vrácené kusy mají jinou cenu než ty další. */
      krok = (s: St, mine: boolean, od: number, na: number) => {
        const L = (k: number): Miska => [...(mine ? my : his)].filter(x => x[0] !== s).concat([[s, k]]);
        return Math.abs(cenaMisky(n, L(na), mine) - cenaMisky(n, L(od), mine));
      };
    let A: St[] = [],
      B: St[] = [];
    const list = (L: St[], M: Map<St, number>, side: string) =>
        L.map((s, i) => {
          const c = M.get(s) || 0,
            z = side === 'a' && jeZam(s);
          return s.n - c > 0 ? itm({ ...s, n: s.n - c }, side + i, z ? 'no' : '', z ? zamek(s) : '') : `<div class="it pra">${im(s.i)}</div>`;
        }).join(''),
      /** Co se nabídne samo, když má hráč dorovnat váhu: nejdřív cennosti, pak materiál. Nic zamčeného, upraveného ani „nosit u sebe“. */
      volne = () =>
        A.filter(s => !jeZam(s) && !svoje(s) && !nosit(s.i) && ['cennost', 'material'].includes(it(s).cat) && smiSam(s) > (my.get(s) || 0)).sort(
          (a, b) => (it(a).cat === 'cennost' ? 0 : 1) - (it(b).cat === 'cennost' ? 0 : 1) || it(a).val - it(b).val
        ),
      pan = (L: St[], M: Map<St, number>, side: string) =>
        [...M]
          .filter(x => x[1])
          .map(([s, c]) => itm({ ...s, n: c }, side + L.indexOf(s), 's'))
          .join('');
    /** Kolik kusů z hromádky se smí nabídnout samo: svěřený náklad ne, ten se má dovézt. */
    const smiSam = (s: St) => {
      const jinde = [...my].reduce((a, [q, k]) => a + (q !== s && q.i === s.i ? k : 0), 0);
      return sverene(s.i) ? clamp(bezSverenych(s.i) - jinde, my.get(s) || 0, s.n) : s.n;
    };
    /** Dorovná váhu tím, na čem se nejmíň prodělá: jednou hromádkou, a když žádná nestačí, poskládá jich víc. */
    const dorovnej = () => {
      let nej: [St, number, number] | null = null;
      for (const s of volne()) {
        const bylo = my.get(s) || 0,
          max = smiSam(s),
          zkus = (k: number) => (my.set(s, k), ok());
        if (max > bylo && zkus(max)) {
          let a = bylo,
            b = max;
          while (b - a > 1) {
            const m = (a + b) >> 1;
            if (zkus(m)) b = m;
            else a = m;
          }
          const c = krok(s, true, bylo, b);
          if (!nej || c < nej[2] - 0.01) nej = [s, b, c];
        }
        if (bylo) my.set(s, bylo);
        else my.delete(s);
      }
      if (nej) return void my.set(nej[0], nej[1]);
      for (const s of volne()) {
        while (!ok() && (my.get(s) || 0) < smiSam(s)) my.set(s, (my.get(s) || 0) + 1);
        if (ok()) break;
      }
    };
    /** Kolik ze svěřeného nákladu leží na misce: kdo ho dá z ruky, platí pokutu. */
    const zeSver = () => {
      const n: Record<string, number> = {};
      for (const [s, k] of my) n[s.i] = (n[s.i] || 0) + k;
      return Object.entries(n).flatMap(([i, k]) => (zeZasilky(i, k) ? [`${ITEMS[i].cs} ${zeZasilky(i, k)}×`] : []));
    };
    const mince = (r: number) => (r > 0 ? `<div class="mnc" data-tip="Rubly|Dorovnají váhu. Počítají se samy.">${ic('coin')}${r}</div>` : ''),
      rubly = () =>
        berou
          ? `<button class="bt ${volby.rub === 0 ? '' : 'on'}" data-d="rub" style="width:100%" data-tip="Platit rubly|Rozdíl se doplatí v rublech, tvých nebo jeho. Dalším klikem se mění jen věc za věc.|máš=${Math.floor(S.rub)} ₽;${n.f ? 'ona má' : 'on má'}=${Math.floor(n.rub || 0)} ₽">${ic('coin')}Rubly ${volby.rub === 0 ? 'ne' : 'ano'}</button>`
          : `<div class="kpr" style="margin:0" data-tip="Věc za věc|Rubly tu nikdo nevezme, dokud město nesvítí. Rozsviť ho a budou platit.">${ic('coin')} rubly tu neberou</div>`;
    const draw = () => {
      A = S.inv.slice().sort((a, b) => cOrd(a) - cOrd(b));
      B = n.goods;
      doplat();
      const zbyva = rub - ucet().plati,
        [vaham, vahaj] = [true, false].map(m => cenaMisky(n, [...ciste()[m ? 0 : 1]], m) + Math.max(0, m ? rub : -rub)),
        d = clamp(zbyva / Math.max(18, vaham, vahaj), -1, 1) * 17,
        Y = Math.sin((d * Math.PI) / 180) * 88,
        good = ok(),
        p = Math.round(clamp(36 + mod('trade') * 2.5 + mod('talk') * 0.5 - n.lvl * 5 - (n.hot.sml || 0) * 14, 5, 92)),
        dno = thr() <= 0.5;
      // seznam zůstane odrolovaný a pod myší zůstane totéž; miska vah se přitom doopravdy zhoupne
      prekresli(
        e,
        `<div class="col pp"><h3><span>Ty</span><span class="tpn" ${TT('Tvoje peníze', berou ? 'Tolik rublů máš u sebe, než si plácnete.' : 'Máš je u sebe, ale tady rubly nikdo nevezme.')}>${ic('coin')}${Math.floor(S.rub)} ₽</span><span>${Math.round(kg())}/${maxKg()} kg</span></h3><div class="gr scr">${list(A, my, 'a')}</div></div>
      <div class="mid col dk" style="display:flex;flex-direction:column;align-items:center;gap:8px"><div style="display:flex;gap:10px;align-items:center;width:100%">${por(n.por, true, 'pr')}<div class="sp pp" style="flex:1;min-height:0;margin:0;padding:8px 10px;font-size:15px">${msg}</div></div><svg viewBox="0 0 250 150" style="width:100%;max-width:250px"><g fill="#b08d3a" stroke="#3a2a0c" stroke-width="2"><path d="M121 40h8v84h-8z"/><path d="M85 124h80l8 14H77z"/><circle cx="125" cy="38" r="9"/><g style="transform:rotate(${-d}deg);transform-origin:125px 38px;transition:transform .45s cubic-bezier(.3,1.6,.5,1)"><path d="M35 34h180v7H35z"/><path d="M123 20h4v18h-4z"/></g>${[
        [37, Y, my.size],
        [213, -Y, his.size]
      ]
        .map(
          ([x, y, c]) =>
            `<g style="transform:translate(${x}px,${40 + y}px);transition:transform .45s cubic-bezier(.3,1.6,.5,1)"><path d="M0 0L-26 42M0 0L26 42" fill="none"/><path d="M-32 42h64q-6 15-32 15t-32-15z"/>${c ? '<circle cx="0" cy="36" r="8" fill="#7a5a24"/>' : ''}</g>`
        )
        .join('')}</g><path d="M125 12l-6 -9h12z" fill="${good ? '#9fd05a' : '#d8542e'}"/></svg>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%"><div class="pan">${pan(A, my, 'x')}${mince(rub)}</div><div class="pan">${pan(B, his, 'y')}${mince(-rub)}</div></div><button class="bt ${good ? 'g' : 'r'}" data-d="ok" style="width:100%" ${my.size || his.size ? '' : 'disabled'}>${ic('hand')}${good ? 'Plácnout si' : 'Nabídnout'}</button><button class="bt" data-d="dorovnat" style="width:100%" ${his.size && !good && volne().length ? '' : 'disabled'} data-tip="Dorovnat|Přidá z batohu cennost nebo materiál, na kterém nejmíň proděláš. Zamčené a svěřené věci nechá být.">${ic('scales')}Dorovnat</button>${rubly()}<button class="bt" data-d="hagg" style="width:100%" ${his.size && !dno && (!good || rub > 0) ? '' : 'disabled'} data-tip="Smlouvat|${dno ? 'Níž už nepůjde.' : 'Když to vyjde, chce za svoje věci míň. Když ne, chce víc. Od čtvrtého pokusu za den se může urazit a odejít.'}">${ic('conv')}Smlouvat ${dno ? '' : pct(p)}</button>${
        zeSver().length
          ? `<div class="kpr" style="margin:0;color:var(--zle)" data-tip="Svěřený náklad|Máš ho dovézt. Když ho dáš z ruky, zakázka nevyjde a zaplatíš pokutu.">ze zásilky dáváš<br>${zeSver().join(', ')}</div>`
          : '<div class="kpr" style="margin:0">klik: jeden kus<br>Shift + klik: všechny</div>'
      }</div>
      <div class="col pp"><h3><span>${jmeno(n)}</span>${berou ? `<span class="tpn" ${TT(n.f ? 'Její peníze' : 'Jeho peníze', 'Víc ti zaplatit nemůže.')}>${ic('coin')}${Math.floor(n.rub || 0)} ₽</span>` : ''}${n.known ? `<span>${TRAIT[n.trait][0]}</span>` : ''}</h3><div class="gr scr">${list(B, his, 'b')}</div></div>`
      );
      (e as any)._p = p;
      // Pravá cena: kolik za kus dá zrovna tenhle člověk
      if (um('obcCena'))
        e.querySelectorAll<HTMLElement>('.it[data-k]').forEach(q => {
          const k = q.dataset.k!,
            mine = k[0] === 'a' || k[0] === 'x',
            s = (mine ? A : B)[+k.slice(1)];
          if (!s) return;
          // o kolik se částka pohne dalším klikem: ještě nepřidaný kus ji zvedne, položený ji vezme s sebou
          const ma = (mine ? my : his).get(s) || 0,
            w1 = k[0] === 'a' || k[0] === 'b' ? krok(s, mine, ma, ma + 1) : krok(s, mine, ma - 1, ma),
            r = w1 / Math.max(0.5, val({ ...s, n: 1 }));
          q.append(el(`<i class="hdn ${r > 1.08 ? 'up' : r < 0.8 ? 'dn' : ''}">${w1 < 10 ? w1.toFixed(1).replace('.', ',') : Math.round(w1)}</i>`));
        });
    };
    /** Kolik rublů dělá celá hromádka, na kterou hráč ukazuje; čte si to vysvětlivka. */
    this.cenaTu = k => {
      const mine = 'ax'.includes(k[0]),
        s = (mine ? A : B)[+k.slice(1)],
        ma = (s && (mine ? my : his).get(s)) || 0;
      return s ? krok(s, mine, 'ab'.includes(k[0]) ? ma : 0, 'ab'.includes(k[0]) ? s.n : ma) : 0;
    };
    // pravé tlačítko dělá totéž co klik; když ho hráč drží, kusy jedou samy
    drz(e, ev => {
      const k = ((ev.target as HTMLElement).closest('.it[data-k]') as HTMLElement)?.dataset.k,
        L = k && ('ax'.includes(k[0]) ? A : B),
        s = L && L[+k!.slice(1)];
      if (!s) return null;
      if (k![0] === 'a' && jeZam(s)) return () => (this.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1), 0);
      const M = 'ax'.includes(k![0]) ? my : his,
        tam = 'ab'.includes(k![0]);
      this.tip?.hide();
      return n => {
        const ma = M.get(s) || 0,
          m = Math.min(n, tam ? s.n - ma : ma);
        if (m < 1) return 0;
        if (tam || ma > m) M.set(s, ma + (tam ? m : -m));
        else M.delete(s);
        audio.sfx('scale', { vol: 0.4 });
        draw();
        return m;
      };
    });
    e.addEventListener('contextmenu', ev => ev.preventDefault());
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const t = ev.target as HTMLElement,
        x = t.closest('.it[data-k]') as HTMLElement;
      if (x) {
        const k = x.dataset.k!,
          L = k[0] === 'a' || k[0] === 'x' ? A : B,
          M = L === A ? my : his,
          s = L[+k.slice(1)],
          add1 = k[0] === 'a' || k[0] === 'b';
        if (!s) return;
        if (k[0] === 'a' && jeZam(s)) return this.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1);
        const step = ev.shiftKey ? s.n : 1,
          c = clamp((M.get(s) || 0) + (add1 ? step : -step), 0, s.n);
        if (c) M.set(s, c);
        else M.delete(s);
        audio.sfx('scale', { vol: 0.5 });
        return draw();
      }
      const d = t.closest('[data-d]') as HTMLButtonElement;
      if (!d || d.disabled) return;
      if (d.dataset.d === 'rub') {
        volby.rub = volby.rub === 0 ? 1 : 0;
        pis();
        audio.sfx('mince', { vol: 0.5 });
        return draw();
      }
      if (d.dataset.d === 'dorovnat') {
        dorovnej();
        if (!ok()) this.toast('Cennosti a materiál na to nestačí', 'scales', -1);
        audio.sfx('scale', { vol: 0.5 });
        return draw();
      }
      if (d.dataset.d === 'ok') {
        if (!ok()) {
          msg = say('obchod_ne', n.f);
          audio.sfx('locked', { vol: 0.5 });
          n.mood -= 0.3;
          return draw();
        }
        // s kým se obchoduje, toho si hra pamatuje i s tím, co dnes prodal a kolik mu zbylo
        if (n.c) uloz(n.c);
        const [dam, vezmu] = ciste(),
          { proti } = ucet(),
          gift = !vezmu.size && rub >= 0,
          cheat = n.trait === 'lhar' && vezmu.size && R.ch(0.22);
        let bad = '';
        for (const [s, c] of dam) doUctu(n, { ...s, n: c }, true, proti);
        for (const [s, c] of vezmu) doUctu(n, { ...s, n: c }, false, proti);
        for (const [s, c] of dam) {
          const y = take(S.inv, s, c);
          if (y) add(n.goods, y);
        }
        for (const [s, c] of vezmu) {
          const y = take(n.goods, s, c);
          if (!y) continue;
          if (cheat && !bad && !it(y).slot) {
            bad = it(y).cs;
            add(S.inv, mk('noviny', 1));
          } else add(S.inv, y);
        }
        kapsa(-rub);
        n.rub = (n.rub || 0) + rub;
        if (rub) audio.sfx('mince');
        my.clear();
        his.clear();
        // dobrý obchod cenu nikdy nezvedne
        n.thr = Math.min(n.thr, Math.max(-0.2, n.thr - 0.02));
        n.mood += gift ? 1.5 : 0.4;
        msg = gift ? say('dik', n.f) : say('obchod_ok', n.f);
        stat('obchody');
        // zkušenost jednou za člověka a den
        if (!n.hot.xp) G.xp(6);
        n.hot.xp = 1;
        audio.sfx('trade');
        if (bad) setTimeout(() => this.toast(`${bad} byly noviny. Podvedl tě!`, 'threat', -1), 700);
        this.hud();
        G.save();
        return draw();
      }
      const win = R() * 100 < (e as any)._p;
      if (n.c) uloz(n.c);
      // kolikrát se dnes smlouvalo, si pamatuje člověk, ne okno
      n.hot.sml = (n.hot.sml || 0) + 1;
      if (win) {
        n.thr -= 0.1;
        msg = say('smlouva', n.f);
        audio.sfx('scale');
      } else {
        n.thr += 0.05;
        n.mood -= 0.5;
        msg = say('urazka', n.f);
        audio.sfx('locked', { vol: 0.5 });
        if (n.hot.sml >= 4) {
          n.left = true;
          this.close();
          if (dluznik.zrus(n.dluzi)) this.toast('Dlužník odešel i s dluhem', 'coin', -1);
          n.dluzi = undefined;
          this.toast(`${jmeno(n)} ${n.f ? 'se urazila a odešla' : 'se urazil a odešel'}`, 'end', -1);
          G.c.met[n.id] = 1;
          u.st = 'mrtvy';
          G.units.splice(G.units.indexOf(u), 1);
          u.dispose();
          G.save();
          return;
        }
      }
      draw();
    });
    draw();
  }
  // ——— mapy ———
  wmPick?: (id: string) => void;
  /** Vyjede se hned: na otevřené mapě a po ní. */ wmJed?: (c: Cesta) => void;
  vyjed(c: Cesta) {
    this.map('zeme', c.kam);
    this.wmJed?.(c);
  }
  /** Nádraží: vlastní stroje, jak přijít k dalším, odjezdy a celá trať. `co` = který stroj má být vybraný. */
  nadrazi(nastoupit = false, co?: string) {
    nadraziOkno(this as any, nastoupit, co);
  }
  /** Malá stanice na trati: kam odsud jedou vlaky. */
  jizdenky() {
    jizdenkyOkno(this as any);
  }
  /** Nový domov; kam = místo, o kterém se zrovna mluví, byt = ten, ve kterém hráč stojí. */
  novyDomov(kam?: string, byt?: City['base']) {
    novyDomovOkno(this as any, kam, byt);
  }
  /** Která polovina mapy se otevře klávesou: ta, na kterou se hráč díval naposled. */
  private pul: 'mesto' | 'zeme' = 'zeme';
  /** Mapa Svazu nebo plán města; `rd` = rovnou i s přijímačem, `vuz` = čím se má jet. */
  map(tab: 'mesto' | 'zeme' = this.pul, cil?: string, rd?: { prvni: boolean }, vuz?: string) {
    const G = this.G,
      /** vlak nemá město: z něj se kouká jen na Svaz */ vlak = naVlaku();
    if (G.mode === 'konec' || G.mode === 'boj') return;
    if (vlak) tab = 'zeme';
    this.close();
    this.cur = 'map';
    G.mode = 'okno';
    audio.scene('map');
    this.wn.className = 'on dim';
    this.wn.onclick = null;
    const zal = (k: string, i: string, t: string) => `<button class="tb ${tab === k ? 'on' : ''}" data-m="${k}">${ic(i)}${t}</button>`,
      e = el(
        `<div class="mp"><div class="hst"></div><h2 class="ttl"></h2><div class="tabs mpt">${zal('zeme', 'map', 'Svaz')}${vlak ? '' : zal('mesto', 'tower', 'Město')}${dole() ? zal('podz', 'podzemi', 'Podzemí') : ''}${
          tab === 'zeme'
            ? `<button class="tb" data-w ${TT('Celý Svaz', 'Dalším klikem se vrátíš tam, kde jsi.')}>${ic('rozhled')}</button>`
            : `<button class="tb ${volby.zive ? 'on' : ''}" data-zive ${TT('Naživo', 'Skutečné město shora, jak zrovna vypadá. Dalším klikem se vrátí kresba.', [], 'V')}>${ic('foto')}Naživo</button>`
        }</div><button class="ib x">${ic('x')}</button></div>`
      ),
      hst = e.querySelector('.hst') as HTMLElement,
      ttl = e.querySelector('.ttl') as HTMLElement;
    this.wn.append(e);
    e.addEventListener('click', ev => {
      const t = ev.target as HTMLElement;
      ev.stopPropagation();
      if (t.closest('.x')) {
        audio.sfx('close');
        return this.close();
      }
      // Svaz podruhé = celá země, ať je na ní otevřené cokoliv
      if (t.closest('[data-w]') || (tab === 'zeme' && t.closest('[data-m="zeme"]'))) {
        const w = this.wm;
        audio.sfx('paper', { vol: 0.5 });
        if (w) w.far ? w.focus(obecM(S.city), 1100) : w.whole(1100);
        return;
      }
      if (t.closest('[data-zive]')) return this.prepniZive();
      const m = t.closest('[data-m]') as HTMLElement;
      if (m?.dataset.m === 'podz') return void planPodz(this as any);
      if (m && m.dataset.m !== tab) {
        audio.sfx('paper');
        this.map((this.pul = m.dataset.m as any));
      }
    });
    if (tab === 'zeme') {
      this.mapaS = mapaSvazu(this as any, e, hst, ttl, cil, rd, vuz);
      return;
    }
    const m = Object.values(G.c.houses).filter(h => h.mine).length;
    ttl.innerHTML = `${misto(G.c.id)!.cs.toUpperCase()}<small>${
      G.city.vyst ? `světla krajů ${kolikSviti()}/${G.city.vyst.pav.length}` : `tvoje vchody ${m}/${G.city.entries.length} · okna ${G.windows()}`
    }</small>`;
    const P = this.cityMap(hst),
      zive = (on: boolean) => {
        volby.zive = on ? 1 : 0;
        P.zive(on);
        e.querySelector('[data-zive]')!.classList.toggle('on', on);
      };
    this.po = () => P.konec();
    this.prepniZive = () => {
      audio.sfx('foto', { vol: 0.5 });
      zive(!volby.zive);
      pis();
    };
    this.klav = k => k === 'v' && (this.prepniZive(), true);
    if (volby.zive) zive(true);
  }
  private prepniZive = () => {};
  mapaPlan() {
    this.map('mesto');
  }
  /** Mapa Svazu nad jedním krajem. */
  mapaKraj(k: string) {
    this.map('zeme');
    const w = this.wm;
    setTimeout(() => this.wm === w && w?.focus(HLAVNI[k], 900), 60);
  }
  /** Situace přímo ve hře: jedna věta, pár voleb, kostka. */
  async situace(v: { s: Pick<Sit, 'id' | 'kde' | 't' | 'ic' | 'o'> & Vjev; k: Kdo; probehla?: () => void }, kde: Kde) {
    const G = this.G;
    if (G.mode === 'konec' || G.mode === 'boj') return;
    this.odsun('event');
    this.close();
    this.bn.innerHTML = '';
    this.cur = 'event';
    G.mode = 'okno';
    this.wn.className = 'on dim';
    this.wn.onclick = null;
    const r = await prihoda(this as any, this.wn, v, kde, b => ohlasStret(b, kde === 'hlas' ? undefined : v.k.u));
    if (this.cur === 'event') this.close();
    // co si hráč řekl, to přijde hned; zprávy, které čekají, až po tom
    if (r.po) r.po();
    this.dalsi();
    const u = v.k.u;
    // u hlasu se bije s těmi, kdo přišli, ne s tím, kdo volal
    if (u && ((v.k as any).pryc || (r.boj && kde !== 'hlas'))) {
      if (r.boj && G.units.includes(u)) {
        zacniStret(G, u);
        G.save();
        return;
      }
      if (u.npc) u.npc.gone = u.npc.left = true;
      G.c.met[u.id] = 1;
      G.zmizi(u);
    }
    G.save();
    if (r.boj) zacniStret(G);
  }
  /** Nástěnka u vchodu: tři lístky, každý den nové. */
  board() {
    const G = this.G,
      e = this.win('board', '<div class="brd"></div>').firstElementChild as HTMLElement;
    audio.sfx('paper');
    // lístky vzaté teď, dokud je nástěnka otevřená
    const vzate = new Set<string>();
    /** Lístek: co, kde, za co. Vzatý jde vrátit, hotový odevzdat. */
    const listek = (j: Job, i: number, plno: boolean) => {
        const h = Math.min(j.n, G.jobHave(j)),
          ok = h >= j.n && (j.on || j.k === 'sezen'),
          kde = j.key ? (j.h >= j.n ? 'hotovo' : adresa(G, j.key, false)) : `${h} / ${j.n}${h < j.n && zamceno(j) ? `, zamčené ${zamceno(j)}` : ''}`;
        return `<div class="slip pp" data-tip="${tipJob(G, j).split('|').slice(0, 3).join('|')}" style="transform:rotate(${[-1.4, 0.8, -0.5][i % 3]}deg)"><i class="pin"></i><div class="sp1">${j.k === 'sezen' ? `<div class="it">${im(j.i)}</div>` : j.k === 'zabij' ? por(FOES[j.i].por, true) : `<div class="key">${ic(j.k === 'oprav' ? 'oprava' : j.k === 'parta' ? 'swords' : 'search')}</div>`}</div><h3>${G.jobName(j)}</h3><div class="mono">${kde}</div><div class="rw">${j.r.map((s, q) => itm(s, q, 's')).join('')}${j.rub ? `<b class="rb">${j.rub} ₽</b>` : ''}</div>${j.od ? `<div class="od">${j.mal ? ic('up') : ''}${j.od}</div>` : ''}${j.k === 'parta' && !ok ? `<div class="doD">odtáhnou po dni ${j.do}</div>` : `<button class="bt ${ok ? 'g' : ''}" data-j="${j.id}" ${!ok && !j.on && plno ? 'disabled ' + TT('Máš jich dost', 'Čtyři lístky najednou stačí. Nejdřív některý dodělej nebo vrať.') : j.on && !ok ? TT('Vrátit lístek', 'Úkol pustíš a vezme si ho někdo jiný.') : ''}>${ok ? ic('check') + 'Odevzdat' : j.on ? ic('undo') + 'Vrátit lístek' : ic('hand') + 'Vzít'}</button>`}</div>`;
      },
      nad = (t: string, s = '') =>
        `<h2 style="text-align:center;font-size:${s ? 20 : 26}px;color:var(--zar2);margin:${s ? '10px 0 8px' : '0 0 12px'}">${t}${s ? ` <small style="font:15px 'PT Mono';color:var(--t3)">${s}</small>` : ''}</h2>`;
    const draw = () => {
      const L = G.jobs2(),
        // čerstvě vzatý lístek zůstane, kde visel: další by jinak podjel pod myš
        nove = L.filter(j => !j.on || vzate.has(j.id)),
        moje = L.filter(j => j.on && !vzate.has(j.id)),
        plno = G.mamListku() >= 4;
      prekresli(
        e,
        `${nad('NÁSTĚNKA')}<div class="mono bab">Odměny hlídá bába z přízemí.</div><div class="slips">${nove.map((j, i) => listek(j, i, plno)).join('') || '<div class="mono">Všechno pryč. Ráno přibudou nové.</div>'}</div>${
          moje.length
            ? nad('VZAL' + (S.zena ? 'A' : '') + ' SIS', plno ? 'víc jich neuneseš' : `můžeš vzít ještě ${4 - G.mamListku()}`) +
              `<div class="slips moje">${moje.map((j, i) => listek(j, i + 1, plno)).join('')}</div>`
            : ''
        }`
      );
    };
    draw();
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const b = (ev.target as HTMLElement).closest('[data-j]') as HTMLButtonElement;
      if (!b || b.disabled) return;
      const j = G.jobs2().find(x => x.id === b.dataset.j);
      if (!j) return draw(); // přes noc přibyly nové lístky
      if (G.jobHave(j) < j.n || (!j.on && j.k !== 'sezen')) {
        if (j.on) G.jobDrop(j);
        else {
          G.jobTake(j);
          vzate.add(j.id);
        }
      } else {
        const g = G.jobDone(j);
        if (g.length) this.toast('Odměna: ' + g.map(s => (s.n > 1 ? s.n + '× ' : '') + it(s).cs).join(', '), 'gift', 2);
      }
      if (this.cur === 'board') draw();
    });
  }
  private cityMap(host: HTMLElement) {
    return cityPlan(host, this.G, this.drawPlan(6), this.tip, k => halaOkno(this as any, k));
  }
  /** @param o noc = kolik prvních řádků vypráví o noci, dni = za kolik dní se zprávy nasbíraly */
  news(L: string[], t: string, o: { noc?: number; dni?: number } = {}) {
    // co ráno přišlo, najde hráč později v zápisníku
    (S.zpravy ||= []).push([dayN(), t, [...L.slice(0, o.noc || 0), ...srovnej(L.slice(o.noc || 0))].slice(0, 16)]);
    if (S.zpravy.length > 16) S.zpravy.shift();
    if (this.G.mode === 'boj') return;
    const e = this.win(
      'news',
      `${novinyHtml(L, t, { ...o, veta: vetaDne(this.G) })}<button class="bt" data-dal style="margin:12px auto 0;min-width:160px">${this.G.sleeping ? 'Vstávat' : 'Dál'}</button>`
    );
    audio.sfx('paper');
    e.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('[data-dal],[data-moc]') as HTMLElement;
      if (!b) return;
      ev.stopPropagation();
      audio.sfx('click');
      this.close();
      if (b.dataset.moc != null) this.cmd('moc');
    });
  }
  /** `tady` = novější hra leží v záloze tohohle prohlížeče, ne na jiném zařízení. */
  newer(s: Save, yes: () => void, no: () => void, tady = false) {
    const d = Math.floor(s.t / 1440) + 1,
      e = this.win(
        'news',
        `<div class="pp" style="padding:20px 24px;max-width:440px;text-align:center"><h2 style="color:var(--t1);text-shadow:none;font-size:24px;margin-bottom:10px">NOVĚJŠÍ HRA</h2><p class="mono" style="margin:0;font-size:17px">${tady ? 'V záloze máš' : 'Na jiném zařízení máš'} den ${d}.</p></div><div style="display:flex;gap:8px;margin-top:12px"><button class="bt g" data-w="1" style="flex:1">${ic('bulb')}Pokračovat dnem ${d}</button><button class="bt" data-w="0">Zůstat tady</button></div>`,
        {}
      );
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const b = (ev.target as HTMLElement).closest('[data-w]') as HTMLElement;
      if (!b) return;
      audio.sfx('click');
      this.close();
      b.dataset.w === '1' ? yes() : no();
    });
  }
  captured(k: string, again = false, rec = '', potom?: () => void) {
    const G = this.G,
      [b, s] = k.split('/').map(Number),
      B = G.city.blds[b],
      H = G.haldyU(b, s),
      /** Které platí tady a kolik domů ho už má, ať se to nemusí pamatovat. */
      uz = (id: string) => {
        const n = Object.entries(G.c.houses).filter(([q, h]) => q !== k && h.my === id).length,
          ted = id === G.c.houses[k]?.my;
        return ted || n ? `<small class="uzp">${ted ? 'platí tu teď' : `máš v ${n === 1 ? 'jednom domě' : n + ' domech'}`}</small>` : '';
      },
      LZ = H.length ? `Teď smíš stavět i tady: ${H.map(h => LOZ_CS[h.k].toLowerCase()).join(', ')}.<br>` : '';
    const e = this.win(
      'captured',
      `<h2 style="text-align:center;font-size:28px;color:var(--zar2)">${again ? 'NOVÉ PRAVIDLO' : 'VCHOD JE TVŮJ'}</h2>${rec ? `<p style="text-align:center;margin:8px 0 2px;font:italic 19px 'PT Sans Narrow';color:#a9d2ff">„${rec}“</p>` : ''}<div class="mono" style="text-align:center;margin:6px 0 14px">${again ? '' : LZ}Dům ${B.no}, vchod ${s + 1}. Co tu bude platit? Pomáhá v tomhle městě a na cestě odsud.</div><div class="pk" style="width:min(680px,calc(var(--vw)*92))">${MYRULES.map(
        r =>
          `<button class="pp ${r.id === G.c.houses[k]?.my ? 'plati' : ''}" data-r="${r.id}" style="padding:12px 8px"><span style="color:var(--zle)">${ic(r.ic).replace('class="i"', 'class="i" style="font-size:46px"')}</span>${r.cs}<small>${pravidloT(G.c.houses[k] || {}, r, G.c).join('<br>')}</small>${uz(r.id)}</button>`
      ).join('')}</div>`,
      { x: again }
    );
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const x = (ev.target as HTMLElement).closest('[data-r]') as HTMLElement;
      if (!x) return;
      G.myRule(k, x.dataset.r!);
      audio.sfx('clank');
      this.close();
      if (!again) this.banner('Teď tu platí tvoje', 'Rozsviť tu další okna');
      potom?.();
    });
  }
  dead() {
    if (S.tvrdy) konecOkno(this as any);
    else prohraOkno(this as any);
  }
  menu() {
    menuOkno(this as any);
  }
}
export { spend, val, cityS, save, has, wait };
