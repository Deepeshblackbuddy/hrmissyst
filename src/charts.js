export const C = { mint: '#2de2b0', violet: '#9b7bff', amber: '#ffc857', coral: '#ff6b6b', sky: '#4cc9f0', txt: '#e9eef5', mute: '#8b97a8', grid: 'rgba(255,255,255,.07)' };
const fmt = (n) => n.toLocaleString('en-IN');
const axis = { labels: { style: { color: C.mute, fontSize: '11px' } }, gridLineColor: C.grid, title: { text: undefined } };
const cat = (c) => ({ categories: c, lineColor: 'rgba(255,255,255,.12)', tickLength: 0, labels: { style: { color: C.txt, fontSize: '11px' } } });
// Zoomed y-axis for line/area charts: starts just below the data so month-to-month movement is visible.
// Bars/columns always stay zero-based (a truncated bar is misleading) - only lines and areas use this.
export const zoomMin = (vals, pad = 0.4) => {
  const v = vals.filter((x) => Number.isFinite(x)); if (!v.length) return 0;
  const mn = Math.min(...v), mx = Math.max(...v), r = Math.max(mx - mn, mx * 0.02, 1), mag = 10 ** Math.floor(Math.log10(r)), step = Math.max(mag / 2, 0.5);
  return Math.max(0, Math.floor((mn - r * pad) / step) * step);
};
const note = (txt, top = 6) => (txt ? { text: txt, align: 'left', verticalAlign: 'top', floating: true, x: 4, y: top, style: { color: '#8b97a8', fontSize: '10.5px' } } : { text: undefined });
const zn = (m, what = '') => (m > 0 ? `${what}Y-axis zoomed · starts at ${fmt(m)}` : '');
const PAL = [C.mint, C.sky, '#5a8dff', C.violet, '#d36bf0', '#ff6bb0', C.coral, '#ff9a5a', C.amber, '#c8e65a'];

export const donutOptions = ({ direct, indirect, total }) => ({
  chart: { height: 240, spacing: [0, 0, 0, 0] },
  title: { useHTML: true, align: 'center', verticalAlign: 'middle', y: 6,
    text: `<div style="text-align:center;color:${C.txt}"><b style="font-size:26px">${fmt(total)}</b><br><span style="font-size:12px;color:${C.mute}">Active</span></div>` },
  tooltip: { pointFormat: '<b>{point.y:,.0f}</b> ({point.percentage:.1f}%)' },
  plotOptions: { pie: { innerSize: '68%', borderWidth: 0, size: '94%', borderRadius: 8, dataLabels: { enabled: true, distance: -26, format: '{point.percentage:.0f}%', style: { color: '#06281f', fontSize: '13px', fontWeight: '700', textOutline: 'none' } } } },
  series: [{ type: 'pie', name: 'Workforce', data: [{ name: 'Direct', y: direct, color: C.mint }, { name: 'Indirect', y: indirect, color: C.violet }] }],
});

export const gaugeOptions = (rate) => ({
  chart: { height: 190, spacing: [0, 0, 0, 0] },
  title: { useHTML: true, align: 'center', verticalAlign: 'middle', y: 34,
    text: `<div style="text-align:center;color:${C.txt}"><b style="font-size:30px">${rate.toFixed(1)}%</b><br><span style="font-size:12px;color:${C.mute}">12M attrition</span></div>` },
  tooltip: { enabled: false },
  plotOptions: { pie: { startAngle: -100, endAngle: 100, innerSize: '74%', center: ['50%', '72%'], size: '150%', borderWidth: 0, borderRadius: 8, dataLabels: { enabled: false } } },
  series: [{ type: 'pie', data: [{ name: 'Attrition', y: Math.min(rate, 40), color: rate > 20 ? C.coral : rate > 12 ? C.amber : C.mint }, { name: 'Retained', y: Math.max(40 - rate, 0), color: 'rgba(255,255,255,.08)' }] }],
});

export const categoryOptions = (cs) => ({
  chart: { type: 'bar', height: Math.max(300, cs.length * 26 + 50), spacing: [4, 24, 8, 0] }, legend: { enabled: false },
  xAxis: { ...cat(cs.map((c) => c.name)), reversed: true }, yAxis: { ...axis, min: 0 },
  plotOptions: { bar: { colorByPoint: true, colors: PAL, borderWidth: 0, borderRadius: 4, pointPadding: 0.14, groupPadding: 0.04,
    dataLabels: { enabled: true, format: '{y:,.0f}', style: { color: C.txt, fontSize: '11px', fontWeight: '500', textOutline: 'none' } } } },
  tooltip: { pointFormat: 'Headcount: <b>{point.y:,.0f}</b>' }, series: [{ name: 'Headcount', data: cs.map((c) => c.v) }],
});

