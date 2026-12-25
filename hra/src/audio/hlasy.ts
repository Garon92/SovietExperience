// Hlasy: mumlání beze slov. Každé semínko je jeden člověk: pořád stejná výška, ústa i zvyky, jen slabiky se mění.
import { clamp, rng } from '../core/rng';
import type { Engine } from './engine';

export type Mluva = {
  zena?: boolean;
  vek?: number;
  /** −1 zlý nebo smutný, 0 klidný, 1 veselý */ nalada?: number;
  n?: number;
  /** kolikátá věta: stejné číslo = slovo od slova totéž; bez něj pokaždé něco jiného */ co?: number;
  /** 1 = určitě otázka, 0 = určitě ne */ otazka?: 0 | 1;
  /** násobek rychlosti řeči */ tempo?: number;
  /** kolik dechu je v hlase navíc (0–1) */ dech?: number;
  /** násobek výšky hlasu */ vyska?: number;
  vol?: number;
  pan?: number;
};
/** Samohlásky: tři formanty mužských úst. */
const USTA: Record<string, number[]> = {
  a: [700, 1220, 2550],
  e: [510, 1750, 2500],
  i: [330, 2150, 2850],
  o: [470, 860, 2450],
  u: [350, 700, 2300],
  y: [370, 1450, 2350]
};
/** Rozptyl souhlásek před samohláskou: [výška, jakost, síla, délka]; m a n jen zavřou ústa. */
const SOUHL: Record<string, number[]> = {
  s: [5200, 0.9, 0.5, 0.075],
  c: [3100, 1.1, 0.55, 0.06],
  k: [1700, 1.6, 0.6, 0.022],
  t: [3700, 1, 0.55, 0.016],
  p: [650, 0.8, 0.7, 0.018],
  ch: [1300, 1.2, 0.42, 0.07],
  m: [0, 0, 0, 0.055],
  n: [0, 0, 0, 0.045],
  '': [0, 0, 0, 0.02]
};
const kolikrat = new Map<string, number>();

