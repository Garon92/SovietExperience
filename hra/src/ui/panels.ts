// Velká okna: batoh a postava, domov, rozhovor, obchod na vahách, mapa, nová úroveň, ranní zprávy.
import { volnyByt } from './kam';
import { domuPak } from '../game/misto';
import { jedlici, proLidi } from '../game/domov';
import { LOZ_CS } from '../data/vyroba';
import { novinka } from './noviny';
import { coDa } from '../game/vynosy';
import { kmM } from '../game/doprava';
import { maDomov } from '../game/svet';
import { casOkno } from './cas';
import { HORI, hori, jeTreba, kdeCs, NADRZ, paliva, proud, tady } from '../game/stanice';
import { adresa, tipJob } from '../game/adresa';
import type { Job } from '../core/state';
import { mn } from '../core/rod';
import type { Hra } from '../game/base';
import type { Unit } from '../game/units';
import { S, St, it, add, take, has, spend, kg, maxKg, maxHp, mod, val, dayN, save, stat, mk, clamp, cityS, um, jeZam, nosit } from '../core/state';
import { DRUHY_NAJEZDU, Forma } from '../data/najezdy';
import { halaOkno, vyzkumOkno } from './tovarna';
import { halaJde } from '../game/tovarna';
import { T as TT } from './rozhovor';
import { ITEMS, Slot, Cat } from '../data/items';
import { ATTR, Attr, MOD, PERKS, STATIONS, MYRULES, TRAIT } from '../data/rules';
import { dni, el, ic, im, itm, por, pct, zamek, prazdno, coChybi } from './kit';
import { audio } from '../audio/audio';
import { R } from '../core/rng';
import { worth, say, jmeno } from '../game/people';
import { WorldMap } from '../map/worldmap';
import { wait } from '../game/units';
import type { Npc } from '../game/people';
import { Kdo } from '../game/rezie';
import type { Sit, Kde } from '../data/situace';
import { prihoda } from './prihoda';
import { rozhovor } from './rozhovor';
import { lideTab } from './lidi';
import { zapisnikOkno } from './zapisnik';
import { oknoDilna } from './dilna';
import { trh, TrhTab } from './trh';
import { mapaSvazu } from './mapa';
import { garaz } from './garaz';
import { misto, obecM } from '../data/mista';
import type { Tip } from './tip';
import { cityPlan } from './cityplan';
import { HLAVNI } from '../data/moc';
import type { Save } from '../core/state';
import { FOES } from '../data/rules';
import { prohraOkno, konecOkno } from './vchod';
import { batohOkno } from './batoh';
import { menuOkno } from './menu';
const CATS: [Cat | 'vse', string, string][] = [
  ['vse', 'bag', 'Vše'],
  ['jidlo', 'food', 'Jídlo'],
  ['leky', 'pills', 'Léky'],
  ['zbran', 'swords', 'Zbraně'],
  ['odev', 'body', 'Oděv'],
  ['nastroj', 'wrench', 'Nářadí'],
  ['material', 'gears', 'Materiál'],
  ['cennost', 'matr', 'Cennosti']
];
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
const cOrd = (s: St) =>
  CATS.findIndex(c => c[0] === it(s).cat || (it(s).cat === 'naboje' && c[0] === 'zbran')) * 1000 - (s.q || 0) * 100 - it(s).q * 10;