export const deptOptions = (depts, sel, onSelect) => {
  const dim = (d, c) => (sel && sel !== d.name ? c + '40' : c);
  return { chart: { type: 'column', height: 290, spacing: [18, 8, 4, 0] }, legend: { enabled: false },
    xAxis: cat(depts.map((d) => d.name)),
    yAxis: { ...axis, min: 0, stackLabels: { enabled: true, format: '{total:,.0f}', style: { color: C.txt, fontWeight: '600', textOutline: 'none' } } },
    plotOptions: { column: { stacking: 'normal', borderWidth: 0, borderRadius: 4, pointPadding: 0.1, cursor: 'pointer',
      point: { events: { click() { onSelect(this.category === sel ? '' : this.category); } } } } },
    tooltip: { shared: true, headerFormat: '<b>{point.key}</b><br/>' },
    series: [{ name: 'Indirect', color: C.violet, data: depts.map((d) => ({ y: d.indirect, color: dim(d, C.violet) })) },
             { name: 'Direct', color: C.mint, data: depts.map((d) => ({ y: d.direct, color: dim(d, C.mint) })) }] };
};

export const trendOptions = (months) => ({
  chart: { height: 320, spacing: [16, 8, 4, 0] }, legend: { itemStyle: { color: C.mute, fontWeight: '500' }, itemHoverStyle: { color: C.txt } },
  xAxis: cat(months.map((m) => m.label)),
  yAxis: [{ ...axis, min: 0 }, { ...axis, opposite: true, gridLineWidth: 0, min: 0, labels: { format: '{value}%', style: { color: C.amber, fontSize: '11px' } } }],
  tooltip: { shared: true }, plotOptions: { column: { borderWidth: 0, borderRadius: 4, pointPadding: 0.08, groupPadding: 0.12 } },
  series: [{ type: 'column', name: 'Joiners', color: C.mint, data: months.map((m) => m.joins) },
           { type: 'column', name: 'Exits', color: C.coral, data: months.map((m) => m.exits) },
           { type: 'spline', name: 'Attrition %', yAxis: 1, color: C.amber, lineWidth: 3, marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: C.amber },
             data: months.map((m) => +m.rate.toFixed(2)), tooltip: { valueSuffix: '%' } }],
});

export const tenureOptions = (labels, vals) => ({
  chart: { type: 'column', height: 250, spacing: [16, 8, 4, 0] }, legend: { enabled: false }, xAxis: cat(labels), yAxis: { ...axis, min: 0 },
  plotOptions: { column: { colorByPoint: true, colors: [C.coral, '#ff8a5a', C.amber, C.sky, C.violet], borderWidth: 0, borderRadius: 6, dataLabels: { enabled: true, style: { color: C.txt, textOutline: 'none' } } } },
  tooltip: { pointFormat: 'Exits: <b>{point.y}</b>' }, series: [{ name: 'Exits', data: vals }],
});

export const deptAttrOptions = (stats, sel, onSelect) => ({
  chart: { type: 'bar', height: 300, spacing: [4, 28, 8, 0] }, legend: { enabled: false },
  xAxis: { ...cat(stats.map((s) => s.name)), reversed: true }, yAxis: { ...axis, min: 0, labels: { format: '{value}%', style: { color: C.mute, fontSize: '11px' } } },
  plotOptions: { bar: { borderWidth: 0, borderRadius: 4, pointPadding: 0.16, cursor: 'pointer', dataLabels: { enabled: true, format: '{y:.1f}%', style: { color: C.txt, fontSize: '11px', textOutline: 'none' } },
    point: { events: { click() { onSelect(this.category === sel ? '' : this.category); } } } } },
  tooltip: { pointFormat: 'Attrition: <b>{point.y:.1f}%</b>' },
  series: [{ name: 'Attrition', data: stats.map((s) => ({ y: +s.rate.toFixed(2), color: (sel && sel !== s.name ? '#ff6b6b40' : s.rate > 20 ? C.coral : s.rate > 12 ? C.amber : C.mint) })) }],
});

