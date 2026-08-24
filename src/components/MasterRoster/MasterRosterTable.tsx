import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Calendar, 
  Copy, 
  Trash2, 
  Edit3, 
  Share2, 
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MoveLeft,
  MoveRight,
  MoveUp,
  MoveDown,
  CalendarCheck,
  FolderArchive,
  UserX,
  X,
  LayoutList,
  Grid3X3,
  Maximize2,
  Minimize2,
  Scan,
  Sparkles,
  Music,
  Mic,
  Key,
  ShieldAlert
} from 'lucide-react';
import { MonthlyDutyFooter } from './MonthlyDutyFooter';
import { DEFAULT_THEME, DEFAULT_COLUMN_TITLES, DEFAULT_MONTHLY_FOOTER_CONFIG, DEFAULT_CUSTOM_ROLE_NAMES } from '../../data/initialData';
import { AssignmentValue, ColumnTitlesConfig, ConflictItem, MonthlyDutyFooterConfig, Personnel, RosterTheme, ServiceEvent, ZoneOption } from '../../types/roster';
import { RosterCell } from './RosterCell';
import { getLeavesForDate, normalizeDate, sortServiceEvents, isPrayerMeeting } from '../../utils/conflictDetector';
import { generateAnnouncementText } from '../../utils/exportUtils';
import { getRosterWindowMonths } from '../../utils/dateScheduleUtils';
import { GenerateStandardMonthModal } from './GenerateStandardMonthModal';
import { ServiceTypeOption } from '../../types/roster';
import { DEFAULT_SERVICE_TYPES } from '../../data/initialData';