const plus = (v: number) => (v > 0 ? '+' : '−') + Math.abs(Math.round(v * 10) / 10);
export class Panels {
  bn!: HTMLElement;
  /** S kým hráč zrovna mluví a s kým obchoduje; čtou to vysvětlivky. */
  kdo: Npc | null = null;
  kup: Npc | null = null;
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
  /** co udělat, až se okno zavře, a krok zpátky uvnitř okna */ po: (() => void) | null = null;
  zpet: (() => boolean) | null = null;
  /** Hráč odchází jinam: okna, která patří k místu, se zavřou. */
  vyklid() {
    if (this.cur && !['event', 'news', 'captured', 'level', 'siren', 'rules', 'uvod', 'dead', 'menu'].includes(this.cur)) this.close();
  }
  /** Obrazovku prohry zavře jen její tlačítko (prohra = true), jinak by hra zůstala stát bez okna. */
  close(prohra?: true) {
    if (this.cur === 'dead' && prohra !== true) return;
    const was = this.cur,
      po = this.po;
    this.cur = '';
    this.po = this.zpet = null;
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
      if (['trade', 'map', 'talk', 'trh', 'auta'].includes(was)) G.music();
    }
    this.hud();
  }
  /** Okno otevřené z jiného okna: Esc a kulaté tlačítko vlevo nahoře vrátí o krok zpátky, křížek zavře všechno. */
  zpatky(kam: string, f: () => void) {
    const w = this.wn.querySelector('.w');
    if (!w) return;
    const jdi = () => {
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
  /** Okno, které přišlo uprostřed příhody nebo prohry: počká, až skončí. */
  private ceka: { k: string; e: HTMLElement } | null = null;
  dalsi() {
    const c = this.ceka;
    this.ceka = null;
    if (!c || this.cur || this.G.mode !== 'volno') return;
    this.cur = c.k;
    this.G.mode = 'okno';
    this.wn.className = 'on dim';
    this.wn.append(c.e);
    this.wn.onclick = c.e.querySelector('.x') ? ev => void (ev.target === this.wn && this.close()) : null;
  }
  /** Velké okno: zastaví svět, zavře se křížkem, klepnutím vedle nebo Esc. */
  win(k: string, html: string, o: { x?: boolean; cls?: string } = {}) {
    const G = this.G,
      prohra = this.cur === 'dead',
      pozdeji = (prohra || this.cur === 'event') && ['news', 'captured', 'level', 'siren', 'rules', 'uvod'].includes(k);
    if (!pozdeji && !prohra) {
      this.close();
      this.bn.innerHTML = '';
      this.cur = k;
      if (G?.mode === 'volno') G.mode = 'okno';
      this.wn.className = 'on dim';
    }
    const e = el(`<div class="w pl ${o.cls || ''}">${o.x === false ? '' : `<button class="ib x">${ic('x')}</button>`}<div class="in"></div></div>`);
    (e.querySelector('.in') as HTMLElement).innerHTML = html;
    if (pozdeji) this.ceka = { k, e };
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
  cost(c: [string, number][]) {
    return `<div class="cst">${c
      .map(([i, n]) => {
        const h = this.G.count(i);
        return `<span class="c1 ${h >= n ? '' : 'no'}" ${TT(ITEMS[i].cs, h >= n ? '' : 'Kde to sehnat, řekne zápisník.', [
          ['třeba', n],
          ['máš', h]
        ])}>${im(i)}${h}/${n}</span>`;
      })
      .join('')}</div>`;
  }
  // ——— batoh a postava ———
  /** Batoh; `auto` = které auto má být vedle něj. */
  bag(auto?: string) {
    batohOkno(this as any, auto);
  }
  equip(s: St, from: St[]) {
    const d = it(s);
    let q = d.slot!;
    if (q === 'zbran') q = !S.eq.zbran ? 'zbran' : !S.eq.zbran2 ? 'zbran2' : S.hold;
    const old = S.eq[q];
    take(from, s);
    S.eq[q] = s;
    s.n = 1;
    if (old) add(S.inv, old);
    this.G.dress();
    this.G.look2();
  }
  // ——— domov ———
  dilna(zal: 'vyrob' | 'vybava' = 'vyrob', s?: St, kde?: string, co?: string) {
    oknoDilna(this as any, zal, s, kde as any, co);
  }
  /** @param kdo koho v záložce Lidé rovnou ukázat */
  base(tab = 'stavba', kdo?: string) {
    const G = this.G,
      home = G.isHome(),
      c = G.c,
      dom = maDomov(c);
    const e = this.win('base', `<div class="bs ${dom ? 'pev' : ''}"></div>`).firstElementChild as HTMLElement,
      draw = () => {
        const w = G.windows(),
          // lidé jedí jen ze skladu
          foodN = proLidi().reduce((a, s) => a + s.n, 0),
          ji = jedlici(c).length;
        let b = '';
        if (!dom && tab !== 'lide') b = this.bezDomova();
        else if (tab === 'stavba')
          b = `<div class="gd scr">${STATIONS.map(s => {
            const l = c.stations[s.id] || 0,
              k = G.cenaStanice(s.id),
              po = !l && !!G.zaklad(s.id),
              tu = l && tady(G, s.id),
              kde = l ? kdeCs(G, s.id) : '',
              sem = home && l && !tu,
              ne = !home
                ? 'Stavět jde jen doma.'
                : l && !tu
                  ? 'Vylepšit jde jen na místě. Stojí: ' + kde + '.'
                  : k && !G.can(k)
                    ? coChybi(i => G.count(i), k)
                    : '';
            return `<div class="cd pp"><h3>${ic(s.ic)}${s.cs}<span class="lv">${[1, 2, 3].map(i => `<i class="${l >= i ? 'f' : ''}"></i>`).join('')}</span></h3><p>${k ? (l ? 'Dál: ' : '') + s.fx[l] : s.fx[2]}</p>${po ? `<p class="kdes tu">${ic('check')}v bytě už stojí, stačí ho spravit</p>` : ''}${
              l ? `<p class="kdes ${tu ? 'tu' : ''}">${ic(tu ? 'check' : 'dest')}${tu ? 'stojí tady' : kde}</p>` : ''
            }${this.stavStanice(s.id, l)}${k ? this.cost(k) : ''}<div class="ac3">${
              k
                ? `<button class="bt ${ne ? '' : 'g'}" data-b="${s.id}" ${ne ? 'disabled ' + TT(l ? 'Vylepšit' : 'Postavit', ne) : ''}>${ic('hammer')}${l ? 'Vylepšit' : po ? 'Zprovoznit' : 'Postavit'}</button>`
                : ''
            }${sem ? `<button class="bt" data-pre="${s.id}" ${TT('Přestěhovat sem', 'Hodina práce, neztratí se nic.', [['teď stojí', kde]])}>${ic('hand')}Přestěhovat sem</button>` : ''}</div></div>`;
          }).join(
            ''
          )}<div class="cd pp"><h3>${ic('window')}Další byt</h3><p>+2 postele, +1 okno</p>${this.cost(G.flatCost())}<div class="ac3"><button class="bt" data-byt="1" ${TT('Další byt', 'Dojdeš k nejbližšímu volnému bytu. Vevnitř klikni na žárovku.')}>${ic('door')}K volnému bytu</button></div></div></div>`;
        else if (tab === 'lide') b = '<div class="tabh"></div>';
        else {
          const H = Object.entries(c.houses).filter(h => h[1].mine);
          b = `<div class="gd scr" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${
            H.map(([k, h]) => {
              const [bi, s] = k.split('/').map(Number),
                B = G.city.blds[bi],
                r = MYRULES.find(x => x.id === h.my);
              return `<div class="cd pp" style="min-height:0"><h3>${ic('flag')}Dům ${B.no}, vchod ${s + 1}</h3><p>${
                r
                  ? `Pravidlo: ${r.cs}<br><small>${Object.entries(r.m)
                      .map(([m, v]) => MOD[m as keyof typeof MOD][0].toLowerCase() + ' ' + plus(v!))
                      .join(', ')}</small>`
                  : 'Bez pravidla'
              }${coDa(B.kind) ? `<br><small>dává: ${coDa(B.kind)}</small>` : ''}</p><div class="ac3"><button class="bt" data-h="${k}">${ic('rule')}Pravidlo</button><button class="bt" data-hala="${k}" ${halaJde(G as any, k) && !G.c.haly?.[k] ? 'disabled' : ''} ${TT('Hala', G.c.haly?.[k] ? 'Vyrábí ze skladu do skladu.' : 'Patra bez lidí předěláš na výrobu.', G.c.haly?.[k] ? [['pater', String(G.c.haly[k].n)]] : [], halaJde(G as any, k) && !G.c.haly?.[k] ? 'Nejde to: ' + halaJde(G as any, k) + '.' : 'Vyrábí ze skladu do skladu, bez pásů.')}>${ic('hala')}Hala${G.c.haly?.[k] ? ' ' + G.c.haly[k].n : ''}</button></div></div>`;
            }).join('') || prazdno('flag', 'Žádný vchod není tvůj', 'Nahoře v každém vchodě bydlí domovník. Když ho porazíš, vybíráš tu ty.')
          }</div>`;
        }
        const hr = G.hrozba();
        e.innerHTML = `<div style="display:flex;gap:14px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><h2>${ic('home').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} DOMOV</h2>${
          !dom
            ? ''
            : `<span class="tag" ${TT('Rozsvícená okna', 'Každý zprovozněný byt = jedno okno. Světlo přitahuje lidi i nájezdníky.')}>${ic('window')}${w}</span><span class="tag" ${TT('Volné postele', 'Tolik lidí se k tobě ještě vejde.')}>${ic('bed')}${G.beds()}</span><span class="tag" ${TT('Obrana a hrozba', hr.def < hr.atk ? 'Kdyby teď přišli, neubráníš se.' : 'Na nájezd teď stačíš.')} style="${hr.def < hr.atk ? 'color:#ff9a7a' : 'color:#b5d676'}">${ic('armor')}${hr.def} / ${hr.atk}</span><span class="tag" ${TT(
                'Jídlo ve skladu',
                ji
                  ? foodN < ji
                    ? 'Nestačí to ani na den.'
                    : 'Ráno si každý z party vezme jeden kus. Uvařené jim zvedne náladu.'
                  : 'Až tu bude někdo bydlet, bude jíst odsud.',
                ji
                  ? [
                      ['strávníků', String(ji)],
                      ['vydrží', dni(Math.floor(foodN / ji))]
                    ]
                  : []
              )} style="${ji && foodN <= ji ? 'color:#ff9a7a' : ''}">${ic('food')}${foodN}</span>${home ? '' : dom ? `<button class="bt sm" data-domu="1" ${TT('Jít domů', 'Stavět jde jen doma. Dojdeš až k sobě a okno se otevře znovu.')}>${ic('home')}Jít domů</button>` : ''}`
        }</div><div class="tabs">${[
          ['stavba', dom ? 'hammer' : 'home', dom ? 'Stavba' : 'Bydlení'],
          ['lide', 'people', 'Lidé'],
          ['domy', 'flag', 'Vchody'],
          // tyhle dvě otevřou vlastní okno, proto stojí stranou a mají šipku
          ['dilna', 'gears', 'Dílna'],
          ['vyzkum', 'vyzkum', 'Výzkum']
        ]
          .filter(t => dom || !(t[0] === 'domy' || (t[0] === 'lide' && !S.parta.length)))
          .map(
            t =>
              `<button class="tb ${tab === t[0] ? 'on' : ''} ${t[0] === 'dilna' || t[0] === 'vyzkum' ? 'tbo' : ''}" data-t="${t[0]}">${ic(t[1])}${t[2]}</button>`
          )
          .join('')}</div>${b}`;
        const sc = e.querySelector('.scr') as HTMLElement;
        if (sc && !dom) sc.style.maxHeight = 'min(calc(var(--vh)*66),560px)';
        const th = e.querySelector('.tabh') as HTMLElement;
        if (th && tab === 'lide') lideTab(this as any, th, kdo);
      };
    e.addEventListener('click', async ev => {
      ev.stopPropagation();
      const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement;
      let x = q('[data-t]');
      if (x) {
        tab = x.dataset.t!;
        audio.sfx('paper', { vol: 0.4 });
        if (tab === 'dilna' || tab === 'vyzkum') {
          if (tab === 'dilna') this.dilna();
          else vyzkumOkno(this as any);
          return this.zpatky('Domov', () => this.base());
        }
        return draw();
      }
      if ((x = q('[data-b]')) && !x.disabled) {
        const id = x.dataset.b!;
        this.close();
        if (await G.build(id)) this.toast(STATIONS.find(s => s.id === id)!.cs + ': hotovo', 'hammer', 1);
        return;
      }
      if ((x = q('[data-mapa]'))) return this.map('zeme', x.dataset.mapa);
      if (q('[data-byt]')) return volnyByt(this as any)?.f();
      if (q('[data-domu]')) {
        this.close();
        return domuPak(G as any, () => this.base(tab));
      }
      if ((x = q('[data-pre]')) && !x.disabled) {
        this.close();
        return void G.premisti(x.dataset.pre!);
      }
      if ((x = q('[data-hala]')) && !x.disabled) return halaOkno(this as any, x.dataset.hala!);
      if ((x = q('[data-h]'))) this.captured(x.dataset.h!, true);
    });
    draw();
  }
  /** Město, kde hráč nebydlí: jak se tu usadit a kde má domov. */
  bezDomova(): string {
    const G = this.G,
      L = Object.values(S.cities)
        .filter(x => x.id !== S.city && maDomov(x))
        .map(x => ({ x, km: Math.round(kmM(S.city, x.id)) }))
        .sort((a, b) => a.km - b.km),
      r = (i: string, t: string) => `<p class="kdes">${ic(i)}${t}</p>`;
    return `<div class="gd scr"><div class="cd pp"><h3>${ic('bulb')}Zabydlet se tady</h3><p>Vejdi do prázdného bytu a klikni na žárovku. Sklad a dvůr má každý domov svůj.</p>${this.cost(G.flatCost())}</div>${L.map(
      ({ x, km }) =>
        `<div class="cd pp"><h3>${ic('home')}${misto(x.id)?.cs || ''}</h3>${r('dest', km + ' km odsud')}${r('window', 'svítí oken: ' + x.own.length)}${r('people', 'bydlí tam lidí: ' + x.crew.length)}<div class="ac3"><button class="bt" data-mapa="${x.id}">${ic('map')}Ukázat na mapě</button></div></div>`
    ).join('')}</div>`;
  }
  /** Čím stanice žije: kamna topí dřevem a uhlím, generátor pálí benzín. */
  stavStanice(id: string, l: number): string {
    const G = this.G,
      x = (t: string, zle = false) => `<p class="kdes ${zle ? 'zle' : ''}">${t}</p>`;
    if (!l) return '';
    if (id === 'kamna') {
      const P = paliva(),
        h = P.reduce((a, [i, n]) => a + (HORI[i] * n) / 60, 0);
      return x(
        ic('fire') +
          (hori(G) ? 'hoří' : jeTreba(G) ? 'studená' : 'je teplo, netopí se') +
          (h ? `, palivo na ${h > 72 ? dni(Math.floor(h / 24)) : Math.round(h) + ' h'}` : ', chybí dřevo nebo uhlí'),
        !h
      );
    }
    if (id === 'generator')
      return x(ic('bolt') + (proud(G.c) > 1 ? 'běží' : 'stojí') + `, benzín ${G.count('kanystr')}, kanystr na ${NADRZ} dny`, proud(G.c) === 1);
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
  level() {
    // uprostřed jiného okna, stavění nebo nájezdu nová úroveň počká, jen se ohlásí
    if (
      (this.cur && this.cur !== 'level') ||
      (this as any).st?.on ||
      (this.G.rd && this.G.mode !== 'boj') ||
      document.body.classList.contains('kino')
    ) {
      this.toast('Úroveň ' + S.lvl, 'up', 2);
      this.lvlCeka = true;
      return;
    }
    this.lvlCeka = false;
    if (this.G.mode === 'boj' || !S.pts) return;
    if (!S.pick?.length) S.pick = this.G.offer();
    const e = this.win('level', '', { x: true }),
      hotovo = (id?: string) => {
        S.a[a!]++;
        if (id) S.perks[id] = (S.perks[id] || 0) + 1;
        S.pts--;
        S.pick = undefined;
        S.hp = Math.min(maxHp(), S.hp + 10);
        audio.sfx('level_up');
        this.close();
        this.G.save();
        if (S.pts) this.level();
      };
    let a: Attr | null = null;
    const draw = () => {
      e.innerHTML =
        `<h2 style="text-align:center;font-size:30px;color:#ffd98a;margin-bottom:14px">ÚROVEŇ ${Math.max(1, S.lvl - S.pts + 1)}</h2>${
          S.pts > 1
            ? `<div class="mono" style="position:absolute;left:16px;top:16px;opacity:.75">ještě ${mn(S.pts - 1, 'další', 'další', 'dalších')}</div>`
            : ''
        }` +
        (!a
          ? `<div class="mono" style="text-align:center;margin-bottom:10px">Vlastnost +1</div><div class="atr" style="width:min(560px,calc(var(--vw)*90))">${(Object.keys(ATTR) as Attr[]).map((k, i) => `<button class="o" data-a2="${k}"><i class="num">${i + 1}</i>${ic(ATTR[k][1])}<span>${ATTR[k][0]}<br><small>${ATTR[k][2]}</small></span><span class="p">${S.a[k]}</span></button>`).join('')}</div>`
          : `<div class="mono" style="text-align:center;margin-bottom:10px"><button class="tb" data-zp="1" ${TT('Zpátky', 'Vybrat jinou vlastnost.', [], 'Esc')} style="margin-right:12px;display:inline-flex;vertical-align:middle">${ic('zpet')}${ATTR[a][0]} +1</button>a k tomu jeden zvyk</div><div class="pk" style="width:min(640px,calc(var(--vw)*92))">${S.pick!.map(
              (id, i) => {
                const p = PERKS.find(x => x.id === id)!;
                return `<button class="pp q${p.q} pop" style="animation-delay:${i * 0.12}s" data-p="${id}"><i class="num">${i + 1}</i><span style="color:var(--q${p.q});filter:brightness(.75)">${ic(p.ic)}</span>${p.cs}${S.perks[id] ? ' ' + (S.perks[id] + 1) : ''}<small>${Object.entries(
                  p.m
                )
                  .map(([m, v]) => `${MOD[m as keyof typeof MOD][0]} ${plus(v!)}${MOD[m as keyof typeof MOD][1] === '%' ? ' %' : ''}`)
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
        a = x.dataset.a2 as Attr;
        audio.sfx('click');
        if (!S.pick!.length) return hotovo();
        S.pick!.forEach((id, i) => setTimeout(() => audio.sfx(PERKS.find(p => p.id === id)!.q >= 2 ? 'loot_rare' : 'loot', { vol: 0.6 }), i * 120));
        return draw();
      }
      if ((x = q('[data-p]')) && a) hotovo(x.dataset.p!);
    });
  }
  // ——— rozhovor ———
  talk(u: Unit) {
    if (u.npc?.hired || !u.npc?.c) return this.base('lide', u.crew?.id || u.id);
    rozhovor(this as any, u);
  }
  // ——— tržiště a autoplac ———
  trh(tab?: TrhTab) {
    trh(this as any, tab);
  }
  auta(kdo?: string) {
    garaz(this as any, kdo);
  }
  // ——— obchod: váhy ———
  trade(u: Unit) {
    const G = this.G,
      n = u.npc!,
      my = new Map<St, number>(),
      his = new Map<St, number>();
    audio.scene('trade');
    const e = this.win('trade', '<div class="trd"></div>', {}).firstElementChild as HTMLElement;
    this.kdo = this.kup = n;
    let msg = n.trait === 'lakomy' ? 'Zadarmo nic.' : 'Tak co máš?',
      tries = 0;
    const v = (m: Map<St, number>, mine: boolean) => [...m].reduce((a, [s, c]) => a + worth(n, { ...s, n: c }, mine), 0),
      thr = () => (({ lakomy: 1.12, poctivy: 1, zoufaly: 0.82, lhar: 1, blazen: 0.95, drsny: 1.06, hodny: 0.9 }) as any)[n.trait] + n.thr,
      ok = () => {
        const a = v(my, true),
          b = v(his, false);
        return b > 0 ? a >= b * thr() : a > 0;
      };
    let A: St[] = [],
      B: St[] = [];
    const list = (L: St[], M: Map<St, number>, side: string) =>
        L.map((s, i) => {
          const c = M.get(s) || 0,
            z = side === 'a' && jeZam(s);
          return s.n - c > 0 ? itm({ ...s, n: s.n - c }, side + i, z ? 'no' : '', z ? zamek(s) : '') : '';
        }).join(''),
      /** Co se nabídne samo, když má hráč dorovnat váhu: nejdřív cennosti, pak materiál. Nic zamčeného ani „nosit u sebe“. */
      volne = () =>
        A.filter(s => !jeZam(s) && !s.jm && !nosit(s.i) && ['cennost', 'material'].includes(it(s).cat) && s.n > (my.get(s) || 0)).sort(
          (a, b) => (it(a).cat === 'cennost' ? 0 : 1) - (it(b).cat === 'cennost' ? 0 : 1) || it(a).val - it(b).val
        ),
      pan = (L: St[], M: Map<St, number>, side: string) =>
        [...M]
          .filter(x => x[1])
          .map(([s, c]) => itm({ ...s, n: c }, side + L.indexOf(s), 's'))
          .join('');
    const draw = () => {
      A = S.inv.slice().sort((a, b) => cOrd(a) - cOrd(b));
      B = n.goods;
      const a = v(my, true),
        b = v(his, false) * thr(),
        d = clamp((a - b) / Math.max(18, a, b), -1, 1) * 17,
        Y = Math.sin((d * Math.PI) / 180) * 88,
        good = ok(),
        p = Math.round(clamp(38 + mod('trade') * 0.7 + mod('talk') * 0.4 - n.lvl * 5 - tries * 14, 5, 92));
      e.innerHTML = `<div class="col pp"><h3><span>Ty</span><span>${Math.round(kg())}/${maxKg()} kg</span></h3><div class="gr scr">${list(A, my, 'a')}</div></div>
      <div class="mid col dk" style="display:flex;flex-direction:column;align-items:center;gap:8px"><div style="display:flex;gap:10px;align-items:center;width:100%">${por(n.por, true, 'pr')}<div class="sp pp" style="flex:1;min-height:0;margin:0;padding:8px 10px;font-size:15px">${msg}</div></div><svg viewBox="0 0 250 150" style="width:100%;max-width:250px"><g fill="#b08d3a" stroke="#3a2a0c" stroke-width="2"><path d="M121 40h8v84h-8z"/><path d="M85 124h80l8 14H77z"/><circle cx="125" cy="38" r="9"/><g style="transform:rotate(${-d}deg);transform-origin:125px 38px;transition:transform .45s cubic-bezier(.3,1.6,.5,1)"><path d="M35 34h180v7H35z"/><path d="M123 20h4v18h-4z"/></g>${[
        [37, Y, my.size],
        [213, -Y, his.size]
      ]
        .map(
          ([x, y, c]) =>
            `<g style="transform:translate(${x}px,${40 + y}px);transition:transform .45s cubic-bezier(.3,1.6,.5,1)"><path d="M0 0L-26 42M0 0L26 42" fill="none"/><path d="M-32 42h64q-6 15-32 15t-32-15z"/>${c ? '<circle cx="0" cy="36" r="8" fill="#7a5a24"/>' : ''}</g>`
        )
        .join('')}</g><path d="M125 12l-6 -9h12z" fill="${good ? '#9fd05a' : '#d8542e'}"/></svg>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%"><div class="pan">${pan(A, my, 'x')}</div><div class="pan">${pan(B, his, 'y')}</div></div><button class="bt ${good ? 'g' : 'r'}" data-d="ok" style="width:100%" ${my.size || his.size ? '' : 'disabled'}>${ic('hand')}${good ? 'Plácnout si' : 'Nabídnout'}</button><button class="bt" data-d="dorovnat" style="width:100%" ${his.size && !good && volne().length ? '' : 'disabled'} data-tip="Dorovnat|Přidá z batohu cennosti a materiál, dokud to nebude stačit. Zamčené věci nechá být.">${ic('scales')}Dorovnat</button><button class="bt" data-d="hagg" style="width:100%" ${his.size && !good ? '' : 'disabled'}>${ic('conv')}Smlouvat ${pct(p)}</button><div class="kpr" style="margin:0">klik: jeden kus<br>Shift + klik: všechny</div></div>
      <div class="col pp"><h3><span>${jmeno(n)}</span>${n.known ? `<span>${TRAIT[n.trait][0]}</span>` : ''}</h3><div class="gr scr">${list(B, his, 'b')}</div></div>`;
      (e as any)._p = p;
      // Pravá cena: kolik za kus dá zrovna tenhle člověk
      if (um('obcCena'))
        e.querySelectorAll<HTMLElement>('.it[data-k]').forEach(q => {
          const k = q.dataset.k!,
            mine = k[0] === 'a' || k[0] === 'x',
            s = (mine ? A : B)[+k.slice(1)];
          if (!s) return;
          const w1 = worth(n, { ...s, n: 1 }, mine),
            r = w1 / Math.max(0.5, val({ ...s, n: 1 }));
          q.append(el(`<i class="hdn ${r > 1.08 ? 'up' : r < 0.8 ? 'dn' : ''}">${w1 < 10 ? w1.toFixed(1).replace('.', ',') : Math.round(w1)}</i>`));
        });
    };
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
      if (d.dataset.d === 'dorovnat') {
        for (const s of volne()) {
          while (!ok() && (my.get(s) || 0) < s.n) my.set(s, (my.get(s) || 0) + 1);
          if (ok()) break;
        }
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
        const gift = !his.size,
          cheat = n.trait === 'lhar' && his.size && R.ch(0.22);
        let bad = '';
        for (const [s, c] of my) {
          const y = take(S.inv, s, c);
          if (y) add(n.goods, y);
        }
        for (const [s, c] of his) {
          const y = take(n.goods, s, c);
          if (!y) continue;
          if (cheat && !bad && !it(y).slot) {
            bad = it(y).cs;
            add(S.inv, mk('noviny', 1));
          } else add(S.inv, y);
        }
        my.clear();
        his.clear();
        n.thr = Math.max(-0.2, n.thr - 0.02);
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
      tries++;
      if (win) {
        n.thr -= 0.1;
        msg = say('smlouva', n.f);
        audio.sfx('scale');
      } else {
        n.thr += 0.05;
        n.mood -= 0.5;
        msg = say('urazka', n.f);
        audio.sfx('locked', { vol: 0.5 });
        if (tries >= 4) {
          n.left = true;
          this.close();
          this.toast(`${jmeno(n)} ${n.f ? 'se urazila a odešla' : 'se urazil a odešel'}`, 'end', -1);
          G.c.met[n.id] = 1;
          u.st = 'mrtvy';
          G.units.splice(G.units.indexOf(u), 1);
          u.dispose();
          return;
        }
      }
      draw();
    });
    draw();
  }
  // ——— mapy ———
  wmPick?: (id: string) => void;
  map(tab: 'mesto' | 'zeme' = 'mesto', cil?: string) {
    const G = this.G;
    if (G.mode === 'konec' || G.mode === 'boj') return;
    this.close();
    this.cur = 'map';
    G.mode = 'okno';
    audio.scene('map');
    this.wn.className = 'on dim';
    this.wn.onclick = null;
    const e = el(
        `<div class="mp"><div class="hst"></div><h2 class="ttl"></h2><div class="tabs mpt"><button class="tb ${tab === 'mesto' ? 'on' : ''}" data-m="mesto">${ic('tower')}Město</button><button class="tb ${tab === 'zeme' ? 'on' : ''}" data-m="zeme">${ic('map')}Země</button>${tab === 'zeme' ? `<button class="tb" data-w data-tip="Celá země|Klik: oddálit na celou zemi a zase zpátky k sobě.">${ic('rozhled')}</button>` : ''}</div><button class="ib x">${ic('x')}</button></div>`
      ),
      hst = e.querySelector('.hst') as HTMLElement,
      ttl = e.querySelector('.ttl')!;
    this.wn.append(e);
    e.addEventListener('click', ev => {
      const t = ev.target as HTMLElement;
      ev.stopPropagation();
      if (t.closest('.x')) {
        audio.sfx('close');
        return this.close();
      }
      if (t.closest('[data-w]')) {
        const w = this.wm;
        audio.sfx('paper', { vol: 0.5 });
        if (w) w.far ? w.focus(obecM(S.city), 1100) : w.whole(1100);
        return;
      }
      const m = t.closest('[data-m]') as HTMLElement;
      if (m && m.dataset.m !== tab) {
        audio.sfx('paper');
        this.map(m.dataset.m as any);
      }
    });
    const ct = misto(G.c.id)!;
    if (tab === 'mesto') {
      {
        const E = G.city.entries.length,
          m = Object.values(G.c.houses).filter(h => h.mine).length;
        ttl.innerHTML =
          ct.cs.toUpperCase() +
          `<small class="mono" style="display:block;font-size:15px;color:#ffcf7a;margin-top:3px">tvoje vchody ${m}/${E} · okna ${G.windows()}</small>`;
      }
      this.cityMap(hst);
      return;
    }
    mapaSvazu(this as any, e, hst, ttl as HTMLElement, cil);
  }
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
  async situace(v: { s: Pick<Sit, 'id' | 'kde' | 't' | 'ic' | 'o'>; k: Kdo }, kde: Kde) {
    const G = this.G;
    if (G.mode === 'konec' || G.mode === 'boj') return;
    this.close();
    this.bn.innerHTML = '';
    this.cur = 'event';
    G.mode = 'okno';
    this.wn.className = 'on dim';
    this.wn.onclick = null;
    const r = await prihoda(this as any, this.wn, v, kde);
    if (this.cur === 'event') this.close();
    this.dalsi();
    const u = v.k.u;
    if (u && ((v.k as any).pryc || r.boj)) {
      if (r.boj && G.units.includes(u)) {
        G.naNoze(u);
        G.save();
        return;
      }
      if (u.npc) u.npc.gone = u.npc.left = true;
      G.c.met[u.id] = 1;
      G.zmizi(u);
    }
    G.save();
    if (r.boj) G.jump(r.boj[0], r.boj[1]);
  }
  /** Nástěnka u vchodu: tři lístky, každý den nové. */
  board() {
    const G = this.G,
      e = this.win('board', '<div class="brd"></div>').firstElementChild as HTMLElement;
    audio.sfx('paper');
    /** Lístek: co, kde, za co. Vzatý jde vrátit, hotový odevzdat. */
    const listek = (j: Job, i: number, plno: boolean) => {
        const h = Math.min(j.n, G.jobHave(j)),
          ok = h >= j.n && (j.on || j.k === 'sezen'),
          kde = j.key ? (j.h ? 'hotovo' : adresa(G, j.key, false)) : `${h} / ${j.n}`;
        return `<div class="slip pp" data-tip="${tipJob(G, j).split('|').slice(0, 3).join('|')}" style="transform:rotate(${[-1.4, 0.8, -0.5][i % 3]}deg)"><i class="pin"></i><div class="sp1">${j.k === 'sezen' ? `<div class="it">${im(j.i)}</div>` : j.k === 'zabij' ? por(FOES[j.i].por, true) : `<div class="key">${ic(j.k === 'oprav' ? 'oprava' : 'search')}</div>`}</div><h3>${G.jobName(j)}</h3><div class="mono">${kde}</div><div class="rw">${j.r.map((s, q) => itm(s, q, 's')).join('')}${j.rub ? `<b class="rb">${j.rub} ₽</b>` : ''}</div>${j.od ? `<div class="od">${j.mal ? ic('up') : ''}${j.od}</div>` : ''}<button class="bt ${ok ? 'g' : ''}" data-j="${j.id}" ${!ok && !j.on && plno ? 'disabled ' + TT('Máš jich dost', 'Čtyři lístky najednou stačí. Nejdřív některý dodělej nebo vrať.') : j.on && !ok ? TT('Vrátit lístek', 'Úkol pustíš a vezme si ho někdo jiný.') : ''}>${ok ? ic('check') + 'Odevzdat' : j.on ? ic('undo') + 'Vrátit lístek' : ic('hand') + 'Vzít'}</button></div>`;
      },
      nad = (t: string, s = '') =>
        `<h2 style="text-align:center;font-size:${s ? 20 : 26}px;color:#ffd98a;margin:${s ? '10px 0 8px' : '0 0 12px'}">${t}${s ? ` <small style="font:15px 'PT Mono';color:#a8986c">${s}</small>` : ''}</h2>`;
    const draw = () => {
      const L = G.jobs2(),
        nove = L.filter(j => !j.on),
        moje = L.filter(j => j.on),
        plno = moje.length >= 4;
      e.innerHTML = `${nad('NÁSTĚNKA')}<div class="mono bab">Odměny hlídá bába z přízemí.</div><div class="slips">${nove.map((j, i) => listek(j, i, plno)).join('') || '<div class="mono">Všechno pryč. Ráno přibudou nové.</div>'}</div>${
        moje.length
          ? nad('VZAL' + (S.zena ? 'A' : '') + ' SIS', `${moje.length} ze 4`) +
            `<div class="slips moje">${moje.map((j, i) => listek(j, i + 1, plno)).join('')}</div>`
          : ''
      }`;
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
        else G.jobTake(j);
      } else {
        const g = G.jobDone(j);
        if (g.length) this.toast('Odměna: ' + g.map(s => (s.n > 1 ? s.n + '× ' : '') + it(s).cs).join(', '), 'gift', 2);
      }
      if (this.cur === 'board') draw();
    });
  }
  private cityMap(host: HTMLElement) {
    cityPlan(host, this.G, this.drawPlan(6), this.tip, k => halaOkno(this as any, k));
  }
  news(L: string[], t: string) {
    // co ráno přišlo, najde hráč později v zápisníku
    (S.zpravy ||= []).push([dayN(), t, L.slice(0, 12)]);
    if (S.zpravy.length > 16) S.zpravy.shift();
    if (this.G.mode === 'boj') return;
    const e = this.win(
      'news',
      `<div class="pp" style="padding:20px 24px;min-width:min(420px,calc(var(--vw)*84));max-width:560px;max-height:min(70vh,640px);overflow:auto"><h2 style="color:#3a1a10;text-shadow:none;border-bottom:3px double #3a1a10;padding-bottom:8px;margin-bottom:12px;font-size:26px;text-align:center">${t.toUpperCase()}</h2>${L.map(novinka).join('')}</div><button class="bt" style="margin:12px auto 0;min-width:160px">${this.G.sleeping ? 'Vstávat' : 'Dál'}</button>`
    );
    audio.sfx('paper');
    e.querySelector('button')!.addEventListener('click', ev => {
      ev.stopPropagation();
      audio.sfx('click');
      this.close();
    });
  }
  /** Siréna: jít ven, nebo věřit kulometům. */
  siren(q: { atk: number; def: number; n: number; f: Forma }, out: () => void, stay: () => void) {
    const p = this.G.ubrani(q as any),
      sam = p >= 95 ? 'Dvůr je ubrání sám' : p <= 5 ? 'Dvůr je sám neubrání' : `Bez tebe se dvůr ubrání na ${p} %`,
      m = Math.max(q.atk, q.def, 1),
      B = (v: number, c: string, t: string) =>
        `<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><span class="mono" style="width:66px;text-align:right">${t}</span><div style="flex:1;height:16px;background:#0004"><i style="display:block;height:100%;width:${(v / m) * 100}%;background:${c}"></i></div><b class="mono" style="width:34px">${v}</b></div>`,
      e = this.win(
        'siren',
        `<div class="pp" style="padding:18px 22px;width:min(420px,calc(var(--vw)*86));text-align:center"><h2 style="color:#8c1f16;text-shadow:none;font-size:32px;display:flex;gap:10px;justify-content:center;align-items:center">${ic('sirena')}SIRÉNA</h2><div style="display:flex;gap:12px;align-items:center;justify-content:center;margin:8px 0 12px"><span style="font-size:46px;color:#5a1a12;line-height:0">${ic(DRUHY_NAJEZDU[q.f].ic)}</span><p class="mono" style="font-size:18px;text-align:left;margin:0"><b>${DRUHY_NAJEZDU[q.f].cs}, ${q.n}×</b><br>${DRUHY_NAJEZDU[q.f].umi}</p></div>${B(q.atk, '#a3301c', 'Oni')}${B(q.def, '#4a6b26', 'Dvůr')}<p class="mono" style="margin:10px 0 0;font-size:17px;color:${p >= 70 ? '#3d5a1e' : p >= 30 ? '#7a5212' : '#8c1f16'}">${sam}</p></div><div style="display:flex;gap:8px;margin-top:12px"><button class="bt r" data-w="1" style="flex:1">${ic('swords')}Jít ven</button><button class="bt" data-w="0" style="flex:1">${ic('home')}Zůstat doma</button></div>`,
        { x: false }
      );
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const b = (ev.target as HTMLElement).closest('[data-w]') as HTMLElement;
      if (!b) return;
      audio.sfx('click');
      this.close();
      b.dataset.w === '1' ? out() : stay();
    });
  }
  newer(s: Save, yes: () => void, no: () => void) {
    const d = Math.floor(s.t / 1440) + 1,
      e = this.win(
        'news',
        `<div class="pp" style="padding:20px 24px;max-width:440px;text-align:center"><h2 style="color:#3a1a10;text-shadow:none;font-size:24px;margin-bottom:10px">NOVĚJŠÍ HRA</h2><p class="mono" style="margin:0;font-size:17px">Na jiném zařízení máš den ${d}.</p></div><div style="display:flex;gap:8px;margin-top:12px"><button class="bt g" data-w="1" style="flex:1">${ic('bulb')}Pokračovat dnem ${d}</button><button class="bt" data-w="0">Zůstat tady</button></div>`,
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
  captured(k: string, again = false) {
    const G = this.G,
      [b, s] = k.split('/').map(Number),
      B = G.city.blds[b],
      H = G.haldyU(b, s),
      LZ = H.length ? `Teď smíš stavět i tady: ${H.map(h => LOZ_CS[h.k].toLowerCase()).join(', ')}.<br>` : '';
    const e = this.win(
      'captured',
      `<h2 style="text-align:center;font-size:28px;color:#ffd98a">${again ? 'NOVÉ PRAVIDLO' : 'VCHOD JE TVŮJ'}</h2><div class="mono" style="text-align:center;margin:6px 0 14px">${again ? '' : LZ}Dům ${B.no}, vchod ${s + 1}. Co tu bude platit?</div><div class="pk" style="width:min(680px,calc(var(--vw)*92))">${MYRULES.map(
        r =>
          `<button class="pp" data-r="${r.id}" style="padding:12px 8px"><span style="color:#1f3f66">${ic(r.ic).replace('class="i"', 'class="i" style="font-size:46px"')}</span>${r.cs}<small>${Object.entries(
            r.m
          )
            .map(([m, v]) => MOD[m as keyof typeof MOD][0] + ' ' + plus(v!))
            .join(', ')}</small></button>`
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
