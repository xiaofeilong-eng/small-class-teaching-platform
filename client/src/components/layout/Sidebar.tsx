import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import {
  LayoutDashboard, FileText, ScanLine, AlertTriangle,
  BookOpen, BarChart3, Settings, ChevronLeft, Cpu, GitBranch, BrainCircuit,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const teacherLinks = [
  { to: '/', icon: LayoutDashboard, label: '仪表盘' },
  { to: '/exam', icon: FileText, label: '成绩管理' },
  { to: '/ocr', icon: ScanLine, label: '试卷识别' },
  { to: '/weakness', icon: AlertTriangle, label: '薄弱点记录' },
  { to: '/resources', icon: BookOpen, label: '资源库' },
  { to: '/analysis', icon: BarChart3, label: '数据分析' },
  { to: '/learning-path', icon: BrainCircuit, label: 'AI学习路径' },
  { to: '/providers', icon: Cpu, label: 'AI 厂商管理' },
  { to: '/knowledge', icon: GitBranch, label: '知识点管理' },
];

const adminLinks = [
  ...teacherLinks,
  { to: '/admin', icon: Settings, label: '系统管理' },
];

export default function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const user = useAuthStore((s) => s.user);
  const links = user?.role === 'admin' ? adminLinks : teacherLinks;

  return (
    <aside className={cn(
      'fixed left-0 top-0 h-screen bg-white border-r border-gray-200 flex flex-col transition-all duration-200 z-30',
      collapsed ? 'w-16' : 'w-56',
    )}>
      <div className="h-14 flex items-center justify-between px-4 border-b border-gray-200">
        {collapsed ? (
          <img src="/icons/logo.png" alt="logo" className="h-7 w-7 mx-auto" />
        ) : (
          <div className="flex items-center gap-2">
            <img src="/icons/logo.png" alt="logo" className="h-7 w-7" />
            <span className="font-bold text-primary-700 text-xs">柳树镇中心小学</span>
          </div>
        )}
        <button onClick={onToggle} className="p-1 hover:bg-gray-100 rounded">
          <ChevronLeft className={cn('h-5 w-5 text-gray-500 transition-transform', collapsed && 'rotate-180')} />
        </button>
      </div>
      <nav className="flex-1 py-2 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm transition-colors',
              isActive
                ? 'bg-primary-50 text-primary-700 font-medium'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
            )}
          >
            <link.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
