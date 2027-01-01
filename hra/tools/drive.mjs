// Ovladač skrytého Chromu pro testy a „pec“ na grafiku. Vlastní dočasný profil, na uživatelův Chrome nesahá.
//   import { open } from './drive.mjs';  const p = await open('http://localhost:5183/', { w:1440, h:900, dpr:1, touch:false });
//   await p.eval('1+1'); await p.wait(300); await p.shot('/abs/a.png', {scale:.6}); await p.click(x,y); await p.key('Enter'); p.logs; await p.close();
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// zkoušky nemají brát výkon tomu, co na počítači zrovna běží
try {
  os.setPriority(12);
} catch {}
/** Kde je Chrome; jinou cestu dá proměnná CHROME. */
const CH =
  process.env.CHROME ||
  { darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }[
    process.platform
  ] ||
  'google-chrome';
/** Profil z malé zásoby: zůstává v něm přeložená grafika (start je pak rychlejší), uložené hry se pokaždé smažou. */
function profil() {
  for (let i = 0; i < 6; i++) {
    const d = path.join(os.tmpdir(), 'se-chrome-zasoba-' + i),
      z = path.join(d, 'zamek');
    fs.mkdirSync(d, { recursive: true });
    try {
      const pid = +fs.readFileSync(z, 'utf8');
      process.kill(pid, 0);
      continue; // profil právě někdo používá
    } catch {}
    fs.writeFileSync(z, String(process.pid));
    if (+fs.readFileSync(z, 'utf8') !== process.pid) continue;
    for (const x of ['Local Storage', 'IndexedDB', 'Session Storage', 'Sessions', 'databases', 'Preferences'])
      fs.rmSync(path.join(d, 'Default', x), { recursive: true, force: true });
    for (const x of ['SingletonLock', 'SingletonSocket', 'SingletonCookie', 'DevToolsActivePort']) fs.rmSync(path.join(d, x), { force: true });
    return d;
  }
  return fs.mkdtempSync(path.join(os.tmpdir(), 'se-chrome-'));
}
/** Najednou smí na počítači běžet jen pár skrytých Chromů, i když je pouští víc zkoušek naráz: víc by jich neunesl. */
const MIST = () => {
    let strop = 99;
    try {
      // strop pro celý počítač jde měnit i za běhu: číslo v tomhle souboru
      strop = +fs.readFileSync(path.join(os.tmpdir(), 'se-chrome-max'), 'utf8') || 99;
    } catch {}
    return Math.min(strop, +(process.env.CHROMU || (process.env.CI ? 99 : 3)));
  },
  drzim = new Set();
async function misto() {
  const d = path.join(os.tmpdir(), 'se-chrome-mista'),
    t0 = Date.now();
  fs.mkdirSync(d, { recursive: true });
  for (;;) {
    for (let i = 0; i < MIST(); i++) {
      const f = path.join(d, String(i));
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        drzim.add(f);
        return f;
      } catch {
        // po spadlé zkoušce místo nikdo neuvolnil
        try {
          process.kill(+fs.readFileSync(f, 'utf8'), 0);
        } catch (e) {
          if (e.code !== 'EPERM') fs.rmSync(f, { force: true });
        }
      }
    }
    // kdo potřebuje dva prohlížeče naráz, nesmí čekat navěky sám na sebe
    if (Date.now() - t0 > 480000) return '';
    await new Promise(r => setTimeout(r, 900 + Math.random() * 900));
  }
}
const uvolni = f => {
  if (f && drzim.delete(f)) fs.rmSync(f, { force: true });
};
/** Všechny Chromy, které tenhle proces spustil: když vyprší čas jednomu, nezůstane viset žádný. */
const bezi = new Set();
const zavriVse = () => {
  for (const q of bezi)
    try {
      q.kill('SIGKILL');
    } catch {}
  for (const f of drzim) uvolni(f);
};
// ani po pádu zkoušky nebo přerušení zvenku nesmí zůstat viset
process.on('exit', zavriVse);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', ...(process.platform === 'win32' ? [] : ['SIGALRM'])]) process.on(s, () => process.exit(130));
/**
 * Zamčení myši se ve zkouškách jen hraje. I skrytý Chrome totiž při odemčení posune opravdový kurzor tam, kde byl při
 * zamčení, a tomu, kdo zrovna u počítače sedí, by myš skákala po obrazovce.
 */
