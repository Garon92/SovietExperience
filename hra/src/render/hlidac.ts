// Hlídač plynulosti: když počítač nestíhá, ubere obrazu nejdřív ostrost a pak kvalitu. Když zase stíhá (zavřel se jiný program),
// po chvíli je vrátí. Krok, který neprojde, hned couvne a další pokus přijde až za trojnásobnou dobu, ať obraz neskáče sem a tam.
export interface Obraz {
  /** ostrost 0,64–1 */ res: number;
  /** kvalita 0–2 */ q: number;
  /** kvalitu si vybral hráč, do té se nesahá */ userQ?: boolean;
  setRes(r: number): void;
  setQ(q: 0 | 1 | 2): void;
}
const KROK = 0.12,
  /** z kolika snímků se počítá průměr */ MERENI = 70,
  /** po kolika hladkých měřeních se zkusí ostřejší obraz, a nejvýš po kolika */ KLID = 20,
  NEJVIC = 2400;
export class Hlidac {
  private acc = 0;
  private cnt = 0;
  private lag = 0;
  private slow = 0;
  /** kolik měření po sobě to běží hladce a kolik jich bude potřeba */ private klid = 0;
  private cekat = KLID;
  /** o kolik stupňů kvality slevil sám; jen ty smí vrátit */ private slevil = 0;
  /** co zvedl naposledy a před kolika měřeními */ private zved: 'res' | 'q' | null = null;
  private stari = 0;
  constructor(private e: Obraz) {}
  /** Otevřené okno nebo pohled z očí: tyhle snímky o městě nic neříkají. */
  zahod() {
    this.acc = this.cnt = 0;
  }
  /** Nakreslený snímek trval `od` vteřin; po každém měření vrátí průměr. */
  snimek(od: number): number | undefined {
    if (od >= 0.4) return;
    this.acc += od;
    if (++this.cnt < MERENI) return;
    const f = this.acc / this.cnt;
    this.zahod();
    this.stari++;
    if (f > 0.0188) this.vazne(f);
    else this.hladce(f);
    return f;
  }
  private vazne(f: number) {
    const e = this.e;
    this.klid = 0;
    this.slow = f > 0.034 ? this.slow + 1 : 0;
    if (++this.lag < 3) return;
    this.lag = 0;
    const hned = this.zved && this.stari < 60;
    if (this.zved) this.cekat = Math.min(NEJVIC, this.cekat * (hned ? 3 : 1.5));
    if (hned && this.zved === 'q') this.uber();
    else {
      if (e.res > 0.65) e.setRes(e.res - KROK);
      if (this.slow >= 3 && e.q > 0 && !e.userQ) this.uber();
    }
    this.zved = null;
  }
  private uber() {
    this.slow = 0;
    this.slevil++;
    this.e.setQ((this.e.q - 1) as 0 | 1);
  }
  private hladce(f: number) {
    const e = this.e,
      kvalita = this.slevil > 0 && !e.userQ;
    this.lag = this.slow = 0;
    // nový stupeň vydržel osm minut: příště se zase zkouší brzy
    if (this.zved && this.stari > 400) this.cekat = KLID;
    if (f > 0.0178 || (e.res > 0.99 && !kvalita)) this.klid = 0;
    else if (++this.klid >= this.cekat) {
      this.klid = this.stari = 0;
      if (e.res < 0.99) {
        this.zved = 'res';
        e.setRes(e.res + KROK);
      } else {
        this.zved = 'q';
        this.slevil--;
        e.setQ((e.q + 1) as 1 | 2);
      }
    }
  }
}
