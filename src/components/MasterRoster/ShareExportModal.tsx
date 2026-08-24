import React, { useState, useRef, useEffect } from 'react';
import { 
  Download, 
  Printer, 
  FileSpreadsheet, 
  Copy, 
  X, 
  Share2, 
  Image as ImageIcon, 
  MessageSquare, 
  Sparkles, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Scan
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { 
  AssignmentValue, 
  ColumnTitlesConfig, 
  MonthlyDutyFooterConfig, 
  Personnel, 
  RosterTheme, 
  ServiceEvent 
} from '../../types/roster';
import { getLeavesForDate, normalizeDate, isPrayerMeeting } from '../../utils/conflictDetector';
import { exportRosterToCSV, generateAnnouncementText } from '../../utils/exportUtils';
import { KG112Logo } from '../KG112Logo';
import { DEFAULT_THEME, DEFAULT_COLUMN_TITLES, DEFAULT_MONTHLY_FOOTER_CONFIG, DEFAULT_CUSTOM_ROLE_NAMES } from '../../data/initialData';

interface ShareExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: ServiceEvent[];
  initialSelectedEvent?: ServiceEvent | null;
  theme?: RosterTheme;
  columnTitles?: ColumnTitlesConfig;
  monthlyDutyConfigs?: Record<string, MonthlyDutyFooterConfig>;
  onUpdateMonthlyDutyConfig?: (monthKey: string, newConfig: MonthlyDutyFooterConfig) => void;
  globalDutyLegends?: { doorKeeperLegend: string; musicDirectorLegend: string };
  personnelList?: Personnel[];
  customRoleNames?: Record<string, string>;
}

