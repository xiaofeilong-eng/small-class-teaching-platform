import ReactEChartsCore from 'echarts-for-react';

interface Props {
  title: string;
  indicators: Array<{ name: string; max: number }>;
  series: Array<{ name: string; data: number[]; color?: string }>;
  height?: number;
}

export default function StudentRadar({ title, indicators, series, height = 350 }: Props) {
  const colors = ['#3b82f6', '#f59e0b', '#22c55e', '#ef4444'];
  const option = {
    title: { text: title, left: 'center', textStyle: { fontSize: 14 } },
    legend: { bottom: 0, data: series.map((s) => s.name) },
    radar: {
      indicator: indicators,
      center: ['50%', '55%'],
      radius: '65%',
    },
    series: [{
      type: 'radar',
      data: series.map((s, i) => ({
        name: s.name,
        value: s.data,
        lineStyle: { color: s.color || colors[i], width: 2 },
        areaStyle: { color: s.color || colors[i], opacity: 0.1 },
        itemStyle: { color: s.color || colors[i] },
      })),
    }],
  };

  return <ReactEChartsCore option={option} style={{ height }} />;
}
