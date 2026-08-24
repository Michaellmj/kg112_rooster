import React, { useState, useMemo, useRef } from 'react';
import { 
  BarChart3, 
  Users, 
  Calendar, 
  Crown,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  PieChart,
  Layers,
  ChevronRight,
  Award,
  TrendingUp,
  Shield,
  Star,
  Download,
  Printer,
  FileSpreadsheet,
  Image as ImageIcon,
  Share2,
  X,
  Copy,
  Check
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { ALL_ROLES, DEFAULT_SERVICE_TYPES } from '../../data/initialData';
import { AssignmentValue, Personnel, ServiceEvent, ServiceTypeOption } from '../../types/roster';
import { normalizeDate } from '../../utils/conflictDetector';
import { getServantHonor, SERVANT_HONOR_LEVELS, ServantHonorLevel } from '../../utils/servantHonor';
import { exportAnalyticsToCSV } from '../../utils/exportUtils';
import { KG112Logo } from '../KG112Logo';

interface ServiceAnalyticsProps {
  personnelList: Personnel[];
  events: ServiceEvent[];
  serviceTypes?: ServiceTypeOption[];
  onNavigateToPersonSchedule?: (personId: string) => void;
  isUnlocked?: boolean;
}

export const ServiceAnalytics: React.FC<ServiceAnalyticsProps> = ({
  personnelList,
  events,
  serviceTypes = DEFAULT_SERVICE_TYPES,
  onNavigateToPersonSchedule,
  isUnlocked = false,
}) => {
  const currentCalendarYear = new Date().getFullYear().toString();

  // Available years from events data
  const availableYears = useMemo(() => {
    const set = new Set<string>();
    set.add(currentCalendarYear);
    (events || []).forEach((e) => {
      const y = normalizeDate(e.date).slice(0, 4);
      if (y && y.length === 4) set.add(y);
    });
    return Array.from(set).sort().reverse();
  }, [events, currentCalendarYear]);

  // Year filter - defaults to 2026 or available year
  const [selectedYear, setSelectedYear] = useState<string>(() => {
    return availableYears.includes('2026') ? '2026' : availableYears[0] || currentCalendarYear;
  });

  const [sortBy, setSortBy] = useState<'count_desc' | 'count_asc' | 'level_desc' | 'name'>('count_desc');
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<number | 'all'>('all');

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportTab, setExportTab] = useState<'image' | 'print' | 'csv'>('image');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const honorRollImageRef = useRef<HTMLDivElement>(null);
  const printContentRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filtered events strictly by selected year
  const filteredYearEvents = useMemo(() => {
    return events.filter((e) => normalizeDate(e.date).startsWith(selectedYear));
  }, [events, selectedYear]);

  // Overall Personnel Matrix & Honor for the selected Year
  const allPersonnelStats = useMemo(() => {
    return personnelList.map((person) => {
      let count = 0;
      const roleMap: Record<string, number> = {};
      const servedEvents: { event: ServiceEvent; roleName: string }[] = [];

      filteredYearEvents.forEach((evt) => {
        Object.entries(evt.assignments || {}).forEach(([roleId, rawAssign]) => {
          const a = rawAssign as AssignmentValue | null;
          if (a && a.type === 'person' && a.id === person.id) {
            count++;
            const roleObj = ALL_ROLES.find((r) => r.id === roleId);
            const rName = roleObj?.name || roleId;
            roleMap[rName] = (roleMap[rName] || 0) + 1;
            servedEvents.push({ event: evt, roleName: rName });
          }
        });
      });

      const topRoles = Object.entries(roleMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([rName, c]) => `${rName} x${c}`)
        .join('、');

      const honorData = getServantHonor(count);

      return {
        person,
        count,
        roleMap,
        topRoles,
        servedEvents,
        honorData,
      };
    });
  }, [filteredYearEvents, personnelList]);

  // Level Distribution
  const levelDistribution = useMemo(() => {
    const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
    allPersonnelStats.forEach((p) => {
      counts[p.honorData.honor.level] = (counts[p.honorData.honor.level] || 0) + 1;
    });
    return counts;
  }, [allPersonnelStats]);

  // Sort and Filter Personnel Stats
  const displayedPersonnel = useMemo(() => {
    let list = [...allPersonnelStats];

    if (selectedLevelFilter !== 'all') {
      list = list.filter((p) => p.honorData.honor.level === selectedLevelFilter);
    }

    if (sortBy === 'count_desc') {
      list.sort((a, b) => b.count - a.count);
    } else if (sortBy === 'count_asc') {
      list.sort((a, b) => a.count - b.count);
    } else if (sortBy === 'level_desc') {
      list.sort((a, b) => b.honorData.honor.level - a.honorData.honor.level || b.count - a.count);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.person.name.localeCompare(b.person.name, 'zh-Hans-CN'));
    }

    return list;
  }, [allPersonnelStats, sortBy, selectedLevelFilter]);

  const handleRowClick = (personId: string) => {
    if (onNavigateToPersonSchedule) {
      onNavigateToPersonSchedule(personId);
    }
  };

  // Export to PNG Image
  const handleExportPNG = async () => {
    if (!honorRollImageRef.current) return;
    setIsGeneratingImage(true);

    try {
      const dataUrl = await toPng(honorRollImageRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        quality: 1,
        backgroundColor: '#ffffff',
        skipFonts: true,
        fontEmbedCSS: '',
      });

      const link = document.createElement('a');
      link.download = `年度服侍人员荣耀榜_${selectedYear}年度_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      showToast('🎉 年度服侍人员荣耀榜高清长图已成功下载！');
    } catch (err) {
      console.error('Export PNG failed:', err);
      showToast('导出图片失败，请重试或使用打印功能。');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper to ensure pure high-contrast light mode styling for honor levels in exported image/print
  const getHonorLightStyles = (level: number) => {
    switch (level) {
      case 1:
        return {
          bg: 'bg-slate-100',
          border: 'border-slate-300',
          text: 'text-slate-900',
          pill: 'bg-slate-200 text-slate-900',
        };
      case 2:
        return {
          bg: 'bg-emerald-50',
          border: 'border-emerald-300',
          text: 'text-emerald-950',
          pill: 'bg-emerald-100 text-emerald-950',
        };
      case 3:
        return {
          bg: 'bg-cyan-50',
          border: 'border-cyan-300',
          text: 'text-cyan-950',
          pill: 'bg-cyan-100 text-cyan-950',
        };
      case 4:
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-300',
          text: 'text-blue-950',
          pill: 'bg-blue-100 text-blue-950',
        };
      case 5:
        return {
          bg: 'bg-indigo-50',
          border: 'border-indigo-300',
          text: 'text-indigo-950',
          pill: 'bg-indigo-100 text-indigo-950',
        };
      case 6:
        return {
          bg: 'bg-purple-50',
          border: 'border-purple-300',
          text: 'text-purple-950',
          pill: 'bg-purple-100 text-purple-950',
        };
      case 7:
        return {
          bg: 'bg-amber-50',
          border: 'border-amber-400',
          text: 'text-amber-950',
          pill: 'bg-amber-100 text-amber-950',
        };
      default:
        return {
          bg: 'bg-slate-100',
          border: 'border-slate-300',
          text: 'text-slate-900',
          pill: 'bg-slate-200 text-slate-900',
        };
    }
  };

  // Render Exportable Honor Roll Canvas (Strictly pure light-mode format for pristine clarity)
  const renderHonorRollCanvas = () => (
    <div
      style={{
        width: '1200px',
        minWidth: '1200px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
      }}
      className="p-8 border border-slate-300 shadow-2xl rounded-2xl select-text bg-white text-slate-900"
    >
      {/* Header Banner */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-5 mb-6">
        <div className="flex items-center gap-4">
          <KG112Logo size="md" className="h-12" />
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>【{selectedYear} 年度】服侍人员荣耀榜与服侍统计</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-950 border border-indigo-300">
                7 级属灵荣耀体系
              </span>
            </h1>
            <p className="text-xs text-slate-600 font-medium mt-1">
              忠心侍奉，荣神益人 · 统计区间：{selectedYear} 全年度 · 统计人数：{displayedPersonnel.length} 人
            </p>
          </div>
        </div>
        <div className="text-right space-y-1">
          <div className="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-3 py-1 rounded-lg border border-slate-300 inline-block">
            生成时间: {new Date().toISOString().slice(0, 10)}
          </div>
          <div className="text-[11px] text-slate-600 font-medium">
            共完成 {filteredYearEvents.length} 场聚会服侍
          </div>
        </div>
      </div>

      {/* 7 Levels Spectrum Summary Bar */}
      <div className="mb-6 p-4 bg-slate-50 border border-slate-300 rounded-xl">
        <div className="text-xs font-black text-slate-900 mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>全教会 7 级属灵荣誉称号人员分布总览</span>
          </div>
          <span className="text-[11px] text-slate-600 font-medium">
            按年度累计服侍次数自动评定
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2.5 text-center">
          {SERVANT_HONOR_LEVELS.map((lvl) => {
            const countInLevel = levelDistribution[lvl.level] || 0;
            const lvlStyle = getHonorLightStyles(lvl.level);
            return (
              <div
                key={lvl.level}
                className={`p-2.5 rounded-xl border-2 ${lvlStyle.bg} ${lvlStyle.border} flex flex-col justify-between shadow-2xs`}
              >
                <div>
                  <div className="text-xl my-0.5 filter drop-shadow-xs">{lvl.icon}</div>
                  <div className={`font-black text-xs whitespace-nowrap tracking-tight ${lvlStyle.text}`}>
                    {lvl.title}
                  </div>
                  <div className="text-[10px] text-slate-600 font-bold mt-0.5 whitespace-nowrap">
                    {lvl.maxCount ? `${lvl.minCount}-${lvl.maxCount}次` : `≥${lvl.minCount}次`}
                  </div>
                </div>
                <div className="mt-2 pt-1.5 border-t border-slate-300/80 font-black text-xs text-slate-900 flex items-center justify-center gap-1">
                  <span>{countInLevel}</span>
                  <span className="text-[10px] text-slate-600 font-semibold">人</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Master Honor Table */}
      <table className="w-full border-collapse border border-slate-900 text-xs">
        <thead>
          <tr className="bg-slate-900 text-white divide-x divide-slate-700 text-center font-black">
            <th className="p-2.5 w-14">排名</th>
            <th className="p-2.5 w-44 text-left">姓名 / 所属小区</th>
            <th className="p-2.5 w-52 text-left">年度荣誉称号</th>
            <th className="p-2.5 w-28">年度服侍次数</th>
            <th className="p-2.5 w-56 text-left">晋升进度 (下一称号)</th>
            <th className="p-2.5 text-left">常服侍岗位</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-900">
          {displayedPersonnel.map((item, idx) => {
            const { honor, nextHonor, neededForNext, progressPercent } = item.honorData;
            const isTop3 = idx < 3 && sortBy === 'count_desc';
            const honorLight = getHonorLightStyles(honor.level);

            return (
              <tr
                key={item.person.id}
                className={`divide-x divide-slate-900 align-middle ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'
                }`}
              >
                {/* Rank */}
                <td className="p-2.5 text-center font-black">
                  {isTop3 ? (
                    <span
                      className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black text-white shadow-xs ${
                        idx === 0 ? 'bg-amber-500 ring-2 ring-amber-300' : idx === 1 ? 'bg-slate-500 ring-2 ring-slate-300' : 'bg-amber-700 ring-2 ring-amber-500'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  ) : (
                    <span className="text-slate-900 font-bold">{idx + 1}</span>
                  )}
                </td>

                {/* Name & Zone */}
                <td className="p-2.5">
                  <div className="font-black text-slate-900 text-sm flex items-center gap-1.5 whitespace-nowrap">
                    <span>{item.person.name}</span>
                    {item.person.englishName && (
                      <span className="text-xs text-slate-600 font-semibold">
                        ({item.person.englishName})
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 mt-0.5 whitespace-nowrap">
                    {item.person.zone} 小区
                  </div>
                </td>

                {/* Honor Badge - Horizon Single Line */}
                <td className="p-2.5">
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-2xs whitespace-nowrap ${honorLight.bg} ${honorLight.border}`}>
                    <span className="text-base leading-none">{honor.icon}</span>
                    <span className={`font-black text-xs tracking-tight ${honorLight.text}`}>{honor.title}</span>
                    <span className={`text-[9.5px] px-1.5 py-0.5 rounded font-black border border-slate-300/80 ml-0.5 ${honorLight.pill}`}>
                      Lv.{honor.level}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-600 font-medium mt-0.5 truncate max-w-[200px]" title={honor.description}>
                    {honor.description}
                  </div>
                </td>

                {/* Total Count */}
                <td className="p-2.5 text-center">
                  <span className="text-base font-black text-indigo-900">
                    {item.count}
                  </span>
                  <span className="text-xs font-bold text-slate-600 ml-1">次</span>
                </td>

                {/* Progress */}
                <td className="p-2.5">
                  {nextHonor ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span className="whitespace-nowrap">距 <strong className="text-slate-900">{nextHonor.title}</strong></span>
                        <span className="text-indigo-900 font-black whitespace-nowrap">还需 {neededForNext} 次</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden border border-slate-300">
                        <div
                          className="bg-indigo-600 h-2 rounded-full"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 text-xs text-amber-800 font-black whitespace-nowrap">
                      <Crown className="w-3.5 h-3.5" />
                      <span>已达最高荣耀称号 (Lv.7)</span>
                    </div>
                  )}
                </td>

                {/* Top Roles */}
                <td className="p-2.5 font-bold text-slate-900">
                  {item.topRoles || <span className="text-slate-400 font-normal italic">本年度暂无服侍</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Footer Note */}
      <div className="mt-5 border-t border-slate-300 pt-3 flex items-center justify-between text-xs text-slate-600 font-medium">
        <div>
          * 统计数据基于实际排班出勤记录自动生成 · 愿神记念每一位弟兄姐妹的劳苦付出
        </div>
        <div className="font-bold text-slate-900">
          教会事奉管理系统 · KG112
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
              <span>{selectedYear} 年度服侍人员荣誉称号与统计</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                以年度服侍次数为基础 · 共 7 个等级荣誉
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              根据每位服侍人员在 {selectedYear} 年度的实际服侍频次自动评定 7 级属灵称号，称号同步展现于个人档案与服侍日程中。
            </p>
          </div>
        </div>

        {/* Year Filter Switcher & Export Button */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">统计年份：</span>
            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
              {availableYears.map((year) => (
                <button
                  key={year}
                  onClick={() => setSelectedYear(year)}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${
                    selectedYear === year
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {year} 年度
                </button>
              ))}
            </div>
          </div>

          {/* Export Action Button */}
          {isUnlocked && (
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>导出 / 分享荣耀榜</span>
            </button>
          )}
        </div>
      </div>

      {/* 7 Levels Honor Spectrum Showcase */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              7 级服侍人员荣誉称号体系与人员分布
            </h3>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            点击下方等级卡片可快速筛选服侍人员列表
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {SERVANT_HONOR_LEVELS.map((lvl) => {
            const countInLevel = levelDistribution[lvl.level] || 0;
            const isSelected = selectedLevelFilter === lvl.level;

            return (
              <button
                key={lvl.level}
                onClick={() => setSelectedLevelFilter(isSelected ? 'all' : lvl.level)}
                className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between shadow-2xs ${
                  isSelected
                    ? 'ring-2 ring-indigo-500 shadow-md scale-[1.02] ' + lvl.bgClass + ' ' + lvl.borderClass
                    : lvl.bgClass + ' ' + lvl.borderClass + ' hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xl leading-none filter drop-shadow-xs">{lvl.icon}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${lvl.badgeBg}`}>
                      Lv.{lvl.level}
                    </span>
                  </div>
                  <div className={`font-black text-xs whitespace-nowrap tracking-tight ${lvl.textClass}`}>
                    {lvl.title}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">
                    {lvl.maxCount ? `${lvl.minCount}-${lvl.maxCount} 次` : `≥ ${lvl.minCount} 次`}
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">当前人员</span>
                  <span className="font-black text-slate-900 dark:text-white">{countInLevel} 人</span>
                </div>
              </button>
            );
          })}
        </div>

        {selectedLevelFilter !== 'all' && (
          <div className="flex items-center justify-between bg-indigo-50 dark:bg-indigo-950/40 px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800/60 text-xs">
            <span className="text-indigo-900 dark:text-indigo-200 font-medium">
              当前正在筛选：<strong>{SERVANT_HONOR_LEVELS.find((l) => l.level === selectedLevelFilter)?.title}</strong> 等级的服侍人员
            </span>
            <button
              onClick={() => setSelectedLevelFilter('all')}
              className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
            >
              清除筛选，查看全部
            </button>
          </div>
        )}
      </div>

      {/* Personnel Honor Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Table Header & Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              年度服侍人员荣耀榜
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              (共 {displayedPersonnel.length} 位服侍人员)
            </span>
          </div>

          {/* Sort & Export Controls */}
          <div className="flex items-center gap-2 text-xs flex-wrap">
            {isUnlocked && (
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                title="导出年度服侍统计与荣耀榜"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出统计与长图</span>
              </button>
            )}

            <span className="text-slate-500 dark:text-slate-400 font-medium">排序方式：</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="count_desc">服侍次数由高到低 ↓</option>
              <option value="count_asc">服侍次数由低到高 ↑</option>
              <option value="level_desc">称号等级由高到低 ↓</option>
              <option value="name">服侍人员姓名排序</option>
            </select>
          </div>
        </div>

        {/* Table Content - Horizontal Layout */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                <th className="p-3 w-12 text-center">排名</th>
                <th className="p-3 w-48">姓名 / 小区</th>
                <th className="p-3 w-48">年度荣誉称号</th>
                <th className="p-3 w-28 text-center">年度服侍次数</th>
                <th className="p-3 w-56">晋升进度 (下一称号)</th>
                <th className="p-3">常服侍岗位</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedPersonnel.map((item, idx) => {
                const { honor, nextHonor, neededForNext, progressPercent } = item.honorData;

                return (
                  <tr
                    key={item.person.id}
                    className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors"
                  >
                    {/* Rank */}
                    <td className="p-3 text-center font-bold text-slate-500 dark:text-slate-400">
                      {idx < 3 && sortBy === 'count_desc' ? (
                        <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black text-white ${
                          idx === 0 ? 'bg-amber-500 shadow-xs' : idx === 1 ? 'bg-slate-400' : 'bg-amber-700'
                        }`}>
                          {idx + 1}
                        </span>
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </td>

                    {/* Personnel Info */}
                    <td className="p-3">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onNavigateToPersonSchedule?.(item.person.id)}
                            className="font-bold text-slate-900 dark:text-white text-xs hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline cursor-pointer transition-colors text-left"
                            title={`点击查看 ${item.person.name} 的个人服侍日程`}
                          >
                            {item.person.name}
                          </button>
                          {item.person.englishName && (
                            <span className="text-[11px] text-slate-400 font-normal">
                              ({item.person.englishName})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.person.zone} 小区
                        </div>
                      </div>
                    </td>

                    {/* Honor Badge */}
                    <td className="p-3">
                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-black shadow-2xs whitespace-nowrap ${honor.bgClass} ${honor.borderClass}`}>
                        <span className="text-base leading-none">{honor.icon}</span>
                        <span className={`tracking-tight ${honor.textClass}`}>{honor.title}</span>
                        <span className="text-[9.5px] px-1 py-0.2 rounded bg-white/80 dark:bg-slate-900/80 font-bold border border-slate-300/60 dark:border-slate-700 ml-0.5">
                          Lv.{honor.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[200px]" title={honor.description}>
                        {honor.description}
                      </div>
                    </td>

                    {/* Total Count */}
                    <td className="p-3 text-center">
                      <span className="text-base font-black text-indigo-600 dark:text-indigo-400">
                        {item.count}
                      </span>
                      <span className="text-[11px] text-slate-400 ml-0.5">次</span>
                    </td>

                    {/* Promotion Progress */}
                    <td className="p-3">
                      {nextHonor ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>升至 <strong className="text-slate-700 dark:text-slate-200">{nextHonor.title}</strong></span>
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">还需 {neededForNext} 次</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-600 h-1.5 rounded-full transition-all"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                          <Crown className="w-3.5 h-3.5" />
                          <span>已达最高荣耀殿堂</span>
                        </div>
                      )}
                    </td>

                    {/* Top Roles */}
                    <td className="p-3 text-slate-700 dark:text-slate-300">
                      {item.topRoles || <span className="text-slate-400 italic">本年度尚无服侍</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Honor Roll Modal */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
            
            {/* Modal Header */}
            <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    【{selectedYear} 年度】服侍人员荣耀榜 · 导出与分享
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    生成高清荣耀长图、打印或导出为 CSV 统计报表
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsExportModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Controls */}
            <div className="p-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  onClick={() => setExportTab('image')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    exportTab === 'image'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>荣耀榜高清图片</span>
                </button>

                <button
                  onClick={() => setExportTab('print')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    exportTab === 'print'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>打印 / 另存为 PDF</span>
                </button>

                <button
                  onClick={() => setExportTab('csv')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    exportTab === 'csv'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>CSV 统计表格</span>
                </button>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                当前统计：{selectedYear} 年度 · 共 {displayedPersonnel.length} 位服侍人员
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-slate-950">
              {/* TAB 1: PNG Image Export */}
              {exportTab === 'image' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
                      荣耀榜各等级勋章、服侍次数与晋升进度已同步渲染，点击右侧按钮下载高分辨率长图。
                    </span>
                    <button
                      onClick={handleExportPNG}
                      disabled={isGeneratingImage}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isGeneratingImage ? '正在生成高清长图...' : '下载【荣耀榜】高清长图 (PNG)'}</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto p-2 bg-slate-200 dark:bg-slate-900/80 rounded-xl flex justify-center">
                    <div ref={honorRollImageRef}>
                      {renderHonorRollCanvas()}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Print / PDF */}
              {exportTab === 'print' && (
                <div className="space-y-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      点击直接调用系统打印对话框，支持保存为 PDF 文件或直接打印。
                    </span>
                    <button
                      onClick={handlePrint}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs"
                    >
                      <Printer className="w-4 h-4" />
                      <span>立即打印 / 另存为 PDF</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto p-2 bg-slate-200 dark:bg-slate-900/80 rounded-xl flex justify-center">
                    <div ref={printContentRef}>
                      {renderHonorRollCanvas()}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: CSV Export */}
              {exportTab === 'csv' && (
                <div className="space-y-4 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <h4 className="font-bold text-sm">导出 Excel / CSV 统计数据</h4>
                  <p className="text-xs text-slate-500">
                    将 {selectedYear} 年度服侍人员统计明细、所属小区、服侍次数、荣誉称号等级及常服侍岗位导出为 CSV 文件。
                  </p>
                  <button
                    onClick={() => {
                      exportAnalyticsToCSV(displayedPersonnel, selectedYear);
                      showToast('📊 CSV 统计数据已成功导出并开始下载！');
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>立即下载 CSV 统计表格文件</span>
                  </button>
                </div>
              )}
            </div>

            {/* Toast Alert in Modal */}
            {toastMessage && (
              <div className="p-2.5 bg-slate-900 text-white text-center text-xs font-bold border-t border-slate-800 animate-in fade-in">
                {toastMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
