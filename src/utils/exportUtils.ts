import { ALL_ROLES } from '../data/initialData';
import { Personnel, ServiceEvent } from '../types/roster';

/**
 * Generate formatted text for sharing to WeChat / WhatsApp church announcements
 */
export function generateAnnouncementText(
  event: ServiceEvent,
  personnelList?: Personnel[],
  customRoleNames?: Record<string, string>
): string {
  const dateStr = event.date;
  const timeStr = event.time;
  const title = event.title || event.eventType;
  const isSpecial = event.isHighlighted ? '⭐【特别聚会】' : '✝️【崇拜事奉】';

  let text = `=========================\n`;
  text += `${isSpecial} ${title}\n`;
  text += `📅 日期：${dateStr} (${event.eventType})\n`;
  text += `⏰ 时间：${timeStr}\n`;
  if (event.isCommunion) {
    text += `🍷 圣餐主日：备有圣餐礼\n`;
  }
  if (event.scripture) text += `📜 经文：${event.scripture}\n`;
  text += `=========================\n\n`;

  text += `【主日事奉人员名册】\n`;
  text += `🎙️ 讲员(翻译)：${event.assignments.speaker?.name || '待定'}`;
  if (event.assignments.translator?.name && event.assignments.translator?.name !== '-') {
    text += ` (翻译: ${event.assignments.translator.name})`;
  }
  text += `\n`;

  text += `🕊️ 主席：${event.assignments.chairman?.name || '待定'}\n`;

  const worshipLeaders = [
    event.assignments.worship_leader_1?.name || event.assignments.worship_leader?.name,
    event.assignments.worship_leader_2?.name,
    event.assignments.worship_leader_3?.name,
    event.assignments.worship_leader_4?.name,
    event.assignments.worship_leader_5?.name,
  ].filter(Boolean).join('、');
  text += `🎵 领诗：${worshipLeaders || '待定'}\n`;

  const vocals = [
    event.assignments.vocal_1?.name || event.assignments.vocal?.name,
    event.assignments.vocal_2?.name,
    event.assignments.vocal_3?.name,
  ].filter(Boolean).join('、');
  if (vocals) {
    text += `🎶 伴唱：${vocals}\n`;
  }

  const bandList = [
    event.assignments.band_drum?.name ? `鼓手: ${event.assignments.band_drum.name}` : null,
    event.assignments.band_bass?.name ? `贝斯: ${event.assignments.band_bass.name}` : null,
    event.assignments.band_guitar?.name ? `吉他: ${event.assignments.band_guitar.name}` : null,
  ].filter(Boolean).join(' | ');
  if (bandList) {
    text += `🎸 乐团：${bandList}\n`;
  }

  const keyboardList = [
    event.assignments.keyboard_piano?.name ? `钢琴: ${event.assignments.keyboard_piano.name}` : null,
    event.assignments.keyboard_synth?.name ? `Keyboard: ${event.assignments.keyboard_synth.name}` : null,
  ].filter(Boolean).join(' | ');
  if (keyboardList) {
    text += `🎹 钢琴/Keyboard：${keyboardList}\n`;
  }

  // Media & PA
  const paList = [
    event.assignments.pa_lighting_1?.name,
    event.assignments.pa_lighting_2?.name,
  ].filter(Boolean).join('、');
  if (paList) {
    text += `🎛️ PA/灯光：${paList}\n`;
  }

  const mediaList = [
    event.assignments.projection?.name ? `投影片: ${event.assignments.projection.name}` : null,
    event.assignments.virtual_audio?.name ? `音频/导播: ${event.assignments.virtual_audio.name}` : null,
    event.assignments.camera_1?.name ? `Cam 1: ${event.assignments.camera_1.name}` : null,
    event.assignments.camera_2?.name ? `Cam 2: ${event.assignments.camera_2.name}` : null,
  ].filter(Boolean).join(' | ');
  if (mediaList) {
    text += `💻 媒体团队：${mediaList}\n`;
  }

  // Check-in & Ushers
  const ushers = [
    event.assignments.checkin_1?.name ? `签到: ${event.assignments.checkin_1.name}` : null,
    event.assignments.checkin_2?.name ? `签到: ${event.assignments.checkin_2.name}` : null,
    event.assignments.usher_1?.name ? `招待: ${event.assignments.usher_1.name}` : null,
    event.assignments.usher_2?.name ? `招待: ${event.assignments.usher_2.name}` : null,
    event.assignments.usher_3?.name ? `招待: ${event.assignments.usher_3.name}` : null,
    event.assignments.usher_4?.name ? `招待: ${event.assignments.usher_4.name}` : null,
  ].filter(Boolean).join(' | ');
  if (ushers) {
    text += `🤝 招待签到：${ushers}\n`;
  }

  // Cleaning & Outreach
  const cleanZone = event.assignments.cleaning_zone_1?.name || event.assignments.cleaning_zone_1?.id;
  if (cleanZone) {
    text += `🧹 清洁轮值：${cleanZone} 小区\n`;
  }

  const outreachZone = event.assignments.outreach_zone_1?.name || event.assignments.outreach_zone_1?.id;
  if (outreachZone) {
    text += `🏥 荣美安老院事奉：${outreachZone} 小区\n`;
  }

  text += `\n=========================\n`;
  text += `🙏 请各位服侍人员提前15分钟到场预备心，同心合意服事主！`;
  return text;
}

