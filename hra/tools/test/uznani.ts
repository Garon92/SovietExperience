// Pětiletky, které měří stav: na pořadí nezáleží. Kdo cíle dosáhl dřív, než si plán vybral, tomu se dílo uzná a dar dostane taky.
import { S } from '../../src/core/state';
import { PLANY5, P5 } from '../../src/data/moc';
import * as M from '../../src/game/moc';
import { nova, over, konec } from './svet';

const { G } = nova('vorkuta', 3);
(G as any).srovnejHacky ||= () => {};
const m = () => M.mocS(),
  kraje = (n: number) => {
    m().kraje = Object.fromEntries(
      Object.keys(Object.fromEntries(['sever', 'ural', 'stred', 'jih', 'sibir', 'jakut'].map(k => [k, 1])))
        .slice(0, n)
        .map(k => [k, 1])
    ) as any;
  },
  lidi = (n: number) => void (S.cities.vorkuta.lidi = n);
const stav = PLANY5.filter(p => p.stav);
over(stav.length >= 3, 'plánů, které měří stav, je ' + stav.length);
// dokud pětiletky nejdou, není co uznat
lidi(40);
m().hot = [];
m().dary = [];
m().p5 = undefined;
kraje(0);
over(!M.petiletkaJde() && !M.hotoveDilo().length, 'uznává se dřív, než pětiletky začaly');
over(!M.uznejDilo(G, 'lide') && !m().dary.length, 'dar přišel dřív, než pětiletky začaly');
m().hot = [{ id: 'svetlo', den: 1, za: 20 }] as any;
over(M.petiletkaJde(), 'pětiletky nejdou');
const dar = P5.lide.dar[0];
// pod hranicí je v nabídce, nad ní se uzná
lidi(0);
over(M.mer('lidi') < P5.lide.n && !M.hotoveDilo().includes('lide'), 'uznává se, co ještě není');
lidi(40);
over(M.hotoveDilo().includes('lide'), 'hotové dílo nejde uznat');
const pred = { hot: m().hot.length, pts: S.pts || 0, pet: S.stats.petiletek || 0, xp: S.xp, lvl: S.lvl };
over(M.uznejDilo(G, 'lide') && m().dary.includes(dar), 'dar nepřišel');
over(
  m().hot.length === pred.hot && (S.pts || 0) === pred.pts && (S.stats.petiletek || 0) === pred.pet && S.xp === pred.xp,
  'uznání dalo i to, co patří plánu'
);
over(!M.uznejDilo(G, 'lide') && m().dary.filter(d => d === dar).length === 1, 'dar přišel dvakrát');
// pokles a návrat dar nevezme ani nepřidá
lidi(0);
over(m().dary.includes(dar) && !M.hotoveDilo().includes('lide'), 'po poklesu se dar ztratil');
lidi(40);
over(!M.hotoveDilo().includes('lide'), 'po návratu se nabízí znovu');
// plán přijatý včas dá všechno; uznat ho vedle sebe nejde
m().dary = [];
lidi(0);
M.zacniPlan(G, 'lide');
lidi(40);
over(!M.hotoveDilo().includes('lide'), 'rozdělaný plán se nabízí i k uznání');
const v = M.zkusPlan(G);
over(!!v && m().dary.includes(dar) && (S.stats.petiletek || 0) === pred.pet + 1, 'plán se nesplnil');
over(!M.hotoveDilo().includes('lide'), 'splněný plán se nabízí k uznání');
// vedle jiného rozdělaného plánu to jde
m().dary = [];
M.zacniPlan(G, PLANY5.find(p => !p.stav)!.id);
over(M.hotoveDilo().includes('lide') && M.uznejDilo(G, 'lide') && !!m().p5, 'vedle plánu se dílo neuzná');
konec();
