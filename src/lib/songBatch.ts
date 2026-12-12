import type { Song } from '../domain/types';
import { putAudios } from './db';
import { songsSchema } from './backup';

export const coverPrefix = 'cover:';
const stem = (file: File) => file.name.replace(/\.[^.]+$/, '').trim();
const key = (value: string) => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
export function parseTrack(file: File) {
  const [title, ...artist] = stem(file).split(/\s+[-–—]\s+/);
  return { title: title.trim(), artist: artist.join(' - ').trim() };
}
interface Track { audio: File; cover?: File; title: string; artist: string }
export function planBatch(files: File[], existing: Song[]) {
  const tracks: Track[] = [], notes: string[] = [];
  const images = new Map<string, File[]>(), audioFiles: File[] = [];
  for (const file of files) {
    if (/\.(png|jpe?g)$/i.test(file.name)) {
      const name = key(stem(file));
      images.set(name, [...(images.get(name) ?? []), file]);
    } else if (/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) audioFiles.push(file);
    else notes.push(`Se omitió ${file.name}: formato no admitido.`);
  }
  const identity = (title: string, artist: string) => JSON.stringify([key(title), key(artist)]);
  const seen = new Set(existing.filter(s => !s.demo).map(s => identity(s.title, s.artist)));
  for (const audio of audioFiles) {
    const { title, artist } = parseTrack(audio);
    const id = identity(title, artist);
    const covers = images.get(key(stem(audio))) ?? [];
    images.delete(key(stem(audio)));
    if (seen.has(id)) { notes.push(`Se omitió ${audio.name}: canción repetida.`); continue; }
    if (!audio.size || audio.size > 100 * 1024 ** 2 || !title || title.length > 200 || artist.length > 200) {
      notes.push(`Se omitió ${audio.name}: revisa el nombre y el tamaño (hasta 100 MB).`); continue;
    }
    let cover = covers.length === 1 ? covers[0] : undefined;
    if (covers.length > 1) notes.push(`${title}: hay varias portadas con el mismo nombre. Se importará sin imagen.`);
    if (cover && (!cover.size || cover.size > 4 * 1024 ** 2)) {
      notes.push(`${cover.name}: portada vacía o mayor de 4 MB. Se importará solo el audio.`); cover = undefined;
    }
    tracks.push({ audio, title, artist, cover }); seen.add(id);
  }
  for (const group of images.values()) for (const file of group) notes.push(`Sin audio correspondiente: ${file.name}`);
  return { tracks, notes };
}
export async function saveBatch(tracks: Track[], round: number, duration: number, existing: Song[]) {
  const assets: { id: string; blob: Blob }[] = [];
  const songs = tracks.map(({ audio, cover, title, artist }): Song => {
    const id = crypto.randomUUID(), image = cover ? coverPrefix + crypto.randomUUID() : '';
    assets.push({ id, blob: audio });
    if (cover) assets.push({ id: image, blob: cover.type ? cover : cover.slice(0, cover.size, /\.png$/i.test(cover.name) ? 'image/png' : 'image/jpeg') });
    return { id, audioId: id, title, artist, difficulty: round, duration, start: 0,
      alternative: '', hint: '', image, tiebreak: round === 3, demo: false };
  });
  if (!songsSchema.safeParse([...existing, ...songs]).success) throw new Error('Revisa el lote. El banco admite hasta 500 canciones.');
  await putAudios(assets);
  return songs;
}
