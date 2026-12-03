import Highcharts from 'highcharts';
import 'highcharts/modules/exporting';
import 'highcharts/modules/export-data';
import 'highcharts/modules/full-screen';
import 'highcharts/modules/treemap';
import 'highcharts/modules/heatmap';
import HighchartsReact from 'highcharts-react-official';

Highcharts.setOptions({
  chart: { backgroundColor: 'transparent', style: { fontFamily: 'Sora, sans-serif' } },
  credits: { enabled: false },
  exporting: { enabled: false },
  accessibility: { enabled: false },
  title: { text: undefined },
  lang: { thousandsSep: ',' },
  tooltip: { useHTML: true, padding: 12, shadow: false, backgroundColor: 'rgba(9,15,21,.82)', borderColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderRadius: 14, className: 'hc-glass', style: { color: '#e9eef5', fontSize: '12px' } },
  yAxis: { gridLineDashStyle: 'Dot' },
});

export default function Chart({ options }) {
  const c = options?.chart, o = options?.exporting?.enabled ? { ...options, chart: { ...c, spacingTop: Math.max(c?.spacingTop ?? c?.spacing?.[0] ?? 10, 30) } } : options;
  return <HighchartsReact highcharts={Highcharts} options={o} containerProps={{ style: { width: '100%' } }} />;
}
