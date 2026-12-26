// Jak zní vlastní vlak: valení kol, výfuky páry podle rychlosti, naftový motor, turbína, spřáhla a vrzání vozů. Uvnitř tlumeně, zvenku naplno.
import { clamp } from '../core/rng';
import type { Engine } from './engine';
import { FX } from './sfx';

export interface VlakZ {
  /** hlavní lokomotiva */ t: string;
  /** rychlost: 0 stojí, 1 obvyklá, s lepším strojem i víc */ v: number;
  /** stupeň stroje a odpružení, 0–3 */ stroj: number;
  odpr: number;
  /** další lokomotivy: vpředu a vzadu */ vpredu?: string[];
  vzadu?: string[];
  /** z čeho je souprava a ve kterém voze hráč stojí */ vag?: string[];
  kde?: number;
  /** pancíř stroje a vozů, zbraně, topení, řetězy: 0–3 */ pancir?: number;
  opan?: number;
  zbrane?: number;
  kamna?: number;
  retezy?: boolean;
  /** jak je stroj ojetý, 0–1 */ ojety?: number;
  /** hráč se dívá zvenku; `celo` = jak blízko je kamera ke stroji, 0–1 */ venku?: boolean;
  celo?: number;
  /** z jaké dálky, 0–1 */ k?: number;
}
interface Smy {
  g: GainNode;
  zdr: AudioBufferSourceNode | null;
  v: number;
  r: number;
}
const PARA = new Set(['parni', 'obrneny']);
/** Čím stroj zní, když nejede na páru: smyčka, síla, výška naprázdno, za jízdy a při zabrání. */
const MOTOR: Record<string, [string, number, number, number, number]> = {
  motorova: ['v_motorak', 0.85, 0.7, 0.5, 0.32],
  vlak: ['v_diesel', 1, 0.62, 0.3, 0.34],
  kolos: ['v_kolos', 1.15, 0.72, 0.2, 0.26]
};
/** Co je slyšet z vozů: smyčka, síla uvnitř ve vedlejším voze a zvenku. Co ve voze zní z věcí samo, tu není. */
const VUZ: Record<string, [string, number, number]> = {
  elektrarna: ['v_agregat', 0.95, 0.5],
  cisterna: ['v_nadrz', 0.9, 0.4],
  jidelni: ['v_nadobi', 0.8, 0],
  lekarsky: ['v_nadobi', 0.42, 0],
  salonni: ['v_nadobi', 0.36, 0],
  jerabovy: ['v_retezy', 0.8, 0.6],
  delovy: ['v_retezy', 0.5, 0.42],
  obranny: ['v_retezy', 0.42, 0.3],
  dilna: ['v_retezy', 0.5, 0.12],
  lazne: ['v_trubky', 1, 0]
};
/** Kolik metrů ujede mezi dvěma výfuky; ve skutečnosti míň, ale tohle se dá poslouchat hodiny. */
const VYFUK = 3.1,
  /** obvyklá rychlost v metrech za vteřinu */ MS = 15;
