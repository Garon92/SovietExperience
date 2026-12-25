// Zvuk hry navenek: start v klepnutí, přepínání scén a krajů s prolnutím, kazety, rádio, počasí, hlasy, efekty, hlasitosti. Vše se počítá za běhu, žádné nahrávky.
import { clamp, hash } from '../core/rng';
import { Bank } from './bank';
import { Cesta, type Oslava, Prohra, Slavnost } from './cesta';
import { Engine, type Par, type Prostor, type Scn } from './engine';
import { type Mluva, mluv } from './hlasy';
import { Kazeta } from './kazety';
import { type Kraj, kraj } from './kraje';
import { type Pocas, Pocasi } from './pocasi';
import { Combat, Home, House, MapS, Raid, Street, Title, Trade } from './scenes';
import { FX } from './sfx';

export type Scene = 'title' | 'home' | 'street' | 'house' | 'combat' | 'trade' | 'map' | 'raid' | 'cesta' | 'prohra' | 'none';
export type Sfx =
  | 'click'
  | 'open'
  | 'close'
  | 'paper'
  | 'clank'
  | 'step_snow'
  | 'step_floor'
  | 'door'
  | 'locked'
  | 'klepani'
  | 'search'
  | 'loot'
  | 'loot_rare'
  | 'hit'
  | 'hit_flesh'
  | 'miss'
  | 'pistol'
  | 'rifle'
  | 'shotgun'
  | 'reload'
  | 'bark'
  | 'growl'
  | 'static'
  | 'glass'
  | 'geiger'
  | 'eat'
  | 'drink'
  | 'heal'
  | 'build'
  | 'light_on'
  | 'level_up'
  | 'trade'
  | 'scale'
  | 'siren'
  | 'radio'
  | 'sleep'
  | 'death'
  | 'explosion'
  | 'squeak'
  | 'breath'
  | 'place'
  | 'belt'
  | 'unplace'
  | 'turret'
  | 'horn'
  | 'steam'
  | 'dig'
  | 'repair'
  | 'wreck'
  | 'hrom'
  | 'klakson'
  | 'motor'
  | 'vlak'
  | 'lod'
  | 'vrtule'
  | 'telefon'
  | 'psaci'
  | 'razitko'
  | 'zvon'
  | 'harmonika'
  | 'kytara'
  | 'vrana'
  | 'vyti'
  | 'medved'
  | 'kocka'
  | 'kohout'
  | 'potlesk'
  | 'mince'
  | 'karty'
  | 'foto'
  | 'zapalka'
  | 'ohen'
  | 'splouch'
  | 'vytah'
  | 'pojistky'
  | 'paceni'
  | 'pila'
  | 'svar'
  | 'skrip'
  | 'kapky'
  | 'gong'
  | 'pipnuti'
  | 'delo'
  | 'start';

export const SCENES: Record<string, new (e: Engine, p: Par) => Scn> = {
  title: Title,
  home: Home,
  street: Street,
  house: House,
  combat: Combat,
  trade: Trade,
  map: MapS,
  raid: Raid,
  cesta: Cesta,
  prohra: Prohra
};
/** Přepnutí scény na daném stroji (používá i dílna pro vykreslení do souboru). `zvolna` = návrat po kazetě nebo slavnosti. */
export function go(e: Engine, s: Scene, p: Par, k = 0, skip = 0, zvolna = false) {
  const n = SCENES[s] ? new SCENES[s](e, p) : null,
    fight = s === 'combat',
    raid = s === 'raid';
  e.play(
    n,
    s === 'title' || fight ? 0.02 : raid ? 0.9 : zvolna ? 2.6 : 1.8,
    fight ? 0.45 : raid ? 1.1 : zvolna ? 2.2 : s === 'none' ? 1.6 : 1.7,
    k,
    skip
  );
}

