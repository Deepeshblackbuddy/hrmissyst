import * as XLSX from 'xlsx';

// Supported Excel layouts (sheet names don't matter, headers are detected):
//  A) Attendance sheet: CCNO | Name | "Actual Department" (a CODE) | EmployeeType (D/I) | Category | AEM_DATEOFJOINING
//     + lookup sheet:   "Actual Department" (code) | "Dept" (HR department name)  -> matched with a JS Map
//  B) Single sheet with a plain Department column: Employee ID | Department | Category | Type | Date of Joining ...
// Optional: Date of Leaving (blank = still working), Snapshot Date. One row per employee.
const pick = (row, names) => { for (const k of Object.keys(row)) if (names.includes(k.trim().toLowerCase())) return row[k]; };
export const toDate = (v) => {
  if (v === '' || v == null) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v === 'number') { const u = new Date(Math.round((v - 25569) * 864e5)); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); }
  const s = String(v).trim(), m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/); // dd-mm-yyyy
  if (m) return new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
  const d = new Date(s); return isNaN(d) ? null : d;
};

const CODE_COLS = ['actual department', 'dept code', 'department code', 'dept id', 'department id'];
const NAME_COLS = ['dept', 'department', 'department name', 'dept name'];
const codeKey = (v) => String(v ?? '').trim().toUpperCase();

// Lookup sheet -> Map(code => department name). Repeated codes are fine; the first name wins.
export function buildDeptMap(rows) {
  const map = new Map(), conflicts = [];
  for (const r of rows) {
    const code = codeKey(pick(r, CODE_COLS)), name = String(pick(r, NAME_COLS) ?? '').trim();
    if (!code || !name) continue;
    if (!map.has(code)) map.set(code, name);
    else if (map.get(code) !== name) conflicts.push(`${code}: “${map.get(code)}” vs “${name}”`);
  }
  return { map, conflicts };
}

export function parseWorkbook(buffer) {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheets = wb.SheetNames.map((n) => {
    const raw = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' });
    return { n, raw, heads: new Set(Object.keys(raw[0] ?? {}).map((k) => k.trim().toLowerCase())) };
  });
  const has = (sh, cols) => cols.some((c) => sh.heads.has(c));
  const main = sheets.find((s) => s.heads.has('category')) || sheets[0];
  const lookup = sheets.find((s) => s !== main && has(s, CODE_COLS) && has(s, NAME_COLS));
  const { map, conflicts } = lookup ? buildDeptMap(lookup.raw) : { map: new Map(), conflicts: [] };

  const rows = [], unmapped = new Map(); let snapshot = null;
  for (const r of main.raw) {
    let dept = String(pick(r, ['department', 'dept', 'department name']) ?? '').trim();
    const code = codeKey(pick(r, CODE_COLS));
    if (!dept && code) {
      dept = map.get(code);
      if (!dept) { dept = `${code} (unmapped)`; unmapped.set(code, (unmapped.get(code) || 0) + 1); }
    }
    const cat = String(pick(r, ['category', 'cat']) ?? '').trim();
    const t = String(pick(r, ['type', 'direct/indirect', 'manpower type', 'employeetype', 'employee type']) ?? '').trim().toLowerCase();
    if (!dept || !cat || !(t.startsWith('d') || t.startsWith('i'))) continue;
    rows.push({
      id: String(pick(r, ['employee id', 'emp id', 'id', 'ccno']) ?? '').trim(),
      name: String(pick(r, ['employee name', 'name']) ?? '').trim().replace(/\s+/g, ' '),
      dept, cat, type: t.startsWith('d') ? 'Direct' : 'Indirect',
      n: Number(pick(r, ['count', 'headcount']) ?? 1) || 1,
      doj: toDate(pick(r, ['date of joining', 'doj', 'joining date', 'aem_dateofjoining'])),
      dol: toDate(pick(r, ['date of leaving', 'dol', 'date of resignation', 'leaving date', 'resignation date'])),
    });
    snapshot ||= toDate(pick(r, ['snapshot date', 'snapshot', 'date']));
  }
  if (!rows.length) throw new Error('No valid rows found. Needed: Category, EmployeeType (D/I) and a department (“Actual Department” code with a lookup sheet, or a Department column).');

  const notes = [];
  if (main.heads.has('actual department') && !lookup) notes.push('No department lookup sheet found (needs “Actual Department” and “Dept” columns). Departments are shown as raw codes.');
  if (unmapped.size) notes.push(`${[...unmapped.values()].reduce((a, b) => a + b, 0)} employees have department codes missing from the lookup sheet: ${[...unmapped.keys()].join(', ')}.`);
  if (conflicts.length) notes.push(`Lookup sheet gives different names for the same code (first one used): ${conflicts.slice(0, 3).join('; ')}.`);
  snapshot ||= new Date();
  return { rows, snapshot, hasDates: rows.some((r) => r.doj), notes };
}

export const activeRows = (rows, snap) => rows.filter((r) => !r.dol || r.dol >= snap);
const sum = (a) => a.reduce((s, r) => s + r.n, 0);

export function aggregate(rows, dept, snap) {
  const f = activeRows(rows, snap).filter((r) => !dept || r.dept === dept);
  const direct = sum(f.filter((r) => r.type === 'Direct')), total = sum(f);
  const cats = {}; f.forEach((r) => (cats[r.cat] = (cats[r.cat] || 0) + r.n));
  const categories = Object.entries(cats).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v);
  return { total, direct, indirect: total - direct, categories };
}