const ZAMEK = `(() => {
  let kdo = null;
  const ted = e => { kdo = e; document.dispatchEvent(new Event('pointerlockchange')); };
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => (kdo && kdo.isConnected ? kdo : null) });
  Element.prototype.requestPointerLock = function () {
    return new Promise((ok, ne) => setTimeout(() => {
      if (!document.hasFocus()) return ne(new DOMException('okno není v popředí', 'WrongDocumentError'));
      ted(this); ok();
    }, 30));
  };
  Document.prototype.exitPointerLock = () => void setTimeout(() => kdo && ted(null), 10);
})()`;
export async function open(url, { w = 1440, h = 900, dpr = 1, touch = false, args = [], limit = 100000, init = '', jenTohle = false } = {}) {
  const drzene = await misto(),
    dir = profil();
  const pr = spawn(
    CH,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      '--user-data-dir=' + dir,
      '--no-first-run',
      '--no-default-browser-check',
      ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []),
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      '--mute-audio',
      `--window-size=${w},${h}`,
      ...args,
      'about:blank'
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  bezi.add(pr);
  pr.on('exit', () => {
    bezi.delete(pr);
    uvolni(drzene);
  });
  const dog = setTimeout(() => {
    console.error('drive: vypršel limit ' + limit + ' ms, zavírám Chrome');
    // u várky her se zavře jen ta zaseknutá, ostatní dohrají
    if (jenTohle) {
      try {
        pr.kill('SIGKILL');
      } catch {}
      return;
    }
    process.exit(3);
  }, limit);
  const ws = await new Promise((ok, no) => {
    let b = '';
    const t = setTimeout(() => {
      try {
        pr.kill('SIGKILL');
      } catch {}
      clearTimeout(dog);
      no(new Error('Chrome nenaběhl'));
    }, 40000);
    pr.stderr.on('data', d => {
      b += d;
      const m = b.match(/ws:\/\/\S+/);
      if (m) {
        clearTimeout(t);
        ok(m[0]);
      }
    });
  });
  const port = new URL(ws).port,
    tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(),
    page = tabs.find(t => t.type === 'page');
  const s = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => (s.onopen = r));
  let id = 0;
  s.onclose = () => {
    for (const q of wait.values()) q[1](new Error('Chrome se zavřel'));
    wait.clear();
  };
  const wait = new Map(),
    logs = [],
    ev = {};
  s.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const q = wait.get(d.id);
      wait.delete(d.id);
      d.error ? q[1](new Error(d.error.message)) : q[0](d.result);
    } else {
      if (d.method === 'Runtime.consoleAPICalled')
        logs.push(
          d.params.type +
            ': ' +
            d.params.args
              .map(a => a.value ?? a.description ?? '')
              .join(' ')
              .slice(0, 600)
        );
      if (d.method === 'Runtime.exceptionThrown')
        logs.push('CHYBA: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 900));
      ev[d.method]?.(d.params);
    }
  };
  const cmd = (method, params = {}) =>
    new Promise((a, b) => {
      const i = ++id;
      wait.set(i, [a, b]);
      s.send(JSON.stringify({ id: i, method, params }));
    });
  await cmd('Runtime.enable');
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch });
  if (touch) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: ZAMEK });
  if (init) await cmd('Page.addScriptToEvaluateOnNewDocument', { source: init });
  const load = new Promise(r => (ev['Page.loadEventFired'] = r));
  await cmd('Page.navigate', { url });
  await load;
  const p = {
    logs,
    cmd,
    on(m, f) {
      ev[m] = f;
    },
    wait: ms => new Promise(r => setTimeout(r, ms)),
    async eval(js) {
      const r = await cmd('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, replMode: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async until(js, ms = 15000) {
      const t = Date.now();
      while (Date.now() - t < ms) {
        if (await p.eval(js)) return true;
        await p.wait(80);
      }
      throw new Error('nedočkal jsem se: ' + js);
    },
    async shot(file, { scale = 1, clip } = {}) {
      const r = await cmd('Page.captureScreenshot', {
        format: file.endsWith('.png') ? 'png' : 'jpeg',
        ...(file.endsWith('.png') ? {} : { quality: 86 }),
        clip: { x: 0, y: 0, width: w, height: h, scale, ...clip }
      });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return file;
    },
    async click(x, y) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await cmd('Input.dispatchMouseEvent', {
          type,
          x,
          y,
          button: type === 'mouseMoved' ? 'none' : 'left',
          clickCount: type === 'mouseMoved' ? 0 : 1
        });
    },
    /** Jednotlivá událost myši; b: 0 levé, 2 pravé. */
    async mouse(type, x, y, b = 0) {
      const B = ['left', 'middle', 'right'][b];
      await cmd('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        button: type === 'mouseMoved' && !p.drzi ? 'none' : B,
        buttons: type === 'mouseReleased' ? 0 : p.drzi || type === 'mousePressed' ? [1, 4, 2][b] : 0,
        clickCount: type === 'mouseMoved' ? 0 : 1
      });
      if (type === 'mousePressed') p.drzi = 1;
      if (type === 'mouseReleased') p.drzi = 0;
    },
    async tap(x, y) {
      await cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    async wheel(x, y, dy) {
      await cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy });
    },
    async key(k) {
      for (const type of ['keyDown', 'keyUp'])
        await cmd('Input.dispatchKeyEvent', { type, key: k, code: k.length == 1 ? 'Key' + k.toUpperCase() : k });
    },
    async clickText(sel, txt) {
      const b = await p.eval(
        `(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.offsetParent!==null&&e.textContent.includes(${JSON.stringify(txt)}));if(!e)return null;const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`
      );
      if (!b) throw new Error('nenašel jsem ' + sel + ' „' + txt + '“');
      await p.click(...b);
      return b;
    },
    async close() {
      clearTimeout(dog);
      try {
        // Chrome se zavře dřív, než stihne odpovědět
        await Promise.race([cmd('Browser.close'), new Promise(r => setTimeout(r, 900))]);
      } catch {}
      setTimeout(() => {
        try {
          pr.kill();
        } catch {}
      }, 300);
      await new Promise(r => {
        pr.on('exit', r);
        setTimeout(r, 1500);
      });
      try {
        if (dir.includes('zasoba')) fs.rmSync(path.join(dir, 'zamek'), { force: true });
        else fs.rmSync(dir, { recursive: true, force: true, maxRetries: 6, retryDelay: 150 });
      } catch {}
      // ať po testu nezůstane viset nic otevřeného
      try {
        s.close();
        pr.stderr.destroy();
        pr.unref();
      } catch {}
    }
  };
  return p;
}
