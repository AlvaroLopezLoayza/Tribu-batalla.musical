export type Scene = 'welcome' | 'event' | 'game' | 'teams' | 'round' | 'challenge' | 'selected' | 'timer' | 'correct' | 'incorrect' | 'reveal' | 'scoreboard' | 'standings' | 'transition' | 'tiebreak' | 'podium' | 'celebration' | 'paused';
export interface Team { id: string; name: string; color: string; emblem: string }
export interface Round { id: number; name: string; difficulty: string; points: number }
export interface Config {
  eventName: string; gameName: string; slogan: string; teams: Team[]; rounds: Round[];
  clipDuration: number; answerDuration: number; penalties: boolean; penaltyPoints: number;
  musicVolume: number; fxVolume: number; fxEnabled: boolean; demo: boolean;
}
export interface Song {
  id: string; title: string; artist: string; difficulty: number; audioId: string;
  start: number; duration: number; alternative: string; hint: string; image: string; tiebreak: boolean; demo: boolean;
}
export interface Clock { deadline: number | null; remaining: number }
export interface Score { points: number; correct: number }
export interface Game {
  started: boolean; finished: boolean; round: number; challenge: number; songId: string | null;
  scene: Scene; previousScene: Scene; selectedTeam: string | null; used: string[]; awarded: string[];
  attempted: string[]; scores: Record<string, Score>; clock: Clock; hintVisible: boolean; showScores: boolean;
  audioPlaying: boolean;
}
export interface Transaction { id: string; at: number; label: string; teamId?: string; delta?: number }
export interface Snapshot { game: Game; log: Transaction[] }
export interface State { version: 1; config: Config; songs: Song[]; game: Game; log: Transaction[]; past: Snapshot[]; future: Snapshot[] }
export type Action =
  | { type: 'START' } | { type: 'RESET'; demo?: boolean } | { type: 'SCENE'; scene: Scene }
  | { type: 'ROUND'; round: number } | { type: 'SONG'; id: string } | { type: 'NEXT' }
  | { type: 'SELECT'; id: string } | { type: 'ANSWER'; correct: boolean }
  | { type: 'POINTS'; id: string; delta: number } | { type: 'UNDO' } | { type: 'REDO' }
  | { type: 'TIMER'; operation: 'start' | 'pause' | 'reset'; now: number }
  | { type: 'PAUSE'; now: number } | { type: 'HINT' } | { type: 'SCORES' }
  | { type: 'AUDIO'; playing: boolean } | { type: 'CONFIG'; config: Config }
  | { type: 'SONGS'; songs: Song[] } | { type: 'IMPORT'; state: State }
  | { type: 'USED'; id: string };
export interface PublicTeam extends Team, Score {}
export interface PublicState {
  revision: number; eventName: string; gameName: string; slogan: string; teams: PublicTeam[];
  round: Round; roundIndex: number; challenge: number; scene: Scene; selectedTeam: string | null;
  clock: Clock; answerDuration: number; showScores: boolean; audioPlaying: boolean;
  hint?: string; answer?: { title: string; artist: string; alternative: string; image: string };
}
