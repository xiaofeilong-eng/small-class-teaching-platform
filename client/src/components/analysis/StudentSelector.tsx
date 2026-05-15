import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronDown, X } from 'lucide-react';
import api from '@/lib/api';
import type { Student } from '@/types';
import { cn } from '@/lib/utils';

interface Props {
  onSelect: (student: Student) => void;
  selectedStudentId?: number;
  gradeId?: number;
  classId?: number;
  onGradeClassMatched?: (gradeId: number, classId: number) => void;
}

export default function StudentSelector({ onSelect, selectedStudentId, gradeId, classId, onGradeClassMatched }: Props) {
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selected, setSelected] = useState<Student | null>(null);
  const [loading, setLoading] = useState(false);

  // 加载班级全部学生
  const loadClassStudents = useCallback(async () => {
    if (!gradeId || !classId) return;
    setLoading(true);
    try {
      const res = await api.get<{ data: Student[] }>('/admin/students', { params: { gradeId, classId, pageSize: 200 } });
      setStudents(res.data.data);
    } finally { setLoading(false); }
  }, [gradeId, classId]);

  useEffect(() => { if (gradeId && classId) loadClassStudents(); }, [gradeId, classId, loadClassStudents]);

  // 学号搜索（输入2位以上触发）
  useEffect(() => {
    if (search.length < 2) { if (gradeId && classId) loadClassStudents(); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        // 先尝试精确匹配学号
        const exactRes = await api.get<{ data: Student[] }>('/admin/students', { params: { pageSize: 200, gradeId, classId } });
        const filtered = exactRes.data.data.filter((s) => s.studentNo.includes(search));
        setStudents(filtered);

        // 如果精确匹配到唯一学生且输入长度>=6，自动匹配年级班级
        const exactMatch = exactRes.data.data.find((s) => s.studentNo === search);
        if (exactMatch && search.length >= 6 && onGradeClassMatched) {
          onGradeClassMatched(exactMatch.gradeId, exactMatch.classId);
        }
        setShowDropdown(true);
      } finally { setLoading(false); }
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSelect = (s: Student) => {
    setSelected(s);
    setSearch(s.studentNo);
    setShowDropdown(false);
    onSelect(s);
    if (onGradeClassMatched) onGradeClassMatched(s.gradeId, s.classId);
  };

  const handleClear = () => {
    setSelected(null);
    setSearch('');
    if (gradeId && classId) loadClassStudents();
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="h-4 w-4 absolute left-3 top-2.5 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onFocus={() => { if (students.length > 0) setShowDropdown(true); }}
          placeholder={gradeId && classId ? `搜索或选择${students.length}名学生...` : '输入学号搜索...'}
          className="w-full pl-9 pr-8 py-2 border rounded-lg text-sm"
        />
        {selected && (
          <button onClick={handleClear} className="absolute right-2 top-2.5 text-gray-400 hover:text-gray-600">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 下拉列表 */}
      {showDropdown && (
        <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-56 overflow-y-auto">
          {loading ? (
            <div className="px-3 py-4 text-center text-sm text-gray-400">加载中...</div>
          ) : students.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-gray-400">
              {search.length >= 2 ? '未找到匹配学号' : '请先选择年级和班级'}
            </div>
          ) : (
            students.map((s) => (
              <button
                key={s.id}
                onClick={() => handleSelect(s)}
                className={cn(
                  'w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center justify-between',
                  selected?.id === s.id && 'bg-primary-50 text-primary-700',
                )}
              >
                <span className="font-mono">{s.studentNo}</span>
                <span className="text-xs text-gray-400">{s.grade?.name} {s.class?.name}</span>
              </button>
            ))
          )}
        </div>
      )}

      {/* 点击外部关闭下拉 */}
      {showDropdown && <div className="fixed inset-0 z-0" onClick={() => setShowDropdown(false)} />}

      {selected && (
        <p className="text-xs text-gray-500 mt-1">{selected.grade?.name} {selected.class?.name}</p>
      )}
    </div>
  );
}