/** Co se upeče předem, seřazené podle toho, kdy to bude potřeba: vypínač, titul, domov, ulice, domy, boj, zbytek. */
const row = (n: string, a: number, b: number, d: number) => Array.from({ length: (b - a) / d + 1 }, (_, i) => `${n} ${a + i * d}`),
  fx = (t: string) => t.split(' ').flatMap(n => Array.from({ length: FX[n].n }, (_, i) => `fx ${n} ${i}`)),
  dr = (t: string) => t.split(' ').map(n => 'drum ' + n);
const bake = () => [
  'fx light_on 0',
  'ir 48000',
  'ir 44100',
  'hiss',
  'wobble',
  'drum clunk',
  ...row('pad warm', 50, 75, 5),
  'fx light_on 1',
  'pad warm 45',
  ...row('bell', 66, 81, 3),
  ...fx('static mumble clank click door'),
  ...dr('hat kick swell tomH tomM tomL crash snare hatO shaker clap'),
  ...row('pluck', 57, 93, 3),
  ...row('pad str', 75, 85, 5),
  ...dr('kickS snareS rim heart'),
  ...row('ep', 57, 90, 3),
  ...fx('step_floor step_snow open close loot search level_up build sleep eat drink'),
  'wind',
  ...row('pad cold', 45, 75, 5),
  ...row('pad choir', 55, 70, 5),
  'pad str 90',
  ...row('bell', 54, 63, 3),
  ...row('bell', 84, 93, 3),
  'hum',
  'pad cold 40',
  ...row('pad reed', 55, 80, 5),
  ...fx('creak thud drip loot_rare locked klepani paper bark growl siren radio squeak breath'),
  'dyn',
  ...dr('press pressS'),
  ...fx('belt steam place unplace dig repair'),
  ...row('pipe', 51, 90, 3),
  ...dr('kickD snareD wood'),
  ...row('gtr', 62, 82, 2),
  ...fx('hit hit_flesh miss pistol rifle shotgun reload trade scale heal glass geiger explosion death'),
  ...row('pad str', 45, 70, 5),
  ...fx('horn turret wreck'),
  // drobnosti, které mají zaznít hned; velké a vzácné zvuky se dopečou, až když jsou potřeba
  ...fx('mince karty razitko zapalka paceni pojistky pipnuti skrip foto psaci kapky')
];
/** Co navíc potřebuje kraj: struny na tónech svých akordů, bubínky, sbor. Upeče se, až když se do něj jede. */
const vybava = (K: Kraj) => {
  const o = new Set<string>(),
    A = [...Object.values(K.D).flatMap(d => d.ch.flat()), ...K.V.flat(), ...K.ul.flat(2)].flatMap(c => c.a),
    struny = (n: string, up: number) => {
      if (n === 'brum') for (const v of [0, 1, 2, 3]) o.add('brum ' + v);
      else if (/^(led|kyt|band|kant|d|pizz)/.test(n)) for (const m of A) o.add(`${n} ${Math.round((m + up) / 3) * 3}`);
    };
  struny(K.arp[0], K.arp[1]);
  for (const x of K.ozd) x.d ? o.add('drum ' + x.d) : struny(x.i, x.up || 0);
  for (const x of [...K.bic, ...K.boj]) o.add('drum ' + x[0]);
  for (const t of new Set([K.pad, K.sbor])) if (t === 'vox' || t === 'hum') row('pad ' + t, 45, 70, 5).forEach(k => o.add(k));
  return [...o];
};
/** Nájezd přijde hned s houkačkou, i těsně po načtení hry: tyhle zvuky pak předběhnou frontu. Nakonec i to, co potřebuje boj po něm. */
const RAID = [
  'fx horn 0',
  'wobble',
  'hiss',
  ...dr('heart press hat rim wood tomL tomM swell'),
  ...row('pad cold', 40, 50, 5),
  ...row('pad str', 70, 80, 5),
  ...fx('turret wreck'),
  ...dr('kickD snareD clap crash hatO'),
  ...row('pad str', 60, 65, 5),
  ...row('gtr', 62, 82, 2)
];
/** Čím která scéna začíná. Dokud to není po ruce, hraje dál ta předešlá a dopéká se vedle: první klepnutí ani vstup do hry tak nezastaví obraz. */
const OPEN: Partial<Record<Scene, string[]>> = {
  title: ['hiss', 'drum clunk', ...row('pad warm', 50, 70, 5)],
  home: ['hiss', ...row('pad warm', 50, 70, 5), ...dr('kickS shaker rim snareS'), 'ep 63', 'ep 75'],
  street: ['wind', 'hiss', ...row('pad cold', 45, 70, 5), ...row('pad choir', 55, 70, 5), 'pad str 80', 'pad str 90', 'drum heart'],
  house: ['hiss', 'hum', ...row('pad cold', 40, 50, 5), 'pad str 80', 'pad str 90', 'drum heart'],
  combat: [...row('pad str', 60, 70, 5), ...dr('kickD hat crash snareD clap')],
  cesta: ['hiss', ...row('pad warm', 50, 70, 5), ...dr('kickS shaker')],
  prohra: ['hiss', ...row('pad cold', 45, 65, 5)]
};
export const bank = new Bank();
if (typeof document !== 'undefined') {
  bank.lazy = true;
  bank.warm(bake(), true); // hned při načítání, ať se peče, zatímco se hra teprve staví
}