/** Jeden parní stroj: kdy přijde další výfuk, jak rychle a hluboko bije a odkud je slyšet. */
interface Para {
  t: string;
  dal: number;
  n: number;
  tempo: number;
  hloub: number;
  v: number;
}
export class Vlak {
  private o: VlakZ | null = null;
  private L = new Map<string, Smy>();
  /** stroj a kola mají každý svoje stěny */ private stroj: BiquadFilterNode;
  private kola: BiquadFilterNode;
  private vse: GainNode;
  private P: Para[] = [];
  private klic = '';
  private dalR = 0;
  private brzdi = 0;
  private min = 0;
  private plyn = 0;
  private t = 0;
  private konec = 0;
  constructor(private e: Engine) {
    this.stroj = e.flt('lowpass', 900, 0.6);
    this.kola = e.flt('lowpass', 2600, 0.6);
    this.vse = e.g(0);
    this.stroj.connect(this.vse);
    this.kola.connect(this.vse);
    this.vse.connect(e.okol);
  }
  get zni() {
    return this.L.size > 0;
  }
  /** Volat klidně každý snímek; `null` = vlak tu není. */
  set(o: VlakZ | null) {
    if (o && !this.o) {
      const co = ['v_sprahla', 'v_vrz', 'v_syk', ...([o.t, ...(o.vpredu || []), ...(o.vzadu || [])].some(t => PARA.has(t)) ? ['v_buch'] : [])];
      this.e.bank.warm(co.flatMap(n => Array.from({ length: FX[n].n }, (_, i) => `fx ${n} ${i}`)));
      this.min = o.v;
    }
    this.o = o;
  }
  private smy(n: string, v: number, r: number, kam: AudioNode, tc = 0.35) {
    const { e } = this,
      t = e.c.currentTime;
    let x = this.L.get(n);
    if (!x) {
      if (v < 0.005) return;
      const y: Smy = (x = { g: e.g(0), zdr: null, v: 0, r });
      y.g.connect(kam);
      this.L.set(n, y);
      // za mřížkou je pořadí, dva stejné stroje hrají jednu smyčku každý jinak
      const smy = 'okl ' + n.split('#')[0];
      e.bank.when(smy, () => {
        if (this.L.get(n) !== y) return;
        const s = (y.zdr = e.c.createBufferSource());
        s.buffer = e.bank.get(smy);
        s.loop = true;
        s.playbackRate.value = y.r;
        s.connect(y.g);
        s.start(e.c.currentTime, Math.random() * s.buffer.duration);
      });
    }
    if (Math.abs(v - x.v) > 0.004) x.g.gain.setTargetAtTime((x.v = v), t, tc);
    if (Math.abs(r - x.r) > 0.004) {
      x.r = r;
      x.zdr?.playbackRate.setTargetAtTime(r, t, tc);
    }
  }
  private kus(n: string, i: number, t: number, v: number, r: number, kam: AudioNode) {
    const { e } = this,
      k = `fx ${n} ${i % FX[n].n}`;
    if (!e.bank.ok(k)) return;
    const s = e.c.createBufferSource(),
      g = e.g(v);
    s.buffer = e.bank.get(k);
    s.playbackRate.value = r;
    s.connect(g).connect(kam);
    s.onended = () => g.disconnect();
    s.start(t);
  }
  private ticho() {
    for (const [n, x] of this.L) {
      x.zdr?.stop();
      x.g.disconnect();
      this.L.delete(n);
    }
  }
  tick() {
    const { e, o } = this,
      t = e.c.currentTime,
      dt = clamp(t - this.t, 0, 0.5);
    this.t = t;
    if (!o) {
      if (!this.L.size) return;
      if (!this.konec) {
        this.konec = t + 2.4;
        this.vse.gain.setTargetAtTime(0, t, 0.5);
      } else if (t > this.konec) {
        this.ticho();
        this.konec = 0;
      }
      return;
    }
    this.konec = 0;
    const ven = o.venku ? 1 : 0,
      v = clamp(o.v, 0, 1.6),
      jede = v > 0.015,
      zr = (v - this.min) / Math.max(0.02, dt || 0.1),
      vag = o.vag || [],
      N = vag.length,
      kde = clamp(o.kde ?? 0, 0, Math.max(0, N - 1)),
      pan = o.pancir || 0,
      opan = o.opan || 0,
      celo = o.celo ?? 1,
      vpredu = o.vpredu || [],
      vzadu = o.vzadu || [],
      // těžká souprava se rozjíždí a zní níž
      tiha = clamp((N + 4 * vpredu.length + 4 * vzadu.length) / 24 + 0.12 * Math.max(pan, opan), 0, 1),
      // jak je který konec vlaku daleko od hráče nebo od kamery
      A = ven ? 0.45 + 0.55 * celo : 1 / (1 + 0.24 * kde),
      B = ven ? 1 - 0.7 * celo : 1 / (1 + 0.24 * (N - 1 - kde));
    // plyn: při rozjezdu naplno, ustálená jízda si vezme polovinu, brzdění nic
    const chce = !jede ? 0 : clamp(0.42 + zr * 5, 0.06, 1);
    this.plyn += clamp(chce - this.plyn, -0.9 * dt, 1.4 * dt);
    this.brzdi += clamp((jede && zr < -0.03 ? clamp(-zr * 6) : 0) - this.brzdi, -3 * dt, 2 * dt);
    const plyn = this.plyn;
    this.vse.gain.setTargetAtTime((ven ? 1 : 0.62) * (o.k ?? 1), t, 0.35);
    // pláty a zavřené okenice pohltí výšky, dole zůstane jen dunění
    this.stroj.frequency.setTargetAtTime(ven ? 9000 : (950 + 350 * plyn) * (1 - 0.13 * opan), t, 0.3);
    this.kola.frequency.setTargetAtTime(ven ? 7000 : (2700 - 420 * o.odpr) * (1 - 0.16 * opan), t, 0.3);
    const tis = [1, 0.84, 0.66, 0.46][o.odpr];
    this.smy('v_valeni', 1.15 * tis * (1 + 0.25 * tiha) * Math.min(1.2, v) ** 0.8, (0.55 + 0.5 * v) * (1 - 0.14 * tiha), this.kola);
    // ——— stroje: každý hraje za sebe, dva stejné se o kousek rozcházejí ———
    const stroje = [{ t: o.t, k: A }, ...vpredu.map(t => ({ t, k: A * 0.82 })), ...vzadu.map(t => ({ t, k: B * 0.8 }))],
      klic = stroje.map(s => s.t).join();
    if (klic !== this.klic) {
      this.klic = klic;
      this.P = stroje
        .filter(s => PARA.has(s.t))
        .map((s, i) => ({
          t: s.t,
          dal: 0,
          n: i,
          tempo: (s.t === 'obrneny' ? 1.22 : 1) * [1, 1.035, 0.972, 1.06][i % 4],
          hloub: (s.t === 'obrneny' ? 0.84 : 1) * [1, 0.92, 1.06, 0.88][i % 4],
          v: 1
        }));
      for (const [n, x] of this.L)
        if (/^v_(motorak|diesel|kolos|kotel|pumpa|trakce)/.test(n) && !stroje.some((s, i) => n.endsWith('#' + i + s.t))) this.umlc(n, x, t);
    }
    let ip = 0;
    stroje.forEach((s, i) => {
      const id = '#' + i + s.t,
        roz = [1, 0.965, 1.03, 0.94][i % 4];
      if (PARA.has(s.t)) {
        this.P[ip++].v = s.k;
        this.smy('v_kotel' + id, (ven ? 0.7 : 0.45 - 0.2 * Math.min(1, v)) * s.k, (s.t === 'obrneny' ? 0.86 : 1) * roz, this.stroj);
        return;
      }
      const [smy, sila, r0, rv, rp] = MOTOR[s.t] || MOTOR.vlak,
        // seřízený stroj běží hladčeji, starý na volnoběh skoro chcípá
        r = r0 + (i ? 0 : 0.04 * o.stroj) + rv * Math.min(1.3, v) + rp * plyn;
      this.smy(smy + id, sila * (0.5 + 0.55 * plyn) * s.k, r * roz, this.stroj, 0.5);
      // drezína bez pružin: každý čep v ní skřípe
      if (s.t === 'motorova')
        this.smy(
          'v_pumpa' + id,
          (jede ? 0.75 : 0) * s.k * [1, 0.6, 0.3, 0.12][o.odpr] * (1 - 0.15 * o.stroj),
          0.55 + 0.75 * Math.min(1.3, v),
          this.stroj
        );
      else
        this.smy(
          'v_trakce' + id,
          (jede ? 0.2 + 0.55 * plyn : 0) * s.k,
          (0.34 + 0.85 * Math.min(1.4, v)) * roz * (s.t === 'kolos' ? 0.72 : 1),
          this.stroj,
          0.5
        );
    });
    // výfuky se plánují kousek dopředu, ať drží rytmus
    if (jede)
      for (const p of this.P) {
        const krok = Math.max(0.17, VYFUK / (MS * Math.max(0.045, v))) * p.tempo;
        if (p.dal < t) p.dal = t + 0.05 + (p === this.P[0] ? 0 : krok * 0.45);
        // rozjíždí se: výfuk naplánovaný ještě pomalu přijde dřív
        else if (p.dal > t + 0.32 + krok) p.dal = t + 0.32 + krok * 0.6;
        while (p.dal < t + 0.32) {
          this.kus(
            'v_buch',
            p.n++,
            p.dal,
            (0.34 + 0.62 * plyn) * (ven ? 1 : 0.85) * p.v,
            p.hloub * (1 - 0.06 * tiha) * (0.96 + Math.random() * 0.05),
            this.stroj
          );
          p.dal += krok * (0.985 + Math.random() * 0.03);
        }
      }
    // přeplňování píská jen při zabrání, turbína pořád
    const tu = [0, 0, 0.42 * plyn ** 1.5, 0.3 + 0.55 * plyn][o.stroj];
    this.smy(
      'v_turbo',
      (!jede && o.stroj < 3 ? 0 : tu * (ven ? 1 : 0.8)) * A,
      (0.5 + 0.3 * Math.min(1.4, v) + 0.4 * plyn) * (o.t === 'motorova' ? 1.25 : o.t === 'kolos' ? 0.74 : 1),
      this.stroj,
      0.7
    );
    // ——— pancíř, zbraně a vozy ———
    const jizda = Math.min(1.2, v) ** 0.7;
    this.smy(
      'v_pancir',
      ([0, 0.24, 0.6, 1][pan] * 0.7 * A + [0, 0.22, 0.55, 0.95][opan]) * jizda * (0.6 + 0.4 * tis),
      0.82 + 0.2 * v,
      this.kola,
      0.6
    );
    const H: Record<string, number> = {};
    vag.forEach((id, i) => {
      const w = VUZ[id];
      if (!w) return;
      const d = Math.abs(i - kde),
        // vlastní vůz naplno, vedlejší přes přepážku, zvenku podle toho, kde je kamera
        k = ven ? w[2] / (1 + 0.5 * Math.abs(i - (1 - celo) * (N - 1))) : w[1] * (d ? 0.24 / d : 1);
      H[w[0]] = Math.max(H[w[0]] || 0, k);
    });
    const zb = o.zbrane || 0;
    if (zb || o.retezy) H.v_retezy = Math.max(H.v_retezy || 0, 0.1 * zb + (o.retezy ? (ven ? 0.55 : 0.3 * A) : 0));
    if ((o.kamna || 0) > 1 && !ven) H.v_trubky = Math.max(H.v_trubky || 0, 0.5);
    for (const n of ['v_agregat', 'v_nadrz', 'v_nadobi', 'v_retezy', 'v_trubky']) {
      // co cinká a řinčí, na místě mlčí; agregát a trubky jedou pořád
      const stale = n === 'v_agregat' || n === 'v_trubky';
      this.smy(
        n,
        (H[n] || 0) * (stale ? 1 : jizda * (n === 'v_nadobi' || n === 'v_retezy' ? 0.35 + 0.65 * tis : 1)),
        stale ? 1 : 0.94 + 0.08 * v,
        this.vse,
        0.6
      );
    }
    // ——— brzdy, spřáhla a vrzání ———
    this.smy(
      'v_brzda',
      this.brzdi * (0.35 + 0.65 * (1 - Math.min(1, v))) * (ven ? 1 : 0.6),
      (0.86 + 0.25 * Math.min(1, v)) * (1 - 0.18 * tiha),
      this.kola,
      0.18
    );
    // rozjezd natáhne spřáhla, zastavení je srazí k sobě a stroj si oddychne
    const rozjezd = this.min < 0.012 && v >= 0.012,
      stop = this.min > 0.012 && v <= 0.012;
    if ((rozjezd || stop) && (N || vpredu.length || vzadu.length))
      this.kus(
        'v_sprahla',
        (Math.random() * 3) | 0,
        t + 0.04,
        (ven ? 0.9 : 0.6) * (0.75 + 0.35 * tiha),
        (1 - 0.2 * tiha) * (0.95 + Math.random() * 0.1),
        this.kola
      );
    if (rozjezd || stop)
      this.kus(
        'v_syk',
        stop ? 0 : 1,
        t + (stop ? 0.35 : 0),
        (ven ? 0.8 : 0.42) * (o.t === 'motorova' ? 0.3 : 1),
        o.t === 'kolos' ? 0.8 : 1,
        this.stroj
      );
    if (v > 0.25 && t > this.dalR) {
      const star = o.ojety || 0;
      if (this.dalR)
        this.kus(
          'v_vrz',
          (Math.random() * 4) | 0,
          t + 0.02,
          (0.35 + Math.random() * 0.4) * tis * (1 + 0.4 * star) * (ven ? 0.6 : 1),
          (0.85 + Math.random() * 0.3) * (1 - 0.12 * opan * 0.5),
          this.vse
        );
      this.dalR = t + (3 + Math.random() * 9) * (1 + o.odpr * 0.8) * (1 - 0.5 * star);
    }
    this.min = v;
  }
  /** Stroj, který už ve vlaku není, dozní. */
  private umlc(n: string, x: Smy, t: number) {
    x.g.gain.setTargetAtTime(0, t, 0.2);
    try {
      x.zdr?.stop(t + 1.2);
    } catch {}
    setTimeout(() => x.g.disconnect(), 1400);
    this.L.delete(n);
  }
}
