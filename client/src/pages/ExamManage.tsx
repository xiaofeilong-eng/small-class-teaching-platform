import { useState, useEffect, useCallback } from 'react';
import { Plus, Upload, Eye, Trash2, Download, AlertCircle, CheckCircle } from 'lucide-react';
import api from '@/lib/api';
import { validateRequired, fieldClass } from '@/lib/validation';
import type { Grade, Subject, ClassInfo, ExamSession } from '@/types';
import { TEST_TYPE_LABELS, TEST_TYPE_COLORS } from '@/types';

export default function ExamManage() {
  const [view, setView] = useState<'list' | 'create' | 'upload' | 'results'>('list');
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [filterGradeId, setFilterGradeId] = useState<number>(0);
  const [filterSubjectId, setFilterSubjectId] = useState<number>(0);
  const [selectedSession, setSelectedSession] = useState<ExamSession | null>(null);
  const [results, setResults] = useState<any>(null);

  const refresh = useCallback(async () => {
    const [sRes, gRes, subRes, cRes] = await Promise.all([
      api.get<ExamSession[]>('/exam/sessions', {
        params: { gradeId: filterGradeId || undefined, subjectId: filterSubjectId || undefined },
      }),
      api.get<Grade[]>('/data/grades'),
      api.get<Subject[]>('/data/subjects'),
      api.get<ClassInfo[]>('/data/classes'),
    ]);
    setSessions(sRes.data);
    setGrades(gRes.data);
    setSubjects(subRes.data);
    setClasses(cRes.data);
  }, [filterGradeId, filterSubjectId]);

  useEffect(() => { refresh(); }, [refresh]);

  const deleteSession = async (id: number) => {
    if (!confirm('确定删除该考试场次？所有关联数据将被删除。')) return;
    await api.delete(`/exam/sessions/${id}`);
    refresh();
  };

  const viewResults = async (session: ExamSession) => {
    const res = await api.get(`/exam/sessions/${session.id}/results`);
    setResults(res.data);
    setSelectedSession(session);
    setView('results');
  };

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <h1 className="page-title mb-0">成绩管理</h1>
        <div className="flex gap-2">
          <button onClick={() => { setView('list'); setResults(null); }} className="px-3 py-2 text-sm border rounded-lg hover:bg-gray-50">列表</button>
          <button onClick={() => setView('create')} className="flex items-center gap-1 px-3 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700">
            <Plus className="h-4 w-4" /> 新建考试
          </button>
        </div>
      </div>

      {view === 'list' && (
        <>
          <div className="flex gap-2 mb-4">
            <select value={filterGradeId || ''} onChange={(e) => setFilterGradeId(Number(e.target.value) || 0)} className="px-3 py-1.5 border rounded text-sm">
              <option value="">全部年级</option>
              {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
            <select value={filterSubjectId || ''} onChange={(e) => setFilterSubjectId(Number(e.target.value) || 0)} className="px-3 py-1.5 border rounded text-sm">
              <option value="">全部学科</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="card">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">暂无考试记录</div>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-800">{s.name}</p>
                      <p className="text-xs text-gray-400">
                        {s.subject?.name} · {s.grade?.name}{s.class?.name} · {new Date(s.testDate).toLocaleDateString('zh-CN')}
                        {s.testType && <span className={`ml-1 px-1.5 py-0.5 rounded text-xs ${TEST_TYPE_COLORS[s.testType] || ''}`}>{TEST_TYPE_LABELS[s.testType] || s.testType}</span>}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => { setSelectedSession(s); setView('upload'); }} className="flex items-center gap-1 px-2 py-1 text-xs text-primary-600 hover:bg-primary-50 rounded">
                        <Upload className="h-3 w-3" /> 上传成绩
                      </button>
                      <button onClick={() => viewResults(s)} className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:bg-gray-50 rounded">
                        <Eye className="h-3 w-3" /> 查看
                      </button>
                      <button onClick={() => deleteSession(s.id)} className="flex items-center gap-1 px-2 py-1 text-xs text-red-500 hover:bg-red-50 rounded">
                        <Trash2 className="h-3 w-3" /> 删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {view === 'create' && (
        <CreateSession
          grades={grades}
          subjects={subjects}
          classes={classes}
          onCreated={() => { setView('list'); refresh(); }}
          onCancel={() => setView('list')}
        />
      )}

      {view === 'upload' && selectedSession && (
        <ExcelUploader
          session={selectedSession}
          onDone={() => { setView('list'); refresh(); }}
          onCancel={() => setView('list')}
        />
      )}

      {view === 'results' && results && (
        <ResultsView results={results} onBack={() => setView('list')} />
      )}
    </div>
  );
}

// ==================== 创建考试场次 ====================
function CreateSession({ grades, subjects, classes, onCreated, onCancel }: {
  grades: Grade[]; subjects: Subject[]; classes: ClassInfo[]; onCreated: () => void; onCancel: () => void;
}) {
  const [form, setForm] = useState({ name: '', subjectId: 0, gradeId: 0, classId: 0, testType: 'unit_quiz', testDate: '' });
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const autoGenerateName = () => {
    const grade = grades.find((g) => g.id === form.gradeId);
    const subject = subjects.find((s) => s.id === form.subjectId);
    if (grade && subject) {
      const now = new Date();
      const year = now.getFullYear();
      const nextYear = year + 1;
      const semester = now.getMonth() < 8 ? '下学期' : '上学期';
      const schoolYear = now.getMonth() < 8 ? `${year - 1}-${year}` : `${year}-${nextYear}`;
      setForm({ ...form, name: `${grade.name} ${schoolYear} ${semester} ${subject.name}测试` });
    }
  };

  useEffect(() => { if (form.gradeId && form.subjectId) autoGenerateName(); }, [form.gradeId, form.subjectId]);

  const submit = async () => {
    const errs = validateRequired(form, ['name', 'subjectId', 'gradeId', 'classId']);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    await api.post('/exam/sessions', form);
    onCreated();
  };

  const filteredClasses = classes.filter((c) => c.gradeId === form.gradeId);

  return (
    <div className="card max-w-lg">
      <h2 className="text-lg font-semibold mb-4">新建考试场次</h2>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">年级</label>
            <select value={form.gradeId || ''} onChange={(e) => setForm({ ...form, gradeId: Number(e.target.value), classId: 0 })} className="w-full px-3 py-2 border rounded text-sm">
              <option value="">选择年级</option>
              {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">学科</label>
            <select value={form.subjectId || ''} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })} className="w-full px-3 py-2 border rounded text-sm">
              <option value="">选择学科</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">班级</label>
            <select value={form.classId || ''} onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })} className="w-full px-3 py-2 border rounded text-sm">
              <option value="">选择班级</option>
              {filteredClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">考试日期</label>
            <input type="date" value={form.testDate} onChange={(e) => setForm({ ...form, testDate: e.target.value })} className="w-full px-3 py-2 border rounded text-sm" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">考试类型</label>
            <select value={form.testType} onChange={(e) => setForm({ ...form, testType: e.target.value })} className="w-full px-3 py-2 border rounded text-sm">
              <option value="unit_quiz">单元小测</option>
              <option value="classroom_test">课堂测试</option>
              <option value="comprehensive">阶段综合</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">考试名称</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="如：二年级 2024-2025 下学期 数学测试" className="w-full px-3 py-2 border rounded text-sm" />
        </div>
        <div className="flex gap-2 pt-2">
          <button onClick={submit} className="px-4 py-2 bg-primary-600 text-white rounded text-sm">创建</button>
          <button onClick={onCancel} className="px-4 py-2 border rounded text-sm">取消</button>
        </div>
      </div>
    </div>
  );
}