const AHEAD = 1,
  TICK = 90,
  MB = 1048576,
  /** Tyhle scény přeruší kazetu, rádio i slavnost. */
  PREDNOST: Scene[] = ['title', 'combat', 'raid', 'prohra', 'none'],
  /** Tyhle na kraji nestojí (první tři hrají pořád ve své tónině), jeho změna je nepřeruší. */
  VSUDE: string[] = ['title', 'raid', 'trade', 'prohra', 'none'];
let c: AudioContext = null,
  e: Engine = null,
  /** scéna, která zní nebo zněla naposled, a která má znít */
  now: Scene = 'none',
  want: Scene = 'none',
  /** co přesně zní: scéna s krajem, kazeta, stanice, slavnost */
  klic = 'none',
  timer: any = 0,
  vm = 0.8,
  vs = 0.9,
  idle = 0,
  uklid = 0,
  zem = kraj('sever'),
  oslava: Oslava = null,
  nebe: Pocasi = null,
  pocas: Pocas = {},
  misto: Prostor = null,
  mluvi = 0;
/** Zapnutá kazeta nebo stanice; `k`, `s` = kde přestala, když ji něco přerušilo. */
let nos: { co: 'kazeta' | 'stanice'; id: string; signal: number; hotovo?: () => void; k: number; s: number } = null;
const par: Par = { windows: 1, night: false, danger: 0, snow: 0, factory: 0, svit: 0, sef: false },
  last: Record<string, number> = {};
/** Kde která scéna skončila: domov, ulice, domy a mapa příště pokračují od nejbližšího dílu, boj a obchod začnou novou obměnou, titul vždy od úvodu. Každý kraj si pamatuje svoje. */
const mem: Record<string, { k: number; s: number }> = {},
  klicScn = (s: Scene) => s + (VSUDE.includes(s) ? '' : ' ' + zem.id) + (s === 'combat' && par.sef ? ' sef' : ''),
  back = (s: Scene): [number, number] => {
    const m = mem[klicScn(s)];
    if (!m || s === 'title' || s === 'prohra') return [0, 0];
    if (s === 'combat' || s === 'trade') return [m.k + 1, 0];
    const g = zem.bar * (s === 'home' || s === 'cesta' ? 8 : 4);
    return [m.k, Math.ceil(m.s / g) * g];
  };
