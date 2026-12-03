// Brand mark + the four portal icons. All are inline SVG so they animate with CSS (see theme.css).
const Grad = ({ id, a, b }) => (
  <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="8" y1="8" x2="56" y2="56"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>);
const base = { viewBox: '0 0 64 64', className: 'pico', fill: 'none', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const D = { className: 'dr', pathLength: 1 }; // "draw" strokes

export function Logo({ size = 44, id = 'lg' }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className="logo-svg" aria-hidden="true">
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="42" y2="44"><stop offset="0" stopColor="#7dffd6" /><stop offset=".55" stopColor="#2de2b0" /><stop offset="1" stopColor="#9b7bff" /></linearGradient></defs>
      <path d="M24 3.5 41.5 13.75v20.5L24 44.5 6.5 34.25v-20.5Z" fill="rgba(45,226,176,.10)" stroke={`url(#${id})`} strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="15.5" fill="none" stroke="rgba(255,255,255,.16)" strokeDasharray="1.5 3.5" />
      <circle cx="24" cy="19" r="4.8" fill={`url(#${id})`} />
      <path d="M14.8 33.2c.9-5.2 4.5-7.9 9.2-7.9s8.3 2.7 9.2 7.9" fill="none" stroke={`url(#${id})`} strokeWidth="2.7" strokeLinecap="round" />
      <g className="orbit"><circle cx="39.5" cy="24" r="2.3" fill="#ffc857" /></g>
    </svg>);
}

export const IconDash = () => (
  <svg {...base}><Grad id="gd" a="#7dffd6" b="#4cc9f0" />
    <rect {...D} x="8" y="10" width="48" height="44" rx="11" stroke="url(#gd)" />
    <rect className="bar b1" x="17" y="34" width="6" height="12" rx="3" fill="url(#gd)" stroke="none" />
    <rect className="bar b2" x="29" y="26" width="6" height="20" rx="3" fill="url(#gd)" stroke="none" />
    <rect className="bar b3" x="41" y="20" width="6" height="26" rx="3" fill="url(#gd)" stroke="none" />
    <path {...D} d="M16 25 25 20 33 23 47 14" stroke="#ffc857" /></svg>);

export const IconReports = () => (
  <svg {...base}><Grad id="gr" a="#c7b6ff" b="#e072f0" />
    <path {...D} d="M20 8h18l12 12v32a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z" stroke="url(#gr)" />
    <path {...D} d="M38 8v12h12" stroke="url(#gr)" />
    <path {...D} d="M23 30h14M23 37h8" stroke="url(#gr)" opacity=".75" />
    <path {...D} d="M23 49l7-7 5 4 9-10" stroke="#ffc857" /><circle className="pop" cx="44" cy="36" r="2.4" fill="#ffc857" stroke="none" /></svg>);

export const IconHub = () => (
  <svg {...base}><Grad id="gh" a="#ffd36e" b="#ff8f5a" />
    <ellipse {...D} cx="32" cy="15" rx="18" ry="7" stroke="url(#gh)" />
    <path {...D} d="M14 15v17c0 3.9 8 7 18 7s18-3.1 18-7V15" stroke="url(#gh)" />
    <path {...D} d="M14 32v17c0 3.9 8 7 18 7s18-3.1 18-7V32" stroke="url(#gh)" />
    <circle className="blink k1" cx="23" cy="27" r="1.9" fill="#ffd36e" stroke="none" /><circle className="blink k2" cx="23" cy="44" r="1.9" fill="#ffd36e" stroke="none" />
    <circle className="blink k3" cx="41" cy="27" r="1.9" fill="#ff8f5a" stroke="none" /><circle className="blink k4" cx="41" cy="44" r="1.9" fill="#ff8f5a" stroke="none" /></svg>);

export const IconInsight = () => (
  <svg {...base}><Grad id="gi" a="#7fe3ff" b="#5a8dff" />
    <circle className="spin" cx="32" cy="32" r="27" stroke="rgba(255,255,255,.28)" strokeWidth="1.4" strokeDasharray="2 5" />
    <path {...D} d="M32 32 32 10M32 32l20.9-6.8M32 32l13 17.8M32 32 19 49.8M32 32 11.1 25.2" stroke="url(#gi)" opacity=".8" />
    {[[32, 10], [52.9, 25.2], [45, 49.8], [19, 49.8], [11.1, 25.2]].map(([x, y], i) => <circle key={i} className={`node n${i}`} cx={x} cy={y} r="3.6" fill="#0b1219" stroke="url(#gi)" />)}
    <circle className="core" cx="32" cy="32" r="6.5" fill="url(#gi)" stroke="none" />
    <path className="spark4" d="M52 6l1.8 5.2 5.2 1.8-5.2 1.8L52 20l-1.8-5.2L45 13l5.2-1.8Z" fill="#ffc857" stroke="none" /></svg>);
