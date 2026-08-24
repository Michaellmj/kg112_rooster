import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Plus, 
  AlertTriangle, 
  Check, 
  Search, 
  X, 
  ChevronDown
} from 'lucide-react';
import { AssignmentValue, ConflictItem, Personnel, Role, ServiceEvent, ZoneOption } from '../../types/roster';
import { ALL_ROLES } from '../../data/initialData';
import { evaluateCandidateForRole, normalizeDate } from '../../utils/conflictDetector';

interface RosterCellProps {
  role?: Role | null;
  event: ServiceEvent;
  assignment: AssignmentValue | null;
  conflicts: ConflictItem[];
  personnelList: Personnel[];
  zones: ZoneOption[];
  allEvents: ServiceEvent[];
  onUpdate: (value: AssignmentValue | null) => void;
  onFocusConflicts?: () => void;
  isFocused?: boolean;
  monthlyWorkloadMap?: Map<string, number>;
  compact?: boolean;
  label?: string;
  dropdownBg?: string;
  textColor?: string;
  isUnlocked?: boolean;
  onRequireAuth?: (action: () => void, description?: string) => void;
}

export const RosterCell: React.FC<RosterCellProps> = ({
  role,
  event,
  assignment,
  conflicts = [],
  personnelList,
  zones,
  allEvents,
  onUpdate,
  onFocusConflicts,
  isFocused = false,
  compact = false,
  label,
  dropdownBg,
  textColor,
  isUnlocked = true,
  onRequireAuth,
}) => {
  const safeRole: Role = useMemo(() => {
    return role || {
      id: 'unknown_role',
      name: label || '服侍岗位',
      groupId: 'group_general',
      supportZone: false,
    };
  }, [role, label]);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const cellRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        cellRef.current &&
        !cellRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const [markDoorKeeper, setMarkDoorKeeper] = useState(false);
  const [markMusicDirector, setMarkMusicDirector] = useState(false);

  const handleToggleDoorKeeper = (checked: boolean) => {
    setMarkDoorKeeper(checked);
    if (assignment) {
      const cleanName = (assignment.name || '').replace(/[*＊]/g, '').trim();
      onUpdate({
        ...assignment,
        name: cleanName,
        isDoorKeeper: checked,
        assignedAt: new Date().toISOString(),
      });
    }
  };

  const handleToggleMusicDirector = (checked: boolean) => {
    setMarkMusicDirector(checked);
    if (assignment) {
      const cleanName = (assignment.name || '').replace(/[*＊]/g, '').trim();
      onUpdate({
        ...assignment,
        name: cleanName,
        isMusicDirector: checked,
        assignedAt: new Date().toISOString(),
      });
    }
  };

  const isUsherLeaderRole = safeRole.id === 'usher_leader';

  const criticalConflict = useMemo(() => {
    return (conflicts || []).find((c) => c.severity === 'critical') || null;
  }, [conflicts]);

  const handleOpenPopover = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isUnlocked) {
      return;
    }
    doOpenPopover();
  };

  const doOpenPopover = () => {
    if (cellRef.current) {
      const rect = cellRef.current.getBoundingClientRect();
      const popoverWidth = 340;
      const popoverHeight = 440;

      let left = rect.left;
      if (left + popoverWidth > window.innerWidth - 16) {
        left = window.innerWidth - popoverWidth - 16;
      }
      if (left < 16) {
        left = 16;
      }

      let top = rect.bottom + 6;
      if (top + popoverHeight > window.innerHeight - 16) {
        top = Math.max(16, rect.top - popoverHeight - 6);
      }

      setPopoverPosition({ top, left });
    }

    if (assignment) {
      setMarkDoorKeeper(assignment.isDoorKeeper === true);
      setMarkMusicDirector(assignment.isMusicDirector === true);
    } else {
      setMarkDoorKeeper(false);
      setMarkMusicDirector(false);
    }

    setIsOpen(true);
  };

  const filteredCandidates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return (personnelList || [])
      .filter((p) => p && p.active && p.id)
      .map((person) => {
        const evaluation = evaluateCandidateForRole(
          person,
          safeRole.id,
          event,
          allEvents
        );
        return { person, evaluation };
      })
      .filter(({ person }) => {
        if (!term) return true;
        const matchName = (person.name || '').toLowerCase().includes(term);
        const matchEn = (person.englishName || '').toLowerCase().includes(term);
        const matchZone = (person.zone || '').toLowerCase().includes(term);
        const matchSkill = (person.skills || []).some((s) => (s || '').toLowerCase().includes(term));
        return matchName || matchEn || matchZone || matchSkill;
      })
      .sort((a, b) => {
        if (!a.evaluation.isUnavailable && b.evaluation.isUnavailable) return -1;
        if (a.evaluation.isUnavailable && !b.evaluation.isUnavailable) return 1;
        if (!a.evaluation.isDoubleBookedToday && b.evaluation.isDoubleBookedToday) return -1;
        if (a.evaluation.isDoubleBookedToday && !b.evaluation.isDoubleBookedToday) return 1;
        return a.person.name.localeCompare(b.person.name, 'zh-CN');
      });
  }, [personnelList, safeRole.id, event, allEvents, searchTerm]);

  const filteredZones = useMemo(() => {
    if (!safeRole.supportZone) return [];
    const term = searchTerm.trim().toLowerCase();
    return (zones || []).filter((z) => {
      if (!term) return true;
      return (z.name || '').toLowerCase().includes(term);
    });
  }, [zones, safeRole.supportZone, searchTerm]);

  const handleSelectPerson = (person: Personnel) => {
    const cleanName = (person.name || '').replace(/[*＊]/g, '').trim();
    onUpdate({
      type: 'person',
      id: person.id,
      name: cleanName,
      isDoorKeeper: markDoorKeeper,
      isMusicDirector: markMusicDirector,
      isUsherLeader: false,
      assignedAt: new Date().toISOString(),
    });
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleSelectZone = (zoneName: string) => {
    const cleanName = (zoneName || '').replace(/[*＊]/g, '').trim();
    onUpdate({
      type: 'zone',
      id: cleanName,
      name: cleanName,
      isDoorKeeper: false,
      isMusicDirector: false,
      isUsherLeader: false,
      assignedAt: new Date().toISOString(),
    });
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    const cleanName = customInput.trim().replace(/[*＊]/g, '').trim();
    onUpdate({
      type: 'custom',
      id: `custom_${Date.now()}`,
      name: cleanName,
      isDoorKeeper: markDoorKeeper,
      isMusicDirector: markMusicDirector,
      isUsherLeader: false,
      assignedAt: new Date().toISOString(),
    });
    setCustomInput('');
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate(null);
  };

  const assignedPerson = useMemo(() => {
    if (assignment && assignment.type === 'person') {
      return (personnelList || []).find((p) => p && p.id === assignment.id);
    }
    return null;
  }, [assignment, personnelList]);

  const assignedPersonLeaveToday = useMemo(() => {
    if (!assignedPerson || !assignedPerson.unavailabilities || !event?.date) return null;
    const normEventDate = normalizeDate(event.date);
    return assignedPerson.unavailabilities.find((u) => normalizeDate(u.date) === normEventDate) || null;
  }, [assignedPerson, event?.date]);

  const isDoorKeeperAssigned = assignment?.isDoorKeeper === true;
  const isMusicDirectorAssigned = assignment?.isMusicDirector === true;

  const cellTooltip = useMemo(() => {
    if (!assignment) return '点击选择服侍人员';
    const cleanName = (assignment.name || '').replace(/[*＊]/g, '').trim();
    const base = `${cleanName}${assignedPerson?.zone ? ` (${assignedPerson.zone})` : ''}`;
    if (assignedPersonLeaveToday) {
      return `⚠️【请假冲突】${base} 在本聚会日期 (${event.date}) 已登记请假 [事由: ${assignedPersonLeaveToday.reason || '事假'}]，请协调更换！`;
    }
    return base;
  }, [assignment, assignedPerson, assignedPersonLeaveToday, event?.date]);

  return (
    <div className="relative group/cell w-full">
      {/* Main Trigger Box */}
      <div
        ref={cellRef}
        onClick={handleOpenPopover}
        style={textColor ? { color: textColor } : undefined}
        title={!isUnlocked ? (assignment ? cellTooltip : '') : cellTooltip}
        className={`roster-cell-trigger w-full text-xs font-medium transition-all flex items-center justify-between gap-1 ${
          !isUnlocked
            ? 'cursor-default bg-transparent border-0 shadow-none min-h-0 py-0.5 px-0.5'
            : `cursor-pointer rounded-md border min-h-[24px] px-1.5 py-0.5 ${
                isFocused ? 'ring-2 ring-indigo-500 shadow-xs' : ''
              } ${
                assignedPersonLeaveToday
                  ? 'bg-rose-100 dark:bg-rose-950/80 border-rose-500 text-rose-950 dark:text-rose-100 ring-2 ring-rose-500/80 animate-pulse'
                  : criticalConflict
                  ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200 ring-1 ring-rose-500'
                  : assignment
                  ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 shadow-2xs hover:border-indigo-400 dark:hover:border-indigo-500'
                  : 'bg-slate-50/80 dark:bg-slate-800/40 border-dashed border-slate-300 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-slate-400'
              }`
        }`}
      >
        {/* Left Content */}
        <div className="flex items-center gap-1 min-w-0 flex-1">
          {label && (
            <span className="roster-role-label text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0 select-none leading-none">
              {label}
            </span>
          )}

          {assignment ? (
            <div className="flex items-center flex-nowrap gap-1 min-w-0 flex-1 whitespace-nowrap">
              <span 
                className={`roster-person-name whitespace-nowrap font-bold tracking-tight text-[11.5px] leading-tight ${
                  assignedPersonLeaveToday ? 'line-through decoration-rose-600 text-rose-700 dark:text-rose-300' : ''
                }`}
                style={(!assignedPersonLeaveToday && textColor) ? { color: textColor } : undefined}
              >
                {(assignment.name || '').replace(/[*＊]/g, '').trim()}
              </span>

              {isDoorKeeperAssigned && (
                <span title="🔑 开门负责人：负责星期三和星期日开门及开启冷气(AC)" className="roster-badge-icon text-[11px] shrink-0">
                  🔑
                </span>
              )}

              {isMusicDirectorAssigned && (
                <span title="音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导" className="roster-badge-icon text-[11px] shrink-0 text-cyan-600 dark:text-cyan-400">
                  🎵
                </span>
              )}

              {assignment.type === 'zone' && (
                <span className="roster-badge px-1.5 py-0.2 bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 text-[9.5px] rounded font-bold shrink-0">
                  小区
                </span>
              )}
            </div>
          ) : isUnlocked ? (
            <span className="text-slate-400 dark:text-slate-500 text-[11px] flex items-center justify-center font-bold w-full py-0.5 opacity-70 group-hover/cell:opacity-100 group-hover/cell:text-indigo-600 dark:group-hover/cell:text-indigo-400 transition-all" title="点击安排同工 (+)">
              <Plus className="w-3 h-3" />
            </span>
          ) : (
            <span className="text-slate-300 dark:text-slate-600 text-xs font-mono text-center w-full select-none leading-none">-</span>
          )}
        </div>

        {/* Right Status / Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {criticalConflict && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (onFocusConflicts) onFocusConflicts();
              }}
              title={`严重拦截: ${criticalConflict.message}`}
              className="text-rose-600 dark:text-rose-400 hover:scale-110 transition-transform bg-rose-100 dark:bg-rose-950 p-0.5 rounded"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
            </button>
          )}

          {isUnlocked && assignment && (
            <button
              onClick={handleClear}
              className="opacity-0 group-hover/cell:opacity-100 p-0.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 rounded transition-opacity"
              title="清除此安排"
            >
              <X className="w-3 h-3" />
            </button>
          )}

          {isUnlocked && assignment && (
            <ChevronDown className="w-3 h-3 text-slate-400 opacity-60 group-hover/cell:opacity-100 transition-opacity" />
          )}
        </div>
      </div>

      {/* Popover Selection Menu */}
      {isOpen && (
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            top: `${popoverPosition.top}px`,
            left: `${popoverPosition.left}px`,
            zIndex: 9999,
          }}
          className="w-84 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl shadow-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        >
          {/* Header */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-xs text-slate-900 dark:text-white">
                  选择服侍人员
                </span>
                <span className="text-[10px] text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 px-2 py-0.5 rounded font-bold">
                  {safeRole.name}
                </span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="搜索服侍人员姓名、小区或技能..."
                autoFocus
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Quick Feature Toggles (开门钥匙 / 音乐总监MD) */}
            <div className="mt-2 flex flex-col gap-1 px-1 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-amber-700 dark:text-amber-300 font-semibold select-none">
                <input
                  type="checkbox"
                  checked={markDoorKeeper}
                  onChange={(e) => handleToggleDoorKeeper(e.target.checked)}
                  className="rounded border-amber-500 text-amber-500 focus:ring-amber-400 w-3.5 h-3.5"
                />
                <span>🗝️ 设为开门负责人 (显示 🔑 徽章)</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-cyan-700 dark:text-cyan-300 font-semibold select-none">
                <input
                  type="checkbox"
                  checked={markMusicDirector}
                  onChange={(e) => handleToggleMusicDirector(e.target.checked)}
                  className="rounded border-cyan-500 text-cyan-500 focus:ring-cyan-400 w-3.5 h-3.5"
                />
                <span>🎵 设为音乐总监 MD (显示 🎵 徽章)</span>
              </label>
            </div>
          </div>

          {/* Candidate List */}
          <div className="max-h-64 overflow-y-auto p-2 space-y-1.5">
            {/* Zone Options if supported */}
            {safeRole.supportZone && filteredZones.length > 0 && (
              <div className="mb-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
                <div className="px-1 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  小区轮值选项 (Zone Selection)
                </div>
                <div className="grid grid-cols-2 gap-1.5 px-0.5 mt-1">
                  {filteredZones.map((z) => (
                    <button
                      key={z.id}
                      onClick={() => handleSelectZone(z.name)}
                      className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between transition-colors ${
                        assignment?.type === 'zone' && assignment.name === z.name
                          ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 hover:border-emerald-500'
                      }`}
                    >
                      <span className="font-semibold text-xs">{z.name} 小区</span>
                      {assignment?.name === z.name && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Personnel Candidates Header */}
            <div className="px-1 py-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>服侍人员名单 (姓名/小区)</span>
              <span>状态</span>
            </div>

            {filteredCandidates.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-xs">
                未找到匹配的服侍人员
              </div>
            ) : (
              filteredCandidates.map(({ person, evaluation }) => {
                const isAssignedCurrent =
                  assignment?.type === 'person' && assignment.id === person.id;

                return (
                  <button
                    key={person.id}
                    onClick={() => handleSelectPerson(person)}
                    className={`w-full p-2 rounded-lg text-left flex items-center justify-between gap-2 transition-all border ${
                      isAssignedCurrent
                        ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-500 text-indigo-900 dark:text-white font-bold shadow-xs'
                        : evaluation.isUnavailable
                        ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/50 hover:border-rose-400 opacity-80'
                        : evaluation.isDoubleBookedToday
                        ? 'bg-amber-50/70 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50 hover:border-amber-400'
                        : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 ${
                          person.avatarColor || 'bg-indigo-600'
                        }`}
                      >
                        {person.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs truncate">{person.name}</span>
                          {person.englishName && (
                            <span className="text-[10px] text-slate-400 font-normal truncate">
                              ({person.englishName})
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium shrink-0">
                            [{person.zone}]
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {(person.skills || []).join('、') || '服侍人员'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isAssignedCurrent ? (
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      ) : evaluation.conflictReason ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                          {evaluation.conflictReason}
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Quick Custom Input */}
          <form
            onSubmit={handleCustomSubmit}
            className="p-2.5 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="添加特邀/外请人员姓名..."
              className="flex-1 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!customInput.trim()}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold shrink-0 transition-colors"
            >
              填入
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
