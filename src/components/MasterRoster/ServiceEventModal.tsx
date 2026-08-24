import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, Sparkles, Trash2, CheckCircle2 } from 'lucide-react';
import { ServiceEvent, ServiceTypeOption } from '../../types/roster';
import { ALL_ROLES, DEFAULT_SERVICE_TYPES } from '../../data/initialData';

interface ServiceEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: ServiceEvent) => void;
  onDelete?: (eventId: string) => void;
  initialEvent?: ServiceEvent | null;
  serviceTypes?: ServiceTypeOption[];
}

export const ServiceEventModal: React.FC<ServiceEventModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  initialEvent,
  serviceTypes = DEFAULT_SERVICE_TYPES,
}) => {
  const [date, setDate] = useState('2026-09-20');
  const [startTime, setStartTime] = useState('10:00am');
  const [endTime, setEndTime] = useState('11:45am');
  const [eventType, setEventType] = useState<string>('主日');
  const [customEventTypeName, setCustomEventTypeName] = useState('');
  const [isCommunion, setIsCommunion] = useState(false);
  const [title, setTitle] = useState('');
  const [isHighlighted, setIsHighlighted] = useState(false);
  const [highlightReason, setHighlightReason] = useState('');
  const [theme, setTheme] = useState('');

  useEffect(() => {
    if (initialEvent) {
      setDate(initialEvent.date.replace(/\//g, '-'));
      setStartTime(initialEvent.startTime || initialEvent.time?.split('-')?.[0]?.trim() || '10:00am');
      setEndTime(initialEvent.endTime || initialEvent.time?.split('-')?.[1]?.trim() || '11:45am');
      
      const isKnownType = serviceTypes.some((st) => st.name === initialEvent.eventType);
      if (isKnownType) {
        setEventType(initialEvent.eventType === '圣餐主日' ? '主日' : initialEvent.eventType);
        setCustomEventTypeName('');
      } else {
        setEventType('其它');
        setCustomEventTypeName(initialEvent.eventType || '');
      }

      setIsCommunion(initialEvent.isCommunion === true || initialEvent.eventType === '圣餐主日');
      setTitle(initialEvent.title || '');
      setIsHighlighted(initialEvent.isHighlighted);
      setHighlightReason(initialEvent.highlightReason || '');
      setTheme(initialEvent.theme || '');
    } else {
      // Defaults for a new event
      setDate(new Date().toISOString().slice(0, 10));
      setStartTime('10:00am');
      setEndTime('11:45am');
      setEventType('主日');
      setCustomEventTypeName('');
      setIsCommunion(false);
      setTitle('');
      setIsHighlighted(false);
      setHighlightReason('');
      setTheme('');
    }
  }, [initialEvent, isOpen, serviceTypes]);

  // Handle Event Type Change
  const handleTypeChange = (typeName: string) => {
    setEventType(typeName);
    const matched = serviceTypes.find((st) => st.name === typeName);
    if (matched) {
      if (matched.defaultStartTime) setStartTime(matched.defaultStartTime);
      if (matched.defaultEndTime) setEndTime(matched.defaultEndTime);
      if (matched.isPrayer) {
        setIsHighlighted(true);
        setHighlightReason('【特别标签】周五全教会联合祷告会 (亮黄色 #FFFF00)');
      }
    } else if (typeName === '其它') {
      // Keep existing time or defaults
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const formattedDate = date.replace(/-/g, '/');
    const timeDisplay = `${startTime.trim()} - ${endTime.trim()}`;
    const resolvedEventType = eventType === '其它' && customEventTypeName.trim() 
      ? customEventTypeName.trim() 
      : eventType;

    const newEvent: ServiceEvent = {
      id: initialEvent ? initialEvent.id : `evt_${Date.now()}`,
      date: formattedDate,
      time: timeDisplay,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      eventType: resolvedEventType,
      isCommunion,
      title: title.trim() || (isCommunion ? '圣餐主日崇拜' : undefined),
      isHighlighted,
      highlightReason: isHighlighted ? highlightReason.trim() : undefined,
      theme: theme.trim() || undefined,
      assignments: initialEvent ? initialEvent.assignments : (
        ALL_ROLES.reduce((acc, r) => ({ ...acc, [r.id]: null }), {})
      ),
    };

    onSave(newEvent);
    onClose();
  };

  const handleDelete = () => {
    if (initialEvent && onDelete) {
      onDelete(initialEvent.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-900 dark:text-white">
                {initialEvent ? '编辑聚会服侍日程' : '新增聚会服侍日程'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                设置聚会日期、开始/结束时间、聚会类型及圣餐标签
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          
          {/* Row 1: Date */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              聚会日期 <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
            />
          </div>

          {/* Row 2: Start & End Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>开始时间 <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="如：10:00am 或 7:30pm"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>结束时间 <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                placeholder="如：11:45am 或 9:30pm"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs font-medium"
              />
            </div>
          </div>

          {/* Row 3: Dynamic Event Types */}
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              聚会类型 <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {serviceTypes.map((st) => (
                <button
                  type="button"
                  key={st.id}
                  onClick={() => handleTypeChange(st.name)}
                  className={`py-2 px-2 rounded-lg font-medium border text-center transition-all ${
                    eventType === st.name
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>

            {/* Custom / Other input if "其它" is selected */}
            {eventType === '其它' && (
              <div className="mt-2">
                <input
                  type="text"
                  value={customEventTypeName}
                  onChange={(e) => setCustomEventTypeName(e.target.value)}
                  placeholder="请输入其它聚会类型名称（如：受洗典礼、敬拜赞美之夜...）"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-indigo-300 dark:border-indigo-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs"
                  required
                />
              </div>
            )}
          </div>

          {/* Row 4: Communion Sunday Tag Toggle */}
          <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-800/60 flex items-center justify-between">
            <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-purple-950 dark:text-purple-200">
              <input
                type="checkbox"
                checked={isCommunion}
                onChange={(e) => setIsCommunion(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-purple-300"
              />
              <span>标记为【圣餐主日】标签 (支持自由更改指定圣餐日期)</span>
            </label>
            {isCommunion && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-200 dark:bg-purple-900 text-purple-900 dark:text-purple-100">
                🍞 圣餐主日
              </span>
            )}
          </div>

          {/* Row 5: Special Yellow Highlight Toggle */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60 space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-amber-950 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={isHighlighted}
                  onChange={(e) => setIsHighlighted(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-amber-300"
                />
                <span>标记为【特别标签】与亮黄色底色 (#FFFF00)</span>
              </label>
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            {isHighlighted && (
              <div>
                <input
                  type="text"
                  value={highlightReason}
                  onChange={(e) => setHighlightReason(e.target.value)}
                  placeholder="如：每月最后一个星期五守望祷告会、中秋福音赞美会..."
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}
          </div>

          {/* Row 6: Title & Theme */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                聚会名称/标题 (选填)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="如：宣道主日、感恩主日"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                讲题/信息主题 (选填)
              </label>
              <input
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="如：在爱中建立自己"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white text-xs"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5">
            {initialEvent ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors border border-rose-200 dark:border-rose-800"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>删除此日程</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
              >
                {initialEvent ? '保存修改' : '确认创建'}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