// ---- Direct vs Indirect headcount trend (two axes so both lines stay readable) ----
export const mixTrendOptions = (t) => ({
  chart: { height: 290, spacing: [16, 8, 4, 0] }, legend: { itemStyle: { color: C.mute, fontWeight: '500' }, itemHoverStyle: { color: C.txt } },
  xAxis: cat(t.map((m) => m.label)),
  yAxis: [{ ...axis, min: zoomMin(t.map((m) => m.direct)), labels: { style: { color: C.mint, fontSize: '11px' } } },
          { ...axis, opposite: true, gridLineWidth: 0, min: zoomMin(t.map((m) => m.indirect)), labels: { style: { color: C.violet, fontSize: '11px' } } }],
  tooltip: { shared: true, formatter() {
    const d = this.points.find((p) => p.series.name === 'Direct')?.y ?? 0, i = this.points.find((p) => p.series.name === 'Indirect')?.y ?? 0, tot = d + i;
    return `<b>${this.x}</b><br/><span style="color:${C.mint}">●</span> Direct: <b>${fmt(d)}</b><br/><span style="color:${C.violet}">●</span> Indirect: <b>${fmt(i)}</b><br/>Total: <b>${fmt(tot)}</b> · Direct share <b>${tot ? ((d / tot) * 100).toFixed(1) : 0}%</b>`;
  } },
  series: [{ type: 'areaspline', name: 'Direct', yAxis: 0, color: C.mint, lineWidth: 3, threshold: null, data: t.map((m) => m.direct),
             fillColor: { linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, C.mint + '40'], [1, C.mint + '05']] },
             marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: C.mint } },
           { type: 'spline', name: 'Indirect', yAxis: 1, color: C.violet, lineWidth: 3, data: t.map((m) => m.indirect),
             marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: C.violet } }],
});

// ---- Generic charts used by the KPI drill-down panel ----
export const lineOptions = ({ labels, name, data, color, suffix = '', dec = 0 }) => ({
  chart: { height: 290, spacing: [26, 12, 4, 0] }, legend: { enabled: false }, xAxis: { ...cat(labels), crosshair: cross },
  subtitle: note(zn(zoomMin(data), ''), 4),
  yAxis: { ...axis, min: zoomMin(data), endOnTick: false, labels: { format: `{value}${suffix}`, style: { color: C.mute, fontSize: '11px' } } },
  tooltip: { headerFormat: '<b>{point.key}</b><br/>', pointFormat: `${name}: <b>{point.y:,.${dec}f}</b>${suffix}` },
  series: [{ type: 'areaspline', name, data, color, lineWidth: 3, threshold: null,
    fillColor: { linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, color + '45'], [1, color + '05']] },
    marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: color } }],
});

export const columnOptions = ({ labels, name, data, color, negativeColor }) => ({
  chart: { type: 'column', height: 280, spacing: [16, 12, 4, 0] }, legend: { enabled: false }, xAxis: cat(labels), yAxis: { ...axis },
  plotOptions: { column: { borderWidth: 0, borderRadius: 4, pointPadding: 0.08, groupPadding: 0.1,
    dataLabels: { enabled: true, style: { color: C.txt, fontSize: '10px', fontWeight: '500', textOutline: 'none' } } } },
  tooltip: { headerFormat: '<b>{point.key}</b><br/>', pointFormat: `${name}: <b>{point.y:,.0f}</b>` },
  series: [{ name, data, color, negativeColor: negativeColor || color }],
});

export const stackedBarOptions = (items) => ({
  chart: { type: 'bar', height: Math.max(260, items.length * 30 + 70), spacing: [4, 28, 8, 0] },
  legend: { itemStyle: { color: C.mute, fontWeight: '500' }, itemHoverStyle: { color: C.txt } },
  xAxis: { ...cat(items.map((d) => d.name)), reversed: true },
  yAxis: { ...axis, min: 0, stackLabels: { enabled: true, format: '{total:,.0f}', style: { color: C.txt, fontSize: '11px', fontWeight: '600', textOutline: 'none' } } },
  plotOptions: { bar: { stacking: 'normal', borderWidth: 0, borderRadius: 3, pointPadding: 0.14, groupPadding: 0.04 } },
  tooltip: { shared: true, headerFormat: '<b>{point.key}</b><br/>' },
  series: [{ name: 'Indirect', color: C.violet, data: items.map((d) => d.indirect) }, { name: 'Direct', color: C.mint, data: items.map((d) => d.direct) }],
});

// ================= Manpower page: interactive charts =================
const exp = () => ({
  exporting: { enabled: true, filename: 'hr-mis-chart', chartOptions: { chart: { backgroundColor: '#0e141c' } },
    buttons: { contextButton: { x: 0, y: -26, menuItems: ['viewFullscreen', 'separator', 'downloadPNG', 'downloadJPEG', 'downloadCSV'], symbolStroke: C.mute,
      theme: { fill: 'transparent', states: { hover: { fill: 'rgba(255,255,255,.08)' }, select: { fill: 'rgba(255,255,255,.08)' } } } } } },
  navigation: { menuStyle: { background: '#111923', border: '1px solid rgba(255,255,255,.1)', borderRadius: '10px', padding: '6px' },
    menuItemStyle: { color: C.txt, fontSize: '12px', padding: '6px 14px' }, menuItemHoverStyle: { background: 'rgba(45,226,176,.16)', color: C.txt } },
});
const cross = { width: 1, color: 'rgba(255,255,255,.3)', dashStyle: 'Dash' };
const legendS = { itemStyle: { color: C.mute, fontWeight: '500' }, itemHoverStyle: { color: C.txt } };
const grad = (c1, c2) => ({ linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, c1], [1, c2]] });
const dotS = (c) => `<span style="color:${c}">●</span>`;
const arrow = (v, p) => (p ? ` <span style="color:${v >= p ? C.mint : C.coral}">${v >= p ? '▲' : '▼'} ${Math.abs(((v - p) / p) * 100).toFixed(1)}%</span>` : '');

