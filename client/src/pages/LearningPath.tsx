import { useState, useEffect } from 'react';
import { Brain, User, Target, Clock, Loader2, Download, AlertTriangle } from 'lucide-react';
import api from '@/lib/api';
import type { Grade, Subject, ClassInfo, Student } from '@/types';
import { cn } from '@/lib/utils';

export default function LearningPath() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState(0);
  const [selectedClassId, setSelectedClassId] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Grade[]>('/data/grades').then(r => setGrades(r.data));
    api.get<Subject[]>('/data/subjects').then(r => setSubjects(r.data));
  }, []);

  // 年级变化→加载班级
  useEffect(() => {
    if (!selectedGradeId) { setClasses([]); setSelectedClassId(0); return; }
    api.get<ClassInfo[]>('/data/classes', { params: { gradeId: selectedGradeId } }).then(r => setClasses(r.data));
  }, [selectedGradeId]);

  // 班级变化→加载学生列表
  useEffect(() => {
    if (!selectedClassId) { setStudents([]); return; }
    api.get<{ data: Student[] }>('/admin/students', { params: { classId: selectedClassId, pageSize: 200 } }).then(r => setStudents(r.data.data));
  }, [selectedClassId]);

  // 学号搜索
  useEffect(() => {
    if (studentSearch.length < 2) return;
    const timer = setTimeout(async () => {
      const res = await api.get<{ data: Student[] }>('/admin/students', { params: { pageSize: 200, classId: selectedClassId || undefined } });
      const filtered = res.data.data.filter(s => s.studentNo.includes(studentSearch));
      setStudents(filtered);
      // 精确匹配自动填充年级班级
      const exact = res.data.data.find(s => s.studentNo === studentSearch);
      if (exact && studentSearch.length >= 6) {
        setSelectedGradeId(exact.gradeId);
        setSelectedClassId(exact.classId);
      }
      setShowStudentDropdown(true);
    }, 200);
    return () => clearTimeout(timer);
  }, [studentSearch]);

  const selectStudent = (s: Student) => {
    setSelectedStudent(s);
    setStudentSearch(s.studentNo);
    setShowStudentDropdown(false);
  };

  const generate = async () => {
    if (!selectedStudent) { setError('请先选择学生'); return; }
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await api.post('/ai/learning-path', { studentId: selectedStudent.id, subjectId: selectedSubjectId || undefined });
      setResult(res.data);
    } catch (e: any) { setError(e.response?.data?.error || '生成失败'); }
    setLoading(false);
  };

  const lp = result?.learningPath;
  const typeColors: Record<string, string> = {
    '学困生': 'bg-red-100 text-red-700 border-red-200',
    '中等生': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    '优等生': 'bg-green-100 text-green-700 border-green-200',
  };

  const exportMD = () => {
    if (!lp) return;
    let md = `# ${result.student.studentNo} AI学习路径\n\n**类型**: ${lp.studentType}\n\n**建议**: ${lp.overallAdvice}\n\n---\n\n`;
    lp.steps?.forEach((s: any) => {
      md += `## ${s.order}. ${s.kpName}\n- 原因: ${s.reason}\n- 时间: ${s.estimatedTime}\n`;
      s.suggestedActions?.forEach((a: string) => md += `- [ ] ${a}\n`);
      md += '\n';
    });
    const blob = new Blob([md], { type: 'text/markdown' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `学习路径_${result.student.studentNo}.md`; a.click();
  };

  return (
    <div className="page-container">
      <h1 className="page-title">AI 学习路径规划</h1>
      <p className="text-sm text-gray-500 mb-4">AI基于学生的薄弱知识点和知识关联，生成个性化分步学习方案</p>

      <div className="flex gap-2 mb-6 flex-wrap items-end">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">年级</label>
          <select value={selectedGradeId || ''} onChange={e => { setSelectedGradeId(Number(e.target.value)); setSelectedClassId(0); setSelectedStudent(null); }} className="px-3 py-2 border rounded text-sm">
            <option value="">选择年级</option>{grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">班级</label>
          <select value={selectedClassId || ''} onChange={e => { setSelectedClassId(Number(e.target.value)); setSelectedStudent(null); }} className="px-3 py-2 border rounded text-sm" disabled={!selectedGradeId}>
            <option value="">{selectedGradeId ? '选择班级' : '先选年级'}</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">学科(可选)</label>
          <select value={selectedSubjectId || ''} onChange={e => setSelectedSubjectId(Number(e.target.value))} className="px-3 py-2 border rounded text-sm">
            <option value="">全部学科</option>
            {subjects.filter(s=>[1,3,5].includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="relative">
          <label className="text-xs text-gray-500 mb-1 block">学生</label>
          <input value={studentSearch} onChange={e => setStudentSearch(e.target.value)} onFocus={() => students.length > 0 && setShowStudentDropdown(true)}
            placeholder={selectedClassId ? `搜索或选择(${students.length}人)...` : '先选年级班级或输入学号'}
            className="w-52 px-3 py-2 border rounded text-sm" />
          {showStudentDropdown && students.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {students.map(s => (
                <button key={s.id} onClick={() => selectStudent(s)} className={cn('w-full text-left px-3 py-2 text-sm hover:bg-gray-50', selectedStudent?.id === s.id && 'bg-primary-50 text-primary-700')}>
                  <span className="font-mono">{s.studentNo}</span>
                  <span className="text-xs text-gray-400 ml-2">{s.grade?.name} {s.class?.name}</span>
                </button>
              ))}
            </div>
          )}
          {showStudentDropdown && students.length === 0 && selectedClassId > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg p-3 text-sm text-gray-400">该班级暂无学生</div>
          )}
          {showStudentDropdown && <div className="fixed inset-0 z-0" onClick={() => setShowStudentDropdown(false)} />}
        </div>
        <button onClick={generate} disabled={loading || !selectedStudent} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700 disabled:opacity-50 flex items-center gap-1">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> 分析中...</> : <><Brain className="h-4 w-4" /> 生成学习路径</>}
        </button>
      </div>

      {selectedStudent && <p className="text-xs text-primary-600 mb-2">已选: {selectedStudent.studentNo} · {selectedStudent.grade?.name} {selectedStudent.class?.name}</p>}

      {error && <div className="card bg-red-50 text-red-600 text-sm mb-4">{error}</div>}
      {!result && !loading && <div className="card text-center py-16 text-gray-400"><Brain className="h-12 w-12 mx-auto mb-3 text-gray-300" /><p>选择学生后点击生成，AI分析薄弱知识点并规划个性化学习方案</p></div>}
      {loading && <div className="card text-center py-16"><Loader2 className="h-10 w-10 animate-spin text-primary-600 mx-auto mb-3" /><p className="text-sm text-gray-500">AI分析中：薄弱点→关联知识点→规划路径</p></div>}

      {result && lp && (
        <div className="space-y-6">
          <div className="card flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary-50"><User className="h-6 w-6 text-primary-600" /></div>
            <div className="flex-1"><h2 className="text-lg font-semibold">{result.student.studentNo}</h2><p className="text-sm text-gray-500">{result.student.grade} {result.student.className}</p></div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${typeColors[lp.studentType] || ''}`}>{lp.studentType}</span>
            <button onClick={exportMD} className="flex items-center gap-1 px-3 py-1.5 border rounded text-xs hover:bg-gray-50"><Download className="h-3.5 w-3.5" /> 导出</button>
          </div>
          {lp.source === 'fallback' && (
            <div className="card bg-yellow-50 border-yellow-300 text-sm text-yellow-800 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              <span>未配置AI大模型，当前为本地基础分析。请前往 <b>AI厂商管理</b> 配置API Key 以启用AI深度分析。</span>
            </div>
          )}
          <div className="card bg-blue-50 border-blue-200"><div className="flex items-center gap-2 mb-2"><Target className="h-5 w-5 text-blue-600" /><h3 className="font-semibold text-blue-800">总体建议</h3></div><p className="text-sm text-blue-700">{lp.overallAdvice}</p></div>
          <div className="space-y-4">
            {lp.steps?.map((step: any, i: number) => (
              <div key={i} className="card border-l-4 border-l-primary-500 hover:shadow-md">
                <div className="flex items-center gap-3 mb-2"><span className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center text-sm font-bold">{step.order}</span>
                  <div><h4 className="font-semibold">{step.kpName}</h4>{step.subjectName && <span className="text-xs text-gray-400">{step.subjectName}</span>}</div>
                  <span className="ml-auto flex items-center gap-1 text-xs text-gray-400"><Clock className="h-3.5 w-3.5" />{step.estimatedTime}</span></div>
                <p className="text-sm text-gray-600 mb-2 ml-11">{step.reason}</p>
                <div className="ml-11 space-y-1">{step.suggestedActions?.map((action: string, j: number) => (
                  <div key={j} className="flex items-start gap-2 text-sm text-gray-700"><input type="checkbox" className="mt-1 rounded" /><span>{action}</span></div>
                ))}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
