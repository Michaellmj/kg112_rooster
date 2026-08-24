export interface GroupColorConfig {
  headerBg: string;
  headerText: string;
  rowBg: string;
  border: string;
  dropdownBg?: string; // 下拉框背景颜色
  textColor?: string;  // 单元格/文字颜色
}

export interface ColumnThemeColors {
  dateHeader?: GroupColorConfig;
  speaker: GroupColorConfig;       // 讲员 (翻译员)
  chairman: GroupColorConfig;      // 主席
  worship: GroupColorConfig;       // 领诗、伴唱、Drummer/Bassist/Guitar、钢琴/Keyboard 组合
  paLighting: GroupColorConfig;    // PA Crew Lighting
  media: GroupColorConfig;         // 媒体
  hospitality: GroupColorConfig;   // 签到 招待员
  cleaning: GroupColorConfig;      // 清洁
  outreach: GroupColorConfig;      // 荣美国度安老院服侍
}

export interface ColumnTitlesConfig {
  speaker: string;       // 默认: 讲员 (翻译员)
  chairman: string;      // 默认: 主席
  worshipLeader: string; // 默认: 领诗
  vocal: string;         // 默认: 伴唱
  band: string;          // 默认: Drummer\nBassist\nGuitar
  keyboard: string;      // 默认: 钢琴\nKeyboard
  paLighting: string;    // 默认: PA Crew\nLighting
  media: string;         // 默认: 媒体
  hospitality: string;   // 默认: 签到\n招待员
  cleaning: string;      // 默认: 清洁\n(散会后，洗厕所、倒垃圾、吸尘)
  outreach: string;      // 默认: 荣美\n安老院\n服侍
}

// Backward-compatible interface
export interface GroupNamesConfig {
  group1: string;
  group2: string;
  group3: string;
  group4: string;
  group5: string;
}

export interface RosterTheme {
  id: string;
  name: string;
  description: string;
  pageBg?: string;
  pageText?: string;
  columns?: ColumnThemeColors;
  group1: GroupColorConfig;
  group2: GroupColorConfig;
  group3: GroupColorConfig;
  group4: GroupColorConfig;
  group5: GroupColorConfig;
}

export type EventType = string;

export interface ServiceTypeOption {
  id: string;
  name: string;
  defaultTime?: string;
  defaultStartTime?: string;
  defaultEndTime?: string;
  badgeColor?: string;
  color?: string;
  isPrayer?: boolean;
  description?: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  skills: string[];
}

export interface Role {
  id: string;
  name: string;
  nameEn: string;
  groupId: string;
  supportZone?: boolean;
  supportMultiZone?: boolean;
  description?: string;
  prepNotes?: string;
}

export interface RoleGroup {
  id: string;
  name: string;
  nameEn: string;
  colorClass: {
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    headerBg: string;
  };
  roles: Role[];
}

export interface Unavailability {
  id: string;
  date: string; // YYYY-MM-DD
  reason: string;
}

export interface Personnel {
  id: string;
  name: string;
  englishName?: string;
  gender?: 'M' | 'F';
  phone?: string;
  birthday?: string;
  zone: string; // 所属小区: 'Youth', 'P1', 'P2', 'P3' 等
  leaderRole?: string;
  skills: string[]; // 技能列表
  unavailabilities: Unavailability[]; // 不可服侍日期列表
  avatarColor?: string;
  active: boolean;
  notes?: string;
}

export interface AssignmentValue {
  type: 'person' | 'zone' | 'custom';
  id: string;
  name: string;
  isDoorKeeper?: boolean; // 🔑 开门负责人
  isMusicDirector?: boolean; // 🎵 音乐总监 MD
  isUsherLeader?: boolean; // * 招待队长
  note?: string;
  assignedAt?: string;
}

export interface MonthlyDutyFooterConfig {
  monthKey: string;
  communionInCharge: string; // 负责圣餐
  communionDeacons: string; // 圣餐司事
  doorKeeperLegend: string; // 🔑 开门负责人图例
  musicDirectorLegend?: string; // 🎵 音乐总监图例
  usherLeaderLegend?: string;
  youth1: {
    servants: string; // Youth 1 服侍人员
    contact: string;
  };
  youth2: {
    servants: string; // Youth 2 服侍人员
    contact: string;
  };
  updatedAt?: string;
}

export interface ServiceEvent {
  id: string;
  date: string;
  time: string;
  startTime?: string;
  endTime?: string;
  eventType: EventType;
  isCommunion?: boolean;
  title?: string;
  isHighlighted: boolean;
  highlightReason?: string;
  theme?: string;
  scripture?: string;
  notes?: string;
  assignments: Record<string, AssignmentValue | null>;
}

export type ConflictSeverity = 'critical' | 'warning' | 'info';

export type ConflictType = 
  | 'DOUBLE_BOOKING'        // 同日撞岗
  | 'SKILL_MISMATCH'        // 技能不匹配 (已弱化)
  | 'UNAVAILABLE'           // 处于请假/不可服侍期
  | 'CONSECUTIVE_OVERLOAD';  // 连续服侍过多 (>3周)

export interface ConflictItem {
  id: string;
  type: ConflictType;
  severity: ConflictSeverity;
  eventId: string;
  eventDate: string;
  eventTitle: string;
  roleId: string;
  roleName: string;
  personnelId: string;
  personnelName: string;
  message: string;
  details?: string;
  suggestion?: string;
}

export interface ZoneOption {
  id: string;
  name: string;
  leader?: string;
  description?: string;
}

export interface ChangeLogEntry {
  id: string;
  timestamp: string;
  author: string;
  action: string;
  details: string;
}