export const ShareExportModal: React.FC<ShareExportModalProps> = ({
  isOpen,
  onClose,
  events,
  initialSelectedEvent,
  theme = DEFAULT_THEME,
  columnTitles = DEFAULT_COLUMN_TITLES,
  monthlyDutyConfigs = {},
  onUpdateMonthlyDutyConfig,
  globalDutyLegends,
  personnelList = [],
  customRoleNames = DEFAULT_CUSTOM_ROLE_NAMES,
}) => {
  const [activeTab, setActiveTab] = useState<'image' | 'announcement' | 'print' | 'csv'>('image');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [editableAnnouncement, setEditableAnnouncement] = useState<string>('');
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const handleZoom = (delta: number) => {
    setZoomLevel((prev) => Math.max(30, Math.min(150, prev + delta)));
  };

  const handleResetZoom = () => {
    setZoomLevel(100);
  };

  const previewWrapperRef = useRef<HTMLDivElement>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const initialZoomRef = useRef<number>(100);

  const handleFitWidth = () => {
    if (previewWrapperRef.current) {
      const containerWidth = previewWrapperRef.current.clientWidth - 32;
      // High-res preview width is 1760px
      const target = Math.min(100, Math.max(25, Math.round((containerWidth / 1760) * 100)));
      setZoomLevel(target);
    }
  };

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
      const newZoom = Math.min(150, Math.max(30, Math.round(initialZoomRef.current * factor)));
      setZoomLevel(newZoom);
    }
  };

  const handleTouchEnd = () => {
    touchStartDistRef.current = null;
  };

  const imagePreviewRef = useRef<HTMLDivElement>(null);
  const printAreaRef = useRef<HTMLDivElement>(null);

  const cols = theme?.columns || DEFAULT_THEME.columns;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const availableMonths = React.useMemo(() => {
    const months = new Set<string>();
    (events || []).forEach((e) => {
      const ym = normalizeDate(e.date).slice(0, 7);
      if (ym) months.add(ym);
    });
    return Array.from(months).sort();
  }, [events]);

  useEffect(() => {
    if (initialSelectedEvent) {
      const ym = normalizeDate(initialSelectedEvent.date).slice(0, 7);
      if (ym) setSelectedMonth(ym);
      setSelectedEventId(initialSelectedEvent.id);
    } else if (events.length > 0) {
      const firstYm = normalizeDate(events[0].date).slice(0, 7);
      if (selectedMonth === 'all' && firstYm) setSelectedMonth(firstYm);
      setSelectedEventId(events[0].id);
    }
  }, [initialSelectedEvent, events]);

  const currentMonthlyDutyConfig: MonthlyDutyFooterConfig = React.useMemo(() => {
    const monthKey = selectedMonth !== 'all' ? selectedMonth : (availableMonths[0] || '2026-08');
    const base = (monthlyDutyConfigs && monthlyDutyConfigs[monthKey])
      ? monthlyDutyConfigs[monthKey]
      : { ...DEFAULT_MONTHLY_FOOTER_CONFIG, monthKey };

    return {
      ...base,
      doorKeeperLegend: base.doorKeeperLegend || globalDutyLegends?.doorKeeperLegend || '负责星期三和星期日开门',
      musicDirectorLegend: base.musicDirectorLegend || globalDutyLegends?.musicDirectorLegend || '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导',
    };
  }, [selectedMonth, availableMonths, monthlyDutyConfigs, globalDutyLegends]);

  const currentTargetEvent = React.useMemo(() => {
    if (selectedEventId) {
      return events.find((e) => e.id === selectedEventId) || events[0] || null;
    }
    return events[0] || null;
  }, [selectedEventId, events]);

  useEffect(() => {
    if (!currentTargetEvent) {
      setEditableAnnouncement('');
      return;
    }
    setEditableAnnouncement(generateAnnouncementText(currentTargetEvent, personnelList, customRoleNames));
  }, [currentTargetEvent, personnelList, customRoleNames]);

  const exportTargetEvents = React.useMemo(() => {
    const seenIds = new Set<string>();
    const list: ServiceEvent[] = [];

    (events || []).forEach((e) => {
      if (!e || !e.id) return;
      if (seenIds.has(e.id)) return;

      if (selectedMonth === 'all' || normalizeDate(e.date).startsWith(selectedMonth)) {
        seenIds.add(e.id);
        list.push(e);
      }
    });

    return list.sort((a, b) => {
      const dateA = normalizeDate(a.date);
      const dateB = normalizeDate(b.date);
      const monthA = dateA.substring(0, 7);
      const monthB = dateB.substring(0, 7);

      if (monthA !== monthB) {
        return monthA.localeCompare(monthB);
      }

      const aIsPrayer = isPrayerMeeting(a) ? 1 : 0;
      const bIsPrayer = isPrayerMeeting(b) ? 1 : 0;
      if (aIsPrayer !== bIsPrayer) {
        return aIsPrayer - bIsPrayer;
      }

      return dateA.localeCompare(dateB);
    });
  }, [events, selectedMonth]);

  const handleExportPNG = async () => {
    const targetElement = imagePreviewRef.current;
    if (!targetElement) return;
    setIsExportingImage(true);

    try {
      if (document.fonts) {
        await document.fonts.ready;
      }
      
      // Wait for any pending renders or image loads
      await new Promise((r) => setTimeout(r, 150));

      // Calculate explicit width & height to guarantee no clipping or blank render
      const minExportWidth = 1760; // Well above 1200px to ensure crisp display for all 12 columns
      const scrollHeight = targetElement.scrollHeight || targetElement.offsetHeight || 1000;

      const dataUrl = await toPng(targetElement, {
        cacheBust: true,
        pixelRatio: 2.5, // High-resolution snapshot
        quality: 1,
        backgroundColor: '#ffffff',
        width: minExportWidth,
        height: scrollHeight,
        skipFonts: true,
        fontEmbedCSS: '',
        style: {
          transform: 'none',
          transformOrigin: 'top left',
          margin: '0',
          padding: '24px',
          boxSizing: 'border-box',
          width: `${minExportWidth}px`,
          minWidth: `${minExportWidth}px`,
        },
        filter: (node: HTMLElement) => {
          // Exclude any interactive toolbars or unnecessary decorative elements if present
          if (node.classList && (
            node.classList.contains('no-export') ||
            node.classList.contains('export-hidden')
          )) {
            return false;
          }
          return true;
        },
      });

      if (!dataUrl || dataUrl === 'data:,' || dataUrl.length < 500) {
        throw new Error('Canvas render produced empty image');
      }

      const link = document.createElement('a');
      link.download = `主日事奉表_${selectedMonth !== 'all' ? selectedMonth : '全年度'}_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      showToast('🎉 主日事奉表高清长图（高分辨率 1760px+）已成功导出并下载！');
    } catch (err) {
      console.error('Export PNG failed:', err);
      showToast('导出图片失败，请重试或使用横向打印另存为PDF。');
    } finally {
      setIsExportingImage(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyAnnouncement = () => {
    if (!editableAnnouncement) return;
    navigator.clipboard.writeText(editableAnnouncement);
    showToast('📋 事奉通告已复制到剪贴板！');
  };

  if (!isOpen) return null;

  // Clean duty slot item with badges only (no text explanations, no asterisks)
  const renderDutySlot = (
    label: string, 
    assign: AssignmentValue | null | undefined, 
    options?: { labelBg?: string; labelText?: string }
  ) => {
    if (!assign || !assign.name || assign.name === '-') {
      return (
        <div className="flex items-center gap-1 py-0.2 text-[10px] leading-tight min-w-0 whitespace-nowrap">
          <span className="px-1.5 py-0.2 bg-slate-100 text-slate-500 border border-slate-200 rounded text-[9.5px] font-bold shrink-0 whitespace-nowrap text-center">
            {label}:
          </span>
          <span className="text-slate-400 font-mono text-[9.5px]">-</span>
        </div>
      );
    }

    const cleanName = (assign.name || '').replace(/[*＊]/g, '').trim();
    const hasBadge = assign.isDoorKeeper || assign.isMusicDirector;

    return (
      <div className="flex items-center gap-1.5 py-0.2 text-[11px] leading-tight min-w-0 whitespace-nowrap">
        <span 
          className={`px-1.5 py-0.2 rounded text-[9.5px] font-black shrink-0 whitespace-nowrap text-center border ${
            options?.labelBg 
              ? `${options.labelBg} ${options.labelText || 'text-slate-900'}` 
              : 'bg-slate-200 text-slate-800 border-slate-300'
          }`}
        >
          {label}:
        </span>

        <div className="flex items-center gap-1 min-w-0 whitespace-nowrap">
          <span className="font-extrabold text-slate-900 text-[11px] whitespace-nowrap leading-tight">
            {cleanName}
          </span>
          
          {/* Status Badges - Icon only (no text explanations) */}
          {hasBadge && (
            <div className="inline-flex items-center gap-0.5 shrink-0 whitespace-nowrap">
              {assign.isDoorKeeper && (
                <span 
                  className="px-1 py-0.2 bg-amber-100 text-amber-900 border border-amber-300 rounded text-[10px] leading-none inline-flex items-center font-bold" 
                  title="开门负责人"
                >
                  🔑
                </span>
              )}
              {assign.isMusicDirector && (
                <span 
                  className="px-1 py-0.2 bg-indigo-100 text-indigo-900 border border-indigo-300 rounded text-[10px] leading-none inline-flex items-center font-bold" 
                  title="音乐总监"
                >
                  🎵
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Helper for single duty slots (Chairman, Cleaning, etc.)
  const renderSimpleDuty = (assign: AssignmentValue | null | undefined, placeholder = '-') => {
    if (!assign || !assign.name || assign.name === '-') {
      return <div className="text-slate-400 font-medium text-xs py-0.5 text-center font-mono">{placeholder}</div>;
    }
    const cleanName = (assign.name || '').replace(/[*＊]/g, '').trim();
    return (
      <div className="flex items-center justify-center gap-1.5 py-0.2 min-w-0 whitespace-nowrap leading-tight">
        <span className="font-black text-slate-900 text-xs whitespace-nowrap">{cleanName}</span>
        {assign.isDoorKeeper && (
          <span className="px-1 py-0.2 bg-amber-100 text-amber-900 border border-amber-300 rounded text-[10px] leading-none font-bold shrink-0" title="开门负责人">
            🔑
          </span>
        )}
        {assign.isMusicDirector && (
          <span className="px-1 py-0.2 bg-indigo-100 text-indigo-900 border border-indigo-300 rounded text-[10px] leading-none font-bold shrink-0" title="音乐总监">
            🎵
          </span>
        )}
      </div>
    );
  };

  // Renders the full structured master table with CSS Grid inside each slot
  const renderMasterTableContent = () => (
    <div
      style={{
        width: '1760px',
        minWidth: '1760px',
        backgroundColor: '#ffffff',
        color: '#000000',
        boxSizing: 'border-box',
      }}
      className="p-6 border border-slate-300 shadow-2xl select-text"
    >
      {/* Image Top Header - Clean without "标准事奉轮值排班" and without update timestamp */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3 mb-4">
        <div className="flex items-center gap-3">
          <KG112Logo size="md" className="h-10" />
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              【{selectedMonth !== 'all' ? selectedMonth : '全年度'}】主日事奉表
            </h1>
          </div>
        </div>
      </div>

      {/* Master Table Grid */}
      <table className="w-full border-collapse border border-slate-900 text-xs table-fixed">
        <thead>
          <tr className="divide-x divide-slate-900 text-center font-black">
            {/* Col 1: 日期 */}
            <th 
              style={{ backgroundColor: cols.dateHeader?.headerBg || '#e2e8f0', color: cols.dateHeader?.headerText || '#000000' }}
              className="p-2 w-[170px] min-w-[170px] border-b-2 border-slate-900 font-extrabold text-sm"
            >
              日期
            </th>

            {/* Col 2: 讲员 (翻译员) */}
            <th 
              style={{ backgroundColor: cols.speaker?.headerBg || '#e2e8f0', color: cols.speaker?.headerText || '#000000' }}
              className="p-2 w-[135px] min-w-[135px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight"
            >
              {columnTitles.speaker || '讲员 (翻译员)'}
            </th>

            {/* Col 3: 主席 */}
            <th 
              style={{ backgroundColor: cols.chairman?.headerBg || '#e2e8f0', color: cols.chairman?.headerText || '#000000' }}
              className="p-2 w-[110px] min-w-[110px] border-b-2 border-slate-900 font-extrabold text-xs"
            >
              {columnTitles.chairman || '主席'}
            </th>

            {/* Col 4: 领诗 */}
            <th 
              style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
              className="p-2 w-[130px] min-w-[130px] border-b-2 border-slate-900 font-extrabold text-xs"
            >
              {columnTitles.worshipLeader || '领诗'}
            </th>

            {/* Col 5: 伴唱 */}
            <th 
              style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
              className="p-2 w-[125px] min-w-[125px] border-b-2 border-slate-900 font-extrabold text-xs"
            >
              {columnTitles.vocal || '伴唱'}
            </th>

            {/* Col 6: Drummer, Bassist, Guitar */}
            <th 
              style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
              className="p-2 w-[150px] min-w-[150px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[11px]"
            >
              {columnTitles.band || 'Drummer\nBassist\nGuitar'}
            </th>

            {/* Col 7: 钢琴, Keyboard */}
            <th 
              style={{ backgroundColor: cols.worship?.headerBg || '#e2e8f0', color: cols.worship?.headerText || '#000000' }}
              className="p-2 w-[140px] min-w-[140px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[11px]"
            >
              {columnTitles.keyboard || '钢琴\nKeyboard'}
            </th>

            {/* Col 8: PA Crew, Lighting */}
            <th 
              style={{ backgroundColor: cols.paLighting?.headerBg || '#e2e8f0', color: cols.paLighting?.headerText || '#000000' }}
              className="p-2 w-[135px] min-w-[135px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[11px]"
            >
              {columnTitles.paLighting || 'PA Crew\nLighting'}
            </th>

            {/* Col 9: 媒体 */}
            <th 
              style={{ backgroundColor: cols.media?.headerBg || '#e2e8f0', color: cols.media?.headerText || '#000000' }}
              className="p-2 w-[155px] min-w-[155px] border-b-2 border-slate-900 font-extrabold text-xs"
            >
              {columnTitles.media || '媒体'}
            </th>

            {/* Col 10: 签到 招待员 */}
            <th 
              style={{ backgroundColor: cols.hospitality?.headerBg || '#e2e8f0', color: cols.hospitality?.headerText || '#000000' }}
              className="p-2 w-[165px] min-w-[165px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[11px]"
            >
              {columnTitles.hospitality || '签到\n招待员'}
            </th>

            {/* Col 11: 清洁 */}
            <th 
              style={{ backgroundColor: cols.cleaning?.headerBg || '#e2e8f0', color: cols.cleaning?.headerText || '#000000' }}
              className="p-2 w-[135px] min-w-[135px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[10.5px]"
            >
              {columnTitles.cleaning || '清洁\n(散会后，洗厕所、倒垃圾、吸尘)'}
            </th>

            {/* Col 12: 荣美安老院服侍 */}
            <th 
              style={{ backgroundColor: cols.outreach?.headerBg || '#e2e8f0', color: cols.outreach?.headerText || '#000000' }}
              className="p-2 w-[170px] min-w-[170px] border-b-2 border-slate-900 font-extrabold text-xs whitespace-pre-line leading-tight text-[10.5px]"
            >
              {columnTitles.outreach || '荣美\n安老院\n服侍'}
            </th>
          </tr>
        </thead>

        <tbody className="divide-y-2 divide-slate-900">
          {exportTargetEvents.map((evt, rowIdx) => {
            const isPrayer = isPrayerMeeting(evt);

            const dateParts = evt.date.split(/[-/]/);
            const displayDay = dateParts.length === 3 ? `${parseInt(dateParts[2], 10)}/${parseInt(dateParts[1], 10)}` : evt.date;

            let dayOfWeekStr = '';
            try {
              const d = new Date(evt.date.replace(/\//g, '-'));
              const days = ['主日', '一', '二', '三', '四', '五', '六'];
              dayOfWeekStr = days[d.getDay()] ? `(${days[d.getDay()]})` : '';
            } catch (e) {
              dayOfWeekStr = '';
            }

            return (
              <tr
                key={evt.id}
                className={`divide-x divide-slate-900 align-top ${
                  isPrayer ? 'bg-amber-100/70' : rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'
                }`}
              >
                {/* Col 1: 日期 (包含 圣餐 & 祷告会 标签，不展现请假人员名单) */}
                <td className={`p-1.5 space-y-0.5 font-medium whitespace-nowrap ${isPrayer ? '' : 'bg-slate-50'}`}>
                  <div className="flex items-center justify-between gap-1.5 whitespace-nowrap">
                    <span className="font-black text-sm text-slate-900 whitespace-nowrap">
                      {displayDay} {dayOfWeekStr}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
                      {evt.isCommunion && (
                        <span className="px-1.5 py-0.2 bg-red-600 text-white font-extrabold text-[10px] rounded shrink-0 shadow-2xs whitespace-nowrap">
                          圣餐
                        </span>
                      )}
                      {isPrayer && (
                        <span className="px-1.5 py-0.2 bg-amber-400 text-slate-900 font-black text-[10px] rounded shrink-0 border border-amber-500 shadow-2xs whitespace-nowrap">
                          祷告会
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="font-bold text-[11px] text-slate-800 leading-tight whitespace-nowrap">
                    {evt.title || evt.eventType}
                  </div>
                  <div className="text-[10px] font-mono text-slate-600 leading-tight whitespace-nowrap">
                    {evt.time || ''}
                  </div>
                </td>

                {/* Col 2: 讲员 (翻译员) */}
                <td className={`p-1 space-y-0.5 ${isPrayer ? 'bg-black text-white text-center font-bold' : ''}`}>
                  {isPrayer ? (
                    <div className="py-2 text-slate-400 font-mono text-xs">-</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-0.5">
                      {renderDutySlot('讲员', evt.assignments?.speaker)}
                      {renderDutySlot('翻译', evt.assignments?.translator)}
                    </div>
                  )}
                </td>

                {/* Col 3: 主席 */}
                <td className={`p-1 font-bold ${isPrayer ? 'bg-black text-white text-center' : 'text-slate-900'}`}>
                  {isPrayer ? (
                    <div className="py-2 text-slate-400 font-mono text-xs">-</div>
                  ) : (
                    renderSimpleDuty(evt.assignments?.chairman)
                  )}
                </td>

                {/* Col 4: 领诗 */}
                <td className="p-1 space-y-0.5 font-bold text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('领诗1', evt.assignments?.worship_leader_1)}
                    {evt.assignments?.worship_leader_2 && renderDutySlot('领诗2', evt.assignments.worship_leader_2)}
                    {evt.assignments?.worship_leader_3 && renderDutySlot('领诗3', evt.assignments.worship_leader_3)}
                    {evt.assignments?.worship_leader_4 && renderDutySlot('领诗4', evt.assignments.worship_leader_4)}
                    {evt.assignments?.worship_leader_5 && renderDutySlot('领诗5', evt.assignments.worship_leader_5)}
                  </div>
                </td>

                {/* Col 5: 伴唱 */}
                <td className="p-1 space-y-0.5 font-bold text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('伴唱1', evt.assignments?.vocal_1)}
                    {evt.assignments?.vocal_2 && renderDutySlot('伴唱2', evt.assignments.vocal_2)}
                    {evt.assignments?.vocal_3 && renderDutySlot('伴唱3', evt.assignments.vocal_3)}
                  </div>
                </td>

                {/* Col 6: Drummer, Bassist, Guitar */}
                <td className="p-1 space-y-0.5 font-bold text-[11px] text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('Drum', evt.assignments?.band_drum)}
                    {renderDutySlot('Bass', evt.assignments?.band_bass)}
                    {renderDutySlot('Guitar', evt.assignments?.band_guitar)}
                  </div>
                </td>

                {/* Col 7: 钢琴, Keyboard */}
                <td className="p-1 space-y-0.5 font-bold text-[11px] text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('钢琴', evt.assignments?.keyboard_piano)}
                    {renderDutySlot('Key', evt.assignments?.keyboard_synth)}
                  </div>
                </td>

                {/* Col 8: PA Crew, Lighting */}
                <td className="p-1 space-y-0.5 font-bold text-[11px] text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('PA 1', evt.assignments?.pa_lighting_1)}
                    {evt.assignments?.pa_lighting_2 && renderDutySlot('PA 2', evt.assignments.pa_lighting_2)}
                  </div>
                </td>

                {/* Col 9: 媒体 */}
                <td className="p-1 space-y-0.5 font-bold text-[10.5px] text-slate-900">
                  <div className="grid grid-cols-1 gap-0.5">
                    {renderDutySlot('投影', evt.assignments?.projection)}
                    {renderDutySlot('直播', evt.assignments?.virtual_audio)}
                    {renderDutySlot('Cam 1', evt.assignments?.camera_1)}
                    {evt.assignments?.camera_2 && renderDutySlot('Cam 2', evt.assignments.camera_2)}
                  </div>
                </td>

                {/* Col 10: 签到 招待员 */}
                <td className={`p-1 space-y-0.5 font-bold text-[10.5px] ${isPrayer ? 'bg-black text-white text-center' : 'text-slate-900'}`}>
                  {isPrayer ? (
                    <div className="py-2 text-slate-400 font-mono text-xs">-</div>
                  ) : (
                    <div className="grid grid-cols-1 gap-0.5">
                      {renderDutySlot('签到', evt.assignments?.checkin_1)}
                      {renderDutySlot('招待1', evt.assignments?.usher_1)}
                      {renderDutySlot('招待2', evt.assignments?.usher_2)}
                      {evt.assignments?.usher_3 && renderDutySlot('招待3', evt.assignments.usher_3)}
                      {evt.assignments?.usher_4 && renderDutySlot('招待4', evt.assignments.usher_4)}
                    </div>
                  )}
                </td>

                {/* Col 11: 清洁 */}
                <td className={`p-1 font-bold ${isPrayer ? 'bg-black text-white text-center' : 'text-slate-900'}`}>
                  {isPrayer ? (
                    <div className="py-2 text-slate-400 font-mono text-xs">-</div>
                  ) : (
                    renderSimpleDuty(evt.assignments?.cleaning_zone_1)
                  )}
                </td>

                {/* Col 12: 荣美安老院服侍 (无特别label，自然清晰展示) */}
                <td className={`p-1 font-bold ${isPrayer ? 'bg-black text-white text-center' : 'text-slate-900'}`}>
                  {isPrayer ? (
                    <div className="py-2 text-slate-400 font-mono text-xs">-</div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-0.5 min-w-0">
                      {evt.assignments?.outreach_zone_1?.name && (
                        <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                          {(evt.assignments.outreach_zone_1.name || '').replace(/[*＊]/g, '').trim()}
                        </span>
                      )}
                      {evt.assignments?.outreach_zone_2?.name && (
                        <span className="font-bold text-slate-900 text-xs whitespace-nowrap">
                          {(evt.assignments.outreach_zone_2.name || '').replace(/[*＊]/g, '').trim()}
                        </span>
                      )}
                      {!evt.assignments?.outreach_zone_1?.name && !evt.assignments?.outreach_zone_2?.name && (
                        <span className="text-slate-400 font-mono text-xs">-</span>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Bottom Duty Footer in Image Export */}
      <div className="mt-4 border-t-2 border-slate-900 pt-3 space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-2.5 bg-blue-50 border border-blue-300 rounded-lg flex items-center gap-2">
            <span className="font-black text-blue-900 shrink-0">负责圣餐: </span>
            <span className="font-extrabold text-blue-950 text-xs">{currentMonthlyDutyConfig.communionInCharge || '-'}</span>
          </div>
          <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg flex items-center gap-2">
            <span className="font-black text-emerald-900 shrink-0">圣餐司事: </span>
            <span className="font-extrabold text-emerald-950 text-xs">{currentMonthlyDutyConfig.communionDeacons || '-'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg">
            <span className="font-black text-amber-900">Youth 1 服侍人员: </span>
            <span className="font-extrabold text-amber-950">{currentMonthlyDutyConfig.youth1?.servants || '-'}</span>
            {currentMonthlyDutyConfig.youth1?.contact && (
              <span className="text-amber-800 text-[11px] font-bold"> (联络人: {currentMonthlyDutyConfig.youth1.contact})</span>
            )}
          </div>
          <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg">
            <span className="font-black text-amber-900">Youth 2 服侍人员: </span>
            <span className="font-extrabold text-amber-950">{currentMonthlyDutyConfig.youth2?.servants || '-'}</span>
            {currentMonthlyDutyConfig.youth2?.contact && (
              <span className="text-amber-800 text-[11px] font-bold"> (联络人: {currentMonthlyDutyConfig.youth2.contact})</span>
            )}
          </div>
        </div>

        {/* Legend Explanations (开门钥匙、音乐总监MD) - 两个独立的 border 盒子 */}
        <div className="grid grid-cols-2 gap-3 pt-1 text-[11.5px] font-bold text-slate-800">
          <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-2">
            <span className="shrink-0 text-base">🔑</span>
            <span className="leading-snug">{currentMonthlyDutyConfig.doorKeeperLegend || '负责星期三和星期日开门'}</span>
          </div>
          <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg flex items-center gap-2">
            <span className="shrink-0 text-base">🎵</span>
            <span className="leading-snug">{currentMonthlyDutyConfig.musicDirectorLegend || '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导'}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        
        {/* Modal Header */}
        <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                主日事奉表 · 导出与分享
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                生成高清晰事奉表长图、复制通告、打印或导出CSV数据
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab & Month Filter Row */}
        <div className="p-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('image')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'image'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>主日事奉表</span>
            </button>

            <button
              onClick={() => setActiveTab('announcement')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'announcement'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>事奉通告</span>
            </button>

            <button
              onClick={() => setActiveTab('csv')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'csv'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>CSV 表格</span>
            </button>

            <button
              onClick={() => setActiveTab('print')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'print'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>打印预览</span>
            </button>
          </div>

          {/* Month Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              选择月份:
            </span>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m} 月份
                </option>
              ))}
              <option value="all">全部月份</option>
            </select>
          </div>
        </div>

        {/* Modal Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-slate-950">
          
          {/* TAB 1: 主日事奉表 (PNG High-Res Image Preview) */}
          {activeTab === 'image' && (
            <div className="space-y-4">
              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
                {/* Zoom Controls */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => handleZoom(-10)}
                    disabled={zoomLevel <= 30}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors disabled:opacity-40"
                    title="缩小预览 (Zoom Out)"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-mono font-bold px-1.5 text-slate-800 dark:text-slate-200 min-w-[42px] text-center">
                    {zoomLevel}%
                  </span>
                  <button
                    onClick={() => handleZoom(10)}
                    disabled={zoomLevel >= 150}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors disabled:opacity-40"
                    title="放大预览 (Zoom In)"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleFitWidth}
                    className="px-2 py-1 hover:bg-white dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors ml-0.5 border-l border-slate-200 dark:border-slate-700 flex items-center gap-1"
                    title="适应屏幕宽度 (适合手机与平板全览)"
                  >
                    <Scan className="w-3 h-3 text-indigo-600" />
                    <span>适应宽</span>
                  </button>
                  <button
                    onClick={handleResetZoom}
                    className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors ml-0.5 border-l border-slate-200 dark:border-slate-700"
                    title="恢复 100% 原始大小"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    onClick={handleExportPNG}
                    disabled={isExportingImage}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-2 shadow-xs transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isExportingImage ? '正在生成高清长图...' : '下载【主日事奉表】图片 (PNG · 横向)'}</span>
                  </button>
                </div>
              </div>

              {/* High-Resolution Printable / Image DOM Canvas with Zoom & Touch pinch support */}
              <div 
                ref={previewWrapperRef}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                className="overflow-auto p-4 bg-slate-200 dark:bg-slate-900/80 rounded-xl flex justify-center max-h-[70vh] select-none"
              >
                <div 
                  style={{ 
                    transform: `scale(${zoomLevel / 100})`, 
                    transformOrigin: 'top center',
                    transition: 'transform 120ms ease-out'
                  }}
                >
                  <div ref={imagePreviewRef}>
                    {renderMasterTableContent()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 事奉通告 (Announcement Text) */}
          {activeTab === 'announcement' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  选择场次并复制事奉提醒通告：
                </span>
                <button
                  onClick={handleCopyAnnouncement}
                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制通告文案</span>
                </button>
              </div>

              {/* Event Selector */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold">目标聚会:</span>
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold"
                >
                  {exportTargetEvents.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.date} · {evt.title || evt.eventType} ({evt.time})
                    </option>
                  ))}
                </select>
              </div>

              {/* Editable Textarea */}
              <textarea
                value={editableAnnouncement}
                onChange={(e) => setEditableAnnouncement(e.target.value)}
                rows={14}
                className="w-full p-3 font-mono text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
              />
            </div>
          )}

          {/* TAB 3: CSV 表格导出 */}
          {activeTab === 'csv' && (
            <div className="space-y-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <h4 className="font-bold text-sm">导出 Excel / CSV 表格数据</h4>
              <p className="text-xs text-slate-500">
                将当前月份（或全年度）排班表导出为通用 CSV 文件，支持在 Microsoft Excel、Google Sheets 或 Numbers 中进行离线查看与统计。
              </p>
              <button
                onClick={() => {
                  exportRosterToCSV(exportTargetEvents, customRoleNames);
                  showToast('📊 CSV 表格已成功导出并开始下载！');
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>立即下载 CSV 表格文件</span>
              </button>
            </div>
          )}

          {/* TAB 4: 打印预览 (强制 Landscape 横向排版) */}
          {activeTab === 'print' && (
            <div className="space-y-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
              <style>{`
                @media print {
                  @page {
                    size: landscape;
                    margin: 8mm;
                  }
                  body {
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                  }
                }
              `}</style>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  已配置强制<b>横向 (Landscape)</b> 打印与 PDF 导出模式。
                </span>
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>立即打印 / 另存为横向 PDF</span>
                </button>
              </div>

              <div className="overflow-x-auto p-2 bg-slate-200 dark:bg-slate-900/80 rounded-xl flex justify-center">
                <div ref={printAreaRef}>
                  {renderMasterTableContent()}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toast Alert */}
        {toastMessage && (
          <div className="p-2.5 bg-slate-900 text-white text-center text-xs font-bold border-t border-slate-800 animate-in fade-in">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
