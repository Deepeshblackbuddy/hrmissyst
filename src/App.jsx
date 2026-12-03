import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Users, User, Building2, Layers, LayoutDashboard, Lightbulb, Upload, TrendingDown, CalendarX, Factory,
  BedDouble, PartyPopper, ChevronDown, UserPlus, UserMinus, Clock, Activity, TreePine, X, ArrowRight } from 'lucide-react';
import Chart from './Chart.jsx';
import { Logo } from './Brand.jsx';
import { parseAbsence, absAnalyse, AVG_DAYS, DAY } from './absent.js';
import { parseWorkbook, activeRows, aggregate, byDepartment, byCategory, headcountTrend, attrition, groupBy, serviceProfile } from './data.js';
import { donutOptions, gaugeOptions, categoryOptions, deptOptions, trendOptions, tenureOptions, deptAttrOptions,
  mixTrendOptions, lineOptions, columnOptions, stackedBarOptions, headcountOptions, mixStackOptions, mapOptions, serviceOptions, mixOptions, categoryPro, MAP_MODES, absTrendOptions, absWeekdayOptions, absDeptOptions, absHeatOptions, absCountOptions, absGroupOptions, ABS_TARGET, C } from './charts.js';

const fmt = (n) => Math.round(n).toLocaleString('en-IN');
const fd = (d) => (d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const signed = (n) => `${n > 0 ? '+' : ''}${fmt(n)}`;
const NAV = [{ id: 'manpower', label: 'Manpower', icon: LayoutDashboard }, { id: 'attrition', label: 'Attrition', icon: TrendingDown },
  { id: 'absenteeism', label: 'Absenteeism', icon: CalendarX }, { label: 'MSE', icon: Factory }, { label: 'Hostel', icon: BedDouble }, { label: 'Holidays', icon: PartyPopper }];

export default function App({ onHome }) {
  const [data, setData] = useState(null), [error, setError] = useState(''), [dept, setDept] = useState(''), [page, setPage] = useState('manpower');
  const [sel, setSel] = useState(''); // which KPI card is open
  const [hov, setHov] = useState(''), [mapMode, setMapMode] = useState('mix'); // Department Map hover + colour metric
  const [range, setRange] = useState(12), [metric, setMetric] = useState('total'), [typ, setTyp] = useState(''), [cat, setCat] = useState(''); // Manpower page filters
  const [abs, setAbs] = useState(null), [absErr, setAbsErr] = useState(''), [span, setSpan] = useState(null), [picker, setPicker] = useState(false), [need, setNeed] = useState(0); // chosen timeline, picker popup, "timeline too short" popup
  const fileRef = useRef();
  const loadAbs = (buf) => { try { setAbs(parseAbsence(buf)); setAbsErr(''); setSpan(null); setSel(''); setPicker(true); } catch (e) { setAbsErr(e.message); } };
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}data/absenteeism.xlsx?v=${Date.now()}`, { cache: 'no-store' }).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(loadAbs).catch(() => setAbsErr('Could not load data/absenteeism.xlsx. Upload an absenteeism file instead.')); }, []);
  const load = (buf) => { try { setData(parseWorkbook(buf)); setError(''); setDept(''); setSel(''); setTyp(''); setCat(''); } catch (e) { setError(e.message); } };
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}data/manpower.xlsx?v=${Date.now()}`, { cache: 'no-store' }).then((r) => r.arrayBuffer()).then(load).catch(() => setError('Could not load data/manpower.xlsx. Upload a file instead.')); }, []);
  const goPage = (p) => { setPage(p); setSel(''); if (p === 'absenteeism') setPicker(true); };

  const raw = data?.rows ?? [], snap = data?.snapshot, onMan = page === 'manpower';
  const rowsTyp = useMemo(() => (onMan && typ ? raw.filter((r) => r.type === typ) : raw), [raw, typ, onMan]);
  const rowsCat = useMemo(() => (onMan && cat ? raw.filter((r) => r.cat === cat) : raw), [raw, cat, onMan]);
  const rows = useMemo(() => (onMan && cat ? rowsTyp.filter((r) => r.cat === cat) : rowsTyp), [rowsTyp, cat, onMan]);
  const scoped = useMemo(() => (dept ? rows.filter((r) => r.dept === dept) : rows), [rows, dept]);
  const depts = useMemo(() => (data ? byDepartment(rows, snap) : []), [rows]);
  const k = useMemo(() => (data ? aggregate(rows, dept, snap) : null), [rows, dept]);
  const all = useMemo(() => (data ? aggregate(rows, '', snap) : null), [rows]);
  const cats = useMemo(() => (data ? byCategory(rows, dept, snap) : []), [rows, dept]);
  const trend = useMemo(() => (data?.hasDates ? headcountTrend(scoped, snap) : null), [rows, dept]);
  const att = useMemo(() => (data?.hasDates ? attrition(scoped, snap) : null), [rows, dept]);
  const deptAtt = useMemo(() => (data?.hasDates ? depts.map((d) => ({ name: d.name, ...attrition(rows.filter((r) => r.dept === d.name), snap) })).sort((a, b) => b.rate - a.rate) : []), [rows]);
  const trendR = useMemo(() => (data?.hasDates ? headcountTrend(scoped, snap, range) : null), [rows, dept, range]);
  const service = useMemo(() => (data ? serviceProfile(scoped, snap) : []), [rows, dept]);
  const kMix = useMemo(() => (data ? aggregate(rowsCat, dept, snap) : null), [rowsCat, dept]);
  const catsAll = useMemo(() => (data ? byCategory(rowsTyp, dept, snap).map((c) => ({ name: c.name, v: c.total })) : []), [rowsTyp, dept]);
  const attMap = useMemo(() => Object.fromEntries(deptAtt.map((d) => [d.name, d.rate])), [deptAtt]);
  const mapOpts = useMemo(() => (data ? mapOptions(depts, dept, setDept, setHov, mapMode, attMap) : null), [depts, dept, mapMode, attMap]);
  const ab = useMemo(() => (data && abs ? (span ? absAnalyse(abs, activeRows(raw, snap), dept, span.from, span.to) : null) : null), [data, abs, dept, span]);
  const dl = (m) => { const p = trend?.at(-2)?.[m]; return p ? { v: ((k[m] - p) / p) * 100 } : null; };
  const avgSvc = useMemo(() => { const a = scoped.filter((r) => r.doj && (!r.dol || r.dol > snap)), w = a.reduce((s, r) => s + (r.n || 1), 0); return w ? a.reduce((s, r) => s + ((snap - r.doj) / 31557600000) * (r.n || 1), 0) / w : 0; }, [rows, dept]);
  const pct = (n, t) => (t ? ((n / t) * 100).toFixed(1) : '0.0');
  const top = k?.categories[0], worst = deptAtt[0];
  const pickDept = (name) => setDept(name === dept ? '' : name);

  /* ---------- KPI drill-down content ---------- */
  const manDetail = (id) => {
    const catTrend = (name) => headcountTrend(rows.filter((r) => r.cat === name && (!dept || r.dept === dept)), snap, 12);
    const metric = { total: 'total', direct: 'direct', indirect: 'indirect' }[id];
    if (metric) {
      const col = { total: C.mint, direct: C.sky, indirect: C.violet }[id], nm = { total: 'Total manpower', direct: 'Direct manpower', indirect: 'Indirect manpower' }[id];
      const items = (dept ? cats : depts).map((x) => ({ name: x.name, v: x[metric], label: fmt(x[metric]), sub: `${pct(x[metric], k[metric])}% of ${dept || 'company'}` })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      return { title: nm, color: col, sub: `${fmt(k[metric])} active · ${dept || 'all departments'}`,
        left: trend && { t: '12-month headcount trend', o: lineOptions({ labels: trend.map((m) => m.label), name: nm, data: trend.map((m) => m[metric]), color: col }) },
        list: { t: dept ? 'By category (click any to explore)' : 'By department (click to filter)', items, pick: !dept,
          focus: dept && data.hasDates ? (name) => { const tr = catTrend(name); return { t: `${name} · 12-month ${nm.toLowerCase()} trend`, o: lineOptions({ labels: tr.map((m) => m.label), name: `${name}`, data: tr.map((m) => m[metric]), color: col }) }; } : null } };
    }
    if (id === 'depts') return { title: 'Departments', color: C.amber, sub: 'Direct vs indirect split in every business unit',
      left: { t: 'Direct vs indirect by department', o: stackedBarOptions(depts) },
      list: { t: 'Ranked by headcount (click to filter)', items: depts.map((d) => ({ name: d.name, v: d.total, label: fmt(d.total), sub: `${pct(d.direct, d.total)}% direct` })), pick: true } };
    if (id === 'cats') return { title: 'Categories', color: '#d36bf0', sub: `Employment types in ${dept || 'all departments'}`,
      left: { t: 'Direct vs indirect by category', o: stackedBarOptions(cats) },
      list: { t: 'Ranked by headcount (click any to explore)', items: cats.map((c) => ({ name: c.name, v: c.total, label: fmt(c.total), sub: `${pct(c.total, k.total)}% of ${dept || 'total'}` })),
        focus: data.hasDates ? (name) => ({ t: `${name} · Direct vs Indirect trend`, o: tall(mixStackOptions(catTrend(name)), 290) }) : null } };
    if (id === 'attr' && att) return { title: 'Attrition (last 12 months)', color: C.coral, sub: `${att.rate.toFixed(1)}% · ${fmt(att.exits)} exits vs ${fmt(att.joins)} joiners`,
      left: { t: 'Joiners vs exits', o: trendOptions(att.months) },
      list: { t: 'Attrition rate by department (click to filter)', items: deptAtt.map((d) => ({ name: d.name, v: d.rate, label: `${d.rate.toFixed(1)}%`, sub: `${fmt(d.exits)} exits` })), pick: true },
      action: { label: 'Open full attrition analysis', go: () => goPage('attrition') } };
    return null;
  };

  const attDetail = (id) => {
    if (!att) return null;
    const L = att.months.map((m) => m.label), by = dept ? 'category' : 'department', split = (list) => groupBy(list, dept ? 'cat' : 'dept').map((x) => ({ name: x.name, v: x.v, label: fmt(x.v) }));
    switch (id) {
      case 'rate': return { title: 'Attrition rate', color: C.coral, sub: 'Monthly exits ÷ average headcount',
        left: { t: 'Monthly attrition %', o: lineOptions({ labels: L, name: 'Attrition', data: att.months.map((m) => +m.rate.toFixed(2)), color: C.coral, suffix: '%', dec: 1 }) },
        list: { t: 'By department (click to filter)', items: deptAtt.map((d) => ({ name: d.name, v: d.rate, label: `${d.rate.toFixed(1)}%`, sub: `${fmt(d.exits)} exits` })), pick: true } };
      case 'exits': return { title: 'Exits', color: C.amber, sub: `${fmt(att.exits)} people left in the last 12 months`,
        left: { t: 'Exits per month', o: columnOptions({ labels: L, name: 'Exits', data: att.months.map((m) => m.exits), color: C.amber }) },
        list: { t: `Exits by ${by}`, items: split(att.leavers) } };
      case 'joiners': return { title: 'Joiners', color: C.mint, sub: `${fmt(att.joins)} people joined in the last 12 months`,
        left: { t: 'Joiners per month', o: columnOptions({ labels: L, name: 'Joiners', data: att.months.map((m) => m.joins), color: C.mint }) },
        list: { t: `Joiners by ${by}`, items: split(att.joinersList) } };
      case 'net': return { title: 'Net change', color: att.net >= 0 ? C.mint : C.coral, sub: 'Joiners minus exits',
        left: { t: 'Net change per month', o: columnOptions({ labels: L, name: 'Net change', data: att.months.map((m) => m.joins - m.exits), color: C.mint, negativeColor: C.coral }) },
        list: { t: 'Net change by department (click to filter)', items: [...deptAtt].sort((a, b) => b.net - a.net).map((d) => ({ name: d.name, v: d.net, label: signed(d.net), sub: `${fmt(d.joins)} in · ${fmt(d.exits)} out` })), pick: true, signed: true } };
      case 'tenure': return { title: 'Tenure at exit', color: C.sky, sub: `Average ${(att.avgTenure / 12).toFixed(1)} years before leaving`,
        left: { t: 'Exits by tenure band', o: tenureOptions(att.bandLabels, att.bands) },
        list: { t: 'Average tenure at exit (click to filter)', items: deptAtt.filter((d) => d.avgTenure > 0).sort((a, b) => b.avgTenure - a.avgTenure).map((d) => ({ name: d.name, v: d.avgTenure, label: `${(d.avgTenure / 12).toFixed(1)} yrs`, sub: `${fmt(d.exits)} exits` })), pick: true } };
      case 'early': return { title: 'Early exits', color: C.violet, sub: `${fmt(att.earlyList.reduce((s, r) => s + r.n, 0))} people left within their first year`,
        left: { t: 'Leavers inside the first year', o: columnOptions({ labels: att.bandLabels.slice(0, 3), name: 'Exits', data: att.bands.slice(0, 3), color: C.violet }) },
        list: { t: `Early exits by ${by}`, items: split(att.earlyList) } };
      default: return null;
    }
  };

  const absDetail = (id) => {
    if (!ab || ab.empty) return null;
    const where = dept || 'all departments', row = (d) => ({ name: d.name, v: d.rate, label: `${d.rate.toFixed(2)}%`, sub: `${fmt(d.abs)} absent days · headcount ${fmt(d.hc)}` });
    if (id === 'atotal') return { title: 'Total absenteeism', color: C.coral, sub: `${fmt(ab.total)} absent days ÷ (${fmt(ab.hc)} employees × ${ab.nd} working days) · ${where}`,
      left: { t: 'People absent per day', o: absCountOptions(ab.daily) }, list: { t: 'By department (click to filter)', items: ab.byDept.map(row), pick: true } };
    if (id === 'adept') return { title: 'Department-wise absenteeism', color: C.amber, sub: `${fd(ab.from)} – ${fd(ab.to)}`,
      left: { t: 'Absenteeism % by department', o: absDeptOptions(ab.byDept, dept, setDept) }, list: { t: 'Departments (click to filter)', items: ab.byDept.map(row), pick: true } };
    if (id === 'acat') return { title: 'Category-wise absenteeism', color: C.sky, sub: `${fd(ab.from)} – ${fd(ab.to)} · ${where}`,
      left: { t: 'Absenteeism % by category', o: absGroupOptions(ab.byCat) }, list: { t: 'Categories', items: ab.byCat.map(row) } };
    return null;
  };
  // 3 / 7 / 30 / 6-month cards: refuse (with a popup) when the chosen timeline is shorter than the average asked for
  const setSelAbs = (id) => { const n = AVG_DAYS[id]; if (id && n && ab && ab.span < n) { setNeed(n); return; } setSel(id); };
  const applySpan = (sp) => { setSpan(sp); setPicker(false); if (AVG_DAYS[sel]) setSel(''); };
  const avgN = page === 'absenteeism' ? AVG_DAYS[sel] || 0 : 0;

  const detail = data && sel ? (page === 'manpower' ? manDetail(sel) : page === 'absenteeism' ? absDetail(sel) : attDetail(sel)) : null;
  const kp = { sel, setSel };

  return (
    <div className="app">
      <aside className="rail">
        <button type="button" className="logo-btn" onClick={onHome} title="Back to home" aria-label="Back to home"><Logo size={48} id="rl" /></button>
        <nav>{NAV.map(({ id, label, icon: I }) => (
          <button key={label} className={`nav ${page === id ? 'on' : ''}`} disabled={!id} onClick={() => id && goPage(id)} title={id ? label : `${label} · coming soon`}>
            <I size={21} /><span>{label}</span>
          </button>))}</nav>
      </aside>

      <main className={`main ${page !== 'attrition' ? 'is-man' : ''}`}>
        <header className="top">
          <div><div className="crumb"><button type="button" onClick={onHome}>HR MIS</button><i>/</i><span>Dashboard</span><i>/</i><b>{{ manpower: 'Manpower', attrition: 'Attrition', absenteeism: 'Absenteeism' }[page]}</b></div><h1>{{ manpower: 'Manpower Overview', attrition: 'Attrition Analysis', absenteeism: 'Absenteeism Analysis' }[page]}</h1>
            <p>{dept || 'All departments'}{onMan && typ && <> · {typ} only</>}{onMan && cat && <> · {cat}</>}{page === 'absenteeism' ? (ab ? <> · {fd(ab.from)} – {fd(ab.to)}</> : '') : snap && <> · Snapshot {fd(snap)}</>}</p></div>
          <div className="controls">
            <DeptSelect value={dept} depts={depts} onChange={setDept} />
            <button className="pill solid" onClick={() => fileRef.current.click()}><Upload size={16} />{page === 'absenteeism' ? 'Upload Absenteeism' : 'Upload Excel'}</button>
            <input ref={fileRef} type="file" hidden accept=".xlsx,.xls,.csv" onChange={(e) => { e.target.files[0]?.arrayBuffer().then(page === 'absenteeism' ? loadAbs : load); e.target.value = ''; }} />
          </div>
        </header>

        {error && <div className="err">{error}</div>}
        {page === 'absenteeism' && absErr && <div className="err">{absErr}</div>}
        {data?.notes?.map((n) => <div className="err" key={n}>{n}</div>)}
        {!data && !error && <div className="err">Loading data…</div>}

        {data && page === 'manpower' && (<div className="man">
          {(typ || cat) && (<div className="chips"><span>Filters</span>
            {typ && <button type="button" onClick={() => setTyp('')}>{typ}<X size={13} /></button>}
            {cat && <button type="button" onClick={() => setCat('')}>{cat}<X size={13} /></button>}
            <button type="button" className="clr" onClick={() => { setTyp(''); setCat(''); }}>Clear all</button></div>)}
          <section className="kpis">
            <StatKpi {...kp} id="total" c={C.mint} icon={Users} label="Total Manpower" v={k.total} sub={dept ? `${pct(k.total, all.total)}% of company` : 'Active headcount'} spark={trend?.map((m) => m.total)} delta={dl('total')} />
            <StatKpi {...kp} id="direct" c={C.sky} icon={User} label="Direct" v={k.direct} sub={`${pct(k.direct, k.total)}% of workforce`} spark={trend?.map((m) => m.direct)} delta={dl('direct')} />
            <StatKpi {...kp} id="indirect" c={C.violet} icon={User} label="Indirect" v={k.indirect} sub={`${pct(k.indirect, k.total)}% of workforce`} spark={trend?.map((m) => m.indirect)} delta={dl('indirect')} />
            <StatKpi {...kp} id="depts" c={C.amber} icon={Building2} label="Departments" v={dept ? 1 : depts.length} sub="Business units" />
            <StatKpi {...kp} id="cats" c="#d36bf0" icon={Layers} label="Categories" v={k.categories.length} sub="Employment types" />
            {att && <StatKpi {...kp} id="attr" c={C.coral} icon={Activity} label="Attrition (12M)" v={`${att.rate.toFixed(1)}%`} sub={`${fmt(att.exits)} exits`} />}
          </section>
          <p className="kpi-hint">Click any card above to see the data behind it</p>
          {detail && <Detail key={sel + dept} d={detail} dept={dept} pickDept={pickDept} close={() => setSel('')} />}
          <section className="grid g-man2">
            <Card t="Workforce Mix" cls="s5 mixc" hint="Click a slice or a chip to filter the whole page"><Chart options={tall(mixOptions(kMix, typ, setTyp), 300)} />
              <div className="mixleg">{[['Direct', C.mint, kMix.direct], ['Indirect', C.violet, kMix.indirect]].map(([n, c, v]) => (
                <button key={n} type="button" style={{ '--c': c }} className={typ === n ? 'on' : ''} onClick={() => setTyp(typ === n ? '' : n)}><i style={{ background: c }} />{n}<b>{fmt(v)}</b></button>))}</div>
              <div className="mixstats"><div><small>Direct : Indirect</small><b>{kMix.indirect ? (kMix.direct / kMix.indirect).toFixed(1) : '–'} : 1</b></div>
                <div><small>Avg service</small><b>{avgSvc.toFixed(1)} yrs</b></div>
                <div><small>Largest dept</small><b>{depts[0]?.name ?? '–'}</b><em>{pct(depts[0]?.total ?? 0, k.total)}%</em></div></div></Card>
            <Card t="Manpower by Category" cls="s7" hint="Click a bar to filter · click again to clear"><Chart options={categoryPro(catsAll, cat, setCat)} /></Card>
            <Card t="Headcount Trend" cls="s12" hint="Line: month-end headcount · bars: joiners minus leavers · ☰ menu exports PNG / CSV or opens fullscreen"
              tools={<><Seg v={metric} set={setMetric} opts={METRICS} /><Seg v={range} set={setRange} opts={RANGES} /></>}>
              {trendR ? <Chart options={headcountOptions(trendR, metric)} /> : <div className="empty">Add “Date of Joining” and “Date of Leaving” columns to the Excel to see the trend.</div>}</Card>
            <Card t="Direct vs Indirect Trend" cls="s12" hint="Month-end headcount · each line has its own zoomed, colour-matched axis · hover for Direct share and month-on-month change" tools={<Seg v={range} set={setRange} opts={RANGES} />}>
              {trendR ? <Chart options={mixStackOptions(trendR)} /> : <div className="empty">Add “Date of Joining” and “Date of Leaving” columns to the Excel to see the trend.</div>}</Card>
            <Card t="Department Map" cls="s7 dmap" hint="Area = headcount · hover to preview · click a block to filter the whole dashboard"
              tools={<Seg v={mapMode} set={setMapMode} opts={Object.entries(MAP_MODES).filter(([v]) => v !== 'attr' || att).map(([v, l]) => ({ v, l }))} />}>
              <Chart options={mapOpts} />
              <div className="mlegend"><span>{{ mix: 'More Indirect', size: 'Smaller', attr: 'Lower attrition' }[mapMode]}</span><i className={`ramp ${mapMode}`} /><span>{{ mix: 'More Direct', size: 'Larger', attr: 'Higher attrition' }[mapMode]}</span></div></Card>
            <Card t="Department Spotlight" cls="s5"><Spotlight name={hov || dept} selected={dept} depts={depts} rows={rows} all={all} snap={snap} hasDates={!!data.hasDates} attMap={attMap} pick={pickDept} /></Card>
            <Card t="Department Headcount" cls="s8" hint="Click a bar to filter the whole dashboard" lg><Chart options={tall(deptOptions(depts, dept, setDept), 410)} /></Card>
            <Card t="Top Departments" cls="topd s4"><ol>{depts.slice(0, 8).map((d, i) => (
              <li key={d.name} className={dept === d.name ? 'sel' : ''} onClick={() => pickDept(d.name)}>
                <span className="rank">{i + 1}</span><span className="nm">{d.name}<em style={{ width: `${(d.total / depts[0].total) * 100}%` }} /></span><span className="ct">{fmt(d.total)}</span></li>))}</ol></Card>
            <Card t="Service Profile" cls="s12" hint="Active employees by years of service"><Chart options={serviceOptions(service)} /></Card>
            <div className="card insight s12"><Lightbulb size={28} color={C.amber} /><ul>
              {top && <li><b>{top.name}</b> is the largest category: {fmt(top.v)} people ({pct(top.v, k.total)}% of {dept || 'total'}).</li>}
              <li>Direct workforce share is <b>{Math.round((k.direct / k.total) * 100) || 0}%</b>{dept && <> vs {Math.round((all.direct / all.total) * 100)}% company-wide</>}.</li>
              {trend && <li>Since {trend[0].label} Direct headcount moved <b>{growth(trend[0].direct, trend.at(-1).direct)}</b> and Indirect <b>{growth(trend[0].indirect, trend.at(-1).indirect)}</b>.</li>}</ul></div>
          </section></div>)}

        {data && page === 'absenteeism' && (<>
          {picker && abs && <TimelineModal bounds={{ from: abs.from, to: abs.to }} value={span} onApply={applySpan} onClose={span ? () => setPicker(false) : null} />}
          {need > 0 && ab && (<Modal onClose={() => setNeed(0)}>
            <h3>Select a longer timeline</h3>
            <p>The {AVG_LABEL[need]} average needs at least <b>{need} days</b>, but the selected timeline has only <b>{ab.span} day{ab.span === 1 ? '' : 's'}</b> ({fd(ab.from)} – {fd(ab.to)}). Please pick a timeline of {need} days or more.</p>
            <div className="m-act"><button type="button" className="d-act" onClick={() => setNeed(0)}>Close</button><button type="button" className="pill solid" onClick={() => { setNeed(0); setPicker(true); }}>Change timeline</button></div></Modal>)}
          {!ab ? (!absErr && abs && !picker ? <div className="err">Pick a timeline to see the absenteeism report. <button type="button" className="d-act" onClick={() => setPicker(true)}>Select timeline</button></div> : !absErr && !abs && <div className="err">Loading absenteeism data…</div>)
          : ab.empty ? <div className="err">No attendance data between the selected dates. <button type="button" className="d-act" onClick={() => setPicker(true)}>Change timeline</button></div> : (<div className="man">
          <TimelineBar bounds={{ from: abs.from, to: abs.to }} value={{ from: ab.from, to: ab.to }} info={`${ab.span} days · ${ab.nd} working`} onApply={applySpan} />
          <div className="chips">{dept && <button type="button" onClick={() => setDept('')}>{dept}<X size={13} /></button>}</div>
          <section className="kpis k7">
            <StatKpi {...kp} setSel={setSelAbs} id="atotal" c={C.coral} icon={CalendarX} label="Total Absenteeism" v={`${ab.rate.toFixed(2)}%`} sub={`${fmt(ab.total)} absent days · ${dept || 'all depts'}`} spark={ab.daily.map((d) => d.rate)} />
            <StatKpi {...kp} setSel={setSelAbs} id="adept" c={C.amber} icon={Building2} label="Dept-wise" v={ab.byDept[0] ? `${ab.byDept[0].rate.toFixed(2)}%` : '–'} sub={ab.byDept[0] ? `Highest: ${ab.byDept[0].name}` : ''} />
            <StatKpi {...kp} setSel={setSelAbs} id="acat" c={C.sky} icon={Layers} label="Category-wise" v={ab.byCat[0] ? `${ab.byCat[0].rate.toFixed(2)}%` : '–'} sub={ab.byCat[0] ? `Highest: ${ab.byCat[0].name}` : ''} />
            {[['a3', '3-Day Average', C.mint], ['a7', '7-Day Average', C.violet], ['a30', '30-Day Average', '#d36bf0'], ['a180', '6-Month Average', '#5a8dff']].map(([id, label, c]) => (
              <StatKpi key={id} {...kp} setSel={setSelAbs} id={id} c={c} icon={Clock} label={label} v={ab.avg[AVG_DAYS[id]] == null ? '—' : `${ab.avg[AVG_DAYS[id]].toFixed(2)}%`}
                sub={ab.avg[AVG_DAYS[id]] == null ? `Needs ${AVG_DAYS[id]}+ day timeline` : `Last ${AVG_DAYS[id]} days of timeline`} />))}
          </section>
          <p className="kpi-hint">Click Total, Dept-wise or Category-wise for the breakdown · click a 3 / 7 / 30-day or 6-month card to see that average on the trend</p>
          {detail && <Detail key={sel + dept + String(span?.from) + String(span?.to)} d={detail} dept={dept} pickDept={pickDept} close={() => setSel('')} />}
          <section className="grid g-man2">
            <Card t={avgN ? `Absenteeism Trend · ${AVG_LABEL[avgN]} average` : 'Absenteeism Trend'} cls="s12"
              hint={avgN ? `Bold amber curve: ${AVG_LABEL[avgN]} rolling average across the whole timeline (dotted until ${avgN} days exist) · faint red: daily % · click the card again to go back to daily` : `Daily % of headcount absent (both relays) · dashed line: ${ABS_TARGET}% target · ☰ menu exports PNG / CSV`}>
              <Chart options={absTrendOptions(ab.daily, avgN)} /></Card>
            <Card t="Department Absenteeism" cls="s7" hint="Green ≤ target · amber up to 1.5× target · red above · click a bar to filter the page"><Chart options={absDeptOptions(ab.byDept, dept, setDept)} /></Card>
            <Card t="Weekday Pattern" cls="s5" hint="Average absenteeism by day of week · worst day highlighted"><Chart options={absWeekdayOptions(ab.weekday)} /></Card>
            <Card t="By Category" cls="s7" hint={`Absenteeism % within each category · ${dept || 'all departments'}`}><Chart options={absGroupOptions(ab.byCat)} /></Card>
            <Card t="Direct vs Indirect" cls="s5" hint="Absenteeism %"><Chart options={absGroupOptions(ab.byType)} /></Card>
            <Card t="Department × Week Heatmap" cls="s12" hint="Each cell is one department in one week · green is healthy, red needs attention"><Chart options={absHeatOptions(ab.heat)} /></Card>
            <div className="card insight s12"><Lightbulb size={28} color={C.amber} /><ul>
              <li>Absenteeism is <b>{ab.rate.toFixed(2)}%</b> — {ab.rate <= ABS_TARGET ? 'within' : <><b>{(ab.rate - ABS_TARGET).toFixed(2)} pts above</b></>} the {ABS_TARGET}% target ({fmt(ab.total)} absent days over {ab.nd} working days).</li>
              {ab.byDept.length > 1 && <li><b>{ab.byDept[0].name}</b> is the highest department at <b>{ab.byDept[0].rate.toFixed(1)}%</b>; <b>{ab.byDept.at(-1).name}</b> is the lowest at {ab.byDept.at(-1).rate.toFixed(1)}%.</li>}
              {ab.byCat.length > 1 && <li>Among categories, <b>{ab.byCat[0].name}</b> is the highest ({ab.byCat[0].rate.toFixed(1)}%).</li>}
              {ab.weekday.length > 1 && <li><b>{[...ab.weekday].sort((a, b) => b.rate - a.rate)[0].name}</b> is the worst weekday and <b>{[...ab.weekday].sort((a, b) => a.rate - b.rate)[0].name}</b> the best.</li>}
              {ab.peak && <li>Peak day was <b>{ab.peak.label}</b> at <b>{ab.peak.rate.toFixed(1)}%</b> ({fmt(ab.peak.n)} people).</li>}</ul></div>
          </section></div>)}</>)}

        {data && page === 'attrition' && (att ? (<>
          {att.exits === 0 && <div className="err info">No leaving dates found in this file, so exits show as 0. Add a “Date of Leaving” column (blank for people still working) and this page fills in automatically.</div>}
          <section className="kpis">
            <Kpi {...kp} id="rate" c={C.coral} icon={Activity} label="Attrition Rate" v={`${att.rate.toFixed(1)}%`} sub="Last 12 months" />
            <Kpi {...kp} id="exits" c={C.amber} icon={UserMinus} label="Exits" v={fmt(att.exits)} sub="Resigned / left" />
            <Kpi {...kp} id="joiners" c={C.mint} icon={UserPlus} label="Joiners" v={fmt(att.joins)} sub="Last 12 months" />
            <Kpi {...kp} id="net" c={att.net >= 0 ? C.mint : C.coral} icon={Users} label="Net Change" v={signed(att.net)} sub="Joiners − exits" />
            <Kpi {...kp} id="tenure" c={C.sky} icon={Clock} label="Avg Tenure at Exit" v={`${(att.avgTenure / 12).toFixed(1)} yrs`} sub={`${Math.round(att.avgTenure)} months`} />
            <Kpi {...kp} id="early" c={C.violet} icon={TrendingDown} label="Early Exits" v={`${att.early.toFixed(0)}%`} sub="Left within 1 year" />
          </section>
          <p className="kpi-hint">Click any card above to see the data behind it</p>
          {detail && <Detail key={sel + dept} d={detail} dept={dept} pickDept={pickDept} close={() => setSel('')} />}
          <section className="grid g-att">
            <Card t="Joiners vs Exits" cls="trend"><Chart options={trendOptions(att.months)} /></Card>
            <Card t="Attrition Rate" cls="gauge"><Chart options={gaugeOptions(att.rate)} /><p className="hint">Healthy &lt; 12% · Watch 12–20% · High &gt; 20%</p></Card>
            <Card t="Exits by Tenure" cls="ten"><Chart options={tenureOptions(att.bandLabels, att.bands)} /></Card>
            <Card t="Attrition by Department" cls="dat" hint="Click a bar to filter"><Chart options={deptAttrOptions(deptAtt, dept, setDept)} /></Card>
            <Card t="Exits by Category" cls="exc"><ol className="bars">{groupBy(att.leavers, 'cat').slice(0, 7).map((c, _, a) => (
              <li key={c.name}><span>{c.name}</span><em><i style={{ width: `${(c.v / a[0].v) * 100}%` }} /></em><b>{c.v}</b></li>))}</ol></Card>
            <div className="card insight"><Lightbulb size={28} color={C.amber} /><ul>
              {worst && !dept && <li><b>{worst.name}</b> has the highest attrition at <b>{worst.rate.toFixed(1)}%</b>.</li>}
              <li><b>{att.early.toFixed(0)}%</b> of leavers exited within their first year — review onboarding and early-tenure engagement.</li>
              <li>Peak exit month: <b>{[...att.months].sort((a, b) => b.exits - a.exits)[0].label}</b> ({[...att.months].sort((a, b) => b.exits - a.exits)[0].exits} exits).</li></ul></div>
          </section></>) : <div className="err">Add “Date of Joining” and “Date of Leaving” columns to the Excel to see attrition.</div>)}
        {data && <footer>Source: {page === 'absenteeism' ? 'Absenteeism sheet · absent = both relays A · measured against active manpower headcount' : 'Manpower Data'} · HR snapshot as on {fd(snap)}</footer>}
      </main>
    </div>
  );
}

