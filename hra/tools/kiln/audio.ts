// Zvuková dílna: poslech scén a efektů, vykreslení do WAV rychleji než v reálném čase, zátěžová zkouška naživo.
import { audio, bank, go, peek, SCENES, type Scene, type Sfx } from '../../src/audio/audio';
import { Bank } from '../../src/audio/bank';
import { Engine, Pad, type Par, Scn } from '../../src/audio/engine';
import { FX } from '../../src/audio/sfx';
import * as score from '../../src/audio/score';
import { HP, HS } from '../../src/audio/dsp';
const W = window as any,
  banks = new Map<number, Bank>();
const wav = (ch: Float32Array[], sr: number) => {
  const n = ch[0].length,
    k = ch.length,
    b = new ArrayBuffer(44 + n * k * 4),
    d = new DataView(b),
    s = (o: number, t: string) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF');
  d.setUint32(4, 36 + n * k * 4, true);
  s(8, 'WAVEfmt ');
  d.setUint32(16, 16, true);
  d.setUint16(20, 3, true);
  d.setUint16(22, k, true);
  d.setUint32(24, sr, true);
  d.setUint32(28, sr * k * 4, true);
  d.setUint16(32, k * 4, true);
  d.setUint16(34, 32, true);
  s(36, 'data');
  d.setUint32(40, n * k * 4, true);
  const f = new Float32Array(b, 44);
  for (let c = 0; c < k; c++) for (let i = 0; i < n; i++) f[i * k + c] = ch[c][i];
  return b;
};
const save = async (name: string, body: BodyInit) => {
  const r = await fetch('/save?path=.tmp/audio/' + name, { method: 'POST', body });
  if (!r.ok) throw new Error('uložení ' + name);
};
// kolik zdrojů zní najednou
let V: { a: number; b: number; k: string }[] = null;
const P = AudioScheduledSourceNode.prototype,
  st0 = P.start,
  sp0 = P.stop,
  bs0 = AudioBufferSourceNode.prototype.start;
const mark = (n: any, t: number) => {
  if (V) {
    n.__v = { a: Math.max(t || 0, n.context.currentTime), b: Infinity, k: n instanceof OscillatorNode ? 'osc' : 'buf' };
    if (n.buffer && !n.loop) n.__v.b = n.__v.a + n.buffer.duration / n.playbackRate.value;
    V.push(n.__v);
  }
};
P.start = function (t) {
  mark(this, t);
  return st0.call(this, t);
};
AudioBufferSourceNode.prototype.start = function (...a: any[]) {
  mark(this, a[0]);
  return bs0.apply(this, a);
};
P.stop = function (t) {
  if ((this as any).__v) (this as any).__v.b = Math.min((this as any).__v.b, Math.max(t || 0, this.context.currentTime));
  return sp0.call(this, t);
};

// sólo zlevní vykreslení: noty, které by stejně skončily ve ztlumené vrstvě, se vůbec nevytvoří
let solo: string[] = null;
const cn0 = AudioNode.prototype.connect;
(AudioNode.prototype as any).connect = function (to: any, ...a: any[]) {
  if (solo) (this.__to ||= []).push(to);
  return (cn0 as any).call(this, to, ...a);
};
const heard = (n: any, s: Scn): boolean => {
  if (!solo) return true;
  if (n.__h !== undefined) return n.__h;
  n.__h = false;
  for (const k in s.bus) if (s.bus[k] === n && !solo.includes(k)) return false;
  return (n.__h = n === s.dry || n === s.wet || (n.__to || []).some((x: any) => heard(x, s)));
};
for (const k of ['note', 'shot', 'sing'] as const) {
  const f = Scn.prototype[k] as any;
  (Scn.prototype as any)[k] = function (out: AudioNode, ...a: any[]) {
    return heard(out, this) ? f.call(this, out, ...a) : null;
  };
}
{
  const f = Pad.prototype.chord;
  Pad.prototype.chord = function (...a) {
    if (heard(this.out, this.s)) f.apply(this, a);
  };
}

