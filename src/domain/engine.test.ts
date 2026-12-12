import { describe, expect, it } from 'vitest';
import { initialState } from './defaults';
import { publicState, reducer, remainingTime } from './engine';
describe('Batalla de tres rondas', () => {
  it('adjudica nueve retos diferentes y permite un desempate después del podio', () => {
    let s = reducer(initialState(), { type: 'START' });
    for (let i = 0; i < 9; i++) {
      expect(s.game.round).toBe(Math.floor(i / 3));
      s = reducer(s, { type: 'SELECT', id: 'lobos' });
      s = reducer(s, { type: 'ANSWER', correct: true });
      expect(reducer(s, { type: 'ANSWER', correct: true })).toBe(s);
      s = reducer(s, { type: 'NEXT' });
    }
    expect(s.game.scene).toBe('podium');
    expect(new Set(s.game.used).size).toBe(9);
    expect(s.game.scores.lobos.points).toBe(1800);
    s = reducer(s, { type: 'ROUND', round: 3 });
    expect(s.game.finished).toBe(false);
    expect(s.songs.find(song => song.id === s.game.songId)?.tiebreak).toBe(true);
  });
  it('registra la penalización, el rebote y la corrección sin filtrar respuestas', () => {
    let s = initialState(); s.config.penalties = true;
    s = reducer(s, { type: 'START' });
    expect(publicState(s).answer).toBeUndefined();
    s = reducer(s, { type: 'SELECT', id: 'fenix' });
    s = reducer(s, { type: 'ANSWER', correct: false });
    expect(s.game.scores.fenix.points).toBe(-50);
    expect(reducer(s, { type: 'SELECT', id: 'fenix' })).toBe(s);
    s = reducer(s, { type: 'SELECT', id: 'jaguar' });
    s = reducer(s, { type: 'ANSWER', correct: true });
    const undo = reducer(s, { type: 'UNDO' });
    expect(undo.game.scores.jaguar.points).toBe(0);
    expect(reducer(undo, { type: 'REDO' }).game.scores.jaguar.points).toBe(100);
    expect(publicState(reducer(s, { type: 'SCENE', scene: 'reveal' })).answer?.title).toBe(s.songs[0].title);
  });
  it('congela el reloj y bloquea adjudicaciones durante una pausa', () => {
    let s = reducer(initialState(), { type: 'START' });
    s = reducer(s, { type: 'SELECT', id: 'lobos' });
    s = reducer(s, { type: 'TIMER', operation: 'start', now: 1000 });
    expect(remainingTime(s.game.clock, 3500)).toBe(7500);
    s = reducer(s, { type: 'PAUSE', now: 3500 });
    expect(remainingTime(s.game.clock, 8600)).toBe(7500);
    expect(reducer(s, { type: 'ANSWER', correct: true })).toBe(s);
  });
});