const tall = (o, h) => ({ ...o, chart: { ...o.chart, height: h } });
const growth = (a, b) => (a ? `${b >= a ? '+' : ''}${(((b - a) / a) * 100).toFixed(1)}%` : '—');

const Card = ({ t, cls, hint, lg, tools, children }) => (
  <div className={`card ${cls}`}><h2>{t}{lg && <span className="lg"><i style={{ background: C.mint }} />Direct<i style={{ background: C.violet }} />Indirect</span>}{tools && <span className="tools">{tools}</span>}</h2>{children}{hint && <p className="hint">{hint}</p>}</div>
);

function Kpi({ id, sel, setSel, c, icon: I, label, v, sub }) {
  const on = sel === id;
  return (
    <button type="button" className={`kpi ${on ? 'on' : ''}`} style={{ '--c': c }} aria-pressed={on} onClick={() => setSel(on ? '' : id)}>
      <div className="ico"><I size={22} /></div><small>{label}</small><strong>{v}</strong><span>{sub}</span><ChevronDown className="chev" size={16} />
    </button>
  );
}

// Panel that opens under the KPI row: a chart on the left, a ranked list on the right.
function Detail({ d, dept, pickDept, close }) {
  const { list } = d, max = Math.max(...list.items.map((x) => Math.abs(x.v)), 1);
  const [foc, setFoc] = useState(''); // which list row is "explored"; any row can be clicked at any time, as often as you like
  const fo = foc && list.focus ? list.focus(foc) : null, view = fo || d.left, canClick = !!(list.pick || list.focus);
  const click = (name) => { if (list.pick) pickDept(name); else if (list.focus) setFoc(foc === name ? '' : name); };
  return (
    <section className="card detail" style={{ '--c': d.color }}>
      <div className="d-head">
        <div><h2>{d.title}</h2><p>{d.sub}</p></div>
        {d.action && <button type="button" className="d-act" onClick={d.action.go}>{d.action.label}<ArrowRight size={15} /></button>}
        <button type="button" className="d-x" aria-label="Close" onClick={close}><X size={18} /></button>
      </div>
      <div className={`d-body ${view ? '' : 'one'}`}>
        {view && <div className="d-chart"><h3>{view.t}{fo && <button type="button" className="d-back" onClick={() => setFoc('')}><X size={12} />Show overall</button>}</h3><Chart key={d.title + dept + foc} options={view.o} /></div>}
        <div className="d-list"><h3>{list.t}</h3>
          <ol>{list.items.length ? list.items.map((x) => (
            <li key={x.name} className={`${canClick ? 'pick' : ''} ${(list.pick ? dept === x.name : foc === x.name) ? 'sel' : ''}`} role={canClick ? 'button' : undefined} tabIndex={canClick ? 0 : undefined}
              onClick={() => click(x.name)} onKeyDown={(e) => { if (canClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); click(x.name); } }}>
              <span className="r-top"><span>{x.name}</span><b style={{ color: list.signed && x.v < 0 ? C.coral : undefined }}>{x.label}</b></span>
              <em><i style={{ width: `${(Math.abs(x.v) / max) * 100}%`, background: list.signed && x.v < 0 ? C.coral : undefined }} /></em>
              {x.sub && <small>{x.sub}</small>}
            </li>)) : <li className="none">No data</li>}</ol></div>
      </div>
    </section>
  );
}

