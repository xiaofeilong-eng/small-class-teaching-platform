import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import type { Grade, Subject, ClassInfo, Student, User } from '@/types';

type Tab = 'grades' | 'subjects' | 'classes' | 'students' | 'knowledge' | 'system' | 'users';

export default function AdminPanel() {
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState<Tab>('grades');

  const tabs: { key: Tab; label: string; adminOnly?: boolean }[] = [
    { key: 'grades', label: '年级管理' },
    { key: 'subjects', label: '学科管理' },
    { key: 'classes', label: '班级管理' },
    { key: 'students', label: '学生管理' },
    { key: 'knowledge', label: '知识点管理' },
    { key: 'system', label: '系统配置', adminOnly: true },
    { key: 'users', label: '用户管理', adminOnly: true },
  ];

  return (
    <div className="page-container">
      <h1 className="page-title">系统管理</h1>
      <div className="card">
        <div className="flex gap-1 border-b border-gray-200 mb-6">
          {tabs
            .filter((t) => !t.adminOnly || user?.role === 'admin')
            .map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === t.key
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {t.label}
              </button>
            ))}
        </div>
        {activeTab === 'grades' && <GradeManager />}
        {activeTab === 'subjects' && <SubjectManager />}
        {activeTab === 'classes' && <ClassManager />}
        {activeTab === 'students' && <StudentManager />}
        {activeTab === 'knowledge' && <KpManager />}
        {activeTab === 'system' && <SystemConfigManager />}
        {activeTab === 'users' && <UserManager />}
      </div>
    </div>
  );
}

