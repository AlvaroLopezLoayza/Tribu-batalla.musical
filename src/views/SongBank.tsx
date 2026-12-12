import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileAudio, Headphones, ImagePlus, ListFilter, MoreHorizontal, Music2, Pause, Pencil, Play, Plus, Search, Square, Trash2, Upload, X } from 'lucide-react';
import { useHost } from '../state/HostContext';
import type { Song } from '../domain/types';
import { Button, IconButton, Modal, Tag, formatTime } from '../components/ui';
import { putAudios } from '../lib/db';
import { readDataUrl, songsSchema } from '../lib/backup';
import { ClipPlayer } from '../lib/audio';
export function SongBank() {
  const { state: s, dispatch, notify, stop } = useHost();
  const [query, setQuery] = useState(''), [filter, setFilter] = useState(-1), [editing, setEditing] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState<Song | null>(null), [busy, setBusy] = useState(false), [playing, setPlaying] = useState<string | null>(null);
  const upload = useRef<HTMLInputElement>(null), replacement = useRef<File | null>(null);
  const preview = useRef<ClipPlayer | null>(null);
  useEffect(() => { const p = new ClipPlayer(); preview.current = p; p.onChange = active => { if (!active) setPlaying(null); }; return () => p.stop(); }, []);
  const update = (songs: Song[]) => dispatch({ type: 'SONGS', songs });
  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true);
    try {
      if (s.songs.length + files.length > 500) throw new Error('El banco admite hasta 500 canciones.');
      const audios = Array.from(files).map(file => {
        if (!/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name) || file.size > 100 * 1024 * 1024) throw new Error('Usa archivos de audio de hasta 100 MB cada uno.');
        return { id: crypto.randomUUID(), blob: file };
      });
      await putAudios(audios);
      const songs: Song[] = audios.map(({ id, blob }) => ({ id, audioId: id, title: (blob as File).name.replace(/\.[^.]+$/, ''), artist: '', difficulty: filter >= 0 ? filter : 0,
        start: 0, duration: s.config.clipDuration, alternative: '', hint: '', image: '', tiebreak: filter === 3, demo: false }));
      update([...s.songs, ...songs]); replacement.current = null; setEditing(songs[0]); notify(`${songs.length} archivo(s) guardado(s). Edita el título y el fragmento antes del evento.`);
    } catch (e) { notify((e as Error).message); } finally { setBusy(false); }
  };
  const playPreview = async (song: Song) => {
    stop(); if (playing === song.id) { preview.current?.stop(); setPlaying(null); return; }
    try { await preview.current?.play(song, s.config.musicVolume); setPlaying(song.id); }
    catch (e) { notify((e as Error).message); setPlaying(null); }
  };
  const save = async () => {
    if (!editing) return;
    const parsed = songsSchema.safeParse([editing]);
    if (!parsed.success) { notify('Revisa los campos. El título es obligatorio, el inicio debe ser positivo y el fragmento de 1 a 120 segundos.'); return; }
    setBusy(true);
    try {
      let song = editing;
      if (replacement.current) {
        const file = replacement.current;
        if (file.size > 100 * 1024 * 1024 || !/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) throw new Error('Archivo inválido. Usa audio de hasta 100 MB.');
        const audioId = crypto.randomUUID(); await putAudios([{ id: audioId, blob: file }]); song = { ...song, audioId, demo: false };
      }
      update(s.songs.map(item => item.id === song.id ? song : item)); preview.current?.stop(); setEditing(null); notify('Canción guardada.');
    } catch (e) { notify((e as Error).message); } finally { setBusy(false); }
  };
  const list = s.songs.filter(song => (filter < 0 || (filter === 3 ? song.tiebreak : song.difficulty === filter && !song.tiebreak)) && `${song.title} ${song.artist}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <><div className="page-heading"><div><div className="eyebrow">TU PLAYLIST. TU BATALLA.</div><h1>El ritmo empieza aquí<span>.</span></h1><p>Prepara los fragmentos que pondrán a prueba a cada tribu.</p></div><Button variant="primary" disabled={busy} onClick={() => upload.current?.click()}><Upload size={16} />{busy ? 'Guardando…' : 'Cargar canciones'}</Button><input className="sr-only" ref={upload} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac" multiple onChange={e => { void addFiles(e.target.files); e.target.value = ''; }} /></div>
    <div className="stats-grid"><div className="stat-card"><Music2 /><strong>{s.songs.length}</strong><span>Canciones en el banco</span></div><div className="stat-card"><Headphones /><strong>{s.songs.filter(s => !s.demo).length}</strong><span>Archivos reales cargados</span></div><div className="stat-card"><FileAudio /><strong>{s.songs.filter(s => s.tiebreak).length}</strong><span>Reservas para desempate</span></div><div className="stat-card"><Check /><strong>{s.game.used.length}</strong><span>Canciones utilizadas</span></div></div>
    <div className="song-toolbar"><div className="filter-tabs"><button className={filter === -1 ? 'active' : ''} onClick={() => setFilter(-1)}>Todas</button>{s.config.rounds.map(r => <button key={r.id} className={filter === r.id ? 'active' : ''} onClick={() => setFilter(r.id)}>{r.name}</button>)}</div><label className="search-field"><Search size={16} /><input placeholder="Buscar una canción…" aria-label="Buscar canciones" value={query} onChange={e => setQuery(e.target.value)} /></label></div>
    <section className="panel song-table"><div className="table-head"><span>CANCIÓN / ARTISTA</span><span>RONDA</span><span>FRAGMENTO</span><span>ESTADO</span><span>ACCIONES</span></div>{list.length ? list.map(song => <div className="song-table-row" key={song.id}><div className="song-cell"><button className="song-preview-button" aria-label={`Escuchar ${song.title}`} onClick={() => void playPreview(song)}>{playing === song.id ? <Square size={15} /> : <Play size={15} />}</button><div><strong>{song.title}</strong><small>{song.artist || 'Sin artista'}{song.demo && ' · DEMO'}</small></div></div><Tag>{s.config.rounds[song.tiebreak ? 3 : song.difficulty].name}</Tag><span className="clip-cell">{formatTime(song.start)} → {formatTime(song.start + song.duration)}<small>{song.duration} segundos</small></span><button className={`status-pill ${s.game.used.includes(song.id) ? 'used' : ''}`} onClick={() => dispatch({ type: 'USED', id: song.id })}>{s.game.used.includes(song.id) ? 'Usada' : 'Disponible'}</button><div className="table-actions"><IconButton label={`Editar ${song.title}`} onClick={() => { preview.current?.stop(); replacement.current = null; setEditing({ ...song }); }}><Pencil size={15} /></IconButton><IconButton label={`Duplicar ${song.title}`} onClick={() => { if (s.songs.length >= 500) { notify('Máximo 500 canciones.'); return; } update([...s.songs, { ...song, id: crypto.randomUUID(), title: `${song.title} (copia)` }]); notify('Canción duplicada. Puedes editarla.'); }}><Copy size={15} /></IconButton><IconButton label={`Eliminar ${song.title}`} disabled={song.id === s.game.songId} onClick={() => setDeleting(song)}><Trash2 size={15} /></IconButton></div></div>) : <div className="empty-state"><Music2 size={32} /><h3>No encontramos canciones.</h3><p>Cambia los filtros o carga un archivo de audio.</p><Button onClick={() => upload.current?.click()}><Plus size={16} />Cargar audio</Button></div>}</section><p className="footnote"><ShieldIcon /> Tus audios se guardan en este navegador. Exporta un respaldo para llevarlos a otra computadora.</p>
    {editing && <Modal title="Prepara el próximo reto" wide onClose={() => { if (!busy) { preview.current?.stop(); setEditing(null); } }}><form onSubmit={e => { e.preventDefault(); void save(); }}><div className="form-grid"><label>Título de la canción<input required maxLength={200} value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} /></label><label>Artista o intérprete<input maxLength={200} value={editing.artist} onChange={e => setEditing({ ...editing, artist: e.target.value })} /></label><label>Ronda<select value={editing.tiebreak ? 3 : editing.difficulty} onChange={e => setEditing({ ...editing, difficulty: +e.target.value, tiebreak: +e.target.value === 3 })}>{s.config.rounds.map(r => <option key={r.id} value={r.id}>{r.name} · {r.difficulty}</option>)}</select></label><label>Respuesta alternativa<input maxLength={200} value={editing.alternative} onChange={e => setEditing({ ...editing, alternative: e.target.value })} /></label><label>Inicio del fragmento (segundos)<input required type="number" min="0" max="86400" step="0.1" value={editing.start} onChange={e => setEditing({ ...editing, start: +e.target.value })} /></label><label>Duración del fragmento (segundos)<input required type="number" min="1" max="120" step="0.1" value={editing.duration} onChange={e => setEditing({ ...editing, duration: +e.target.value })} /></label><label className="span-2">Pista para los equipos<textarea maxLength={500} value={editing.hint} onChange={e => setEditing({ ...editing, hint: e.target.value })} rows={2} /></label><label className="file-drop"><FileAudio size={19} /><span>{replacement.current?.name || 'Reemplazar archivo de audio'}</span><input type="file" accept="audio/*" onChange={e => { replacement.current = e.target.files?.[0] || null; setEditing({ ...editing }); }} /></label><label className="file-drop"><ImagePlus size={19} /><span>{editing.image ? 'Cambiar imagen de revelación' : 'Imagen de revelación (opcional)'}</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 4 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { notify('Usa una imagen JPG, PNG o WebP de hasta 4 MB.'); return; } try { setEditing({ ...editing, image: await readDataUrl(file) }); } catch (e) { notify((e as Error).message); } }} /></label></div>{editing.image && <div className="song-image-preview"><img src={editing.image} alt="Revelación" /><Button type="button" onClick={() => setEditing({ ...editing, image: '' })}><X size={14} />Quitar imagen</Button></div>}<div className="clip-preview"><Headphones size={18} /><span>Escucha el fragmento antes de guardar.</span><Button type="button" disabled={!!replacement.current} onClick={() => void playPreview(editing)}>{playing === editing.id ? <Square size={15} /> : <Play size={15} />}{playing === editing.id ? 'Detener' : 'Probar fragmento'}</Button></div><div className="modal-actions"><Button type="button" disabled={busy} onClick={() => { preview.current?.stop(); setEditing(null); }}>Cancelar</Button><Button variant="primary" disabled={busy} type="submit">{busy ? 'Guardando…' : 'Guardar canción'}<Check size={16} /></Button></div></form></Modal>}
    {deleting && <Modal title="¿Eliminar esta canción?" onClose={() => setDeleting(null)}><p>«{deleting.title}» se quitará del banco. Esta acción no se puede deshacer.</p><div className="modal-actions"><Button onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="danger" onClick={() => { preview.current?.stop(); update(s.songs.filter(song => song.id !== deleting.id)); setDeleting(null); notify('Canción eliminada.'); }}>Eliminar canción</Button></div></Modal>}
  </>;
}
function ShieldIcon() { return <FileAudio size={15} />; }