export function byDepartment(rows, snap) {
  const m = {};
  activeRows(rows, snap).forEach((r) => {
    m[r.dept] ??= { name: r.dept, direct: 0, indirect: 0 };
    m[r.dept][r.type === 'Direct' ? 'direct' : 'indirect'] += r.n;
  });
  return Object.values(m).map((d) => ({ ...d, total: d.direct + d.indirect })).sort((a, b) => b.total - a.total);
}

export function byCategory(rows, dept, snap) {
  const m = {};
  activeRows(rows, snap).filter((r) => !dept || r.dept === dept).forEach((r) => {
    m[r.cat] ??= { name: r.cat, direct: 0, indirect: 0 };
    m[r.cat][r.type === 'Direct' ? 'direct' : 'indirect'] += r.n;
  });
  return Object.values(m).map((d) => ({ ...d, total: d.direct + d.indirect })).sort((a, b) => b.total - a.total);
}

// Month-end active headcount (Direct vs Indirect) for the 12 full months before the snapshot.
// Someone counts as active on a month-end if they had joined before it and had not yet left.
export function headcountTrend(rows, snap, n = 12) {
  const y = snap.getFullYear(), mo = snap.getMonth(), out = [], isD = (r) => r.type === 'Direct';
  for (let i = n - 1; i >= 0; i--) { // last point = current month up to the snapshot date
    const s = new Date(y, mo - i, 1), e = i === 0 ? new Date(y, mo, snap.getDate() + 1) : new Date(y, mo - i + 1, 1), inM = (d) => d && d >= s && d < e;
    const live = rows.filter((r) => (!r.doj || r.doj < e) && (!r.dol || r.dol >= e));
    const direct = sum(live.filter(isD)), total = sum(live), jn = rows.filter((r) => inM(r.doj)), ex = rows.filter((r) => inM(r.dol));
    out.push({ label: s.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), direct, indirect: total - direct, total,
      partial: i === 0, joins: sum(jn), exits: sum(ex), joinsD: sum(jn.filter(isD)), exitsD: sum(ex.filter(isD)) });
  }
  return out;
}

const BANDS = ['< 3 months', '3–6 months', '6–12 months', '1–2 years', '2+ years'];
const band = (m) => (m < 3 ? 0 : m < 6 ? 1 : m < 12 ? 2 : m < 24 ? 3 : 4);

// Trailing 12 full months before the snapshot date
export function attrition(rows, snap) {
  const y = snap.getFullYear(), mo = snap.getMonth(), months = [];
  for (let i = 12; i >= 1; i--) {
    const s = new Date(y, mo - i, 1), e = new Date(y, mo - i + 1, 1);
    const opening = sum(rows.filter((r) => r.doj && r.doj < s && (!r.dol || r.dol >= s)));
    const joins = sum(rows.filter((r) => r.doj && r.doj >= s && r.doj < e));
    const exits = sum(rows.filter((r) => r.dol && r.dol >= s && r.dol < e));
    const closing = opening + joins - exits, avg = (opening + closing) / 2;
    months.push({ label: s.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), opening, joins, exits, closing, rate: avg ? (exits / avg) * 100 : 0 });
  }
  const start = new Date(y, mo - 12, 1);
  const leavers = rows.filter((r) => r.dol && r.dol >= start && r.dol < snap);
  const bands = [0, 0, 0, 0, 0]; let tenSum = 0, tenN = 0;
  leavers.forEach((r) => { if (!r.doj) return; const m = (r.dol - r.doj) / 2629800000; bands[band(m)] += r.n; tenSum += m * r.n; tenN += r.n; });
  const joinersList = rows.filter((r) => r.doj && r.doj >= start && r.doj < snap);
  const earlyList = leavers.filter((r) => r.doj && (r.dol - r.doj) / 2629800000 < 12);
  const exits = sum(leavers), joins = months.reduce((s, m) => s + m.joins, 0);
  const avgHC = months.reduce((s, m) => s + (m.opening + m.closing) / 2, 0) / 12;
  return { months, exits, joins, net: joins - exits, avgHC, rate: avgHC ? (exits / avgHC) * 100 : 0,
    avgTenure: tenN ? tenSum / tenN : 0, early: exits ? ((bands[0] + bands[1] + bands[2]) / exits) * 100 : 0,
    bands, bandLabels: BANDS, leavers, joinersList, earlyList };
}

export const groupBy = (list, key) => {
  const m = {}; list.forEach((r) => (m[r[key]] = (m[r[key]] || 0) + r.n));
  return Object.entries(m).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v);
};

// Active employees grouped by years of service (Direct / Indirect)
export function serviceProfile(rows, snap) {
  const B = [['< 1 yr', 0, 1], ['1–3 yrs', 1, 3], ['3–5 yrs', 3, 5], ['5–10 yrs', 5, 10], ['10+ yrs', 10, 1e9]];
  const A = activeRows(rows, snap).filter((r) => r.doj && r.doj <= snap);
  return B.map(([name, a, b]) => {
    const f = A.filter((r) => { const y = (snap - r.doj) / 864e5 / 365.25; return y >= a && y < b; });
    const direct = sum(f.filter((r) => r.type === 'Direct'));
    return { name, direct, indirect: sum(f) - direct };
  });
}
