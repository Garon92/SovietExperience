// Hlídač plynulosti: když grafika nestíhá, ubere obrazu nejdřív jemnost a pak kvalitu. Když zase stíhá (zavřel se jiný program),
// po chvíli je vrátí. Krok, který neprojde, hned couvne a další pokus přijde až za trojnásobnou dobu, ať obraz neskáče sem a tam.
// Počítá zmeškané snímky, ne průměr: jedno škobrtnutí při ukládání nebo příchodu na nové místo není důvod kazit obraz.
export interface Obraz {
  /** jemnost scény 0,8–1 */ res: number;
  /** kvalita 0–2 */ q: number;
  /** kvalitu si vybral hráč, do té se nesahá */ userQ?: boolean;
  setRes(r: number): void;
  setQ(q: 0 | 1 | 2): void;
}
export const DNO = 0.8;
const KROK = 0.1,
  /** z kolika snímků je jedno měření */ MERENI = 70,
  /** delší snímek obrazovku zmeškal (šedesát za vteřinu je 0,0167) */ POZDE = 0.0215,
  /** jaký díl zmeškaných už je vidět a jaký ještě ne */ VAZNE = 0.22,
  HLADCE = 0.08,
  /** po kolika hladkých měřeních se zkusí jemnější obraz, a nejvýš po kolika (deset minut) */ KLID = 15,
  NEJVIC = 520;
export class Hlidac {
  private acc = 0;
  private cnt = 0;
  private pozde = 0;
  private lag = 0;
  private slow = 0;
  /** kolik měření po sobě to běží hladce a kolik jich bude potřeba */ private klid = 0;
  private cekat = KLID;
  /** o kolik stupňů kvality slevil sám; jen ty smí vrátit */ private slevil = 0;
  /** co zvedl naposledy a před kolika měřeními */ private zved: 'res' | 'q' | null = null;
  private stari = 0;
  /** jak dlouho trval snímek, než začal ubírat */ private pred = 0;
  /** kolik měření nemá cenu ubírat, protože to minule nepomohlo */ private marne = 0;
  private marneNa = NEJVIC;
  constructor(private e: Obraz) {}
  /** Obraz je právě chudší, než jaký by hráč měl na volném počítači. */
  get ubral() {
    return this.slevil > 0 || this.e.res < 0.99;
  }
  /** Otevřené okno nebo pohled z očí: tyhle snímky o městě nic neříkají. */
  zahod() {
    this.acc = this.cnt = this.pozde = 0;
  }
  /** Nakreslený snímek trval `od` vteřin; po každém měření vrátí průměr. */
  snimek(od: number): number | undefined {
    if (od >= 0.4) return;
    this.acc += od;
    if (od > POZDE) this.pozde++;
    if (++this.cnt < MERENI) return;
    const f = this.acc / this.cnt,
      p = this.pozde / this.cnt;
    this.zahod();
    this.stari++;
    if (this.marne > 0) this.marne--;
    if (p > VAZNE) this.vazne(f);
    else if (p < HLADCE) this.hladce();
    else this.lag = this.klid = 0;
    return f;
  }
  private vazne(f: number) {
    const e = this.e;
    this.klid = 0;
    this.slow = f > 0.034 ? this.slow + 1 : 0;
    if (this.marne || ++this.lag < 3) return;
    this.lag = 0;
    const hned = this.zved && this.stari < 60,
      dole = e.res <= DNO + 0.01;
    if (!this.ubral) this.pred = f;
    if (this.zved) this.cekat = Math.min(NEJVIC, this.cekat * (hned ? 3 : 1.5));
    if (hned && this.zved === 'q') this.uber();
    else if (!dole) e.setRes(Math.max(DNO, e.res - KROK));
    else if (this.pred && f > this.pred * 0.93) this.vzdej();
    else if (this.slow >= 3 && e.q > 0 && !e.userQ) this.uber();
    this.zved = null;
  }
  /** Ani nejhrubší obraz nepomohl: brzdí něco jiného (úspora baterie drží prohlížeč na třiceti snímcích). Ať je tedy aspoň hezky. */
  private vzdej() {
    const e = this.e;
    this.marne = this.marneNa;
    this.marneNa = Math.min(NEJVIC * 3, this.marneNa * 2);
    this.slow = this.pred = 0;
    if (this.slevil) e.setQ(Math.min(2, e.q + this.slevil) as 1 | 2);
    this.slevil = 0;
    e.setRes(1);
  }
  private uber() {
    this.slow = 0;
    this.slevil++;
    this.e.setQ((this.e.q - 1) as 0 | 1);
  }
  private hladce() {
    const e = this.e,
      kvalita = this.slevil > 0 && !e.userQ;
    this.lag = this.slow = 0;
    // nový stupeň vydržel osm minut: příště se zase zkouší brzy
    if (this.zved && this.stari > 400) this.cekat = KLID;
    if (e.res > 0.99 && !kvalita) this.klid = 0;
    else if (++this.klid >= this.cekat) {
      this.klid = this.stari = 0;
      // kvalita je vidět víc než jemnost, vrací se první
      if (kvalita && e.res > 0.79) {
        this.zved = 'q';
        this.slevil--;
        e.setQ((e.q + 1) as 1 | 2);
      } else {
        this.zved = 'res';
        e.setRes(Math.min(1, e.res + KROK));
      }
    }
  }
}
