// Vozidla na ulici: hráčova auta i vraky stojí tam, kde opravdu jsou, s vylepšeními a nákladem.
import * as THREE from 'three';
import type { Estate } from './estate';
import type { P2 } from './level';
import { GB } from '../render/geo';
import { rng, hash } from '../core/rng';
import { AUTA3D, DEF_AUTA } from './auta3d';
import { makeActor } from '../render/actors';
import { vTrati } from './trat-mesta';
import { poKoleji } from '../data/auta';
import { PLOSINA, ROZTEC, vuzZvenku } from './vagony3d';
import { kusyModelu, telaModelu, telaNaMiste, type Telo } from './teleso';
import { delkaNavic, strojeVpredu, zadStroje, zaStrojem } from './vlak-celek';
export interface Vuz {
  id: string;
  t: string;
  st: number;
  up: string[];
  vrak?: 1;
  /** naloženo 0–1 */ nak: number;
  /** visí na laně za tímhle autem */ za?: string;
  /** vagony za lokomotivou */ vag?: string[];
}
export interface Stani extends Vuz {
  x: number;
  z: number;
  ry: number;
  /** dlaždice, které mu patří: nic jiného na nich nestojí */ cs: number[];
  /** z nich ty, kde z něj opravdu něco stojí v cestě */ pl: number[];
  /** celé vozidlo po metrových sloupcích ve světě: [x0, z0, x1, z1, odspodu, dovrchu]. Na tohle se dá kliknout z očí */ telo: [
    ...Telo,
    number,
    number
  ][];
  /** nízké: přes něj je vidět a dá se střílet */ lo: 0 | 1;
  mesh: THREE.Mesh;
  /** sobi zapřažení vpředu */ sob?: ReturnType<typeof makeActor>[];
  /** kolik metrů vagonů stojí za ním */ zad?: number;
  /** kolik vozů se na kolej vešlo, zbytek je za městem */ videt?: number;
  /** dlaždice pod vagony, jsou i mezi obsazenými */ csv?: number[];
  /** loď stojí ve vodě: až odpluje, zůstane po ní zase voda */ vod?: Set<number>;
  k: string;
}
/** Odpojené vagony na konci odstavné koleje. */
export interface Odstavene {
  x: number;
  z: number;
  cs: number[];
  telo: Stani['telo'];
  /** kolik se jich sem vešlo, ostatní stojí za městem */ videt: number;
  mesh: THREE.Mesh;
  k: string;
}
export class Vozy {
  root = new THREE.Group();
  odst: Odstavene | null = null;
  L = new Map<string, Stani>();
  /** Políčka, která patří dvoru (stroje, pásy i mezera, kam pás teprve přijde): tam se neparkuje. */
  dvur: (x: number, z: number) => boolean = () => false;
  /** Kdo stojí na ulici: na lidech se neparkuje. */
  lide: () => { x: number; z: number }[] = () => [];
  constructor(
    public E: Estate,
    private mat: THREE.Material,
    /** kde bydlí hráč, ať mu auta stojí u domu */ private dum: P2 | null
  ) {}
  /** Volný obdélník kolem bodu, od nejbližšího. `od` = jak daleko od hráče nejblíž. */
  private misto(a: P2, w: number, d: number, me: P2, R: number, od = 1.5): { x: number; z: number; ry: number } | null {
    const L = this.E.lvl,
      U = new Set(this.lide().map(u => L.i(u.x, u.z))),
      ven = this.E.entries.map(e => e.out),
      ok = (x0: number, z0: number, W: number, D: number) => {
        // na kolejích se neparkuje
        if (vTrati(this.E, x0, z0, x0 + W, z0 + D)) return false;
        for (let z = z0 - 1; z <= z0 + D; z++)
          for (let x = x0 - 1; x <= x0 + W; x++) {
            if (!L.in(x, z) || x < 3 || z < 3 || x > L.w - 4 || z > L.h - 4) return false;
            const i = L.i(x, z);
            if (L.solid[i] || L.vozy?.has(i) || U.has(i) || this.dvur(x, z)) return false;
            if (Math.abs(x - me[0]) < od && Math.abs(z - me[1]) < od) return false;
          }
        return !ven.some(o => o[0] > x0 - 4 && o[0] < x0 + W + 4 && o[1] > z0 - 4 && o[1] < z0 + D + 4);
      };
    for (let r = 0; r < R; r++)
      for (let k = 0; k < Math.max(1, r * 8); k++) {
        const u = (k / Math.max(1, r * 8)) * Math.PI * 2,
          x = Math.round(a[0] + Math.cos(u) * r),
          z = Math.round(a[1] + Math.sin(u) * r);
        if (ok(x - (w >> 1), z - (d >> 1), w, d)) return { x: x - (w >> 1) + w / 2, z: z - (d >> 1) + d / 2, ry: 0 };
        if (w < 16 && ok(x - (d >> 1), z - (w >> 1), d, w)) return { x: x - (d >> 1) + d / 2, z: z - (w >> 1) + w / 2, ry: -Math.PI / 2 };
      }
    return null;
  }
  /** Přesně dané místo; null, když na něm už něco nebo někdo stojí. */
  private presne(q: { x: number; z: number; ry: number }, w: number, d: number, me: P2): { x: number; z: number; ry: number } | null {
    const L = this.E.lvl,
      [W, D] = Math.abs(Math.sin(q.ry)) > 0.5 ? [d, w] : [w, d],
      x0 = Math.round(q.x - W / 2),
      z0 = Math.round(q.z - D / 2),
      kdo = [me, ...this.lide().map(u => [u.x, u.z] as P2)];
    for (let z = z0; z < z0 + D; z++) for (let x = x0; x < x0 + W; x++) if (!L.in(x, z) || L.solid[L.i(x, z)] || L.vozy?.has(L.i(x, z))) return null;
    if (kdo.some(([x, z]) => x >= x0 && x < x0 + W && z >= z0 && z < z0 + D)) return null;
    return { x: x0 + W / 2, z: z0 + D / 2, ry: q.ry };
  }
  /** Vozidla po kolejích stojí za sebou na odstavné koleji, to nejbližší výjezdu první. Co se nevejde, stojí za městem. */
  private kolej(t: string, vag = 0): { x: number; z: number; ry: number } | null {
    const T = this.E.trat!,
      k = T.vyj,
      konec = k > 0 ? T.ao[0] : T.ao[1],
      d = DEF_AUTA[t],
      celek = d.w / 2 + zadStroje(t) + (vag ? PLOSINA + vag * ROZTEC : 0),
      // u výjezdu se nechává místo; kde je kolej krátká, stojí vlak až u něj, hlavně ať je vidět
      rez = Math.min(5, Math.max(1, Math.floor(T.ao[1] - T.ao[0] - celek)));
    let a = k > 0 ? T.ao[1] - rez : T.ao[0] + rez;
    for (const s of this.L.values())
      if (poKoleji(s.t)) a = Math[k > 0 ? 'min' : 'max'](a, (T.svisle ? s.z : s.x) - k * (DEF_AUTA[s.t].w / 2 + 0.8 + (s.zad || 0)));
    const m = a - (k * d.w) / 2;
    if ((m - (k * d.w) / 2 - konec) * k < 0) return null;
    return T.svisle ? { x: T.od, z: m, ry: (-k * Math.PI) / 2 } : { x: m, z: T.od, ry: k > 0 ? 0 : Math.PI };
  }
  /** Kde stojí vlak `id`, nebo kam by se postavil nový: celý u nádraží, jen stroj (vozy zůstanou za městem), nebo celý za městem. */
  naKoleji(t: string, vag: number, id?: string): 'kolej' | 'stroj' | 'mesto' {
    const T = this.E.trat;
    if (!T || !poKoleji(t)) return 'kolej';
    const s = id ? this.L.get(id) : undefined;
    if (id) return !s ? 'mesto' : (s.videt ?? vag) < vag ? 'stroj' : 'kolej';
    const p = this.kolej(t, vag);
    if (!p) return 'mesto';
    const kk = T.vyj,
      mista = ((T.svisle ? p.z : p.x) - (kk > 0 ? T.ao[0] : T.ao[1])) * kk - zadStroje(t);
    return Math.floor((mista - PLOSINA) / ROZTEC) < vag ? 'stroj' : 'kolej';
  }
  /** Srovná ulici se skutečností: co odjelo, zmizí, co přijelo, zaparkuje. Vrátí true, když se něco změnilo. */
  srovnej(V: Vuz[], me: P2, O: { v: string; n?: string }[] = []): boolean {
    let zmena = false;
    const lvl = this.E.lvl,
      pryc = (s: Stani) => {
        // co mezitím zabral stroj, zůstane pevné
        for (const i of s.cs) {
          if (!this.zabral(i)) lvl.solid[i] = lvl.low[i] = s.vod?.has(i) ? 1 : 0;
          lvl.vozy?.delete(i);
        }
        s.mesh.removeFromParent();
        s.mesh.geometry.dispose();
        this.L.delete(s.id);
        zmena = true;
      };
    // koho si uvážeš na lano, ten se přistaví k autu
    V = V.slice().sort((a, b) => +!!a.za - +!!b.za);
    for (const s of [...this.L.values()]) if (!V.some(v => v.id === s.id && (!v.za || v.za === s.za)) || s.cs.some(i => this.zabral(i))) pryc(s);
    const S0 = this.E.spots,
      kde = (t: string): P2 | null => {
        const s = S0.find(s => s.t === t);
        return s ? [Math.round(s.x), Math.round(s.z)] : null;
      },
      vjezd: P2 | null = this.E.auto ? [Math.round(this.E.auto.x), Math.round(this.E.auto.z)] : null;
    const klic = (v: Vuz) =>
      `${v.t}|${Math.round(v.st / 12)}|${v.up.join()}|${v.vrak || 0}|${v.za || ''}|${Math.round(v.nak * 4)}|${(v.vag || []).join()}`;
    // na koleji stojí vlaky těsně za sebou: když se jeden prodlouží, srovnají se všechny znovu
    const kol = [...this.L.values()].filter(s => poKoleji(s.t));
    if (this.E.trat && kol.some(s => V.some(v => v.id === s.id && klic(v) !== s.k))) kol.forEach(pryc);
    for (const v0 of V) {
      const k = klic(v0),
        s = this.L.get(v0.id);
      let v = v0;
      if (s && s.k === k) continue;
      const d = DEF_AUTA[v.t];
      if (!d) continue;
      let p: { x: number; z: number; ry: number } | null = s || null,
        cs = s?.cs || [];
      let vagC: number[] | undefined,
        vod = s?.vod;
      const lo = d.h < 1.3 ? 1 : 0;
      if (s) {
        s.mesh.removeFromParent();
        s.mesh.geometry.dispose();
        s.sob?.forEach(q => (q as any).dispose?.());
      } else {
        const A = (
            poKoleji(v.t)
              ? [kde('nadrazi'), kde('tovarna'), vjezd]
              : v.t === 'lod'
                ? [kde('pristav'), kde('nadrazi'), vjezd]
                : v.t === 'an2'
                  ? [kde('letiste'), kde('hriste'), vjezd, kde('ranni')]
                  : v.vrak
                    ? [kde('garaze'), kde('silnice'), vjezd, this.dum]
                    : [this.dum, vjezd, kde('garaze'), kde('silnice')]
          ).filter(Boolean) as P2[],
          r = rng(hash(v.id + v.t)),
          naKolej = !!this.E.trat && poKoleji(v.t),
          tahac = v.za ? this.L.get(v.za) : undefined;
        // ne před hráče, to by přes vrak nebylo vidět
        if (naKolej) p = this.kolej(v.t, v.vag?.length);
        // loď patří na vodu: k molu, a když je plno, čeká na širé vodě a není ji vidět
        const uMola = v.t === 'lod' && !v.vrak && this.E.kot;
        if (uMola) p = uMola.stani.find(q => ![...this.L.values()].some(s => s.x === q.x && s.z === q.z)) || null;
        // stroj, který tu hráč sám nahodil, zůstane stát tam, kde stál
        const stani = this.E.stani?.find(q => q.t === v.t);
        if (!v.vrak && stani) p = this.presne(stani, d.w, d.d, me);
        if (tahac) p = this.misto([Math.round(tahac.x), Math.round(tahac.z)], d.w, d.d, me, 12, 4.5);
        if (!p && !naKolej && !uMola) for (const a of A) if ((p = this.misto([a[0] + r.int(-3, 3), a[1] + r.int(3, 8)], d.w, d.d, me, 26))) break;
        if (!p) continue;
        const [W, D] = Math.abs(Math.sin(p.ry)) > 0.5 ? [d.d, d.w] : [d.w, d.d];
        cs = [];
        for (let z = 0; z < D; z++)
          for (let x = 0; x < W; x++) {
            const i = lvl.i(Math.round(p.x - W / 2) + x, Math.round(p.z - D / 2) + z);
            if (cs.includes(i)) continue;
            cs.push(i);
            if (uMola && lvl.solid[i]) (vod ||= new Set()).add(i);
            lvl.solid[i] = 1;
            lvl.low[i] = lo;
          }
      }
      // za lokomotivou stojí tolik vagonů, kolik se jich na odstavnou kolej vejde
      let zad = 0,
        za: string[] = [];
      const T = this.E.trat;
      let [pripL, zadL] = T && poKoleji(v.t) ? delkaNavic(v.up) : [0, 0];
      if ((v.vag?.length || pripL || zadL) && T && poKoleji(v.t)) {
        const kk = T.vyj,
          stred = T.svisle ? p!.z : p!.x;
        // ta samá kolej může patřit i dalším vlakům, které přijely dřív
        let konec = kk > 0 ? T.ao[0] : T.ao[1];
        for (const q of this.L.values())
          if (q.id !== v.id && poKoleji(q.t)) {
            const w = T.svisle ? q.z : q.x;
            if ((stred - w) * kk > 0) konec = Math[kk > 0 ? 'max' : 'min'](konec, w + (kk * DEF_AUTA[q.t].w) / 2 + kk);
          }
        const zs = zadStroje(v.t),
          mista = (stred - konec) * kk - zs,
          bez = (k: string) => (v = { ...v, up: v.up.filter(u => !u.startsWith(k)) });
        // na krátké koleji zůstane přípřež v depu, hlavní stroj ale musí být vidět
        if (pripL > mista) ((pripL = 0), bez('k:'));
        za = (v.vag || []).slice(0, Math.max(0, Math.floor((mista - pripL - PLOSINA) / ROZTEC)));
        // první vůz začíná až za nástupní plošinou
        if (za.length) pripL += PLOSINA;
        // postrk je vidět, jen když se za vozy vejde
        if (zadL && (za.length < (v.vag?.length || 0) || mista <= pripL + za.length * ROZTEC + zadL + 0.5)) ((zadL = 0), bez('z:'));
        const dl = pripL + za.length * ROZTEC + (zadL ? zadL + 0.5 : 0);
        zad = zs - d.w / 2 + dl;
        const L0 = lvl;
        cs = s ? cs.filter(i => !(s.csv || []).includes(i)) : cs;
        for (const i of s?.csv || []) if (!this.zabral(i)) L0.solid[i] = L0.low[i] = 0;
        const csv: number[] = [],
          // mezi vagony se dá prolézt: dlouhý vlak na nádraží nesmí rozdělit město na dvě půlky
          skulina = new Set(Array.from({ length: za.length + (zadL ? 1 : 0) }, (_, n) => Math.floor(stred - kk * (zs + pripL + n * ROZTEC))));
        for (let a = 0; a < dl; a++)
          for (let b = -1; b <= 1; b++) {
            const m = Math.round(stred - kk * (zs + 0.5 + a)),
              i = T.svisle ? L0.i(Math.floor(p!.x) + b, m) : L0.i(m, Math.floor(p!.z) + b);
            if (skulina.has(m)) continue;
            if (cs.includes(i) || csv.includes(i)) continue;
            csv.push(i);
            L0.solid[i] = 1;
          }
        cs = [...cs, ...csv];
        vagC = csv;
      }
      const g = new GB(hash(v.id));
      g.r = rng(hash(v.id));
      if (poKoleji(v.t) && T) {
        const vz = { st: v.st, up: v.up, vrak: !!v.vrak, nak: v.nak, on: false, bezKoleji: true, s: (hash(v.id) & 1023) + 1 };
        strojeVpredu(g, v.t, vz);
        zaStrojem(g, v.t, za, { ...vz, on: true });
      } else AUTA3D[v.t](g, rng(hash(v.id) + 1), { st: v.st, up: v.up, vrak: !!v.vrak, nak: v.nak, on: false, bezKoleji: !!this.E.trat });
      const m = new THREE.Mesh(g.build(), this.mat);
      m.position.set(p!.x, 0, p!.z);
      m.rotation.y = p!.ry;
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
      const sob = v.t === 'sobi' ? this.sobi(m) : undefined,
        pl = this.telo(v.t, m, cs, lo),
        telo = this.naKlik(v.t, m, cs);
      this.L.set(v.id, { ...v, x: p!.x, z: p!.z, ry: p!.ry, cs, pl, telo, lo, mesh: m, k, zad, videt: za.length, csv: vagC, vod, sob });
      zmena = true;
    }
    if (this.odstav(O)) zmena = true;
    if (zmena) this.lana();
    return zmena;
  }
  /** Odpojené vagony stojí na téže koleji až za vlaky. Přijel-li vlak, posunou se dál, a co se nevejde, stojí za městem. */
  private odstav(O: { v: string; n?: string }[]): boolean {
    const T = this.E.trat,
      L = this.E.lvl,
      kk = T?.vyj || 1;
    let od = T ? (kk > 0 ? T.ao[1] - 2 : T.ao[0] + 2) : 0;
    for (const s of this.L.values())
      if (T && poKoleji(s.t)) od = Math[kk > 0 ? 'min' : 'max'](od, (T.svisle ? s.z : s.x) - kk * (DEF_AUTA[s.t].w / 2 + 1.5 + (s.zad || 0)));
    const konec = T ? (kk > 0 ? T.ao[0] : T.ao[1]) : 0,
      n = T ? Math.max(0, Math.min(O.length, Math.floor(((od - konec) * kk) / ROZTEC))) : 0,
      k = n ? od + '|' + O.slice(0, n).map(o => o.v + ':' + (o.n || '')).join() : ''; // prettier-ignore
    if ((this.odst?.k || '') === k && !this.odst?.cs.some(i => this.zabral(i))) return false;
    if (this.odst) {
      const drzi = new Set([...this.L.values()].flatMap(s => s.cs));
      for (const i of this.odst.cs) {
        if (drzi.has(i)) continue;
        if (!this.zabral(i)) L.solid[i] = L.low[i] = 0;
        L.vozy?.delete(i);
      }
      this.odst.mesh.removeFromParent();
      this.odst.mesh.geometry.dispose();
      this.odst = null;
    }
    if (!n || !T) return true;
    const g = new GB(hash('odst' + k)),
      delka = n * ROZTEC,
      stred = od - (kk * delka) / 2,
      cs: number[] = [];
    O.slice(0, n).forEach((o, i) => vuzZvenku(g, o.v, delka / 2 - (i + 0.5) * ROZTEC, { up: o.n ? ['n:' + o.n] : [], i: 40 + i }));
    // mezi vagony se dá prolézt stejně jako mezi těmi ve vlaku
    for (let a = 0; a < delka - 0.6; a++) {
      if (a % ROZTEC >= ROZTEC - 1) continue;
      const m = Math.floor(od - kk * (a + 0.5));
      for (let b = -1; b <= 1; b++) {
        const i = T.svisle ? L.i(Math.floor(T.od) + b, m) : L.i(m, Math.floor(T.od) + b);
        if (cs.includes(i) || L.solid[i]) continue;
        cs.push(i);
        L.solid[i] = 1;
        L.low[i] = 0;
        (L.vozy ||= new Map()).set(i, []);
      }
    }
    const m = new THREE.Mesh(g.build(), this.mat),
      [x, z] = T.svisle ? [T.od, stred] : [stred, T.od];
    m.position.set(x, 0, z);
    m.rotation.y = T.svisle ? (-kk * Math.PI) / 2 : kk > 0 ? 0 : Math.PI;
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    const w = L.w,
      telo = cs.map(i => [i % w, Math.floor(i / w), (i % w) + 1, Math.floor(i / w) + 1, 0, 3.2] as Stani['telo'][0]);
    this.odst = { x, z, cs, telo, videt: n, mesh: m, k };
    return true;
  }
  /**
   * Parkuje na celém obdélníku, ale překáží jen to, co z něj stojí na zemi: pod křídlem letadla i podél korby se projde.
   * Vlak, loď a zapřažení sobi drží celé dlaždice. Vrátí ty, kudy se nejde.
   */
  private telo(t: string, m: THREE.Mesh, cs: number[], lo: 0 | 1): number[] {
    const L = this.E.lvl,
      mapa = (L.vozy ||= new Map()),
      cele = poKoleji(t) || t === 'lod' || t === 'sobi',
      d = DEF_AUTA[t],
      T = cele ? [] : telaNaMiste(telaModelu(m.geometry.attributes.position.array, d.w, d.d), { x: m.position.x, z: m.position.z, ry: m.rotation.y }),
      kusy = cs.map(i => {
        const x = (i % L.w) + L.ox,
          z = Math.floor(i / L.w) + L.oz;
        return T.map((q): Telo => [Math.max(x, q[0]), Math.max(z, q[1]), Math.min(x + 1, q[2]), Math.min(z + 1, q[3])]).filter(
          q => q[2] - q[0] > 0.03 && q[3] - q[1] > 0.03
        );
      }),
      nic = !kusy.some(k => k.length);
    return cs.filter((i, n) => {
      mapa.set(i, kusy[n]);
      const stoji = nic || kusy[n].length > 0;
      if (!this.zabral(i)) ((L.solid[i] = +stoji), (L.low[i] = stoji ? lo : 0));
      return stoji;
    });
  }
  private naKlik(t: string, m: THREE.Mesh, cs: number[]): Stani['telo'] {
    const d = DEF_AUTA[t],
      w = this.E.lvl.w,
      kde = { x: m.position.x, z: m.position.z, ry: m.rotation.y };
    // vlak je i s vozy delší než jeho stroj a loď sahá nad vodu: bere se celá obsazená plocha
    if (poKoleji(t) || t === 'lod')
      return cs.map(i => [i % w, Math.floor(i / w), (i % w) + 1, Math.floor(i / w) + 1, 0, Math.min(d.h, 3.2)] as Stani['telo'][0]);
    const K = kusyModelu(m.geometry.attributes.position.array, d.w, d.d, 0.03, 9);
    return telaNaMiste(
      K.map(q => [q[0], q[1], q[2], q[3]] as Telo),
      kde
    ).map((q, i) => [...q, K[i][4], K[i][5]]);
  }
  /** Bod vozidla, který je danému místu nejblíž. */
  kraj(s: { x: number; z: number; telo: Stani['telo'] }, x: number, z: number): P2 {
    let min = Infinity,
      o: P2 = [s.x, s.z];
    for (const q of s.telo) {
      const a = (q[0] + q[2]) / 2,
        b = (q[1] + q[3]) / 2,
        d = Math.hypot(a - x, b - z);
      if (d < min) ((min = d), (o = [a, b]));
    }
    return o;
  }
  /** Dva sobi před saněmi: stojí a čekají. */
  private sobi(m: THREE.Mesh) {
    return [-0.52, 0.52].map((z, i) => {
      const q = makeActor({ kind: 'jelen', seed: 7 + i } as any);
      q.root.position.set(1.5 + i * 0.12, 0, z);
      q.root.rotation.y = Math.PI / 2;
      q.play('idle', { speed: 0.9 + i * 0.12 });
      q.update(i * 1.7);
      m.add(q.root);
      return q;
    });
  }
  /** Sobi dýchají, jen když jsou hráči na dohled. */
  krok(dt: number, x: number, z: number) {
    for (const s of this.L.values()) if (s.sob && Math.hypot(s.x - x, s.z - z) < 34) for (const q of s.sob) q.update(dt);
  }
  private lano?: THREE.Mesh;
  /** Provaz mezi autem a vrakem, který potáhne. Leží na zemi, ať je vidět, že k sobě patří. */
  private lana() {
    this.lano?.removeFromParent();
    this.lano?.geometry.dispose();
    this.lano = undefined;
    const g = new GB('lano');
    let je = false;
    for (const s of this.L.values()) {
      const a = s.za ? this.L.get(s.za) : undefined;
      if (!a || Math.hypot(a.x - s.x, a.z - s.z) > 14) continue;
      const kraj = (q: Stani, k: Stani): [number, number] => {
          // konec vozidla, který je blíž tomu druhému
          const d = DEF_AUTA[q.t],
            p = d.w / 2 - 0.15,
            c = Math.cos(q.ry),
            e = -Math.sin(q.ry);
          return Math.hypot(q.x + c * p - k.x, q.z + e * p - k.z) < Math.hypot(q.x - c * p - k.x, q.z - e * p - k.z)
            ? [q.x + c * p, q.z + e * p]
            : [q.x - c * p, q.z - e * p];
        },
        A = kraj(a, s),
        B = kraj(s, a),
        m: [number, number, number][] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8,
          v = Math.sin(t * Math.PI);
        m.push([A[0] + (B[0] - A[0]) * t + v * 0.18, 0.42 - Math.min(0.37, v * 0.6), A[1] + (B[1] - A[1]) * t]);
      }
      g.tube(m, 0.035, '#a08a5c');
      je = true;
    }
    if (!je) return;
    this.lano = new THREE.Mesh(g.build(), this.mat);
    this.lano.castShadow = true;
    this.root.add(this.lano);
  }
  private zabral(i: number) {
    const w = this.E.lvl.w;
    return this.dvur(i % w, Math.floor(i / w));
  }
  /** Mřížka se počítala znovu: auta v ní zase stojí. Vrátí true, když některé stojí tam, kde se právě postavilo. */
  usad(): boolean {
    const { solid, low } = this.E.lvl;
    let vadi = false;
    for (const s of this.L.values())
      for (const i of s.cs) {
        if (this.zabral(i)) vadi = true;
        else if (s.pl.includes(i)) ((solid[i] = 1), (low[i] = s.lo));
      }
    for (const i of this.odst?.cs || []) this.zabral(i) ? (vadi = true) : (solid[i] = 1);
    return vadi;
  }
  /** Dlaždice pod všemi auty a vraky. */
  pod(): number[] {
    return [...this.L.values()].flatMap(s => s.cs).concat(this.odst?.cs || []);
  }
  /** Vozidlo pod dlaždicí. */
  na(x: number, z: number): Stani | null {
    const i = this.E.lvl.i(x, z);
    for (const s of this.L.values()) if (s.cs.includes(i)) return s;
    return null;
  }
  dispose() {
    this.odst?.mesh.geometry.dispose();
    for (const s of this.L.values()) s.mesh.geometry.dispose();
    this.L.clear();
    this.root.removeFromParent();
  }
}
