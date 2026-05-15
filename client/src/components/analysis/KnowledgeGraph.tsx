import ReactEChartsCore from 'echarts-for-react';

interface Props {
  correlations: Array<{ kp1: { id: number; name: string }; kp2: { id: number; name: string }; strength: number; direction: string; significance: string }>;
  height?: number;
}

export default function KnowledgeGraph({ correlations, height = 400 }: Props) {
  if (!correlations?.length) {
    return <div className="text-center py-8 text-gray-400 text-sm">暂无足够数据计算知识点关联</div>;
  }

  // 只取显著关联（|r| >= 0.4）
  const significant = correlations.filter((c) => Math.abs(c.strength) >= 0.4).slice(0, 30);

  // 构建节点和边
  const nodeSet = new Map<number, string>();
  significant.forEach((c) => {
    nodeSet.set(c.kp1.id, c.kp1.name);
    nodeSet.set(c.kp2.id, c.kp2.name);
  });

  const nodes = Array.from(nodeSet.entries()).map(([id, name]) => ({ id, name, symbolSize: 20 + Math.random() * 20 }));
  const links = significant.map((c) => ({
    source: c.kp1.id,
    target: c.kp2.id,
    value: Math.abs(c.strength),
    lineStyle: { color: c.strength > 0 ? '#22c55e' : '#ef4444', width: Math.max(1, Math.abs(c.strength) * 4) },
    label: { show: true, formatter: c.significance, fontSize: 9 },
  }));

  // 使用简单布局：category 数据 + graph
  const categories = [{ name: '知识点' }];
  const graphNodes = nodes.map((n) => ({ ...n, category: 0 }));

  const option = {
    title: { text: '知识点关联网络', subtext: '绿色正相关 / 红色负相关 / 线粗=关联强度', left: 'center', textStyle: { fontSize: 14 }, subtextStyle: { fontSize: 10 } },
    tooltip: { formatter: (p: any) => p.dataType === 'node' ? `${p.data.name}` : `${p.data.source} → ${p.data.target}<br/>关联: ${p.data.label?.formatter}` },
    series: [{
      type: 'graph',
      layout: 'force',
      force: { repulsion: 200, edgeLength: [100, 300] },
      roam: true,
      draggable: true,
      categories,
      data: graphNodes,
      links,
      label: { show: true, fontSize: 10, formatter: (p: any) => p.name.length > 6 ? p.name.substring(0, 5) + '...' : p.name },
      edgeSymbol: ['none', 'none'],
    }],
  };

  return <ReactEChartsCore option={option} style={{ height }} />;
}
