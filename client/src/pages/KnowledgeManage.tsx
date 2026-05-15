import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronDown, ChevronRight, Plus, Pencil, Trash2, X, Save, BookOpen, Download } from 'lucide-react';
import api from '@/lib/api';
import type { Grade, Subject, KnowledgePoint } from '@/types';
import { cn } from '@/lib/utils';

export default function KnowledgeManage() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tree, setTree] = useState<KnowledgePoint[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number>(0);
  const [selectedGradeId, setSelectedGradeId] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [selectedKp, setSelectedKp] = useState<KnowledgePoint | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [showAdd, setShowAdd] = useState<{ parentId: number; level: number } | null>(null);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    Promise.all([api.get<Grade[]>('/data/grades'), api.get<Subject[]>('/data/subjects')])
      .then(([g, s]) => { setGrades(g.data); setSubjects(s.data); });
  }, []);

  const loadTree = useCallback(async () => {
    if (!selectedSubjectId || !selectedGradeId) return;
    const res = await api.get<KnowledgePoint[]>('/analysis/knowledge-tree', {
      params: { subjectId: selectedSubjectId, gradeId: selectedGradeId },
    });
    setTree(res.data);
    setSelectedKp(null);
  }, [selectedSubjectId, selectedGradeId]);

  useEffect(() => { loadTree(); }, [loadTree]);

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    const ids = new Set<number>();
    const walk = (nodes: KnowledgePoint[]) => {
      nodes.forEach((n) => { if (!n.isLeaf) ids.add(n.id); if (n.children) walk(n.children); });
    };
    walk(tree);
    setExpanded(ids);
  };

  const collapseAll = () => setExpanded(new Set());

  // Flatten tree for search
  const flattenTree = (nodes: KnowledgePoint[], depth = 0): Array<KnowledgePoint & { depth: number }> => {
    return nodes.flatMap((n) => [
      { ...n, depth },
      ...(n.children ? flattenTree(n.children, depth + 1) : []),
    ]);
  };

  const filteredNodes = search
    ? flattenTree(tree).filter((n) => n.name.toLowerCase().includes(search.toLowerCase()))
    : [];

  const handleEdit = async () => {
    if (!editingId || !editName.trim()) return;
    await api.put(`/analysis/knowledge-points/${editingId}`, { name: editName.trim() });
    setEditingId(null);
    loadTree();
  };

  const handleAdd = async () => {
    if (!showAdd || !newName.trim()) return;
    await api.post('/analysis/knowledge-points', {
      name: newName.trim(),
      subjectId: selectedSubjectId,
      gradeId: selectedGradeId,
      parentId: showAdd.parentId,
    });
    setShowAdd(null);
    setNewName('');
    loadTree();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该知识点？如有子知识点需先删除。')) return;
    try { await api.delete(`/analysis/knowledge-points/${id}`); loadTree(); }
    catch (e: any) { alert(e.response?.data?.error || '删除失败'); }
  };

  const handleExport = () => {
    const flat = flattenTree(tree);
    const csv = '层级,名称,类型,知识点数\n' + flat.map((n) => {
      const indent = '  '.repeat(n.depth);
      const type = n.isLeaf ? '叶子节点' : '分支节点';
      const childCount = n.children?.length || 0;
      return `L${n.level},"${indent}${n.name}",${type},${childCount}`;
    }).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `知识点_${subjects.find(s=>s.id===selectedSubjectId)?.name||''}_${grades.find(g=>g.id===selectedGradeId)?.name||''}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  // Render tree node
  const renderNode = (node: KnowledgePoint, depth: number) => {
    const isExpanded = expanded.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isEditing = editingId === node.id;
    const isSelected = selectedKp?.id === node.id;

    return (
      <div key={node.id}>
        <div
          className={cn(
            'flex items-center gap-1 py-1.5 px-2 rounded cursor-pointer hover:bg-gray-50 group text-sm',
            isSelected && 'bg-primary-50 border border-primary-200',
          )}
          style={{ paddingLeft: depth * 20 + 8 }}
          onClick={() => setSelectedKp(node)}
        >
          {hasChildren ? (
            <button onClick={(e) => { e.stopPropagation(); toggleExpand(node.id); }} className="p-0.5">
              {isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-gray-400" /> : <ChevronRight className="h-3.5 w-3.5 text-gray-400" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <span className={cn('text-gray-400 text-xs', hasChildren && 'font-semibold text-gray-600')}>
            {node.isLeaf ? '•' : '▸'}
          </span>
          {isEditing ? (
            <div className="flex items-center gap-1 flex-1">
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="flex-1 px-2 py-0.5 border rounded text-xs" autoFocus onKeyDown={(e) => e.key === 'Enter' && handleEdit()} />
              <button onClick={handleEdit} className="p-0.5 text-green-600"><Save className="h-3 w-3" /></button>
              <button onClick={() => setEditingId(null)} className="p-0.5 text-gray-400"><X className="h-3 w-3" /></button>
            </div>
          ) : (
            <span className="flex-1 truncate">{node.name}</span>
          )}
          <span className="text-xs text-gray-300 mr-1">L{node.level}</span>
          {!isEditing && (
            <div className="hidden group-hover:flex gap-0.5">
              {!node.isLeaf && (
                <button onClick={(e) => { e.stopPropagation(); setShowAdd({ parentId: node.id, level: node.level + 1 }); }} className="p-0.5 text-green-600 hover:bg-green-50 rounded" title="添加子知识点">
                  <Plus className="h-3 w-3" />
                </button>
              )}
              <button onClick={(e) => { e.stopPropagation(); setEditingId(node.id); setEditName(node.name); }} className="p-0.5 text-blue-500 hover:bg-blue-50 rounded" title="编辑">
                <Pencil className="h-3 w-3" />
              </button>
              <button onClick={(e) => { e.stopPropagation(); handleDelete(node.id); }} className="p-0.5 text-red-500 hover:bg-red-50 rounded" title="删除">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
        {/* Add form */}
        {showAdd?.parentId === node.id && (
          <div className="flex items-center gap-1 ml-8 mr-2 my-1" style={{ paddingLeft: (depth + 1) * 20 + 8 }}>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="新知识点名称" className="flex-1 px-2 py-1 border rounded text-xs" autoFocus onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
            <button onClick={handleAdd} className="px-2 py-1 bg-primary-600 text-white rounded text-xs">添加</button>
            <button onClick={() => setShowAdd(null)} className="px-2 py-1 border rounded text-xs">取消</button>
          </div>
        )}
        {/* Children */}
        {hasChildren && isExpanded && node.children!.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="page-container">
      <h1 className="page-title">知识点管理</h1>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap items-center">
        <select value={selectedSubjectId || ''} onChange={(e) => setSelectedSubjectId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          <option value="">选择学科</option>
          {subjects.filter(s => [1,3,5].includes(s.id) || s.name.includes('语文') || s.name.includes('数学') || s.name.includes('英语')).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={selectedGradeId || ''} onChange={(e) => setSelectedGradeId(Number(e.target.value))} className="px-3 py-1.5 border rounded text-sm">
          <option value="">选择年级</option>
          {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <div className="relative">
          <Search className="h-4 w-4 absolute left-2.5 top-2.5 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索知识点..." className="pl-8 pr-3 py-2 border rounded text-sm w-56" />
        </div>
        <button onClick={expandAll} className="px-3 py-1.5 border rounded text-xs hover:bg-gray-50">展开全部</button>
        <button onClick={collapseAll} className="px-3 py-1.5 border rounded text-xs hover:bg-gray-50">收起全部</button>
        {selectedSubjectId > 0 && (
          <>
            <button onClick={() => setShowAdd({ parentId: 0, level: 1 })} className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded text-xs">
              <Plus className="h-3.5 w-3.5" /> 添加根知识点
            </button>
            <button onClick={handleExport} className="flex items-center gap-1 px-3 py-1.5 border rounded text-xs hover:bg-gray-50">
              <Download className="h-3.5 w-3.5" /> 导出CSV
            </button>
          </>
        )}
      </div>

      {/* Root-level add form */}
      {showAdd?.parentId === 0 && (
        <div className="flex items-center gap-2 mb-3 p-3 bg-gray-50 rounded-lg">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="根知识点名称" className="flex-1 px-3 py-1.5 border rounded text-sm" autoFocus onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
          <button onClick={handleAdd} className="px-3 py-1.5 bg-primary-600 text-white rounded text-sm">添加</button>
          <button onClick={() => setShowAdd(null)} className="px-3 py-1.5 border rounded text-sm">取消</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tree */}
        <div className="lg:col-span-2 card max-h-[70vh] overflow-y-auto">
          {!selectedSubjectId || !selectedGradeId ? (
            <div className="text-center py-16 text-gray-400">请选择学科和年级</div>
          ) : tree.length === 0 ? (
            <div className="text-center py-16 text-gray-400">暂无知识点数据</div>
          ) : search ? (
            filteredNodes.length === 0 ? (
              <div className="text-center py-8 text-gray-400">未找到匹配的知识点</div>
            ) : (
              <div>{filteredNodes.map((n) => renderNode(n, 0))}</div>
            )
          ) : (
            <div>{tree.map((n) => renderNode(n, 0))}</div>
          )}
        </div>

        {/* Details Panel */}
        <div className="card">
          {selectedKp ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">知识点详情</h3>
                <button onClick={() => setSelectedKp(null)} className="p-1 hover:bg-gray-100 rounded"><X className="h-4 w-4" /></button>
              </div>
              <div className="text-sm space-y-2">
                <div><span className="text-gray-400">名称：</span><span className="font-medium">{selectedKp.name}</span></div>
                <div><span className="text-gray-400">层级：</span>第{selectedKp.level}层</div>
                <div><span className="text-gray-400">类型：</span>{selectedKp.isLeaf ? '叶子节点（可关联题目）' : '分支节点'}</div>
                <div><span className="text-gray-400">子节点数：</span>{selectedKp.children?.length || 0}</div>
                <div><span className="text-gray-400">所属学科ID：</span>{selectedKp.subjectId}</div>
                <div><span className="text-gray-400">所属年级ID：</span>{selectedKp.gradeId}</div>
              </div>
              <div className="pt-2 border-t space-y-1">
                <button onClick={() => { setEditingId(selectedKp.id); setEditName(selectedKp.name); }} className="w-full text-left px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 rounded">✏️ 编辑名称</button>
                {!selectedKp.isLeaf && (
                  <button onClick={() => setShowAdd({ parentId: selectedKp.id, level: selectedKp.level + 1 })} className="w-full text-left px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 rounded">➕ 添加子知识点</button>
                )}
                <button onClick={() => handleDelete(selectedKp.id)} className="w-full text-left px-3 py-1.5 text-sm text-red-500 hover:bg-red-50 rounded">🗑️ 删除</button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">点击左侧知识点查看详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