/** Co má právě znít. */
const cil = () => (oslava ? 'slavnost ' + oslava : nos && !PREDNOST.includes(want) ? `${nos.co} ${nos.id}` : klicScn(want));
/** Odkud je scéna slyšet, dokud místo neurčí hra; mapa, obchod a boj ho nemění. */
const KDE: Partial<Record<Scene, Prostor>> = { home: 'byt', house: 'byt', street: 'venku', cesta: 'venku', raid: 'venku', title: 'venku' },
  /** Jak silně je ve scéně slyšet počasí (jinak naplno). */
  NEBE: Partial<Record<Scene, number>> = { title: 0, none: 0, prohra: 0.5, combat: 0.6, raid: 0.6, map: 0.5, trade: 0.6 };
/** Chybí něco z úvodu scény? Čeká se nejvýš dvě a půl vteřiny. */
let asked = '',
  since = 0;
const lack = (id: string, ks: string[]) => {
  const a = ks.filter(k => !bank.m.has(k));
  if (!a.length) {
    asked = '';
    return false;
  }
  if (asked !== id) {
    asked = id;
    since = performance.now();
    bank.order(a);
  }
  return performance.now() - since < 2500;
};
const curve = (v: number) => clamp(v) ** 1.7,
  hidden = () => typeof document !== 'undefined' && document.hidden;
/** Přepne na to, co má znít. Volá se při každé změně a pak s každým taktem hodin, dokud není po ruce, čím začít. */
function srovnej() {
  const k = cil();
  if (k === klic || !audio.ready) return;
  const [druh, id] = k.split(' '),
    nosic = druh === 'kazeta' || druh === 'stanice',
    s = (nosic || druh === 'slavnost' ? 'home' : druh) as Scene;
  if (lack(k, s === 'none' ? [] : ['wobble', ...(OPEN[s] || [])])) return;
  // zapamatovat, kde skončilo to předešlé
  const [bylo] = klic.split(' ');
  if (e.cur instanceof Kazeta) {
    if (nos && klic === `${nos.co} ${nos.id}`) Object.assign(nos, e.cur.pos);
  } else if (e.cur && bylo !== 'slavnost') mem[klic] = e.cur.pos;
  klic = k;
  wake();
  if (nosic) {
    const K = kraj(id),
      radio = druh === 'stanice',
      d = 8 * K.bar;
    if (radio) {
      // vysílač jede pořád, i když ho nikdo neposlouchá
      const q = (((performance.now() / 1000 + (hash(id) % 999)) % Kazeta.delka(K, true)) * K.bpm[4]) / 15;
      nos.k = Math.floor(q / d);
      nos.s = Math.floor((q % d) / 4) * 4;
    } else nos.s = Math.floor(nos.s / K.bar / 2) * K.bar * 2;
    e.play(new Kazeta(e, par, K, radio ? { signal: nos.signal } : null), 0.03, bylo === 'stanice' ? 0.12 : 0.7, nos.k, nos.s);
  } else if (oslava) e.play(new Slavnost(e, par, oslava), 0.02, 0.7);
  else {
    const klid = ['kazeta', 'stanice', 'slavnost', s].includes(bylo);
    now = s;
    go(e, s, par, ...back(s), klid && !PREDNOST.includes(s));
  }
  e.tick(AHEAD);
  okoli();
}
/** Ozvěna a síla počasí podle scény. */
function okoli() {
  if (!e) return;
  const m = misto || KDE[want],
    s = NEBE[want] ?? 1;
  if ((!m || m === e.misto) && s === nebe.sila) return;
  if (m && m !== e.misto) e.zde(m);
  nebe.sila = s;
  nebe.srovnej(0.8);
}
function beat() {
  if (!e || c.state !== 'running') return;
  const x = e.cur;
  if (x instanceof Kazeta && x.hotovo && nos?.co === 'kazeta' && klic === 'kazeta ' + nos.id) {
    // kazeta dohrála: zpátky k hudbě místa
    const f = nos.hotovo;
    nos = null;
    srovnej();
    f?.();
  } else if (x instanceof Slavnost && x.dohrano) oslava = null;
  srovnej();
  e.tick(AHEAD);
  nebe.tick();
  if (++uklid % 90 === 0) bank.trim(180, 28 * MB);
  if (!e.cur && !e.old.length && !nebe.zni) {
    if (++idle > 60) {
      clearInterval(timer);
      timer = 0;
      c.suspend();
    }
  } else idle = 0;
}
/** Ticho nestojí baterii: v pozadí i při vypnutém zvuku se celý kontext po doznění uspí. */
const rest = () =>
  setTimeout(() => {
    if (c && (hidden() || audio.muted)) c.suspend();
  }, 140);
