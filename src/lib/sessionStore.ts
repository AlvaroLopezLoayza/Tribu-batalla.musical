import type { PublicState, State } from '../domain/types';

// Separate database so an open projector or older audio connection cannot block an upgrade.
let opening: Promise<IDBDatabase> | undefined;
function openSessions() {
  if (opening) return opening;
  opening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('tribu-partidas', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); opening = undefined; };
      resolve(db);
    };
  }).catch(error => { opening = undefined; throw error; });
  return opening;
}
export function readSession(key: 'host'): Promise<State | undefined>;
export function readSession(key: 'public'): Promise<PublicState | undefined>;
export async function readSession(key: 'host' | 'public') {
  const db = await openSessions();
  return new Promise<State | PublicState | undefined>((resolve, reject) => {
    const read = db.transaction('snapshots').objectStore('snapshots').get(key);
    read.onsuccess = () => resolve(read.result);
    read.onerror = () => reject(read.error);
  });
}
export async function writeSession(state: State, screen: PublicState) {
  const db = await openSessions();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('snapshots', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Escritura interrumpida'));
    const store = tx.objectStore('snapshots');
    store.put(state, 'host');
    store.put(screen, 'public');
  });
}
export function storageFailure(error: unknown) {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'QuotaExceededError') return 'El navegador se quedó sin espacio para este sitio.';
  if (name === 'SecurityError' || name === 'NotAllowedError') return 'El navegador bloqueó el almacenamiento de este sitio.';
  return 'El navegador no pudo completar el guardado local.';
}
