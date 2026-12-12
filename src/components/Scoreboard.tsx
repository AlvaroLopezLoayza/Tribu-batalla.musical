import { motion } from 'motion/react';
import { Crown, Equal, Trophy } from 'lucide-react';
import type { PublicTeam } from '../domain/types';
export function Scoreboard({ teams, full = false }: { teams: PublicTeam[]; full?: boolean }) {
  const sorted = [...teams].sort((a, b) => b.points - a.points);
  return <div className={`scoreboard ${full ? 'full' : ''}`}>{sorted.map((team, i) => {
    const rank = sorted.findIndex(t => t.points === team.points) + 1;
    const tied = sorted.filter(t => t.points === team.points).length > 1;
    return <motion.div layout transition={{ type: 'spring', stiffness: 250, damping: 28 }} className={`score-row ${rank === 1 && team.points > 0 ? 'leader' : ''}`} key={team.id} style={{ '--team': team.color } as React.CSSProperties}>
      <span className="rank">{rank === 1 && team.points > 0 ? <Crown size={18} /> : String(rank).padStart(2, '0')}</span>
      <img src={team.emblem} alt="" /><div className="score-name"><strong>{team.name}</strong>{full && <small>{team.correct} aciertos {tied && '· Empate'}</small>}</div>
      {!full && tied && team.points > 0 && <Equal size={14} className="muted" />}
      <motion.strong key={`${team.id}-${team.points}`} initial={{ y: -7, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="score-points">{team.points.toLocaleString('es-PE')}<small>PTS</small></motion.strong>
      {full && <Trophy className="team-trophy" size={24} />}
    </motion.div>;
  })}</div>;
}