const MET = { total: ['Total headcount', C.mint], direct: ['Direct', C.sky], indirect: ['Indirect', C.violet] };
const joinsOf = (m, k) => (k === 'total' ? m.joins : k === 'direct' ? m.joinsD : m.joins - m.joinsD);
const exitsOf = (m, k) => (k === 'total' ? m.exits : k === 'direct' ? m.exitsD : m.exits - m.exitsD);

// Month-end headcount line + net-change bars (joiners minus leavers)
export const headcountOptions = (t, k = 'total') => {
  const [name, col] = MET[k], nets = t.map((m) => joinsOf(m, k) - exitsOf(m, k)), hi = Math.max(1, ...nets), lo = Math.min(0, ...nets), zmin = zoomMin(t.map((m) => m[k]));
  return { ...exp(), chart: { height: 340, spacing: [32, 10, 6, 0] }, legend: legendS, subtitle: note(zn(zmin), 6),
    xAxis: { ...cat(t.map((m) => m.label)), crosshair: cross },
    yAxis: [{ ...axis, min: zmin, endOnTick: false }, { ...axis, opposite: true, gridLineWidth: 0, min: lo < 0 ? lo * 1.6 : 0, max: hi * 4, labels: { enabled: false } }],
    plotOptions: { series: { animation: { duration: 800 } } },
    tooltip: { shared: true, useHTML: true, formatter() {
      const i = this.points[0].point.index, m = t[i], v = m[k], n = joinsOf(m, k) - exitsOf(m, k);
      return `<b>${m.label}${m.partial ? ' · to date' : ''}</b><br/>${dotS(col)} ${name}: <b>${fmt(v)}</b>${arrow(v, t[i - 1]?.[k])}<br/>Joined <b>${joinsOf(m, k)}</b> · Left <b>${exitsOf(m, k)}</b> · Net <b>${n > 0 ? '+' : ''}${n}</b>`;
    } },
    series: [{ type: 'areaspline', name, color: col, lineWidth: 3, threshold: null, zIndex: 2, data: t.map((m) => m[k]),
      fillColor: grad(col + '55', col + '05'), marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: col } },
      { type: 'column', name: 'Net change', yAxis: 1, zIndex: 1, data: nets, color: 'rgba(255,200,87,.6)', negativeColor: 'rgba(255,107,107,.65)', borderWidth: 0, borderRadius: 3, pointPadding: 0.28 }] };
};

// Direct vs Indirect trend: two zoomed lines, each on its own colour-coded axis, so small month-to-month moves are visible.
export const mixStackOptions = (t) => {
  const D = t.map((m) => m.direct), I = t.map((m) => m.indirect), dm = zoomMin(D), im = zoomMin(I), last = t.length - 1;
  const sh = t.map((m) => (m.total ? +((m.direct / m.total) * 100).toFixed(1) : 0));
  const ends = (c) => ({ enabled: true, formatter() { return this.point.index === 0 || this.point.index === last ? fmt(this.y) : null; }, style: { color: c, fontSize: '11px', fontWeight: '600', textOutline: 'none' }, y: -10 });
  return { ...exp(), chart: { height: 340, spacing: [34, 10, 6, 0] }, legend: legendS,
    subtitle: note(`Both axes zoomed · Direct starts at ${fmt(dm)} · Indirect starts at ${fmt(im)}`, 6),
    xAxis: { ...cat(t.map((m) => m.label)), crosshair: cross },
    yAxis: [{ ...axis, min: dm, endOnTick: false, labels: { style: { color: C.mint, fontSize: '11px' }, formatter() { return fmt(this.value); } } },
            { ...axis, opposite: true, gridLineWidth: 0, min: im, endOnTick: false, labels: { style: { color: C.violet, fontSize: '11px' }, formatter() { return fmt(this.value); } } }],
    plotOptions: { series: { animation: { duration: 800 } } },
    tooltip: { shared: true, useHTML: true, formatter() {
      const i = this.points[0].point.index, m = t[i];
      return `<b>${m.label}${m.partial ? ' · to date' : ''}</b><br/>${dotS(C.mint)} Direct: <b>${fmt(m.direct)}</b>${arrow(m.direct, t[i - 1]?.direct)}<br/>${dotS(C.violet)} Indirect: <b>${fmt(m.indirect)}</b>${arrow(m.indirect, t[i - 1]?.indirect)}<br/>Total <b>${fmt(m.total)}</b> · Direct share <b>${sh[i]}%</b>`;
    } },
    series: [{ type: 'areaspline', name: 'Direct (left axis)', yAxis: 0, color: C.mint, lineWidth: 3, threshold: null, data: D, fillColor: grad(C.mint + '40', C.mint + '04'), dataLabels: ends(C.mint),
        marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: C.mint } },
      { type: 'spline', name: 'Indirect (right axis)', yAxis: 1, color: C.violet, lineWidth: 3, data: I, dataLabels: ends(C.violet),
        marker: { radius: 4, fillColor: '#0b1016', lineWidth: 2, lineColor: C.violet } }] };
};

