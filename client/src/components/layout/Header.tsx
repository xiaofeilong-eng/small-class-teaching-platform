import { useAuthStore } from '@/stores/authStore';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import { Bell, LogOut, Wifi, WifiOff, RefreshCw } from 'lucide-react';

export default function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { isOnline, unsyncedCount, syncing, lastSyncTime, sync } = useOfflineSync();

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <div>
        <span className="text-sm text-gray-500">欢迎回来，</span>
        <span className="text-sm font-medium text-gray-800">{user?.realName}</span>
        <span className="text-xs text-gray-400 ml-2 px-2 py-0.5 bg-gray-100 rounded">
          {user?.role === 'admin' ? '管理员' : '教师'}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {/* 离线同步状态 */}
        <div className="flex items-center gap-1 text-xs">
          {isOnline ? (
            <span className="flex items-center gap-1 text-green-600">
              <Wifi className="h-3.5 w-3.5" /> 在线
            </span>
          ) : (
            <span className="flex items-center gap-1 text-orange-500">
              <WifiOff className="h-3.5 w-3.5" /> 离线
            </span>
          )}
          {unsyncedCount > 0 && (
            <button
              onClick={sync}
              disabled={syncing || !isOnline}
              className="flex items-center gap-0.5 text-primary-600 hover:underline disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              待同步 {unsyncedCount}
            </button>
          )}
          {lastSyncTime && unsyncedCount === 0 && (
            <span className="text-gray-400">
              已同步 {new Date(lastSyncTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>

        <button className="p-2 hover:bg-gray-100 rounded-lg relative">
          <Bell className="h-5 w-5 text-gray-500" />
        </button>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          退出
        </button>
      </div>
    </header>
  );
}