interface MasterRosterTableProps {
  events: ServiceEvent[];
  personnelList: Personnel[];
  zones: ZoneOption[];
  conflictMap: Record<string, Record<string, ConflictItem[]>>;
  theme?: RosterTheme;
  columnTitles?: ColumnTitlesConfig;
  onUpdateColumnTitles?: (titles: ColumnTitlesConfig) => void;
  customRoleNames?: Record<string, string>;
  serviceTypes?: ServiceTypeOption[];
  colorMode?: 'light' | 'dark';
  monthlyDutyConfigs?: Record<string, MonthlyDutyFooterConfig>;
  onUpdateMonthlyDutyConfig?: (month: string, config: MonthlyDutyFooterConfig) => void;
  onUpdateAssignment: (eventId: string, roleId: string, value: AssignmentValue | null) => void;
  onEditEvent: (event: ServiceEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  onDuplicateEvent: (event: ServiceEvent) => void;
  onOpenShareModal: (event?: ServiceEvent) => void;
  onFocusConflicts?: () => void;
  onBatchAddEvents?: (newEvents: ServiceEvent[], overwrite?: boolean) => void;
  onNavigateToArchive?: () => void;
  onAddEvent?: () => void;
  focusedEventId?: string;
  focusedRoleId?: string;
  isUnlocked?: boolean;
  onRequireAuth?: (action: () => void, title?: string) => void;
}

export const MasterRosterTable: React.FC<MasterRosterTableProps> = ({
  events,
  personnelList,
  zones,
  conflictMap,
  theme = DEFAULT_THEME,
  columnTitles = DEFAULT_COLUMN_TITLES,
  onUpdateColumnTitles,
  customRoleNames = DEFAULT_CUSTOM_ROLE_NAMES,
  serviceTypes = DEFAULT_SERVICE_TYPES,
  colorMode = 'light',
  monthlyDutyConfigs,
  onUpdateMonthlyDutyConfig,
  onUpdateAssignment,
  onEditEvent,
  onDeleteEvent,
  onDuplicateEvent,
  onOpenShareModal,
  onFocusConflicts,
  onBatchAddEvents,
  onNavigateToArchive,
  onAddEvent,
  focusedEventId,
  focusedRoleId,
  isUnlocked = false,
  onRequireAuth,
}) => {
  const isDark = colorMode === 'dark';

  // 5-month window: [Current-2, Current-1, Current, Current+1, Current+2]
  const { months: windowMonths, currentMonth: defaultCurrentMonth } = useMemo(() => {
    return getRosterWindowMonths();
  }, []);

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    if (windowMonths.includes('2026-08')) {
      return '2026-08';
    }
    return defaultCurrentMonth;
  });

  const [isGenerateMonthModalOpen, setIsGenerateMonthModalOpen] = useState(false);

  // Dynamic slot counts per event for expandable roles (worship leaders, vocals, PA, outreach)
  const [extraWorshipLeaders, setExtraWorshipLeaders] = useState<Record<string, number>>({});
  const [extraVocals, setExtraVocals] = useState<Record<string, number>>({});
  const [extraPa, setExtraPa] = useState<Record<string, number>>({});
  const [extraOutreach, setExtraOutreach] = useState<Record<string, number>>({});

  // View Mode: 'table' (Grid 12-columns) or 'cards' (Mobile/Tablet Card Feed) - default to table grid
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Fullscreen Landscape State for Mobile / Tablet / Desktop
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mainWrapperRef = useRef<HTMLDivElement>(null);

  const handleToggleFullscreen = async () => {
    const targetElem = mainWrapperRef.current || document.documentElement;
    if (!document.fullscreenElement) {
      try {
        if (targetElem.requestFullscreen) {
          await targetElem.requestFullscreen();
        }
        setIsFullscreen(true);
        // Request landscape orientation lock on mobile/tablet devices
        try {
          if (window.screen?.orientation && 'lock' in window.screen.orientation) {
            // @ts-expect-error orientation lock
            await window.screen.orientation.lock('landscape').catch(() => {});
          }
        } catch {
          // ignore orientation lock restriction
        }
      } catch {
        // ignore
      }
    } else {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
        setIsFullscreen(false);
        try {
          if (window.screen?.orientation && 'unlock' in window.screen.orientation) {
            window.screen.orientation.unlock();
          }
        } catch {
          // ignore
        }
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Canvas Zoom state (50% to 150%)
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const initialZoomRef = useRef<number>(100);
  const [scrollPercent, setScrollPercent] = useState<number>(0);

  const handleTableContainerScroll = () => {
    if (tableContainerRef.current) {
      const el = tableContainerRef.current;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll > 0) {
        const pct = Math.round((el.scrollLeft / maxScroll) * 100);
        setScrollPercent(pct);
      } else {
        setScrollPercent(0);
      }
    }
  };

  // Directional scroll helpers
  const handleScroll = (direction: 'left' | 'right' | 'top' | 'bottom') => {
    if (!tableContainerRef.current) return;
    const container = tableContainerRef.current;
    const scrollAmount = 300;
    if (direction === 'left') container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    if (direction === 'right') container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    if (direction === 'top') container.scrollBy({ top: -scrollAmount, behavior: 'smooth' });
    if (direction === 'bottom') container.scrollBy({ top: scrollAmount, behavior: 'smooth' });
  };

  const handleZoom = (delta: number) => {
    setZoomLevel((prev) => Math.min(150, Math.max(50, prev + delta)));
  };

  const handleResetZoom = () => {
    setZoomLevel(100);
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
    }
  };

  // Automatically calculate optimal zoom to fit mobile / tablet screens without horizontal scrollbar
  const handleFitWidth = () => {
    if (tableContainerRef.current) {
      const containerWidth = tableContainerRef.current.clientWidth - 28;
      // Target master table min width is 1380px
      const targetZoom = Math.min(125, Math.max(50, Math.round((containerWidth / 1380) * 100)));
      setZoomLevel(targetZoom);
      tableContainerRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
    }
  };

  // Pinch to Zoom Touch Events for Mobile / Tablet
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchStartDistRef.current = dist;
      initialZoomRef.current = zoomLevel;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchStartDistRef.current !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDistRef.current;
      const newZoom = Math.min(150, Math.max(50, Math.round(initialZoomRef.current * factor)));
      setZoomLevel(newZoom);
    }
  };

  const handleTouchEnd = () => {
    touchStartDistRef.current = null;
  };

  // Month navigation
  const currentMonthIdx = windowMonths.indexOf(selectedMonth);
  const canGoPrevMonth = currentMonthIdx > 0;
  const canGoNextMonth = currentMonthIdx < windowMonths.length - 1;

  const handlePrevMonth = () => {
    if (canGoPrevMonth) {
      setSelectedMonth(windowMonths[currentMonthIdx - 1]);
    }
  };

  const handleNextMonth = () => {
    if (canGoNextMonth) {
      setSelectedMonth(windowMonths[currentMonthIdx + 1]);
    }
  };

  // Filter events strictly for selected month
  const monthEvents = useMemo(() => {
    const raw = (events || []).filter((e) => {
      if (!e || !e.date) return false;
      const normalized = normalizeDate(e.date);
      return normalized.startsWith(selectedMonth);
    });
    return sortServiceEvents(raw);
  }, [events, selectedMonth]);

  // Current month's duty footer config
  const currentFooterConfig = useMemo(() => {
    if (monthlyDutyConfigs && monthlyDutyConfigs[selectedMonth]) {
      return monthlyDutyConfigs[selectedMonth];
    }
    return {
      ...DEFAULT_MONTHLY_FOOTER_CONFIG,
      monthKey: selectedMonth,
    };
  }, [monthlyDutyConfigs, selectedMonth]);

  const handleUpdateFooter = (newCfg: MonthlyDutyFooterConfig) => {
    if (onUpdateMonthlyDutyConfig) {
      onUpdateMonthlyDutyConfig(selectedMonth, newCfg);
    }
  };

  // Quick Copy Announcement Text
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const handleCopyText = (evt: ServiceEvent) => {
    const text = generateAnnouncementText(evt, personnelList, customRoleNames);
    navigator.clipboard.writeText(text);
    setCopyToast(`已复制 ${evt.date} 的事奉通告！`);
    setTimeout(() => setCopyToast(null), 2500);
  };

  // Colors based on theme or column config
  const cols = theme?.columns || {
    dateHeader: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#000000', dropdownBg: '#ffffff', textColor: '#000000' },
    speaker: theme.group1,
    chairman: theme.group1,
    worship: theme.group2,
    paLighting: theme.group3,
    media: theme.group3,
    hospitality: theme.group4,
    cleaning: theme.group4,
    outreach: theme.group5,
  };

  return (
    <div ref={mainWrapperRef} className={`flex flex-col h-full bg-slate-100 dark:bg-slate-950 p-2 sm:p-3 lg:p-4 space-y-3 select-text ${isFullscreen ? 'fixed inset-0 z-50 p-2 bg-slate-950' : ''}`}>
      
      {/* Toast Notification */}
      {copyToast && (
        <div className="fixed top-16 right-6 z-50 bg-slate-900 text-white px-4 py-2 rounded-xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-top-2 flex items-center gap-2 border border-slate-700">
          <span>📋</span>
          <span>{copyToast}</span>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-3 shadow-xs flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        
        {/* Left: 3-Month Window Tabs (Mobile optimized, won't overflow) */}
        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap max-w-full">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 sm:p-1 rounded-xl border border-slate-200 dark:border-slate-700 max-w-full">
            <button
              onClick={handlePrevMonth}
              disabled={!canGoPrevMonth}
              className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors"
              title="上个月"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-0.5 sm:gap-1 px-0.5">
              {windowMonths.map((m) => {
                const isSelected = m === selectedMonth;
                const isCur = m === defaultCurrentMonth;
                const count = (events || []).filter((e) => normalizeDate(e.date).startsWith(m)).length;

                return (
                  <button
                    key={m}
                    onClick={() => setSelectedMonth(m)}
                    className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-xs font-extrabold transition-all whitespace-nowrap flex items-center gap-1 ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{m}</span>
                    {isCur && (
                      <span className={`text-[9px] px-1 py-0.2 rounded font-bold ${
                        isSelected ? 'bg-indigo-700 text-white' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      }`}>
                        本月
                      </span>
                    )}
                    {count > 0 && (
                      <span className={`text-[10px] font-mono opacity-80 ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                        ({count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleNextMonth}
              disabled={!canGoNextMonth}
              className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 text-slate-600 dark:text-slate-300 transition-colors"
              title="下个月"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {onNavigateToArchive && (
            <button
              onClick={onNavigateToArchive}
              className="px-2 sm:px-2.5 py-1 sm:py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
              title="查看历史与未来所有排班"
            >
              <FolderArchive className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">全部记录</span>
            </button>
          )}
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* Mobile & Tablet Fullscreen / Landscape Switcher */}
          <button
            onClick={handleToggleFullscreen}
            className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors shadow-2xs"
            title={isFullscreen ? "退出全屏" : "全屏横屏查看 (适合手机/平板)"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-indigo-500" /> : <Maximize2 className="w-3.5 h-3.5 text-indigo-500" />}
            <span className="hidden xs:inline">{isFullscreen ? "退出全屏" : "全屏横屏"}</span>
          </button>

          {/* View Mode Toggle: Card Timeline (Mobile/Tablet friendly) vs Master Table Grid */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="切换至卡片流视图 (更适合手机直屏与平板快捷浏览)"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>卡片视图</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="切换至完整 12 列总表网格"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>表格网格</span>
            </button>
          </div>

          {/* Zoom Controls (Responsive for Mobile, Tablet and Desktop) */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 sm:p-1 border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => handleZoom(-10)}
              disabled={zoomLevel <= 50}
              className="p-1 sm:p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-30"
              title="缩小 (50%~150%)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200 min-w-[34px] sm:min-w-[38px] text-center">
              {zoomLevel}%
            </span>
            <button
              onClick={() => handleZoom(10)}
              disabled={zoomLevel >= 150}
              className="p-1 sm:p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors disabled:opacity-30"
              title="放大 (50%~150%)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleFitWidth}
              className="px-1.5 sm:px-2 py-1 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 text-[11px] font-bold transition-colors ml-0.5 border-l border-slate-200 dark:border-slate-700 flex items-center gap-1"
              title="自动根据当前屏幕适应最佳宽度 (适合手机与平板横竖屏)"
            >
              <Scan className="w-3 h-3 text-indigo-500" />
              <span className="hidden sm:inline">适应宽</span>
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1 sm:p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300 transition-colors ml-0.5 border-l border-slate-200 dark:border-slate-700"
              title="重置缩放 100%"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Generate Standard Month Button (Admin only) */}
          {isUnlocked && onBatchAddEvents && (
            <button
              onClick={() => setIsGenerateMonthModalOpen(true)}
              className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <CalendarCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">一键生成标准月</span>
              <span className="sm:hidden">生成月</span>
            </button>
          )}

          {/* Add Event Button (Admin only) */}
          {isUnlocked && onAddEvent && (
            <button
              onClick={onAddEvent}
              className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-300 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>新增聚会</span>
            </button>
          )}

          {/* Share / Export Button (主日事奉表) */}
          <button
            onClick={() => onOpenShareModal()}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>主日事奉表</span>
          </button>
        </div>
      </div>

      {/* Top Horizontal Scroll Controller Bar (日程表上方，方便无需滑到底部直接随时左右拉动查看全部 12 列) */}
      {viewMode === 'table' && monthEvents.length > 0 && (
        <div className="mb-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3 text-xs shadow-2xs">
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold shrink-0 text-[11px]">
            <MoveLeft className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">左滑</span>
          </div>
          
          <div className="flex-1 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={scrollPercent}
              onChange={(e) => {
                const val = Number(e.target.value);
                setScrollPercent(val);
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  if (maxScroll > 0) {
                    tableContainerRef.current.scrollLeft = (val / 100) * maxScroll;
                  }
                }
              }}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
              title="左右拖动滚动条查看全部 12 列岗位"
            />
          </div>

          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold shrink-0 text-[11px]">
            <span className="hidden sm:inline">右滑</span>
            <MoveRight className="w-3.5 h-3.5 text-indigo-500" />
          </div>

          {/* Quick Jump Buttons */}
          <div className="flex items-center gap-1 shrink-0 pl-1.5 border-l border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  tableContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              最左
            </button>
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  tableContainerRef.current.scrollTo({ left: maxScroll / 2, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              居中
            </button>
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  tableContainerRef.current.scrollTo({ left: maxScroll, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              最右
            </button>
          </div>
        </div>
      )}

      {/* Main Container: Supports Card Mode & Table Mode with Touch Pinch Gestures */}
      <div 
        ref={tableContainerRef}
        onScroll={handleTableContainerScroll}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl shadow-xs overflow-auto transition-all"
      >
        <div 
          style={{ 
            zoom: `${zoomLevel}%`,
            minWidth: viewMode === 'table' ? '1380px' : 'auto',
          }}
          className="p-2 sm:p-3 select-text"
        >
          {monthEvents.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
              <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 stroke-1" />
              <div className="space-y-1">
                <p className="font-bold text-slate-700 dark:text-slate-200 text-base">
                  【{selectedMonth}】暂无排班数据
                </p>
                {isUnlocked ? (
                  <p className="text-xs text-slate-500 max-w-sm">
                    您可以点击下方「一键生成标准月」自动生成主日及祷告会，或点击「新增聚会」手动添加。
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 max-w-sm">
                    当前月份暂未安排事奉表，请切换至其他月份浏览。
                  </p>
                )}
              </div>
              {isUnlocked && onBatchAddEvents && (
                <button
                  onClick={() => setIsGenerateMonthModalOpen(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>一键生成【{selectedMonth}】主日事奉表</span>
                </button>
              )}
            </div>
          ) : viewMode === 'cards' ? (
            /* CARD TIMELINE VIEW (Optimized for Mobile Portrait/Landscape & Tablets) */
            <div className="space-y-4 max-w-6xl mx-auto">
              {monthEvents.map((evt) => {
                const isPrayer = isPrayerMeeting(evt);
                const isCommunion = evt.isCommunion;
                const isFocused = focusedEventId === evt.id;
                const dateLeaves = getLeavesForDate(evt.date, personnelList);

                // Expansion counts
                const leaderCount = extraWorshipLeaders[evt.id] || (evt.assignments?.worship_leader_2 ? 2 : 1);
                const vocalCount = extraVocals[evt.id] || (evt.assignments?.vocal_3 ? 3 : (evt.assignments?.vocal_2 ? 2 : 1));
                const paCount = extraPa[evt.id] || (evt.assignments?.pa_lighting_2 ? 2 : 1);
                const outreachCount = extraOutreach[evt.id] || (evt.assignments?.outreach_zone_2 ? 2 : 1);

                return (
                  <div 
                    key={evt.id}
                    className={`bg-slate-50 dark:bg-slate-800/60 rounded-xl border transition-all ${
                      isFocused
                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md'
                        : 'border-slate-200 dark:border-slate-700/80 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-slate-800/90 rounded-t-xl">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {/* Date & Day */}
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                            {evt.date}
                          </span>
                        </div>

                        {/* Service Type Tag / Time */}
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {evt.time || '10:00 - 12:00'}
                        </span>

                        {/* Service Type Name */}
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded font-black text-xs">
                          {evt.serviceType}
                        </span>

                        {/* Badges */}
                        {isCommunion && (
                          <span className="px-2 py-0.5 bg-rose-500 text-white rounded font-black text-xs shadow-2xs">
                            🍷 圣餐主日
                          </span>
                        )}
                        {isPrayer && (
                          <span className="px-2 py-0.5 bg-amber-500 text-white rounded font-black text-xs shadow-2xs whitespace-nowrap">
                            🙏 祷告会
                          </span>
                        )}
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyText(evt)}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                          title="复制此场次事奉通告"
                        >
                          <Copy className="w-3 h-3" />
                          <span>复制通告</span>
                        </button>

                        {isUnlocked && (
                          <>
                            <button
                              onClick={() => onEditEvent(evt)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                              title="编辑场次信息"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => onDuplicateEvent(evt)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                              title="以此为模板复制排班"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => onDeleteEvent(evt.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950"
                              title="删除此场次"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Date Leaves Alert Banner */}
                    {isUnlocked && dateLeaves.length > 0 && (
                      <div className="px-3 sm:px-4 py-1.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-1.5 flex-wrap">
                        <UserX className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>本日请假人员：</span>
                        {dateLeaves.map((l) => (
                          <span key={l.person.id} className="px-1.5 py-0.2 bg-rose-100 dark:bg-rose-900/80 rounded text-[11px] font-extrabold text-rose-900 dark:text-rose-100">
                            {l.person.name} ({l.reason})
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Card Body: Role Groups in Responsive Grid */}
                    <div className="p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {/* Group 1: 讲员与主席 */}
                      <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-indigo-500" />
                            <span>讲员 & 主席</span>
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.speaker || '讲员 (翻译员)'}
                            </label>
                            {isPrayer ? (
                              <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                            ) : (
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.speaker_translator || null}
                                conflicts={conflictMap[evt.id]?.speaker_translator || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'speaker_translator', name: '讲员 (翻译员)', groupId: 'group_speaker' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'speaker_translator', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                            )}
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.chairman || '主席'}
                            </label>
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.chairman || null}
                              conflicts={conflictMap[evt.id]?.chairman || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              role={{ id: 'chairman', name: '主席', groupId: 'group_speaker' }}
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'chairman', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Group 2: 敬拜赞美乐团 */}
                      <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2.5 md:col-span-1 xl:col-span-2">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <Music className="w-3.5 h-3.5 text-indigo-500" />
                            <span>敬拜赞美乐团</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {/* 领诗 */}
                          <div>
                            <div className="flex items-center justify-between mb-0.5">
                              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {columnTitles.worshipLeader || '领诗 (敬拜主领)'}
                              </label>
                              {isUnlocked && leaderCount < 5 && (
                                <button
                                  onClick={() => setExtraWorshipLeaders((prev) => ({ ...prev, [evt.id]: leaderCount + 1 }))}
                                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-0.5"
                                >
                                  <Plus className="w-2.5 h-2.5" /> 加领诗
                                </button>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              {Array.from({ length: leaderCount }).map((_, idx) => {
                                const slotKey = idx === 0 ? 'worship_leader_1' : `worship_leader_${idx + 1}`;
                                return (
                                  <div key={slotKey} className="w-full">
                                    <RosterCell
                                      event={evt}
                                      assignment={evt.assignments?.[slotKey] || null}
                                      conflicts={conflictMap[evt.id]?.[slotKey] || []}
                                      personnelList={personnelList}
                                      zones={zones}
                                      allEvents={events}
                                      isUnlocked={isUnlocked}
                                      role={{ id: slotKey, name: `领诗${idx > 0 ? idx + 1 : ''}`, groupId: 'group_worship' }}
                                      onUpdate={(val) => onUpdateAssignment(evt.id, slotKey, val)}
                                      onFocusConflicts={onFocusConflicts}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* 伴唱 */}
                          <div>
                            <div className="flex items-center justify-between mb-0.5">
                              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {columnTitles.vocal || '伴唱'}
                              </label>
                              {isUnlocked && vocalCount < 3 && (
                                <button
                                  onClick={() => setExtraVocals((prev) => ({ ...prev, [evt.id]: vocalCount + 1 }))}
                                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-0.5"
                                >
                                  <Plus className="w-2.5 h-2.5" /> 加伴唱
                                </button>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              {Array.from({ length: vocalCount }).map((_, idx) => {
                                const slotKey = `vocal_${idx + 1}`;
                                return (
                                  <div key={slotKey} className="w-full">
                                    <RosterCell
                                      event={evt}
                                      assignment={evt.assignments?.[slotKey] || null}
                                      conflicts={conflictMap[evt.id]?.[slotKey] || []}
                                      personnelList={personnelList}
                                      zones={zones}
                                      allEvents={events}
                                      isUnlocked={isUnlocked}
                                      role={{ id: slotKey, name: `伴唱${idx + 1}`, groupId: 'group_worship' }}
                                      onUpdate={(val) => onUpdateAssignment(evt.id, slotKey, val)}
                                      onFocusConflicts={onFocusConflicts}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* 乐团 (鼓手 / 贝斯 / 吉他) */}
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.band || '乐团 (鼓手/贝斯/吉他)'}
                            </label>
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.band_drummer || null}
                                conflicts={conflictMap[evt.id]?.band_drummer || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'band_drummer', name: '鼓手', groupId: 'group_worship' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'band_drummer', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.band_bassist || null}
                                conflicts={conflictMap[evt.id]?.band_bassist || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'band_bassist', name: '贝斯', groupId: 'group_worship' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'band_bassist', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.band_guitar || null}
                                conflicts={conflictMap[evt.id]?.band_guitar || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'band_guitar', name: '吉他', groupId: 'group_worship' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'band_guitar', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                            </div>
                          </div>

                          {/* 键盘 / 钢琴 */}
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.keyboard || '钢琴 / 键盘'}
                            </label>
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.keyboard_piano || null}
                                conflicts={conflictMap[evt.id]?.keyboard_piano || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'keyboard_piano', name: '钢琴/键盘1', groupId: 'group_worship' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'keyboard_piano', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.keyboard_synthesizer || null}
                                conflicts={conflictMap[evt.id]?.keyboard_synthesizer || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'keyboard_synthesizer', name: 'Keyboard2', groupId: 'group_worship' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'keyboard_synthesizer', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Group 3: 影音技术 */}
                      <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="font-black text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                            <span>影音与控制</span>
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <div className="flex items-center justify-between mb-0.5">
                              <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                {columnTitles.paLighting || 'PA音响 / 灯光'}
                              </label>
                              {isUnlocked && paCount < 2 && (
                                <button
                                  onClick={() => setExtraPa((prev) => ({ ...prev, [evt.id]: 2 }))}
                                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-0.5"
                                >
                                  <Plus className="w-2.5 h-2.5" /> 加同工
                                </button>
                              )}
                            </div>
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.pa_lighting_1 || null}
                                conflicts={conflictMap[evt.id]?.pa_lighting_1 || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'pa_lighting_1', name: 'PA音响/灯光1', groupId: 'group_av' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'pa_lighting_1', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              {(isUnlocked ? paCount >= 2 : !!evt.assignments?.pa_lighting_2) && (
                                <div className="w-full">
                                  <RosterCell
                                    event={evt}
                                    assignment={evt.assignments?.pa_lighting_2 || null}
                                    conflicts={conflictMap[evt.id]?.pa_lighting_2 || []}
                                    personnelList={personnelList}
                                    zones={zones}
                                    allEvents={events}
                                    isUnlocked={isUnlocked}
                                    role={{ id: 'pa_lighting_2', name: 'PA音响/灯光2', groupId: 'group_av' }}
                                    onUpdate={(val) => onUpdateAssignment(evt.id, 'pa_lighting_2', val)}
                                    onFocusConflicts={onFocusConflicts}
                                  />
                                </div>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.media || '媒体投屏'}
                            </label>
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.media_operator || null}
                              conflicts={conflictMap[evt.id]?.media_operator || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              role={{ id: 'media_operator', name: '媒体投屏', groupId: 'group_av' }}
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'media_operator', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Group 4: 招待与场地清洁 */}
                      <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="font-black text-xs text-slate-800 dark:text-slate-200">
                            🤝 招待与场地清洁
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.hospitality || '签到 / 招待'}
                            </label>
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.hospitality_signin || null}
                                conflicts={conflictMap[evt.id]?.hospitality_signin || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'hospitality_signin', name: '签到招待', groupId: 'group_hospitality' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'hospitality_signin', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.hospitality_usher || null}
                                conflicts={conflictMap[evt.id]?.hospitality_usher || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'hospitality_usher', name: '招待', groupId: 'group_hospitality' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'hospitality_usher', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">
                              {columnTitles.cleaning || '场地清洁'}
                            </label>
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.cleaning_toilet || null}
                                conflicts={conflictMap[evt.id]?.cleaning_toilet || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'cleaning_toilet', name: '洗手间清洁', groupId: 'group_hospitality' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'cleaning_toilet', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.cleaning_trash_vacuum || null}
                                conflicts={conflictMap[evt.id]?.cleaning_trash_vacuum || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'cleaning_trash_vacuum', name: '吸尘倒垃圾', groupId: 'group_hospitality' }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'cleaning_trash_vacuum', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Group 5: 荣美安老院 */}
                      <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                          <span className="font-black text-xs text-slate-800 dark:text-slate-200">
                            🏡 荣美安老院服侍
                          </span>
                          {isUnlocked && outreachCount < 2 && !isPrayer && (
                            <button
                              onClick={() => setExtraOutreach((prev) => ({ ...prev, [evt.id]: 2 }))}
                              className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-0.5"
                            >
                              <Plus className="w-2.5 h-2.5" /> 加小区
                            </button>
                          )}
                        </div>
                        <div>
                          {isPrayer ? (
                            <div className="py-4 text-slate-400 text-xs font-mono text-center">- 祷告会不设安老院服侍 -</div>
                          ) : (
                            <div className="space-y-1.5">
                              <RosterCell
                                event={evt}
                                assignment={evt.assignments?.outreach_zone_1 || null}
                                conflicts={conflictMap[evt.id]?.outreach_zone_1 || []}
                                personnelList={personnelList}
                                zones={zones}
                                allEvents={events}
                                isUnlocked={isUnlocked}
                                role={{ id: 'outreach_zone_1', name: '荣美安老院', groupId: 'group_outreach', supportZone: true }}
                                onUpdate={(val) => onUpdateAssignment(evt.id, 'outreach_zone_1', val)}
                                onFocusConflicts={onFocusConflicts}
                              />
                              {(isUnlocked ? outreachCount >= 2 : !!evt.assignments?.outreach_zone_2) && (
                                <div className="w-full">
                                  <RosterCell
                                    event={evt}
                                    assignment={evt.assignments?.outreach_zone_2 || null}
                                    conflicts={conflictMap[evt.id]?.outreach_zone_2 || []}
                                    personnelList={personnelList}
                                    zones={zones}
                                    allEvents={events}
                                    isUnlocked={isUnlocked}
                                    role={{ id: 'outreach_zone_2', name: '荣美安老院2', groupId: 'group_outreach', supportZone: true }}
                                    onUpdate={(val) => onUpdateAssignment(evt.id, 'outreach_zone_2', val)}
                                    onFocusConflicts={onFocusConflicts}
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <table className="w-full border-collapse border border-slate-900 dark:border-slate-700 text-xs">
              
              {/* Table Column Headers (Directly matching image.png) */}
              <thead>
                <tr className="divide-x divide-slate-900 dark:divide-slate-700 text-center font-black tracking-tight text-slate-900 dark:text-slate-100">
                  
                  {/* Col 1: 日期 */}
                  <th 
                    style={{ backgroundColor: cols.dateHeader?.headerBg || '#e2e8f0', color: cols.dateHeader?.headerText || '#000000' }}
                    className="p-2 w-[175px] min-w-[175px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-sm select-none"
                  >
                    日期
                  </th>

                  {/* Col 2: 讲员 (翻译员) */}
                  <th 
                    style={{ backgroundColor: cols.speaker?.headerBg || '#e2e8f0', color: cols.speaker?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight">
                      {columnTitles.speaker || '讲员 (翻译员)'}
                    </div>
                  </th>

                  {/* Col 3: 主席 */}
                  <th 
                    style={{ backgroundColor: cols.chairman?.headerBg || '#e2e8f0', color: cols.chairman?.headerText || '#000000' }}
                    className="p-2 w-[115px] min-w-[115px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div>{columnTitles.chairman || '主席'}</div>
                  </th>

                  {/* Col 4: 领诗 */}
                  <th 
                    style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div>{columnTitles.worshipLeader || '领诗'}</div>
                  </th>

                  {/* Col 5: 伴唱 */}
                  <th 
                    style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div>{columnTitles.vocal || '伴唱'}</div>
                  </th>

                  {/* Col 6: Drummer, Bassist, Guitar */}
                  <th 
                    style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
                    className="p-2 w-[135px] min-w-[135px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[11px]">
                      {columnTitles.band || 'Drummer\nBassist\nGuitar'}
                    </div>
                  </th>

                  {/* Col 7: 钢琴, Keyboard */}
                  <th 
                    style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[11px]">
                      {columnTitles.keyboard || '钢琴\nKeyboard'}
                    </div>
                  </th>

                  {/* Col 8: PA Crew, Lighting */}
                  <th 
                    style={{ backgroundColor: cols.paLighting?.headerBg || '#e2e8f0', color: cols.paLighting?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[11px]">
                      {columnTitles.paLighting || 'PA Crew\nLighting'}
                    </div>
                  </th>

                  {/* Col 9: 媒体 */}
                  <th 
                    style={{ backgroundColor: cols.media?.headerBg || '#e2e8f0', color: cols.media?.headerText || '#000000' }}
                    className="p-2 w-[140px] min-w-[140px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div>{columnTitles.media || '媒体'}</div>
                  </th>

                  {/* Col 10: 签到 招待员 */}
                  <th 
                    style={{ backgroundColor: cols.hospitality?.headerBg || '#e2e8f0', color: cols.hospitality?.headerText || '#000000' }}
                    className="p-2 w-[140px] min-w-[140px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[11px]">
                      {columnTitles.hospitality || '签到\n招待员'}
                    </div>
                  </th>

                  {/* Col 11: 清洁 (散会后，洗厕所、倒垃圾、吸尘) */}
                  <th 
                    style={{ backgroundColor: cols.cleaning?.headerBg || '#e2e8f0', color: cols.cleaning?.headerText || '#000000' }}
                    className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[10.5px]">
                      {columnTitles.cleaning || '清洁\n(散会后，洗厕所、倒垃圾、吸尘)'}
                    </div>
                  </th>

                  {/* Col 12: 荣美国度安老院服侍 */}
                  <th 
                    style={{ backgroundColor: cols.outreach?.headerBg || '#e2e8f0', color: cols.outreach?.headerText || '#000000' }}
                    className="p-2 w-[125px] min-w-[125px] border-b-2 border-slate-900 dark:border-slate-700 text-center font-extrabold text-xs"
                  >
                    <div className="whitespace-pre-line leading-tight text-[10.5px]">
                      {columnTitles.outreach || '荣美\n安老院\n服侍'}
                    </div>
                  </th>
                </tr>
              </thead>

              {/* Table Rows per Service Event */}
              <tbody className="divide-y-2 divide-slate-900 dark:divide-slate-700">
                {monthEvents.map((evt, rowIdx) => {
                  const isPrayer = isPrayerMeeting(evt);
                  const leavesToday = getLeavesForDate(evt.date, personnelList);

                  // Extract date parts for clean display
                  const dateParts = evt.date.split(/[-/]/);
                  const displayDay = dateParts.length === 3 ? `${parseInt(dateParts[2], 10)}/${parseInt(dateParts[1], 10)}` : evt.date;

                  // Day of week
                  let dayOfWeekStr = '';
                  try {
                    const d = new Date(evt.date.replace(/\//g, '-'));
                    const days = ['主日', '一', '二', '三', '四', '五', '六'];
                    dayOfWeekStr = days[d.getDay()] ? `(${days[d.getDay()]})` : '';
                  } catch (e) {
                    dayOfWeekStr = '';
                  }

                  // Dynamic slot counts
                  const worshipSlotCount = extraWorshipLeaders[evt.id] || (
                    evt.assignments?.worship_leader_5 ? 5 :
                    evt.assignments?.worship_leader_4 ? 4 :
                    evt.assignments?.worship_leader_3 ? 3 :
                    evt.assignments?.worship_leader_2 ? 2 : 1
                  );

                  const vocalSlotCount = extraVocals[evt.id] || (
                    evt.assignments?.vocal_3 ? 3 :
                    evt.assignments?.vocal_2 ? 2 : 1
                  );

                  const paSlotCount = extraPa[evt.id] || (
                    evt.assignments?.pa_lighting_2 ? 2 : 1
                  );

                  const outreachSlotCount = extraOutreach[evt.id] || (
                    evt.assignments?.outreach_zone_2 ? 2 : 1
                  );

                  return (
                    <tr 
                      key={evt.id}
                      className={`divide-x divide-slate-900 dark:divide-slate-700 align-top transition-colors ${
                        isPrayer 
                          ? 'bg-amber-100/70 dark:bg-amber-950/40' 
                          : rowIdx % 2 === 0 
                          ? 'bg-white dark:bg-slate-900' 
                          : 'bg-slate-50/70 dark:bg-slate-800/30'
                      }`}
                    >
                      {/* Col 1: 日期 / 场次 (含圣餐标签 & 当天请假人员) */}
                      <td className={`p-1.5 space-y-1 font-medium ${isPrayer ? '' : 'bg-slate-50 dark:bg-slate-800/60'}`}>
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-baseline gap-1">
                            <span className="font-black text-sm text-slate-900 dark:text-white">
                              {displayDay}
                            </span>
                            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                              {dayOfWeekStr}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* 圣餐主日 Red Badge (Matching image.png) */}
                            {evt.isCommunion && (
                              <span className="px-1.5 py-0.2 bg-red-600 text-white font-extrabold text-[10px] rounded shadow-2xs whitespace-nowrap animate-pulse">
                                圣餐
                              </span>
                            )}
                            {/* 星期五祷告会 / 守望祷告会 Badge */}
                            {isPrayer && (
                              <span className="px-1.5 py-0.2 bg-amber-400 text-slate-900 font-black text-[10px] rounded shadow-2xs whitespace-nowrap border border-amber-500">
                                祷告会
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Event Title / Time */}
                        <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight">
                          {evt.title || evt.eventType}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 leading-tight">
                          {evt.time || `${evt.startTime || ''} - ${evt.endTime || ''}`}
                        </div>

                        {/* 当天请假的服侍人员 display */}
                        {isUnlocked && leavesToday.length > 0 && (
                          <div className="pt-1 mt-0.5 border-t border-slate-200 dark:border-slate-700">
                            <div className="p-1 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/50 text-[10px] space-y-0.5">
                              <div className="font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1 leading-none">
                                <UserX className="w-2.5 h-2.5 text-rose-600 shrink-0" />
                                <span>请假:</span>
                              </div>
                              <div className="text-rose-900 dark:text-rose-200 font-bold leading-tight">
                                {leavesToday.map((l, i) => (
                                  <span key={l.person.id}>
                                    {l.person.name}
                                    {l.reason ? `(${l.reason})` : ''}
                                    {i < leavesToday.length - 1 ? '、' : ''}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Quick Row Actions (Edit, Copy, Delete) */}
                        <div className="flex items-center gap-1 pt-0.5 opacity-60 hover:opacity-100 transition-opacity">
                          {isUnlocked && (
                            <button
                              onClick={() => onEditEvent(evt)}
                              className="p-0.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                              title="编辑此场次信息"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            onClick={() => handleCopyText(evt)}
                            className="p-0.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                            title="复制本场事奉通告"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          {isUnlocked && (
                            <>
                              <button
                                onClick={() => onDuplicateEvent(evt)}
                                className="p-0.5 text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                                title="复制本场所有排班"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => onDeleteEvent(evt.id)}
                                className="p-0.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 dark:hover:bg-rose-950"
                                title="删除此场次"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Col 2: 讲员 (翻译员) */}
                      <td className={`p-1 space-y-0.5 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                        {isPrayer ? (
                          <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                        ) : (
                          <>
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.speaker || null}
                              conflicts={conflictMap[evt.id]?.speaker || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="讲员:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'speaker', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.translator || null}
                              conflicts={conflictMap[evt.id]?.translator || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="翻译:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'translator', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          </>
                        )}
                      </td>

                      {/* Col 3: 主席 */}
                      <td className={`p-1 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                        {isPrayer ? (
                          <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                        ) : (
                          <RosterCell
                            event={evt}
                            assignment={evt.assignments?.chairman || null}
                            conflicts={conflictMap[evt.id]?.chairman || []}
                            personnelList={personnelList}
                            zones={zones}
                            allEvents={events}
                            isUnlocked={isUnlocked}
                            onUpdate={(val) => onUpdateAssignment(evt.id, 'chairman', val)}
                            onFocusConflicts={onFocusConflicts}
                          />
                        )}
                      </td>

                      {/* Col 4: 领诗 (Default 1, Max 5) */}
                      <td className="p-1 space-y-0.5">
                        {Array.from({ length: worshipSlotCount }).map((_, idx) => {
                          const slotNum = idx + 1;
                          const roleKey = `worship_leader_${slotNum}`;
                          return (
                            <RosterCell
                              key={roleKey}
                              event={evt}
                              assignment={evt.assignments?.[roleKey] || null}
                              conflicts={conflictMap[evt.id]?.[roleKey] || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label={worshipSlotCount > 1 ? `领诗${slotNum}:` : undefined}
                              onUpdate={(val) => onUpdateAssignment(evt.id, roleKey, val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          );
                        })}

                        {isUnlocked && worshipSlotCount < 5 && (
                          <button
                            onClick={() =>
                              setExtraWorshipLeaders((prev) => ({
                                ...prev,
                                [evt.id]: worshipSlotCount + 1,
                              }))
                            }
                            className="w-full py-0.5 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 rounded text-[10px] font-bold text-slate-500 dark:text-slate-400 transition-colors flex items-center justify-center gap-1"
                            title="添加领诗同工"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </td>

                      {/* Col 5: 伴唱 (Default 1, Max 3) */}
                      <td className="p-1 space-y-0.5">
                        {Array.from({ length: vocalSlotCount }).map((_, idx) => {
                          const slotNum = idx + 1;
                          const roleKey = `vocal_${slotNum}`;
                          return (
                            <RosterCell
                              key={roleKey}
                              event={evt}
                              assignment={evt.assignments?.[roleKey] || null}
                              conflicts={conflictMap[evt.id]?.[roleKey] || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label={vocalSlotCount > 1 ? `伴唱${slotNum}:` : undefined}
                              onUpdate={(val) => onUpdateAssignment(evt.id, roleKey, val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          );
                        })}

                        {isUnlocked && vocalSlotCount < 3 && (
                          <button
                            onClick={() =>
                              setExtraVocals((prev) => ({
                                ...prev,
                                [evt.id]: vocalSlotCount + 1,
                              }))
                            }
                            className="w-full py-0.5 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 rounded text-[10px] font-bold text-slate-500 dark:text-slate-400 transition-colors flex items-center justify-center gap-1"
                            title="添加伴唱同工"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </td>

                      {/* Col 6: Drummer, Bassist, Guitar (Stacked) */}
                      <td className="p-1 space-y-0.5">
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.band_drum || null}
                          conflicts={conflictMap[evt.id]?.band_drum || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Drum:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'band_drum', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.band_bass || null}
                          conflicts={conflictMap[evt.id]?.band_bass || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Bass:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'band_bass', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.band_guitar || null}
                          conflicts={conflictMap[evt.id]?.band_guitar || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Guitar:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'band_guitar', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                      </td>

                      {/* Col 7: 钢琴, Keyboard (Stacked) */}
                      <td className="p-1 space-y-0.5">
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.keyboard_piano || null}
                          conflicts={conflictMap[evt.id]?.keyboard_piano || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="钢琴:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'keyboard_piano', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.keyboard_synth || null}
                          conflicts={conflictMap[evt.id]?.keyboard_synth || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Keyboard:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'keyboard_synth', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                      </td>

                      {/* Col 8: PA Crew, Lighting (Default 1, Max 2) */}
                      <td className="p-1 space-y-0.5">
                        {Array.from({ length: paSlotCount }).map((_, idx) => {
                          const slotNum = idx + 1;
                          const roleKey = `pa_lighting_${slotNum}`;
                          return (
                            <RosterCell
                              key={roleKey}
                              event={evt}
                              assignment={evt.assignments?.[roleKey] || null}
                              conflicts={conflictMap[evt.id]?.[roleKey] || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label={paSlotCount > 1 ? `PA ${slotNum}:` : undefined}
                              onUpdate={(val) => onUpdateAssignment(evt.id, roleKey, val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          );
                        })}

                        {isUnlocked && paSlotCount < 2 && (
                          <button
                            onClick={() =>
                              setExtraPa((prev) => ({
                                ...prev,
                                [evt.id]: paSlotCount + 1,
                              }))
                            }
                            className="w-full py-0.5 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 rounded text-[10px] font-bold text-slate-500 dark:text-slate-400 transition-colors flex items-center justify-center gap-1"
                            title="添加PA同工"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </td>

                      {/* Col 9: 媒体 (Projectionist, Virtual & Audio, Cam 1, Cam 2) */}
                      <td className="p-1 space-y-0.5">
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.projection || null}
                          conflicts={conflictMap[evt.id]?.projection || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="投影:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'projection', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.virtual_audio || null}
                          conflicts={conflictMap[evt.id]?.virtual_audio || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="直播:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'virtual_audio', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.camera_1 || null}
                          conflicts={conflictMap[evt.id]?.camera_1 || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Cam 1:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'camera_1', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                        <RosterCell
                          event={evt}
                          assignment={evt.assignments?.camera_2 || null}
                          conflicts={conflictMap[evt.id]?.camera_2 || []}
                          personnelList={personnelList}
                          zones={zones}
                          allEvents={events}
                          isUnlocked={isUnlocked}
                          label="Cam 2:"
                          onUpdate={(val) => onUpdateAssignment(evt.id, 'camera_2', val)}
                          onFocusConflicts={onFocusConflicts}
                        />
                      </td>

                      {/* Col 10: 签到 招待员 (签到, 招待 1~4) */}
                      <td className={`p-1 space-y-0.5 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                        {isPrayer ? (
                          <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                        ) : (
                          <>
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.checkin_1 || null}
                              conflicts={conflictMap[evt.id]?.checkin_1 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="签到:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'checkin_1', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.usher_1 || null}
                              conflicts={conflictMap[evt.id]?.usher_1 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="招待 1:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'usher_1', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.usher_2 || null}
                              conflicts={conflictMap[evt.id]?.usher_2 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="招待 2:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'usher_2', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.usher_3 || null}
                              conflicts={conflictMap[evt.id]?.usher_3 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="招待 3:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'usher_3', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.usher_4 || null}
                              conflicts={conflictMap[evt.id]?.usher_4 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              label="招待 4:"
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'usher_4', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                          </>
                        )}
                      </td>

                      {/* Col 11: 清洁 (散会后，洗厕所、倒垃圾、吸尘) */}
                      <td className={`p-1 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                        {isPrayer ? (
                          <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                        ) : (
                          <RosterCell
                            event={evt}
                            assignment={evt.assignments?.cleaning_zone_1 || null}
                            conflicts={conflictMap[evt.id]?.cleaning_zone_1 || []}
                            personnelList={personnelList}
                            zones={zones}
                            allEvents={events}
                            isUnlocked={isUnlocked}
                            role={{ id: 'cleaning_zone_1', name: '清洁', groupId: 'group_cleaning', supportZone: true }}
                            onUpdate={(val) => onUpdateAssignment(evt.id, 'cleaning_zone_1', val)}
                            onFocusConflicts={onFocusConflicts}
                          />
                        )}
                      </td>

                      {/* Col 12: 荣美安老院服侍 (默认1个小区，最多2个) */}
                      <td className={`p-1 space-y-0.5 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                        {isPrayer ? (
                          <div className="py-2 text-slate-400 text-xs font-mono">-</div>
                        ) : (
                          <>
                            <RosterCell
                              event={evt}
                              assignment={evt.assignments?.outreach_zone_1 || null}
                              conflicts={conflictMap[evt.id]?.outreach_zone_1 || []}
                              personnelList={personnelList}
                              zones={zones}
                              allEvents={events}
                              isUnlocked={isUnlocked}
                              role={{ id: 'outreach_zone_1', name: '荣美安老院', groupId: 'group_outreach', supportZone: true }}
                              onUpdate={(val) => onUpdateAssignment(evt.id, 'outreach_zone_1', val)}
                              onFocusConflicts={onFocusConflicts}
                            />
                            {(isUnlocked ? outreachSlotCount >= 2 : !!evt.assignments?.outreach_zone_2) && (
                              <div className="flex items-center gap-1">
                                <div className="flex-1">
                                  <RosterCell
                                    event={evt}
                                    assignment={evt.assignments?.outreach_zone_2 || null}
                                    conflicts={conflictMap[evt.id]?.outreach_zone_2 || []}
                                    personnelList={personnelList}
                                    zones={zones}
                                    allEvents={events}
                                    isUnlocked={isUnlocked}
                                    role={{ id: 'outreach_zone_2', name: '荣美安老院2', groupId: 'group_outreach', supportZone: true }}
                                    onUpdate={(val) => onUpdateAssignment(evt.id, 'outreach_zone_2', val)}
                                    onFocusConflicts={onFocusConflicts}
                                  />
                                </div>
                                {isUnlocked && (
                                  <button
                                    onClick={() => {
                                      onUpdateAssignment(evt.id, 'outreach_zone_2', null);
                                      setExtraOutreach((prev) => ({ ...prev, [evt.id]: 1 }));
                                    }}
                                    className="p-0.5 text-slate-400 hover:text-rose-500 rounded transition-colors"
                                    title="移除第2小区"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                            {isUnlocked && outreachSlotCount < 2 && (
                              <button
                                onClick={() => setExtraOutreach((prev) => ({ ...prev, [evt.id]: 2 }))}
                                className="w-full py-0.5 text-[10px] text-slate-500 hover:text-indigo-600 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 rounded flex items-center justify-center gap-1 transition-colors"
                                title="添加第2个安老院服侍小区（最多2个）"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Horizontal Scroll Controller Bar (日程表下面，附录上面，方便手机/电脑随时左右拉动查看全部 12 列) */}
      {viewMode === 'table' && monthEvents.length > 0 && (
        <div className="mt-2 mb-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-3 text-xs shadow-2xs">
          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold shrink-0 text-[11px]">
            <MoveLeft className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">左滑</span>
          </div>
          
          <div className="flex-1 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={scrollPercent}
              onChange={(e) => {
                const val = Number(e.target.value);
                setScrollPercent(val);
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  if (maxScroll > 0) {
                    tableContainerRef.current.scrollLeft = (val / 100) * maxScroll;
                  }
                }
              }}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
              title="左右拖动滚动条查看全部 12 列岗位"
            />
          </div>

          <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-bold shrink-0 text-[11px]">
            <span className="hidden sm:inline">右滑</span>
            <MoveRight className="w-3.5 h-3.5 text-indigo-500" />
          </div>

          {/* Quick Jump Buttons */}
          <div className="flex items-center gap-1 shrink-0 pl-1.5 border-l border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  tableContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              最左
            </button>
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  tableContainerRef.current.scrollTo({ left: maxScroll / 2, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              居中
            </button>
            <button
              onClick={() => {
                if (tableContainerRef.current) {
                  const maxScroll = tableContainerRef.current.scrollWidth - tableContainerRef.current.clientWidth;
                  tableContainerRef.current.scrollTo({ left: maxScroll, behavior: 'smooth' });
                }
              }}
              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold rounded transition-colors"
            >
              最右
            </button>
          </div>
        </div>
      )}

      {/* Bottom Monthly Duty Footer */}
      <MonthlyDutyFooter
        selectedMonth={selectedMonth}
        config={currentFooterConfig}
        onUpdateConfig={handleUpdateFooter}
        personnelList={personnelList}
        readOnly={!isUnlocked}
      />

      {/* Generate Standard Month Modal */}
      {isGenerateMonthModalOpen && onBatchAddEvents && (
        <GenerateStandardMonthModal
          isOpen={isGenerateMonthModalOpen}
          currentSelectedMonth={selectedMonth}
          existingEvents={events}
          onClose={() => setIsGenerateMonthModalOpen(false)}
          onGenerate={(newEvents, overwrite, targetMonth) => {
            onBatchAddEvents(newEvents, overwrite);
            setSelectedMonth(targetMonth);
            setIsGenerateMonthModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