// Donut slices act as a Direct / Indirect filter
export const mixOptions = (k, sel, onPick) => {
  const o = donutOptions(k);
  o.plotOptions = { pie: { ...o.plotOptions.pie, cursor: 'pointer', states: { hover: { halo: { size: 10, opacity: 0.2 } } },
    point: { events: { click() { onPick(this.name === sel ? '' : this.name); } } } } };
  o.series[0].data = o.series[0].data.map((d) => ({ ...d, opacity: sel && sel !== d.name ? 0.3 : 1 }));
  return o;
};

// Category bars act as a category filter
export const categoryPro = (cs, sel, onPick) => {
  const o = categoryOptions(cs);
  o.plotOptions.bar = { ...o.plotOptions.bar, cursor: 'pointer', point: { events: { click() { onPick(this.category === sel ? '' : this.category); } } } };
  o.series = [{ name: 'Headcount', data: cs.map((c) => ({ y: c.v, opacity: sel && sel !== c.name ? 0.3 : 1 })) }];
  o.tooltip = { pointFormat: 'Headcount: <b>{point.y:,.0f}</b><br/><span style="color:#8b97a8">Click to filter</span>' };
  return o;
};

const lerp = (A, B, t) => `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * t)).join(',')})`;
export const MAP_MODES = { mix: 'Direct share', size: 'Headcount', attr: 'Attrition' };

// Department treemap: area = headcount, colour = chosen metric. Hover previews a block in the spotlight, click filters the dashboard.
export const mapOptions = (depts, sel, onPick, onHover, mode = 'mix', att = {}) => {
  const val = (d) => (mode === 'mix' ? (d.total ? d.direct / d.total : 0) : mode === 'size' ? d.total : att[d.name] ?? 0);
  const vs = depts.map(val), lo = Math.min(...vs), span = Math.max(...vs) - lo || 1;
  const col = (v) => { const t = (v - lo) / span; return mode === 'mix' ? lerp([155, 123, 255], [45, 226, 176], t) : mode === 'size' ? lerp([40, 90, 150], [76, 201, 240], t) : lerp([45, 226, 176], [255, 107, 107], t); };
  return { ...exp(), chart: { height: 360, spacing: [30, 4, 4, 4] }, legend: { enabled: false },
    tooltip: { useHTML: true, formatter() { const d = this.point.custom; return `<b>${d.name}</b><br/>Headcount <b>${fmt(d.total)}</b><br/>${dotS(C.mint)} Direct ${fmt(d.direct)} · ${dotS(C.violet)} Indirect ${fmt(d.indirect)}<br/>Direct share <b>${(d.share * 100).toFixed(1)}%</b>${mode === 'attr' ? `<br/>Attrition <b>${(att[d.name] ?? 0).toFixed(1)}%</b>` : ''}<br/><span style="color:#8b97a8">Click to filter the dashboard</span>`; } },
    plotOptions: { treemap: { layoutAlgorithm: 'squarified', borderWidth: 3, borderColor: '#0a1118', borderRadius: 10, cursor: 'pointer', animation: { duration: 700 },
      states: { hover: { brightness: 0.12, borderColor: '#ffffff', borderWidth: 3 }, inactive: { opacity: 1 } },
      dataLabels: { enabled: true, useHTML: false, allowOverlap: false, format: '<b>{point.name}</b><br/>{point.value:,.0f}', style: { color: '#04110d', fontSize: '12px', fontWeight: '600', textOutline: 'none' } } } },
    series: [{ type: 'treemap', point: { events: { click() { onPick(this.name === sel ? '' : this.name); }, mouseOver() { onHover?.(this.name); }, mouseOut() { onHover?.(''); } } },
      data: depts.map((d, i) => ({ name: d.name, value: d.total, color: col(vs[i]), opacity: sel && sel !== d.name ? 0.32 : 1,
        borderColor: sel === d.name ? '#ffffff' : '#0a1118', borderWidth: sel === d.name ? 4 : 3, custom: { ...d, share: d.total ? d.direct / d.total : 0 } })) }] };
};

