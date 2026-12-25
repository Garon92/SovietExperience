// Uložená hra i na claude.ai (databáze stránky): začneš na Macu, pokračuješ na mobilu. Jinde nic nedělá a hra jede dál z prohlížeče.
import { S, Save, hook, srovnej } from './state';
const b64 = (a: Uint8Array) => {
    let s = '';
    for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
    return btoa(s);
  },
  raw = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const zip = async (s: string) =>
  b64(new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
export const unzip = (z: string) => new Response(new Blob([raw(z)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
const ME = Math.random().toString(36).slice(2),
  MAX = 240000; // dokument smí mít 256 KiB
let ref: any = null,
  ready = false,
  busy = false,
  dirty = false,
  hlasena = false,
  sent = -1e9;
/** seen = čas poslední verze z claude.ai, která už je v rozehrané hře. */
export const cloud = {
  on: false,
  seen: 0,
  newer: (s: Save) => {
    void s;
  },
  /** hra už se do jednoho dokumentu nevejde: v prohlížeči se ukládá dál, na claude.ai ne */
  velka: () => {}
};
const read = async (d: any): Promise<Save | null> => {
  try {
    return srovnej(JSON.parse(await unzip(d.z)));
  } catch {
    return null;
  }
};
/** Připojí se a vrátí hru uloženou na claude.ai (null = žádná nebo jsme jinde). */
export async function cloudOpen(C: any = (globalThis as any).claude): Promise<Save | null> {
  try {
    if (!C?.use) return null;
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]),
      id = db && user ? await user.id() : null;
    if (!id) return null;
    ref = db.doc(`data/users/${id}/hra4`);
    return await new Promise<Save | null>(res => {
      let first = true;
      ref.onSnapshot(
        async (n: any) => {
          if (n.metadata.fromCache || n.metadata.hasPendingWrites) return;
          const d = n.exists ? n.data() : null;
          if (first) {
            first = false;
            ready = cloud.on = true;
            return res(d ? await read(d) : null);
          }
          if (d && d.me !== ME && d.last > cloud.seen) {
            const s = await read(d);
            if (s) {
              ready = false;
              cloud.newer(s);
            }
          }
        },
        () => {
          ready = cloud.on = false;
          res(null);
        }
      );
    });
  } catch {
    return null;
  }
}
/** Hráč se rozhodl, kterou hru hraje dál. */
export const cloudTake = (last: number) => {
  cloud.seen = last;
  if (cloud.on) ready = true;
};
export const cloudHold = () => {
  ready = false;
};
export async function cloudFlush() {
  if (!ref || !ready || busy || !dirty || !S) return;
  busy = true;
  dirty = false;
  try {
    const last = S.last,
      z = await zip(JSON.stringify(S));
    if (z.length < MAX && ready) {
      await ref.set({ z, last, me: ME, den: Math.floor(S.t / 1440) + 1, lvl: S.lvl });
      cloud.seen = Math.max(cloud.seen, last);
    } else if (ready && !hlasena) {
      hlasena = true;
      cloud.velka();
    }
  } catch (e: any) {
    if (['revoked', 'not_granted', 'invalid_argument', 'capability_disabled'].includes(e?.code)) ready = cloud.on = false;
    else dirty = true;
  }
  sent = performance.now();
  busy = false;
}
hook.saved = () => {
  dirty = true;
  if (performance.now() - sent > 12000) void cloudFlush();
};
// zkoušky pravidel běží bez stránky a není kam ukládat
if (typeof document !== 'undefined') {
  setInterval(() => {
    if (dirty && performance.now() - sent > 12000) void cloudFlush();
  }, 4000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setTimeout(() => void cloudFlush(), 60);
  });
  addEventListener('pagehide', () => void cloudFlush());
}
