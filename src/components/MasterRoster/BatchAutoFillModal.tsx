import React, { useState, useMemo } from 'react';
import { X, Sparkles, RefreshCw, CheckCircle2, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';
import { Personnel, ServiceEvent, ZoneOption } from '../../types/roster';
import { ALL_ROLES } from '../../data/initialData';
import { evaluateCandidateForRole, normalizeDate } from '../../utils/conflictDetector';

interface BatchAutoFillModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: ServiceEvent[];
  personnelList: Personnel[];
  zones: ZoneOption[];
  onApplyFill: (updatedEvents: ServiceEvent[]) => void;
}

export const BatchAutoFillModal: React.FC<BatchAutoFillModalProps> = ({
  isOpen,
  onClose,
  events,
  personnelList,
  zones,
  onApplyFill,
}) => {
  const [targetMonth, setTargetMonth] = useState<string>('all');
  const [fillEmptyOnly, setFillEmptyOnly] = useState<boolean>(true);
  const [preferFairDistribution, setPreferFairDistribution] = useState<boolean>(true);
  const [includeZones, setIncludeZones] = useState<boolean>(true);
  const [proposedEvents, setProposedEvents] = useState<ServiceEvent[]>([]);
  const [isGenerated, setIsGenerated] = useState<boolean>(false);
  const [fillSummary, setFillSummary] = useState<{ filledCount: number; keptEmptyCount: number }>({ filledCount: 0, keptEmptyCount: 0 });

  // Available months
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    (events || []).forEach((e) => {
      const ym = normalizeDate(e.date).slice(0, 7);
      if (ym) months.add(ym);
    });
    return Array.from(months).sort();
  }, [events]);

  // Run Smart Auto-Fill Algorithm
  const handleGenerate = () => {
    // Clone events deeply
    const clonedEvents: ServiceEvent[] = JSON.parse(JSON.stringify(events));

    // Filter target events to fill
    const targetEventIndices = clonedEvents
      .map((e, index) => ({ event: e, index }))
      .filter(({ event }) => targetMonth === 'all' || normalizeDate(event.date).startsWith(targetMonth));

    // Calculate initial workload counts for each active person across all existing events
    const runningWorkload = new Map<string, number>();
    (personnelList || []).forEach((p) => p && runningWorkload.set(p.id, 0));

    clonedEvents.forEach((evt) => {
      if (!evt) return;
      Object.values(evt.assignments || {}).forEach((assign) => {
        if (assign && assign.type === 'person' && assign.id) {
          runningWorkload.set(
            assign.id,
            (runningWorkload.get(assign.id) || 0) + 1
          );
        }
      });
    });

    let zoneIndex = 0;
    const validZones = (zones && zones.length > 0) ? zones : [{ id: 'P1', name: 'P1' }];
    let filledCount = 0;
    let keptEmptyCount = 0;

    targetEventIndices.forEach(({ event }) => {
      if (!event) return;
      if (!event.assignments) event.assignments = {};

      ALL_ROLES.forEach((role) => {
        // Rule 1: 讲员不安排 (Speaker is never auto-filled, left for manual pastor/elder assignment)
        if (role.id === 'speaker') {
          return;
        }

        const currentAssign = event.assignments[role.id];

        // If slot is already assigned and user only wants to fill empty, skip
        if (fillEmptyOnly && currentAssign && currentAssign.name) {
          return;
        }

        if (!role) return;

        // Zone-based assignment for Cleaning
        if (role?.supportZone && includeZones) {
          const assignedZone = validZones[zoneIndex % validZones.length];
          zoneIndex++;
          event.assignments[role.id] = {
            type: 'zone',
            id: assignedZone.id,
            name: assignedZone.name,
            assignedAt: new Date().toISOString(),
          };
          filledCount++;
          return;
        }

        // Find candidate for person-based role
        const activeCandidates = (personnelList || []).filter((p) => p && p.active);

        // Identify who is ALREADY assigned to ANY role on this same event or day
        const alreadyAssignedOnSameDay = new Set<string>();
        Object.entries(event.assignments || {}).forEach(([rId, a]) => {
          if (rId !== role.id && a && a.type === 'person' && a.id) {
            alreadyAssignedOnSameDay.add(a.id);
          }
        });

        const normCurrentDate = normalizeDate(event.date);
        clonedEvents.forEach((otherEvt) => {
          if (otherEvt && normalizeDate(otherEvt.date) === normCurrentDate) {
            Object.values(otherEvt.assignments || {}).forEach((a) => {
              if (a && a.type === 'person' && a.id) {
                alreadyAssignedOnSameDay.add(a.id);
              }
            });
          }
        });

        const evaluated = activeCandidates.map((p) => {
          const evalResult = evaluateCandidateForRole(p, role.id, event, clonedEvents);
          const isDoubleBookedSameDay = alreadyAssignedOnSameDay.has(p.id);
          const count = runningWorkload.get(p.id) || 0;
          return {
            person: p,
            ...evalResult,
            isDoubleBookedSameDay,
            workloadCount: count,
          };
        });

        // Strict Rule:
        // 1. MUST match skills (hasSkill)
        // 2. MUST be available (isAvailable)
        // 3. MUST NOT have collision / double booking (no double booking on same day)
        const qualified = evaluated.filter(
          (c) => c.hasSkill && c.isAvailable && !c.isDoubleBookedSameDay && !c.hasDoubleBooking
        );

        if (qualified.length > 0) {
          // Sort qualified candidates:
          // 1. Lowest workload count (prioritize 0 or fewest assignments first)
          // 2. Not consecutive high
          qualified.sort((a, b) => {
            if (preferFairDistribution && a.workloadCount !== b.workloadCount) {
              return a.workloadCount - b.workloadCount; // Ascending
            }
            if (a.isConsecutiveHigh !== b.isConsecutiveHigh) {
              return a.isConsecutiveHigh ? 1 : -1;
            }
            return 0;
          });

          const bestPick = qualified[0];
          event.assignments[role.id] = {
            type: 'person',
            id: bestPick.person.id,
            name: bestPick.person.name,
            assignedAt: new Date().toISOString(),
          };
          runningWorkload.set(
            bestPick.person.id,
            (runningWorkload.get(bestPick.person.id) || 0) + 1
          );
          filledCount++;
        } else {
          // If no collision-free qualified person exists, STRICTLY KEEP SLOT EMPTY
          if (!fillEmptyOnly || !event.assignments[role.id]) {
            delete event.assignments[role.id];
            keptEmptyCount++;
          }
        }
      });
    });

    setProposedEvents(clonedEvents);
    setFillSummary({ filledCount, keptEmptyCount });
    setIsGenerated(true);
  };

  const handleApply = () => {
    if (proposedEvents.length > 0) {
      onApplyFill(proposedEvents);
      onClose();
    }
  };

  if (!isOpen) return null;

  // Compute fill statistics
  const totalEmptySlots = events
    .filter((e) => targetMonth === 'all' || normalizeDate(e.date).startsWith(targetMonth))
    .reduce((total, e) => {
      const emptyInEvent = ALL_ROLES.filter((r) => r.id !== 'speaker' && !e.assignments[r.id]).length;
      return total + emptyInEvent;
    }, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
              <Sparkles className="w-5 h-5 text-indigo-100" />
            </div>
            <div>
              <h2 className="font-bold text-base text-white">
                智能服侍排班自动填补推荐
              </h2>
              <p className="text-xs text-slate-400">
                优先匹配符合技能标签人员；若有撞岗或无可用人员，该岗位严格保留空位
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 text-xs">
          
          {/* Rules Configuration */}
          <div className="p-4 bg-slate-800/60 rounded-xl border border-slate-700 space-y-3">
            <div className="font-semibold text-slate-200 text-xs flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span>排班防撞与自动调度规则：</span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 mb-1">目标月份：</label>
                <select
                  value={targetMonth}
                  onChange={(e) => {
                    setTargetMonth(e.target.value);
                    setIsGenerated(false);
                  }}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg font-medium text-indigo-400 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">全部日程 (All)</option>
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {m.replace('-', '年')}月
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center">
                <div className="text-xs text-slate-400">
                  当前目标周期内待填补空位：
                  <span className="font-bold text-indigo-400 text-sm ml-1">{totalEmptySlots} 个</span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-700 grid grid-cols-1 gap-2 text-slate-300">
              <div className="flex items-center gap-2 text-[11px] text-indigo-300 font-medium">
                <span>🛡️ 技能优先：严格根据服侍人员已登记的技能标签匹配对应岗位。</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-emerald-300 font-medium">
                <span>🚫 撞岗保留空：如遇同日撞岗、请假冲突或无匹配人员，该岗位**保留空白**，防止硬塞。</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-amber-300 font-medium">
                <span>⚖️ 均等关怀：优先安排本月服侍次数为 0 或较少的服侍人员。</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
                <span>👑 讲员独立：讲员岗位保持独立空白，不进行随机算法填补。</span>
              </div>

              <div className="pt-2 border-t border-slate-700/60 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fillEmptyOnly}
                    onChange={(e) => {
                      setFillEmptyOnly(e.target.checked);
                      setIsGenerated(false);
                    }}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-600"
                  />
                  <span>仅填补空白单元格 (保留已有排班)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeZones}
                    onChange={(e) => {
                      setIncludeZones(e.target.checked);
                      setIsGenerated(false);
                    }}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-600"
                  />
                  <span>自动轮转小区 (清洁服侍)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Action to Generate Preview */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isGenerated ? '重新智能计算排班' : '开始智能排班计算'}</span>
            </button>

            {isGenerated && (
              <div className="text-right">
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>已成功填补 {fillSummary.filledCount} 个岗位</span>
                </span>
                {fillSummary.keptEmptyCount > 0 && (
                  <span className="text-[11px] text-amber-400">
                    （{fillSummary.keptEmptyCount} 个撞岗/无资质岗位已安全保留空白）
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Preview Panel */}
          {isGenerated && (
            <div className="border border-slate-700 rounded-xl overflow-hidden">
              <div className="p-2.5 bg-slate-800 font-semibold text-slate-200 flex items-center justify-between">
                <span>排班预览：</span>
                <span className="text-[11px] text-slate-400">共计算 {proposedEvents.length} 场聚会</span>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-800 p-2 text-xs">
                {proposedEvents
                  .filter((e) => targetMonth === 'all' || normalizeDate(e.date).startsWith(targetMonth))
                  .slice(0, 4)
                  .map((evt) => (
                    <div key={evt.id} className="py-2 space-y-1">
                      <div className="flex items-center gap-2 font-bold text-white">
                        <span>{evt.date} ({evt.eventType})</span>
                        {evt.isCommunion && <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-800">圣餐</span>}
                        {evt.title && <span className="font-normal text-slate-400">- {evt.title}</span>}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] text-slate-300">
                        <div>主席: <span className="font-semibold text-indigo-400">{evt.assignments.chairman?.name || '-'}</span></div>
                        <div>领诗: <span className="font-semibold text-teal-400">{evt.assignments.worship_leader_1?.name || evt.assignments.worship_leader?.name || '-'}</span></div>
                        <div>鼓手: <span className="font-semibold text-teal-400">{evt.assignments.band_drum?.name || '-'}</span></div>
                        <div>音响: <span className="font-semibold text-cyan-400">{evt.assignments.pa_lighting_1?.name || evt.assignments.pa_lighting?.name || '-'}</span></div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!isGenerated}
            className={`px-5 py-2 text-xs font-bold rounded-lg shadow-xs transition-colors ${
              isGenerated
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            确认应用排班结果
          </button>
        </div>

      </div>
    </div>
  );
};
