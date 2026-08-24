import React, { useMemo } from 'react';
import { 
  CalendarDays, 
  Users, 
  BarChart3, 
  UserCheck, 
  FolderArchive, 
  Sliders,
  Sun,
  Moon,
  Lock,
  Unlock
} from 'lucide-react';
import { KG112Logo } from './KG112Logo';

export type NavTabType = 'roster' | 'personnel' | 'analytics' | 'my_schedule' | 'archive' | 'admin';

interface NavbarProps {
  activeTab: NavTabType;
  setActiveTab: (tab: NavTabType) => void;
  colorMode?: 'light' | 'dark';
  onToggleColorMode?: () => void;
  isUnlocked?: boolean;
  onToggleLock?: () => void;
  onAddEvent?: () => void;
  onOpenShareModal?: () => void;
}

interface NavItem {
  id: NavTabType;
  label: string;
  icon: React.ElementType;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  colorMode = 'light',
  onToggleColorMode,
  isUnlocked = false,
  onToggleLock,
}) => {
  // All navigation items - Admin tab is only visible when unlocked
  const navItems: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      { id: 'roster', label: '主日事奉', icon: CalendarDays },
      { id: 'personnel', label: '服侍人员', icon: Users },
      { id: 'analytics', label: '服侍统计', icon: BarChart3 },
      { id: 'my_schedule', label: '个人服侍', icon: UserCheck },
      { id: 'archive', label: '全部记录', icon: FolderArchive },
    ];
    if (isUnlocked) {
      items.push({ id: 'admin', label: '后台管理', icon: Sliders });
    }
    return items;
  }, [isUnlocked]);

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-xs shrink-0 transition-colors duration-150">
      <div className="w-full px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-14 gap-2 lg:gap-3">
          
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-2 shrink-0 cursor-pointer" onClick={() => setActiveTab('roster')}>
            <KG112Logo size="sm" className="h-8.5 sm:h-9.5 py-0.5" />
            <div className="hidden sm:flex items-baseline gap-1.5 border-l border-slate-200 dark:border-slate-800 pl-2.5">
              <span className="font-black text-base text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
                主日事奉
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center gap-1 lg:gap-1.5 px-2.5 lg:px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Actions */}
          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            {/* Lock / Unlock Status Toggle Button */}
            {onToggleLock && (
              <button
                onClick={onToggleLock}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shadow-2xs ${
                  isUnlocked
                    ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 ring-2 ring-emerald-400/30'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                }`}
                title={isUnlocked ? '管理员权限已解锁（点击可重新锁定）' : '当前处于访客锁定模式（点击输入密码解锁管理权限）'}
              >
                {isUnlocked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-white" />
                    <span>已解锁管理</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>锁定中</span>
                  </>
                )}
              </button>
            )}

            {/* Light / Dark Mode Toggle Button */}
            {onToggleColorMode && (
              <button
                onClick={onToggleColorMode}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-700 transition-colors"
                title={colorMode === 'dark' ? '切换为浅色明亮模式' : '切换为深色模式'}
              >
                {colorMode === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Row */}
        <div className="flex md:hidden items-center gap-1 overflow-x-auto py-2 border-t border-slate-100 dark:border-slate-800 text-xs scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
