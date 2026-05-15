import { useState } from 'react';
import { X, FileText, User, Loader2, Download } from 'lucide-react';
import api from '@/lib/api';
import ReactMarkdown from 'react-markdown';

interface Props {
  type: 'class' | 'student';
  sessionId?: number;
  studentId?: number;
  subjectId?: number;
  onClose: () => void;
}

export default function AiReportModal({ type, sessionId, studentId, subjectId, onClose }: Props) {
  const [report, setReport] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<any>(null);

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      if (type === 'class') {
        const res = await api.post('/ai/class-report', { sessionId });
        setReport(res.data.report);
        setStats(res.data.stats);
      } else {
        const res = await api.post('/ai/student-report', { studentId, subjectId });
        setReport(res.data.report);
      }
    } catch (e: any) {
      setError(e.response?.data?.error || '生成失败');
    } finally {
      setLoading(false);
    }
  };

  const exportDoc = () => {
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type === 'class' ? '班级' : '学生'}_分析报告_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl w-full max-w-3xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            {type === 'class' ? (
              <FileText className="h-5 w-5 text-primary-600" />
            ) : (
              <User className="h-5 w-5 text-primary-600" />
            )}
            <h2 className="text-lg font-semibold">
              {type === 'class' ? '班级学情分析报告' : '学生个人学习报告'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {report && (
              <button onClick={exportDoc} className="flex items-center gap-1 px-2 py-1 text-xs border rounded hover:bg-gray-50">
                <Download className="h-3.5 w-3.5" /> 导出
              </button>
            )}
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!report && !loading && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">
                {type === 'class'
                  ? '基于考试数据，AI 将自动分析班级整体学情、薄弱知识点，并生成针对性教学建议'
                  : '基于学生历史学习数据，AI 将生成个性化学习诊断报告'}
              </p>
              {stats && (
                <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto mb-4">
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-blue-600">{stats.avgScore}</p>
                    <p className="text-xs text-gray-500">平均分</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-green-600">{stats.passRate}%</p>
                    <p className="text-xs text-gray-500">及格率</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-purple-600">{stats.excellentRate}%</p>
                    <p className="text-xs text-gray-500">优秀率</p>
                  </div>
                </div>
              )}
              <button
                onClick={generate}
                className="px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                🪄 AI 智能生成报告
              </button>
              <p className="text-xs text-gray-400 mt-2">由 DeepSeek 大模型驱动</p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 text-primary-600 animate-spin mb-3" />
              <p className="text-sm text-gray-500">AI 正在分析数据，生成报告中...</p>
              <p className="text-xs text-gray-400 mt-1">预计需要 5-15 秒</p>
            </div>
          )}

          {error && (
            <div className="text-center py-8">
              <p className="text-red-500 mb-2">{error}</p>
              <button onClick={generate} className="text-sm text-primary-600 hover:underline">重试</button>
            </div>
          )}

          {report && !loading && (
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{report}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
