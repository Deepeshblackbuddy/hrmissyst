import * as XLSX from 'xlsx';
import { toDate } from './data.js';

// Absenteeism sheet (headers are detected, column order does not matter):
//   SLNO | CCNO | NAME | DEPT | DIVISION | ACTUAL DEPT | GRADE | ADATE | RELAY1 | RELAY2
// One row = one employee on one date.
// RULE: a person is counted ABSENT only when BOTH relays are 'A' (RELAY1 = A and RELAY2 = A).
// Any other combination (A+X, X+A) is ignored for now - those are ratified later.
const key = (r, names) => { for (const k of Object.keys(r)) if (names.includes(k.replace(/\s+/g, ' ').trim().toLowerCase())) return r[k]; };
const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const ymd = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
export const DAY = 864e5;

export function parseAbsence(buffer) {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sh = wb.SheetNames.map((n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' })).find((r) => r.length && Object.keys(r[0]).some((k) => k.trim().toLowerCase() === 'adate'));
  if (!sh) throw new Error('No absenteeism rows found. The sheet needs CCNO, ADATE, RELAY1 and RELAY2 columns.');
  const seen = new Set(), recs = [], dates = new Set(); let dup = 0, ignored = 0;
  for (const r of sh) {
    const id = String(key(r, ['ccno', 'cc.no', 'employee id']) ?? '').trim(), raw = toDate(key(r, ['adate', 'absent date', 'date']));
    if (!id || !raw) continue;
    const date = day0(raw); dates.add(+date); // every date present in the file counts as a working day
    const a = String(key(r, ['relay1']) ?? '').trim().toUpperCase() === 'A', b = String(key(r, ['relay2']) ?? '').trim().toUpperCase() === 'A';
    if (!(a && b)) { if (a || b) ignored++; continue; }
    const k = `${id}|${ymd(date)}`; if (seen.has(k)) { dup++; continue; } seen.add(k);
    recs.push({ id, name: String(key(r, ['name', 'employee name']) ?? '').trim().replace(/\s+/g, ' '), dept: String(key(r, ['dept', 'department']) || key(r, ['actual dept', 'actual department']) || '').trim(), grade: String(key(r, ['grade']) ?? '').trim(), date });
  }
  if (!dates.size) throw new Error('The absenteeism sheet has no usable rows (needs CCNO and ADATE).');
  const days = [...dates].sort((x, y) => x - y).map((t) => new Date(t));
  return { recs, days, from: days[0], to: days.at(-1), dup, ignored };
}

const sumN = (a) => a.reduce((s, r) => s + (r.n || 1), 0);
const lab = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
const rate = (abs, hc, days) => (hc && days ? (abs / (hc * days)) * 100 : 0);
export const AVG_DAYS = { a3: 3, a7: 7, a30: 30, a180: 180 }; // the "N-day average" cards (180 = 6 months)

// Everything on the page comes from this one function: absent people per day / headcount, inside the chosen timeline.
export function absAnalyse(ab, roster, dept, from, to) {
  const f0 = new Date(Math.max(+day0(from), +ab.from)), t0 = new Date(Math.min(+day0(to), +ab.to));
  const days = ab.days.filter((d) => d >= f0 && d <= t0), nd = days.length, span = Math.max(0, Math.round((t0 - f0) / DAY) + 1);
  const byId = new Map(roster.map((r) => [r.id, r])), names = [...new Set(roster.map((r) => r.dept))];
  const resolve = (d) => names.find((n) => n === d) || names.find((n) => n.startsWith(d + ' ') || d.startsWith(n + ' ')) || d;
  const inWin = ab.recs.filter((r) => r.date >= f0 && r.date <= t0).map((r) => { const e = byId.get(r.id); return { ...r, dept: e?.dept || resolve(r.dept), cat: e?.cat || '—', type: e?.type || '—' }; });
  const hcOf = (f) => sumN(roster.filter(f)), hc = hcOf((r) => !dept || r.dept === dept), sc = dept ? inWin.filter((r) => r.dept === dept) : inWin;

  // day by day
  const cnt = new Map(); sc.forEach((r) => cnt.set(+r.date, (cnt.get(+r.date) || 0) + 1));
  const daily = days.map((d) => { const n = cnt.get(+d) || 0; return { date: d, label: lab(d), wd: d.getDay(), n, rate: rate(n, hc, 1), ma: {} }; });
  // rolling N-day average = mean daily % over the working days inside the last N calendar days.
  // For the first N-1 days only the days available so far are used (marked "partial" on the chart), so the curve spans the whole timeline.
  [3, 7, 30, 180].forEach((N) => daily.forEach((d) => {
    const lo = d.date - (N - 1) * DAY, w = daily.filter((x) => x.date >= lo && x.date <= d.date);
    d.ma[N] = w.reduce((s, x) => s + x.rate, 0) / w.length; d.full = d.full || {}; d.full[N] = Math.round((d.date - f0) / DAY) + 1 >= N;
  }));
  const avg = {}; [3, 7, 30, 180].forEach((N) => { avg[N] = span >= N && nd ? (() => { const lo = t0 - (N - 1) * DAY, w = daily.filter((x) => x.date >= lo); return w.length ? w.reduce((s, x) => s + x.rate, 0) / w.length : null; })() : null; });

  const total = sc.length, r0 = rate(total, hc, nd), peak = nd ? [...daily].sort((a, b) => b.rate - a.rate)[0] : null;
  const group = (key, hcFn, labels) => labels.map((name) => { const n = inWin.filter((r) => r[key] === name && (key === 'dept' || !dept || r.dept === dept)).length, h = hcFn(name); return { name, hc: h, abs: n, rate: rate(n, h, nd) }; }).filter((x) => x.hc > 0).sort((a, b) => b.rate - a.rate);
  const byDept = group('dept', (n) => hcOf((r) => r.dept === n), names);
  const cats = [...new Set(roster.filter((r) => !dept || r.dept === dept).map((r) => r.cat))], types = ['Direct', 'Indirect'];
  const byCat = group('cat', (n) => hcOf((r) => r.cat === n && (!dept || r.dept === dept)), cats), byType = group('type', (n) => hcOf((r) => r.type === n && (!dept || r.dept === dept)), types);

  const wn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], weekday = [1, 2, 3, 4, 5, 6, 0].map((w, i) => { const ds = daily.filter((d) => d.wd === w); return { name: wn[i], n: ds.length, rate: ds.length ? ds.reduce((s, d) => s + d.rate, 0) / ds.length : 0 }; }).filter((w) => w.n);

  // department x week heatmap (all departments, so it stays complete when one is selected)
  const monday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)), weeks = [];
  days.forEach((d) => { const s = monday(d); if (!weeks.length || +weeks.at(-1).s !== +s) weeks.push({ s, label: lab(s), days: 0 }); weeks.at(-1).days++; });
  const cell = new Map(); inWin.forEach((r) => { const k = `${r.dept}|${+monday(r.date)}`; cell.set(k, (cell.get(k) || 0) + 1); });
  const heat = { depts: byDept.map((d) => d.name), weeks: weeks.map((w) => w.label), cells: [] };
  byDept.forEach((d, y) => weeks.forEach((w, x) => heat.cells.push([x, y, +rate(cell.get(`${d.name}|${+w.s}`) || 0, d.hc, w.days).toFixed(2)])));

  return { empty: !nd, from: f0, to: t0, span, nd, hc, total, rate: r0, avg, peak, daily, byDept, byCat, byType, weekday, heat, dup: ab.dup, ignored: ab.ignored };
}
