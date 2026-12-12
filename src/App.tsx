import { useEffect, useState } from 'react';
import { AudioLines, BookOpen, ChevronRight, CircleHelp, ExternalLink, History as HistoryIcon, LayoutDashboard, ListMusic, Menu, Monitor, Radio, Settings2, ShieldCheck, Sparkles, Trophy, Users, X, Zap } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { HostProvider, useHost, usePublicState } from './state/HostContext';
import { Brand, Button, IconButton } from './components/ui';
import { Stage } from './components/Stage';
import { Host } from './views/Host';
import { Settings } from './views/Settings';
import { SongBank } from './views/SongBank';
import { Guide, History, Rankings, Scenes } from './views/Extras';
function useRoute() {
  const [route, setRoute] = useState(location.hash.slice(1) || 'host');
  useEffect(() => { const update = () => { setRoute(location.hash.slice(1) || 'host'); window.scrollTo(0, 0); }; window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  return route;
}
const nav = [{ route: 'host', label: 'Centro de control', icon: LayoutDashboard }, { route: 'pantallas', label: 'Pantalla en vivo', icon: Monitor }, { route: 'canciones', label: 'Banco de canciones', icon: ListMusic }, { route: 'equipos', label: 'Las tribus', icon: Users }, { route: 'rondas', label: 'Rondas y puntos', icon: Zap }, { route: 'clasificacion', label: 'Clasificación', icon: Trophy }, { route: 'historial', label: 'Historial de acciones', icon: HistoryIcon }];
function Shell({ route }: { route: string }) {
  const { saveIssue, retrySave, state, connected, openScreen, notice, writable, stop } = useHost();
  const [mobile, setMobile] = useState(false);
  useEffect(() => { setMobile(false); stop(); }, [route]);
  const current = nav.find(n => n.route === route)?.label || (route === 'guia' ? 'Guía del host' : 'Configuración');
  return <div className="app-shell"><a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); document.getElementById("main-content")?.focus(); }}>Saltar al contenido</a>{mobile && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setMobile(false)} />}<aside className={`sidebar ${mobile ? 'mobile-open' : ''}`}><a className="brand-link" href="#host"><Brand /></a><div className="event-pill"><span className="event-mini-icon"><AudioLines size={18} /></span><div><strong>UNO EN CRISTO</strong><small>Una sola tribu.</small></div><ChevronRight size={15} /></div><div className="nav-caption">BACKSTAGE</div><nav>{nav.map(item => <a key={item.route} href={`#${item.route}`} className={route === item.route ? 'active' : ''}><item.icon size={18} />{item.label}{item.route === 'host' && <span className="nav-live-dot" />}{item.route === 'canciones' && <span className="nav-count">{state.songs.length}</span>}</a>)}</nav><div className="sidebar-divider" /><nav className="secondary-nav"><a href="#configuracion" className={route === 'configuracion' ? 'active' : ''}><Settings2 size={18} />Configuración</a><a href="#guia" className={route === 'guia' ? 'active' : ''}><CircleHelp size={18} />Guía del host<ExternalLink size={12} /></a></nav><div className="sidebar-bottom"><div className="sidebar-note"><span className="note-stars"><Sparkles size={20} /></span><strong>La música nos une.</strong><p>Competimos con alegría.<br />Somos uno en Cristo.</p><div className="tribe-dots">{state.config.teams.map(t => <i key={t.id} style={{ background: t.color }} />)}</div></div><div className="local-status"><ShieldCheck size={16} /><div><strong>Todo queda en tu equipo</strong><small>Sin cuentas. Sin complicaciones.</small></div><span className="tiny-dot green" /></div><span className="version">TRIBU BATALLA MUSICAL <span>V 1.0</span></span></div></aside>
    <div className="app-body"><header className="topbar"><div className="breadcrumb"><IconButton label="Abrir menú" className="mobile-menu" onClick={() => setMobile(!mobile)}><Menu size={20} /></IconButton><span className="breadcrumb-root">Backstage</span><ChevronRight size={13} /><strong>{current}</strong></div><div className="topbar-right"><span className={`topbar-connection ${connected ? 'connected' : ''}`}><i />{connected ? 'Pantalla conectada' : 'Pantalla sin conectar'}</span><Button onClick={openScreen}><Monitor size={15} />Abrir pantalla<ExternalLink size={13} /></Button><div className="host-avatar">H<span /></div></div></header><main tabIndex={-1} id="main-content" className="page-content">{saveIssue && <div className="inline-warning" role="alert">{saveIssue}<button className="btn" onClick={retrySave}>Reintentar guardado</button><a href="#configuracion">Ir a exportar</a></div>}{!writable && <div className="inline-warning">Este evento está abierto en otra ventana de host. Cierra esa ventana para tomar el control.</div>}<div inert={!writable} className={!writable ? 'read-only-content' : ''}>{route === 'host' ? <Host /> : route === 'canciones' ? <SongBank /> : route === 'configuracion' ? <Settings /> : route === 'equipos' ? <Settings focus="equipos" /> : route === 'rondas' ? <Settings focus="rondas" /> : route === 'clasificacion' ? <Rankings /> : route === 'historial' ? <History /> : route === 'pantallas' ? <Scenes /> : <Guide />}</div><footer className="app-footer"><span>HECHO PARA COMPARTIR. CREADO PARA CONECTAR.</span><span>CUATRO EQUIPOS <i /> UNA SOLA TRIBU</span></footer></main></div>{notice && <div className="toast" role="status"><ShieldCheck size={19} />{notice}</div>}</div>;
}
function PublicScreen() {
  const state = usePublicState();
  return <div className="public-screen" onDoubleClick={() => { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {}); else void document.exitFullscreen?.(); }}><Stage state={state} /></div>;
}
export default function App() {
  const route = useRoute();
  return <MotionConfig reducedMotion="user">{route === 'pantalla' ? <PublicScreen /> : <HostProvider><Shell route={route} /></HostProvider>}</MotionConfig>;
}
