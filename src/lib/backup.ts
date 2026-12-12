import { z } from 'zod';
import { getAudio, putAudios } from './db';
import { freshGame } from '../domain/defaults';
import type { Config, Song, State } from '../domain/types';
const short = z.string().max(200);
const image = z.string().max(7_000_000).refine(v => !v || /^\/tribes\/[a-z]+\.jpg$/.test(v) || /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(v), 'Imagen no válida');
export const configSchema = z.object({
  eventName: short.min(1), gameName: short.min(1), slogan: short,
  teams: z.array(z.object({ id: z.string().regex(/^[a-zA-Z0-9-]+$/).max(80), name: short.min(1), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), emblem: image })).length(4)
    .refine(teams => new Set(teams.map(t => t.id)).size === 4, 'Los equipos deben tener identificadores únicos'),
  rounds: z.array(z.object({ id: z.number().int().min(0).max(3), name: short.min(1), difficulty: short, points: z.number().int().min(1).max(100000) })).length(4),
  clipDuration: z.number().int().min(1).max(120), answerDuration: z.number().int().min(1).max(300),
  penalties: z.boolean(), penaltyPoints: z.number().int().min(0).max(100000),
  musicVolume: z.number().min(0).max(1), fxVolume: z.number().min(0).max(1), fxEnabled: z.boolean(), demo: z.boolean(),
});
const songSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]+$/).max(100), title: short.min(1), artist: short, difficulty: z.number().int().min(0).max(3),
  audioId: z.string().max(100), start: z.number().min(0).max(86400), duration: z.number().min(1).max(120),
  alternative: short, hint: z.string().max(500), image: z.union([image, z.string().regex(/^cover:[a-f0-9-]{36}$/)]), tiebreak: z.boolean(), demo: z.boolean(),
});
export const songsSchema = z.array(songSchema).max(500).refine(songs => new Set(songs.map(s => s.id)).size === songs.length, 'Identifiants de canciones duplicados');
const backupSchema = z.object({ format: z.literal('tribu-event'), version: z.literal(1), config: configSchema, songs: songsSchema,
  files: z.array(z.object({ id: z.string().max(100), data: z.string().regex(/^data:audio\/[a-zA-Z0-9.+-]+;base64,[a-zA-Z0-9+/=]*$/) })).max(500) });
export function readDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('No se pudo leer el archivo.')); reader.readAsDataURL(file); });
}
export async function exportEvent(config: Config, songs: Song[]) {
  const ids = [...new Set(songs.filter(s => !s.demo).map(s => s.audioId))];
  const files = await Promise.all(ids.map(async id => {
    const blob = await getAudio(id); if (!blob) throw new Error('Falta un archivo de audio. Cárgalo antes de exportar.');
    return { id, data: await readDataUrl(blob) };
  }));
  const portableSongs = await Promise.all(songs.map(async song => {
    if (!song.image.startsWith('cover:')) return song;
    const cover = await getAudio(song.image);
    if (!cover) throw new Error(`Falta la portada de ${song.title}.`);
    return { ...song, image: await readDataUrl(cover) };
  }));
  const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'tribu-event', version: 1, config, songs: portableSongs, files })], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = 'tribu-evento.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export async function importEvent(file: File): Promise<State> {
  if (file.size > 300 * 1024 * 1024) throw new Error('El respaldo supera el límite de 300 MB.');
  const parsed = backupSchema.safeParse(JSON.parse(await file.text()));
  if (!parsed.success) throw new Error('Respaldo inválido o incompatible. Usa un JSON exportado por TRIBU.');
  const { config, songs, files } = parsed.data;
  if (songs.some(s => !s.demo && !files.some(f => f.id === s.audioId))) throw new Error('El respaldo está incompleto: faltan archivos de audio.');
  // Decode everything before beginning the atomic IndexedDB write.
  const decoded = files.map(f => {
    const [header, base64] = f.data.split(','); const binary = atob(base64);
    return { id: f.id, blob: new Blob([Uint8Array.from(binary, c => c.charCodeAt(0))], { type: header.slice(5, -7) }) };
  });
  for (const song of songs) {
    if (song.image.startsWith('cover:')) throw new Error('El respaldo no contiene una portada.');
    if (!song.image.startsWith('data:')) continue;
    const [header, base64] = song.image.split(',');
    const id = 'cover:' + crypto.randomUUID();
    decoded.push({ id, blob: new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: header.slice(5, -7) }) });
    song.image = id;
  }
  await putAudios(decoded);
  return { version: 1, config, songs, game: freshGame(config), log: [], past: [], future: [] };
}
