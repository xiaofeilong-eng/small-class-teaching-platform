import { useState, useEffect, useCallback } from 'react';
import { Search, ExternalLink, Video, FileText, BookOpen, Upload, Download, Heart, Trash2, ChevronRight, ChevronDown, Globe, School } from 'lucide-react';
import api from '@/lib/api';
import type { Grade, Subject, ClassInfo, Resource, KnowledgePoint } from '@/types';
import { cn } from '@/lib/utils';

const SMARTEDU_BASE = 'https://basic.smartedu.cn';
const TYPE_LABELS: Record<string, string> = { courseware: '课件', lesson_plan: '教案', exercise: '习题', micro_video: '微课', audio: '音频', other: '其他' };
const TYPE_ICONS: Record<string, any> = { courseware: FileText, lesson_plan: BookOpen, exercise: FileText, micro_video: Video, audio: FileText, other: FileText };

export default function ResourceHub() {
  const [tab, setTab] = useState<'smartedu' | 'local'>('smartedu');
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState(0);
  const [search, setSearch] = useState('');

  // National platform
  const [kpTree, setKpTree] = useState<KnowledgePoint[]>([]);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  // Local resources
  const [resources, setResources] = useState<Resource[]>([]);
  const [filterType, setFilterType] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({ title: '', description: '', subjectId: 0, gradeId: 0, type: 'micro_video', file: null as File | null, url: '' });

  useEffect(() => {
    api.get<Grade[]>('/data/grades').then(r => setGrades(r.data));
    api.get<Subject[]>('/data/subjects').then(r => setSubjects(r.data));
  }, []);

  // Load KP tree for national platform
  const loadKpTree = useCallback(async () => {
    if (!selectedGradeId || !selectedSubjectId || tab !== 'smartedu') return;
    const res = await api.get<KnowledgePoint[]>('/analysis/knowledge-tree', { params: { subjectId: selectedSubjectId, gradeId: selectedGradeId } });
    setKpTree(res.data);
    const ids = new Set<number>();
    res.data.forEach((n: KnowledgePoint) => ids.add(n.id));
    setExpanded(ids);
  }, [selectedGradeId, selectedSubjectId, tab]);

  useEffect(() => { loadKpTree(); }, [loadKpTree]);

  // Load local resources
  const loadResources = useCallback(async () => {
    if (tab !== 'local') return;
    const res = await api.get<{ data: Resource[]; total: number }>('/resources/list', {
      params: { search: search || undefined, subjectId: selectedSubjectId || undefined, gradeId: selectedGradeId || undefined, type: filterType || undefined, pageSize: 100 },
    });
    setResources(res.data.data);
  }, [tab, search, selectedSubjectId, selectedGradeId, filterType]);

  useEffect(() => { loadResources(); }, [loadResources]);

  const toggleExpand = (id: number) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const getSmartEduUrl = (kpName: string) => {
    const grade = grades.find(g => g.id === selectedGradeId);
    const subject = subjects.find(s => s.id === selectedSubjectId);
    return `${SMARTEDU_BASE}/syncClassroom/classroom?grade=${encodeURIComponent(grade?.name||'')}&subject=${encodeURIComponent(subject?.name||'')}&chapter=${encodeURIComponent(kpName)}`;
  };

  const renderKpNode = (node: KnowledgePoint, depth: number) => {
    const isExpanded = expanded.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isLesson = node.level === 3;
    return (
      <div key={node.id}>
        <div className={cn('flex items-center gap-2 py-2 px-2 rounded hover:bg-gray-50 text-sm', isLesson && 'bg-gray-50 border border-gray-100')} style={{ paddingLeft: depth * 18 + 8 }} onClick={() => hasChildren && toggleExpand(node.id)}>
          {hasChildren ? (isExpanded ? <ChevronDown className="h-3 w-3 text-gray-400 flex-shrink-0" /> : <ChevronRight className="h-3 w-3 text-gray-400 flex-shrink-0" />) : <span className="w-3 flex-shrink-0" />}
          <span className="flex-1 truncate">{node.name}</span>
          {isLesson && <a href={getSmartEduUrl(node.name)} target="_blank" className="flex items-center gap-1 px-2 py-0.5 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 flex-shrink-0" onClick={e => e.stopPropagation()}><Video className="h-3 w-3" /> 课程</a>}
        </div>
        {hasChildren && isExpanded && node.children!.map(c => renderKpNode(c, depth + 1))}
      </div>
    );
  };

  const uploadResource = async () => {
    if (!uploadForm.title) { alert('请填写标题'); return; }
    const fd = new FormData();
    if (uploadForm.file) fd.append('file', uploadForm.file);
    fd.append('title', uploadForm.title);
    fd.append('description', uploadForm.description);
    fd.append('subjectId', String(selectedSubjectId));
    fd.append('gradeId', String(selectedGradeId));
    fd.append('type', uploadForm.type);
    fd.append('kpIds', '[]');
    if (uploadForm.url) fd.append('fileUrl', uploadForm.url);
    await api.post('/resources/upload', fd);
    setShowUpload(false); setUploadForm({ title: '', description: '', subjectId: 0, gradeId: 0, type: 'micro_video', file: null, url: '' });
    loadResources();
  };

  const toggleFavorite = async (id: number) => { await api.post(`/resources/${id}/favorite`); loadResources(); };
  const deleteResource = async (id: number) => { if (!confirm('确定删除？')) return; await api.delete(`/resources/${id}`); loadResources(); };

  return (
    <div className="page-container">
      <h1 className="page-title">教学资源库</h1>

      {/* Tab切换 */}
      <div className="flex gap-1 border-b border-gray-200 mb-4">
        <button onClick={() => setTab('smartedu')} className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === 'smartedu' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <Globe className="h-4 w-4" /> 国家平台资源
        </button>
        <button onClick={() => setTab('local')} className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${tab === 'local' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          <School className="h-4 w-4" /> 校本自建资源
        </button>
      </div>

      {/* 筛选器 */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <select value={selectedGradeId || ''} onChange={e => setSelectedGradeId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm"><option value="">年级</option>{grades.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
        <select value={selectedSubjectId || ''} onChange={e => setSelectedSubjectId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm"><option value="">学科</option>{subjects.filter(s=>[1,3,5].includes(s.id)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {tab === 'local' && (
          <>
            <div className="relative"><Search className="h-4 w-4 absolute left-2.5 top-2.5 text-gray-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索..." className="pl-8 pr-3 py-1.5 border rounded text-sm w-40" /></div>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-3 py-1.5 border rounded text-sm"><option value="">全部类型</option>{Object.entries(TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
            <button onClick={() => setShowUpload(true)} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm"><Upload className="h-3.5 w-3.5" /> 上传</button>
          </>
        )}
      </div>

      {/* 国家平台资源 */}
      {tab === 'smartedu' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card max-h-[70vh] overflow-y-auto">
            {!selectedGradeId || !selectedSubjectId ? <div className="text-center py-16 text-gray-400">请选择年级和学科</div>
              : kpTree.length === 0 ? <div className="text-center py-16 text-gray-400">暂无知识点数据</div>
              : kpTree.map(n => renderKpNode(n, 0))}
          </div>
          <div className="card"><h3 className="font-semibold mb-3">国家平台快捷入口</h3>
            <div className="space-y-2 text-sm">
              <a href={SMARTEDU_BASE} target="_blank" className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg hover:bg-blue-100 text-blue-700"><Video className="h-4 w-4" /> 平台首页</a>
              <a href={`${SMARTEDU_BASE}/syncClassroom`} target="_blank" className="flex items-center gap-2 p-3 bg-green-50 rounded-lg hover:bg-green-100 text-green-700"><BookOpen className="h-4 w-4" /> 同步课堂</a>
              <a href={`${SMARTEDU_BASE}/syncClassroom/prepare`} target="_blank" className="flex items-center gap-2 p-3 bg-purple-50 rounded-lg hover:bg-purple-100 text-purple-700"><FileText className="h-4 w-4" /> 课前预习</a>
              <a href={`${SMARTEDU_BASE}/syncClassroom/exercise`} target="_blank" className="flex items-center gap-2 p-3 bg-orange-50 rounded-lg hover:bg-orange-100 text-orange-700"><FileText className="h-4 w-4" /> 课后练习</a>
            </div>
          </div>
        </div>
      )}

      {/* 校本自建资源 */}
      {tab === 'local' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {resources.map(r => {
            const Icon = TYPE_ICONS[r.type] || FileText;
            return (
              <div key={r.id} className="card hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3"><div className="p-2 bg-gray-100 rounded-lg"><Icon className="h-5 w-5 text-gray-600" /></div>
                  <div className="flex-1 min-w-0"><h3 className="text-sm font-medium truncate">{r.title}</h3><p className="text-xs text-gray-400">{TYPE_LABELS[r.type]} · {r.fileSize ? Math.round(r.fileSize/1024)+'KB' : ''}</p></div></div>
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                  <button onClick={() => toggleFavorite(r.id)} className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500"><Heart className="h-3.5 w-3.5" /> {r.favoriteCount}</button>
                  <a href={r.fileUrl} target="_blank" className="flex items-center gap-1 text-xs text-primary-600 hover:underline"><Download className="h-3.5 w-3.5" /> {r.downloadCount}</a>
                  <button onClick={() => deleteResource(r.id)} className="ml-auto text-xs text-gray-400 hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            );
          })}
          {resources.length === 0 && <div className="col-span-full text-center py-16 text-gray-400">暂无校本资源，点击"上传"添加</div>}
        </div>
      )}

      {showUpload && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center" onClick={() => setShowUpload(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md space-y-3" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold">上传校本资源</h3>
            <input value={uploadForm.title} onChange={e => setUploadForm({ ...uploadForm, title: e.target.value })} placeholder="标题" className="w-full px-3 py-2 border rounded text-sm" />
            <input value={uploadForm.url} onChange={e => setUploadForm({ ...uploadForm, url: e.target.value })} placeholder="链接URL（如国家平台链接）" className="w-full px-3 py-2 border rounded text-sm" />
            <textarea value={uploadForm.description} onChange={e => setUploadForm({ ...uploadForm, description: e.target.value })} placeholder="描述(可选)" className="w-full px-3 py-2 border rounded text-sm h-20" />
            <select value={uploadForm.type} onChange={e => setUploadForm({ ...uploadForm, type: e.target.value })} className="w-full px-3 py-2 border rounded text-sm">{Object.entries(TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select>
            <label className="flex items-center gap-1 px-3 py-2 border rounded text-sm cursor-pointer hover:bg-gray-50"><Upload className="h-4 w-4" /> {uploadForm.file ? uploadForm.file.name.substring(0, 20) : '上传文件(可选)'}<input type="file" className="hidden" onChange={e => e.target.files?.[0] && setUploadForm({ ...uploadForm, file: e.target.files[0] })} /></label>
            <div className="flex gap-2"><button onClick={uploadResource} className="px-4 py-2 bg-primary-600 text-white rounded text-sm">保存</button><button onClick={() => setShowUpload(false)} className="px-4 py-2 border rounded text-sm">取消</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
