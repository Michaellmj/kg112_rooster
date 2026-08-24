import React, { useState, useMemo } from 'react';
import { 
  FolderArchive, 
  Calendar, 
  Search, 
  Users, 
  Share2, 
  Sparkles, 
  Printer,
  Table as TableIcon,
  LayoutGrid,
  PieChart,
  Layers,
  ChevronRight,
  UserCheck,
  Edit2
} from 'lucide-react';
import { ALL_ROLES, ROLE_GROUPS, DEFAULT_SERVICE_TYPES, DEFAULT_GROUP_NAMES, getRoleDisplayName } from '../../data/initialData';
import { AssignmentValue, Personnel, ServiceEvent, ZoneOption, ServiceTypeOption, GroupNamesConfig } from '../../types/roster';
import { normalizeDate, getDayOfWeek } from '../../utils/conflictDetector';
import { generateAnnouncementText } from '../../utils/exportUtils';

interface RosterArchiveViewProps {
  events: ServiceEvent[];
  personnelList: Personnel[];
  zones: ZoneOption[];
  serviceTypes?: ServiceTypeOption[];
  groupNames?: GroupNamesConfig;
  customRoleNames?: Record<string, string>;
  onSelectEventToEdit?: (event: ServiceEvent) => void;
  onNavigateToRosterMonth?: (month: string) => void;
  onOpenShareModal?: (event?: ServiceEvent) => void;
  isUnlocked?: boolean;
}

