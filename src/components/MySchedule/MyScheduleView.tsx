import React, { useState, useEffect, useMemo } from 'react';
import { 
  UserCheck, 
  Calendar, 
  Clock, 
  Crown,
  Filter,
  Users,
  Search,
  Sparkles,
  MapPin,
  Tag,
  Award,
  ChevronRight,
  BookOpen,
  CalendarOff,
  Plus,
  Trash2,
  X,
  Edit3
} from 'lucide-react';
import { ALL_ROLES, LEADER_ROLE_OPTIONS } from '../../data/initialData';
import { AssignmentValue, Personnel, ServiceEvent, Unavailability } from '../../types/roster';
import { normalizeDate, getDayOfWeek } from '../../utils/conflictDetector';
import { getServantHonor } from '../../utils/servantHonor';

interface MyScheduleViewProps {
  personnelList: Personnel[];
  events: ServiceEvent[];
  initialSelectedPersonId?: string | null;
  onSavePersonnel?: (person: Personnel) => void;
  isUnlocked?: boolean;
  onEditPersonnel?: (person: Personnel) => void;
}

export const MyScheduleView: React.FC<MyScheduleViewProps> = ({
  personnelList,
  events,
  initialSelectedPersonId,
  onSavePersonnel,
  isUnlocked = false,
  onEditPersonnel,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedPersonId, setSelectedPersonId] = useState<string>(
    initialSelectedPersonId || personnelList[0]?.id || 'p_luo_wenjun'
  );

  // Leave Modal State for My Schedule
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('出差/休假');
  const [leaveSuccessToast, setLeaveSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedPersonId) {
      setSelectedPersonId(initialSelectedPersonId);
    }
  }, [initialSelectedPersonId]);

  const showToast = (msg: string) => {
    setLeaveSuccessToast(msg);
    setTimeout(() => {
      setLeaveSuccessToast(null);
    }, 3500);
  };

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerson || !leaveDate || !onSavePersonnel) return;

    const exists = (selectedPerson.unavailabilities || []).some(
      (u) => normalizeDate(u.date) === normalizeDate(leaveDate)
    );

    if (exists) {
      alert(`【${selectedPerson.name}】在 ${leaveDate} 已存在请假记录！`);
      return;
    }

    const newUnavail: Unavailability = {
      id: `unavail_${Date.now()}`,
      date: leaveDate,
      reason: leaveReason.trim() || '出差/休假',
    };

    const updatedPerson: Personnel = {
      ...selectedPerson,
      unavailabilities: [...(selectedPerson.unavailabilities || []), newUnavail],
    };

    onSavePersonnel(updatedPerson);
    setIsLeaveModalOpen(false);
    setLeaveDate('');
    showToast(`✅ 已成功为【${selectedPerson.name}】登记 ${leaveDate} 请假申请！`);
  };

  const handleRemoveLeave = (unavailId: string) => {
    if (!selectedPerson || !onSavePersonnel) return;
    const updatedPerson: Personnel = {
      ...selectedPerson,
      unavailabilities: (selectedPerson.unavailabilities || []).filter((u) => u.id !== unavailId),
    };
    onSavePersonnel(updatedPerson);
    showToast(`🗑️ 已取消请假记录`);
  };

  // Filter available personnel based on search term (name or english name or zone)
  const filteredPersonnelList = useMemo(() => {
    return (personnelList || []).filter((p) => {
      if (!p || !p.active) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase().trim();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.englishName && p.englishName.toLowerCase().includes(q)) ||
        (p.zone && p.zone.toLowerCase().includes(q)) ||
        (p.skills && p.skills.some((s) => s.toLowerCase().includes(q)))
      );
    });
  }, [personnelList, searchTerm]);

  // Ensure selectedPersonId points to a valid person when filtered list changes
  useEffect(() => {
    if (filteredPersonnelList.length > 0) {
      const exists = filteredPersonnelList.some((p) => p && p.id === selectedPersonId);
      if (!exists) {
        setSelectedPersonId(filteredPersonnelList[0]?.id || '');
      }
    }
  }, [filteredPersonnelList, selectedPersonId]);

  const selectedPerson = useMemo(() => {
    const list = personnelList || [];
    if (list.length === 0) return null;
    return list.find((p) => p && p.id === selectedPersonId) || (filteredPersonnelList[0] || list[0] || null);
  }, [personnelList, selectedPersonId, filteredPersonnelList]);

  // Compute serving count in current year for the selected person
  const currentYearServingCount = useMemo(() => {
    if (!selectedPerson) return 0;
    let count = 0;
    (events || []).forEach((evt) => {
      if (!evt) return;
      Object.values(evt.assignments || {}).forEach((rawAssign) => {
        const a = rawAssign as AssignmentValue | null;
        if (a && a.type === 'person' && a.id === selectedPerson.id) {
          count++;
        }
      });
    });
    return count;
  }, [events, selectedPerson]);

  // Get 7-level honor status
  const honorStatus = useMemo(() => {
    return getServantHonor(currentYearServingCount);
  }, [currentYearServingCount]);

  // Find all assignments for this selected person
  const myAssignments = useMemo(() => {
    if (!selectedPerson) return [];

    const list: {
      event: ServiceEvent;
      roleId: string;
      roleName: string;
      roleEn: string;
      prepNotes?: string;
      note?: string;
    }[] = [];

    (events || []).forEach((evt) => {
      if (!evt) return;
      Object.entries(evt.assignments || {}).forEach(([roleId, rawAssign]) => {
        const a = rawAssign as AssignmentValue | null;
        if (a && a.type === 'person' && a.id === selectedPerson.id) {
          const roleObj = ALL_ROLES.find((r) => r.id === roleId);
          list.push({
            event: evt,
            roleId,
            roleName: roleObj?.name || roleId,
            roleEn: roleObj?.nameEn || '',
            prepNotes: roleObj?.prepNotes,
            note: a.note,
          });
        }
      });
    });

    return list.sort((a, b) =>
      normalizeDate(a.event.date).localeCompare(normalizeDate(b.event.date))
    );
  }, [events, selectedPerson]);

  const leaderOption = useMemo(() => {
    if (!selectedPerson?.leaderRole || selectedPerson.leaderRole === 'none') return null;
    return LEADER_ROLE_OPTIONS.find((opt) => opt.id === selectedPerson.leaderRole);
  }, [selectedPerson]);

  return (
    <div className="space-y-4">
      {/* Top Banner & Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white">
              个人事奉专属日程与荣誉档案
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              通过搜索服侍人员姓名，随时查阅个人年度荣誉称号与事奉日程安排
            </p>
          </div>
        </div>

        {/* Member Search & Selection Bar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto bg-slate-50 dark:bg-slate-950 p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索服侍人员姓名..."
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
            />
          </div>

          {/* Servant Person Picker */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              选择人员：
            </span>
            <select
              value={selectedPersonId}
              onChange={(e) => setSelectedPersonId(e.target.value)}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none cursor-pointer max-w-[200px]"
            >
              {filteredPersonnelList.length === 0 ? (
                <option disabled value="">(无匹配人员)</option>
              ) : (
                filteredPersonnelList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.englishName ? `(${p.englishName})` : ''} - {p.zone}小区
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </div>

      {!selectedPerson ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
          <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto">
            <UserCheck className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">未找到匹配的服侍人员</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            请清除搜索关键词，或在上方选择对应的服侍人员。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column: Personal Profile & Ministry Bio */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 flex-wrap gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                      {selectedPerson.name}
                    </h3>
                    {selectedPerson.englishName && (
                      <span className="text-xs text-slate-400 font-medium">
                        ({selectedPerson.englishName})
                      </span>
                    )}
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                      selectedPerson.gender === 'F' ? 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {selectedPerson.gender === 'F' ? '姐妹' : '弟兄'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                      {selectedPerson.zone} 小区
                    </span>
                    {leaderOption && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-500" />
                        <span>{leaderOption.name}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Edit Personnel Button (Unlocked Admin Only) */}
                {isUnlocked && onEditPersonnel && (
                  <button
                    type="button"
                    onClick={() => onEditPersonnel(selectedPerson)}
                    className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs shrink-0"
                    title="编辑该服侍人员资料"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>编辑资料</span>
                  </button>
                )}
              </div>

              {/* 7-Level Honor Showcase Card */}
              <div className={`p-4 rounded-xl border ${honorStatus.honor.bgClass} ${honorStatus.honor.borderClass} space-y-2`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{honorStatus.honor.badge}</span>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">年度荣誉称号</div>
                      <div className={`font-black text-sm ${honorStatus.honor.textClass}`}>
                        {honorStatus.honor.title}
                      </div>
                    </div>
                  </div>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${honorStatus.honor.badgeBg}`}>
                    Lv.{honorStatus.honor.level}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {honorStatus.honor.description}
                </p>

                {/* Bible Quote */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] italic text-slate-500 dark:text-slate-400 flex items-start gap-1">
                  <BookOpen className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-500" />
                  <span>“{honorStatus.honor.quote}”</span>
                </div>

                {/* Level Up Progress */}
                {honorStatus.nextHonor && (
                  <div className="pt-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>下一称号: <strong>{honorStatus.nextHonor.title}</strong></span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">再服侍 {honorStatus.neededForNext} 次升阶</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-2 rounded-full transition-all"
                        style={{ width: `${honorStatus.progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Ministry Skill Tags */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-500" />
                  <span>服侍技能与恩赐：</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedPerson.skills || []).map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Personal Notes (without phone and birthday) */}
              {selectedPerson.notes && (
                <div className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="font-medium text-slate-600 dark:text-slate-300">备注说明: </span>
                  <span>{selectedPerson.notes}</span>
                </div>
              )}

              {/* Leave / Unavailability Section */}
              <div className="p-4 bg-rose-50/60 dark:bg-rose-950/20 rounded-xl border border-rose-200/80 dark:border-rose-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-rose-900 dark:text-rose-200">
                    <CalendarOff className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>不可服侍 / 请假记录</span>
                  </div>
                  {onSavePersonnel && (
                    <button
                      onClick={() => {
                        setLeaveDate('');
                        setLeaveReason('出差/休假');
                        setIsLeaveModalOpen(true);
                      }}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-2xs transition-colors"
                      title="无需密码，随时提交请假申请"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>申请请假</span>
                    </button>
                  )}
                </div>

                {(!selectedPerson.unavailabilities || selectedPerson.unavailabilities.length === 0) ? (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    当前暂无登记请假，全勤可安排服侍。
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {selectedPerson.unavailabilities.map((u) => (
                      <div
                        key={u.id}
                        className="p-2 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-lg flex items-center justify-between text-[11px]"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                            {u.date}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
                            {u.reason || '事假'}
                          </span>
                        </div>
                        {onSavePersonnel && (
                          <button
                            onClick={() => handleRemoveLeave(u.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                            title="取消此请假"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Total Serving Stats */}
              <div className="p-3 bg-indigo-50/50 dark:bg-slate-950/60 rounded-xl border border-indigo-100 dark:border-slate-800 text-center">
                <div className="text-xs text-slate-500 dark:text-slate-400">年度累计服侍</div>
                <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {currentYearServingCount} <span className="text-xs font-normal text-slate-500">次</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 2 Columns: Scheduled Services List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {selectedPerson.name} 的事奉日程安排
                  </h3>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full border border-indigo-200 dark:border-indigo-800">
                  共 {myAssignments.length} 场已安排
                </span>
              </div>

              {myAssignments.length === 0 ? (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <p className="text-xs">该人员当前暂无安排任何服侍场次</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myAssignments.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 space-y-2 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 dark:text-white">
                            {item.event.date}
                          </span>
                          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            ({getDayOfWeek(item.event.date)})
                          </span>
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {item.event.eventType}
                          </span>
                          {item.event.isCommunion && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                              🍷 圣餐
                            </span>
                          )}
                        </div>

                        <div className="px-3 py-1 bg-indigo-600 text-white font-bold text-xs rounded-lg shadow-2xs">
                          {item.roleName}
                        </div>
                      </div>

                      {item.event.title && (
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          讲题: {item.event.title}
                        </div>
                      )}

                      {item.prepNotes && (
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                          <span className="font-bold text-slate-800 dark:text-slate-200">预备说明: </span>
                          <span>{item.prepNotes}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Success Toast */}
      {leaveSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2">
          {leaveSuccessToast}
        </div>
      )}

      {/* Apply Leave Modal */}
      {isLeaveModalOpen && selectedPerson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CalendarOff className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  申请请假 · {selectedPerson.name}
                </h3>
              </div>
              <button
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyLeave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                  请假日期 (不可服侍日期) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                  请假事由 / 备注
                </label>
                <input
                  type="text"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="如：出差、休假、家庭活动等"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-none"
                />
              </div>

              <div className="p-2.5 bg-rose-50 dark:bg-rose-950/30 rounded-lg border border-rose-200/60 dark:border-rose-900/40 text-[11px] text-rose-800 dark:text-rose-300 leading-relaxed">
                ℹ️ 提交请假后，主日事奉智能排班与撞岗检测将自动避开此日期，防止为您排班。
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>提交请假申请</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