function wake() {
  if (!c || !audio.ready || hidden() || audio.muted) return;
  idle = 0;
  if (c.state !== 'running') c.resume();
  if (!timer) timer = setInterval(beat, TICK);
}
function vol() {
  if (!e) return;
  const t = c.currentTime;
  e.musV.gain.setTargetAtTime(curve(vm), t, 0.05);
  e.sfxV.gain.setTargetAtTime(curve(vs), t, 0.05);
  e.out.gain.setTargetAtTime(audio.muted || hidden() ? 0 : 1, t, 0.02);
}
/** Založí kazetu nebo stanici; `f` = co s tou, která už hraje. */
function vloz(co: 'kazeta' | 'stanice', id: string | null, signal: number, hotovo?: () => void) {
  if (!id) {
    if (nos?.co === co) nos = null;
  } else {
    const K = kraj(id);
    if (nos?.co === co && nos.id === K.id) {
      if (hotovo) nos.hotovo = hotovo;
      if (Math.abs(signal - nos.signal) < 0.01) return;
      nos.signal = signal;
      if (e?.cur instanceof Kazeta && e.cur.radio) {
        e.cur.radio.signal = signal;
        e.cur.update();
      }
      return;
    }
    if (bank.lazy) bank.order(vybava(K));
    nos = { co, id: K.id, signal, hotovo, k: 0, s: 0 };
  }
  srovnej();
}

/** Zvuky, které umí přijít v houfu (tažení pásu, víc věží najednou): nejmenší rozestup v sekundách. Čím víc jich zrovna zní, tím tišší je každý další. */
const CROWD: Record<string, number> = { belt: 0.028, turret: 0.05, place: 0.05, unplace: 0.05, dig: 0.06, steam: 0.08, repair: 0.08, wreck: 0.08 },
  crowd: Record<string, { t: number; n: number }> = {};
/** Efekt nikdy nezastaví obraz: co ještě není upečené, na to se počká vedle. Po tolika sekundách už by přišel pozdě, a tak se vynechá (jinak .2, zvuky pečené na vyžádání .8). */
const LATE: Record<string, number> = {
    belt: 0.08,
    turret: 0.12,
    steam: 0.4,
    horn: 2,
    start: 3,
    light_on: 2,
    hrom: 2.5,
    vlak: 2,
    lod: 2,
    vrtule: 2,
    gong: 1.5,
    zvon: 1.5,
    potlesk: 1.5,
    vyti: 1.5
  },
  /** Znělé efekty jsou v d moll; kde hudba hraje v tónině kraje, doladí se k ní. */
  LADENE = ['loot', 'loot_rare', 'light_on', 'level_up', 'heal', 'sleep', 'gong', 'harmonika', 'kytara'],
  /** Jména, která hra volá, a vlastní zvuk nemají. */
  JINAK: Record<string, Sfx> = { flare: 'ohen', punch: 'hit' };

/** Pohled dovnitř pro dílnu. */
export const peek = () => ({ e, c, now, timer, klic, nos, nebe });