export const RosterArchiveView: React.FC<RosterArchiveViewProps> = ({
  events,
  personnelList,
  zones,
  serviceTypes = DEFAULT_SERVICE_TYPES,
  groupNames = DEFAULT_GROUP_NAMES,
  customRoleNames = {},
  onSelectEventToEdit,
  onNavigateToRosterMonth,
  onOpenShareModal,
  isUnlocked = false,
}) => {
  const currentCalendarYear = new Date().getFullYear().toString();

  // Extract all distinct years from events data
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    years.add(currentCalendarYear);
    (events || []).forEach((e) => {
      const y = normalizeDate(e.date).slice(0, 4);
      if (y && y.length === 4) years.add(y);
    });
    return Array.from(years).sort().reverse();
  }, [events, currentCalendarYear]);

  const [selectedYear, setSelectedYear] = useState<string>(() => {
    return availableYears.includes('2026') ? '2026' : availableYears[0] || currentCalendarYear;
  });

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [copiedToast, setCopiedToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(null), 3000);
  };

  // Events strictly in the selected year for Annual KPIs
  const yearlyEvents = useMemo(() => {
    return (events || []).filter((e) => normalizeDate(e.date).startsWith(selectedYear));
  }, [events, selectedYear]);

  // Overall Personnel Matrix & Stats for the selected Year
  const allPersonnelStats = useMemo(() => {
    return personnelList.map((person) => {
      let count = 0;
      yearlyEvents.forEach((evt) => {
        Object.values(evt.assignments || {}).forEach((rawAssign) => {
          const a = rawAssign as AssignmentValue | null;
          if (a && a.type === 'person' && a.id === person.id) {
            count++;
          }
        });
      });
      return { person, count };
    });
  }, [yearlyEvents, personnelList]);

  // 1. 年度聚会总场次
  const annualTotalEventsCount = yearlyEvents.length;

  // 2. 参与服侍人员人数 (served at least once in this year)
  const activeServantsCount = useMemo(() => {
    return allPersonnelStats.filter((p) => p.count > 0).length;
  }, [allPersonnelStats]);

  // 3. 平均每人服侍次数
  const totalAssignedSlots = useMemo(() => {
    return allPersonnelStats.reduce((acc, curr) => acc + curr.count, 0);
  }, [allPersonnelStats]);

  const averageServicePerPerson = useMemo(() => {
    if (activeServantsCount === 0) return '0.0';
    return (totalAssignedSlots / activeServantsCount).toFixed(1);
  }, [totalAssignedSlots, activeServantsCount]);

  // 4. 年度聚会类型细分与场次占比
  const serviceTypeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    let communionCount = 0;

    serviceTypes.forEach((st) => {
      counts[st.name] = 0;
    });

    yearlyEvents.forEach((evt) => {
      const type = evt.eventType || '主日';
      counts[type] = (counts[type] || 0) + 1;
      if (evt.isCommunion) {
        communionCount++;
      }
    });

    const totalEvents = yearlyEvents.length;

    const list = Object.entries(counts)
      .map(([typeName, count]) => {
        const matchingConfig = serviceTypes.find((st) => st.name === typeName);
        const percentage = totalEvents > 0 ? Math.round((count / totalEvents) * 100) : 0;
        return {
          typeName,
          count,
          percentage,
          color: matchingConfig?.color || 'bg-slate-500',
        };
      })
      .sort((a, b) => b.count - a.count);

    return { list, communionCount, totalEvents };
  }, [yearlyEvents, serviceTypes]);

  // Filtered archive records list with strict ID deduplication
  const filteredEvents = useMemo(() => {
    const seenIds = new Set<string>();
    const list: ServiceEvent[] = [];

    (events || []).forEach((e) => {
      if (!e || !e.id) return;
      if (seenIds.has(e.id)) return;

      const norm = normalizeDate(e.date);
      const y = norm.slice(0, 4);
      const m = norm.slice(5, 7);

      if (selectedYear !== 'all' && y !== selectedYear) return;
      if (selectedMonth !== 'all' && m !== selectedMonth) return;
      if (selectedType !== 'all' && e.eventType !== selectedType) return;

      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        const matchesTitle = e.title?.toLowerCase().includes(term);
        const matchesTheme = e.theme?.toLowerCase().includes(term);
        const matchesNotes = e.notes?.toLowerCase().includes(term);
        const matchesDate = norm.includes(term);
        const matchesServants = Object.values(e.assignments || {}).some((a) => {
          const assign = a as AssignmentValue | null;
          return assign && assign.name && assign.name.toLowerCase().includes(term);
        });
        if (!matchesTitle && !matchesTheme && !matchesNotes && !matchesDate && !matchesServants) {
          return;
        }
      }
      seenIds.add(e.id);
      list.push(e);
    });

    return list.sort((a, b) => normalizeDate(b.date).localeCompare(normalizeDate(a.date))); // Newest first
  }, [events, selectedYear, selectedMonth, selectedType, searchTerm]);

  const handleCopyAnnouncement = (evt: ServiceEvent) => {
    const text = generateAnnouncementText(evt);
    navigator.clipboard.writeText(text);
    showToast(`已复制【${evt.date}】群发服侍表到剪贴板！`);
  };

  // Helper function to format assignment item with icons
  const formatServantBadge = (assign: AssignmentValue | null | undefined) => {
    if (!assign || !assign.name) return null;
    const cleanName = (assign.name || '').replace(/^(\*\*|\* )/, '');
    const isDK = assign.isDoorKeeper === true;
    const isMD = assign.isMusicDirector === true;
    return (
      <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
        <span>{cleanName}</span>
        {isDK && <span className="text-[11px]" title="开门负责人">🔑</span>}
        {isMD && <span className="text-[11px] text-teal-600 dark:text-teal-400" title="音乐总监 (MD)">🎵</span>}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {copiedToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-indigo-600 text-white px-4 py-2.5 rounded-xl shadow-2xl font-bold text-xs animate-in fade-in slide-in-from-bottom-4 flex items-center gap-2">
          <span>{copiedToast}</span>
        </div>
      )}

      {/* Top Banner Overview */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
            <FolderArchive className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>{selectedYear} 年度服侍排班与全期档案</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                {selectedYear} 年度共安排 {annualTotalEventsCount} 场聚会
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              汇集 {selectedYear} 年度所有聚会日程、全部岗位服侍人员名单、统计数据及历史总记录。
            </p>
          </div>
        </div>

        {/* Year Filter & View Switcher */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Year Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            {availableYears.map((year) => (
              <button
                key={year}
                onClick={() => setSelectedYear(year)}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                  selectedYear === year
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {year} 年度
              </button>
            ))}
          </div>

          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('cards')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="卡片视图"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>卡片视图</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white font-bold shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="详细表格视图"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>表格视图</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Key Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {/* Metric 1 */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">年度聚会总场次</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">
              {annualTotalEventsCount} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">场</span>
            </span>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1 block font-medium">
              含主日与祷告特会
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">参与服侍人员人数</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white mt-1 block">
              {activeServantsCount} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">人</span>
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">
              年度实际参与排班服侍人员
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">平均每人服侍次数</span>
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 block">
              {averageServicePerPerson} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">次/人</span>
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              总分配岗位 {totalAssignedSlots} 人次
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Service Type Breakdown Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-xs text-slate-900 dark:text-white">
              {selectedYear} 年度聚会类型细分与场次占比
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            共 {serviceTypeBreakdown.totalEvents} 场聚会
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {serviceTypeBreakdown.list.map((item) => (
            <div
              key={item.typeName}
              className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.typeName}</span>
                <span className="font-black text-indigo-600 dark:text-indigo-400">{item.count} 场</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>场次占比</span>
                <span className="font-bold">{item.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索聚会日期、讲题、讲员、服侍人员姓名..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Month Filter */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none text-xs font-medium cursor-pointer"
          >
            <option value="all">所有月份 (All Months)</option>
            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
              <option key={m} value={m}>
                {parseInt(m, 10)} 月
              </option>
            ))}
          </select>

          {/* Event Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none text-xs font-medium cursor-pointer"
          >
            <option value="all">所有聚会类型</option>
            {serviceTypes.map((st) => (
              <option key={st.id} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
          <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <FolderArchive className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">暂未找到符合条件的服侍表档案</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            请尝试调整年份、月份或搜索关键词，或在主排班表中新增聚会日程。
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* Card Grid View - DISPLAY ALL SERVANTS FOR EACH EVENT */
        <div className="grid grid-cols-1 gap-4">
          {filteredEvents.map((evt) => {
            const isPrayer = evt.eventType === '祷告会' || evt.eventType === '守望祷告会' || evt.title?.includes('祷告') || evt.title?.includes('守望');

            return (
              <div
                key={evt.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4 transition-all hover:border-indigo-300 dark:hover:border-indigo-700"
              >
                {/* Event Header Banner */}
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-black text-base text-slate-900 dark:text-white">
                      {evt.date}
                    </span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      ({getDayOfWeek(evt.date)})
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {evt.time}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      isPrayer 
                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' 
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}>
                      {evt.eventType}
                    </span>
                    {evt.isCommunion && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                        🍷 圣餐主日
                      </span>
                    )}
                    {evt.title && (
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                        {evt.title}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleCopyAnnouncement(evt)}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5"
                      title="复制群发服侍文案"
                    >
                      <Share2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>复制文案</span>
                    </button>
                    {isUnlocked && onSelectEventToEdit && (
                      <button
                        onClick={() => onSelectEventToEdit(evt)}
                        className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 rounded-lg border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition-colors flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>编辑</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* All Servants 5 Groups Detailed Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  {/* Group 1: Speakers */}
                  <div className="p-3 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 space-y-1.5">
                    <div className="font-bold text-blue-900 dark:text-blue-300 border-b border-blue-200/60 dark:border-blue-800/40 pb-1 flex items-center justify-between">
                      <span>{groupNames.group1 || '组 1：讲员与主席'}</span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">讲员: </span>
                        {formatServantBadge(evt.assignments.speaker) || <span className="text-slate-400">-</span>}
                      </div>
                      {evt.assignments.speaker_translator?.name && (
                        <div>
                          <span className="text-slate-500 dark:text-slate-400 font-medium">翻译: </span>
                          {formatServantBadge(evt.assignments.speaker_translator)}
                        </div>
                      )}
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">主席: </span>
                        {formatServantBadge(evt.assignments.chairman) || <span className="text-slate-400">-</span>}
                      </div>
                    </div>
                  </div>

                  {/* Group 2: Worship Team */}
                  <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 space-y-1.5">
                    <div className="font-bold text-emerald-900 dark:text-emerald-300 border-b border-emerald-200/60 dark:border-emerald-800/40 pb-1 flex items-center justify-between">
                      <span>{groupNames.group2 || '组 2：敬拜团'}</span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">领诗: </span>
                        {[
                          evt.assignments.worship_leader_1,
                          evt.assignments.worship_leader_2,
                          evt.assignments.worship_leader_3,
                          evt.assignments.worship_leader_4,
                          evt.assignments.worship_leader_5,
                        ].filter((a) => a && a.name).length > 0 ? (
                          [
                            evt.assignments.worship_leader_1,
                            evt.assignments.worship_leader_2,
                            evt.assignments.worship_leader_3,
                            evt.assignments.worship_leader_4,
                            evt.assignments.worship_leader_5,
                          ].filter((a) => a && a.name).map((a, i) => (
                            <React.Fragment key={i}>
                              {i > 0 && '、'}
                              {formatServantBadge(a)}
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>

                      {/* Vocals */}
                      {[evt.assignments.vocal_1, evt.assignments.vocal_2, evt.assignments.vocal_3].some((a) => a && a.name) && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">伴唱: </span>
                          {[evt.assignments.vocal_1, evt.assignments.vocal_2, evt.assignments.vocal_3].filter((a) => a && a.name).map((a, i) => (
                            <React.Fragment key={i}>
                              {i > 0 && '、'}
                              {formatServantBadge(a)}
                            </React.Fragment>
                          ))}
                        </div>
                      )}

                      {/* Band instruments */}
                      {evt.assignments.band_drum?.name && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">鼓手: </span>
                          {formatServantBadge(evt.assignments.band_drum)}
                        </div>
                      )}
                      {evt.assignments.band_bass?.name && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">贝斯: </span>
                          {formatServantBadge(evt.assignments.band_bass)}
                        </div>
                      )}
                      {evt.assignments.band_guitar?.name && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">吉他: </span>
                          {formatServantBadge(evt.assignments.band_guitar)}
                        </div>
                      )}
                      {evt.assignments.keyboard_piano?.name && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">钢琴: </span>
                          {formatServantBadge(evt.assignments.keyboard_piano)}
                        </div>
                      )}
                      {(evt.assignments.keyboard_synth?.name || evt.assignments.keyboard?.name) && (
                        <div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">电子琴 keyboard: </span>
                          {formatServantBadge(evt.assignments.keyboard_synth || evt.assignments.keyboard)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Group 3: Media */}
                  <div className="p-3 rounded-xl bg-sky-50/50 dark:bg-sky-950/20 border border-sky-100 dark:border-sky-900/40 space-y-1.5">
                    <div className="font-bold text-sky-900 dark:text-sky-300 border-b border-sky-200/60 dark:border-sky-800/40 pb-1 flex items-center justify-between">
                      <span>{groupNames.group3 || '组 3：媒体'}</span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-sky-700 dark:text-sky-400 font-medium">PA/灯光: </span>
                        {[
                          evt.assignments.pa_lighting_1,
                          evt.assignments.pa_lighting_2,
                          evt.assignments.pa_lighting_3,
                        ].filter((a) => a && a.name).length > 0 ? (
                          [
                            evt.assignments.pa_lighting_1,
                            evt.assignments.pa_lighting_2,
                            evt.assignments.pa_lighting_3,
                          ].filter((a) => a && a.name).map((a, i) => (
                            <React.Fragment key={i}>
                              {i > 0 && '、'}
                              {formatServantBadge(a)}
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>
                      {evt.assignments.projection?.name && (
                        <div>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">投影: </span>
                          {formatServantBadge(evt.assignments.projection)}
                        </div>
                      )}
                      {evt.assignments.virtual_audio?.name && (
                        <div>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">直播: </span>
                          {formatServantBadge(evt.assignments.virtual_audio)}
                        </div>
                      )}
                      {evt.assignments.camera_1?.name && (
                        <div>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">摄像1: </span>
                          {formatServantBadge(evt.assignments.camera_1)}
                        </div>
                      )}
                      {evt.assignments.camera_2?.name && (
                        <div>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">摄像2: </span>
                          {formatServantBadge(evt.assignments.camera_2)}
                        </div>
                      )}
                      {evt.assignments.announcements?.name && (
                        <div>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">家事报告: </span>
                          {formatServantBadge(evt.assignments.announcements)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Group 4: Logistics */}
                  <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 space-y-1.5">
                    <div className="font-bold text-amber-900 dark:text-amber-300 border-b border-amber-200/60 dark:border-amber-800/40 pb-1 flex items-center justify-between">
                      <span>{groupNames.group4 || '组 4：后勤招待组'}</span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-amber-800 dark:text-amber-400 font-medium">招待: </span>
                        {[
                          evt.assignments.usher_leader,
                          evt.assignments.usher_1,
                          evt.assignments.usher_2,
                          evt.assignments.usher_3,
                          evt.assignments.usher_4,
                        ].filter((a) => a && a.name).length > 0 ? (
                          [
                            evt.assignments.usher_leader,
                            evt.assignments.usher_1,
                            evt.assignments.usher_2,
                            evt.assignments.usher_3,
                            evt.assignments.usher_4,
                          ].filter((a) => a && a.name).map((a, i) => (
                            <React.Fragment key={i}>
                              {i > 0 && '、'}
                              {formatServantBadge(a)}
                            </React.Fragment>
                          ))
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </div>
                      {evt.assignments.checkin_1?.name && (
                        <div>
                          <span className="text-amber-800 dark:text-amber-400 font-medium">签到: </span>
                          {formatServantBadge(evt.assignments.checkin_1)}
                        </div>
                      )}
                      {evt.assignments.cleaning_zone_1?.name && (
                        <div>
                          <span className="text-amber-800 dark:text-amber-400 font-medium">清洁: </span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">{evt.assignments.cleaning_zone_1.name} 小区</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Group 5: Outreach */}
                  <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-1.5">
                    <div className="font-bold text-purple-900 dark:text-purple-300 border-b border-purple-200/60 dark:border-purple-800/40 pb-1 flex items-center justify-between">
                      <span>{groupNames.group5 || '组 5：安老院服侍'}</span>
                    </div>
                    <div className="space-y-1">
                      <div>
                        <span className="text-purple-800 dark:text-purple-400 font-medium">探访小区: </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {[
                            evt.assignments.outreach_zone_1?.name,
                            evt.assignments.outreach_zone_2?.name,
                          ].filter(Boolean).join(' + ') || '-'}
                          {([evt.assignments.outreach_zone_1?.name, evt.assignments.outreach_zone_2?.name].filter(Boolean).length > 0 ? ' 小区' : '')}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed Table View */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                  <th className="p-3 w-40">日期 / 场次</th>
                  <th className="p-3">{groupNames.group1 || '讲员与主席'}</th>
                  <th className="p-3">{groupNames.group2 || '敬拜团'}</th>
                  <th className="p-3">{groupNames.group3 || '媒体技术'}</th>
                  <th className="p-3">{groupNames.group4 || '后勤招待'}</th>
                  <th className="p-3">{groupNames.group5 || '安老院探访'}</th>
                  <th className="p-3 text-center w-24">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEvents.map((evt) => (
                  <tr key={evt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Date */}
                    <td className="p-3 align-top font-semibold text-slate-900 dark:text-white">
                      <div>{evt.date}</div>
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-normal">
                        {getDayOfWeek(evt.date)} · {evt.eventType}
                        {evt.isCommunion && <span className="ml-1 text-purple-600 dark:text-purple-400 font-bold">[圣餐]</span>}
                      </div>
                    </td>

                    {/* Group 1 */}
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300 space-y-0.5">
                      <div>讲员: {formatServantBadge(evt.assignments.speaker) || '-'}</div>
                      <div>主席: {formatServantBadge(evt.assignments.chairman) || '-'}</div>
                    </td>

                    {/* Group 2 */}
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300 space-y-0.5">
                      <div>领诗: {formatServantBadge(evt.assignments.worship_leader_1 || evt.assignments.worship_leader) || '-'}</div>
                      {evt.assignments.keyboard_piano?.name && <div>钢琴: {formatServantBadge(evt.assignments.keyboard_piano)}</div>}
                      {(evt.assignments.keyboard_synth?.name || evt.assignments.keyboard?.name) && (
                        <div>电子琴: {formatServantBadge(evt.assignments.keyboard_synth || evt.assignments.keyboard)}</div>
                      )}
                    </td>

                    {/* Group 3 */}
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300 space-y-0.5">
                      <div>PA: {formatServantBadge(evt.assignments.pa_lighting_1 || evt.assignments.pa_lighting) || '-'}</div>
                      <div>投影: {formatServantBadge(evt.assignments.projection) || '-'}</div>
                    </td>

                    {/* Group 4 */}
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300 space-y-0.5">
                      <div>招待: {formatServantBadge(evt.assignments.usher_leader || evt.assignments.usher_1) || '-'}</div>
                      <div>清洁: {evt.assignments.cleaning_zone_1?.name ? `${evt.assignments.cleaning_zone_1.name} 小区` : '-'}</div>
                    </td>

                    {/* Group 5 */}
                    <td className="p-3 align-top text-slate-700 dark:text-slate-300">
                      <div>{evt.assignments.outreach_zone_1?.name ? `${evt.assignments.outreach_zone_1.name} 小区` : '-'}</div>
                    </td>

                    {/* Actions */}
                    <td className="p-3 align-top text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleCopyAnnouncement(evt)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                          title="复制群发文案"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        {isUnlocked && onSelectEventToEdit && (
                          <button
                            onClick={() => onSelectEventToEdit(evt)}
                            className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 rounded text-[11px] font-bold"
                          >
                            编辑
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
