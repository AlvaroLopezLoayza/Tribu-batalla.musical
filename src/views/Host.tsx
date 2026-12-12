import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, Check, CheckCheck, ChevronRight, CircleHelp, Eye, EyeOff, Headphones, Lightbulb, ListMusic, Maximize2, Monitor, MoreHorizontal, Music2, Pause, Play, Radio, RotateCcw, SkipForward, Square, Timer, Trophy, Undo2, Volume2, X, Zap } from 'lucide-react';
import { useHost } from '../state/HostContext';
import { availableSongs, publicState } from '../domain/engine';
import { Button, IconButton, Tag, Waveform, formatTime } from '../components/ui';
import { Stage, useRemaining } from '../components/Stage';
import { Scoreboard } from '../components/Scoreboard';
export function Host() {
  const { saveIssue, state: s, dispatch, connected, play, player, stop, progress, openScreen, notify } = useHost();
  const { game: g, config: c } = s;
  const song = s.songs.find(song => song.id === g.songId), round = c.rounds[g.round];
  const remaining = useRemaining(g.clock), selected = c.teams.find(t => t.id === g.selectedTeam);
  const [customPoints, setCustomPoints] = useState('');
  const adjust = customPoints === '' ? round.points : Number(customPoints);
  const validAdjust = Number.isInteger(adjust) && adjust > 0 && adjust <= 100000;
  const turnAvailable = (id: string) => g.started && !g.finished && g.scene !== 'paused' && !!song && !g.awarded.includes(song.id) && !g.attempted.includes(id);
  const ready = c.rounds.slice(0, 3).every(r => s.songs.filter(song => song.difficulty === r.id && !song.tiebreak && (c.demo || !song.demo)).length >= 3);
  const canAnswer = !!g.selectedTeam && !!g.songId && !g.awarded.includes(g.songId) && !g.attempted.includes(g.selectedTeam) && g.scene !== 'paused' && !g.finished;
  const next = () => { if (!g.songId) notify('Añade una canción disponible para esta ronda.'); else dispatch({ type: 'NEXT' }); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,dialog') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space' && !(e.target as HTMLElement).closest('button,a')) { e.preventDefault(); if (g.audioPlaying) player.pause(); else void play(); }
      if (e.key === 'Escape') dispatch({ type: 'PAUSE', now: Date.now() });
      if (['1', '2', '3', '4'].includes(e.key) && turnAvailable(c.teams[Number(e.key) - 1].id) && g.selectedTeam !== c.teams[Number(e.key) - 1].id) dispatch({ type: 'SELECT', id: c.teams[Number(e.key) - 1].id });
      if (e.key.toLowerCase() === 'c' && canAnswer) dispatch({ type: 'ANSWER', correct: true });
      if (e.key.toLowerCase() === 'x' && canAnswer) dispatch({ type: 'ANSWER', correct: false });
      if (e.key.toLowerCase() === 'r' && song) dispatch({ type: 'SCENE', scene: 'reveal' });
      if (e.key.toLowerCase() === 't') dispatch({ type: 'TIMER', operation: 'start', now: Date.now() });
      if (e.key.toLowerCase() === 'z') dispatch({ type: 'UNDO' });
    }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [g, c.teams, canAnswer, play, player, dispatch, song]);
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="orange-dot" /> CENTRO DE CONTROL</div><h1>El escenario es tuyo<span>.</span></h1><p>Todo listo para escuchar, competir y celebrar juntos.</p></div><div className="heading-actions"><Tag className={c.demo ? 'demo-tag' : 'live-tag'}><span className="tiny-dot" />{c.demo ? 'Modo demo' : 'Modo evento'}</Tag><Button variant="danger" onClick={() => dispatch({ type: 'PAUSE', now: Date.now() })}><Pause size={16} />{g.scene === 'paused' ? 'Reanudar partida' : 'Pausa de emergencia'}</Button></div></div>
    {!ready && <div className="inline-warning"><CircleHelp size={18} /> Carga al menos 3 canciones por ronda para completar la batalla. <a href="#canciones">Ir al banco de canciones <ArrowRight size={14} /></a></div>}
    <div className="dashboard-columns">
      <div className="main-column">
        <section className={`battle-hero ${g.started ? 'is-started' : ''}`}>
          <div className="hero-grain" /><div className="hero-ring ring-a" /><div className="hero-ring ring-b" />
          <div className="hero-top"><Tag><Radio size={13} /> {g.started ? 'BATALLA EN CURSO' : 'UNA MISMA FE. TODO EL RITMO.'}</Tag><span className="hero-edition">TRIBU / LIVE EXPERIENCE</span></div>
          <div className="hero-copy"><span className="hero-kicker">{g.started ? `RONDA ${g.round + 1} · ${round.difficulty.toUpperCase()}` : c.eventName}</span><h2>{g.started ? <>{round.name.split(' ').slice(0, -1).join(' ')}<br /><em>{round.name.split(' ').at(-1)}.</em></> : <>QUE EMPIECE<br /><em>LA BATALLA.</em></>}</h2><p>{g.started ? `Reto ${g.challenge + 1} de ${g.round === 3 ? 'reserva' : '3'}. Cada acierto suma ${round.points} puntos.` : 'Cuatro equipos. Nueve canciones.\nUna sola tribu.'}</p>
            {!g.started ? <Button variant="primary" disabled={!availableSongs(s, 0).length} onClick={() => dispatch({ type: 'START' })}><Play size={16} fill="currentColor" />Iniciar batalla<ArrowRight size={17} /></Button> : <Button variant="primary" onClick={() => void play()} disabled={!song || g.scene === 'paused' || g.finished}><Play size={16} fill="currentColor" />Reproducir reto<ArrowRight size={17} /></Button>}
          </div>
          <div className="record-art" aria-hidden="true"><div className="record-orbit" /><div className={`vinyl ${g.audioPlaying ? 'spinning' : ''}`}><div className="vinyl-label"><Headphones /><b>TRIBU</b><small>UNO EN CRISTO</small><i /></div></div><div className="floating-note"><Music2 /></div><div className="record-caption"><span className="tiny-dot" /> FEEL THE MUSIC</div><div className="art-wave"><Waveform compact playing={g.audioPlaying} /></div></div>
          <div className="hero-bottom"><span><i /> {g.scene === 'paused' ? 'PARTIDA EN PAUSA' : g.started ? 'EL CONTROL ESTÁ EN TUS MANOS' : 'LA MÚSICA NOS UNE'}</span><span>01 — 03 <ArrowDown size={12} /></span></div>
        </section>
        <section className="panel audio-panel"><div className="panel-heading"><h3><Headphones size={16} /> Reto actual</h3><Tag>{round.name}<span className="tag-separator" />{round.points} PTS</Tag></div>
          <div className="audio-song"><div className="song-icon"><Music2 size={23} /></div><div><h3>{song?.title || 'La próxima canción te espera'}</h3><p>{song?.artist || 'Inicia la batalla para seleccionar el primer reto'}</p></div><span className="private-label"><EyeOff size={13} /> Solo tú lo ves</span></div>
          <div className="player-line"><IconButton label={g.audioPlaying ? 'Pausar audio' : 'Reproducir fragmento'} disabled={!song || g.scene === 'paused' || g.finished} onClick={() => { if (g.audioPlaying) player.pause(); else void play(); }}>{g.audioPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</IconButton><div className="audio-track"><div className="audio-bars"><Waveform compact playing={g.audioPlaying} /></div><div className="audio-progress" style={{ width: `${progress * 100}%` }} /></div><span className="time-label">{formatTime((song?.duration || c.clipDuration) * progress)}<span> / {formatTime(song?.duration || c.clipDuration)}</span></span><IconButton label="Detener audio" onClick={stop}><Square size={15} /></IconButton><IconButton label="Repetir fragmento" disabled={!song || g.scene === 'paused'} onClick={() => { stop(); void play(); }}><RotateCcw size={16} /></IconButton></div>
          <div className="audio-footer"><label><Volume2 size={14} /><input aria-label="Volumen de música" type="range" min="0" max="1" step="0.01" value={c.musicVolume} onChange={e => dispatch({ type: 'CONFIG', config: { ...c, musicVolume: +e.target.value } })} /><span>{Math.round(c.musicVolume * 100)}%</span></label><span><span className="tiny-dot green" /> Audio local · Sin conexión</span></div>
        </section>
        <section className="panel response-panel"><div className="panel-heading"><h3><Zap size={16} /> Control de respuesta</h3><span className="muted">{selected ? `Turno de ${selected.name}` : 'Elige una tribu'}</span></div><div className="turn-picker" role="group" aria-label="Dar la palabra">
            {c.teams.map((team, index) => <button key={team.id}
              aria-label={`Dar la palabra a ${team.name}`} aria-pressed={selected?.id === team.id}
              disabled={!turnAvailable(team.id)} style={{ '--team': team.color } as React.CSSProperties}
              onClick={() => { if (selected?.id !== team.id) dispatch({ type: 'SELECT', id: team.id }); }}>
              <img src={team.emblem} alt="" /><strong>{team.name}</strong><kbd>{index + 1}</kbd>
            </button>)}
          </div>
          <div className="response-controls"><div className="timer-control"><Timer size={20} /><strong className={remaining <= 3000 ? 'text-danger' : ''}>{Math.ceil(remaining / 1000).toString().padStart(2, '0')}<span>s</span></strong><IconButton label={g.clock.deadline ? 'Pausar temporizador' : 'Iniciar temporizador'} disabled={!canAnswer} onClick={() => dispatch({ type: 'TIMER', operation: g.clock.deadline ? 'pause' : 'start', now: Date.now() })}>{g.clock.deadline ? <Pause size={15} /> : <Play size={15} />}</IconButton><IconButton label="Reiniciar temporizador" disabled={!canAnswer} onClick={() => dispatch({ type: 'TIMER', operation: 'reset', now: Date.now() })}><RotateCcw size={15} /></IconButton></div><Button className="correct-btn" disabled={!canAnswer} onClick={() => dispatch({ type: 'ANSWER', correct: true })}><Check size={17} />Correcta · +{round.points} pts<kbd>C</kbd></Button><Button className="incorrect-btn" disabled={!canAnswer} onClick={() => dispatch({ type: 'ANSWER', correct: false })}><X size={17} />Incorrecta{c.penalties ? ` · −${c.penaltyPoints} pts` : ''}<kbd>X</kbd></Button></div>
          {(g.scene === 'correct' || g.scene === 'incorrect') && selected && <div className="turn-result" role="status">
            <span>{g.scene === 'correct' ? `${selected.name} suma ${round.points} puntos.` : `${selected.name} falló. Elige otra tribu para el rebote.`}</span>
            <Button variant="ghost" onClick={() => dispatch({ type: 'UNDO' })}><Undo2 size={14} />Deshacer</Button>
          </div>}
          <div className="response-secondary"><Button variant="ghost" disabled={!song || g.scene === 'paused'} onClick={() => dispatch({ type: 'HINT' })}><Lightbulb size={15} />{g.hintVisible ? 'Ocultar pista' : 'Mostrar pista'}</Button><Button variant="ghost" disabled={!song || g.scene === 'paused'} onClick={() => dispatch({ type: 'SCENE', scene: 'reveal' })}><Eye size={15} />Revelar respuesta</Button><Button variant="ghost" disabled={!g.started || g.finished || g.scene === 'paused'} onClick={next}>Siguiente reto<SkipForward size={15} /></Button></div>
        </section>
      </div>
      <aside className="right-column"><section className="panel screen-panel"><div className="panel-heading"><h3><Monitor size={16} /> Pantalla en vivo</h3><span className={`connection ${connected ? 'online' : ''}`}><i />{connected ? 'Conectada' : 'Vista previa'}</span></div><div className="preview-wrap"><Stage state={publicState(s)} preview /><button className="preview-expand" aria-label="Abrir pantalla pública" onClick={openScreen}><Maximize2 size={14} /></button></div><div className="screen-footer"><span>Vista de tu audiencia</span><button onClick={openScreen}>Abrir pantalla<ArrowRight size={14} /></button></div></section>
        <section className="panel standings-panel"><div className="panel-heading"><h3><Trophy size={16} /> La batalla en puntos</h3><IconButton label="Ver clasificación completa" onClick={() => { location.hash = 'clasificacion'; }}><MoreHorizontal size={18} /></IconButton></div><Scoreboard teams={publicState(s).teams} /><Button className="scoreboard-button" onClick={() => dispatch({ type: 'SCENE', scene: 'scoreboard' })}><Monitor size={15} />Proyectar marcador<ArrowRight size={15} /></Button></section>
        <section className="round-progress panel"><div className="panel-heading"><h3>El camino a la victoria</h3><Tag>3 RONDAS</Tag></div>{c.rounds.slice(0, 3).map((r, i) => <button key={r.id} className={`round-step ${g.round === i ? 'active' : ''} ${g.round > i ? 'complete' : ''}`} onClick={() => dispatch({ type: 'ROUND', round: i })}><span className="step-number">{g.round > i ? <Check size={14} /> : `0${i + 1}`}</span><div><strong>{r.name}</strong><small>{r.difficulty} · 3 canciones</small></div><span>{r.points}<small>PTS</small></span>{g.round === i && <i />}</button>)}</section>
      </aside>
    </div>
    <div className="section-heading"><div><h2>Las cuatro tribus<span> / </span><small>Una misma identidad.</small></h2><p>{g.scene === 'incorrect' ? '¡Hay rebote! Elige otra tribu para responder.' : 'Haz clic en un equipo para darle la palabra.'}</p></div><label className="adjust-step">Ajuste manual (pts)
      <input type="number" min="1" max="100000" step="1" value={customPoints} placeholder={String(round.points)} onChange={e => setCustomPoints(e.target.value)} />
    </label></div>
    <div className="team-grid">{c.teams.map((team, i) => <div className={`team-card ${g.selectedTeam === team.id ? 'selected' : ''}`} style={{ '--team': team.color } as React.CSSProperties} key={team.id}><button className="team-select" disabled={!turnAvailable(team.id) || selected?.id === team.id} onClick={() => dispatch({ type: 'SELECT', id: team.id })}><div className="team-image"><img src={team.emblem} alt={`Emblema de ${team.name}`} /><span className="team-shortcut">{i + 1}</span><span className="team-color" /></div><div className="team-card-bottom"><div><small>TRIBU {String(i + 1).padStart(2, '0')}</small><h3>{team.name}</h3></div><div className="team-card-score"><strong>{g.scores[team.id].points}</strong><span>PTS</span></div></div>{g.selectedTeam === team.id && <span className="selected-ribbon"><Radio size={12} />Tiene la palabra</span>}</button><div className="point-adjust"><Button disabled={!validAdjust} aria-label={`Restar ${adjust} puntos a ${team.name}`} onClick={() => dispatch({ type: 'POINTS', id: team.id, delta: -adjust })}>− {adjust}</Button><span>{g.scores[team.id].correct} aciertos</span><Button disabled={!validAdjust} aria-label={`Sumar ${adjust} puntos a ${team.name}`} onClick={() => dispatch({ type: 'POINTS', id: team.id, delta: adjust })}>+ {adjust}</Button></div></div>)}</div>
    <div className="dashboard-bottom"><div><CheckCheck size={15} /><span>{saveIssue ? 'Cambios pendientes de guardar' : 'Guardado automático en este navegador'}</span></div><button onClick={() => dispatch({ type: 'UNDO' })} disabled={!s.past.length}><Undo2 size={15} />Deshacer última acción</button><a href="#guia">Ver atajos<ChevronRight size={14} /></a></div>
    <section className="panel queue-panel"><div className="panel-heading"><h3><ListMusic size={17} /> En la lista de reproducción</h3><a href="#canciones">Administrar canciones <ArrowRight size={14} /></a></div>{s.songs.filter(song => g.round === 3 ? song.tiebreak : song.difficulty === g.round && !song.tiebreak).filter(song => c.demo || !song.demo).map((item, i) => <button className={`queue-row ${g.songId === item.id ? 'current' : ''}`} key={item.id} onClick={() => dispatch({ type: 'SONG', id: item.id })} disabled={g.used.includes(item.id) || g.scene === 'paused'}><span>{g.songId === item.id ? <AudioSongIcon /> : String(i + 1).padStart(2, '0')}</span><div><strong>{item.title}</strong><small>{item.artist}</small></div><Tag>{g.used.includes(item.id) ? 'Usada' : g.songId === item.id ? 'Actual' : 'Disponible'}</Tag><span>{formatTime(item.duration)}</span><ChevronRight size={16} /></button>)}</section>
  </>;
}
function AudioSongIcon() { return <Music2 size={17} />; }
