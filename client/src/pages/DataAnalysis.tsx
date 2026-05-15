import { useState, useEffect, useCallback } from 'react';
import ReactEChartsCore from 'echarts-for-react';
import { FileText, TrendingUp, User, BarChart3, GitGraph, Loader2, Layers, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import AiReportModal from '@/components/analysis/AiReportModal';
import AnalysisExplanation from '@/components/analysis/AnalysisExplanation';
import StatsCard from '@/components/analysis/StatsCard';
import StudentSelector from '@/components/analysis/StudentSelector';
import StudentRadar from '@/components/analysis/StudentRadar';
import ItemScatter from '@/components/analysis/ItemScatter';
import KnowledgeGraph from '@/components/analysis/KnowledgeGraph';
import { validateRequired, fieldClass } from '@/lib/validation';
import { TEST_TYPE_LABELS, TEST_TYPE_COLORS } from '@/types';
import type { Grade, Subject, ClassInfo, ExamSession, Student, AdvancedStats, ItemAnalysis as ItemAnalysisT, StudentAnalysis, KnowledgeCorrelation, HeatmapData, TrendPoint, GradeComparisonData } from '@/types';
import { MASTERY_LABELS, MASTERY_COLORS } from '@/types';

type Tab = 'overview' | 'items' | 'student' | 'mastery' | 'trend' | 'grade';

export default function DataAnalysis() {
  const [tab, setTab] = useState<Tab>('overview');
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number>(0);
  const [selectedGradeId, setSelectedGradeId] = useState<number>(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  // Data states
  const [advancedStats, setAdvancedStats] = useState<AdvancedStats | null>(null);
  const [itemAnalysis, setItemAnalysis] = useState<ItemAnalysisT | null>(null);
  const [studentAnalysis, setStudentAnalysis] = useState<StudentAnalysis | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapData | null>(null);
  const [weakPoints, setWeakPoints] = useState<Array<{ kpId: number; name: string; weakRate: number; total: number }>>([]);
  const [correlation, setCorrelation] = useState<KnowledgeCorrelation | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [gradeComparison, setGradeComparison] = useState<GradeComparisonData | null>(null);
  const [trendTestTypeFilter, setTrendTestTypeFilter] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [showAiReport, setShowAiReport] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<Grade[]>('/data/grades'),
      api.get<Subject[]>('/data/subjects'),
      api.get<ClassInfo[]>('/data/classes'),
      api.get<ExamSession[]>('/exam/sessions'),
    ]).then(([g, s, c, sess]) => {
      setGrades(g.data); setSubjects(s.data); setClasses(c.data); setSessions(sess.data);
    });
  }, []);

  const filteredClasses = classes.filter((c) => c.gradeId === selectedGradeId);

  const loadAdvancedStats = async () => {
    if (!selectedSessionId) return;
    setLoading(true);
    try {
      const res = await api.get<AdvancedStats>(`/analysis/advanced-stats/${selectedSessionId}`);
      setAdvancedStats(res.data);
    } finally { setLoading(false); }
  };

  const loadItemAnalysis = async () => {
    if (!selectedSessionId) return;
    setLoading(true);
    try {
      const res = await api.get<ItemAnalysisT>(`/analysis/item-analysis/${selectedSessionId}`);
      setItemAnalysis(res.data);
    } finally { setLoading(false); }
  };

  const loadStudentAnalysis = async () => {
    if (!selectedStudent) return;
    setLoading(true);
    try {
      const [studentRes, trendRes] = await Promise.all([
        api.get<StudentAnalysis>(`/analysis/student/${selectedStudent.id}`),
        api.get<TrendPoint[]>('/analysis/score-trend', { params: { classId: selectedClassId || selectedStudent.classId, subjectId: selectedSubjectId || undefined } }),
      ]);
      setStudentAnalysis(studentRes.data);
      setTrend(trendRes.data);
    } finally { setLoading(false); }
  };

  const loadMasteryData = async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    setLoading(true);
    try {
      const [hm, wp, cor] = await Promise.all([
        api.get<HeatmapData>('/analysis/mastery-heatmap', { params: { classId: selectedClassId, subjectId: selectedSubjectId } }),
        api.get('/analysis/weak-points', { params: { classId: selectedClassId, subjectId: selectedSubjectId } }),
        api.get<KnowledgeCorrelation>('/analysis/knowledge-correlation', { params: { subjectId: selectedSubjectId, gradeId: selectedGradeId } }),
      ]);
      setHeatmap(hm.data);
      setWeakPoints(wp.data);
      setCorrelation(cor.data);
    } finally { setLoading(false); }
  };

  const loadTrend = async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    setLoading(true);
    try {
      const res = await api.get<TrendPoint[]>('/analysis/score-trend', { params: { classId: selectedClassId, subjectId: selectedSubjectId } });
      setTrend(res.data);
    } finally { setLoading(false); }
  };

  const loadGradeComparison = async () => {
    if (!selectedGradeId || !selectedSubjectId) return;
    setLoading(true);
    try {
      const res = await api.get<GradeComparisonData>('/analysis/grade-comparison', { params: { gradeId: selectedGradeId, subjectId: selectedSubjectId, testType: trendTestTypeFilter || undefined } });
      setGradeComparison(res.data);
    } finally { setLoading(false); }
  };

  const handleQuery = () => {
    if (tab === 'overview') loadAdvancedStats();
    else if (tab === 'items') loadItemAnalysis();
    else if (tab === 'student') loadStudentAnalysis();
    else if (tab === 'mastery') loadMasteryData();
    else if (tab === 'trend') loadTrend();
    else if (tab === 'grade') loadGradeComparison();
    setFieldErrors({});
  };

  const validateAndQuery = () => {
    const rules: Record<string, string[]> = {
      overview: ['selectedSessionId'],
      items: ['selectedSessionId'],
      student: ['selectedStudent'],
      mastery: ['selectedClassId', 'selectedSubjectId'],
      trend: ['selectedClassId', 'selectedSubjectId'],
      grade: ['selectedGradeId', 'selectedSubjectId'],
    };
    const ids: Record<string, any> = {
      selectedSessionId, selectedStudent, selectedClassId, selectedSubjectId, selectedGradeId,
    };
    const required = rules[tab] || [];
    const errs = validateRequired(ids, required);
    setFieldErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    handleQuery();
  };

  return (
    <div className="page-container">
      <h1 className="page-title">数据分析</h1>

      {/* Tab Bar */}
      <div className="flex gap-1 border-b border-gray-200 mb-4 overflow-x-auto">
        {[
          { key: 'overview' as Tab, label: '班级概览', icon: BarChart3 },
          { key: 'items' as Tab, label: '题目分析', icon: FileText },
          { key: 'student' as Tab, label: '学生分析', icon: User },
          { key: 'mastery' as Tab, label: '知识掌握', icon: GitGraph },
          { key: 'trend' as Tab, label: '成绩趋势', icon: TrendingUp },
          { key: 'grade' as Tab, label: '年级对比', icon: Layers },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setAdvancedStats(null); setItemAnalysis(null); setStudentAnalysis(null); setHeatmap(null); }}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              tab === t.key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* Filter Bar — 通用级联筛选 */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        {(tab === 'overview' || tab === 'items' || tab === 'student' || tab === 'mastery' || tab === 'trend' || tab === 'grade') && (
          <>
            <select value={selectedGradeId || ''} onChange={(e) => { const v=Number(e.target.value); setSelectedGradeId(v); setSelectedClassId(0); if(tab==='grade')setGradeComparison(null); }} className={fieldClass(fieldErrors.selectedGradeId, 'px-3 py-1.5 border rounded text-sm')}>
              <option value="">{tab==='grade'?'选择年级':'年级'}</option>
              {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            {tab !== 'grade' && (
              <select value={selectedClassId || ''} onChange={(e) => { setSelectedClassId(Number(e.target.value)); setFieldErrors({}); }} className="px-3 py-1.5 border rounded text-sm">
                <option value="">班级</option>
                {filteredClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <select value={selectedSubjectId || ''} onChange={(e) => { setSelectedSubjectId(Number(e.target.value)); setFieldErrors({}); }} className={fieldClass(fieldErrors.selectedSubjectId, 'px-3 py-1.5 border rounded text-sm')}>
              <option value="">学科</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {(tab === 'overview' || tab === 'items' || tab === 'trend' || tab === 'grade') && (
              <select value={trendTestTypeFilter} onChange={(e) => { setTrendTestTypeFilter(e.target.value); if(tab==='grade')setGradeComparison(null); }} className="px-3 py-1.5 border rounded text-sm">
                <option value="">全部类型</option>
                <option value="classroom_test">课堂测试</option>
                <option value="unit_quiz">单元小测</option>
                <option value="comprehensive">阶段综合</option>
              </select>
            )}
            {(tab === 'overview' || tab === 'items') && (
              <select value={selectedSessionId || ''} onChange={(e) => { setSelectedSessionId(Number(e.target.value)); setFieldErrors({}); }} className={fieldClass(fieldErrors.selectedSessionId, 'px-3 py-1.5 border rounded text-sm')}>
                <option value="">选择考试场次</option>
                {sessions.filter(s => {
                  if (selectedClassId && s.classId !== selectedClassId) return false;
                  if (selectedSubjectId && s.subjectId !== selectedSubjectId) return false;
                  if (trendTestTypeFilter && s.testType !== trendTestTypeFilter) return false;
                  return true;
                }).slice(0, 100).map((s) => <option key={s.id} value={s.id}>{s.name.substring(0, 30)}</option>)}
              </select>
            )}
            {tab === 'student' && (
              <div className="w-64">
                <StudentSelector onSelect={setSelectedStudent} gradeId={selectedGradeId} classId={selectedClassId} onGradeClassMatched={(gid, cid) => { setSelectedGradeId(gid); setSelectedClassId(cid); }} />
              </div>
            )}
          </>
        )}
        <button onClick={validateAndQuery} disabled={loading} className="px-4 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700 disabled:opacity-50">
          {loading ? <Loader2 className="h-4 w-4 animate-spin inline" /> : '查询'}
        </button>
        {tab === 'overview' && advancedStats && (
          <button onClick={() => setShowAiReport(true)} className="flex items-center gap-1 px-3 py-1.5 border border-primary-300 text-primary-700 rounded text-sm hover:bg-primary-50">
            <FileText className="h-4 w-4" /> AI 生成报告
          </button>
        )}
      </div>

      {/* Content */}
      {loading && <div className="text-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-2" /><p className="text-sm text-gray-500">加载中...</p></div>}

      {!loading && tab === 'overview' && !advancedStats && (
        <div className="card text-center py-16 text-gray-400">请选择考试场次后点击查询</div>
      )}
      {!loading && tab === 'items' && !itemAnalysis && (
        <div className="card text-center py-16 text-gray-400">请选择考试场次后点击查询</div>
      )}
      {!loading && tab === 'student' && !studentAnalysis && (
        <div className="card text-center py-16 text-gray-400">请选择学生后点击查询</div>
      )}
      {!loading && tab === 'mastery' && !heatmap && (
        <div className="card text-center py-16 text-gray-400">请选择年级、班级和学科后点击查询</div>
      )}
      {!loading && tab === 'trend' && trend.length === 0 && (
        <div className="card text-center py-16 text-gray-400">请选择班级和学科后点击查询</div>
      )}

      {/* Tab: 班级概览 */}
      {tab === 'overview' && advancedStats && <OverviewPanel data={advancedStats} />}

      {/* Tab: 题目分析 */}
      {tab === 'items' && itemAnalysis && <ItemPanel data={itemAnalysis} />}

      {/* Tab: 学生分析 */}
      {tab === 'student' && studentAnalysis && <StudentPanel data={studentAnalysis} trend={trend} />}

      {/* Tab: 知识掌握 */}
      {tab === 'mastery' && heatmap && <MasteryPanel heatmap={heatmap} weakPoints={weakPoints} correlation={correlation} />}

      {/* Tab: 成绩趋势 */}
      {tab === 'trend' && trend.length > 0 && <TrendPanel data={trend} />}

      {tab === 'grade' && !gradeComparison && (
        <div className="card text-center py-16 text-gray-400">请选择年级和学科后点击查询</div>
      )}
      {tab === 'grade' && gradeComparison && <GradeComparePanel data={gradeComparison} />}

      {/* AI Report Modal */}
      {showAiReport && <AiReportModal type="class" sessionId={selectedSessionId} onClose={() => setShowAiReport(false)} />}
    </div>
  );
}

// ==================== 班级概览面板 ====================
function OverviewPanel({ data }: { data: AdvancedStats }) {
  const { basic, distribution, percentiles, rates, scoreDistribution, perQuestion, descriptions, session } = data;

  const histOption = {
    tooltip: { trigger: 'axis' },
    title: { text: '成绩分布', left: 'center', textStyle: { fontSize: 14 } },
    xAxis: { type: 'category', data: scoreDistribution.map((d) => d.range), axisLabel: { fontSize: 10, rotate: 30 } },
    yAxis: { type: 'value', name: '人数' },
    series: [{
      type: 'bar', data: scoreDistribution.map((d) => d.count),
      itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
      barWidth: '85%',
      markLine: {
        silent: true,
        data: [
          { xAxis: String(Math.round(basic.mean / ((basic.range.max || 100) / 10))), label: { formatter: `均分 ${basic.mean}` }, lineStyle: { color: '#ef4444' } },
        ],
      },
    }],
  };

  const boxOption = {
    tooltip: { trigger: 'axis' },
    title: { text: '成绩箱线图', left: 'center', textStyle: { fontSize: 14 } },
    grid: { left: 60, right: 40, top: 40, bottom: 30 },
    yAxis: { type: 'value', name: '分数', min: 0, max: basic.range.max || 100 },
    xAxis: { type: 'category', data: [session.subject] },
    series: [{
      type: 'boxplot',
      data: [[basic.range.min, percentiles.p25, percentiles.p50, percentiles.p75, basic.range.max]],
      itemStyle: { color: '#3b82f6' },
    }],
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">{session.name}</h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <StatsCard label="平均分" value={basic.mean} sub={`满分${basic.range.max || 100}`} color="blue" tooltip="全部学生成绩的算术平均数" />
        <StatsCard label="中位数" value={basic.median} sub="第50百分位" color="purple" tooltip="正好位于中间的学生成绩，不受极端值影响" />
        <StatsCard label="标准差" value={basic.stdDev} sub={`变异系数 ${basic.mean > 0 ? ((basic.stdDev / basic.mean) * 100).toFixed(1) : 0}%`} color="orange" tooltip="成绩离散程度，越大表示分化越严重" />
        <StatsCard label="及格率" value={`${rates.passRate}%`} color="green" />
        <StatsCard label="优秀率" value={`${rates.excellentRate}%`} sub={`低分率 ${rates.lowRate}%`} color="blue" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatsCard label="偏度" value={distribution.skewness} sub={distribution.normality} color={Math.abs(distribution.skewness) > 0.5 ? 'orange' : 'green'} size="sm" tooltip="<0左偏(高分集中) >0右偏(低分集中)" />
        <StatsCard label="P25" value={percentiles.p25} color="blue" size="sm" tooltip="25%的学生成绩低于此值" />
        <StatsCard label="P75" value={percentiles.p75} color="blue" size="sm" tooltip="75%的学生成绩低于此值" />
        <StatsCard label="全距" value={basic.range.max - basic.range.min} sub={`${basic.range.min}-${basic.range.max}`} color="purple" size="sm" tooltip="最高分与最低分的差距" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card"><ReactEChartsCore option={histOption} style={{ height: 320 }} /></div>
        <div className="card"><ReactEChartsCore option={boxOption} style={{ height: 320 }} /></div>
      </div>

      {perQuestion.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold mb-3">各题得分率与变异</h3>
          <div className="space-y-2">
            {perQuestion.map((q) => (
              <div key={q.questionId} className="flex items-center gap-3 text-sm">
                <span className="w-12 text-xs text-gray-500 flex-shrink-0">第{q.sortOrder}题</span>
                <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
                  <div className="h-full rounded-full flex items-center justify-end px-2 text-xs text-white font-medium" style={{ width: `${Math.min(q.scoreRate, 100)}%`, backgroundColor: q.scoreRate >= 80 ? '#22c55e' : q.scoreRate >= 60 ? '#3b82f6' : q.scoreRate >= 40 ? '#f59e0b' : '#ef4444' }}>
                    {q.scoreRate}%
                  </div>
                </div>
                <span className="text-xs text-gray-400 w-16 text-right">{q.avgScore}/{q.maxScore}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <AnalysisExplanation notes={descriptions} />
    </div>
  );
}

// ==================== 题目分析面板 ====================
function ItemPanel({ data }: { data: ItemAnalysisT }) {
  const { questions, reliability, highGroupSize, lowGroupSize, descriptions } = data;

  const diffCounts: Record<string, number> = { '容易': 0, '适中': 0, '偏难': 0, '很难': 0 };
  questions.forEach((q) => { diffCounts[q.difficultyLevel] = (diffCounts[q.difficultyLevel] || 0) + 1; });

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">{data.session.name} — 题目分析</h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatsCard label="信度系数 α" value={reliability.alpha} sub={reliability.meaning.split('。')[0]} color={reliability.alpha >= 0.8 ? 'green' : reliability.alpha >= 0.6 ? 'orange' : 'red'} tooltip="Cronbach's Alpha，衡量试卷内部一致性" />
        <StatsCard label="高分组" value={highGroupSize} sub="前27%" color="green" size="sm" />
        <StatsCard label="低分组" value={lowGroupSize} sub="后27%" color="red" size="sm" />
        <StatsCard label="题目数" value={questions.length} sub={`容易${diffCounts['容易']} 适中${diffCounts['适中']} 偏难${diffCounts['偏难']} 很难${diffCounts['很难']}`} color="blue" size="sm" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <ItemScatter data={questions} height={400} />
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold mb-3">信度分析</h3>
          <div className="space-y-2 text-sm">
            <p><strong>α = {reliability.alpha}</strong></p>
            <p className="text-gray-600">{reliability.meaning}</p>
            <p className="text-blue-700 bg-blue-50 rounded p-2 text-xs">{reliability.suggestion}</p>
          </div>
          <div className="mt-4">
            <h4 className="text-xs font-semibold text-gray-500 mb-2">难度分布</h4>
            <div className="flex h-6 rounded-full overflow-hidden">
              <div className="bg-green-500 flex items-center justify-center text-xs text-white" style={{ width: `${(diffCounts['容易'] / questions.length) * 100}%` }}>{diffCounts['容易'] > 0 && `易${diffCounts['容易']}`}</div>
              <div className="bg-blue-500 flex items-center justify-center text-xs text-white" style={{ width: `${(diffCounts['适中'] / questions.length) * 100}%` }}>{diffCounts['适中'] > 0 && `中${diffCounts['适中']}`}</div>
              <div className="bg-orange-400 flex items-center justify-center text-xs text-white" style={{ width: `${(diffCounts['偏难'] / questions.length) * 100}%` }}>{diffCounts['偏难'] > 0 && `难${diffCounts['偏难']}`}</div>
              <div className="bg-red-500 flex items-center justify-center text-xs text-white" style={{ width: `${(diffCounts['很难'] / questions.length) * 100}%` }}>{diffCounts['很难'] > 0 && `很难${diffCounts['很难']}`}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-sm font-semibold mb-3">每题详情</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 text-left text-gray-500">
                <th className="px-2 py-2">题号</th><th className="px-2 py-2">内容</th><th className="px-2 py-2">满分</th>
                <th className="px-2 py-2">均分</th><th className="px-2 py-2">得分率</th>
                <th className="px-2 py-2">难度</th><th className="px-2 py-2">区分度</th><th className="px-2 py-2">评价</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((q) => (
                <tr key={q.questionId} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-2 py-1.5 font-mono">{q.sortOrder}</td>
                  <td className="px-2 py-1.5 max-w-40 truncate">{q.content}</td>
                  <td className="px-2 py-1.5">{q.maxScore}</td>
                  <td className="px-2 py-1.5">{q.avgScore}</td>
                  <td className="px-2 py-1.5">{q.scoreRate}%</td>
                  <td className="px-2 py-1.5">
                    <span className={`px-1.5 py-0.5 rounded text-xs ${
                      q.difficultyLevel === '容易' ? 'bg-green-100 text-green-700' : q.difficultyLevel === '适中' ? 'bg-blue-100 text-blue-700' : q.difficultyLevel === '偏难' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
                    }`}>{q.difficultyLevel} ({(q.difficulty * 100).toFixed(0)}%)</span>
                  </td>
                  <td className="px-2 py-1.5">{q.discrimination.toFixed(2)}</td>
                  <td className="px-2 py-1.5 text-xs text-gray-500">{q.discriminationLevel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnalysisExplanation notes={descriptions} />
    </div>
  );
}

// ==================== 学生分析面板 ====================
function StudentPanel({ data, trend }: { data: StudentAnalysis; trend: TrendPoint[] }) {
  const { profile, perSubject, scoreHistory, knowledgeRadar, strengths, weaknesses, classRank, descriptions } = data;

  const radarIndicators = perSubject.map((s) => ({ name: s.name, max: 100 }));
  const radarSeries = [
    {
      name: profile.studentNo,
      data: perSubject.map((s) => s.avgScoreRate),
      color: '#3b82f6',
    },
  ];

  const trendOption = {
    tooltip: { trigger: 'axis' },
    title: { text: '成绩变化轨迹', left: 'center', textStyle: { fontSize: 14 } },
    xAxis: { type: 'category', data: scoreHistory.map((h) => h.date), axisLabel: { rotate: 20, fontSize: 10 } },
    yAxis: { type: 'value', name: '得分率(%)', max: 100 },
    series: [{
      type: 'line', smooth: true, data: scoreHistory.map((h) => h.scoreRate),
      itemStyle: { color: '#3b82f6' }, areaStyle: { color: 'rgba(59,130,246,0.1)' },
      markLine: { silent: true, data: [{ yAxis: 60, label: { formatter: '及格线' }, lineStyle: { color: '#f59e0b', type: 'dashed' } }] },
    }],
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold">
          <span className="font-mono">{profile.studentNo}</span>
        </h2>
        <span className="text-sm text-gray-500">{profile.grade} {profile.className}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <StatsCard label="参与考试" value={profile.totalExams} sub="场次" color="blue" size="sm" />
        <StatsCard label="均分率" value={`${profile.avgScoreRate}%`} color="green" size="sm" />
        {classRank && (
          <>
            <StatsCard label="班级排名" value={`${classRank.rank}/${classRank.totalStudents}`} sub={`前${classRank.topPercent}%`} color="purple" size="sm" />
            <StatsCard label="百分位" value={`P${classRank.topPercent}`} color="orange" size="sm" tooltip="超过此比例的同班同学" />
            <StatsCard label="与均分差" value={`${classRank.diffFromAvg > 0 ? '+' : ''}${classRank.diffFromAvg}`} sub={classRank.aboveAvg ? '高于均分' : '低于均分'} color={classRank.aboveAvg ? 'green' : 'red'} size="sm" />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <StudentRadar title="学科能力画像" indicators={radarIndicators} series={radarSeries} height={350} />
        </div>
        <div className="card">
          <ReactEChartsCore option={trendOption} style={{ height: 350 }} />
        </div>
      </div>

      {knowledgeRadar.length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold mb-3">知识点掌握雷达</h3>
          <StudentRadar
            title=""
            indicators={knowledgeRadar.slice(0, 12).map((k) => ({ name: k.name.length > 6 ? k.name.substring(0, 5) + '..' : k.name, max: 4 }))}
            series={[{ name: profile.studentNo, data: knowledgeRadar.slice(0, 12).map((k) => k.code), color: '#3b82f6' }]}
            height={380}
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <h4 className="text-sm font-semibold text-green-700 mb-2">✅ 优势知识点</h4>
          {strengths.length > 0 ? strengths.map((s, i) => (
            <div key={i} className="text-xs py-1 border-b border-gray-50 last:border-0">{s.name}</div>
          )) : <p className="text-xs text-gray-400">暂无数据</p>}
        </div>
        <div className="card">
          <h4 className="text-sm font-semibold text-red-700 mb-2">⚠ 薄弱知识点</h4>
          {weaknesses.length > 0 ? weaknesses.map((w, i) => (
            <div key={i} className="text-xs py-1 border-b border-gray-50 last:border-0">{w.name}</div>
          )) : <p className="text-xs text-gray-400">暂无数据</p>}
        </div>
        <div className="card">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">📊 考试记录</h4>
          {scoreHistory.slice(-5).reverse().map((h, i) => (
            <div key={i} className="flex justify-between text-xs py-1 border-b border-gray-50 last:border-0">
              <span>{h.date}</span>
              <span className="text-gray-500">{h.subjectName}</span>
              <span className="font-mono">{h.scoreRate}%</span>
            </div>
          ))}
        </div>
      </div>

      <AnalysisExplanation notes={descriptions} />
    </div>
  );
}

// ==================== 知识掌握面板 ====================
function MasteryPanel({ heatmap, weakPoints, correlation }: {
  heatmap: HeatmapData; weakPoints: Array<{ kpId: number; name: string; weakRate: number; total: number }>; correlation: KnowledgeCorrelation | null;
}) {
  const { students, kps, data } = heatmap;

  const heatOption = {
    tooltip: {
      formatter: (p: any) => {
        const val = p.value?.[2];
        const labels = ['', '未掌握', '初步掌握', '基本掌握', '熟练掌握'];
        return `${students[p.value?.[0]]?.studentNo} · ${kps[p.value?.[1]]?.name}<br/>${labels[val] || '无数据'}`;
      },
    },
    grid: { top: 50, bottom: 80, left: 100, right: 60 },
    xAxis: { type: 'category', data: kps.map((k) => k.name.length > 8 ? k.name.substring(0, 7) + '..' : k.name), axisLabel: { rotate: 45, fontSize: 10 } },
    yAxis: { type: 'category', data: students.map((s) => s.studentNo), axisLabel: { fontSize: 10 } },
    visualMap: {
      min: 0, max: 4, calculable: true, orient: 'horizontal', left: 'center', top: 0,
      inRange: { color: ['#e5e7eb', '#ef4444', '#f59e0b', '#3b82f6', '#22c55e'] },
      text: ['熟练掌握', '无数据'],
    },
    series: [{
      type: 'heatmap',
      data: data.flatMap((row: number[], si: number) => row.map((val: number, ki: number) => [ki, si, val])),
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } },
    }],
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="text-sm font-semibold mb-2">学生知识掌握度热力图</h3>
        <ReactEChartsCore option={heatOption} style={{ height: Math.max(400, students.length * 25 + 150) }} />
        <div className="flex gap-4 mt-2 justify-center text-xs text-gray-500">
          {Object.entries(MASTERY_COLORS).map(([k, color]) => (
            <span key={k} className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: color }} />{MASTERY_LABELS[k]}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-sm font-semibold mb-3">班级薄弱知识点 Top10</h3>
          {weakPoints.length === 0 ? <p className="text-sm text-gray-400">暂无薄弱点数据</p> : (
            <div className="space-y-2">
              {weakPoints.map((w, i) => (
                <div key={w.kpId} className="flex items-center gap-2">
                  <span className="text-xs font-bold w-6 text-gray-400">{i + 1}</span>
                  <span className="text-sm flex-1">{w.name}</span>
                  <div className="w-40 bg-gray-100 rounded-full h-5 overflow-hidden">
                    <div className="h-full rounded-full bg-red-400 flex items-center px-2 text-xs text-white font-medium" style={{ width: `${w.weakRate}%` }}>
                      {w.weakRate}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-sm font-semibold mb-3">知识点关联网络</h3>
          {correlation ? (
            <KnowledgeGraph correlations={correlation.correlations} height={320} />
          ) : <p className="text-sm text-gray-400">请选择学科和年级</p>}
          {correlation?.descriptions && <AnalysisExplanation notes={correlation.descriptions} />}
        </div>
      </div>
    </div>
  );
}

// ==================== 成绩趋势面板 ====================
function TrendPanel({ data }: { data: TrendPoint[] }) {
  const option = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['平均分', '及格率'], bottom: 0 },
    xAxis: { type: 'category', data: data.map((d) => d.date), axisLabel: { rotate: 20, fontSize: 10 } },
    yAxis: [
      { type: 'value', name: '分数' },
      { type: 'value', name: '%', max: 100 },
    ],
    series: [
      {
        name: '平均分', type: 'line', smooth: true, data: data.map((d) => d.avgScore),
        itemStyle: { color: '#3b82f6' },
        markLine: { silent: true, data: [{ yAxis: 60, label: { formatter: '及格线' }, lineStyle: { color: '#f59e0b', type: 'dashed' } }] },
      },
      {
        name: '及格率', type: 'line', smooth: true, yAxisIndex: 1, data: data.map((d) => d.passRate),
        itemStyle: { color: '#22c55e' },
      },
    ],
  };

  const desc = [{
    method: '成绩趋势分析',
    formula: '按考试时间顺序排列的平均分与及格率变化',
    meaning: '观察班级成绩在时间轴上的变化趋势，判断教学效果是否在持续改善。上升趋势说明教学策略有效；下降趋势需查找原因（内容变难？学生状态变化？）。',
    suggestion: data.length >= 2 && data[data.length - 1].avgScore < data[0].avgScore
      ? '平均分呈下降趋势，建议回顾教学内容难度是否递增过快，关注学生知识断层。'
      : '成绩趋势稳定或上升，保持当前教学节奏。',
  }];

  return (
    <div className="space-y-6">
      <div className="card">
        <ReactEChartsCore option={option} style={{ height: 380 }} />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {data.map((d, i) => (
          <div key={i} className="card flex flex-col items-center p-3">
            <p className="text-xs text-gray-400">{d.date}</p>
            <p className="text-xl font-bold text-primary-700">{d.avgScore}</p>
            <p className="text-xs text-gray-500">及格率 {d.passRate}%</p>
          </div>
        ))}
      </div>
      <AnalysisExplanation notes={desc} />
    </div>
  );
}

function GradeComparePanel({ data }: { data: GradeComparisonData }) {
  const classes = data.classes as any[];
  const balance = data.balance as any;

  // 箱线图
  const boxOption = {
    tooltip: { trigger: 'axis' },
    title: { text: '各班成绩分布箱线图', left: 'center', textStyle: { fontSize: 14 } },
    grid: { left: 60, right: 40, top: 50, bottom: 40 },
    yAxis: { type: 'value', name: '分数' },
    xAxis: { type: 'category', data: classes.map((c: any) => c.className) },
    series: [{
      type: 'boxplot',
      data: classes.map((c: any) => c.boxData || [0, 0, 0, 0, 0]),
      itemStyle: { color: '#3b82f6' },
    }],
  };

  // 均衡度仪表
  const cv = balance?.cv || 0;
  const barOption = {
    tooltip: { trigger: 'axis' },
    title: { text: '各班多维度对比', left: 'center', textStyle: { fontSize: 14 } },
    legend: { data: ['均分', '中位数', '及格率', '优秀率'], bottom: 0 },
    xAxis: { type: 'category', data: classes.map((c: any) => c.className) },
    yAxis: { type: 'value' },
    series: [
      { name: '均分', type: 'bar', data: classes.map((c: any) => c.avgScore), itemStyle: { color: '#3b82f6' } },
      { name: '中位数', type: 'bar', data: classes.map((c: any) => c.median), itemStyle: { color: '#8b5cf6' } },
      { name: '及格率', type: 'bar', data: classes.map((c: any) => c.passRate), itemStyle: { color: '#22c55e' } },
      { name: '优秀率', type: 'bar', data: classes.map((c: any) => c.excellentRate), itemStyle: { color: '#f59e0b' } },
    ],
  };

  return (
    <div className="space-y-6">
      {/* 均衡度总览 */}
      {balance && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`stat-card ${cv < 10 ? 'bg-green-50 border-green-200' : cv < 20 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200'}`}>
            <div><p className="text-2xl font-bold">{balance.level.split('(')[0]}</p><p className="text-xs text-gray-500">教学均衡度(CV={cv}%)</p></div>
          </div>
          <div className="stat-card"><div><p className="text-2xl font-bold text-blue-600">{balance.gradeAvg}</p><p className="text-xs text-gray-500">年级均分</p></div></div>
          <div className="stat-card"><div><p className="text-2xl font-bold text-purple-600">{balance.gradeSD}</p><p className="text-xs text-gray-500">班级间标准差</p></div></div>
          <div className="stat-card"><div><p className="text-2xl font-bold text-orange-600">{balance.maxGap}</p><p className="text-xs text-gray-500">最大班际分差</p></div></div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card"><ReactEChartsCore option={boxOption} style={{ height: 350 }} /></div>
        <div className="card"><ReactEChartsCore option={barOption} style={{ height: 350 }} /></div>
      </div>

      {/* 各班详情 + 薄弱知识点 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {classes.map((c: any) => (
          <div key={c.classId} className="card p-4">
            <h4 className="text-sm font-semibold mb-2">{c.className} {c.changeRate > 0 ? <span className="text-green-600 text-xs">↑{c.changeRate}%</span> : c.changeRate < 0 ? <span className="text-red-500 text-xs">↓{Math.abs(c.changeRate)}%</span> : ''}</h4>
            <div className="grid grid-cols-2 gap-1 text-xs">
              <div>均分:<b>{c.avgScore}</b></div><div>中位数:<b>{c.median}</b></div>
              <div>标准差:<b>{c.stdDev}</b></div><div>及格率:<b>{c.passRate}%</b></div>
              <div>优秀率:<b>{c.excellentRate}%</b></div><div>考试数:<b>{c.sessionCount}</b></div>
            </div>
            {c.weakPoints?.length > 0 && (
              <div className="mt-2 pt-2 border-t">
                <p className="text-xs text-gray-400 mb-1">薄弱知识点Top3:</p>
                {c.weakPoints.slice(0, 3).map((w: any, i: number) => (
                  <div key={i} className="text-xs flex justify-between"><span className="truncate">{w.name}</span><span className="text-red-500">{w.weakRate}%</span></div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <AnalysisExplanation notes={data.descriptions} />
    </div>
  );
}
