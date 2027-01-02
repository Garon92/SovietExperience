// Zařídit ulici: dole věci podle skupin, myš je nese, R otáčí, klik staví. Co už stojí, se klikem zvedne a přenese.
// Dlažba se kreslí tažením. Nahoře v liště je vidět, jak je ulice hezká a co to komu přinese.
import { posuvka } from './posuvka';
import * as THREE from 'three';
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { audio } from '../audio/audio';
import { S, clamp, it, zasoba } from '../core/state';
import { GB } from '../render/geo';
import { PROPS, addProp, type PropKind } from '../world/props';
import type { Prop } from '../world/estate';
import { fotak } from '../world/yardview';
import { DLAZBY, SKUPINY_U, STUPNE_U, ULICE, cenaU, type SkupU } from '../data/ulice';
import {
  DOSAH,
  cekaNaUrodu,
  dvereU,
  jdeUlice,
  krasa,
  novyStupenU,
  podMysiU,
  minutU,
  polozU,
  pridaU,
  rozeberU,
  rozebratNe,
  smiPostavit,
  smiU,
  stupenU,
  sviU,
  vratU,
  zahradi,
  zbudeU,
  zvedniU,
  type VRuceU
} from '../game/mojeulice';
import { T } from './rozhovor';
import { kramV, neLide, rada } from '../game/kram';
import { dni, el, ic, im, prekresli } from './kit';
import { coChybi, mas } from './zdroje';
const PIC: Record<string, string> = {};
const STRANY = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const V = new THREE.Vector3();
const jm = (k: string) => PROPS[k as PropKind].cs;
export class UliceE {
  on = false;
  pan: [number, number] = [0, 0];
  private e!: HTMLElement;
  private v: VRuceU | null = null;
  private r = 0;
  private cat: SkupU = 'svetlo';
  private mys: [number, number] | null = null;
  private pod: Prop | null = null;
  private duch = new THREE.Group();
  private gk = '';
  private mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 });
  private mriz: THREE.LineSegments | null = null;
  /** ulice se otevřela jen kvůli přesunu krámu */ private jenKram = false;
  private tah: { x: number; y: number; m: boolean; p: boolean; malo: boolean } | null = null;
  /** poslední dlaždice, kterou tah přešel */ private posl = '';
  private misto: { x: number; z: number; ok: boolean } | null = null;
  constructor(public ui: Ui) {}
  get G() {
    return this.ui.G as unknown as Hra;
  }
  open() {
    const G = this.G;
    if (this.on) return;
    if (!jdeUlice(G)) return this.ui.toast('Zařizuje se jen ulice před vlastním domem', 'lampaU', -1);
    this.ui.close();
    this.on = true;
    G.me.path = [];
    G.goalAct = null;
    this.ui.root.classList.add('stavba');
    this.e = el('<div id="st" class="uli"><div class="stb pl"><div class="sth pp"></div><div class="stc"></div><div class="sts"></div></div></div>');
    this.ui.root.append(this.e);
    posuvka(this.e.querySelector('.sts')!);
    this.e.addEventListener('click', ev => {
      const t = (ev.target as HTMLElement).closest('[data-s]') as HTMLElement;
      if (t) this.cmd(t.dataset.s!);
    });
    const o = dvereU(G.c, G.city)!,
      daleko = Math.hypot(G.me.px - o[0], G.me.pz - o[1]) > 16;
    G.cam = daleko ? { x: G.me.px + 2, z: G.me.pz + 2 } : { x: o[0] + 3, z: o[1] + 3 };
    G.e.offset.set(0, 0);
    G.view.reveal(o[0], o[1], DOSAH);
    this.duch.visible = false;
    G.e.scene.add(this.duch);
    this.kresliMriz();
    G.look2();
    G.moodNow(0.4);
    audio.sfx('open');
    this.draw();
    this.ui.tS = 0;
  }
  close(dal = true) {
    if (!this.on) return;
    const G = this.G;
    this.vrat();
    this.on = this.jenKram = false;
    this.e.remove();
    this.ui.root.classList.remove('stavba');
    G.cam = null;
    G.e.scene.remove(this.duch);
    for (const m of this.stoji.splice(0)) (m.removeFromParent(), m.geometry.dispose());
    this.uklidDucha();
    if (this.mriz) {
      G.e.scene.remove(this.mriz);
      this.mriz.geometry.dispose();
      this.mriz = null;
    }
    G.look2();
    G.moodNow(0.4);
    audio.sfx('close');
    this.ui.hud();
    this.ui.tS = 0;
    G.save();
    const n = novyStupenU(G);
    if (n && dal && G.mode === 'volno' && !G.rd) void this.prohlidka(n);
  }
  /** Ulice povyrostla: kamera se od ní na chvíli odtáhne, ať je vidět celá. Kdo vykročí nebo klikne, nečeká. */
  private async prohlidka(n: number) {
    const G = this.G,
      L = G.city.props.filter(p => p.ul && !p.off && !DLAZBY.has(p.k));
    if (!L.length || G.scena) return;
    const x = L.reduce((a, p) => a + p.x, 0) / L.length,
      z = L.reduce((a, p) => a + p.z, 0) / L.length,
      s = { x, z, y: 1, ppm: G.basePpm() * 0.86 };
    G.scena = s;
    G.lock = true;
    document.body.classList.add('scena');
    audio.sfx('level_up', { vol: 0.4 });
    this.ui.banner(STUPNE_U[n][1], 'Přijde víc sousedů i zákazníků');
    const t0 = performance.now();
    let pryc = false;
    const jdi = () => (pryc = true);
    addEventListener('pointerdown', jdi, { once: true });
    addEventListener('keydown', jdi, { once: true });
    while (!pryc && performance.now() - t0 < 4200 && G.scena === s) {
      await new Promise(r => setTimeout(r, 40));
      s.ppm = G.basePpm() * (0.86 - 0.2 * Math.min(1, (performance.now() - t0) / 4200));
    }
    removeEventListener('pointerdown', jdi);
    removeEventListener('keydown', jdi);
    G.lock = false;
    if (G.scena === s) {
      G.scena = null;
      document.body.classList.remove('scena');
    }
  }
  /** Obrázky jedné skupiny; každý se vyfotí jednou, až je potřeba. */
  private fotky() {
    const K = Object.keys(ULICE).filter(k => ULICE[k].g === this.cat && !PIC[k] && PROPS[k as PropKind]);
    if (!K.length) return;
    const F = fotak(this.G.e, 176);
    for (const k of K) {
      const g = new GB(7),
        d = PROPS[k as PropKind];
      addProp(g, k as PropKind, 3, { on: !!ULICE[k].sv });
      const m = g.build();
      PIC[k] = F.foto(new THREE.Mesh(m, F.mat), Math.max(0.62, Math.max(d.w, d.d) * 0.46 + d.h * 0.34), d.h * 0.48);
      m.dispose();
    }
    F.konec();
  }
  /** Kousek sítě kolem myši; ke kraji mizí. */
  private kresliMriz() {
    const N = 7,
      P: number[] = [],
      C: number[] = [],
      bod = (x: number, z: number) => {
        const k = clamp(1 - Math.hypot(x, z) / N) ** 1.4;
        P.push(x, 0, z);
        C.push(k, k * 0.86, k * 0.62);
      };
    for (let i = -N; i <= N; i++)
      for (let j = -N; j < N; j++) {
        bod(i, j);
        bod(i, j + 1);
        bod(j, i);
        bod(j + 1, i);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    this.mriz = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    this.mriz.visible = false;
    this.G.e.scene.add(this.mriz);
  }
  private uklidDucha() {
    this.duch.traverse(o => (o as THREE.Mesh).geometry?.dispose());
    this.duch.clear();
    this.gk = '';
  }
  /** Průhledná věc pod myší. `t` = 1 jde to, 0 nejde, 2 jen ukazuje, co se zvedne. */
  private ukaz(q: { k: PropKind; seed: number; txt?: string }, x: number, z: number, ry: number, t: 0 | 1 | 2) {
    const d = PROPS[q.k],
      id = [q.k, q.seed, t, q.txt].join();
    if (this.gk !== id) {
      this.uklidDucha();
      this.gk = id;
      const p = new THREE.Mesh(
        new THREE.PlaneGeometry(d.w - 0.06, d.d - 0.06).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: [0xe0452e, 0x8fd06a, 0xffcf7a][t], transparent: true, opacity: 0.4, depthWrite: false })
      );
      p.position.y = 0.07;
      this.duch.add(p);
      const g = new GB(7);
      addProp(g, q.k, q.seed, { on: !!ULICE[q.k]?.sv && sviU(this.G.c, q.k), txt: q.txt });
      this.mat.emissive.setHex([0x5a0f08, 0x18300f, 0x6a4a14][t]);
      this.mat.opacity = t === 2 ? 0.45 : 0.84;
      const m = new THREE.Mesh(g.build(), this.mat);
      if (t === 2) m.scale.setScalar(1.012);
      m.position.y = 0.01;
      this.duch.add(m);
    }
    this.duch.position.set(x, 0, z);
    this.duch.rotation.y = ry;
    this.duch.visible = true;
  }
  private stoji: THREE.Mesh[] = [];
  /** Kde budou před přenášeným krámem stát zákazníci. */
  private lide(R: [number, number][]) {
    while (this.stoji.length < R.length) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.2, 0.32, 20).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x8fd06a, transparent: true, opacity: 0.85, depthWrite: false })
      );
      this.stoji.push(m);
      this.G.e.scene.add(m);
    }
    this.stoji.forEach((m, i) => {
      m.visible = !!R[i];
      if (R[i]) m.position.set(R[i][0], 0.09, R[i][1]);
    });
  }
  private bod(h: number) {
    return this.G.e.screenToPlane(this.mys![0], this.mys![1], h);
  }
  /** Přepočítá, co je pod myší. */
  private hni() {
    const G = this.G;
    if (!this.on || G.floor) return;
    if (!this.mys) return this.hint();
    const a = this.bod(0);
    if (this.mriz) {
      this.mriz.visible = !!this.v;
      this.mriz.position.set(Math.round(a.x), 0.06, Math.round(a.z));
    }
    if (!this.v) {
      this.misto = null;
      this.lide([]);
      const p = (this.pod = podMysiU(G, a, this.bod(1)));
      if (!p) {
        this.duch.visible = false;
        return this.hint();
      }
      this.ukaz(p, p.x, p.z, p.ry, 2);
      const b = p.ul && ULICE[p.k] ? Math.round(ULICE[p.k].b) : 0;
      return this.hint(
        `<b>${jm(p.k)}</b> · klik zvedne${ULICE[p.k] ? ' · Q ještě jednu' : ''}${p.ul ? ' · X rozebere' : ''}${b > 1 ? ` · krása +${b}` : ''}`
      );
    }
    const v = this.v,
      d = PROPS[v.k],
      sw = Math.abs(Math.round(Math.sin(this.r))) === 1,
      [w, h] = sw ? [d.d, d.w] : [d.w, d.d],
      x = Math.round(a.x - w / 2) + w / 2,
      z = Math.round(a.z - h / 2) + h / 2,
      muj = v.odkud?.kram && kramV(G.c),
      kram = muj ? { p: [x, z, this.r] as [number, number, number], l: muj.l } : null,
      vadi = smiU(G, v.k, x, z, this.r) || (kram ? neLide(G.city, kram) : '') || (v.novy ? coChybi(i => G.count(i), cenaU(v.k)) : '');
    this.misto = { x, z, ok: !vadi };
    this.ukaz(v, x, z, this.r, vadi ? 0 : 1);
    this.lide(kram ? rada(G.city, kram, 3) : []);
    const dl = DLAZBY.has(v.k),
      b = v.novy ? pridaU(G.c, v.k) : 0;
    this.hint(
      vadi ||
        (dl && v.novy
          ? `<b>${jm(v.k)}</b> · táhni a kresli · pravým tlačítkem maž · Esc hotovo`
          : `<b>${jm(v.k)}</b> · klik postaví · R otočí · pravé tlačítko ${v.novy ? 'zruší' : 'vrátí'}${b >= 1 ? ` · krása +${Math.round(b)}` : ''}`),
      !!vadi
    );
  }
  private hint(s = '', bad = false) {
    const h = this.e.querySelector('.sth') as HTMLElement & { _h?: string };
    s ||= 'Vyber dole, co postavit. Co už stojí, klikem zvedneš a přeneseš.';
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
      n = krasa(c),
      u = stupenU(c),
      dal = STUPNE_U[u + 1],
      od = STUPNE_U[u][0],
      ne = this.v ? rozebratNe(this.v) : 'Nejdřív něco zvedni',
      zb = this.v && !ne ? zbudeU(this.v) : [];
    this.fotky();
    this.zas = zasoba();
    prekresli(
      q('.stc'),
      `<span class="utl" ${T(
        'Krása ulice',
        'Pestrost se počítá: každý další stejný kus přidá míň.',
        [
          ['teď', `${n}`],
          ...(dal ? [['další stupeň', `${dal[0]}`] as [string, string]] : []),
          ...(u ? [['noví sousedé', `+${u * 6} %`] as [string, string], ['zákazníci v krámu', `+${u * 6} %`] as [string, string]] : [])
        ],
        dal ? 'V hezčí ulici přibývá sousedů i zákazníků a lidé jsou veselejší.' : ''
      )}>${ic('lampaU')}<b>${STUPNE_U[u][1]}</b><u>${n}${dal ? '/' + dal[0] : ''}</u><i><s style="width:${
        dal ? ((n - od) / (dal[0] - od)) * 100 : 100
      }%"></s></i></span>${SKUPINY_U.map(
        ([k, cs, i]) => `<button class="tb ${this.cat === k ? 'on' : ''}" data-s="c:${k}" ${T(cs)}>${ic(i)}<span>${cs}</span></button>`
      ).join(
        ''
      )}<span class="gap"></span><button class="ib ${this.v ? '' : 'off'}" data-s="r" ${T('Otočit', '', [], 'R')}>${ic('tocit')}</button><button class="ib ${
        ne ? 'off' : ''
      }" data-s="k" ${T(
        'Rozebrat',
        ne || (zb.length ? 'Materiál půjde do skladu.' : 'Nic z toho nebude.'),
        zb.map(([i, n]) => [it(i).cs, '+' + n] as [string, string]),
        'X'
      )}>${ic('bourat')}</button><button class="ib" data-s="d" ${T('Stavět stroje', 'Zpátky na dvůr.', [], 'B')}>${ic('stavba')}</button><button class="bt g" data-s="x" ${T(
        'Hotovo',
        '',
        [],
        'Z'
      )}>${ic('check')}Hotovo</button>`
    );
    const s = q('.sts');
    prekresli(
      s,
      Object.keys(ULICE)
        .filter(k => ULICE[k].g === this.cat && PROPS[k as PropKind])
        .sort((a, b) => (ULICE[a].od || 0) - (ULICE[b].od || 0))
        .map(k => {
          const d = ULICE[k],
            C = cenaU(k),
            smi = smiPostavit(c, k),
            b = pridaU(c, k),
            ceka = cekaNaUrodu(c, k),
            mam = (c.ulice || []).filter(v => v[0] === k).length;
          if (!smi)
            return `<button class="sk zam" data-s="od:${d.od}" ${T(jm(k), `S tím pomůžou sousedé, až bude ulice „${STUPNE_U[d.od!][1]}“.`)}><i style="background-image:url(${
              PIC[k]
            })"></i><b>${jm(k)}</b><span>${ic('lock')}${STUPNE_U[d.od!][0]}</span></button>`;
          return `<button class="sk ${G.can(C) ? '' : 'no'} ${C.length > 3 ? 'c4' : ''} ${this.v?.novy && this.v.k === k ? 'on' : ''}" data-s="n:${k}" ${T(
            jm(k),
            [d.t, d.sv && k !== 'lucerna' && !G.c.houses[c.base.b + '/' + c.base.sec]?.el ? 'Rozsvítí se, až bude v domě proud.' : '']
              .filter(Boolean)
              .join(' '),
            [
              ...C.map(([i, n]) => [it(i).cs, `${n} (${mas(G, i)})`] as [string, string]),
              ['čas', minutU(k) + ' min'],
              ['krása', b >= 1 ? '+' + Math.round(b * 10) / 10 : b > 0 ? 'trochu' : 'už nic nepřidá'] as [string, string],
              ...(ceka > S.t && ceka < 1e8 ? [['úroda po té rozebrané', 'za ' + dni(Math.ceil((ceka - S.t) / 1440))] as [string, string]] : [])
            ],
            mam ? `Na ulici už stojí ${mam}.` : ''
          )}><i style="background-image:url(${PIC[k]})"></i><b>${jm(k)}</b><span>${C.map(
            ([i, n]) => `<u class="${G.count(i) >= n ? '' : 'no'}">${im(i)}${n}</u>`
          ).join('')}</span></button>`;
        })
        .join('')
    );
    this.hni();
  }
  /** Co drží, vrátí tam, odkud to vzal. */
  private vrat() {
    const v = this.v;
    this.v = null;
    if (v?.odkud) vratU(this.G, v);
  }
  private vem(v: VRuceU | null, r?: number) {
    this.v = v;
    if (r != null) this.r = r;
    this.uklidDucha();
    this.duch.visible = false;
    this.draw();
  }
  /** Rovnou z okna krámu: krám je v ruce, a jakmile se postaví, ulice se zase zavře. */
  vemKram() {
    const p = this.on && this.G.city.props.find(p => (p as { kram?: 1 }).kram && !p.off),
      v = p && zvedniU(this.G, p);
    if (!v) return;
    audio.sfx('search', { vol: 0.4 });
    this.G.cam = { x: v.odkud!.x, z: v.odkud!.z + 2 };
    this.jenKram = true;
    this.vem(v, STRANY.find(q => Math.abs(Math.sin(q) - Math.sin(v.odkud!.ry)) + Math.abs(Math.cos(q) - Math.cos(v.odkud!.ry)) < 0.1) ?? 0);
  }
  private novy(k: string) {
    this.vem({ k: k as PropKind, seed: 1 + Math.floor(Math.random() * 1e6), novy: true });
  }
  cmd(a: string) {
    const [k, x] = a.split(':');
    if (k === 'x') return this.close();
    if (k === 'r') return this.otoc();
    if (k === 'k') return this.rozeber();
    if (k === 'd') return (this.close(false), this.ui.cmd('stavba'));
    this.vrat();
    if (k === 'c') {
      this.cat = x as SkupU;
      this.vem(null);
      (this.e.querySelector('.sts') as HTMLElement).scrollLeft = 0;
    } else if (k === 'od') {
      this.vem(null);
      return this.ui.toast(`Chce to hezčí ulici: ${STUPNE_U[+x][1]}`, 'lock', -1);
    } else if (k === 'n') this.novy(x);
    audio.sfx('paper', { vol: 0.5 });
  }
  private otoc() {
    if (!this.v) return;
    this.r = STRANY[(STRANY.findIndex(q => Math.abs(q - this.r) < 0.1) + 1) % 4];
    audio.sfx('paper', { vol: 0.4 });
    this.hni();
  }
  private rozeber() {
    const G = this.G;
    let v = this.v;
    // na co míří, to jde rozebrat rovnou, bez zvedání. Cizí věci a krám takhle omylem nezmizí
    if (!v && this.pod?.ul) v = zvedniU(G, this.pod);
    if (!v || v.novy) return;
    const ne = rozebratNe(v);
    if (ne) return this.ui.toast(ne, 'bourat', -1);
    const L = rozeberU(G, v),
      p = this.mys ? this.bod(0.6) : { x: G.cam!.x, z: G.cam!.z };
    L.slice(0, 5).forEach(([i, n], j) => setTimeout(() => this.ui.float([p.x, 1.2, p.z], `+${n} ${it(i).cs}`, '#f0dca0'), j * 160));
    audio.sfx('clank', { vol: 0.5 });
    this.vem(null);
    G.save();
  }
  private klik() {
    const G = this.G;
    if (!this.v) {
      if (!this.pod) return;
      const r = this.pod.ry,
        v = zvedniU(G, this.pod);
      if (!v) return;
      audio.sfx('search', { vol: 0.4 });
      return this.vem(v, STRANY.find(q => Math.abs(Math.sin(q) - Math.sin(r)) + Math.abs(Math.cos(q) - Math.cos(r)) < 0.1) ?? 0);
    }
    if (!this.misto?.ok) return void audio.sfx('locked', { vol: 0.35 });
    const v = this.v,
      { x, z } = this.misto;
    const proc = zahradi(G, v.k, x, z, this.r);
    if (proc) {
      audio.sfx('locked', { vol: 0.35 });
      return this.ui.toast(proc, 'lampaU', -1);
    }
    const u0 = stupenU(G.c);
    if (!polozU(G, v, x, z, this.r, v.novy ? minutU(v.k) : 0)) return;
    const d = PROPS[v.k];
    audio.sfx('build', { vol: 0.6 });
    const u1 = stupenU(G.c);
    if (v.novy) {
      this.ui.float([x, Math.min(3, d.h) + 0.3, z], '+' + jm(v.k), '#f0dca0');
    }
    if (u1 > u0) {
      audio.sfx('level_up', { vol: 0.35 });
      this.ui.toast(STUPNE_U[u1][1], 'lampaU', 1);
    }
    // drobnosti se staví po řadě, velký kus stačí jednou
    this.v = null;
    if (this.jenKram && v.odkud?.kram) return this.close();
    if (v.novy && ULICE[v.k].b < 6 && G.can(cenaU(v.k))) this.novy(v.k);
    else this.vem(null);
    G.save();
  }
  /** Dlažba: tah kreslí, pravý tah maže. */
  private maluj(maz: boolean) {
    const G = this.G,
      a = this.bod(0),
      x = Math.floor(a.x) + 0.5,
      z = Math.floor(a.z) + 0.5,
      k = x + ',' + z;
    if (k === this.posl) return;
    this.posl = k;
    if (maz) {
      const p = G.city.props.find(p => !p.off && p.ul && DLAZBY.has(p.k) && Math.abs(p.x - x) < 0.3 && Math.abs(p.z - z) < 0.3),
        v = p && zvedniU(G, p);
      if (v) {
        rozeberU(G, v);
        audio.sfx('step_floor', { vol: 0.4 });
      }
      return;
    }
    const v = this.v!;
    if (smiU(G, v.k, x, z, this.r)) return;
    if (!polozU(G, { ...v, seed: 1 + Math.floor(Math.random() * 1e6) }, x, z, 0)) return void audio.sfx('locked', { vol: 0.2 });
    audio.sfx('step_floor', { vol: 0.6 });
  }
  private get kresli() {
    return !!this.v?.novy && DLAZBY.has(this.v.k);
  }
  down(ev: PointerEvent) {
    this.tah = { x: ev.clientX, y: ev.clientY, m: false, p: ev.button === 2, malo: this.kresli };
    this.posl = '';
    this.move(ev);
    if (this.tah?.malo && !this.tah.p) this.maluj(false);
  }
  move(ev: PointerEvent) {
    this.mys = [ev.clientX, ev.clientY];
    const t = this.tah;
    if (t && !t.m && Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 9) t.m = true;
    if (t?.malo) {
      if (t.m) this.maluj(t.p);
    } else if (t?.m) {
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
    if (!t) return;
    if (t.malo) {
      if (t.p && !t.m) return this.zpet();
      this.G.save();
      return this.draw();
    }
    if (t.m || ev.type === 'pointercancel') return;
    if (t.p) return this.zpet();
    this.klik();
  }
  /** Pravé tlačítko a Escape: napřed odložit, co drží, pak zavřít. */
  private zpet() {
    if (!this.v || this.jenKram) return this.close();
    this.vrat();
    this.vem(null);
    audio.sfx('close', { vol: 0.4 });
  }
  keydown(k: string): boolean {
    if (k === 'escape') this.zpet();
    else if (k === 'z' || k === 'enter') this.close();
    else if (k === 'b') this.cmd('d');
    else if (k === 'r') this.otoc();
    else if (k === 'q') {
      // kapátko: ještě jednu takovou
      const p = !this.v && this.pod;
      if (p && ULICE[p.k]) {
        if (!smiPostavit(this.G.c, p.k)) this.cmd('od:' + ULICE[p.k].od);
        else {
          this.cat = ULICE[p.k].g;
          this.novy(p.k);
        }
      }
    } else if (k === 'x' || k === 'delete' || k === 'backspace') this.rozeber();
    else if (k === 'tab') {
      const i = SKUPINY_U.findIndex(q => q[0] === this.cat);
      this.cmd('c:' + SKUPINY_U[(i + 1) % SKUPINY_U.length][0]);
    } else if (+k >= 1 && +k <= 9) {
      const q = (this.e.querySelectorAll('.sk')[+k - 1] as HTMLElement)?.dataset.s;
      if (q) this.cmd(q);
    } else return false;
    return true;
  }
  private lim() {
    const c = this.G.cam!,
      o = dvereU(this.G.c, this.G.city)!,
      d = Math.hypot(c.x - o[0], c.z - o[1]);
    if (d > DOSAH) {
      c.x = o[0] + ((c.x - o[0]) / d) * DOSAH;
      c.z = o[1] + ((c.z - o[1]) / d) * DOSAH;
    }
  }
  frame(dt: number) {
    if (!this.on) return;
    const G = this.G;
    if (G.mode === 'okno') return;
    // boj nebo cokoliv, co hráče odvolá: věc z ruky se vrátí na místo
    if (G.mode !== 'volno' || G.floor || !G.cam || G.rd) return this.close(false);
    // dvůr mezitím jede dál: jakmile materiál přibyde, přebarví se ceny i kus v ruce
    if ((this.tZ -= dt) <= 0) {
      this.tZ = 0.4;
      if (zasoba() !== this.zas) this.draw();
    }
    const [r, u] = this.pan;
    if (r || u) {
      const v = (dt * 13) / G.zoom;
      G.cam.x += (r - u) * v * 0.7;
      G.cam.z += (-r - u) * v * 0.7;
      this.lim();
    }
    // kamera dojíždí: věc se drží myši, i když se obraz pod ní hýbe
    if (this.mys) {
      const b = G.e.screenToPlane(this.mys[0], this.mys[1], 0);
      if (b.distanceToSquared(V) > 1e-4) {
        V.copy(b);
        this.hni();
      }
    }
  }
}
export const ULICECSS = `.uli .sk{width:116px}.uli .sk>i{inset:2px 8px 38px}.uli .sk b{max-width:112px;overflow:hidden;text-overflow:ellipsis}.uli .sk{width:116px}.uli .sk>i{inset:-2px 8px 34px}.uli .sk.zam>i{filter:grayscale(1) brightness(.45)}.uli .sk.zam span{color:var(--t3);font:13px 'PT Mono';gap:3px}.uli .sk.c4 span{font-size:11px;gap:1px}.uli .sk.c4 span .im{width:15px;height:15px}.uli .sk b{max-width:112px;overflow:hidden;text-overflow:ellipsis}@media(max-width:760px),(max-height:520px){.uli .stc{overflow-x:auto;scrollbar-width:none}.uli .stc>*{flex:none}.uli .stc .utl b{display:none}.uli .sk{width:100px}}`;
