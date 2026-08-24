import React, { useState, useMemo } from 'react';
import { 
  X, 
  CalendarCheck, 
  Check, 
  Calendar, 
  Clock, 
  Sparkles, 
  AlertCircle,
  PlusCircle,
  RotateCcw
} from 'lucide-react';
import { ServiceEvent } from '../../types/roster';
import { generateDefaultMonthEvents, getRosterWindowMonths } from '../../utils/dateScheduleUtils';
import { normalizeDate } from '../../utils/conflictDetector';

interface GenerateStandardMonthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSelectedMonth: string;
  existingEvents: ServiceEvent[];
  onGenerate: (newEvents: ServiceEvent[], overwrite: boolean, targetMonth: string) => void;
}

export const GenerateStandardMonthModal: React.FC<GenerateStandardMonthModalProps> = ({
  isOpen,
  onClose,
  currentSelectedMonth,
  existingEvents,
  onGenerate,
}) => {
  const { months: windowMonths, currentMonth: defaultCurrentMonth } = useMemo(() => {
    return getRosterWindowMonths();
  }, []);

  const [targetMonth, setTargetMonth] = useState<string>(() => {
    return currentSelectedMonth && currentSelectedMonth !== 'all'
      ? currentSelectedMonth
      : defaultCurrentMonth;
  });

  const [overwriteMode, setOverwriteMode] = useState<boolean>(false);

  // Parse year and month
  const [year, month] = useMemo(() => {
    const [yStr, mStr] = targetMonth.split('-');
    return [parseInt(yStr, 10) || 2026, parseInt(mStr, 10) || 8];
  }, [targetMonth]);

  // Preview generated events for target month
  const previewEvents = useMemo(() => {
    return generateDefaultMonthEvents(year, month);
  }, [year, month]);

  // Check how many events currently exist for this target month
  const currentMonthExistingCount = useMemo(() => {
    return (existingEvents || []).filter((e) => normalizeDate(e.date).startsWith(targetMonth)).length;
  }, [existingEvents, targetMonth]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(previewEvents, overwriteMode, targetMonth);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                一键生成标准月度排班日程
              </h3>
              <p className="text-xs text-slate-400">
                自动生成每周主日、首周圣餐主日及月末周五守望祷告会
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Target Month Selector */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-200 flex items-center gap-1.5 text-xs">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <span>选择目标月份（前2个月 ~ 后2个月范围）：</span>
            </label>
            <select
              value={targetMonth}
              onChange={(e) => setTargetMonth(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {windowMonths.map((m) => {
                const isCurrent = m === defaultCurrentMonth;
                const existingCount = existingEvents.filter((e) => normalizeDate(e.date).startsWith(m)).length;
                return (
                  <option key={m} value={m} className="bg-slate-900 text-white">
                    {m.replace('-', '年')}月 {isCurrent ? '⭐本月' : ''} {existingCount > 0 ? `(已有 ${existingCount} 场)` : '(尚未排班)'}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Existing Warning if events exist */}
          {currentMonthExistingCount > 0 && (
            <div className="p-3 bg-amber-950/40 border border-amber-800/80 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-amber-300 font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>该月份目前已有 {currentMonthExistingCount} 场聚会日程</span>
              </div>
              <div className="space-y-1.5 pt-1 text-slate-300 text-[11px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="genMode"
                    checked={!overwriteMode}
                    onChange={() => setOverwriteMode(false)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <strong>补充模式（推荐）：</strong>仅补充生成缺失的星期日或周五祷告会，保留已有人员排班
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="genMode"
                    checked={overwriteMode}
                    onChange={() => setOverwriteMode(true)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <strong>覆盖模式：</strong>清空该月所有旧排班，重新生成全新空白标准月日程
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Generated Preview List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-300">
                将生成以下 {previewEvents.length} 场标准聚会日程：
              </span>
              <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 font-semibold text-[11px]">
                {year}年{month}月
              </span>
            </div>

            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {previewEvents.map((evt, idx) => (
                <div
                  key={evt.id}
                  className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                    evt.isCommunion
                      ? 'bg-purple-950/30 border-purple-800/80 text-purple-200'
                      : evt.eventType === '星期五祷告会'
                      ? 'bg-indigo-950/30 border-indigo-800/80 text-indigo-200'
                      : 'bg-slate-800/60 border-slate-700/70 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs">📅 {evt.date}</span>
                    <span className="text-[11px] font-semibold opacity-90">{evt.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                    {evt.isCommunion && (
                      <span className="px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-300 border border-purple-700 font-bold">
                        🍷 圣餐主日
                      </span>
                    )}
                    {evt.eventType === '星期五祷告会' && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-900/60 text-indigo-300 border border-indigo-700 font-bold">
                        🙏 守望祷告会
                      </span>
                    )}
                    <span className="text-slate-400">{evt.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-semibold transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-md flex items-center gap-1.5"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>立即生成 {year}年{month}月 排班日程</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