type Step = { t: number; scene?: Scene; par?: Partial<Par>; sfx?: Sfx; vol?: number };
/** Vykreslí časovou osu: scény, změny parametrů a efekty. `solo` pustí jen vyjmenované vrstvy. */
W.render = async (o: {
  name: string;
  dur: number;
  sr?: number;
  tl: Step[];
  solo?: string[];
  dry?: boolean;
  who?: boolean;
  k?: number;
  skip?: number;
}) => {
  const sr = o.sr || 48000,
    oc = new OfflineAudioContext(2, (sr * o.dur) | 0, sr);
  if (!banks.has(sr)) banks.set(sr, new Bank());
  const e = new Engine(oc, banks.get(sr));
  solo = null;
  if (o.solo) e.solo = solo = o.solo;
  if (o.dry) e.verb.disconnect();
  const par: Par = { windows: 1, night: false, danger: 0, snow: 0, factory: 0 },
    tl = o.tl.slice(),
    logs: any[] = [];
  V = [];
  const voices = V;
  const at = (now: number) => {
    while (tl.length && tl[0].t <= now + 0.001) {
      const s = tl.shift();
      Object.assign(par, s.par || {});
      if (s.scene) {
        go(e, s.scene, par, o.k, o.skip);
        if (e.cur) logs.push({ scene: s.scene, t: s.t, log: (e.cur.log = []) });
      } else if (s.par) e.cur?.update();
      if (s.sfx) {
        const b = oc.createBufferSource(),
          g = oc.createGain();
        b.buffer = e.bank.fx(s.sfx, 0);
        g.gain.value = s.vol ?? 1;
        b.connect(g).connect(e.sfxV);
        b.start(now + 0.01);
      }
    }
    e.tick(1);
  };
  for (let t = 0.25; t < o.dur; t += 0.25)
    oc.suspend(t).then(() => {
      at(oc.currentTime);
      oc.resume();
    });
  const t0 = performance.now();
  at(0);
  const b = await oc.startRendering(),
    ms = performance.now() - t0;
  V = null;
  solo = null;
  await save(o.name + '.wav', wav([b.getChannelData(0), b.getChannelData(1)], sr));
  await save(o.name + '.json', JSON.stringify(logs));
  let max = 0,
    at2 = 0,
    osc = 0,
    sum = 0,
    cnt = 0,
    who = '';
  for (let t = 0; t < o.dur; t += 0.05) {
    const a = voices.filter(v => v.a <= t && v.b > t);
    sum += a.length;
    cnt++;
    if (a.length > max) {
      max = a.length;
      at2 = t;
      osc = a.filter(v => v.k === 'osc').length;
      who = a.map(v => v.k + ':' + (t - v.a).toFixed(1) + '/' + (v.b - v.a).toFixed(1)).join(' ');
    }
  }
  if (o.who) console.log(who);
  return {
    name: o.name,
    ms: Math.round(ms),
    late: e.late,
    voices: max,
    avg: +(sum / cnt).toFixed(1),
    osc,
    at: +at2.toFixed(1),
    nodes: voices.length
  };
};
/** Hlasitost K (LUFS s branou) přímo ve stránce. */
const lufs = (L: Float32Array, R: Float32Array, sr = 48000) => {
  const n = L.length,
    h = (sr / 10) | 0,
    e = new Float64Array(Math.ceil(n / h));
  for (const x of [L, R]) {
    const f = [HS(1681, 4, sr), HP(38, 0.5, sr)];
    for (let i = 0; i < n; i++) {
      const y = f[1].run(f[0].run(x[i]));
      e[(i / h) | 0] += y * y;
    }
  }
  const b: number[] = [];
  for (let i = 0; i + 4 <= e.length; i++) b.push((e[i] + e[i + 1] + e[i + 2] + e[i + 3]) / (4 * h));
  const db = (v: number) => 10 * Math.log10(v + 1e-14) - 0.691,
    av = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0),
    g = b.filter(v => db(v) > -70),
    r = db(av(g)) - 10;
  return +db(av(g.filter(v => db(v) > r))).toFixed(1);
};
/** Míchací pult jedním průchodem: hlasitost každé vrstvy (suchá, před masterem), součet i výstup; volitelně vícestopý soubor. */
W.tap = async (scene: Scene, skip = 0, dur = 21, par: Partial<Par> = {}, file = '', only?: string[]) => {
  const oc = new OfflineAudioContext(32, 48000 * dur, 48000);
  if (!banks.has(48000)) banks.set(48000, new Bank());
  const e = new Engine(oc, banks.get(48000)),
    m = oc.createChannelMerger(32);
  oc.destination.channelInterpretation = 'discrete';
  e.out.disconnect();
  m.connect(oc.destination);
  go(e, scene, { windows: 1, night: false, danger: 0, snow: 0, factory: 0, ...par }, 0, skip);
  const names = Object.keys(e.cur.bus)
      .filter(n => !only || only.includes(n))
      .slice(0, 13),
    T: [string, AudioNode][] = [
      ...names.map(n => [n, e.cur.bus[n]] as [string, AudioNode]),
      ['dozvuk', e.plateOut],
      ['součet', e.mus],
      ['výstup', e.out]
    ];
  T.forEach(([, n], i) => {
    const s = oc.createChannelSplitter(2),
      u = oc.createGain();
    u.channelCount = 2;
    u.channelCountMode = 'explicit';
    n.connect(u).connect(s);
    s.connect(m, 0, i * 2);
    s.connect(m, 1, i * 2 + 1);
  });
  for (let t = 0.5; t < dur; t += 0.5)
    oc.suspend(t).then(() => {
      e.tick(1);
      oc.resume();
    });
  e.tick(1);
  const b = await oc.startRendering(),
    o: any = {};
  T.forEach(([n], i) => (o[n] = lufs(b.getChannelData(i * 2), b.getChannelData(i * 2 + 1))));
  if (file) {
    await save(
      file + '.wav',
      wav(
        T.flatMap((_, i) => [b.getChannelData(i * 2), b.getChannelData(i * 2 + 1)]),
        48000
      )
    );
    await save(file + '.json', JSON.stringify(T.map(t => t[0])));
  }
  return o;
};
/** Vrstvy scény zvlášť (sólo), soubory st_<scéna>_<vrstva>. */
W.stems = async (scene: Scene, dur: number, par: Partial<Par> = {}, skip = 0, only?: string[]) => {
  const e = new Engine(new OfflineAudioContext(2, 128, 48000), banks.get(48000) || new Bank()),
    names = Object.keys(new SCENES[scene](e, { windows: 1, night: false, danger: 0, snow: 0, factory: 0, ...par }).bus),
    out: any[] = [];
  for (const n of names)
    if (!only || only.includes(n))
      out.push(await W.render({ name: `st_${scene}${skip || ''}_${n}`, dur, tl: [{ t: 0, scene, par }], solo: [n], skip }));
  return out.map(o => o.name.replace(/^st_[a-z0-9]+_/, ''));
};
/** Všechny efekty do jednotlivých souborů, varianty za sebou (poloviční vzorkovačka se dopočítá lineárně, jako při přehrání). */
W.sfx = async (names?: string[]) => {
  const bank = new Bank(),
    out: any = {},
    ch = (b: AudioBuffer, c: number) => {
      const x = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
      if (b.sampleRate === 48000) return x;
      const o = new Float32Array(x.length * 2);
      for (let i = 0; i < x.length; i++) {
        o[2 * i] = x[i];
        o[2 * i + 1] = (x[i] + (x[i + 1] || 0)) / 2;
      }
      return o;
    };
  for (const n of names || Object.keys(FX)) {
    const t0 = performance.now(),
      bs = Array.from({ length: FX[n].n }, (_, i) => bank.fx(n, i)),
      ms = (performance.now() - t0) / bs.length,
      gap = 4800,
      C = bs.map(b => [ch(b, 0), ch(b, 1)]),
      len = C.reduce((s, c) => s + c[0].length + gap, 0),
      L = new Float32Array(len),
      R = new Float32Array(len);
    let p = 0;
    const pos: number[][] = [];
    for (const c of C) {
      L.set(c[0], p);
      R.set(c[1], p);
      pos.push([p / 48000, c[0].length / 48000]);
      p += c[0].length + gap;
    }
    await save(`fx_${n}.wav`, wav([L, R], 48000));
    out[n] = { ms: +ms.toFixed(1), pos };
  }
  await save('fx.json', JSON.stringify(out));
  return out;
};
/** Bubny a nástroje zvlášť, na kontrolu tvaru a ladění. */
W.bankDump = async () => {
  const b = new Bank(),
    out: any = {};
  const put = async (n: string, f: () => AudioBuffer) => {
    const t = performance.now(),
      x = f();
    out[n] = { ms: +(performance.now() - t).toFixed(1), sr: x.sampleRate };
    await save(`ins_${n}.wav`, wav([x.getChannelData(0), x.getChannelData(x.numberOfChannels - 1)], x.sampleRate));
  };
  for (const d of [
    'kick',
    'kickS',
    'kickD',
    'snare',
    'snareS',
    'snareD',
    'rim',
    'hat',
    'hatO',
    'clap',
    'shaker',
    'tomH',
    'tomM',
    'tomL',
    'crash',
    'swell',
    'wood',
    'clunk',
    'heart'
  ] as const)
    await put(d, () => b.drum(d));
  for (const t of ['warm', 'cold', 'str', 'choir', 'reed'] as const) for (const m of [45, 60, 70]) await put(`pad_${t}_${m}`, () => b.pad(t, m).b);
  for (const m of [57, 69, 81]) {
    await put('bell_' + m, () => b.bell(m).b);
    await put('ep_' + m, () => b.ep(m).b);
  }
  for (const m of [58, 64, 70, 76, 80]) await put('gtr_' + m, () => b.gtr(m).b);
  await put('ir', () => b.ir(48000));
  await put('hiss', () => b.hiss());
  await put('wind', () => b.wind());
  await put('hum', () => b.hum());
  return out;
};
W.__a = { Engine, Bank, save, wav, go, SC: SCENES, bank, peek };
W.__FX = FX;
W.score = () => JSON.parse(JSON.stringify(score));
W.audio = audio;
W.ready = true;