export const audio = {
  ready: false,
  muted: false,
  /** Založí zvuk už při načítání, zatím němý. Otevření zvukového výstupu umí stránku na chvíli zastavit, tak ať se to nestane při prvním klepnutí. */
  prep() {
    if (c) return;
    const A = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!A) return;
    try {
      c = new A({ latencyHint: 'balanced' });
      e = new Engine(c, bank);
      e.kr = zem;
      if (misto) e.zde(misto, true);
      nebe = new Pocasi(e);
      nebe.sila = 0;
      nebe.set(pocas);
      e.musV.gain.value = curve(vm);
      e.sfxV.gain.value = curve(vs);
      e.out.gain.value = audio.muted ? 0 : 1;
    } catch {
      c = null;
      e = null;
    }
  },
  start() {
    audio.prep();
    if (!c) return;
    if (audio.ready) {
      wake();
      return;
    }
    c.resume();
    audio.ready = true;
    timer = setInterval(beat, TICK);
    srovnej();
    document.addEventListener('visibilitychange', () => {
      vol();
      if (hidden()) rest();
      else wake();
    });
    for (const k of ['pointerdown', 'keydown', 'touchend'])
      window.addEventListener(
        k,
        () => {
          if (c.state !== 'running' && klic !== 'none') wake();
        },
        { passive: true, capture: true }
      );
  },
  setMusic(v: number) {
    vm = v;
    vol();
  },
  setSfx(v: number) {
    vs = v;
    vol();
  },
  mute(b: boolean) {
    audio.muted = b;
    vol();
    if (b) rest();
    else wake();
  },
  /** `svit` 0–1 = kolik města svítí (ulice); `sef` = boj s pánem kraje (platí do konce boje). */
  scene(s: Scene, o: { windows?: number; night?: boolean; danger?: number; snow?: number; factory?: number; svit?: number; sef?: boolean } = {}) {
    let ch = false;
    if (s !== want) {
      par.sef = false;
      if (PREDNOST.includes(s)) oslava = null;
    }
    for (const k in o)
      if (o[k] !== undefined && par[k] !== o[k]) {
        if (typeof o[k] === 'number' && k !== 'windows' && Math.abs(o[k] - par[k]) < 0.02) continue;
        par[k] = o[k];
        ch = true;
      }
    want = s;
    if (s === 'raid') bank.soon(RAID);
    if (!audio.ready) return;
    if (cil() !== klic) srovnej();
    else if (ch && klic === klicScn(s)) e.cur?.update();
    okoli();
  },
  /** Hudební tvář kraje. Hraje-li zrovna něco, co se jím řídí, prolne se to do nového. */
  kraj(id: string) {
    const K = kraj(id);
    if (K === zem) return;
    zem = K;
    if (e) e.kr = K;
    if (bank.lazy) {
      const v = vybava(K);
      bank.drz = new Set(v);
      bank.order(v);
    }
    srovnej();
  },
  /** Déšť, vichr, moře, roční a denní doba. `bourka` jen zatáhne nebe hlubokým hučením, hromy si volá hra přes sfx('hrom'). */
  pocasi(o: Pocas) {
    if (nebe) nebe.set(o);
    else pocas = { ...pocas, ...o };
  },
  /** Kde hráč stojí: ozvěna efektů, dozvuk hudby a počasí za zdí. Dokud se to nezavolá, řídí se místo scénou; null = zase podle scény. */
  prostor(k: Prostor | null) {
    misto = k;
    okoli();
  },
  /** Vloží kazetu kraje. Když dohraje, vrátí se hudba místa a zavolá se `hotovo`; null = zastavit. */
  kazeta(id: string | null, hotovo?: () => void) {
    vloz('kazeta', id, 1, hotovo);
  },
  /** Naladí stanici kraje; `signal` 0–1 jde měnit pořád dokola (šum, hvizd, unikání). null = vypnout rádio. */
  stanice(id: string | null, signal = 1) {
    vloz('stanice', id, clamp(signal));
  },
  /** Co je zapnuté (i když to boj zrovna přerušil). */
  get hraje(): { co: 'kazeta' | 'stanice'; id: string } | null {
    return nos && { co: nos.co, id: nos.id };
  },
  /** Zamumlá repliku beze slov. Stejné semínko = stejný člověk. */
  hlas(seed: string | number, o: Mluva = {}) {
    if (!audio.ready || hidden() || audio.muted) return;
    wake();
    const t = c.currentTime;
    if (!bank.ok('hiss') || mluvi > t + 2.5) return;
    const d = mluv(e, e.fx, t + 0.02, seed, o);
    mluvi = Math.max(mluvi, t) + d;
    e.ozvi(d);
  },
  /** Vrchol: rozsvícené město, osvobozený kraj, splněná pětiletka. Zazní jednou a přejde do hudby místa. */
  slavnost(k: Oslava) {
    if (!audio.ready || oslava === k || want === 'title' || want === 'none') return;
    if (oslava) klic = 'slavnost'; // jedna přebije druhou
    oslava = k;
    srovnej();
  },
  sfx(jm: Sfx, o: { vol?: number; pan?: number; rate?: number } = {}) {
    const n = JINAK[jm] || jm;
    if (!audio.ready || !FX[n] || hidden() || audio.muted) return;
    wake();
    const q = CROWD[n] && (crowd[n] ||= { t: -9, n: 0 }),
      t0 = c.currentTime,
      K = (i: number) => `fx ${n} ${i}`,
      late = LATE[n] ?? (bank.jeZaklad(K(0)) ? 0.2 : 0.8),
      hrom = n === 'hrom',
      many = FX[n].n > 3 && !hrom,
      vol = o.vol ?? 1,
      // hrom: blízko praskne (0, 1), zdálky se jen valí (2–4)
      v = hrom ? (vol > 0.72 ? [0, 1] : vol > 0.5 ? [1, 2, 3] : [2, 3, 4]) : Array.from({ length: FX[n].n }, (_, i) => i);
    if (q) {
      if (t0 - q.t < CROWD[n]) return;
      q.t = t0;
      q.n++;
    }
    if (n === 'horn') bank.soon(RAID);
    let i = (Math.random() * v.length) | 0;
    if (v.length > 1 && v[i] === last[n]) i = (i + 1) % v.length;
    // co je po ruce, má přednost; jiná obměna se zatím dopeče na příště
    const x = v.map((_, j) => v[(i + j) % v.length]).find(j => bank.m.has(K(j))) ?? v[i];
    if (x !== v[i]) bank.warm([K(v[i])]);
    else if (v.length > 1 && !bank.jeZaklad(K(x))) bank.warm([K(v[(i + 1) % v.length])]);
    last[n] = x;
    bank.when(K(x), play);
    function play() {
      if (c.currentTime - t0 > late) {
        if (q) q.n--;
        return;
      }
      const s = c.createBufferSource(),
        g = c.createGain(),
        lad = LADENE.includes(n) && e.cur && !VSUDE.includes(klic) ? 2 ** (e.cur.K.fx / 12) : 1;
      s.buffer = bank.fx(n, x);
      s.playbackRate.value = (o.rate || 1) * lad * (many ? 1 + (Math.random() - 0.5) * 0.07 : 1);
      g.gain.value = (vol * (many ? 0.88 + Math.random() * 0.24 : 1)) / (q ? Math.sqrt(1 + 0.6 * (q.n - 1)) : 1);
      s.connect(g);
      let z: AudioNode = g;
      if (o.pan && c.createStereoPanner) {
        const p = c.createStereoPanner();
        p.pan.value = clamp(o.pan, -1, 1);
        z = g.connect(p);
      }
      z.connect(e.fx);
      e.ozvi(s.buffer.duration / s.playbackRate.value);
      s.onended = () => {
        z.disconnect();
        if (q) q.n--;
      };
      s.start();
    }
  }
};
