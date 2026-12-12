import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { initialState } from '../domain/defaults';
import { publicState, reducer, remainingTime } from '../domain/engine';
import type { Action, PublicState, State } from '../domain/types';
import { spectrum, bandCount } from '../lib/spectrum';
import { ClipPlayer, playFx } from '../lib/audio';
import { readSession, writeSession, storageFailure } from '../lib/sessionStore';
import { configSchema, songsSchema } from '../lib/backup';
export const HOST_KEY = 'tribu-host-v1', PUBLIC_KEY = 'tribu-public-v1', CHANNEL = 'tribu-live-v1';
async function restore(): Promise<State> {
    let s = await readSession('host');
    if (!s) {
      let raw: string | null = null;
      try { raw = localStorage.getItem(HOST_KEY); }
      catch (error) { if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error; }
      if (!raw) return initialState();
      s = JSON.parse(raw) as State;
    }
    if (s.version !== 1 || !configSchema.safeParse(s.config).success || !songsSchema.safeParse(s.songs).success || !s.game || !Array.isArray(s.game.used) || !s.game.clock || !Array.isArray(s.log) || !s.config.teams.every(t => Number.isFinite(s.game.scores[t.id]?.points))) throw new Error();
    s.game.audioPlaying = false;
    if (s.game.clock.deadline !== null && remainingTime(s.game.clock) === 0) s.game.clock = { remaining: 0, deadline: null };
    s.past = Array.isArray(s.past) ? s.past : []; s.future = Array.isArray(s.future) ? s.future : [];
    return s;

}
interface HostValue {
  saveIssue: string; retrySave: () => void; state: State; dispatch: (action: Action) => void; connected: boolean; writable: boolean;
  notice: string; notify: (message: string) => void; player: ClipPlayer;
  progress: number; play: () => Promise<void>; stop: () => void; openScreen: () => void;
}
const HostContext = createContext<HostValue | null>(null);
export function HostProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, initialState);
  const [connected, setConnected] = useState(false), [writable, setWritable] = useState(false);
  const [notice, setNotice] = useState(''), [progress, setProgress] = useState(0);
  const [saveIssue, setSaveIssue] = useState(''), [retry, setRetry] = useState(0);
  const [loadError, setLoadError] = useState('');
  const player = useMemo(() => new ClipPlayer(), []);
  const latest = useRef(state); latest.current = state;
  const channel = useRef<BroadcastChannel | null>(null); const lastHeartbeat = useRef(0);
  const notify = useCallback((message: string) => setNotice(message), []);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 6500); return () => clearTimeout(t); }, [notice]);
  useEffect(() => {
    const abort = new AbortController(); let release: (() => void) | undefined;
    async function hydrate() {
      try {
        const saved = await restore();
        if (abort.signal.aborted) return;
        rawDispatch({ type: 'IMPORT', state: saved });
        setWritable(true);
      } catch {
        if (!abort.signal.aborted) setLoadError('No se pudo leer la partida guardada. Comprueba los permisos de almacenamiento del sitio y vuelve a intentar.');
      }
    }
    if (navigator.locks) {
      navigator.locks.request('tribu-host', { signal: abort.signal }, async () => {
        await hydrate();
        if (!abort.signal.aborted) await new Promise<void>(resolve => { release = resolve; });
      }).catch(() => {});
    } else void hydrate();
    return () => { abort.abort(); release?.(); };
  }, []);
  const dispatch = useCallback((action: Action) => {
    if (!writable) return;
    // State transitions that affect the stage silence all audio immediately.
    if (!['CONFIG', 'SONGS', 'AUDIO', 'HINT', 'SCORES', 'USED', 'POINTS'].includes(action.type)) player.stop();
    rawDispatch(action);
    const config = latest.current.config;
    if (config.fxEnabled) {
      if (action.type === 'ANSWER') {
        const g = latest.current.game;
        if (g.selectedTeam && g.songId && !g.awarded.includes(g.songId) && !g.attempted.includes(g.selectedTeam)) playFx(action.correct ? 'correct' : 'incorrect', config.fxVolume);
      }
      if (action.type === 'ROUND') playFx('round', config.fxVolume);
      if (action.type === 'SCENE' && ['podium', 'celebration', 'scoreboard'].includes(action.scene)) playFx(action.scene === 'scoreboard' ? 'scoreboard' : 'victory', config.fxVolume);
    }
  }, [writable, player]);
  useEffect(() => {
    player.onSpectrum = levels => {
      spectrum.publish(levels);
      channel.current?.postMessage({ type: 'SPECTRUM', levels });
    };
    player.onChange = (playing, p) => {
      if (p >= 0) setProgress(p);
      if (latest.current.game.audioPlaying !== playing) rawDispatch({ type: 'AUDIO', playing });
    };
    return () => { player.onChange = () => {}; player.dispose(); player.onSpectrum = undefined; };
  }, [player]);
  useEffect(() => { player.setVolume(state.config.musicVolume); }, [player, state.config.musicVolume]);
  useEffect(() => {
    if (!writable) return;
    try {
      const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null; channel.current = bc;
      if (bc) bc.onmessage = e => {
        if (e.data?.type === 'SCREEN_HEARTBEAT') { lastHeartbeat.current = Date.now(); setConnected(true); }
        if (e.data?.type === 'REQUEST_STATE') bc.postMessage({ type: 'STATE', state: publicState(latest.current) });
      };
      const check = setInterval(() => {
        let ping = 0;
        try { ping = Number(localStorage.getItem('tribu-screen-heartbeat')) || 0; } catch { /* heartbeat via channel */ }
        setConnected(Date.now() - Math.max(ping, lastHeartbeat.current) < 6500);
      }, 2000);
      return () => { bc?.close(); channel.current = null; clearInterval(check); };
    } catch { notify('La sincronización entre ventanas no está disponible en este navegador.'); }
  }, [writable, notify]);
  useEffect(() => {
    if (!writable) return;
    const output = publicState(state);
    let current = true;
    void writeSession(state, output).then(() => {
      if (!current) return;
      setSaveIssue('');
      // Retire only our legacy copies, after both IndexedDB records have committed.
      try {
        localStorage.removeItem(HOST_KEY);
        localStorage.removeItem(PUBLIC_KEY);
        if (!channel.current) localStorage.setItem('tribu-projection-revision', String(output.revision));
      } catch { /* Optional notification channel. Game data is already durable. */ }
    }).catch(error => {
      if (current) setSaveIssue(storageFailure(error) + ' Hay cambios sin guardar. Mantén abierta esta pestaña y exporta tu evento.');
    });
    channel.current?.postMessage({ type: 'STATE', state: output });
    return () => { current = false; };
  }, [state, writable, retry]);
  const play = async () => {
    if (!writable || state.game.scene === 'paused' || state.game.finished) return;
    const song = state.songs.find(s => s.id === state.game.songId);
    if (!song) { notify('Selecciona una canción para reproducir el fragmento.'); return; }
    rawDispatch({ type: 'SCENE', scene: 'challenge' });
    try { if (!await player.resume(song)) await player.play(song, state.config.musicVolume); }
    catch (error) { player.stop(); notify(error instanceof Error ? error.message : 'No se pudo reproducir el audio.'); }
  };
  const openScreen = () => {
    const popup = window.open(`${location.pathname}#pantalla`, 'tribu-pantalla', 'popup,width=1280,height=720');
    if (!popup) notify('El navegador bloqueó la ventana. Permite las ventanas emergentes y vuelve a intentarlo.');
  };
  if (loadError) return <main className="page-content"><p role="alert">{loadError}</p><button className="btn" onClick={() => location.reload()}>Reintentar</button></main>;
  return <HostContext.Provider value={{ saveIssue, retrySave: () => setRetry(n => n + 1), state, dispatch, connected, writable, notice, notify, player, progress, play,
    stop: () => player.stop(), openScreen }}><div key={String(writable)}>{children}</div></HostContext.Provider>;
}
export function useHost() { const value = useContext(HostContext); if (!value) throw new Error('HostProvider requerido'); return value; }
export function usePublicState() {
  const [state, setState] = useState<PublicState>(() => {
    try { const value = JSON.parse(localStorage.getItem(PUBLIC_KEY) || 'null'); if (value?.teams && value?.round) return value; } catch { /* initial state */ }
    return { ...publicState(initialState()), revision: 0 };
  });
  useEffect(() => {
    const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
    const accept = (value: PublicState) => setState(previous => value.revision >= previous.revision ? value : previous);
    if (bc) bc.onmessage = e => {
      if (e.data?.type === 'STATE') accept(e.data.state);
      if (e.data?.type === 'SPECTRUM') {
        const levels = e.data.levels;
        if (levels === null || (levels instanceof Uint8Array && levels.length === bandCount)) spectrum.publish(levels);
      }
    };
    let active = true;
    const refresh = () => { void readSession('public').then(value => { if (active && value) accept(value); }).catch(() => {}); };
    refresh();
    bc?.postMessage({ type: 'REQUEST_STATE' });
    const heartbeat = () => { bc?.postMessage({ type: 'SCREEN_HEARTBEAT' }); try { localStorage.setItem('tribu-screen-heartbeat', String(Date.now())); } catch { /* BroadcastChannel still works */ } };
    const storage = (e: StorageEvent) => { if (e.key === 'tribu-projection-revision') refresh(); if (e.key === PUBLIC_KEY && e.newValue) { try { accept(JSON.parse(e.newValue)); } catch { /* ignore malformed events */ } } };
    heartbeat(); const interval = setInterval(heartbeat, 2000); window.addEventListener('storage', storage);
    return () => { active = false; clearInterval(interval); bc?.close(); window.removeEventListener('storage', storage); };
  }, []);
  return state;
}
