import { useEffect, useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { Logo, IconDash, IconReports, IconHub, IconInsight } from './Brand.jsx';

export const BRAND = { name: 'HR MIS', tag: 'Workforce Intelligence System', sub: 'Automotive manpower management' }; // rename here
const PORTALS = [
  { id: 'dash', live: true, color: '#2de2b0', title: 'Dashboard', text: 'Live manpower and attrition analytics with interactive charts, filters and drill-downs.', icon: <IconDash />, cta: 'Open dashboard' },
  { id: 'reports', color: '#b48cff', title: 'Reports', text: 'Export-ready monthly summaries for HR and plant leadership.', icon: <IconReports />, cta: 'On the roadmap' },
  { id: 'hub', color: '#ffc857', title: 'Data Hub', text: 'Manage Excel sources, department mappings and daily snapshots.', icon: <IconHub />, cta: 'On the roadmap' },
  { id: 'insights', color: '#4cc9f0', title: 'Insights', text: 'Trend signals and workforce forecasts built from your history.', icon: <IconInsight />, cta: 'On the roadmap' },
];

export default function Home({ onOpen, leaving }) {
  const [now, setNow] = useState(new Date()), [toast, setToast] = useState('');
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const key = (e) => { if (e.key === 'Enter' && document.activeElement === document.body) onOpen(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [onOpen]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);

  const move = (e) => {
    const el = e.currentTarget, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`); el.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  const rest = (e) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };
  const pick = (p) => (p.live ? onOpen() : setToast(`${p.title} is on the roadmap. The Dashboard is ready now.`));

  return (
    <div className={`home ${leaving ? 'leaving' : ''}`}>
      <div className="h-bg" aria-hidden="true"><i className="orb o1" /><i className="orb o2" /><i className="orb o3" /><div className="h-grid" /></div>
      <header className="h-top">
        <span className="h-chip"><span className="pulse" />Systems online</span>
        <span className="h-chip mono">{now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} · {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
      </header>

      <main className="h-hero">
        <div className="hero-logo"><i className="ring" /><i className="ring r2" /><i className="ring r3" /><Logo size={92} id="hl" /></div>
        <h1 className="h-title">{BRAND.name}</h1>
        <p className="h-sub">{BRAND.tag}</p>
        <p className="h-lead">{BRAND.sub}. Connected to your Excel data and refreshed every time you publish a new file.</p>
      </main>

      <section className="portals" aria-label="Modules">
        {PORTALS.map((p, i) => (
          <div className="pw" key={p.id} style={{ '--c': p.color, '--d': `${0.55 + i * 0.13}s` }}>
            <button type="button" className={`portal ${p.live ? 'live' : ''}`} onClick={() => pick(p)} onPointerMove={move} onPointerLeave={rest}>
              <span className="tag">{p.live ? <><i />LIVE</> : <><Lock size={10} />SOON</>}</span>
              <span className="p-ico">{p.icon}</span>
              <h3>{p.title}</h3><p>{p.text}</p>
              <span className="go">{p.cta}<ArrowUpRight size={16} /></span>
            </button>
          </div>))}
      </section>

      <footer className="h-foot"><span>Press <kbd>Enter</kbd> to open the dashboard</span><span className="mono">{BRAND.name} · v1.0</span></footer>
      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>);
}