/** Naplánuje repliku a vrátí, jak dlouho trvá. `out` = kam zní (rádio má vlastní řetěz). */
export function mluv(e: Engine, out: AudioNode, t0: number, seed: string | number, o: Mluva = {}): number {
  const c = e.c,
    id = String(seed),
    // kdo to je: vlastnosti závisejí jen na semínku a zadání
    k = rng('hlas' + id),
    vek = o.vek ?? k.int(22, 60),
    zena = o.zena ?? k.ch(0.5),
    dite = vek < 14,
    star = clamp((vek - 58) / 22),
    zaklad = dite ? k.f(250, 330) - vek * 4 : zena ? k.f(176, 232) * (1 - star * 0.12) : k.f(92, 138) * (1 + star * 0.16),
    usta = (dite ? 1.34 - vek * 0.012 : zena ? 1.17 : 1) * k.f(0.94, 1.07),
    tempo = k.f(0.85, 1.18) * (1 - star * 0.22) * (dite ? 1.12 : 1) * (o.tempo || 1),
    chrapot = clamp(k.f(0, 0.5) + star * 0.4 - (zena || dite ? 0.15 : 0)),
    zpev = k.f(0.7, 1.5),
    oblib = [k.pick(['a', 'e', 'o']), k.pick(['a', 'u', 'y', 'e']), k.pick(['i', 'o', 'a'])],
    sykot = k.pick(['s', 'c', 'ch', 'k']);
  // co zrovna říká: pokaždé něco jiného, pokud si o větu někdo neřekl
  const x = o.co ?? (kolikrat.get(id) || 0) + 1;
  if (o.co === undefined) kolikrat.set(id, x);
  const r = rng('rec' + id + '#' + x),
    nal = clamp(o.nalada ?? 0, -1, 1),
    zly = Math.max(0, -nal),
    n = Math.max(1, Math.min(14, o.n || r.int(2, 5))),
    sama = r.ch(0.22 + nal * 0.1),
    otazka = o.otazka === undefined ? sama : !!o.otazka,
    f0 = zaklad * (1 + nal * 0.09) * (o.vyska || 1),
    os = c.createOscillator(),
    chv = c.createOscillator(),
    hl = e.g(0),
    vyst = e.g((o.vol ?? 1) * 0.7),
    F = [0, 1, 2].map(i => e.flt('bandpass', 500 * (i + 1), [5.5, 8, 9][i])),
    sum = c.createBufferSource(),
    sf = e.flt('bandpass', 2000, 1),
    sg = e.g(0),
    dech = e.g(0.05 + chrapot * 0.12 + (o.dech || 0) * 0.3);
  os.setPeriodicWave(e.w.hrdlo);
  chv.frequency.value = star > 0.3 ? 5.6 : 4.8;
  chv.connect(e.g(10 + star * 45)).connect(os.detune);
  const sila = [1, 0.95 + nal * 0.15, 0.42 + zly * 0.2];
  F.forEach((f, i) => {
    os.connect(f);
    f.connect(e.g(sila[i])).connect(hl);
  });
  // trocha hlasivek přímo, aby hlas nezněl jako z píšťaly
  os.connect(e.flt('lowpass', 420, 0.7))
    .connect(e.g(0.26))
    .connect(hl);
  sum.buffer = e.bank.hiss();
  sum.loop = true;
  sum.connect(dech).connect(F[1]);
  sum.connect(sf).connect(sg).connect(vyst);
  hl.connect(vyst);
  let cil: AudioNode = out;
  if (o.pan) {
    const p = c.createStereoPanner();
    p.pan.value = clamp(o.pan, -1, 1);
    p.connect(out);
    cil = p;
  }
  vyst.connect(e.flt('lowpass', 5200 - star * 1400, 0.7)).connect(cil);
  let t = t0;
  hl.gain.setValueAtTime(0, t);
  const intonace = (i: number) => {
    const u = n > 1 ? i / (n - 1) : 1;
    return (otazka ? -1 + u * u * 5 : 2.2 - u * 4.4) * zpev * (1 + nal * 0.5) + r.f(-1.2, 1.2) * zpev;
  };
  for (let i = 0; i < n; i++) {
    const posl = i === n - 1,
      sh = r.ch(0.16) ? sykot : r.pick(['m', 'n', 't', 'p', 'k', '', 'n', 'm', 's']),
      [sF, sQ, sG, sD] = SOUHL[sh],
      v = USTA[r.ch(0.45) ? oblib[i % 3] : r.pick(['a', 'e', 'i', 'o', 'u', 'y', 'a', 'e'])],
      v2 = USTA[r.pick(['a', 'e', 'o', 'y'])],
      d = ((r.f(0.085, 0.15) * (posl ? 1.55 : r.ch(0.2) ? 1.35 : 1)) / tempo) * (1 + zly * -0.12),
      dur = Math.max(0.07, d),
      f = f0 * 2 ** (intonace(i) / 12),
      g = r.f(0.75, 1) * (posl && !otazka ? 0.78 : 1) * (1 + zly * 0.25);
    if (sG) {
      sf.frequency.setValueAtTime(sF * Math.sqrt(usta), t);
      sf.Q.setValueAtTime(sQ, t);
      sg.gain.setValueAtTime(0, t);
      sg.gain.linearRampToValueAtTime(sG * 4, t + sD * 0.25);
      sg.gain.setTargetAtTime(0, t + sD * 0.6, sD * 0.25);
    } else if (sh) {
      // nosovka: zavřená ústa, zní jen spodek
      F[0].frequency.setTargetAtTime(270 * usta, t, 0.012);
      F[1].frequency.setTargetAtTime(1050 * usta, t, 0.012);
      hl.gain.setTargetAtTime(g * 0.4, t, 0.012);
    }
    const a = t + sD;
    os.frequency.setTargetAtTime(f * 0.97, t, 0.02);
    os.frequency.setTargetAtTime(f, a, 0.03);
    os.frequency.setTargetAtTime(f * (posl ? (otazka ? 1.13 : 0.86) : 0.98), a + dur * 0.55, dur * 0.4);
    F.forEach((q, j) => {
      q.frequency.setTargetAtTime(v[j] * usta, a, 0.016);
      if (dur > 0.14) q.frequency.setTargetAtTime((v[j] * 0.6 + v2[j] * 0.4) * usta, a + dur * 0.6, 0.04);
    });
    hl.gain.setTargetAtTime(g, a, 0.014);
    hl.gain.setTargetAtTime(g * 0.72, a + dur * 0.5, dur * 0.3);
    hl.gain.setTargetAtTime(posl ? 0 : g * r.f(0.05, 0.3), a + dur, posl ? 0.05 : 0.018);
    t = a + dur + (posl ? 0 : r.ch(0.12) ? 0.09 : 0.012);
  }
  // chrapot: občasné zaškobrtnutí hlasivek
  if (chrapot > 0.35) for (let q = t0 + 0.05; q < t; q += r.f(0.03, 0.12)) os.detune.setTargetAtTime(r.f(-60, 60) * chrapot, q, 0.004);
  const konec = t + 0.3;
  for (const s of [os, chv]) {
    s.start(t0);
    s.stop(konec);
  }
  sum.start(t0, k() * 1.5);
  sum.stop(konec);
  os.onended = () => {
    vyst.disconnect();
    cil.disconnect !== undefined && cil !== out && cil.disconnect();
  };
  return konec - t0;
}