/**
 * Generate Google Calendar Link
 */
export function generateGoogleCalendarLink(
  event: ServiceEvent,
  roleName: string,
  personName: string
): string {
  const d = new Date(event.date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  let timeStart = '090000';
  let timeEnd = '123000';
  if (event.time.includes('7:30pm') || event.time.includes('19:30')) {
    timeStart = '191500';
    timeEnd = '213000';
  } else if (event.time.includes('7:00pm') || event.time.includes('19:00')) {
    timeStart = '184500';
    timeEnd = '213000';
  }

  const startIso = `${year}${month}${day}T${timeStart}`;
  const endIso = `${year}${month}${day}T${timeEnd}`;

  const title = encodeURIComponent(`【主日事奉】${event.title || event.eventType} - ${roleName}`);
  const details = encodeURIComponent(
    `服侍岗位：${roleName} (${personName})\n聚会类型：${event.eventType}\n讲题主题：${event.theme || '无'}\n注意事项：${event.notes || '请准时到场'}`
  );
  const location = encodeURIComponent('教会大堂 Main Sanctuary');

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
}

/**
 * Export Master Roster to CSV
 */
export function exportRosterToCSV(
  events: ServiceEvent[],
  customRoleNames?: Record<string, string>
): void {
  const headers = [
    '日期',
    '时间',
    '聚会类型',
    '主题/名称',
    '圣餐主日',
    ...ALL_ROLES.map((r) => customRoleNames?.[r.id] || r.name),
    '注意事项',
  ];

  const rows = events.map((evt) => {
    return [
      `"${evt.date}"`,
      `"${evt.time}"`,
      `"${evt.eventType}"`,
      `"${(evt.title || '').replace(/"/g, '""')}"`,
      `"${evt.isCommunion ? '是' : '否'}"`,
      ...ALL_ROLES.map((r) => {
        const val = evt.assignments[r.id];
        return `"${val?.name || ''}"`;
      }),
      `"${(evt.notes || '').replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `主日事奉排班表_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export All Personnel Roster to CSV
 */
export function exportPersonnelToCSV(personnelList: Personnel[], zones: any[] = []): void {
  const headers = [
    '姓名',
    '英文名',
    '性别',
    '所属小区',
    '胜任技能与岗位',
    '状态',
    '请假记录',
    '备注',
  ];

  const rows = personnelList.map((p) => {
    const genderStr = p.gender === 'F' ? '姐妹' : '弟兄';
    const zoneObj = zones?.find((z) => z.id === p.zone);
    const zoneName = zoneObj ? `${zoneObj.name}${zoneObj.name === '其它' ? '' : '小区'}` : (p.zone ? `${p.zone}小区` : '未指定');
    const skillsStr = (p.skills || []).join('、');
    const leavesStr = (p.unavailabilities || []).map((u) => `${u.date}(${u.reason || '事假'})`).join('; ');
    const activeStr = p.active !== false ? '正常服侍' : '暂停服侍';

    return [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.englishName || '').replace(/"/g, '""')}"`,
      `"${genderStr}"`,
      `"${zoneName}"`,
      `"${skillsStr.replace(/"/g, '""')}"`,
      `"${activeStr}"`,
      `"${leavesStr.replace(/"/g, '""')}"`,
      `"${(p.notes || '').replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  link.setAttribute('download', `主日事奉人员名册_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportAnalyticsToCSV(
  analyticsData: {
    person: Personnel;
    count: number;
    honorData: {
      honor: {
        level: number;
        title: string;
        badge: string;
      };
      nextHonor?: {
        title: string;
      } | null;
      neededForNext?: number;
    };
    topRoles: string;
  }[],
  year: string
): void {
  const headers = [
    '排名',
    '姓名',
    '英文名',
    '所属小区',
    '年度荣誉称号',
    '称号等级',
    '年度服侍次数',
    '晋升目标称号',
    '距下一称号所需次数',
    '常服侍岗位',
  ];

  const rows = analyticsData.map((item, idx) => {
    return [
      `"${idx + 1}"`,
      `"${item.person.name.replace(/"/g, '""')}"`,
      `"${(item.person.englishName || '').replace(/"/g, '""')}"`,
      `"${item.person.zone || ''}小区"`,
      `"${item.honorData.honor.badge} ${item.honorData.honor.title}"`,
      `"Lv.${item.honorData.honor.level}"`,
      `"${item.count}"`,
      `"${item.honorData.nextHonor?.title || '已达最高荣誉'}"`,
      `"${item.honorData.neededForNext || 0}"`,
      `"${(item.topRoles || '').replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  link.setAttribute('download', `${year}年度服侍人员荣耀榜与统计_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
