import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Pencil, Trash2, Check, X, Key, Globe, Cpu, Zap,
  Eye, EyeOff, Save, Play, AlertCircle, Shield,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { validateRequired, fieldClass } from '@/lib/validation';
import { cn } from '@/lib/utils';

interface Provider {
  id: number;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  isActive: boolean;
  createdAt: string;
}

interface Preset {
  name: string;
  baseUrl: string;
  model: string;
}

const PROVIDER_LOGOS: Record<string, string> = {
  'DeepSeek': '🐋',
  'OpenAI': '🤖',
  '通义千问': '☁️',
  '智谱AI': '🧠',
  'Moonshot': '🌙',
  '文心一言': '📝',
  '自定义': '⚙️',
};

export default function ApiKeyManager() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [providers, setProviders] = useState<Provider[]>([]);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [editing, setEditing] = useState<Provider | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [testing, setTesting] = useState<number | null>(null);
  const [testResults, setTestResults] = useState<Record<number, string>>({});
  const [showKeys, setShowKeys] = useState<Record<number, boolean>>({});

  // 表单
  const [form, setForm] = useState({
    name: '', baseUrl: '', apiKey: '', model: '', isActive: false,
  });
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const refresh = useCallback(async () => {
    const [provRes, presetRes] = await Promise.all([
      api.get<Provider[]>('/ai-providers/providers'),
      api.get<Preset[]>('/ai-providers/provider-presets'),
    ]);
    setProviders(provRes.data);
    setPresets(presetRes.data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const selectPreset = (preset: Preset) => {
    setForm({ ...form, name: preset.name, baseUrl: preset.baseUrl, model: preset.model });
  };

  const handleSave = async () => {
    const errs = validateRequired(form, ['name', 'baseUrl', 'apiKey', 'model']);
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    try {
      if (editing) {
        await api.put(`/ai-providers/providers/${editing.id}`, form);
      } else {
        await api.post('/ai-providers/providers', form);
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: '', baseUrl: '', apiKey: '', model: '', isActive: false });
      refresh();
    } catch (e: any) { alert(e.response?.data?.error || '保存失败'); }
  };

  const handleEdit = (p: Provider) => {
    setEditing(p);
    setForm({ name: p.name, baseUrl: p.baseUrl, apiKey: '', model: p.model, isActive: p.isActive });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除此厂商配置？')) return;
    await api.delete(`/ai-providers/providers/${id}`);
    refresh();
  };

  const handleToggleActive = async (p: Provider) => {
    if (!isAdmin) return;
    await api.put(`/ai-providers/providers/${p.id}`, { isActive: !p.isActive });
    refresh();
  };

  const handleTest = async (p: Provider) => {
    setTesting(p.id);
    setTestResults((prev) => ({ ...prev, [p.id]: '' }));
    try {
      // 需要完整 API Key，先用脱敏的测试
      const res = await api.post('/ai-providers/providers/test', {
        baseUrl: p.baseUrl, apiKey: p.apiKey, model: p.model,
      });
      setTestResults((prev) => ({ ...prev, [p.id]: res.data.message }));
    } catch (e: any) {
      setTestResults((prev) => ({ ...prev, [p.id]: '测试请求失败' }));
    }
    setTesting(null);
  };

  const toggleShowKey = (id: number) => {
    setShowKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title mb-1">AI 大模型接入管理</h1>
          <p className="text-sm text-gray-500">配置大模型厂商 API Key，用于生成学情分析报告</p>
        </div>
        {isAdmin ? (
          <button
            onClick={() => { setEditing(null); setForm({ name: '', baseUrl: '', apiKey: '', model: '', isActive: false }); setShowForm(true); }}
            className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" /> 添加厂商
          </button>
        ) : (
          <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-lg">仅管理员可管理AI厂商配置</span>
        )}
      </div>

      {/* 厂商卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {providers.map((p) => (
          <div
            key={p.id}
            className={cn(
              'card relative transition-all',
              p.isActive && 'ring-2 ring-primary-500 border-primary-200',
            )}
          >
            {/* 激活状态标签 */}
            {p.isActive && (
              <span className="absolute -top-2 right-3 px-2 py-0.5 bg-primary-600 text-white text-xs rounded-full font-medium">
                当前使用
              </span>
            )}

            {/* 头部 */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-xl">
                {PROVIDER_LOGOS[p.name] || '🔌'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold truncate">{p.name}</h3>
                <p className="text-xs text-gray-400 truncate">{p.model}</p>
              </div>
            </div>

            {/* 信息 */}
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-gray-500">
                <Globe className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="text-xs truncate">{p.baseUrl}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <Key className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="text-xs font-mono">
                  {showKeys[p.id]
                    ? p.apiKey
                    : p.apiKey.replace(/\*/g, '•')}
                </span>
                <button onClick={() => toggleShowKey(p.id)} className="text-gray-400 hover:text-gray-600">
                  {showKeys[p.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                </button>
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <Cpu className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="text-xs">{p.model}</span>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
              <div className="flex gap-1">
                <button onClick={() => isAdmin && handleEdit(p)} disabled={!isAdmin} className={`p-1.5 rounded ${isAdmin ? 'text-gray-400 hover:text-primary-600 hover:bg-primary-50' : 'text-gray-300 cursor-not-allowed'}`} title={isAdmin ? '编辑' : '仅管理员可编辑'}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => isAdmin && handleDelete(p.id)} disabled={!isAdmin} className={`p-1.5 rounded ${isAdmin ? 'text-gray-400 hover:text-red-600 hover:bg-red-50' : 'text-gray-300 cursor-not-allowed'}`} title={isAdmin ? '删除' : '仅管理员可删除'}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-1">
                <button
                  onClick={() => handleTest(p)}
                  disabled={testing === p.id}
                  className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:text-primary-600 border rounded hover:border-primary-300 disabled:opacity-50"
                >
                  {testing === p.id ? (
                    <div className="animate-spin h-3 w-3 border border-primary-600 border-t-transparent rounded-full" />
                  ) : (
                    <Play className="h-3 w-3" />
                  )}
                  测试
                </button>
                <button
                  onClick={() => handleToggleActive(p)}
                  disabled={!isAdmin}
                  className={cn(
                    'px-2 py-1 text-xs rounded border transition-colors',
                    p.isActive
                      ? 'bg-primary-50 text-primary-700 border-primary-200'
                      : 'text-gray-500 border-gray-200 hover:border-primary-300 hover:text-primary-600',
                  )}
                >
                  {p.isActive ? '✓ 启用中' : '设为启用'}
                </button>
              </div>
            </div>

            {/* 测试结果 */}
            {testResults[p.id] && (
              <div className={cn(
                'mt-2 text-xs px-2 py-1.5 rounded',
                testResults[p.id].includes('成功') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700',
              )}>
                {testResults[p.id]}
              </div>
            )}
          </div>
        ))}

        {/* 空状态 */}
        {providers.length === 0 && (
          <div className="col-span-full card flex flex-col items-center justify-center py-16">
            <Key className="h-12 w-12 text-gray-300 mb-3" />
            <p className="text-gray-500 mb-1">尚未配置任何 AI 厂商</p>
            <p className="text-sm text-gray-400 mb-4">添加大模型 API Key 以启用 AI 学情报告功能</p>
            {isAdmin && (
              <button onClick={() => setShowForm(true)} className="flex items-center gap-1 px-4 py-2 bg-primary-600 text-white rounded text-sm">
                <Plus className="h-4 w-4" /> 添加第一个厂商
              </button>
            )}
          </div>
        )}
      </div>

      {/* 添加/编辑弹窗 */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
          <div
            className="bg-white rounded-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editing ? '编辑厂商' : '添加 AI 厂商'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 rounded"><X className="h-5 w-5" /></button>
            </div>

            <div className="p-6 space-y-4">
              {/* 预设模板 */}
              {!editing && (
                <div>
                  <label className="block text-xs text-gray-500 mb-2">快速选择厂商模板</label>
                  <div className="grid grid-cols-3 gap-2">
                    {presets.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => selectPreset(preset)}
                        className={cn(
                          'px-3 py-2 text-xs border rounded-lg text-left transition-colors',
                          form.name === preset.name
                            ? 'border-primary-400 bg-primary-50 text-primary-700'
                            : 'hover:border-gray-300',
                        )}
                      >
                        <div className="text-base mb-0.5">{PROVIDER_LOGOS[preset.name] || '🔌'}</div>
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 厂商名称 */}
              <div>
                <label className="block text-sm text-gray-700 mb-1">厂商名称 *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="如 DeepSeek、OpenAI、通义千问"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              {/* API 地址 */}
              <div>
                <label className="block text-sm text-gray-700 mb-1">API 地址 *</label>
                <input
                  value={form.baseUrl}
                  onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                  placeholder="https://api.deepseek.com"
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
                />
              </div>

              {/* API Key */}
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  <span className="flex items-center gap-1">
                    <Shield className="h-3.5 w-3.5" /> API Key *
                  </span>
                </label>
                <input
                  type="password"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder={editing ? '留空则不修改' : 'sk-xxxxxxxx'}
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
                />
                {editing && <p className="text-xs text-gray-400 mt-1">留空则保持原有 Key 不变</p>}
              </div>

              {/* 模型名称 */}
              <div>
                <label className="block text-sm text-gray-700 mb-1">默认模型 *</label>
                <input
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder="deepseek-chat / gpt-4o / qwen-plus"
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono"
                />
              </div>

              {/* 设为默认 */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-700">设为当前使用的 AI 厂商</span>
              </label>

              {/* 提示 */}
              <div className="flex items-start gap-2 text-xs text-orange-600 bg-orange-50 rounded-lg p-3">
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
                <span>API Key 将加密存储。建议为每位大模型厂商申请独立的 API Key，并在厂商平台设置使用额度上限。</span>
              </div>
            </div>

            <div className="px-6 py-4 border-t bg-gray-50 flex gap-2 justify-end rounded-b-xl">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-lg text-sm">取消</button>
              <button onClick={handleSave} className="flex items-center gap-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm">
                <Save className="h-4 w-4" /> {editing ? '保存修改' : '添加'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
