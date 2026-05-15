import { useState, useEffect, useCallback } from 'react';
import { Save, Check, WifiOff, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { validateRequired } from '@/lib/validation';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { saveOfflineWeakness } from '@/stores/offlineStore';
import type { Grade, Subject, ClassInfo, Student, KnowledgePoint } from '@/types';
import { MASTERY_LABELS } from '@/types';

export default function WeaknessRecord() {
  const { isOnline } = useOfflineSync();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [kpTree, setKpTree] = useState<KnowledgePoint[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [selectedGradeId, setSelectedGradeId] = useState<number>(0);
  const [selectedClassId, setSelectedClassId] = useState<number>(0);
  const [selectedKpId, setSelectedKpId] = useState<number>(0);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [masteryLevel, setMasteryLevel] = useState<string>('not_mastered');
  const [remark, setRemark] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedOffline, setSavedOffline] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    Promise.all([
      api.get<Grade[]>('/data/grades'),
      api.get<Subject[]>('/data/subjects'),
    ]).then(([gRes, sRes]) => {
      setGrades(gRes.data);
      setSubjects(sRes.data);
    });
  }, []);

  // 加载班级
  useEffect(() => {
    if (selectedGradeId) {
      api.get<ClassInfo[]>('/data/classes', { params: { gradeId: selectedGradeId } })
        .then((res) => setClasses(res.data));
    }
  }, [selectedGradeId]);

  // 加载学生
  useEffect(() => {
    if (selectedClassId) {
      api.get<{ data: Student[] }>('/admin/students', {
        params: { classId: selectedClassId, pageSize: 200 },
      }).then((res) => setStudents(res.data.data));
    }
  }, [selectedClassId]);

  // 加载知识点树
  useEffect(() => {
    if (selectedSubjectId && selectedGradeId) {
      api.get<KnowledgePoint[]>('/analysis/knowledge-tree', {
        params: { subjectId: selectedSubjectId, gradeId: selectedGradeId },
      }).then((res) => setKpTree(res.data));
    }
  }, [selectedSubjectId, selectedGradeId]);

  const submit = async () => {
    const errs = validateRequired({ kp: selectedKpId, students: selectedStudentIds.length }, ['kp', 'students']);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    // 离线模式：保存到 IndexedDB
    if (!isOnline) {
      await saveOfflineWeakness({
        studentIds: selectedStudentIds,
        kpId: selectedKpId,
        subjectId: selectedSubjectId,
        masteryLevel,
        remark,
      });
      setSavedOffline(true);
      setTimeout(() => setSavedOffline(false), 3000);
      setSelectedStudentIds([]);
      setRemark('');
      return;
    }

    // 在线模式：直接提交
    try {
      await api.post('/analysis/weakness-record', {
        studentIds: selectedStudentIds,
        kpId: selectedKpId,
        subjectId: selectedSubjectId,
        masteryLevel,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      setSelectedStudentIds([]);
      setRemark('');
    } catch (e: any) {
      alert(e.response?.data?.error || '保存失败');
    }
  };

  const toggleStudent = (id: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const selectAll = () => {
    if (selectedStudentIds.length === students.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(students.map((s) => s.id));
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">薄弱点记录</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 左侧：筛选 */}
        <div className="card space-y-4">
          <h2 className="text-base font-semibold">筛选条件</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">学科</label>
              <select value={selectedSubjectId || ''} onChange={(e) => setSelectedSubjectId(Number(e.target.value))} className="w-full px-3 py-2 border rounded text-sm">
                <option value="">选择学科</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">年级</label>
              <select value={selectedGradeId || ''} onChange={(e) => setSelectedGradeId(Number(e.target.value))} className="w-full px-3 py-2 border rounded text-sm">
                <option value="">选择年级</option>
                {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">班级</label>
              <select value={selectedClassId || ''} onChange={(e) => setSelectedClassId(Number(e.target.value))} className="w-full px-3 py-2 border rounded text-sm">
                <option value="">选择班级</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          {/* 知识点选择 */}
          {kpTree.length > 0 && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">知识点</label>
              <KpSelector tree={kpTree} selectedId={selectedKpId} onSelect={setSelectedKpId} />
            </div>
          )}

          {/* 掌握等级 */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">掌握程度</label>
            <div className="flex gap-2">
              {Object.entries(MASTERY_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setMasteryLevel(key)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                    masteryLevel === key
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-xs text-gray-500 mb-1">备注（可选）</label>
            <textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full px-3 py-2 border rounded text-sm h-20 resize-none"
              placeholder="补充说明..."
            />
          </div>

          {!isOnline && (
            <div className="flex items-center gap-2 text-xs text-orange-600 bg-orange-50 rounded-lg px-3 py-2">
              <WifiOff className="h-3.5 w-3.5" />
              当前处于离线模式，数据将保存在本地，联网后自动同步
            </div>
          )}
          <button
            onClick={submit}
            disabled={saved || savedOffline}
            className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium ${
              saved || savedOffline ? 'bg-green-600 text-white' : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            {saved ? <><Check className="h-4 w-4" /> 已保存</>
              : savedOffline ? <><Check className="h-4 w-4" /> 已保存到本地</>
              : <><Save className="h-4 w-4" /> 确认录入</>}
          </button>
        </div>

        {/* 右侧：学生列表 */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">选择学生</h2>
            {students.length > 0 && (
              <button onClick={selectAll} className="text-xs text-primary-600">
                {selectedStudentIds.length === students.length ? '取消全选' : '全选'}
              </button>
            )}
          </div>
          {selectedStudentIds.length > 0 && (
            <p className="text-xs text-primary-600 mb-2">已选 {selectedStudentIds.length} 名学生</p>
          )}
          {students.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">请先选择班级</p>
          ) : (
            <div className="max-h-96 overflow-y-auto space-y-1">
              {students.map((s) => (
                <label
                  key={s.id}
                  className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer text-sm transition-colors ${
                    selectedStudentIds.includes(s.id) ? 'bg-primary-50 border border-primary-200' : 'hover:bg-gray-50 border border-transparent'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(s.id)}
                    onChange={() => toggleStudent(s.id)}
                    className="rounded"
                  />
                  <span className="font-mono text-xs">{s.studentNo}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== 知识点级联选择器 ====================
function KpSelector({ tree, selectedId, onSelect }: {
  tree: KnowledgePoint[]; selectedId: number; onSelect: (id: number) => void;
}) {
  return (
    <div className="max-h-48 overflow-y-auto border rounded p-2 space-y-0.5">
      {tree.map((node) => (
        <KpNode key={node.id} node={node} selectedId={selectedId} onSelect={onSelect} depth={0} />
      ))}
    </div>
  );
}

function KpNode({ node, selectedId, onSelect, depth }: {
  node: KnowledgePoint; selectedId: number; onSelect: (id: number) => void; depth: number;
}) {
  const isSelected = selectedId === node.id;
  return (
    <>
      <button
        onClick={() => onSelect(node.id)}
        className={`w-full text-left px-2 py-1 rounded text-xs transition-colors ${
          isSelected ? 'bg-primary-100 text-primary-700 font-medium' : 'hover:bg-gray-50'
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {depth > 0 && '├ '}
        {node.name}
        {!node.isLeaf && ' ▸'}
      </button>
      {node.children?.map((child) => (
        <KpNode key={child.id} node={child} selectedId={selectedId} onSelect={onSelect} depth={depth + 1} />
      ))}
    </>
  );
}