// Active employees by years of service
export const serviceOptions = (b) => ({
  ...exp(), chart: { type: 'column', height: 330, spacing: [32, 8, 6, 0] }, legend: legendS, xAxis: cat(b.map((x) => x.name)),
  yAxis: { ...axis, min: 0, stackLabels: { enabled: true, format: '{total:,.0f}', style: { color: C.txt, fontWeight: '600', textOutline: 'none', fontSize: '11px' } } },
  plotOptions: { column: { stacking: 'normal', borderWidth: 0, borderRadius: 6, pointPadding: 0.1, groupPadding: 0.08, animation: { duration: 800 } } },
  tooltip: { shared: true, useHTML: true, formatter() { const x = b[this.points[0].point.index]; return `<b>${x.name}</b><br/>${dotS(C.mint)} Direct ${fmt(x.direct)}<br/>${dotS(C.violet)} Indirect ${fmt(x.indirect)}<br/>Total <b>${fmt(x.direct + x.indirect)}</b>`; } },
  series: [{ name: 'Indirect', color: grad(C.violet, '#6a4fd6'), data: b.map((x) => x.indirect) }, { name: 'Direct', color: grad(C.mint, '#17977a'), data: b.map((x) => x.direct) }],
});

// ================= Absenteeism page =================
export const ABS_TARGET = 4; // benchmark absenteeism % - change this one number to move every "target" line and colour band
const absCol = (r) => (r <= ABS_TARGET ? C.mint : r <= ABS_TARGET * 1.5 ? C.amber : C.coral);
const targetLine = { value: ABS_TARGET, color: C.amber, width: 1.5, dashStyle: 'Dash', zIndex: 4, label: { text: `Target ${ABS_TARGET}%`, align: 'right', x: -4, y: -5, style: { color: C.amber, fontSize: '10.5px' } } };
const pctAxis = { ...axis, min: 0, labels: { format: '{value}%', style: { color: C.mute, fontSize: '11px' } } };

// Round, readable y-axis that starts just below the data (e.g. 2% instead of 0%) so the variation is visible.
const niceAxis = (vals) => { const lo = Math.min(...vals), hi = Math.max(...vals), r = Math.max(hi - lo, 0.5), step = [0.25, 0.5, 1, 2, 5, 10].find((x) => r / x <= 6) || 10;
  return { min: Math.max(0, Math.floor((lo - r * 0.12) / step) * step), max: Math.ceil((hi + r * 0.1) / step) * step, step }; };

