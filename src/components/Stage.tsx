import { SongCover } from '../components/SongCover';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AudioLines, Check, CirclePause, Flame, Headphones, Lightbulb, Music2, Sparkles, Trophy, X, Zap } from 'lucide-react';
import type { PublicState } from '../domain/types';
import { remainingTime } from '../domain/engine';
import { Scoreboard } from './Scoreboard';
import { Waveform } from './ui';
export function useRemaining(clock: PublicState['clock']) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { setNow(Date.now()); if (!clock.deadline) return; const id = setInterval(() => setNow(Date.now()), 70); return () => clearInterval(id); }, [clock]);
  return remainingTime(clock, now);
}
export function Stage({ state: s, preview = false }: { state: PublicState; preview?: boolean }) {
  const team = s.teams.find(t => t.id === s.selectedTeam), remaining = useRemaining(s.clock);
  const sorted = [...s.teams].sort((a, b) => b.points - a.points), winners = sorted.filter(t => t.points === sorted[0].points);
  const isFinal = s.scene === 'podium' || s.scene === 'celebration';
  return <div className={`stage ${preview ? 'stage-preview' : ''} scene-${s.scene}`}>
    <div className="stage-grid" /><div className="stage-orbit orbit-one" /><div className="stage-orbit orbit-two" />
    <div className="stage-top"><span><AudioLines size={14} /> {s.eventName}</span><span>{s.scene === 'welcome' ? 'LA MÚSICA NOS UNE' : `${s.round.name} · ${s.roundIndex === 3 ? 'DESEMPATE' : `RONDA ${s.roundIndex + 1}`}`}</span></div>
    <AnimatePresence mode="wait"><motion.div className="stage-content" key={s.scene} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
      {['welcome', 'event', 'game'].includes(s.scene) && <><span className="stage-eyebrow"><Sparkles size={14} /> {s.scene === 'event' ? 'UNO EN CRISTO' : 'SUBE EL VOLUMEN. ENCIENDE TU TRIBU.'}</span><h1>{s.gameName === 'TRIBU BATALLA MUSICAL' ? <>TRIBU<span>BATALLA MUSICAL</span></> : s.gameName}</h1><p>{s.slogan}</p><Waveform compact /><div className="stage-tribes">{s.teams.map(t => <img key={t.id} src={t.emblem} alt={t.name} style={{ borderColor: t.color }} />)}</div></>}
      {s.scene === 'teams' && <><span className="stage-eyebrow">CUATRO EQUIPOS. UNA SOLA IDENTIDAD.</span><h2>ESTAS SON LAS TRIBUS</h2><div className="stage-team-grid">{s.teams.map(t => <div key={t.id} style={{ '--team': t.color } as React.CSSProperties}><img src={t.emblem} alt="" /><strong>{t.name}</strong></div>)}</div></>}
      {['round', 'transition', 'tiebreak'].includes(s.scene) && <><span className="stage-symbol">{s.roundIndex === 2 ? <Flame /> : <Zap />}</span><span className="stage-eyebrow">{s.scene === 'transition' ? 'LA BATALLA CONTINÚA' : s.round.difficulty.toUpperCase()}</span><h2 className="round-title">{s.round.name}</h2><p>{s.roundIndex === 3 ? 'Una canción puede cambiarlo todo.' : `RONDA ${s.roundIndex + 1} DE 3 · ${s.round.points} PUNTOS POR ACIERTO`}</p></>}
      {s.scene === 'challenge' && <><span className="stage-symbol"><Headphones /></span><span className="stage-eyebrow">RETO {String(s.challenge + 1).padStart(2, '0')}</span><h2>{s.audioPlaying ? 'ESCUCHA. RECONOCE. GANA.' : '¿CONOCES ESTA CANCIÓN?'}</h2><Waveform playing={s.audioPlaying} /><p>{s.audioPlaying ? 'La música nos une. ¿Quién tiene la respuesta?' : 'Prepara tus oídos. Tu tribu cuenta contigo.'}</p></>}
      {['selected', 'timer', 'correct', 'incorrect'].includes(s.scene) && <>
        {team && <img className="selected-emblem" src={team.emblem} alt={team.name} style={{ borderColor: team.color }} />}
        <span className="stage-eyebrow">{s.scene === 'correct' ? '¡ESA ES LA ACTITUD!' : s.scene === 'incorrect' ? 'LA BATALLA SIGUE' : 'TIENE LA PALABRA'}</span>
        <h2 style={{ color: team?.color }}>{team?.name || 'Tu tribu'}</h2>
        {s.scene === 'timer' ? <div className={`stage-timer ${remaining <= 3000 ? 'urgent' : ''}`}>{Math.ceil(remaining / 1000).toString().padStart(2, '0')}<span>{remaining === 0 ? '¡TIEMPO!' : 'SEGUNDOS'}</span></div> : s.scene === 'correct' ? <div className="answer-result correct"><Check /> ¡CORRECTO! <strong>+{s.round.points} PTS</strong></div> : s.scene === 'incorrect' ? <div className="answer-result incorrect"><X /> RESPUESTA INCORRECTA</div> : <p>¡Es tu momento de responder!</p>}
      </>}
      {s.scene === 'reveal' && <><span className="stage-symbol"><Music2 /></span><span className="stage-eyebrow">ESTA ERA LA CANCIÓN</span>{s.answer?.image && <SongCover className="reveal-image" image={s.answer.image} alt="" />}<h2>{s.answer?.title || 'Sin canción seleccionada'}</h2><p>{s.answer?.artist}</p></>}
      {['scoreboard', 'standings'].includes(s.scene) && <><span className="stage-eyebrow">CADA PUNTO CUENTA</span><h2>ASÍ VA LA BATALLA</h2><Scoreboard teams={s.teams} full /></>}
      {isFinal && <><span className="stage-symbol gold"><Trophy /></span><span className="stage-eyebrow">{winners.length > 1 ? '¡TENEMOS UN EMPATE!' : 'LA TRIBU CAMPEONA'}</span><h2 className="winner-name">{winners.map(t => t.name).join(' + ')}</h2><div className="podium">{sorted.slice(0, 3).map((t, i) => <div key={t.id} className={`podium-team place-${i}`} style={{ '--team': t.color } as React.CSSProperties}><img src={t.emblem} alt="" /><strong>{t.name}</strong><span>{t.points} PTS</span><b>{i + 1}</b></div>)}</div><p>{winners.length > 1 ? 'El host puede activar SUDDEN DEATH.' : 'Cuatro equipos, una sola tribu. Uno en Cristo.'}</p></>}
      {s.scene === 'paused' && <><span className="stage-symbol"><CirclePause /></span><span className="stage-eyebrow">RECARGAMOS ENERGÍA</span><h2>HACEMOS UNA PAUSA</h2><p>La batalla vuelve en un momento.</p></>}
      {s.hint && ['challenge', 'selected', 'timer'].includes(s.scene) && <div className="stage-hint"><Lightbulb size={16} />{s.hint}</div>}
    </motion.div></AnimatePresence>
    {s.showScores && !['welcome', 'teams', 'scoreboard', 'standings', 'podium', 'celebration', 'event', 'game'].includes(s.scene) && <div className="stage-bottom-scores">{s.teams.map(t => <span key={t.id}><i style={{ background: t.color }} />{t.name}<strong>{t.points}</strong></span>)}</div>}
    <div className="stage-footer"><span>TRIBU / BATALLA MUSICAL</span><span>UNO EN CRISTO <i /></span></div>
  </div>;
}
