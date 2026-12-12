import type { Config, Game, Song, State } from './types';
export const DEFAULT_CONFIG: Config = {
  eventName: 'TRIBU: UNO EN CRISTO', gameName: 'TRIBU BATALLA MUSICAL', slogan: 'Cuatro equipos, una sola tribu.',
  teams: [
    { id: 'tiburon', name: 'Tiburón', color: '#4c9aff', emblem: '/tribes/tiburon.jpg' },
    { id: 'lobos', name: 'Lobos', color: '#77cf65', emblem: '/tribes/lobos.jpg' },
    { id: 'fenix', name: 'Fénix', color: '#ff685f', emblem: '/tribes/fenix.jpg' },
    { id: 'jaguar', name: 'Jaguar', color: '#f4bd4f', emblem: '/tribes/jaguar.jpg' },
  ],
  rounds: [
    { id: 0, name: 'WARM UP', difficulty: 'Fácil', points: 100 },
    { id: 1, name: 'NEXT LEVEL', difficulty: 'Intermedia', points: 200 },
    { id: 2, name: 'FINAL BATTLE', difficulty: 'Difícil', points: 300 },
    { id: 3, name: 'SUDDEN DEATH', difficulty: 'Desempate', points: 100 },
  ],
  clipDuration: 15, answerDuration: 10, penalties: false, penaltyPoints: 50,
  musicVolume: 0.8, fxVolume: 0.35, fxEnabled: true, demo: true,
};
const titles = ['Un nuevo amanecer', 'Juntos en tu luz', 'Somos uno', 'Más allá del cielo', 'Vuelve a latir', 'Camino de esperanza', 'Ecos de tu amor', 'Mi refugio', 'Por siempre fiel', 'Una misma voz', 'Hasta el final'];
export const DEMO_SONGS: Song[] = titles.map((title, i) => ({
  id: `demo-${i}`, title, artist: 'TRIBU · Melodía de prueba', difficulty: Math.min(3, Math.floor(i / 3)),
  audioId: `demo-${i}`, start: 0, duration: 15, alternative: '',
  hint: ['El título habla de un comienzo.', 'La luz es la clave.', 'Una palabra que nos une.'][i % 3],
  image: '', tiebreak: i >= 9, demo: true,
}));
export function freshGame(config: Config): Game {
  return { started: false, finished: false, round: 0, challenge: 0, songId: null, scene: 'welcome', previousScene: 'welcome',
    selectedTeam: null, used: [], awarded: [], attempted: [], scores: Object.fromEntries(config.teams.map(t => [t.id, { points: 0, correct: 0 }])),
    clock: { deadline: null, remaining: config.answerDuration * 1000 }, hintVisible: false, showScores: true, audioPlaying: false };
}
export function initialState(): State {
  const config = structuredClone(DEFAULT_CONFIG);
  return { version: 1, config, songs: structuredClone(DEMO_SONGS), game: freshGame(config), log: [], past: [], future: [] };
}
