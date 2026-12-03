import { useEffect, useState } from 'react';
import App from './App.jsx';
import Home from './Home.jsx';

// "front page" <-> "dashboard", driven by the URL hash so the browser Back button works too
export default function Root() {
  const read = () => (window.location.hash === '#dashboard' ? 'dash' : 'home');
  const [view, setView] = useState(read), [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const on = () => { setLeaving(false); setView(read()); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  // soft light that follows the cursor on glass cards
  useEffect(() => {
    const on = (e) => {
      const el = e.target.closest?.('.card,.kpi'); if (!el) return;
      const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', on, { passive: true }); return () => document.removeEventListener('pointermove', on);
  }, []);
  const open = () => { setLeaving(true); setTimeout(() => { window.location.hash = 'dashboard'; }, 480); };
  return view === 'dash' ? <App onHome={() => { window.location.hash = 'home'; }} /> : <Home onOpen={open} leaving={leaving} />;
}