// ==================== Excel 上传 ====================
function ExcelUploader({ session, onDone, onCancel }: { session: ExamSession; onDone: () => void; onCancel: () => void }) {
  const [step, setStep] = useState<'upload' | 'mapping' | 'importing' | 'done'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [questionCols, setQuestionCols] = useState<Array<{ label: string; maxScore: number }>>([]);
  const [importResult, setImportResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleFile = async (f: File) => {
    setFile(f);
    setError('');
    const formData = new FormData();
    formData.append('file', f);
    try {
      const res = await api.post('/exam/upload/preview', formData);
      setPreview(res.data);

      // 自动识别题号列
      const scoreCols = res.data.headers.filter((h: string) =>
        /^(第?\d+|Q\d+|题\d+|[一二三四五六七八九十]+)/.test(h) && h !== '学号' && h !== 'studentNo',
      );
      setQuestionCols(scoreCols.map((col: string) => ({ label: col, maxScore: 5 })));
      setStep('mapping');
    } catch (e: any) {
      setError(e.response?.data?.error || '上传失败');
    }
  };

  const doImport = async () => {
    setStep('importing');
    try {
      const res = await api.post('/exam/import', {
        sessionId: session.id,
        questionColumns: questionCols,
        filePath: preview.filePath,
      });
      setImportResult(res.data);
      setStep('done');
    } catch (e: any) {
      setError(e.response?.data?.error || '导入失败');
      setStep('mapping');
    }
  };

  return (
    <div className="card max-w-3xl">
      <h2 className="text-lg font-semibold mb-2">上传成绩 - {session.name}</h2>

      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-4">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      {step === 'upload' && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <Upload className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500 mb-2">拖拽或点击上传 Excel 成绩表 (.xlsx)</p>
          <p className="text-xs text-gray-400 mb-4">文件需包含：学号列、各题得分列、总分列</p>
          <label className="inline-flex items-center gap-1 px-4 py-2 bg-primary-600 text-white rounded text-sm cursor-pointer hover:bg-primary-700">
            <Upload className="h-4 w-4" /> 选择文件
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
          </label>
        </div>
      )}

      {step === 'mapping' && preview && (
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-600">已识别 {preview.totalRows} 条数据</p>
            {preview.errors.length > 0 && (
              <div className="mt-2 text-xs text-red-500">
                {preview.errors.map((e: any, i: number) => (
                  <p key={i}>第{e.row}行: {e.message}</p>
                ))}
              </div>
            )}
          </div>

          {/* 预览 */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border">
              <thead>
                <tr className="bg-gray-50">
                  {preview.headers.map((h: string) => (
                    <th key={h} className="px-2 py-1 border text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.preview.map((row: any, i: number) => (
                  <tr key={i}>
                    {preview.headers.map((h: string) => (
                      <td key={h} className="px-2 py-1 border">{row[h]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 题目分值设置 */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">题目分值设置</p>
            <div className="grid grid-cols-4 gap-2">
              {questionCols.map((col, i) => (
                <div key={col.label} className="flex items-center gap-1">
                  <span className="text-xs text-gray-500 w-16 truncate">{col.label}</span>
                  <input
                    type="number"
                    value={col.maxScore}
                    onChange={(e) => {
                      const newCols = [...questionCols];
                      newCols[i] = { ...col, maxScore: Number(e.target.value) };
                      setQuestionCols(newCols);
                    }}
                    className="w-16 px-2 py-1 border rounded text-xs"
                    min="0"
                    step="0.5"
                  />
                  <span className="text-xs text-gray-400">分</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={doImport} className="px-4 py-2 bg-primary-600 text-white rounded text-sm">确认导入</button>
            <button onClick={onCancel} className="px-4 py-2 border rounded text-sm">取消</button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div className="text-center py-8">
          <div className="animate-spin h-8 w-8 border-2 border-primary-600 border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm text-gray-500">正在导入成绩数据...</p>
        </div>
      )}

      {step === 'done' && importResult && (
        <div className="text-center py-8">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
          <p className="text-lg font-medium text-gray-800">导入完成</p>
          <p className="text-sm text-gray-500 mt-1">
            成功 {importResult.successCount} 条，失败 {importResult.errorCount} 条
          </p>
          {importResult.errors.length > 0 && (
            <div className="mt-3 text-left max-h-32 overflow-y-auto">
              {importResult.errors.map((e: any, i: number) => (
                <p key={i} className="text-xs text-red-500">第{e.row}行: {e.message}</p>
              ))}
            </div>
          )}
          <button onClick={onDone} className="mt-4 px-4 py-2 bg-primary-600 text-white rounded text-sm">完成</button>
        </div>
      )}
    </div>
  );
}

// ==================== 成绩查看 ====================
function ResultsView({ results, onBack }: { results: any; onBack: () => void }) {
  const s = results.session;
  const questions = results.questions || [];
  const students = results.students || [];

  const exportCSV = () => {
    let csv = '学号,' + questions.map((q: any) => `第${q.sortOrder}题(${q.maxScore}分)`).join(',') + ',总分\n';
    students.forEach((st: any) => {
      const row = [st.studentNo];
      questions.forEach((q: any) => row.push(st.scores[q.id] || 0));
      row.push(st.total);
      csv += row.join(',') + '\n';
    });
    const blob = new Blob(['﻿' + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${s.name}_成绩.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold">{s.name}</h2>
          <p className="text-sm text-gray-500">{s.subject} · {s.grade}{s.class}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCSV} className="flex items-center gap-1 px-3 py-1.5 border rounded text-sm hover:bg-gray-50">
            <Download className="h-3.5 w-3.5" /> 导出CSV
          </button>
          <button onClick={onBack} className="px-3 py-1.5 border rounded text-sm">返回</button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="px-3 py-2 text-left">学号</th>
              {questions.map((q: any) => (
                <th key={q.id} className="px-3 py-2 text-center w-20">
                  <div className="text-xs text-gray-500">第{q.sortOrder}题</div>
                  <div className="text-xs text-gray-400">(满分{q.maxScore})</div>
                </th>
              ))}
              <th className="px-3 py-2 text-center w-20 font-semibold">总分</th>
            </tr>
          </thead>
          <tbody>
            {students.map((st: any) => (
              <tr key={st.studentId} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-3 py-2 font-mono text-xs">{st.studentNo}</td>
                {questions.map((q: any) => {
                  const score = st.scores[q.id] || 0;
                  const maxScore = Number(q.maxScore);
                  return (
                    <td key={q.id} className={`px-3 py-2 text-center ${score < maxScore ? 'text-red-600' : 'text-green-600'}`}>
                      {score}
                    </td>
                  );
                })}
                <td className="px-3 py-2 text-center font-semibold">{st.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
