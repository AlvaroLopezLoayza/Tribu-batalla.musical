let database: Promise<IDBDatabase> | undefined;
function db() {
  return database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('tribu-audio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { database = undefined; reject(new Error('No se pudo abrir el almacenamiento de audio.')); };
  });
}
export async function getAudio(id: string): Promise<Blob | undefined> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const req = database.transaction('files').objectStore('files').get(id);
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
export async function putAudios(files: { id: string; blob: Blob }[]): Promise<void> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('files', 'readwrite');
    files.forEach(f => transaction.objectStore('files').put(f.blob, f.id));
    transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(new Error('No se pudo guardar el audio. Revisa el espacio disponible.'));
    transaction.onabort = () => reject(new Error('El guardado de audio fue interrumpido.'));
  });
}
