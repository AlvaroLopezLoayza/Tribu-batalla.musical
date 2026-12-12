import { useSyncExternalStore } from 'react';
import { spectrum } from '../lib/spectrum';
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X, AudioLines } from 'lucide-react';
export function Button({ children, variant = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  return <button className={`btn btn-${variant} ${className}`} {...props}>{children}</button>;
}
export function IconButton({ label, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button className="icon-btn" title={label} aria-label={label} {...props}>{children}</button>;
}
export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={ref} className={`modal ${wide ? 'wide' : ''}`} onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="modal-head"><h2>{title}</h2><IconButton label="Cerrar" onClick={onClose}><X size={20} /></IconButton></div>{children}
  </dialog>;
}
export function Brand({ small = false }: { small?: boolean }) {
  return <div className={`brand ${small ? 'small' : ''}`}><span className="brand-mark"><AudioLines /></span><div><strong>TRIBU<span>®</span></strong><small>BATALLA MUSICAL</small></div></div>;
}
export function Waveform({ playing = false, compact = false }: { playing?: boolean; compact?: boolean }) {
  const levels = useSyncExternalStore(spectrum.subscribe, spectrum.snapshot);
  return <div className={`waveform ${compact ? 'compact' : ''}`} aria-hidden="true">
    {Array.from(levels, (level, i) => <i key={i} style={{ height: `${playing ? Math.max(4, level * 100 / 255) : 4}%` }} />)}
  </div>;
}
export function Tag({ children, className = '' }: { children: ReactNode; className?: string }) { return <span className={`tag ${className}`}>{children}</span>; }
export const formatTime = (seconds: number) => `${Math.floor(Math.max(0, seconds) / 60).toString().padStart(2, '0')}:${Math.floor(Math.max(0, seconds) % 60).toString().padStart(2, '0')}`;
