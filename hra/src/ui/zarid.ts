// Zařídit byt: klik zvedne kus nábytku, myš ho nese, R otočí, další klik ho postaví. Dole komora a co jde vyrobit.
import { posuvka } from './posuvka';
import * as THREE from 'three';
import type { Ui } from './ui';
import type { Engine } from '../render/engine';
import type { Hra } from '../game/base';
import { audio } from '../audio/audio';
import { S, clamp, it, zasoba } from '../core/state';
import { E_WALL } from '../world/level';
import { GB } from '../render/geo';
import { NASTENNE } from '../world/najemnici';
import { PROPS, addProp, type PropKind } from '../world/props';
import { odZdi, type Put } from '../world/interior';
import { fotak } from '../world/yardview';
import { STUPNE_UTULNA, UTULNE, VYROBIT, cenaKusu } from '../data/nabytek';
import {
  bodyUtulna,
  doKomory,
  doKomoryNe,
  jdeZaridit,
  mojeByty,
  podMysi,
  poloz,
  pridaUtulna,
  priprav,
  stanicePutu,
  stupenVRuce,
  utulno,
  vratNaMisto,
  zKomory,
  zvedni,
  VYROBA_KUSU,
  type VRuce
} from '../game/zarid';
import { jmenoPameti, popisZbrane, txtZbrane, vetaPameti, zbraneNaZed, type Pamet } from '../game/pamet';
import { T } from './rozhovor';
import { el, ic, im, imK, prekresli } from './kit';
import { coChybi, mas } from './zdroje';
const PIC: Record<string, string> = {};
const ZBLIZKA: Record<string, [number, number]> = { trofej: [0.62, 1.62], zbran_zed: [0.78, 1.56], mapa_svaz: [1.02, 1.72], koutek: [0.52, 0.42] };
/** Podle čeho se pozná fotka: trofej a kout vypadá pokaždé jinak. */
const pk = (p: { k: string; txt?: string }) => p.k + (p.txt ?? '');
const jm = (p: { k: string } & Pamet) => jmenoPameti(p.k, p) || PROPS[p.k as PropKind].cs;
/** Obrázky nábytku, každý se vyfotí jednou. */
export function vyfot(e: Engine, L: { k: string; txt?: string }[]) {
  const K = L.filter((q, i) => !PIC[pk(q)] && PROPS[q.k as PropKind] && L.findIndex(x => pk(x) === pk(q)) === i);
  if (!K.length) return;
  const F = fotak(e, 176);
  for (const { k, txt } of K) {
    const g = new GB(7),
      d = PROPS[k as PropKind];
    addProp(g, k as PropKind, 3, { txt });
    const m = g.build();
    // co visí samo uprostřed zdi, to se fotí zblízka
    const [vel, vys] = ZBLIZKA[k] || [Math.max(0.7, Math.max(d.w, d.d) * 0.5 + d.h * 0.34), d.h * (NASTENNE.has(k) ? 0.62 : 0.5)];
    PIC[pk({ k, txt })] = F.foto(new THREE.Mesh(m, F.mat), vel, vys);
    m.dispose();
  }
  F.konec();
}
export const obrazekKusu = (k: string, txt?: string) => PIC[pk({ k, txt })];
const STRANY = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
/** Visí to na zdi, ke které se hráč dívá zepředu (severní nebo západní)? */
export const licem = (ry: number) => Math.cos(ry) > 0.5 || Math.sin(ry) > 0.5;
const V = new THREE.Vector3();
export class Zarid {
  on = false;
  pan: [number, number] = [0, 0];
  private e!: HTMLElement;
  /** co drží */ private v: VRuce | null = null;
  /** dole se vybírá zbraň na zeď */ private zb = false;
  private r = 0;
  /** otočil hráč kus sám? Dokud ne, natáčí se zády ke zdi */ private sam = false;
  private mys: [number, number] | null = null;
  private pod: Put | null = null;
  private duch = new THREE.Group();
  private gk = '';
  private mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 });
  private mriz: THREE.LineSegments | null = null;
  private tah: { x: number; y: number; ox: number; oy: number; m: boolean; p: boolean } | null = null;
  private misto: { x: number; z: number; ok: boolean } | null = null;
  constructor(public ui: Ui) {}
  get G() {
    return this.ui.G as unknown as Hra;
  }
  open() {
    const G = this.G;
    if (this.on) return;
    if (!jdeZaridit(G)) return this.ui.toast('Zařizuje se jen ve vlastním bytě', 'gauc', -1);
    this.ui.close();
    this.on = true;
    G.me.path = [];
    G.goalAct = null;
    priprav(G);
    this.fotky();
    this.ui.root.classList.add('stavba');
    this.e = el('<div id="st" class="zar"><div class="stb pl"><div class="sth pp"></div><div class="stc"></div><div class="sts"></div></div></div>');
    this.ui.root.append(this.e);
    posuvka(this.e.querySelector('.sts')!);
    this.e.addEventListener('click', ev => {
      const t = (ev.target as HTMLElement).closest('[data-s]') as HTMLElement;
      if (t) this.cmd(t.dataset.s!);
    });
    const F = G.floor!,
      R = F.rooms.filter(r => mojeByty(G).includes([F.b.id, F.sec, F.f, r.flat].join('/')) && r.flat === G.room()?.flat),
      x0 = Math.min(...R.map(r => r.x0)),
      x1 = Math.max(...R.map(r => r.x1)),
      z0 = Math.min(...R.map(r => r.z0)),
      z1 = Math.max(...R.map(r => r.z1));
    // lišta dole zabírá místo: byt patří doprostřed toho, co nad ní zbývá
    G.cam = { x: (x0 + x1) / 2 + 1, z: (z0 + z1) / 2 + 1 };
    G.e.offset.set(0, 0);
    this.duch.visible = false;
    G.e.scene.add(this.duch);
    this.kresliMriz();
    G.look2();
    G.moodNow(0.4);
    audio.sfx('open');
    this.draw();
    this.ui.tS = 0;
  }
  close() {
    if (!this.on) return;
    const G = this.G;
    this.vrat();
    this.on = false;
    this.e.remove();
    this.ui.root.classList.remove('stavba');
    G.cam = null;
    G.pokoj = null;
    G.e.scene.remove(this.duch);
    this.uklidDucha();
    if (this.mriz) {
      G.e.scene.remove(this.mriz);
      this.mriz.geometry.dispose();
      this.mriz = null;
    }
    // koho nábytek zastavěl, ten o kus uhne
    const L = G.lvl;
    if (G.floor)
      for (const u of G.units)
        if (u.st !== 'mrtvy' && !u.cin && !L.free(u.x, u.z)) {
          const q = G.floor
            .room(u.x, u.z)
            ?.cells.filter(c => L.free(...c) && !G.occu(...c))
            .sort((a, b) => Math.hypot(a[0] - u.x, a[1] - u.z) - Math.hypot(b[0] - u.x, b[1] - u.z))[0];
          if (q) u.at(...q);
        }
    G.look2();
    G.moodNow(0.4);
    audio.sfx('close');
    this.ui.hud();
    this.ui.tS = 0;
    G.save();
  }
  private fotky() {
    vyfot(this.G.e, [...VYROBIT.map(k => ({ k })), { k: 'zbran_zed', txt: 'puska|2' }, ...(this.G.c.komora || [])]);
  }
  private kresliMriz() {
    const G = this.G,
      F = G.floor!,
      M = mojeByty(G),
      P: number[] = [],
      y = F.y + 0.035;
    for (const R of F.rooms) {
      if (!M.includes([F.b.id, F.sec, F.f, R.flat].join('/'))) continue;
      const C = new Set(R.cells.map(c => c.join()));
      for (const [x, z] of R.cells) {
        if (C.has(x + 1 + ',' + z)) P.push(x + 1, y, z, x + 1, y, z + 1);
        if (C.has(x + ',' + (z + 1))) P.push(x, y, z + 1, x + 1, y, z + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.mriz = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffe0a8, transparent: true, opacity: 0.16, depthWrite: false }));
    G.e.scene.add(this.mriz);
  }
  private uklidDucha() {
    this.duch.traverse(o => (o as THREE.Mesh).geometry?.dispose());
    this.duch.clear();
    this.gk = '';
  }
  /** Průhledný kus pod myší. `t` = 1 jde to, 0 nejde, 2 jen ukazuje, co se zvedne. */
  private ukaz(
    q: { k: PropKind; seed: number; on?: boolean; broken?: boolean; txt?: string; st: number },
    x: number,
    z: number,
    ry: number,
    t: 0 | 1 | 2
  ) {
    const d = PROPS[q.k],
      sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      F = this.G.floor!,
      on = F.bezi(q),
      strop = F.keStropu(q.k, x + (sw ? d.d : d.w) / 2, z + (sw ? d.w : d.d) / 2, ry),
      id = [q.k, q.seed, t, q.txt, q.st, on, q.broken, strop].join();
    if (this.gk !== id) {
      this.uklidDucha();
      this.gk = id;
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(d.w - 0.06, d.d - 0.06).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: [0xe0452e, 0x8fd06a, 0xffcf7a][t], transparent: true, opacity: t === 2 ? 0.5 : 0.42, depthWrite: false })
      );
      p.position.y = 0.05;
      this.duch.add(p);
      const g = new GB(7);
      // stejná podoba, v jaké kus pak bude stát: i s vylepšením, ohněm a kouřovodem
      addProp(g, q.k, (1 + (q.seed % 7)) * 7919, { on, broken: q.broken, txt: q.txt, st: q.st, strop });
      this.mat.emissive.setHex([0x5a0f08, 0x18300f, 0x6a4a14][t]);
      this.mat.opacity = t === 2 ? 0.45 : 0.82;
      const m = new THREE.Mesh(g.build(), this.mat);
      m.position.z = odZdi(q.k);
      if (t === 2) m.scale.setScalar(1.015);
      this.duch.add(m);
    }
    this.duch.position.set(x + (sw ? d.d : d.w) / 2, this.G.floor!.y, z + (sw ? d.w : d.d) / 2);
    this.duch.rotation.y = ry;
    this.duch.visible = true;
  }
  private bod(h: number) {
    return this.G.e.screenToPlane(this.mys![0], this.mys![1], this.G.floor!.y + h);
  }
  /** Zeď, ke které se kus sám otočí zády. Dvířka a zásuvky přitom míří do volna, pokud to na tom místě jde. */
  private keZdi(k: PropKind, x: number, z: number): number {
    const L = this.G.lvl,
      d = PROPS[k];
    let naj = this.r,
      nej = 99,
      volne: number | null = null,
      nejV = 99;
    for (const ry of STRANY) {
      const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
        [w, h] = sw ? [d.d, d.w] : [d.w, d.d],
        X = Math.round(x - w / 2),
        Z = Math.round(z - h / 2),
        [dx, dz] = [Math.round(-Math.sin(ry)), Math.round(-Math.cos(ry))];
      let n = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (L.in(X + i, Z + j) && L.edge(X + i, Z + j, dx, dz) === E_WALL) n++;
      const jde = !this.G.floor!.smi(k, X, Z, ry),
        s = (n ? 2 - n / (sw ? h : w) : 5) + (jde ? 0 : 1.5) + (ry === this.r ? -0.1 : 0);
      if (s < nej) [nej, naj] = [s, ry];
      if (jde && s < nejV && this.G.floor!.celoVolne(k, X, Z, ry)) [nejV, volne] = [s, ry];
    }
    return volne ?? naj;
  }
  /** Nejbližší místo na zdi, kam se kus vejde: natočení a střed. */
  private zed(k: PropKind, x: number, z: number): [number, number, number] | null {
    const F = this.G.floor!,
      d = PROPS[k];
    let naj: [number, number, number] | null = null,
      nej = 9;
    for (const ry of this.sam ? [this.r] : STRANY) {
      const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
        [w, h] = sw ? [d.d, d.w] : [d.w, d.d];
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const X = Math.round(x - w / 2) + i,
            Z = Math.round(z - h / 2) + j,
            // vzdálenost ke zdi samotné, ne ke středu dlaždice
            s = Math.hypot(X + w / 2 - Math.sin(ry) * 0.5 - x, Z + h / 2 - Math.cos(ry) * 0.5 - z);
          // jižní a východní zeď je vidět zezadu: sama se nabídne, jen když jiná poblízku není
          const v = s + (licem(ry) ? 0 : 1.4);
          if (s < 2.4 && v < nej && !F.smi(k, X, Z, ry)) [nej, naj] = [v, [ry, X + w / 2, Z + h / 2]];
        }
    }
    return naj;
  }
  /** Přepočítá, co je pod myší. */
  private hni() {
    const G = this.G;
    if (!this.on || !G.floor) return;
    if (!this.mys) return this.hint();
    // zdi stojí tam, kam míří myš: jinak by kryly pokoj za sebou a nebylo by vidět, co na nich visí
    const b = this.bod(this.v && NASTENNE.has(this.v.k) ? 1.2 : 0.4),
      R = G.floor.room(Math.floor(b.x), Math.floor(b.z));
    if (R && mojeByty(G).some(q => q.endsWith('/' + R.flat))) G.pokoj = R.id;
    if (!this.v) {
      this.misto = null;
      this.pod = podMysi(G, this.bod(0), this.bod(1));
      if (!this.pod) {
        this.duch.visible = false;
        return this.hint();
      }
      const p = this.pod,
        d = PROPS[p.k],
        sw = Math.abs(Math.round(Math.sin(p.ry))) === 1;
      this.ukaz({ ...p, st: G.floor.o.stupen?.(R?.flat ?? 0, p) || 0 }, p.x - (sw ? d.d : d.w) / 2, p.z - (sw ? d.w : d.d) / 2, p.ry, 2);
      const st = stanicePutu(G, p);
      return this.hint(
        `<b>${jm(p)}</b>${vetaPameti(p.k, p) ? ' · ' + vetaPameti(p.k, p) : ''} · klik zvedne${st || !UTULNE[p.k] || (p as any).broken ? '' : ' · ' + this.vic(p.k, true, p.txt)}`
      );
    }
    const k = this.v.k,
      d = PROPS[k],
      // co visí na zdi, to se drží ve výšce očí
      a = this.bod(NASTENNE.has(k) ? 1.2 : 0);
    if (NASTENNE.has(k)) {
      // co visí, to samo skočí na nejbližší volnou zeď
      const n = this.zed(k, a.x, a.z);
      if (n) [this.r, a.x, a.z] = n;
    } else if (!this.sam) this.r = this.keZdi(k, a.x, a.z);
    const sw = Math.abs(Math.round(Math.sin(this.r))) === 1,
      [w, h] = sw ? [d.d, d.w] : [d.w, d.d],
      x = Math.round(a.x - w / 2),
      z = Math.round(a.z - h / 2),
      kdo = d.solid && G.units.find(u => u.st !== 'mrtvy' && u.x >= x && u.x < x + w && u.z >= z && u.z < z + h),
      vadi =
        G.floor.smi(k, x, z, this.r, [G.me.x, G.me.z]) || (kdo ? 'Někdo tu stojí' : '') || (this.v.novy ? coChybi(i => G.count(i), cenaKusu(k)) : '');
    this.misto = { x, z, ok: !vadi };
    this.ukaz({ ...this.v, st: stupenVRuce(G.c, this.v) }, x, z, this.r, vadi ? 0 : 1);
    const zady = !vadi && NASTENNE.has(k) && !licem(this.r),
      okno = !vadi && G.floor.predOknem(k, x, z, w, h);
    this.hint(
      vadi ||
        `<b>${jm(this.v)}</b> · ${zady ? 'tady uvidíš jen záda, R otočí jinam' : okno ? 'zakryje okno, R otočí' : 'R otočí'} · ${this.v.novy ? `klik vyrobí za ${VYROBA_KUSU} min` : 'klik postaví'} · pravé tlačítko vrátí`,
      !!vadi || zady || okno
    );
  }
  private hint(s = '', bad = false) {
    const h = this.e.querySelector('.sth') as HTMLElement & { _h?: string };
    s ||= 'Klikni na nábytek a přenes ho jinam. Nebo vyber něco dole.';
    if (h._h !== s) h.innerHTML = h._h = s;
    h.classList.toggle('bad', bad);
  }
  /** co bylo po ruce, když se lišta kreslila, a za jak dlouho se na to znovu podívá */ private zas = '';
  private tZ = 0;
  private draw() {
    if (!this.on) return;
    const G = this.G,
      c = G.c,
      q = (s: string) => this.e.querySelector(s) as HTMLElement,
      n = bodyUtulna(c),
      u = utulno(c),
      dal = STUPNE_UTULNA[u + 1],
      od = STUPNE_UTULNA[u][0],
      ne = this.v ? doKomoryNe(this.v) : 'Nejdřív něco zvedni';
    this.zas = zasoba();
    prekresli(
      q('.stc'),
      `<span class="utl" ${T('Útulno', 'Každý druh nábytku se počítá jednou. V útulném bytě se líp vyspíš a parta je veselejší.', [
        ['teď', `${n}`],
        ...(dal ? [['další stupeň', `${dal[0]}`] as [string, string]] : [])
      ])}>${ic('home')}<b>${STUPNE_UTULNA[u][1]}</b><u>${n}${dal ? '/' + dal[0] : ''}</u><i><s style="width:${dal ? ((n - od) / (dal[0] - od)) * 100 : 100}%"></s></i></span><span class="gap"></span><button class="ib ${
        this.v ? '' : 'off'
      }" data-s="r" ${T('Otočit', '', [], 'R')}>${ic('tocit')}</button><button class="ib ${ne || this.v?.novy || this.v?.komora != null ? 'off' : ''}" data-s="k" ${T(
        'Uklidit do komory',
        ne || 'Počká tam, než pro něj najdeš místo.',
        [],
        'X'
      )}>${ic('crate')}</button><button class="bt g" data-s="x" ${T('Hotovo', '', [], 'Z')}>${ic('check')}Hotovo</button>`
    );
    const s = q('.sts'),
      vic = (k: string, txt?: string) => (UTULNE[k] ? this.vic(k, false, txt) : '');
    const zbrane = zbraneNaZed(),
      nahled = `<i style="background-image:url(${PIC[pk({ k: 'zbran_zed', txt: 'puska|2' })]})"></i>`;
    if (!zbrane.length) this.zb = false;
    if (this.zb) {
      prekresli(
        s,
        `<button class="sk kom on" data-s="b" ${T('Zpátky k nábytku', '')}>${nahled}<b>Zbraň na zeď</b><span>${ic('gauc')}nábytek</span></button>` +
          zbrane
            .map(
              (w, i) =>
                `<button class="sk zbn ${this.v?.zbr === w ? 'on' : ''}" data-s="g:${i}" ${T(it(w).cs, S.store.includes(w) ? 'Ze skladu.' : 'Z batohu.', [...popisZbrane(w), ['čas', VYROBA_KUSU + ' min']])}>${imK(w)}<b>${it(w).cs}</b><span><u class="${G.count('prkna') ? '' : 'no'}">${im('prkna')}1</u></span></button>`
            )
            .join('')
      );
      return this.hni();
    }
    prekresli(
      s,
      (c.komora || [])
        .map(
          (p, i) =>
            `<button class="sk kom ${this.v?.komora === i ? 'on' : ''}" data-s="z:${i}" ${T(jm(p), `${vetaPameti(p.k, p)} Čeká v komoře. ${p.broken ? '' : vic(p.k, p.txt)}`.trim())}><i style="background-image:url(${PIC[pk(p)]})"></i><b>${jm(p)}</b><span>${ic('crate')}v komoře</span></button>`
        )
        .join('') +
        VYROBIT.map(k => {
          const C = cenaKusu(k);
          return `<button class="sk ${G.can(C) ? '' : 'no'} ${this.v?.novy && this.v.k === k ? 'on' : ''}" data-s="n:${k}" ${T(
            PROPS[k as PropKind].cs,
            vic(k),
            [...C.map(([i, n]) => [it(i).cs, `${n} (${mas(G, i)})`] as [string, string]), ['čas', VYROBA_KUSU + ' min']]
          )}><i style="background-image:url(${PIC[k]})"></i><b>${PROPS[k as PropKind].cs}</b><span>${C.map(
            ([i, n]) => `<u class="${G.count(i) >= n ? '' : 'no'}">${im(i)}${n}</u>`
          ).join('')}</span></button>`;
        }).join('') +
        (zbrane.length
          ? `<button class="sk" data-s="b" ${T('Zbraň na zeď', 'Vyřazená zbraň nemusí ležet ve skladu. Sundáš ji, kdy budeš chtít.')}>${nahled}<b>Zbraň na zeď</b><span>vybrat</span></button>`
          : '')
    );
    this.hni();
  }
  /** Co drží, vrátí tam, odkud to vzal. */
  /** Kolik útulna kus přidá doma teď: druhý stejný už nic, další trofej a další koutek ano. */
  private vic(k: string, stoji = false, txt?: string) {
    const n = pridaUtulna(this.G.c, k, stoji, txt);
    return n ? `útulno +${n}` : 'útulno už se počítá za jiný takový kus';
  }
  private vrat() {
    const v = this.v;
    this.v = null;
    if (!v?.odkud) return;
    vratNaMisto(this.G.c, v);
    this.G.rebuild();
  }
  private vem(v: VRuce | null, r?: number) {
    this.v = v;
    this.sam = false;
    if (r != null) this.r = r;
    this.uklidDucha();
    this.duch.visible = false;
    this.draw();
  }
  cmd(a: string) {
    const [k, x] = a.split(':');
    if (k === 'x') return this.close();
    if (k === 'r') return this.otoc();
    if (k === 'k') return this.komora();
    this.vrat();
    if (k === 'b') {
      this.zb = !this.zb;
      this.vem(null);
      (this.e.querySelector('.sts') as HTMLElement).scrollLeft = 0;
    } else if (k === 'g') {
      const s = zbraneNaZed()[+x];
      if (s) this.vem({ k: 'zbran_zed' as PropKind, seed: 1, txt: txtZbrane(s), vec: { ...s, n: 1 }, zbr: s, novy: true });
    } else if (k === 'z') this.vem(zKomory(this.G, +x));
    else if (k === 'n') this.vem({ k: x as PropKind, seed: 1 + Math.floor(Math.random() * 1e6), on: x !== 'televize', novy: true });
    audio.sfx('paper', { vol: 0.5 });
  }
  private otoc() {
    if (!this.v) return;
    this.sam = true;
    this.r = STRANY[(STRANY.findIndex(q => Math.abs(q - this.r) < 0.1) + 1) % 4];
    audio.sfx('paper', { vol: 0.4 });
    this.hni();
  }
  private komora() {
    const v = this.v;
    if (!v || v.novy || v.komora != null) return;
    const ne = doKomoryNe(v);
    if (ne) return this.ui.toast(ne, 'crate', -1);
    doKomory(this.G, v);
    if (v.vec) this.ui.toast(it(v.vec).cs + ': zpátky ve skladu', 'crate');
    this.fotky();
    audio.sfx('clank', { vol: 0.4 });
    this.vem(null);
    this.G.save();
  }
  private klik() {
    const G = this.G;
    if (!this.v) {
      if (!this.pod) return;
      const r = this.pod.ry,
        v = zvedni(G, this.pod);
      if (!v) return;
      audio.sfx('search', { vol: 0.4 });
      this.vem(v, STRANY.find(q => Math.abs(Math.sin(q) - Math.sin(r)) + Math.abs(Math.cos(q) - Math.cos(r)) < 0.1) ?? 0);
      return;
    }
    if (!this.misto?.ok) return void audio.sfx('locked', { vol: 0.35 });
    const v = this.v;
    if (!poloz(G, v, this.misto.x, this.misto.z, this.r)) return;
    audio.sfx('build', { vol: 0.6 });
    if (v.vec) this.zb = false;
    this.vem(null);
    G.save();
  }
  down(ev: PointerEvent) {
    const o = this.G.cam!;
    this.tah = { x: ev.clientX, y: ev.clientY, ox: o.x, oy: o.z, m: false, p: ev.button === 2 };
    this.move(ev);
  }
  move(ev: PointerEvent) {
    this.mys = [ev.clientX, ev.clientY];
    const t = this.tah;
    if (t && !t.m && Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 9) t.m = true;
    if (t?.m) {
      const a = this.G.e.screenToPlane(t.x, t.y, 0),
        b = this.G.e.screenToPlane(ev.clientX, ev.clientY, 0),
        c = this.G.cam!;
      c.x -= b.x - a.x;
      c.z -= b.z - a.z;
      t.x = ev.clientX;
      t.y = ev.clientY;
      this.lim();
    }
    this.hni();
  }
  up(ev: PointerEvent) {
    const t = this.tah;
    this.tah = null;
    if (!t || t.m || ev.type === 'pointercancel') return;
    if (t.p) return this.zpet();
    this.klik();
  }
  /** Pravé tlačítko a Escape: napřed odložit, co drží, pak zavřít. */
  private zpet() {
    if (!this.v) return this.close();
    this.vrat();
    this.vem(null);
    audio.sfx('close', { vol: 0.4 });
  }
  keydown(k: string): boolean {
    if (k === 'escape') this.zpet();
    else if (k === 'z' || k === 'enter') this.close();
    else if (k === 'r') this.otoc();
    else if (k === 'x' || k === 'delete' || k === 'backspace') this.komora();
    else if (+k >= 1 && +k <= 9) {
      const q = (this.e.querySelectorAll('.sk')[+k - 1] as HTMLElement)?.dataset.s;
      if (q) this.cmd(q);
    } else return false;
    return true;
  }
  private lim() {
    const c = this.G.cam!,
      [x0, z0, x1, z1] = this.G.floor!.pudorys();
    c.x = clamp(c.x, x0, x1);
    c.z = clamp(c.z, z0, z1);
  }
  frame(dt: number) {
    if (!this.on) return;
    const G = this.G;
    if (G.mode === 'okno') return;
    // boj, odchod nebo cokoliv, co hráče odvolá: nábytek se vrátí na místo
    if (G.mode !== 'volno' || !G.floor || !G.cam || G.rd) return this.close();
    // dvůr mezitím jede dál: jakmile materiál přibyde, přebarví se ceny i kus v ruce
    if ((this.tZ -= dt) <= 0) {
      this.tZ = 0.4;
      if (zasoba() !== this.zas) this.draw();
    }
    const [r, u] = this.pan;
    if (r || u) {
      const v = (dt * 9) / G.zoom;
      G.cam.x += (r - u) * v * 0.7;
      G.cam.z += (-r - u) * v * 0.7;
      this.lim();
    }
    // kamera dojíždí, sklápí se nebo přibližuje: kus se drží myši, i když se obraz pod ní hýbe
    if (this.mys) {
      const b = G.e.screenToPlane(this.mys[0], this.mys[1], 0);
      if (b.distanceToSquared(V) > 1e-4) {
        V.copy(b);
        this.hni();
      }
    }
  }
}
export const BYTCSS = `.zar .zbn>.im{position:absolute;left:50%;top:3px;margin:0 0 0 -30px;width:60px;height:60px}.zar .sk{width:116px}.zar .sk>i{inset:2px 8px 38px}.zar .sk.kom{box-shadow:inset 0 0 0 1px #c18a35,inset 0 0 14px #000a}.zar .sk.kom span{font:13px 'PT Sans Narrow';color:var(--zar2)}.zar .sk b{max-width:112px;overflow:hidden;text-overflow:ellipsis}`;
