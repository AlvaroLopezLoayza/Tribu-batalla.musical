import { freshGame } from './defaults';
import type { Action, Game, PublicState, State } from './types';
export const remainingTime = (clock: Game['clock'], now = Date.now()) => Math.max(0, clock.deadline === null ? clock.remaining : clock.deadline - now);
export function availableSongs(s: State, round = s.game.round) {
  return s.songs.filter(song => !s.game.used.includes(song.id) && (round === 3 ? song.tiebreak : !song.tiebreak && song.difficulty === round) && (s.config.demo || !song.demo));
}
function choose(game: Game, id: string | null, config: State['config']): Game {
  return { ...game, songId: id, selectedTeam: null, scene: game.round === 3 ? 'tiebreak' : 'challenge', hintVisible: false,
    attempted: [], audioPlaying: false, clock: { deadline: null, remaining: config.answerDuration * 1000 } };
}
export function reducer(state: State, action: Action): State {
  if (action.type === 'IMPORT') return action.state;
  if (action.type === 'CONFIG') return { ...state, config: action.config };
  if (action.type === 'SONGS') return { ...state, songs: action.songs };
  if (action.type === 'AUDIO') return { ...state, game: { ...state.game, audioPlaying: action.playing } };
  if (action.type === 'UNDO' || action.type === 'REDO') {
    const source = action.type === 'UNDO' ? state.past : state.future;
    if (!source.length) return state;
    const snapshot = source[source.length - 1];
    const current = { game: state.game, log: state.log };
    return { ...state, game: { ...snapshot.game, audioPlaying: false, clock: { deadline: null, remaining: remainingTime(snapshot.game.clock) } }, log: snapshot.log,
      past: action.type === 'UNDO' ? source.slice(0, -1) : [...state.past, current],
      future: action.type === 'REDO' ? source.slice(0, -1) : [...state.future, current] };
  }
  if (state.game.scene === 'paused' && !['PAUSE', 'RESET', 'POINTS', 'USED'].includes(action.type)) return state;
  let game = structuredClone(state.game);
  let label = ''; let teamId: string | undefined; let delta: number | undefined;
  const round = state.config.rounds[game.round];
  switch (action.type) {
    case 'START':
      if (game.started || !availableSongs(state, 0).length) return state;
      game = { ...choose(game, availableSongs(state, 0)[0].id, state.config), started: true, scene: 'round' };
      label = 'La batalla ha comenzado'; break;
    case 'RESET': {
      const config = { ...state.config, demo: action.demo ?? state.config.demo };
      return { ...state, config, game: freshGame(config), past: [], future: [], log: [] };
    }
    case 'SCENE':
      game.scene = action.scene; game.audioPlaying = false;
      game.clock = { deadline: null, remaining: remainingTime(game.clock) };
      if (action.scene === 'podium' || action.scene === 'celebration') { game.finished = true; }
      label = `Escena: ${action.scene}`; break;
    case 'ROUND':
      if (action.round < 0 || action.round > 3) return state;
      game.round = action.round; game.challenge = 0;
      game.started = true; game.finished = false;
      game = choose(game, availableSongs(state, action.round)[0]?.id ?? null, state.config);
      game.scene = action.round === 3 ? 'tiebreak' : 'round'; label = `Ronda: ${state.config.rounds[action.round].name}`; break;
    case 'SONG':
      if (!availableSongs(state).some(s => s.id === action.id)) return state;
      game = choose(game, action.id, state.config); label = 'Reto seleccionado'; break;
    case 'NEXT': {
      if (!game.started || game.finished || !game.songId) return state;
      if (!game.used.includes(game.songId)) game.used.push(game.songId);
      const nextIndex = game.challenge + 1;
      if (nextIndex >= 3 && game.round < 3) {
        if (game.round === 2) { game.scene = 'podium'; game.finished = true; game.audioPlaying = false; game.clock.deadline = null; label = 'Batalla finalizada'; break; }
        game.round++; game.challenge = 0;
      } else game.challenge = nextIndex;
      const next = availableSongs({ ...state, game }, game.round)[0];
      game = choose(game, next?.id ?? null, state.config);
      if (game.challenge === 0 && game.round < 3) game.scene = 'round';
      label = 'Siguiente reto'; break;
    }
    case 'SELECT':
      if (!game.songId || game.awarded.includes(game.songId) || game.attempted.includes(action.id) || !state.config.teams.some(t => t.id === action.id)) return state;
      game.selectedTeam = action.id; game.scene = 'selected'; game.audioPlaying = false;
      game.clock = { deadline: null, remaining: state.config.answerDuration * 1000 };
      label = `${state.config.teams.find(t => t.id === action.id)?.name} tiene la palabra`; break;
    case 'ANSWER': {
      if (!game.selectedTeam || !game.songId || game.awarded.includes(game.songId) || game.attempted.includes(game.selectedTeam)) return state;
      teamId = game.selectedTeam;
      delta = action.correct ? round.points : state.config.penalties ? -state.config.penaltyPoints : 0;
      game.scores[teamId].points += delta;
      if (action.correct) { game.scores[teamId].correct++; game.awarded.push(game.songId); }
      game.attempted.push(teamId);
      game.clock = { deadline: null, remaining: remainingTime(game.clock) }; game.audioPlaying = false;
      game.scene = action.correct ? 'correct' : 'incorrect';
      label = `${action.correct ? 'Respuesta correcta' : 'Respuesta incorrecta'} · ${state.config.teams.find(t => t.id === teamId)?.name}`; break;
    }
    case 'POINTS':
      if (!game.scores[action.id] || !Number.isFinite(action.delta) || !Number.isInteger(action.delta)) return state;
      teamId = action.id; delta = action.delta; game.scores[teamId].points += delta;
      label = `Ajuste manual · ${state.config.teams.find(t => t.id === teamId)?.name}`; break;
    case 'TIMER':
      if (!game.songId || !game.selectedTeam || game.attempted.includes(game.selectedTeam) || game.awarded.includes(game.songId) || game.scene === 'paused') return state;
      if (action.operation === 'start') {
        if (game.clock.deadline !== null) return state;
        const remaining = game.clock.remaining > 0 ? game.clock.remaining : state.config.answerDuration * 1000;
        game.clock = { remaining, deadline: action.now + remaining }; game.scene = 'timer'; game.audioPlaying = false;
      } else if (action.operation === 'pause') game.clock = { remaining: remainingTime(game.clock, action.now), deadline: null };
      else game.clock = { remaining: state.config.answerDuration * 1000, deadline: null };
      label = action.operation === 'start' ? 'Cronómetro iniciado' : action.operation === 'pause' ? 'Cronómetro pausado' : 'Cronómetro reiniciado'; break;
    case 'PAUSE':
      if (game.scene === 'paused') { game.scene = game.previousScene; label = 'Partida reanudada'; }
      else { game.previousScene = game.scene; game.scene = 'paused'; game.clock = { remaining: remainingTime(game.clock, action.now), deadline: null }; label = 'Pausa de emergencia'; }
      game.audioPlaying = false; break;
    case 'HINT': game.hintVisible = !game.hintVisible; label = game.hintVisible ? 'Pista visible' : 'Pista oculta'; break;
    case 'SCORES': game.showScores = !game.showScores; label = 'Visibilidad del marcador actualizada'; break;
    case 'USED':
      if (game.used.includes(action.id)) game.used = game.used.filter(id => id !== action.id);
      else game.used.push(action.id);
      label = 'Estado de canción actualizado'; break;
  }
  const entry = { id: crypto.randomUUID(), at: Date.now(), label, teamId, delta };
  return { ...state, game, log: [...state.log, entry].slice(-500), past: [...state.past, { game: state.game, log: state.log }].slice(-100), future: [] };
}
export function publicState(s: State): PublicState {
  const song = s.songs.find(song => song.id === s.game.songId);
  return {
    revision: Date.now(), eventName: s.config.eventName, gameName: s.config.gameName, slogan: s.config.slogan,
    teams: s.config.teams.map(t => ({ ...t, ...s.game.scores[t.id] })), round: s.config.rounds[s.game.round],
    roundIndex: s.game.round, challenge: s.game.challenge, scene: s.game.scene, selectedTeam: s.game.selectedTeam,
    clock: s.game.clock, answerDuration: s.config.answerDuration, showScores: s.game.showScores, audioPlaying: s.game.audioPlaying,
    ...(s.game.hintVisible && song ? { hint: song.hint } : {}),
    ...(s.game.scene === 'reveal' && song ? { answer: { title: song.title, artist: song.artist, alternative: song.alternative, image: song.image } } : {}),
  };
}
