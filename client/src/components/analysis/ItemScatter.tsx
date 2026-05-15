import ReactEChartsCore from 'echarts-for-react';

interface Props {
  data: Array<{ sortOrder: number; content: string; difficulty: number; discrimination: number; difficultyLevel: string; discriminationLevel: string }>;
  height?: number;
}

const DIFF_COLORS: Record<string, string> = { '容易': '#22c55e', '适中': '#3b82f6', '偏难': '#f59e0b', '很难': '#ef4444' };

export default function ItemScatter({ data, height = 400 }: Props) {
  const option = {
    title: { text: '题目难度-区分度分布', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: {
      formatter: (p: any) => {
        const d = data[p.dataIndex];
        return `第${d.sortOrder}题<br/>${d.content.substring(0, 30)}<br/>难度: ${d.difficultyLevel}(${(d.difficulty * 100).toFixed(0)}%)<br/>区分度: ${d.discriminationLevel}(${d.discrimination.toFixed(2)})`;
      },
    },
    grid: { left: 60, right: 20, top: 50, bottom: 50 },
    xAxis: { name: '难度系数', nameLocation: 'center', nameGap: 35, min: 0, max: 1, axisLabel: { formatter: (v: number) => `${(v * 100).toFixed(0)}%` } },
    yAxis: { name: '区分度', nameLocation: 'center', nameGap: 40, min: -0.2, max: 0.8 },
    series: [{
      type: 'scatter',
      data: data.map((d) => [d.difficulty, d.discrimination]),
      symbolSize: (val: number[]) => Math.max(12, 30 * (1 - val[0])),
      itemStyle: { color: (p: any) => DIFF_COLORS[data[p.dataIndex]?.difficultyLevel] || '#999' },
      label: { show: true, formatter: (p: any) => `Q${data[p.dataIndex]?.sortOrder}`, fontSize: 10, position: 'top' },
      markLine: {
            silent: true,
        data: [
          { yAxis: 0.4, label: { formatter: '优秀' }, lineStyle: { color: '#22c55e', type: 'dashed' } },
          { yAxis: 0.3, label: { formatter: '良好' }, lineStyle: { color: '#3b82f6', type: 'dashed' } },
          { yAxis: 0.2, label: { formatter: '一般' }, lineStyle: { color: '#f59e0b', type: 'dashed' } },
        ],
      },
    }],
  };

  return <ReactEChartsCore option={option} style={{ height }} />;
}
