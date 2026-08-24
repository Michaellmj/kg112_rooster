import { ConflictItem, Personnel, ServiceEvent } from '../types/roster';
import { ALL_ROLES } from '../data/initialData';

// Normalize date format for comparison (YYYY-MM-DD or YYYY/MM/DD -> YYYY-MM-DD)
export function normalizeDate(dateStr: string): string {
  if (!dateStr) return '';
  return dateStr.replace(/\//g, '-').trim();
}

/**
 * Get day of week in Chinese (e.g. 周日, 周五, 周六)
 */
export function getDayOfWeek(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr.replace(/\//g, '-'));
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const idx = d.getDay();
    return isNaN(idx) ? '' : days[idx];
  } catch (e) {
    return '';
  }
}

/**
 * Check whether an event is a Prayer Meeting (祷告会 / 守望祷告会)
 */
export function isPrayerMeeting(event: ServiceEvent): boolean {
  if (!event) return false;
  const t = (event.title || '').toLowerCase();
  const type = (event.eventType || '').toLowerCase();
  const reason = (event.highlightReason || '').toLowerCase();
  return type.includes('祷告') || t.includes('祷告') || reason.includes('祷告') || event.id.includes('prayer');
}

/**
 * Get all personnel on leave for a given date
 */
export function getLeavesForDate(dateStr: string, personnelList: Personnel[] = []): { person: Personnel; reason: string }[] {
  const normTarget = normalizeDate(dateStr);
  if (!normTarget) return [];

  const leaves: { person: Personnel; reason: string }[] = [];
  (personnelList || []).forEach((p) => {
    if (!p || !p.unavailabilities) return;
    const matched = p.unavailabilities.find((u) => normalizeDate(u.date) === normTarget);
    if (matched) {
      leaves.push({ person: p, reason: matched.reason || '请假' });
    }
  });
  return leaves;
}

/**
 * Sort service events:
 * 1. Events grouped by month (YYYY-MM)
 * 2. Regular Sunday services sorted chronologically
 * 3. Prayer meetings (星期五祷告会/守望祷告会) placed at the very end of their month
 */
export function sortServiceEvents(events: ServiceEvent[]): ServiceEvent[] {
  return [...(events || [])].sort((a, b) => {
    if (!a || !b) return 0;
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

    const dateCmp = dateA.localeCompare(dateB);
    if (dateCmp !== 0) {
      return dateCmp;
    }
    return (a.startTime || a.time || '').localeCompare(b.startTime || b.time || '');
  });
}

/**
 * Compute monthly serving counts and role breakdown for each person in a specific month or all events
 */
export function getPersonMonthlyServiceBreakdown(
  personId: string,
  targetMonth: string,
  events: ServiceEvent[] = []
): {
  count: number;
  rolesMap: Record<string, number>;
  breakdownSummary: string;
} {
  let count = 0;
  const rolesMap: Record<string, number> = {};
  const roleNameLookup = new Map<string, string>();
  ALL_ROLES.forEach((r) => roleNameLookup.set(r.id, r.name));

  (events || []).forEach((evt) => {
    if (!evt) return;
    const evtMonth = normalizeDate(evt.date).slice(0, 7);
    if (targetMonth !== 'all' && evtMonth !== targetMonth) return;

    Object.entries(evt.assignments || {}).forEach(([rId, assign]) => {
      if (assign && assign.type === 'person' && assign.id === personId) {
        count++;
        const rName = roleNameLookup.get(rId) || rId;
        rolesMap[rName] = (rolesMap[rName] || 0) + 1;
      }
    });
  });

  const breakdownSummary = Object.entries(rolesMap)
    .map(([rName, c]) => `${rName} x${c}`)
    .join(', ');

  return {
    count,
    rolesMap,
    breakdownSummary: breakdownSummary || '暂无排班',
  };
}

export function detectAllConflicts(
  events: ServiceEvent[] = [],
  personnelList: Personnel[] = []
): {
  conflictMap: Record<string, Record<string, ConflictItem[]>>;
  allConflicts: ConflictItem[];
  criticalCount: number;
  warningCount: number;
} {
  const conflictMap: Record<string, Record<string, ConflictItem[]>> = {};
  const allConflicts: ConflictItem[] = [];

  const personnelMap = new Map<string, Personnel>();
  (personnelList || []).forEach((p) => {
    if (p && p.id) {
      personnelMap.set(p.id, {
        ...p,
        skills: Array.isArray(p.skills) ? p.skills : [],
        unavailabilities: Array.isArray(p.unavailabilities) ? p.unavailabilities : [],
      });
    }
  });

  const roleMap = new Map<string, string>();
  ALL_ROLES.forEach((r) => roleMap.set(r.id, r.name));

  (events || []).forEach((evt) => {
    if (!evt || !evt.id) return;
    conflictMap[evt.id] = {};
    ALL_ROLES.forEach((r) => {
      conflictMap[evt.id][r.id] = [];
    });
  });

  // 1. Same-Day Double Booking Detection per Event
  (events || []).forEach((evt) => {
    if (!evt || !evt.id || !conflictMap[evt.id]) return;
    const personRolesMap = new Map<string, string[]>();

    Object.entries(evt.assignments || {}).forEach(([roleId, assignment]) => {
      if (assignment && assignment.type === 'person' && assignment.id) {
        const pId = assignment.id;
        const currentList = personRolesMap.get(pId) || [];
        currentList.push(roleId);
        personRolesMap.set(pId, currentList);
      }
    });

    personRolesMap.forEach((roleIds, pId) => {
      if (roleIds.length > 1) {
        const person = personnelMap.get(pId);
        const pName = person ? person.name : '服侍人员';
        const roleNames = roleIds.map((rId) => roleMap.get(rId) || rId).join('、');

        roleIds.forEach((rId) => {
          const item: ConflictItem = {
            id: `conflict_double_${evt.id}_${pId}_${rId}`,
            type: 'DOUBLE_BOOKING',
            severity: 'critical',
            eventId: evt.id,
            eventDate: evt.date,
            eventTitle: evt.title || evt.eventType,
            roleId: rId,
            roleName: roleMap.get(rId) || rId,
            personnelId: pId,
            personnelName: pName,
            message: `同日多岗位冲突：同时被分配到【${roleNames}】`,
            details: `在同一场聚会中被安排了 ${roleIds.length} 个岗位，请调整为单人专岗或指定其他服侍人员。`,
            suggestion: '点击重新选择其他人选，或解除其中一个岗位分配。',
          };
          if (!conflictMap[evt.id][rId]) {
            conflictMap[evt.id][rId] = [];
          }
          conflictMap[evt.id][rId].push(item);
          allConflicts.push(item);
        });
      }
    });
  });

  // 2. Unavailability (Leave) Checks
  (events || []).forEach((evt) => {
    if (!evt || !evt.id || !conflictMap[evt.id]) return;
    const normalizedEvtDate = normalizeDate(evt.date);

    Object.entries(evt.assignments || {}).forEach(([roleId, assignment]) => {
      if (!assignment || assignment.type !== 'person' || !assignment.id) return;

      const person = personnelMap.get(assignment.id);
      if (!person) return;

      const roleName = roleMap.get(roleId) || roleId;
      const unavailabilities = Array.isArray(person.unavailabilities) ? person.unavailabilities : [];

      // Unavailability (Leave) Check
      const matchingUnavail = unavailabilities.find(
        (u) => normalizeDate(u.date) === normalizedEvtDate
      );
      if (matchingUnavail) {
        const item: ConflictItem = {
          id: `conflict_unavail_${evt.id}_${person.id}_${roleId}`,
          type: 'UNAVAILABLE',
          severity: 'critical',
          eventId: evt.id,
          eventDate: evt.date,
          eventTitle: evt.title || evt.eventType,
          roleId,
          roleName,
          personnelId: person.id,
          personnelName: person.name,
          message: `请假冲突：${person.name} 于当天登记了不可服侍（${matchingUnavail.reason || '个人请假'}）`,
          details: `服侍人员 ${person.name} 在 ${matchingUnavail.date} 提交了请假记录【${matchingUnavail.reason}】，目前无法排班。`,
          suggestion: '请更换为其他可服侍人员，或在人员档案中核实请假信息。',
        };
        if (!conflictMap[evt.id][roleId]) {
          conflictMap[evt.id][roleId] = [];
        }
        conflictMap[evt.id][roleId].push(item);
        allConflicts.push(item);
      }
    });
  });

  // 3. Consecutive Overload Check (>3 consecutive weeks in the same month)
  const sortedEvents = [...events].sort((a, b) =>
    normalizeDate(a.date).localeCompare(normalizeDate(b.date))
  );

  const personEventDates = new Map<string, { eventId: string; date: string; roleId: string }[]>();

  sortedEvents.forEach((evt) => {
    if (!evt || !evt.id) return;
    Object.entries(evt.assignments || {}).forEach(([roleId, assignment]) => {
      if (assignment && assignment.type === 'person' && assignment.id) {
        const list = personEventDates.get(assignment.id) || [];
        list.push({ eventId: evt.id, date: evt.date, roleId });
        personEventDates.set(assignment.id, list);
      }
    });
  });

  personEventDates.forEach((servedList, pId) => {
    if (servedList.length >= 4) {
      for (let i = 3; i < servedList.length; i++) {
        const target = servedList[i];
        const person = personnelMap.get(pId);
        const pName = person ? person.name : '服侍人员';

        const item: ConflictItem = {
          id: `conflict_overload_${target.eventId}_${pId}_${target.roleId}`,
          type: 'CONSECUTIVE_OVERLOAD',
          severity: 'warning',
          eventId: target.eventId,
          eventDate: target.date,
          eventTitle: '周度服侍',
          roleId: target.roleId,
          roleName: roleMap.get(target.roleId) || target.roleId,
          personnelId: pId,
          personnelName: pName,
          message: `连续服侍提醒：${pName} 已连续服侍 ${i + 1} 场聚会`,
          details: `${pName} 近期排班较为密集，建议适当安排轮换以保障身心安息。`,
          suggestion: '可考虑安排轮换休息。',
        };

        if (conflictMap[target.eventId] && conflictMap[target.eventId][target.roleId]) {
          const already = conflictMap[target.eventId][target.roleId].some(
            (c) => c.type === 'CONSECUTIVE_OVERLOAD' && c.personnelId === pId
          );
          if (!already) {
            conflictMap[target.eventId][target.roleId].push(item);
            allConflicts.push(item);
          }
        }
      }
    }
  });

  const criticalCount = allConflicts.filter((c) => c.severity === 'critical').length;
  const warningCount = allConflicts.filter((c) => c.severity === 'warning').length;

  return {
    conflictMap,
    allConflicts,
    criticalCount,
    warningCount,
  };
}

export function evaluateCandidateForRole(
  person: Personnel,
  roleId: string,
  event: ServiceEvent,
  allEvents: ServiceEvent[],
  monthlyWorkloadMap?: Map<string, number>
): {
  isRecommended: boolean;
  hasSkill: boolean;
  isUnavailable: boolean;
  isAvailable: boolean;
  isDoubleBookedToday: boolean;
  hasDoubleBooking: boolean;
  isOverloaded: boolean;
  conflictReason?: string;
  monthlyServiceCount: number;
  monthlyCount: number;
  rolesBreakdownStr: string;
} {
  const normalizedEvtDate = normalizeDate(event.date);
  const targetMonth = normalizedEvtDate.substring(0, 7);

  // 1. Check Unavailability
  const unavailabilities = Array.isArray(person.unavailabilities) ? person.unavailabilities : [];
  const unavailableMatch = unavailabilities.find(
    (u) => normalizeDate(u.date) === normalizedEvtDate
  );
  const isUnavailable = !!unavailableMatch;

  // 2. Check Double Booking
  let isDoubleBookedToday = false;
  let doubleBookedRoleName = '';
  const currentAssigns = event.assignments || {};
  Object.entries(currentAssigns).forEach(([rId, assign]) => {
    if (rId !== roleId && assign && assign.type === 'person' && assign.id === person.id) {
      isDoubleBookedToday = true;
      const foundRole = ALL_ROLES.find((r) => r.id === rId);
      doubleBookedRoleName = foundRole ? foundRole.name : rId;
    }
  });

  // 3. Monthly Workload
  let monthlyServiceCount = 0;
  if (monthlyWorkloadMap && monthlyWorkloadMap.has(person.id)) {
    monthlyServiceCount = monthlyWorkloadMap.get(person.id) || 0;
  } else {
    allEvents.forEach((e) => {
      if (normalizeDate(e.date).startsWith(targetMonth)) {
        Object.values(e.assignments || {}).forEach((a) => {
          if (a && a.type === 'person' && a.id === person.id) {
            monthlyServiceCount++;
          }
        });
      }
    });
  }

  const isOverloaded = monthlyServiceCount >= 4;

  let conflictReason: string | undefined = undefined;
  if (isUnavailable) {
    conflictReason = `不可服侍 (${unavailableMatch?.reason || '已请假'})`;
  } else if (isDoubleBookedToday) {
    conflictReason = `同日已安排【${doubleBookedRoleName}】`;
  } else if (isOverloaded) {
    conflictReason = `本月已服侍 ${monthlyServiceCount} 次`;
  }

  const isRecommended = !isUnavailable && !isDoubleBookedToday;

  return {
    isRecommended,
    hasSkill: true,
    isUnavailable,
    isAvailable: !isUnavailable,
    isDoubleBookedToday,
    hasDoubleBooking: isDoubleBookedToday,
    isOverloaded,
    conflictReason,
    monthlyServiceCount,
    monthlyCount: monthlyServiceCount,
    rolesBreakdownStr: '',
  };
}