// Side panel next to the Department Map: previews whatever block you hover, otherwise the selected department, otherwise the company.
function Spotlight({ name, selected, depts, rows, all, snap, hasDates, attMap, pick }) {
  const d = name ? depts.find((x) => x.name === name) : null, t = d || { total: all.total, direct: all.direct, indirect: all.indirect };
  const cats = useMemo(() => byCategory(rows, name, snap).slice(0, 6), [rows, name]);
  const tr = useMemo(() => (hasDates ? headcountTrend(name ? rows.filter((r) => r.dept === name) : rows, snap, 12) : null), [rows, name]);
  const mom = tr && tr.length > 1 && tr.at(-2).total ? ((tr.at(-1).total - tr.at(-2).total) / tr.at(-2).total) * 100 : null;
  const sh = t.total ? (t.direct / t.total) * 100 : 0, cm = Math.max(...cats.map((c) => c.total), 1), rank = d ? depts.findIndex((x) => x.name === name) + 1 : 0;
  return (
    <div className="spot" style={{ '--c': C.mint }}>
      <div className="sp-h"><small>{name ? (selected === name ? 'Selected department' : 'Previewing') : 'Whole company'}</small>
        <h3>{name || 'All departments'}</h3>{rank > 0 && <em className="rk">#{rank} of {depts.length} by size</em>}</div>
      <div className="sp-n"><strong>{fmt(t.total)}</strong><span>active{name ? ` · ${((t.total / all.total) * 100).toFixed(1)}% of company` : ''}</span>
        {mom !== null && <em className={`delta ${Math.abs(mom) < 0.05 ? 'flat' : mom >= 0 ? 'up' : 'dn'}`}>{Math.abs(mom) < 0.05 ? '●' : mom >= 0 ? '▲' : '▼'} {Math.abs(mom).toFixed(1)}%<i>MoM</i></em>}</div>
      <div className="sp-split"><div className="bar"><i style={{ width: `${sh}%`, background: C.mint }} /><i style={{ width: `${100 - sh}%`, background: C.violet }} /></div>
        <div className="lbl"><span><i style={{ background: C.mint }} />Direct <b>{fmt(t.direct)}</b> · {sh.toFixed(0)}%</span><span><i style={{ background: C.violet }} />Indirect <b>{fmt(t.indirect)}</b></span></div></div>
      {tr && <div className="sp-spark"><Spark data={tr.map((m) => m.total)} color={C.sky} /><small>12-month headcount</small></div>}
      <h4>Top categories</h4>
      <ol className="sp-cats">{cats.map((c) => (<li key={c.name}><span>{c.name}</span><em><i style={{ width: `${(c.total / cm) * 100}%` }} /></em><b>{fmt(c.total)}</b></li>))}</ol>
      {name && attMap[name] !== undefined && <div className="sp-att">12M attrition <b style={{ color: attMap[name] > 20 ? C.coral : attMap[name] > 12 ? C.amber : C.mint }}>{attMap[name].toFixed(1)}%</b></div>}
      {name && <button type="button" className={`d-act sp-btn ${selected === name ? 'on' : ''}`} onClick={() => pick(name)}>{selected === name ? <>Clear filter<X size={14} /></> : <>Filter dashboard to {name}<ArrowRight size={14} /></>}</button>}
      {!name && <p className="hint" style={{ textAlign: 'left' }}>Hover a block to preview a department, click to filter the whole dashboard.</p>}
    </div>);
}

// Custom dropdown (replaces the native <select>) so it always opens, closes and styles the same way.
function DeptSelect({ value, depts, onChange }) {
  const [open, setOpen] = useState(false), ref = useRef();
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const pick = (v) => { onChange(v); setOpen(false); };
  const key = (v) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(v); } };
  return (
    <div className="dd" ref={ref}>
      <button type="button" className={`pill ${value ? 'active' : ''}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Layers size={16} /><span className="dd-v">{value || 'All Departments'}</span><ChevronDown size={14} className={open ? 'flip' : ''} />
      </button>
      {open && (
        <ul className="menu" role="listbox">
          <li role="option" tabIndex={0} aria-selected={!value} className={!value ? 'on' : ''} onClick={() => pick('')} onKeyDown={key('')}>All Departments</li>
          {depts.map((d) => (
            <li key={d.name} role="option" tabIndex={0} aria-selected={value === d.name} className={value === d.name ? 'on' : ''} onClick={() => pick(d.name)} onKeyDown={key(d.name)}>
              {d.name}<b>{fmt(d.total)}</b></li>))}
        </ul>)}
    </div>
  );
}

/* ---------- Manpower-only building blocks ---------- */
const AVG_LABEL = { 3: '3-day', 7: '7-day', 30: '30-day', 180: '6-month' };
const RANGES = [{ v: 6, l: '6M' }, { v: 12, l: '12M' }, { v: 24, l: '24M' }];
const METRICS = [{ v: 'total', l: 'Total' }, { v: 'direct', l: 'Direct' }, { v: 'indirect', l: 'Indirect' }];
const Seg = ({ v, set, opts }) => (
  <div className="tgl" role="group">{opts.map((o) => <button key={o.v} type="button" className={v === o.v ? 'on' : ''} aria-pressed={v === o.v} onClick={() => set(o.v)}>{o.l}</button>)}</div>);

function useCountUp(target) {
  const [x, setX] = useState(target), prev = useRef(target);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setX(target); prev.current = target; return; }
    const a = prev.current, t0 = performance.now(); let id;
    const step = (t) => { const p = Math.min(1, (t - t0) / 700); setX(a + (target - a) * (1 - (1 - p) ** 3)); if (p < 1) id = requestAnimationFrame(step); else prev.current = target; };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target]);
  return x;
}

function Spark({ data, color }) {
  if (!data || data.length < 2) return null;
  const w = 120, h = 36, mn = Math.min(...data), r = Math.max(...data) - mn || 1;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * w, h - 4 - ((d - mn) / r) * (h - 10)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '), id = `sp${color.replace('#', '')}`;
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>);
}

// KPI card with animated number, month-on-month change and a 12-month sparkline (click still opens the drill-down)
function StatKpi({ id, sel, setSel, c, icon: I, label, v, sub, spark, delta }) {
  const on = sel === id, num = typeof v === 'number', shown = useCountUp(num ? v : 0);
  return (
    <button type="button" className={`kpi stat ${on ? 'on' : ''}`} style={{ '--c': c }} aria-pressed={on} onClick={() => setSel(on ? '' : id)}>
      <div className="ico"><I size={22} /></div><small>{label}</small><strong>{num ? fmt(shown) : v}</strong>
      <span>{sub}</span>{delta && (() => { const f = Math.abs(delta.v) < 0.05; return <em className={`delta ${f ? 'flat' : delta.v >= 0 ? 'up' : 'dn'}`} title="Change vs last month-end">{f ? '●' : delta.v >= 0 ? '▲' : '▼'} {Math.abs(delta.v).toFixed(1)}%<i>MoM</i></em>; })()}
      <Spark data={spark} color={c} /><ChevronDown className="chev" size={16} />
    </button>);
}

/* ---------- Popups ---------- */
function Modal({ children, onClose }) {
  useEffect(() => { if (!onClose) return; const esc = (e) => { if (e.key === 'Escape') onClose(); }; document.addEventListener('keydown', esc); return () => document.removeEventListener('keydown', esc); }, [onClose]);
  return createPortal(<div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}><div className="modal" role="dialog" aria-modal="true">{children}</div></div>, document.body); // portal = always on top of the page
}

// Shown when Absenteeism is opened: pick the From / To dates (or a quick preset). Everything on the page then uses that timeline.
function TimelineModal({ bounds, value, onApply, onClose }) {
  const pad = (n) => String(n).padStart(2, '0'), iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, parse = (t) => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); };
  const back = (n) => new Date(Math.max(+bounds.from, +bounds.to - (n - 1) * DAY)), months = (n) => new Date(Math.max(+bounds.from, +new Date(bounds.to.getFullYear(), bounds.to.getMonth() - n, bounds.to.getDate() + 1)));
  const [f, setF] = useState(iso(value?.from ?? back(30))), [t, setT] = useState(iso(value?.to ?? bounds.to));
  const bad = !f || !t ? 'Choose both dates.' : parse(f) > parse(t) ? 'The start date must be on or before the end date.' : parse(t) < bounds.from || parse(f) > bounds.to ? 'No data in these dates.' : '';
  const preset = (a, b) => { setF(iso(a)); setT(iso(b)); };
  const days = !bad ? Math.round((Math.min(+parse(t), +bounds.to) - Math.max(+parse(f), +bounds.from)) / DAY) + 1 : 0;
  return (
    <Modal onClose={onClose}>
      <h3>Select the timeline</h3>
      <p>Choose the dates for the absenteeism report. Data is available from <b>{fd(bounds.from)}</b> to <b>{fd(bounds.to)}</b>.</p>
      <div className="m-dates"><label>From<input type="date" value={f} min={iso(bounds.from)} max={iso(bounds.to)} onChange={(e) => setF(e.target.value)} /></label>
        <label>To<input type="date" value={t} min={iso(bounds.from)} max={iso(bounds.to)} onChange={(e) => setT(e.target.value)} /></label></div>
      <div className="m-presets">{[['Last 7 days', back(7)], ['Last 30 days', back(30)], ['Last 3 months', months(3)], ['Last 6 months', months(6)], ['All data', bounds.from]].map(([l, a]) => (
        <button key={l} type="button" onClick={() => preset(a, bounds.to)}>{l}</button>))}</div>
      {bad ? <p className="m-err">{bad}</p> : <p className="m-ok">{days} day{days === 1 ? '' : 's'} selected</p>}
      <div className="m-act">{onClose && <button type="button" className="d-act" onClick={onClose}>Cancel</button>}
        <button type="button" className="pill solid" disabled={!!bad} onClick={() => onApply({ from: parse(f), to: parse(t) })}>Show report</button></div>
    </Modal>);
}

// Always-visible timeline control on the Absenteeism page: change either date (or tap a preset) and the whole report updates at once.
const isoD = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseD = (t) => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); };
function TimelineBar({ bounds, value, info, onApply }) {
  const [f, setF] = useState(isoD(value.from)), [t, setT] = useState(isoD(value.to));
  useEffect(() => { setF(isoD(value.from)); setT(isoD(value.to)); }, [+value.from, +value.to]);
  const back = (n) => new Date(Math.max(+bounds.from, +bounds.to - (n - 1) * DAY)), months = (n) => new Date(Math.max(+bounds.from, +new Date(bounds.to.getFullYear(), bounds.to.getMonth() - n, bounds.to.getDate() + 1)));
  const ok = (a, b) => a && b && parseD(a) <= parseD(b) && parseD(b) >= bounds.from && parseD(a) <= bounds.to;
  const change = (nf, nt) => { setF(nf); setT(nt); if (ok(nf, nt)) onApply({ from: parseD(nf), to: parseD(nt) }); };
  const quick = (a) => change(isoD(a), isoD(bounds.to));
  return (
    <div className="tlbar">
      <label>From<input type="date" value={f} min={isoD(bounds.from)} max={isoD(bounds.to)} onChange={(e) => change(e.target.value, t)} /></label>
      <label>To<input type="date" value={t} min={isoD(bounds.from)} max={isoD(bounds.to)} onChange={(e) => change(f, e.target.value)} /></label>
      <div className="presets">{[['7 days', back(7)], ['30 days', back(30)], ['3 months', months(3)], ['6 months', months(6)], ['All', bounds.from]].map(([l, a]) => (<button key={l} type="button" onClick={() => quick(a)}>{l}</button>))}</div>
      <span className={ok(f, t) ? 'info' : 'info bad'}>{ok(f, t) ? info : 'Start date must be on or before the end date'}</span>
    </div>);
}
