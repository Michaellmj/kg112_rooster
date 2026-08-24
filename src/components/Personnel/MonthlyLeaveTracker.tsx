import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  CalendarOff, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Plus, 
  Trash2, 
  Users, 
  UserX,
  X
} from 'lucide-react';
import { Personnel, ServiceEvent, Unavailability, ZoneOption } from '../../types/roster';
import { normalizeDate } from '../../utils/conflictDetector';

interface MonthlyLeaveTrackerProps {
  personnelList: Personnel[];
  zones?: ZoneOption[];
  events: ServiceEvent[];
  initialMonthKey?: string;
  onSavePersonnel: (person: Personnel) => void;
  onNavigateToPersonSchedule?: (personId: string) => void;
  onRequireAuth?: (action: () => void, title?: string) => void;
}

export const MonthlyLeaveTracker: React.FC<MonthlyLeaveTrackerProps> = ({
  personnelList,
  zones = [],
  events,
  initialMonthKey = '2026-08',
  onSavePersonnel,
  onRequireAuth,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(initialMonthKey);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'byDate' | 'byPerson'>('byDate');

  // Quick Add Leave Modal
  const [isAddLeaveOpen, setIsAddLeaveOpen] = useState(false);
  const [targetPersonId, setTargetPersonId] = useState<string>(personnelList[0]?.id || '');
  const [leaveDate, setLeaveDate] = useState<string>(`${selectedMonth}-01`);
  const [leaveReason, setLeaveReason] = useState('请假/事假');

  const [currentYear, currentMonth] = useMemo(() => {
    const parts = selectedMonth.split('-');
    const y = parseInt(parts[0], 10) || 2026;
    const m = parseInt(parts[1], 10) || 8;
    return [y, m];
  }, [selectedMonth]);

  const handlePrevMonth = () => {
    let newM = currentMonth - 1;
    let newY = currentYear;
    if (newM < 1) {
      newM = 12;
      newY -= 1;
    }
    const padM = String(newM).padStart(2, '0');
    setSelectedMonth(`${newY}-${padM}`);
  };

  const handleNextMonth = () => {
    let newM = currentMonth + 1;
    let newY = currentYear;
    if (newM > 12) {
      newM = 1;
      newY += 1;
    }
    const padM = String(newM).padStart(2, '0');
    setSelectedMonth(`${newY}-${padM}`);
  };

  // Extract all leave records for the selected month
  const monthlyLeaves = useMemo(() => {
    interface LeaveRecord {
      person: Personnel;
      leave: Unavailability;
      dateStr: string;
    }

    const records: LeaveRecord[] = [];
    const prefix = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    personnelList.forEach((person) => {
      const matchesSearch = 
        !searchTerm.trim() ||
        person.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (person.englishName && person.englishName.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!matchesSearch) return;

      (person.unavailabilities || []).forEach((u) => {
        const norm = normalizeDate(u.date);
        if (norm.startsWith(prefix)) {
          records.push({
            person,
            leave: u,
            dateStr: norm,
          });
        }
      });
    });

    return records.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [personnelList, currentYear, currentMonth, searchTerm]);

  // Group leaves by date
  const leavesByDate = useMemo(() => {
    const map = new Map<string, Array<{ person: Personnel; leave: Unavailability }>>();
    monthlyLeaves.forEach(({ person, leave, dateStr }) => {
      const arr = map.get(dateStr) || [];
      arr.push({ person, leave });
      map.set(dateStr, arr);
    });
    return map;
  }, [monthlyLeaves]);

  // Group leaves by person
  const leavesByPerson = useMemo(() => {
    const map = new Map<string, { person: Personnel; leaves: Unavailability[] }>();
    monthlyLeaves.forEach(({ person, leave }) => {
      if (!map.has(person.id)) {
        map.set(person.id, { person, leaves: [] });
      }
      map.get(person.id)!.leaves.push(leave);
    });
    return Array.from(map.values()).sort((a, b) => b.leaves.length - a.leaves.length);
  }, [monthlyLeaves]);

  const handleOpenAddLeave = () => {
    // Leave application does not require admin unlock/password
    setIsAddLeaveOpen(true);
    setLeaveDate(`${selectedMonth}-01`);
  };

  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const person = personnelList.find((p) => p.id === targetPersonId);
    if (!person || !leaveDate) return;

    const exists = (person.unavailabilities || []).some(
      (u) => normalizeDate(u.date) === normalizeDate(leaveDate)
    );

    if (exists) {
      alert(`【${person.name}】在 ${leaveDate} 已存在请假记录！`);
      return;
    }

    const newUnavail: Unavailability = {
      id: `unavail_${Date.now()}`,
      date: leaveDate,
      reason: leaveReason.trim() || '个人事假',
    };

    onSavePersonnel({
      ...person,
      unavailabilities: [...(person.unavailabilities || []), newUnavail],
    });

    setIsAddLeaveOpen(false);
  };

  const handleDeleteLeave = (person: Personnel, leaveId: string) => {
    onSavePersonnel({
      ...person,
      unavailabilities: (person.unavailabilities || []).filter((u) => u.id !== leaveId),
    });
  };

  return (
    <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden text-xs">
      
      {/* Top Toolbar */}
      <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        
        {/* Month Navigation */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 shadow-2xs">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
              title="上个月"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 font-extrabold text-sm text-slate-900 dark:text-white">
              {selectedMonth} 月份
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
              title="下个月"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 rounded-lg font-bold">
            当月请假总计: {monthlyLeaves.length} 人次
          </span>
        </div>

        {/* View Mode & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-200/80 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('byDate')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                viewMode === 'byDate'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              按日期汇总
            </button>
            <button
              onClick={() => setViewMode('byPerson')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                viewMode === 'byPerson'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              按人员汇总
            </button>
          </div>

          {/* Search */}
          <div className="relative min-w-[160px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索请假人员..."
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg font-medium"
            />
          </div>

          <button
            onClick={handleOpenAddLeave}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>申请请假</span>
          </button>
        </div>
      </div>

      {/* Content View */}
      <div className="flex-1 overflow-auto p-3 sm:p-4">
        {monthlyLeaves.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <CalendarOff className="w-12 h-12 mx-auto stroke-1 text-slate-300 dark:text-slate-600" />
            <p className="font-bold text-slate-700 dark:text-slate-200">
              【{selectedMonth}】该月份暂无服侍人员请假记录
            </p>
            <p className="text-xs text-slate-400">所有服侍人员均处于可安排事奉状态</p>
          </div>
        ) : viewMode === 'byDate' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {Array.from(leavesByDate.entries()).map(([dateStr, items]) => (
              <div
                key={dateStr}
                className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white text-sm">
                    <Calendar className="w-4 h-4 text-rose-600" />
                    <span>{dateStr}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold rounded text-[11px]">
                    {items.length} 人请假
                  </span>
                </div>

                <div className="space-y-1.5">
                  {items.map(({ person, leave }) => (
                    <div
                      key={leave.id}
                      className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {person.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            [{person.zone}]
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          事由: {leave.reason || '个人事假'}
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteLeave(person, leave.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 dark:hover:bg-rose-950"
                        title="删除请假"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {leavesByPerson.map(({ person, leaves }) => (
              <div
                key={person.id}
                className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center">
                      {person.name.slice(0, 1)}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {person.name}
                      </span>
                      <span className="text-[10px] text-slate-400 ml-1">
                        [{person.zone}]
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold rounded text-[11px]">
                    共 {leaves.length} 天
                  </span>
                </div>

                <div className="space-y-1.5">
                  {leaves.map((leave) => (
                    <div
                      key={leave.id}
                      className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                          {leave.date}
                        </span>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          事由: {leave.reason || '个人事假'}
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteLeave(person, leave.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 dark:hover:bg-rose-950"
                        title="删除请假"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Leave Modal */}
      {isAddLeaveOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden text-slate-900 dark:text-slate-100">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                <CalendarOff className="w-4 h-4 text-rose-600" />
                <span>申请服侍人员请假</span>
              </h3>
              <button
                onClick={() => setIsAddLeaveOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLeave} className="p-4 space-y-3">
              <div>
                <label className="block font-bold mb-1">选择服侍人员</label>
                <select
                  value={targetPersonId}
                  onChange={(e) => setTargetPersonId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                >
                  {personnelList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.englishName ? `(${p.englishName})` : ''} · [{p.zone}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">请假日期 (不可服侍日期)</label>
                <input
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">请假事由 / 备注</label>
                <input
                  type="text"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="例如：出差、休假、身体欠佳等"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddLeaveOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold"
                >
                  提交请假申请
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