// poslech
const el = <K extends keyof HTMLElementTagNameMap>(t: K, p: any = {}, to: HTMLElement = document.body) => {
    const e = Object.assign(document.createElement(t), p);
    to.append(e);
    return e;
  },
  cur: any = { windows: 1, night: false, danger: 0, snow: 0, factory: 0 };
let sc: Scene = 'none';
const btn: HTMLButtonElement[] = [];
el('h3', { textContent: 'Scény' });
for (const s of [...Object.keys(SCENES), 'none'])
  btn.push(
    el('button', {
      textContent: s,
      onclick: () => {
        audio.start();
        audio.scene((sc = s as Scene), { ...cur });
        btn.forEach(b => b.classList.toggle('on', b.textContent === s));
      }
    })
  );
el('br');
for (const [k, max, step] of [
  ['windows', 12, 1],
  ['danger', 1, 0.05],
  ['snow', 1, 0.05],
  ['factory', 1, 0.05]
] as const) {
  const l = el('label', { textContent: k + ' ' }),
    v = el('span', { textContent: String(cur[k]) }, l);
  el(
    'input',
    {
      type: 'range',
      min: '0',
      max: String(max),
      step: String(step),
      value: String(cur[k]),
      oninput: (e: any) => {
        cur[k] = +e.target.value;
        v.textContent = e.target.value;
        audio.scene(sc, { ...cur });
      }
    },
    l
  );
}
const nl = el('label', { textContent: 'night ' });
el(
  'input',
  {
    type: 'checkbox',
    onchange: (e: any) => {
      cur.night = e.target.checked;
      audio.scene(sc, { ...cur });
    }
  },
  nl
);
el('h3', { textContent: 'Efekty' });
for (const n of Object.keys(FX))
  el('button', {
    textContent: n,
    onclick: () => {
      audio.start();
      audio.sfx(n as Sfx);
    }
  });