// Daily absenteeism %: a smooth curve on a real date axis, with the period average, the target, and the highest / lowest day labelled.
// n = 0: the daily curve only.  n = 3 / 7 / 30 / 180: the rolling N-day average becomes the bold curve over the WHOLE timeline
// (dotted at the start, while fewer than N days exist) and the daily values stay faint behind it.
export const absTrendOptions = (daily, n = 0) => {
  const avg = daily.map((d) => (n ? d.ma[n] : null)), vals = [...daily.map((d) => d.rate), ...avg.filter((v) => v != null)], ax = niceAxis(vals);
  const mean = daily.reduce((s, d) => s + d.rate, 0) / (daily.length || 1), nm = { 3: '3-day', 7: '7-day', 30: '30-day', 180: '6-month' }[n];
  const iMax = daily.reduce((b, d, i) => (d.rate > daily[b].rate ? i : b), 0), iMin = daily.reduce((b, d, i) => (d.rate < daily[b].rate ? i : b), 0), few = daily.length <= 31;
  const firstFull = n ? daily.find((d) => d.full[n]) : null;
  const tag = (up) => ({ enabled: true, y: up ? -12 : 20, format: '{y:.1f}%', style: { color: up ? C.coral : C.mint, fontSize: '11px', fontWeight: '700', textOutline: 'none' } });
  const pts = daily.map((d, i) => { const base = { x: +d.date, y: +d.rate.toFixed(2) };
    if (!n && daily.length > 3 && (i === iMax || i === iMin)) return { ...base, marker: { enabled: true, radius: 5, fillColor: i === iMax ? C.coral : C.mint, lineWidth: 2, lineColor: '#0b1016' }, dataLabels: tag(i === iMax) };
    return base; });
  const line = (v, col, text, align, dash) => ({ value: v, color: col, width: 1.4, dashStyle: dash, zIndex: 3, label: { text, align, x: align === 'left' ? 6 : -6, y: -6, style: { color: col, fontSize: '10.5px', fontWeight: '600' } } });
  const inAx = (v) => v >= ax.min && v <= ax.max;
  // few days: put an x-axis tick on every data day so each point has a matching date label
  const ticks = daily.length <= 16 ? { tickPositions: daily.map((d) => +d.date) } : { tickPixelInterval: 90 };
  return { ...exp(), time: { useUTC: false }, chart: { height: 380, spacing: [34, 14, 8, 4] }, legend: n ? legendS : { enabled: false },
    subtitle: note(ax.min > 0 ? `Y-axis starts at ${ax.min}% so the changes are easier to see` : '', 6),
    xAxis: { type: 'datetime', crosshair: cross, lineColor: 'rgba(255,255,255,.12)', tickLength: 4, tickColor: 'rgba(255,255,255,.18)', minPadding: 0.02, maxPadding: 0.02, ...ticks,
      labels: { format: daily.length > 120 ? '{value:%b %Y}' : '{value:%e %b}', style: { color: C.mute, fontSize: '11px' } } },
    yAxis: { ...axis, min: ax.min, max: ax.max, tickInterval: ax.step, startOnTick: false, endOnTick: false, title: { text: undefined }, labels: { format: '{value:.1f}%', style: { color: C.mute, fontSize: '11px' } },
      plotLines: [...(inAx(mean) ? [line(mean, '#8fa3bd', `Average ${mean.toFixed(1)}%`, 'left', 'ShortDot')] : []), ...(inAx(ABS_TARGET) ? [line(ABS_TARGET, C.amber, `Target ${ABS_TARGET}%`, 'right', 'Dash')] : [])] },
    plotOptions: { series: { animation: { duration: 700 }, states: { hover: { lineWidthPlus: 0 } } } },
    tooltip: { shared: true, useHTML: true, formatter() { const d = daily[this.points[0].point.index];
      return `<b>${d.date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</b><br/>${dotS(C.coral)} Absenteeism: <b>${d.rate.toFixed(2)}%</b> (${fmt(d.n)} people)${n ? `<br/>${dotS(C.amber)} ${nm} average: <b>${d.ma[n].toFixed(2)}%</b>${d.full[n] ? '' : ' <span style="color:#8b97a8">(fewer than ' + n + ' days so far)</span>'}` : ''}`; } },
    series: n ? [{ type: 'spline', name: 'Daily absenteeism %', color: 'rgba(255,107,107,.45)', lineWidth: 1.4, zIndex: 1, marker: { enabled: few, radius: 2.5 }, data: pts },
        { type: 'spline', name: `${nm} average`, color: C.amber, lineWidth: 3.5, zIndex: 4, marker: { enabled: false }, data: daily.map((d, i) => [+d.date, +avg[i].toFixed(2)]),
          zoneAxis: 'x', zones: firstFull ? [{ value: +firstFull.date, dashStyle: 'ShortDot' }, {}] : [{ dashStyle: 'ShortDot' }] }]
      : [{ type: 'areaspline', name: 'Daily absenteeism %', color: C.coral, lineWidth: 2.8, threshold: null, zIndex: 2, fillColor: grad(C.coral + '50', C.coral + '03'), marker: { enabled: few, radius: 3.5, fillColor: '#0b1016', lineWidth: 2, lineColor: C.coral }, data: pts }] };
};

// People absent per day (simple columns)
export const absCountOptions = (daily) => ({ ...exp(), chart: { type: 'column', height: 280, spacing: [32, 10, 6, 0] }, legend: { enabled: false },
  xAxis: { ...cat(daily.map((d) => d.label)), tickInterval: Math.max(1, Math.ceil(daily.length / 12)) }, yAxis: { ...axis, min: 0 },
  plotOptions: { column: { borderWidth: 0, borderRadius: 3, pointPadding: 0.05, groupPadding: 0.05, color: C.coral } },
  tooltip: { headerFormat: '<b>{point.key}</b><br/>', pointFormat: 'Absent: <b>{point.y:,.0f}</b> people' }, series: [{ name: 'Absent', data: daily.map((d) => d.n) }] });

