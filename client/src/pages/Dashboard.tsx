import { useState, useEffect } from 'react';
import ReactEChartsCore from 'echarts-for-react';
import { BookOpen, FileText, AlertTriangle, TrendingUp, Users, Loader2 } from 'lucide-react';
import api from '@/lib/api';

interface DashboardData {
  stats: { examCount: number; resourceCount: number; weakCount: number; progressRate: number; studentCount: number };
  trend: Array<{ date: string; avgScore: number; passRate: number }>;
  top5Weak: Array<{ name: string; count: number }>;
  recentActivities: Array<{ date: string; action: string; name: string }>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<DashboardData>('/dashboard/overview').then(res => { setData(res.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary-600" /></div>;
  if (!data) return <div className="text-center py-16 text-gray-400">数据加载失败</div>;

  const s = data.stats;
  const pct = s.progressRate > 0 ? '+' : '';

  const trendOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: 50, right: 50, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: data.trend.map(t => t.date.slice(5)), axisLabel: { fontSize: 10 } },
    yAxis: [{ type: 'value', name: '均分', min: 3, max: 10 }, { type: 'value', name: '%', max: 100 }],
    series: [
      { name: '平均分', type: 'line', smooth: true, data: data.trend.map(t => t.avgScore), itemStyle: { color: '#3b82f6' } },
      { name: '及格率', type: 'line', smooth: true, yAxisIndex: 1, data: data.trend.map(t => t.passRate), itemStyle: { color: '#22c55e' } },
    ],
  };

  return (
    <div className="page-container">
      <h1 className="page-title">仪表盘</h1>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        <div className="stat-card"><div className="p-2.5 rounded-lg bg-blue-50 text-blue-600"><FileText className="h-5 w-5" /></div><div><p className="text-2xl font-bold">{s.examCount}</p><p className="text-xs text-gray-500">考试场次</p></div></div>
        <div className="stat-card"><div className="p-2.5 rounded-lg bg-green-50 text-green-600"><BookOpen className="h-5 w-5" /></div><div><p className="text-2xl font-bold">{s.resourceCount}</p><p className="text-xs text-gray-500">教学资源</p></div></div>
        <div className="stat-card"><div className="p-2.5 rounded-lg bg-orange-50 text-orange-600"><AlertTriangle className="h-5 w-5" /></div><div><p className="text-2xl font-bold">{s.weakCount}</p><p className="text-xs text-gray-500">薄弱知识点</p></div></div>
        <div className="stat-card"><div className="p-2.5 rounded-lg bg-purple-50 text-purple-600"><TrendingUp className="h-5 w-5" /></div><div><p className="text-2xl font-bold">{pct}{s.progressRate}%</p><p className="text-xs text-gray-500">综合进步率</p></div></div>
        <div className="stat-card"><div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600"><Users className="h-5 w-5" /></div><div><p className="text-2xl font-bold">{s.studentCount}</p><p className="text-xs text-gray-500">学生总数</p></div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-2">最近成绩趋势</h2>
          {data.trend.length > 0 ? <ReactEChartsCore option={trendOption} style={{ height: 280 }} /> : <div className="h-64 flex items-center justify-center text-gray-400 text-sm">暂无考试数据</div>}
        </div>
        <div className="card">
          <h2 className="text-base font-semibold text-gray-800 mb-2">薄弱知识点 Top5</h2>
          {data.top5Weak.length > 0 ? (
            <div className="space-y-3 mt-4">
              {data.top5Weak.map((w, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs font-bold w-5 text-gray-400">{i + 1}</span>
                  <span className="text-sm flex-1 truncate">{w.name}</span>
                  <div className="w-32 bg-gray-100 rounded-full h-5 overflow-hidden">
                    <div className="h-full rounded-full bg-red-400 flex items-center px-2 text-xs text-white font-medium justify-end" style={{ width: `${Math.min(w.count * 2, 100)}%` }}>{w.count}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="h-64 flex items-center justify-center text-gray-400 text-sm">暂无数据</div>}
        </div>

        <div className="card lg:col-span-2">
          <h2 className="text-base font-semibold text-gray-800 mb-3">最近操作记录</h2>
          {data.recentActivities.length > 0 ? (
            <div className="space-y-1">
              {data.recentActivities.map((a, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-24">{a.date}</span>
                    <span className="text-sm text-gray-700">{a.action}</span>
                  </div>
                  <span className="text-xs text-gray-400 truncate max-w-40">{a.name}</span>
                </div>
              ))}
            </div>
          ) : <div className="text-center py-8 text-gray-400 text-sm">暂无操作记录</div>}
        </div>
      </div>
    </div>
  );
}
