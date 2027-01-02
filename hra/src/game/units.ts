// Jednotka = kdokoli, kdo stojí ve světě: hráč, nepřítel, člověk k řeči.
import { makeActor, sedne, Actor, Look, Anim } from '../render/actors';
import type { P2 } from '../world/level';
import type { Clovek, Mach, St, Crew } from '../core/state';
import type { Fx } from '../data/boj';
import type { Foe } from '../data/rules';
import type { Npc } from './people';
import type { Win } from '../world/panelak';
import { lerp } from '../core/rng';
export type USt = 'klid' | 'sedi' | 'bloudi' | 'zira' | 'zly' | 'mrtvy';
/** Kolik je to metrů přímou čarou, stejně jako se měří hod i výstřel. Nahoru: co je za dostřelem, nesmí vypadat, že je v něm. */
export const metru = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) - 1e-6);
export class Unit {
  a: Actor;
  px: number;
  pz: number;
  ry = 0;
  tr = 0;
  path: P2[] = [];
  /** hráč jde klávesami volně, ne po dlaždicích; `path` pak drží jen místo, kde je */ volne = false;
  /** … a tlačí do něčeho, kudy to nejde */ stoji = false;
  /** dojde doprostřed své dlaždice: v boji stojí každý na svém */ stred = false;
  spd = 3.2;
  hp = 1;
  max = 1;
  ap = 0;
  st: USt = 'klid';
  t = 0;
  slow = 0;
  foe?: Foe;
  npc?: Npc;
  greet = 0;
  /** do kdy se nezlobí, že ho hráč předběhl */ predb = 0;
  /** do kdy spí (uspaný plynem) */ spi = 0;
  /** zahlédl hráče z dálky a běží k němu: kolik sekund mu to ještě stojí za to */ honi = 0;
  /** v minulém boji se k hráči nedostal: začne si znovu, až k němu povede cesta */ marny = false;
  home?: P2[];
  seen = false;
  busyT = 0;
  vis = true;
  run = false;
  moving = false;
  /** kolik sekund ještě svítí obrysem: právě o sobě dal vědět */ zjev = 0;
  angry = false;
  /** drží s hráčem jeho frakce? Ptá se pokaždé znovu, přízeň se mění i za chůze */ mily: (() => boolean) | null = null;
  /** jde hráči z cesty? Taky se ptá pokaždé znovu: záleží na tom, co hráč umí, jak je na tom a co má na sobě právě teď */ uhyba:
    (() => boolean) | null = null;
  private pri = false;
  /** nezaútočí první: uhne hráči z cesty, nebo ho má ráda frakce, ke které patří */ get pritel(): boolean {
    return this.pri || !!this.uhyba?.() || !!this.mily?.();
  }
  /** Kdo přestal být přítel, toho už žádná přízeň neudrží. */
  set pritel(v: boolean) {
    this.pri = v;
    if (!v) this.mily = this.uhyba = null;
  }
  /** pán kraje a jeho lidé: až hráče uvidí, nejdřív promluví */ rec = false;
  lure?: P2;
  hurt = 0;
  k = 1;
  /** kolikrát ho zesílila pětiletka, když přišel */ sv = 1;
  /** síla místa, ze kterého přišel: podle ní bije, mine a stojí za zkušenosti */ D?: number;
  elite = 0;
  name = '';
  /** účinky v boji: kolik kol ještě */ fx: Partial<Record<Fx, number>> = {};
  /** morálka 0–100 */ mor = 100;
  /** parťák, kterému postava patří */ crew?: Crew;
  /** raněný z party: leží, i když není noc */ stune = false;
  /** odpočívá po směně: v podzemí není den, takže ho ráno ani kroky nevzbudí */ smena = false;
  /** přišel o zbraň */ bez = false;
  /** … a tohle mu z ruky vypadlo: leží to u něj */ vypadlo: string | null = null;
  /** kouká na televizi: do příštího svého tahu je bezbranný */ kouka = false;
  /** přibila ho kotva: neuteče */ prib = false;
  /** dluží hráči podle směnky; zaplatí, až prohraje */ dluh = 0;
  /** která směnka to je (`dluznik.klic`) */ smenka = '';
  /** kdo to doopravdy je: člověk, se kterým hráč ještě před chvílí mluvil */ clo?: Clovek;
  /** domovní řád silného soupeře; zn = hráč ho už zná */ rad?: string;
  zn = false;
  /** co chystá na příští tah (hráč to vidí a může uhnout); na = koho má odstřelovač na mušce */
  plan?: { t: 'hod' | 'mir' | 'skok' | 'zare' | 'buseni'; x: number; z: number; na?: Unit };
  /** náměsíčného už někdo probudil */ vzhuru?: boolean;
  /** kolik ran mu ještě zbývá, než bude přebíjet */ ran?: number;
  /** co hráči sebral z batohu */ lup?: St;
  uteka = false;
  /** běží se schovat; tady stál, než to začalo */ kryt?: P2;
  /** hlídka s vlastní zbraní: kolik zmůže a jak je slyšet */ str?: { k: number; sfx: 'step_snow' | 'tlumeny' | 'shotgun' | 'pistol' | 'rifle' };
  /** pomáhá jen na jeden boj nebo nájezd */ docasny = false;
  /** v tomhle boji změnil stranu */ prebehlik = false;
  /** co měl v ruce, než vzal pušku */ ruka?: Look['hand'];
  /** kolik kol už utíká */ behu = 0;
  uhnul = 0;
  /** jde přikrčený */ pliz = false;
  /** jak moc už si přikrčeného hráče všímá: 0 vůbec, 1 poznal ho */ pozor = 0;
  /** něco zaslechl a ještě tolik vteřin je ve střehu */ slys = 0;
  /** hráč mu už jednou prošel pod nosem */ mijen = false;
  /** co dělá, když ho nikdo neruší, a kam je při tom otočený */ cin?: Anim;
  cinR = 0;
  /** o kolik je výš než podlaha: leží v posteli */ dy = 0;
  /** nechal toho, protože si všiml hráče */ vsiml = false;
  /** s kým si povídá */ par?: Unit;
  /** Je na nájezdu: jde po strojích, ne po lidech. */ raid?: {
    t: number;
    m: Mach | null;
    home: P2;
    flee: boolean;
    bad: number;
    loot?: St;
    /** přimrzlý ještě tolik sekund */ led?: number;
    /** kolikrát už přimrzl */ zm?: number;
    /** jde do domu: 1 cestou, 2 páčí dveře */ dum?: number;
    /** už začal vybírat sklad */ kutal?: boolean;
    /** stroje, ke kterým se nedostane */ ne?: Set<number>;
    /** zvěd: u kolikátého stanoviště je; 1 = jde tam, 2 = kouká */ kolo?: number;
    ceka?: number;
  };
  /** patří k hlasu z rádia */ hlas?: string;
  /** známý mezi soupeři: id člověka */ znamy?: string;
  /** hlídač stojí na téhle věži */ vez?: Mach;
  /** hlídač střílí z tohohle okna */ okno?: Win;
  /** na svém místě ještě není: není ho vidět a nestřílí */ zatim = false;
  /** běží domů nebo na hlídku a za dveřmi zmizí */ domu = false;
  /** hlídač přebírá místo po téhle postavě: dokud neodběhne, není ho vidět */ po?: Unit;
  /** zůstal na ulici a hráč je pod zemí nebo ve vlaku: nekreslí se */ skryt = false;
  /** je za hráčovým dohledem, ale stojí ve světle lampy: je z něj jen černý obrys (game/stiny.ts) */ obrys = false;
  constructor(
    public id: string,
    look: Look,
    public x: number,
    public z: number,
    public y: number,
    public side: 'ja' | 'zly' | 'npc' | 'druh',
    mask = false
  ) {
    this.a = makeActor(look, { mask, detail: 1 });
    this.a.root.userData.u = this;
    this.px = x + 0.5;
    this.pz = z + 0.5;
    this.place();
  }
  place() {
    this.a.root.position.set(this.px, this.y + this.dy, this.pz);
    this.a.root.rotation.y = this.ry;
  }
  at(x: number, z: number, y = this.y) {
    this.x = x;
    this.z = z;
    this.px = x + 0.5;
    this.pz = z + 0.5;
    this.y = y;
    this.path = [];
    this.volne = this.stoji = this.stred = false;
    this.moving = false;
    this.dy = 0;
    this.place();
  }
  /** Vrátí se k tomu, co dělal. */
  klidne() {
    this.play(this.st === 'sedi' ? 'sit' : this.cin && !this.vsiml ? this.cin : 'idle');
  }
  face(x: number, z: number) {
    this.tr = Math.atan2(x + 0.5 - this.px, z + 0.5 - this.pz);
  }
  /** Posune se po cestě; pro každou novou dlaždici zavolá on(). */
  tick(dt: number, on?: (u: Unit) => void) {
    if (this.st === 'mrtvy') {
      this.a.update(dt);
      return;
    }
    let left = this.spd * dt * tempo();
    if (this.stred && !this.path.length) {
      const dx = this.x + 0.5 - this.px,
        dz = this.z + 0.5 - this.pz,
        d = Math.hypot(dx, dz),
        k = d > left ? left / d : 1;
      this.px += dx * k;
      this.pz += dz * k;
      if (k === 1) this.stred = false;
    }
    while (left > 0 && this.path.length && !this.volne) {
      const [x, z] = this.path[0],
        dx = x + 0.5 - this.px,
        dz = z + 0.5 - this.pz,
        d = Math.hypot(dx, dz);
      if (d <= left + 1e-4) {
        this.px = x + 0.5;
        this.pz = z + 0.5;
        this.x = x;
        this.z = z;
        this.path.shift();
        left -= d;
        on?.(this);
      } else {
        this.px += (dx / d) * left;
        this.pz += (dz / d) * left;
        this.tr = Math.atan2(dx, dz);
        left = 0;
      }
    }
    const mv = this.path.length > 0 && !this.stoji;
    if (mv !== this.moving) {
      this.moving = mv;
      if (mv) this.play(this.run ? 'run' : 'walk');
      else this.klidne();
    }
    let d = this.tr - this.ry;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    this.ry += d * Math.min(1, dt * 11 * vBoji());
    this.place();
    this.a.root.visible = (this.vis || this.obrys) && !this.skryt && !this.zatim;
    this.a.pliz = this.pliz;
    if (this.vis || this.obrys) this.a.update(dt * vBoji());
  }
  play(a: Anim, o?: { speed?: number; once?: () => void }) {
    this.a.play(a, {
      speed:
        a === 'walk'
          ? this.spd / (this.a.look.kind === 'najemnik' ? 0.9 : this.a.look.kind === 'clovek' ? 1.5 : 1.6)
          : a === 'run'
            ? this.spd / 3.6
            : 1,
      ...o
    });
  }
  anim(a: Anim): Promise<void> {
    if (SPD.sim) return Promise.resolve();
    return new Promise(r => {
      let d = false;
      const f = () => {
        if (!d) {
          d = true;
          r();
        }
      };
      this.play(a, { once: f });
      setTimeout(f, 1600 / tempo());
    });
  }
  goto(p: P2[]) {
    if (SPD.sim && p.length === 1) return this.at(p[0][0], p[0][1]);
    this.path = p;
    this.volne = this.stoji = this.stred = false;
    if (p.length && (this.cin === 'sit' || this.cin === 'spi' || sedne(this.cin))) {
      this.cin = undefined;
      this.dy = 0;
    }
    if (p.length && this.moving) this.play(this.run ? 'run' : 'walk');
  }
  /** Na kolik kroků: šikmo je to stejně jako rovně. Dostřel se měří přes `metru`. */
  dist(o: { x: number; z: number }) {
    return Math.max(Math.abs(o.x - this.x), Math.abs(o.z - this.z));
  }
  get head(): [number, number, number] {
    return [
      this.px,
      this.y +
        this.dy +
        (this.cin === 'spi' || this.st === 'mrtvy' || (this.a.look.kind !== 'clovek' && this.a.look.kind !== 'najemnik')
          ? 0.9
          : this.st === 'sedi' || this.cin === 'sit' || sedne(this.cin)
            ? 1.45
            : 2.0),
      this.pz
    ];
  }
  dispose() {
    this.a.dispose();
  }
}
/** Zrychlení: k pro zkušebního robota, boj = jak rychle ubíhá souboj (volí si hráč), vb = právě se bojuje. sim = nečeká na pohyb ani na animace. */
export const SPD = { k: 1, sim: false, boj: 1, vb: false, /** boj běží sám */ sam: 1 };
const vBoji = () => (SPD.vb ? Math.max(SPD.boj, SPD.sam) : 1);
export const tempo = () => SPD.k * vBoji();
let kroku = 0;
export const wait = (ms: number) => (SPD.sim && ++kroku % 50 ? Promise.resolve() : new Promise<void>(r => setTimeout(r, ms / tempo())));
export { lerp };