// ==================== 通用内联编辑组件 ====================
function InlineEdit({ value, onSave, onCancel }: { value: string; onSave: (v: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <div className="flex items-center gap-1">
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        className="px-2 py-1 border rounded text-sm w-32"
        autoFocus
      />
      <button onClick={() => onSave(v)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Save className="h-4 w-4" /></button>
      <button onClick={onCancel} className="p-1 text-gray-400 hover:bg-gray-50 rounded"><X className="h-4 w-4" /></button>
    </div>
  );
}

// ==================== 年级管理 ====================
function GradeManager() {
  const [items, setItems] = useState<Grade[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    const res = await api.get<Grade[]>('/data/grades');
    setItems(res.data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async () => {
    if (!newName.trim()) return;
    await api.post('/admin/grades', { name: newName.trim() });
    setNewName('');
    refresh();
  };

  const update = async (id: number, name: string) => {
    await api.put(`/admin/grades/${id}`, { name });
    setEditingId(null);
    refresh();
  };

  const remove = async (id: number) => {
    if (!confirm('确定删除？')) return;
    try {
      await api.delete(`/admin/grades/${id}`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="输入年级名称"
          className="px-3 py-1.5 border rounded text-sm"
        />
        <button onClick={add} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
          <Plus className="h-4 w-4" /> 添加
        </button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-2 w-16">序号</th>
            <th className="pb-2">名称</th>
            <th className="pb-2 w-24">操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((g) => (
            <tr key={g.id} className="border-b border-gray-50">
              <td className="py-2 text-gray-400">{g.id}</td>
              <td className="py-2">
                {editingId === g.id ? (
                  <InlineEdit value={g.name} onSave={(v) => update(g.id, v)} onCancel={() => setEditingId(null)} />
                ) : (
                  g.name
                )}
              </td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => setEditingId(g.id)} className="p-1 text-primary-600 hover:bg-primary-50 rounded"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove(g.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================== 学科管理 ====================
function SubjectManager() {
  const [items, setItems] = useState<Subject[]>([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    const res = await api.get<Subject[]>('/data/subjects');
    setItems(res.data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async () => {
    if (!newName.trim()) return;
    await api.post('/admin/subjects', { name: newName.trim() });
    setNewName('');
    refresh();
  };

  const update = async (id: number, name: string) => {
    await api.put(`/admin/subjects/${id}`, { name });
    setEditingId(null);
    refresh();
  };

  const remove = async (id: number) => {
    if (!confirm('确定删除？')) return;
    try {
      await api.delete(`/admin/subjects/${id}`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="输入学科名称"
          className="px-3 py-1.5 border rounded text-sm"
        />
        <button onClick={add} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
          <Plus className="h-4 w-4" /> 添加
        </button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-2 w-16">序号</th>
            <th className="pb-2">名称</th>
            <th className="pb-2 w-24">操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id} className="border-b border-gray-50">
              <td className="py-2 text-gray-400">{s.id}</td>
              <td className="py-2">
                {editingId === s.id ? (
                  <InlineEdit value={s.name} onSave={(v) => update(s.id, v)} onCancel={() => setEditingId(null)} />
                ) : s.name}
              </td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => setEditingId(s.id)} className="p-1 text-primary-600 hover:bg-primary-50 rounded"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove(s.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================== 班级管理 ====================
function ClassManager() {
  const [items, setItems] = useState<ClassInfo[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [newName, setNewName] = useState('');
  const [newGradeId, setNewGradeId] = useState<number>(0);
  const [editingId, setEditingId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    const [classesRes, gradesRes] = await Promise.all([
      api.get<ClassInfo[]>('/data/classes'),
      api.get<Grade[]>('/data/grades'),
    ]);
    setItems(classesRes.data);
    setGrades(gradesRes.data);
    if (gradesRes.data.length > 0 && !newGradeId) setNewGradeId(gradesRes.data[0].id);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async () => {
    if (!newName.trim() || !newGradeId) return;
    await api.post('/admin/classes', { name: newName.trim(), gradeId: newGradeId });
    setNewName('');
    refresh();
  };

  const update = async (id: number, name: string) => {
    await api.put(`/admin/classes/${id}`, { name });
    setEditingId(null);
    refresh();
  };

  const remove = async (id: number) => {
    if (!confirm('确定删除？')) return;
    try {
      await api.delete(`/admin/classes/${id}`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <select
          value={newGradeId}
          onChange={(e) => setNewGradeId(Number(e.target.value))}
          className="px-3 py-1.5 border rounded text-sm"
        >
          {grades.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="输入班级名称"
          className="px-3 py-1.5 border rounded text-sm w-32"
        />
        <button onClick={add} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
          <Plus className="h-4 w-4" /> 添加
        </button>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-2">年级</th>
            <th className="pb-2">班级名</th>
            <th className="pb-2 w-24">操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id} className="border-b border-gray-50">
              <td className="py-2 text-gray-500">{c.grade?.name}</td>
              <td className="py-2">
                {editingId === c.id ? (
                  <InlineEdit value={c.name} onSave={(v) => update(c.id, v)} onCancel={() => setEditingId(null)} />
                ) : c.name}
              </td>
              <td className="py-2">
                <div className="flex gap-1">
                  <button onClick={() => setEditingId(c.id)} className="p-1 text-primary-600 hover:bg-primary-50 rounded"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove(c.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================== 学生管理 ====================
function StudentManager() {
  const [items, setItems] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [newStudentNo, setNewStudentNo] = useState('');
  const [newGradeId, setNewGradeId] = useState<number>(0);
  const [newClassId, setNewClassId] = useState<number>(0);
  const [filterGradeId, setFilterGradeId] = useState<number>(0);
  const [filterClassId, setFilterClassId] = useState<number>(0);

  const refresh = useCallback(async () => {
    const [sRes, gRes, cRes] = await Promise.all([
      api.get<{ data: Student[]; total: number }>('/admin/students', {
        params: { gradeId: filterGradeId || undefined, classId: filterClassId || undefined, pageSize: 200 },
      }),
      api.get<Grade[]>('/data/grades'),
      api.get<ClassInfo[]>('/data/classes'),
    ]);
    setItems(sRes.data.data);
    setGrades(gRes.data);
    setClasses(cRes.data);
    if (gRes.data.length > 0 && !newGradeId) setNewGradeId(gRes.data[0].id);
  }, [filterGradeId, filterClassId]);

  useEffect(() => { refresh(); }, [refresh]);

  const availableClasses = classes.filter((c) => c.gradeId === (filterGradeId || newGradeId));

  const add = async () => {
    if (!newStudentNo.trim() || !newGradeId || !newClassId) return;
    try {
      await api.post('/admin/students', {
        studentNo: newStudentNo.trim(),
        gradeId: newGradeId,
        classId: newClassId,
      });
      setNewStudentNo('');
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '添加失败'); }
  };

  const remove = async (id: number) => {
    if (!confirm('确定删除该学生？')) return;
    try {
      await api.delete(`/admin/students/${id}`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  return (
    <div>
      {/* 筛选条件 */}
      <div className="flex gap-2 mb-3">
        <select value={filterGradeId || ''} onChange={(e) => { setFilterGradeId(Number(e.target.value) || 0); setFilterClassId(0); }} className="px-3 py-1.5 border rounded text-sm">
          <option value="">全部年级</option>
          {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select value={filterClassId || ''} onChange={(e) => setFilterClassId(Number(e.target.value) || 0)} className="px-3 py-1.5 border rounded text-sm">
          <option value="">全部班级</option>
          {availableClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* 添加新学生 */}
      <div className="flex gap-2 mb-4">
        <select value={newGradeId} onChange={(e) => setNewGradeId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select value={newClassId} onChange={(e) => setNewClassId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          {classes.filter((c) => c.gradeId === newGradeId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input
          value={newStudentNo}
          onChange={(e) => setNewStudentNo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="输入学号"
          className="px-3 py-1.5 border rounded text-sm w-40"
        />
        <button onClick={add} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
          <Plus className="h-4 w-4" /> 添加学生
        </button>
      </div>

      <div className="text-xs text-gray-400 mb-2">共 {items.length} 名学生</div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-2">学号</th>
            <th className="pb-2">年级</th>
            <th className="pb-2">班级</th>
            <th className="pb-2 w-16">操作</th>
          </tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id} className="border-b border-gray-50">
              <td className="py-2 font-mono text-xs">{s.studentNo}</td>
              <td className="py-2 text-gray-500">{s.grade?.name}</td>
              <td className="py-2 text-gray-500">{s.class?.name}</td>
              <td className="py-2">
                <button onClick={() => remove(s.id)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="h-3.5 w-3.5" /></button>
              </td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr><td colSpan={4} className="py-8 text-center text-gray-400">暂无学生数据</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ==================== 用户管理 ====================
function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', realName: '', role: 'teacher' as 'admin' | 'teacher' });

  const refresh = useCallback(async () => {
    const res = await api.get<User[]>('/auth/users');
    setUsers(res.data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const addUser = async () => {
    if (!form.username || !form.password || !form.realName) { alert('请填写完整'); return; }
    try {
      await api.post('/auth/register', form);
      setShowAdd(false);
      setForm({ username: '', password: '', realName: '', role: 'teacher' });
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '添加失败'); }
  };

  const toggleStatus = async (userId: string) => {
    try {
      await api.patch(`/auth/users/${userId}/toggle`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '操作失败'); }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <span className="text-sm text-gray-500">共 {users.length} 位用户</span>
        <button onClick={() => setShowAdd(true)} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
          <Plus className="h-4 w-4" /> 添加用户
        </button>
      </div>

      {showAdd && (
        <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="用户名" className="px-3 py-1.5 border rounded text-sm" />
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="密码" className="px-3 py-1.5 border rounded text-sm" />
            <input value={form.realName} onChange={(e) => setForm({ ...form, realName: e.target.value })} placeholder="真实姓名" className="px-3 py-1.5 border rounded text-sm" />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'teacher' })} className="px-3 py-1.5 border rounded text-sm">
              <option value="teacher">教师</option>
              <option value="admin">管理员</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={addUser} className="px-3 py-1.5 bg-primary-600 text-white rounded text-sm">保存</button>
            <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 bg-gray-200 rounded text-sm">取消</button>
          </div>
        </div>
      )}

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th className="pb-2">用户名</th>
            <th className="pb-2">姓名</th>
            <th className="pb-2">角色</th>
            <th className="pb-2">状态</th>
            <th className="pb-2 w-24">操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b border-gray-50">
              <td className="py-2">{u.username}</td>
              <td className="py-2">{u.realName}</td>
              <td className="py-2">
                <span className="text-xs px-2 py-0.5 rounded bg-gray-100">{u.role === 'admin' ? '管理员' : '教师'}</span>
              </td>
              <td className="py-2">
                <span className={`text-xs ${u.isActive ? 'text-green-600' : 'text-red-500'}`}>
                  {u.isActive ? '正常' : '已禁用'}
                </span>
              </td>
              <td className="py-2">
                <button
                  onClick={() => toggleStatus(u.id)}
                  className={`text-xs px-2 py-0.5 rounded ${u.isActive ? 'text-red-500 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}
                >
                  {u.isActive ? '禁用' : '启用'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================== 知识点管理 ====================
function KpManager() {
  const [tree, setTree] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [selectedGradeId, setSelectedGradeId] = useState<number>(0);
  const [newName, setNewName] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<Subject[]>('/data/subjects'),
      api.get<Grade[]>('/data/grades'),
    ]).then(([s, g]) => { setSubjects(s.data); setGrades(g.data); });
  }, []);

  const refresh = useCallback(async () => {
    if (!selectedSubjectId || !selectedGradeId) return;
    const res = await api.get('/analysis/knowledge-tree', {
      params: { subjectId: selectedSubjectId, gradeId: selectedGradeId },
    });
    setTree(res.data);
  }, [selectedSubjectId, selectedGradeId]);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async () => {
    if (!newName.trim() || !selectedSubjectId || !selectedGradeId) return;
    await api.post('/analysis/knowledge-points', {
      name: newName.trim(),
      parentId,
      subjectId: selectedSubjectId,
      gradeId: selectedGradeId,
    });
    setNewName('');
    setParentId(null);
    refresh();
  };

  const update = async (id: number, name: string) => {
    await api.put(`/analysis/knowledge-points/${id}`, { name });
    setEditingId(null);
    refresh();
  };

  const remove = async (id: number) => {
    if (!confirm('确定删除？')) return;
    try {
      await api.delete(`/analysis/knowledge-points/${id}`);
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  const renderTree = (nodes: any[], depth = 0) => {
    return nodes.map((node) => (
      <div key={node.id}>
        <div className="flex items-center gap-2 py-1 hover:bg-gray-50 rounded px-1" style={{ paddingLeft: depth * 24 + 4 }}>
          <span className="text-xs">{node.isLeaf ? '•' : '▸'}</span>
          {editingId === node.id ? (
            <InlineEdit value={node.name} onSave={(v) => update(node.id, v)} onCancel={() => setEditingId(null)} />
          ) : (
            <span className="text-sm">{node.name}</span>
          )}
          <span className="text-xs text-gray-400">L{node.level}</span>
          <div className="ml-auto flex gap-0.5">
            <button onClick={() => { setParentId(node.id); setNewName(''); }} className="p-0.5 text-green-600 hover:bg-green-50 rounded">
              <Plus className="h-3 w-3" />
            </button>
            <button onClick={() => setEditingId(node.id)} className="p-0.5 text-primary-600 hover:bg-primary-50 rounded">
              <Pencil className="h-3 w-3" />
            </button>
            <button onClick={() => remove(node.id)} className="p-0.5 text-red-500 hover:bg-red-50 rounded">
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
        {node.children?.length > 0 && renderTree(node.children, depth + 1)}
      </div>
    ));
  };

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <select value={selectedSubjectId || ''} onChange={(e) => setSelectedSubjectId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          <option value="">选择学科</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={selectedGradeId || ''} onChange={(e) => setSelectedGradeId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          <option value="">选择年级</option>
          {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder={parentId ? '子知识点名称' : '根知识点名称'}
          className="px-3 py-1.5 border rounded text-sm w-48"
        />
        {parentId && (
          <span className="flex items-center text-xs text-gray-500">
            添加为子级 | <button onClick={() => setParentId(null)} className="text-primary-600 ml-1">取消</button>
          </span>
        )}
        <button onClick={add} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-sm">
          <Plus className="h-4 w-4" /> 添加
        </button>
      </div>

      <div className="border rounded-lg p-3 min-h-48 max-h-96 overflow-y-auto">
        {tree.length > 0 ? renderTree(tree) : (
          <p className="text-sm text-gray-400 text-center py-8">选择学科和年级后加载知识点</p>
        )}
      </div>
    </div>
  );
}

// ==================== 系统配置与备份 ====================
function SystemConfigManager() {
  const [configs, setConfigs] = useState<any[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [tab, setTab] = useState<'config' | 'backup'>('config');
  const [saving, setSaving] = useState(false);
  const [editingValues, setEditingValues] = useState<Record<string, any>>({});

  const refreshConfigs = useCallback(async () => {
    const res = await api.get('/system/config');
    setConfigs(res.data);
    const vals: Record<string, any> = {};
    res.data.forEach((c: any) => { vals[c.key] = c.value; });
    setEditingValues(vals);
  }, []);

  const refreshBackups = useCallback(async () => {
    const res = await api.get('/system/backups');
    setBackups(res.data);
  }, []);

  useEffect(() => { refreshConfigs(); refreshBackups(); }, []);

  const saveConfigs = async () => {
    setSaving(true);
    try { await api.put('/system/config', editingValues); alert('配置已保存'); }
    catch (e: any) { alert(e.response?.data?.error || '保存失败'); }
    setSaving(false);
  };

  const createBackup = async () => {
    try { await api.post('/system/backup'); refreshBackups(); alert('备份成功'); }
    catch (e: any) { alert(e.response?.data?.error || '备份失败'); }
  };

  const removeBackup = async (filename: string) => {
    if (!confirm('确定删除该备份？')) return;
    await api.delete(`/system/backups/${encodeURIComponent(filename)}`);
    refreshBackups();
  };

  const configDefs: Record<string, { label: string; type: string; desc: string }> = {
    pass_line: { label: '及格线(%)', type: 'number', desc: '达到满分此百分比即为及格' },
    excellent_line: { label: '优秀线(%)', type: 'number', desc: '达到满分此百分比即为优秀' },
    low_score_line: { label: '低分线(%)', type: 'number', desc: '低于此百分比即为低分' },
    session_name_template: { label: '考试命名模板', type: 'text', desc: '{grade}{schoolYear}{semester}{subject}' },
    max_upload_file_size: { label: '上传限制(MB)', type: 'number', desc: '单个文件上传大小上限' },
    data_export_mask_student: { label: '导出脱敏学号', type: 'boolean', desc: '导出数据时自动脱敏处理' },
    allow_teacher_register: { label: '允许教师注册', type: 'boolean', desc: '是否开放教师自行注册' },
    auto_backup_enabled: { label: '自动备份', type: 'boolean', desc: '启用每日定时自动备份' },
    auto_backup_time: { label: '备份时间', type: 'text', desc: '格式 HH:MM，如 02:00' },
    system_notice: { label: '系统公告', type: 'text', desc: '显示在登录页的系统公告' },
  };

  return (
    <div>
      <div className="flex gap-1 border-b border-gray-200 mb-4">
        <button onClick={() => setTab('config')} className={`px-3 py-1.5 text-sm border-b-2 ${tab === 'config' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>参数配置</button>
        <button onClick={() => setTab('backup')} className={`px-3 py-1.5 text-sm border-b-2 ${tab === 'backup' ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500'}`}>数据备份</button>
      </div>

      {tab === 'config' && (
        <div>
          <div className="space-y-3">
            {configs.filter((c) => configDefs[c.key]).map((c) => {
              const def = configDefs[c.key];
              return (
                <div key={c.key} className="flex items-center gap-4 py-2 border-b border-gray-50">
                  <label className="w-40 text-sm text-gray-700 flex-shrink-0">{def.label}<span className="block text-xs text-gray-400 font-normal">{def.desc}</span></label>
                  <div className="flex-1">
                    {def.type === 'boolean' ? (
                      <select value={editingValues[c.key] ? 'true' : 'false'}
                        onChange={(e) => setEditingValues({ ...editingValues, [c.key]: e.target.value === 'true' })}
                        className="px-3 py-1.5 border rounded text-sm">
                        <option value="true">是</option><option value="false">否</option>
                      </select>
                    ) : def.type === 'number' ? (
                      <input type="number" value={editingValues[c.key] ?? ''}
                        onChange={(e) => setEditingValues({ ...editingValues, [c.key]: Number(e.target.value) })}
                        className="px-3 py-1.5 border rounded text-sm w-24" />
                    ) : (
                      <input type="text" value={editingValues[c.key] ?? ''}
                        onChange={(e) => setEditingValues({ ...editingValues, [c.key]: e.target.value })}
                        className="px-3 py-1.5 border rounded text-sm w-full max-w-md" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <button onClick={saveConfigs} disabled={saving}
            className="mt-4 px-4 py-2 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">
            {saving ? '保存中...' : '保存配置'}
          </button>
        </div>
      )}

      {tab === 'backup' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-500">共 {backups.length} 个备份</p>
            <button onClick={createBackup} className="px-3 py-1.5 bg-primary-600 text-white rounded text-sm hover:bg-primary-700">立即备份</button>
          </div>
          {backups.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">暂无备份文件</p>
          ) : (
            <table className="w-full text-sm"><thead><tr className="border-b text-left text-gray-500">
              <th className="pb-2">文件名</th><th className="pb-2">大小</th><th className="pb-2">创建时间</th><th className="pb-2 w-16">操作</th>
            </tr></thead><tbody>
              {backups.map((b) => (
                <tr key={b.filename} className="border-b border-gray-50">
                  <td className="py-2 font-mono text-xs">{b.filename}</td>
                  <td className="py-2 text-gray-500">{Math.round(b.size / 1024)} KB</td>
                  <td className="py-2 text-gray-500">{new Date(b.createdAt).toLocaleString('zh-CN')}</td>
                  <td className="py-2"><button onClick={() => removeBackup(b.filename)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 className="h-3.5 w-3.5" /></button></td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
      )}
    </div>
  );
}