// Which weekday is worst?
export const absWeekdayOptions = (wk) => { const mx = Math.max(...wk.map((w) => w.rate)); return { ...exp(), chart: { type: 'column', height: 300, spacing: [32, 8, 6, 0] }, legend: { enabled: false },
  xAxis: cat(wk.map((w) => w.name)), yAxis: { ...pctAxis, plotLines: [targetLine] },
  plotOptions: { column: { borderWidth: 0, borderRadius: 6, pointPadding: 0.08, groupPadding: 0.06, animation: { duration: 800 }, dataLabels: { enabled: true, format: '{y:.1f}%', style: { color: C.txt, fontSize: '11px', fontWeight: '600', textOutline: 'none' } } } },
  tooltip: { pointFormat: 'Average absenteeism: <b>{point.y:.2f}%</b>' },
  series: [{ name: 'Absenteeism', data: wk.map((w) => ({ y: +w.rate.toFixed(2), color: w.rate === mx ? C.coral : C.sky })) }] }; };

// Department league table - click filters the page
export const absDeptOptions = (ds, sel, onPick) => ({ ...exp(), chart: { type: 'bar', height: Math.max(300, ds.length * 38 + 70), spacing: [32, 30, 6, 0] }, legend: { enabled: false },
  xAxis: { ...cat(ds.map((d) => d.name)), reversed: true }, yAxis: { ...pctAxis, plotLines: [targetLine] },
  plotOptions: { bar: { borderWidth: 0, borderRadius: 5, pointPadding: 0.16, cursor: 'pointer', animation: { duration: 800 }, dataLabels: { enabled: true, format: '{y:.1f}%', style: { color: C.txt, fontSize: '11px', fontWeight: '600', textOutline: 'none' } },
    point: { events: { click() { onPick(this.category === sel ? '' : this.category); } } } } },
  tooltip: { useHTML: true, formatter() { const d = ds[this.point.index]; return `<b>${d.name}</b><br/>Absenteeism <b>${d.rate.toFixed(2)}%</b><br/>${fmt(d.abs)} absent days<br/>Headcount ${fmt(d.hc)}<br/><span style="color:#8b97a8">Click to filter</span>`; } },
  series: [{ name: 'Absenteeism', data: ds.map((d) => ({ y: +d.rate.toFixed(2), color: sel && sel !== d.name ? absCol(d.rate) + '45' : absCol(d.rate) })) }] });

// Department x week heatmap
export const absHeatOptions = (h) => ({ ...exp(), chart: { type: 'heatmap', height: Math.max(280, h.depts.length * 40 + 110), spacing: [32, 10, 6, 0] }, legend: { enabled: true, align: 'right', verticalAlign: 'top', symbolWidth: 180, itemStyle: { color: C.mute } },
  xAxis: { categories: h.weeks, labels: { style: { color: C.mute, fontSize: '11px' } }, lineWidth: 0, tickLength: 0, title: { text: 'Week starting', style: { color: C.mute, fontSize: '10.5px' } } },
  yAxis: { categories: h.depts, reversed: true, title: { text: undefined }, gridLineWidth: 0, labels: { style: { color: C.txt, fontSize: '11px' } } },
  colorAxis: { min: 0, max: ABS_TARGET * 2, stops: [[0, '#143b36'], [0.4, C.mint], [0.55, C.amber], [1, C.coral]], labels: { format: '{value}%', style: { color: C.mute } } },
  tooltip: { useHTML: true, formatter() { return `<b>${h.depts[this.point.y]}</b> · week of ${h.weeks[this.point.x]}<br/>Absenteeism <b>${this.point.value.toFixed(2)}%</b>`; } },
  series: [{ type: 'heatmap', name: 'Absenteeism', borderWidth: 3, borderColor: '#0e141c', borderRadius: 6, data: h.cells,
    dataLabels: { enabled: h.weeks.length <= 14, format: '{point.value:.1f}', style: { color: '#04110d', fontSize: '10.5px', fontWeight: '600', textOutline: 'none' } } }] });

// Category / employee-type bars (threshold coloured)
export const absGroupOptions = (items) => ({ ...exp(), chart: { type: 'bar', height: Math.max(220, items.length * 34 + 70), spacing: [32, 30, 6, 0] }, legend: { enabled: false },
  xAxis: { ...cat(items.map((d) => d.name)), reversed: true }, yAxis: { ...pctAxis, plotLines: [targetLine] },
  plotOptions: { bar: { borderWidth: 0, borderRadius: 5, pointPadding: 0.16, animation: { duration: 800 }, dataLabels: { enabled: true, format: '{y:.1f}%', style: { color: C.txt, fontSize: '11px', fontWeight: '600', textOutline: 'none' } } } },
  tooltip: { useHTML: true, formatter() { const d = items[this.point.index]; return `<b>${d.name}</b><br/>Absenteeism <b>${d.rate.toFixed(2)}%</b><br/>${fmt(d.abs)} absent days · headcount ${fmt(d.hc)}`; } },
  series: [{ name: 'Absenteeism', data: items.map((d) => ({ y: +d.rate.toFixed(2), color: absCol(d.rate) })) }] });
