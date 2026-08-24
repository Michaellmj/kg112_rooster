import { 
  ColumnThemeColors, 
  ColumnTitlesConfig, 
  GroupNamesConfig, 
  MonthlyDutyFooterConfig, 
  Personnel, 
  Role, 
  RoleGroup, 
  RosterTheme, 
  ServiceEvent, 
  ServiceTypeOption, 
  SkillCategory, 
  ZoneOption 
} from '../types/roster';

export const DEFAULT_COLUMN_TITLES: ColumnTitlesConfig = {
  speaker: '讲员 (翻译员)',
  chairman: '主席',
  worshipLeader: '领诗',
  vocal: '伴唱',
  band: 'Drummer\nBassist\nGuitar',
  keyboard: '钢琴\nKeyboard',
  paLighting: 'PA Crew\nLighting',
  media: '媒体',
  hospitality: '签到\n招待员',
  cleaning: '清洁\n(散会后，洗厕所、倒垃圾、吸尘)',
  outreach: '荣美\n安老院\n服侍',
};

export const DEFAULT_GROUP_NAMES: GroupNamesConfig = {
  group1: '讲员与主席',
  group2: '敬拜团',
  group3: '媒体',
  group4: '签到与招待',
  group5: '清洁与外展',
};

export const PRESET_THEMES: RosterTheme[] = [
  {
    id: 'theme_church_standard_mono',
    name: '1. 标准黑白灰 (Standard Church Minimalist · 参考图预设)',
    description: '极简黑白灰高对比度、清晰网格、经典纯正、匹配官方参考图排版',
    pageBg: '#ffffff',
    pageText: '#000000',
    columns: {
      dateHeader: { headerBg: '#e5e7eb', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      speaker: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      chairman: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      worship: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      paLighting: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      media: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      hospitality: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      cleaning: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
      outreach: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
    },
    group1: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
    group2: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
    group3: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
    group4: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
    group5: { headerBg: '#e2e8f0', headerText: '#000000', rowBg: '#ffffff', border: '#111827', dropdownBg: '#ffffff', textColor: '#000000' },
  },
  {
    id: 'theme_classic_navy',
    name: '2. 经典典雅青蓝 (Classic Navy & Cyan · 纯正高雅)',
    description: '深蓝讲员、蔚蓝主席、翡翠敬拜乐团、清澈PA、天蓝媒体、琥珀招待、翠绿清洁、紫晶外展',
    pageBg: '#ffffff',
    pageText: '#0f172a',
    columns: {
      dateHeader: { headerBg: '#1e293b', headerText: '#ffffff', rowBg: '#ffffff', border: '#cbd5e1', dropdownBg: '#ffffff', textColor: '#0f172a' },
      speaker: { headerBg: '#1e3a8a', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
      chairman: { headerBg: '#2563eb', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
      worship: { headerBg: '#059669', headerText: '#ffffff', rowBg: '#f0fdf4', border: '#bbf7d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
      paLighting: { headerBg: '#0891b2', headerText: '#ffffff', rowBg: '#ecfeff', border: '#a5f3fc', dropdownBg: '#ffffff', textColor: '#164e63' },
      media: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
      hospitality: { headerBg: '#d97706', headerText: '#ffffff', rowBg: '#fffbeb', border: '#fde68a', dropdownBg: '#ffffff', textColor: '#78350f' },
      cleaning: { headerBg: '#16a34a', headerText: '#ffffff', rowBg: '#f0fdf4', border: '#bbf7d0', dropdownBg: '#ffffff', textColor: '#14532d' },
      outreach: { headerBg: '#9333ea', headerText: '#ffffff', rowBg: '#faf5ff', border: '#e9d5ff', dropdownBg: '#ffffff', textColor: '#581c87' },
    },
    group1: { headerBg: '#1e3a8a', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
    group2: { headerBg: '#059669', headerText: '#ffffff', rowBg: '#f0fdf4', border: '#bbf7d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
    group3: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
    group4: { headerBg: '#d97706', headerText: '#ffffff', rowBg: '#fffbeb', border: '#fde68a', dropdownBg: '#ffffff', textColor: '#78350f' },
    group5: { headerBg: '#9333ea', headerText: '#ffffff', rowBg: '#faf5ff', border: '#e9d5ff', dropdownBg: '#ffffff', textColor: '#581c87' },
  },
  {
    id: 'theme_royal_radiance',
    name: '3. 圣洁殿宇白金 (Pure Sanctuary Gold · 白金尊贵)',
    description: '靛青讲员、紫罗兰主席、典雅紫敬拜组合、石墨PA、清爽影音、暖金招待、茶褐清洁、洋红外展',
    pageBg: '#ffffff',
    pageText: '#1e1b4b',
    columns: {
      dateHeader: { headerBg: '#312e81', headerText: '#ffffff', rowBg: '#ffffff', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#1e1b4b' },
      speaker: { headerBg: '#4338ca', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#1e1b4b' },
      chairman: { headerBg: '#6366f1', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#1e1b4b' },
      worship: { headerBg: '#7c3aed', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
      paLighting: { headerBg: '#475569', headerText: '#ffffff', rowBg: '#f8fafc', border: '#cbd5e1', dropdownBg: '#ffffff', textColor: '#1e293b' },
      media: { headerBg: '#0891b2', headerText: '#ffffff', rowBg: '#ecfeff', border: '#a5f3fc', dropdownBg: '#ffffff', textColor: '#164e63' },
      hospitality: { headerBg: '#b45309', headerText: '#ffffff', rowBg: '#fffbeb', border: '#fde68a', dropdownBg: '#ffffff', textColor: '#78350f' },
      cleaning: { headerBg: '#854d0e', headerText: '#ffffff', rowBg: '#fefce8', border: '#fef08a', dropdownBg: '#ffffff', textColor: '#713f12' },
      outreach: { headerBg: '#db2777', headerText: '#ffffff', rowBg: '#fdf2f8', border: '#fbcfe8', dropdownBg: '#ffffff', textColor: '#831843' },
    },
    group1: { headerBg: '#4338ca', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#1e1b4b' },
    group2: { headerBg: '#7c3aed', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
    group3: { headerBg: '#0891b2', headerText: '#ffffff', rowBg: '#ecfeff', border: '#a5f3fc', dropdownBg: '#ffffff', textColor: '#164e63' },
    group4: { headerBg: '#b45309', headerText: '#ffffff', rowBg: '#fffbeb', border: '#fde68a', dropdownBg: '#ffffff', textColor: '#78350f' },
    group5: { headerBg: '#db2777', headerText: '#ffffff', rowBg: '#fdf2f8', border: '#fbcfe8', dropdownBg: '#ffffff', textColor: '#831843' },
  },
  {
    id: 'theme_living_springs',
    name: '4. 活泉青草苍翠 (Living Springs Green · 自然清新)',
    description: '庄重深蓝、翠绿主席、翡翠音乐敬拜、松石PA、海蓝媒体、暖黄招待、森林绿清洁、罗兰外展',
    pageBg: '#ffffff',
    pageText: '#064e3b',
    columns: {
      dateHeader: { headerBg: '#064e3b', headerText: '#ffffff', rowBg: '#ffffff', border: '#cbd5e1', dropdownBg: '#ffffff', textColor: '#064e3b' },
      speaker: { headerBg: '#1e40af', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
      chairman: { headerBg: '#047857', headerText: '#ffffff', rowBg: '#ecfdf5', border: '#a7f3d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
      worship: { headerBg: '#059669', headerText: '#ffffff', rowBg: '#ecfdf5', border: '#a7f3d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
      paLighting: { headerBg: '#0d9488', headerText: '#ffffff', rowBg: '#f0fdfa', border: '#99f6e4', dropdownBg: '#ffffff', textColor: '#134e4a' },
      media: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
      hospitality: { headerBg: '#ca8a04', headerText: '#ffffff', rowBg: '#fefce8', border: '#fef08a', dropdownBg: '#ffffff', textColor: '#713f12' },
      cleaning: { headerBg: '#16a34a', headerText: '#ffffff', rowBg: '#f0fdf4', border: '#bbf7d0', dropdownBg: '#ffffff', textColor: '#14532d' },
      outreach: { headerBg: '#7c3aed', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
    },
    group1: { headerBg: '#1e40af', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
    group2: { headerBg: '#047857', headerText: '#ffffff', rowBg: '#ecfdf5', border: '#a7f3d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
    group3: { headerBg: '#0d9488', headerText: '#ffffff', rowBg: '#f0fdfa', border: '#99f6e4', dropdownBg: '#ffffff', textColor: '#134e4a' },
    group4: { headerBg: '#ca8a04', headerText: '#ffffff', rowBg: '#fefce8', border: '#fef08a', dropdownBg: '#ffffff', textColor: '#713f12' },
    group5: { headerBg: '#16a34a', headerText: '#ffffff', rowBg: '#f0fdf4', border: '#bbf7d0', dropdownBg: '#ffffff', textColor: '#14532d' },
  },
  {
    id: 'theme_morning_glory',
    name: '5. 晨曦朝阳暖橙 (Morning Sunrise Orange · 温暖活泼)',
    description: '暖灰讲员、石墨主席、湛蓝敬拜、湖蓝PA、深海媒体、热情暖橙招待、青绿清洁、玫瑰红外展',
    pageBg: '#ffffff',
    pageText: '#0f172a',
    columns: {
      dateHeader: { headerBg: '#1e293b', headerText: '#ffffff', rowBg: '#ffffff', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#0f172a' },
      speaker: { headerBg: '#334155', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#0f172a' },
      chairman: { headerBg: '#475569', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#0f172a' },
      worship: { headerBg: '#2563eb', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
      paLighting: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
      media: { headerBg: '#0369a1', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
      hospitality: { headerBg: '#ea580c', headerText: '#ffffff', rowBg: '#fff7ed', border: '#fed7aa', dropdownBg: '#ffffff', textColor: '#7c2d12' },
      cleaning: { headerBg: '#10b981', headerText: '#ffffff', rowBg: '#ecfdf5', border: '#a7f3d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
      outreach: { headerBg: '#e11d48', headerText: '#ffffff', rowBg: '#fff1f2', border: '#fecdd3', dropdownBg: '#ffffff', textColor: '#881337' },
    },
    group1: { headerBg: '#334155', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#0f172a' },
    group2: { headerBg: '#2563eb', headerText: '#ffffff', rowBg: '#eff6ff', border: '#bfdbfe', dropdownBg: '#ffffff', textColor: '#1e3a8a' },
    group3: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
    group4: { headerBg: '#ea580c', headerText: '#ffffff', rowBg: '#fff7ed', border: '#fed7aa', dropdownBg: '#ffffff', textColor: '#7c2d12' },
    group5: { headerBg: '#e11d48', headerText: '#ffffff', rowBg: '#fff1f2', border: '#fecdd3', dropdownBg: '#ffffff', textColor: '#881337' },
  },
  {
    id: 'theme_royal_purple',
    name: '6. 典雅紫罗兰 (Royal Purple & Rose · 尊贵典雅)',
    description: '灰紫讲员、深紫主席、紫红敬拜组合、蓝紫PA、天青媒体、金橙招待、青翠清洁、深洋红外展',
    pageBg: '#ffffff',
    pageText: '#3b0764',
    columns: {
      dateHeader: { headerBg: '#3b0764', headerText: '#ffffff', rowBg: '#ffffff', border: '#e9d5ff', dropdownBg: '#ffffff', textColor: '#3b0764' },
      speaker: { headerBg: '#4c1d95', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
      chairman: { headerBg: '#6d28d9', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
      worship: { headerBg: '#86198f', headerText: '#ffffff', rowBg: '#fdf4ff', border: '#f5d0fe', dropdownBg: '#ffffff', textColor: '#701a75' },
      paLighting: { headerBg: '#4338ca', headerText: '#ffffff', rowBg: '#f8fafc', border: '#e2e8f0', dropdownBg: '#ffffff', textColor: '#1e1b4b' },
      media: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
      hospitality: { headerBg: '#c2410c', headerText: '#ffffff', rowBg: '#fff7ed', border: '#fed7aa', dropdownBg: '#ffffff', textColor: '#7c2d12' },
      cleaning: { headerBg: '#047857', headerText: '#ffffff', rowBg: '#ecfdf5', border: '#a7f3d0', dropdownBg: '#ffffff', textColor: '#064e3b' },
      outreach: { headerBg: '#9d174d', headerText: '#ffffff', rowBg: '#fdf2f8', border: '#fbcfe8', dropdownBg: '#ffffff', textColor: '#831843' },
    },
    group1: { headerBg: '#4c1d95', headerText: '#ffffff', rowBg: '#faf5ff', border: '#ddd6fe', dropdownBg: '#ffffff', textColor: '#4c1d95' },
    group2: { headerBg: '#86198f', headerText: '#ffffff', rowBg: '#fdf4ff', border: '#f5d0fe', dropdownBg: '#ffffff', textColor: '#701a75' },
    group3: { headerBg: '#0284c7', headerText: '#ffffff', rowBg: '#f0f9ff', border: '#bae6fd', dropdownBg: '#ffffff', textColor: '#0c4a6e' },
    group4: { headerBg: '#c2410c', headerText: '#ffffff', rowBg: '#fff7ed', border: '#fed7aa', dropdownBg: '#ffffff', textColor: '#7c2d12' },
    group5: { headerBg: '#9d174d', headerText: '#ffffff', rowBg: '#fdf2f8', border: '#fbcfe8', dropdownBg: '#ffffff', textColor: '#831843' },
  },
  {
    id: 'theme_modern_contrast',
    name: '7. 纯黑夜间高反差 (Dark Night Obsidian · 深色高对比)',
    description: '黑曜底色、明亮发光、高清晰、深色模式完美适用',
    pageBg: '#0f172a',
    pageText: '#ffffff',
    columns: {
      dateHeader: { headerBg: '#1e293b', headerText: '#ffffff', rowBg: '#0f172a', border: '#334155', dropdownBg: '#1e293b', textColor: '#ffffff' },
      speaker: { headerBg: '#1e293b', headerText: '#ffffff', rowBg: '#0f172a', border: '#334155', dropdownBg: '#1e293b', textColor: '#ffffff' },
      chairman: { headerBg: '#334155', headerText: '#ffffff', rowBg: '#0f172a', border: '#475569', dropdownBg: '#334155', textColor: '#ffffff' },
      worship: { headerBg: '#065f46', headerText: '#ffffff', rowBg: '#022c22', border: '#047857', dropdownBg: '#064e3b', textColor: '#ffffff' },
      paLighting: { headerBg: '#0e7490', headerText: '#ffffff', rowBg: '#083344', border: '#155e75', dropdownBg: '#0e7490', textColor: '#ffffff' },
      media: { headerBg: '#0369a1', headerText: '#ffffff', rowBg: '#082f49', border: '#0284c7', dropdownBg: '#0369a1', textColor: '#ffffff' },
      hospitality: { headerBg: '#92400e', headerText: '#ffffff', rowBg: '#451a03', border: '#b45309', dropdownBg: '#78350f', textColor: '#ffffff' },
      cleaning: { headerBg: '#14532d', headerText: '#ffffff', rowBg: '#052e16', border: '#16a34a', dropdownBg: '#14532d', textColor: '#ffffff' },
      outreach: { headerBg: '#6b21a8', headerText: '#ffffff', rowBg: '#3b0764', border: '#7e22ce', dropdownBg: '#6b21a8', textColor: '#ffffff' },
    },
    group1: { headerBg: '#1e293b', headerText: '#ffffff', rowBg: '#0f172a', border: '#334155', dropdownBg: '#1e293b', textColor: '#ffffff' },
    group2: { headerBg: '#065f46', headerText: '#ffffff', rowBg: '#022c22', border: '#047857', dropdownBg: '#064e3b', textColor: '#ffffff' },
    group3: { headerBg: '#0e7490', headerText: '#ffffff', rowBg: '#083344', border: '#155e75', dropdownBg: '#0e7490', textColor: '#ffffff' },
    group4: { headerBg: '#92400e', headerText: '#ffffff', rowBg: '#451a03', border: '#b45309', dropdownBg: '#78350f', textColor: '#ffffff' },
    group5: { headerBg: '#6b21a8', headerText: '#ffffff', rowBg: '#3b0764', border: '#7e22ce', dropdownBg: '#6b21a8', textColor: '#ffffff' },
  },
];

export const DEFAULT_THEME: RosterTheme = PRESET_THEMES[0];

export const ROLE_GROUPS: RoleGroup[] = [
  {
    id: 'group_speakers',
    name: '讲员与主席',
    nameEn: 'Speaker & Chairman',
    colorClass: {
      bg: 'bg-slate-800/60',
      text: 'text-slate-100',
      border: 'border-slate-700',
      badgeBg: 'bg-slate-700',
      badgeText: 'text-slate-200',
      headerBg: 'bg-slate-800 text-white',
    },
    roles: [
      { id: 'speaker', name: '讲员', nameEn: 'Speaker', groupId: 'group_speakers', description: '负责聚会信息宣讲' },
      { id: 'translator', name: '翻译员', nameEn: 'Translator', groupId: 'group_speakers', description: '负责聚会同声/交替传译' },
      { id: 'chairman', name: '主席', nameEn: 'Chairman', groupId: 'group_speakers', description: '主持聚会流程、宣召、读经与报告事项' },
    ],
  },
  {
    id: 'group_worship',
    name: '敬拜团',
    nameEn: 'Worship Team',
    colorClass: {
      bg: 'bg-teal-950/40',
      text: 'text-teal-200',
      border: 'border-teal-800',
      badgeBg: 'bg-teal-900/60',
      badgeText: 'text-teal-200',
      headerBg: 'bg-teal-800 text-white',
    },
    roles: [
      { id: 'worship_leader_1', name: '领诗 1', nameEn: 'Worship Leader 1', groupId: 'group_worship', description: '主领敬拜赞美诗歌' },
      { id: 'worship_leader_2', name: '领诗 2', nameEn: 'Worship Leader 2', groupId: 'group_worship', description: '主领敬拜赞美诗歌' },
      { id: 'worship_leader_3', name: '领诗 3', nameEn: 'Worship Leader 3', groupId: 'group_worship', description: '主领敬拜赞美诗歌' },
      { id: 'worship_leader_4', name: '领诗 4', nameEn: 'Worship Leader 4', groupId: 'group_worship', description: '主领敬拜赞美诗歌' },
      { id: 'worship_leader_5', name: '领诗 5', nameEn: 'Worship Leader 5', groupId: 'group_worship', description: '主领敬拜赞美诗歌' },
      { id: 'vocal_1', name: '伴唱 1', nameEn: 'Vocalist 1', groupId: 'group_worship', description: '主旋律伴唱与和声支持' },
      { id: 'vocal_2', name: '伴唱 2', nameEn: 'Vocalist 2', groupId: 'group_worship', description: '低音/高音和声伴唱' },
      { id: 'vocal_3', name: '伴唱 3', nameEn: 'Vocalist 3', groupId: 'group_worship', description: '和声伴唱' },
      { id: 'band_drum', name: 'Drummer', nameEn: 'Drummer', groupId: 'group_worship', description: '架子鼓与节奏节拍把控' },
      { id: 'band_bass', name: 'Bassist', nameEn: 'Bassist', groupId: 'group_worship', description: '贝斯和弦与低音线条铺陈' },
      { id: 'band_guitar', name: 'Guitar', nameEn: 'Guitarist', groupId: 'group_worship', description: '原声/电吉他伴奏与主音Solo' },
      { id: 'keyboard_piano', name: '钢琴', nameEn: 'Piano', groupId: 'group_worship', description: '钢琴伴奏' },
      { id: 'keyboard_synth', name: 'keyboard', nameEn: 'Keyboard', groupId: 'group_worship', description: '电子琴/合成器伴奏' },
    ],
  },
  {
    id: 'group_media',
    name: '音响与媒体',
    nameEn: 'Media & PA',
    colorClass: {
      bg: 'bg-cyan-950/40',
      text: 'text-cyan-200',
      border: 'border-cyan-800',
      badgeBg: 'bg-cyan-900/60',
      badgeText: 'text-cyan-200',
      headerBg: 'bg-cyan-800 text-white',
    },
    roles: [
      { id: 'pa_lighting_1', name: 'PA Crew, 灯光 1', nameEn: 'PA Crew, Lighting 1', groupId: 'group_media', description: '大堂调音控台与舞台灯光' },
      { id: 'pa_lighting_2', name: 'PA Crew, 灯光 2', nameEn: 'PA Crew, Lighting 2', groupId: 'group_media', description: '大堂调音控台与舞台灯光' },
      { id: 'projection', name: 'Projectionist', nameEn: 'Projectionist', groupId: 'group_media', description: '歌词PPT与讲道投屏' },
      { id: 'virtual_audio', name: 'Virtual & Audio', nameEn: 'Virtual & Audio', groupId: 'group_media', description: '线上直播与网络混音' },
      { id: 'camera_1', name: 'Cam 1', nameEn: 'Cam 1', groupId: 'group_media', description: '讲台特写机位控台' },
      { id: 'camera_2', name: 'Cam 2', nameEn: 'Cam 2', groupId: 'group_media', description: '全堂大景机位控台' },
      { id: 'announcement', name: '家事报告', nameEn: 'Announcements', groupId: 'group_media', description: '聚会家事宣讲' },
    ],
  },
  {
    id: 'group_hospitality',
    name: '签到与招待',
    nameEn: 'Check-in & Ushers',
    colorClass: {
      bg: 'bg-amber-950/40',
      text: 'text-amber-200',
      border: 'border-amber-800',
      badgeBg: 'bg-amber-900/60',
      badgeText: 'text-amber-200',
      headerBg: 'bg-amber-800 text-white',
    },
    roles: [
      { id: 'checkin_1', name: '签到', nameEn: 'Check-in', groupId: 'group_hospitality', description: '正门迎宾签到与名牌发放' },
      { id: 'usher_1', name: '招待 1', nameEn: 'Usher 1', groupId: 'group_hospitality', description: '正门迎宾引导与周报分发' },
      { id: 'usher_2', name: '招待 2', nameEn: 'Usher 2', groupId: 'group_hospitality', description: '堂内座位指引与周报分发' },
      { id: 'usher_3', name: '招待 3', nameEn: 'Usher 3', groupId: 'group_hospitality', description: '奉献袋传递与秩序协助' },
      { id: 'usher_4', name: '招待 4', nameEn: 'Usher 4', groupId: 'group_hospitality', description: '堂内巡视与应急指引' },
    ],
  },
  {
    id: 'group_cleaning_outreach',
    name: '清洁与外展',
    nameEn: 'Cleaning & Outreach',
    colorClass: {
      bg: 'bg-purple-950/40',
      text: 'text-purple-200',
      border: 'border-purple-800',
      badgeBg: 'bg-purple-900/60',
      badgeText: 'text-purple-200',
      headerBg: 'bg-purple-800 text-white',
    },
    roles: [
      { id: 'cleaning_zone_1', name: '清洁', nameEn: 'Cleaning', groupId: 'group_cleaning_outreach', supportZone: true, description: '散会后，洗厕所、倒垃圾、吸尘' },
      { id: 'outreach_zone_1', name: '荣美安老院服侍', nameEn: 'Outreach', groupId: 'group_cleaning_outreach', supportZone: true, description: '荣美国度安老院探访及福音服侍' },
    ],
  },
];

export const ALL_ROLES: Role[] = ROLE_GROUPS.flatMap((g) => g.roles);

export const DEFAULT_CUSTOM_ROLE_NAMES: Record<string, string> = {
  speaker: '讲员',
  translator: '翻译员',
  chairman: '主席',
  worship_leader_1: '领诗 1',
  worship_leader_2: '领诗 2',
  worship_leader_3: '领诗 3',
  worship_leader_4: '领诗 4',
  worship_leader_5: '领诗 5',
  vocal_1: '伴唱 1',
  vocal_2: '伴唱 2',
  vocal_3: '伴唱 3',
  band_drum: 'Drummer',
  band_bass: 'Bassist',
  band_guitar: 'Guitar',
  keyboard_piano: '钢琴',
  keyboard_synth: 'keyboard',
  pa_lighting_1: 'PA Crew, 灯光 1',
  pa_lighting_2: 'PA Crew, 灯光 2',
  projection: 'Projectionist',
  virtual_audio: 'Virtual & Audio',
  camera_1: 'Cam 1',
  camera_2: 'Cam 2',
  announcement: '家事报告',
  checkin_1: '签到',
  usher_1: '招待 1',
  usher_2: '招待 2',
  usher_3: '招待 3',
  usher_4: '招待 4',
  cleaning_zone_1: '清洁',
  outreach_zone_1: '荣美安老院服侍',
};

export function getRoleDisplayName(roleId: string, customNames?: Record<string, string>): string {
  if (customNames && customNames[roleId] && customNames[roleId].trim() !== '') {
    return customNames[roleId];
  }
  if (DEFAULT_CUSTOM_ROLE_NAMES[roleId]) {
    return DEFAULT_CUSTOM_ROLE_NAMES[roleId];
  }
  const found = ALL_ROLES.find((r) => r.id === roleId);
  return found ? found.name : roleId;
}

export function getLeaderRoleOptions(groupNames: GroupNamesConfig = DEFAULT_GROUP_NAMES) {
  return [
    { id: 'none', label: '无（普通服侍人员）', groupName: '无' },
  ];
}

export const LEADER_ROLE_OPTIONS = getLeaderRoleOptions(DEFAULT_GROUP_NAMES);

export const ZONES: ZoneOption[] = [
  { id: 'Youth', name: 'Youth', leader: '', description: '青年组' },
  { id: 'P1', name: 'P1', leader: '', description: 'P1 小区' },
  { id: 'P2', name: 'P2', leader: '', description: 'P2 小区' },
  { id: 'Other', name: '其它', leader: '', description: '其它 / 跨区支持' },
];

export const DEFAULT_SERVICE_TYPES: ServiceTypeOption[] = [
  { id: 'st_sunday', name: '主日', defaultTime: '10:00am - 11:45am', defaultStartTime: '10:00am', defaultEndTime: '11:45am', badgeColor: 'bg-indigo-600', color: 'bg-indigo-600', isPrayer: false, description: '主日崇拜 (含圣餐)' },
  { id: 'st_friday_prayer', name: '星期五祷告会', defaultTime: '8:00pm - 9:30pm', defaultStartTime: '8:00pm', defaultEndTime: '9:30pm', badgeColor: 'bg-purple-600', color: 'bg-purple-600', isPrayer: true, description: '周五守望祷告会' },
  { id: 'st_special', name: '特别聚会/特会', defaultTime: '10:00am - 12:00pm', defaultStartTime: '10:00am', defaultEndTime: '12:00pm', badgeColor: 'bg-amber-600', color: 'bg-amber-600', isPrayer: false, description: '培灵特会 / 节庆聚会' },
  { id: 'st_youth', name: '青年聚会', defaultTime: '2:30pm - 4:30pm', defaultStartTime: '2:30pm', defaultEndTime: '4:30pm', badgeColor: 'bg-emerald-600', color: 'bg-emerald-600', isPrayer: false, description: '青年崇拜 / 团契聚会' },
  { id: 'st_other', name: '其它', defaultTime: '10:00am - 12:00pm', defaultStartTime: '10:00am', defaultEndTime: '12:00pm', badgeColor: 'bg-slate-600', color: 'bg-slate-600', isPrayer: false, description: '其它特别活动 / 聚会' },
];

export const DEFAULT_SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'cat_speaker_chair',
    name: '讲员与主席',
    skills: ['讲员', '翻译员', '主席'],
  },
  {
    id: 'cat_worship',
    name: '敬拜乐团',
    skills: ['领诗', '伴唱', 'Drummer', 'Bassist', 'Guitar', '钢琴', 'keyboard'],
  },
  {
    id: 'cat_media_pa',
    name: '音响与媒体',
    skills: ['PA Crew, 灯光', 'Projectionist', 'Virtual & Audio', 'Cam 1', 'Cam 2', '家事报告'],
  },
  {
    id: 'cat_hospitality',
    name: '签到与招待',
    skills: ['签到', '招待员', '招待队长'],
  },
  {
    id: 'cat_cleaning_outreach',
    name: '清洁与外展',
    skills: ['清洁', '荣美安老院服侍'],
  },
  {
    id: 'cat_others',
    name: '特别责任岗位',
    skills: ['圣餐负责人', '圣餐司事', '开门负责人'],
  },
];

export const DEFAULT_MONTHLY_FOOTER_CONFIG: MonthlyDutyFooterConfig = {
  monthKey: '2026-08',
  communionInCharge: '',
  communionDeacons: '',
  doorKeeperLegend: '负责星期三和星期日开门',
  musicDirectorLegend: '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导',
  youth1: {
    servants: '',
    contact: '',
  },
  youth2: {
    servants: '',
    contact: '',
  },
  updatedAt: '',
};

export const INITIAL_PERSONNEL: Personnel[] = [];

export const INITIAL_EVENTS: ServiceEvent[] = [
  {
    id: 'evt_2026_08_02',
    date: '2026-08-02',
    time: '10:00am - 11:45am',
    startTime: '10:00am',
    endTime: '11:45am',
    eventType: '主日',
    isCommunion: true,
    title: '主日圣餐崇拜',
    isHighlighted: false,
    theme: '在基督里合一',
    assignments: {},
  },
  {
    id: 'evt_2026_08_09',
    date: '2026-08-09',
    time: '10:00am - 11:45am',
    startTime: '10:00am',
    endTime: '11:45am',
    eventType: '主日',
    isCommunion: false,
    title: '主日崇拜',
    isHighlighted: false,
    theme: '作世上的盐和光',
    assignments: {},
  },
  {
    id: 'evt_2026_08_16',
    date: '2026-08-16',
    time: '10:00am - 11:45am',
    startTime: '10:00am',
    endTime: '11:45am',
    eventType: '主日',
    isCommunion: false,
    title: '主日崇拜',
    isHighlighted: false,
    theme: '信心的生活',
    assignments: {},
  },
  {
    id: 'evt_2026_08_23',
    date: '2026-08-23',
    time: '10:00am - 11:45am',
    startTime: '10:00am',
    endTime: '11:45am',
    eventType: '主日',
    isCommunion: false,
    title: '主日崇拜',
    isHighlighted: false,
    theme: '爱与服侍',
    assignments: {},
  },
  {
    id: 'evt_2026_08_28',
    date: '2026-08-28',
    time: '8:00pm - 11:30pm',
    startTime: '8:00pm',
    endTime: '11:30pm',
    eventType: '星期五祷告会',
    isCommunion: false,
    title: '半宵祷告会',
    isHighlighted: true,
    highlightReason: '半宵守望祷告会',
    theme: '守望呼求，兴起发光',
    assignments: {},
  },
  {
    id: 'evt_2026_08_30',
    date: '2026-08-30',
    time: '10:00am - 11:45am',
    startTime: '10:00am',
    endTime: '11:45am',
    eventType: '主日',
    isCommunion: false,
    title: '主日崇拜',
    isHighlighted: false,
    theme: '奔向标竿',
    assignments: {},
  },
];

export const INITIAL_SERVICE_EVENTS = INITIAL_EVENTS;

// ==========================================
// 🚀 大规模聚会排班数据生成扩展函数
// 用于生成未来一年 (或指定周期) 的主日崇拜、周五祷告会与节庆特别聚会
// 以验证高数据负载下的滚动性能、虚拟渲染平滑度与标签对齐稳定性
// ==========================================

export interface GenerateScheduleOptions {
  /** 起始年份 (默认: 2026) */
  startYear?: number;
  /** 起始月份 (1-12, 默认: 1) */
  startMonth?: number;
  /** 生成的月份数量 (默认: 12 个月 / 全年) */
  monthsCount?: number;
  /** 是否包含周五祷告会 (默认: true) */
  includeFridayPrayer?: boolean;
  /** 是否包含节庆特别聚会 (圣诞节、复活节等, 默认: true) */
  includeSpecialEvents?: boolean;
  /** 用于排班的人员列表 (默认: INITIAL_PERSONNEL) */
  personnelList?: Personnel[];
}

const THEME_PRESETS = [
  '在基督里合一',
  '作世上的盐和光',
  '恒心遵行神的话',
  '爱与服侍',
  '奔向标竿',
  '活出丰盛生命',
  '彼此相爱，同心合意',
  '兴起发光，宣扬主爱',
  '忠心良善的管家',
  '深扎根基，向上结果',
  '恩典够用，信心坚固',
  '圣洁顺服，荣神益人',
];

const SCRIPTURE_PRESETS = [
  '罗 12:1-2',
  '太 5:13-16',
  '约 15:1-8',
  '腓 3:12-14',
  '诗 23:1-6',
  '西 3:12-17',
  '加 5:22-23',
  '赛 60:1-3',
  '提后 4:7-8',
  '弗 4:1-6',
  '诗 100:1-5',
  '林前 13:4-8',
];

/**
 * 格式化补零日期
 */
function formatDateString(year: number, month: number, day: number): string {
  const m = month < 10 ? `0${month}` : `${month}`;
  const d = day < 10 ? `0${day}` : `${day}`;
  return `${year}-${m}-${d}`;
}

/**
 * 生成未来一年的完整大规模聚会排班数据
 * @param options 可选配置参数
 * @returns ServiceEvent[] 包含 52+ 主日、52+ 祷告会及节庆特别聚会的完整排班数组
 */
export function generateFutureYearSchedule(options: GenerateScheduleOptions = {}): ServiceEvent[] {
  const {
    startYear = 2026,
    startMonth = 1,
    monthsCount = 12,
    includeFridayPrayer = true,
    includeSpecialEvents = true,
    personnelList = INITIAL_PERSONNEL,
  } = options;

  const events: ServiceEvent[] = [];
  const activePersonnel = personnelList.filter((p) => p.active !== false);

  // 辅助按技能查找人员
  const getPersonsBySkill = (skill: string) => {
    const matched = activePersonnel.filter((p) => (p.skills || []).includes(skill));
    return matched.length > 0 ? matched : activePersonnel;
  };

  const speakers = getPersonsBySkill('讲员');
  const translators = getPersonsBySkill('翻译员');
  const chairmen = getPersonsBySkill('主席');
  const worshipLeaders = getPersonsBySkill('领诗');
  const vocalists = getPersonsBySkill('伴唱');
  const drummers = getPersonsBySkill('Drummer');
  const bassists = getPersonsBySkill('Bassist');
  const guitarists = getPersonsBySkill('Guitar');
  const pianists = getPersonsBySkill('钢琴');
  const keyboards = getPersonsBySkill('keyboard');
  const pas = getPersonsBySkill('PA Crew, 灯光');
  const projectionists = getPersonsBySkill('Projectionist');
  const streamers = getPersonsBySkill('Virtual & Audio');
  const ushers = getPersonsBySkill('招待员');
  const checkins = getPersonsBySkill('签到');

  const zonePool = ['Youth', 'P1', 'P2'];

  let sundayIndex = 0;
  let prayerIndex = 0;

  for (let mOffset = 0; mOffset < monthsCount; mOffset++) {
    const currentMonthNum = ((startMonth - 1 + mOffset) % 12) + 1;
    const currentYear = startYear + Math.floor((startMonth - 1 + mOffset) / 12);
    
    // 获取当月总天数
    const daysInMonth = new Date(currentYear, currentMonthNum, 0).getDate();
    let monthSundayCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateObj = new Date(currentYear, currentMonthNum - 1, day);
      const dayOfWeek = dateObj.getDay(); // 0 = 周日, 5 = 周五
      const dateStr = formatDateString(currentYear, currentMonthNum, day);

      // 1. 周日崇拜 (Sunday Service)
      if (dayOfWeek === 0) {
        monthSundayCount++;
        sundayIndex++;
        const isCommunion = monthSundayCount === 1; // 每月第一个主日为圣餐主日

        const curSpeaker = speakers[sundayIndex % speakers.length];
        const curTranslator = (sundayIndex % 3 === 0 && translators.length > 0) 
          ? translators[sundayIndex % translators.length] 
          : null;
        const curChairman = chairmen[sundayIndex % chairmen.length];
        const curWL1 = worshipLeaders[sundayIndex % worshipLeaders.length];
        const curWL2 = (sundayIndex % 2 === 0 && worshipLeaders.length > 1) 
          ? worshipLeaders[(sundayIndex + 1) % worshipLeaders.length] 
          : null;
        const curVocal1 = vocalists[(sundayIndex * 2) % vocalists.length];
        const curVocal2 = vocalists[(sundayIndex * 2 + 1) % vocalists.length];
        
        const curDrum = drummers[sundayIndex % drummers.length];
        const curBass = bassists[sundayIndex % bassists.length];
        const curGuitar = guitarists[(sundayIndex + 1) % guitarists.length];
        const curPiano = pianists[sundayIndex % pianists.length];
        const curSynth = (sundayIndex % 2 === 1 && keyboards.length > 0) ? keyboards[sundayIndex % keyboards.length] : null;

        const curPA = pas[sundayIndex % pas.length];
        const curProj = projectionists[sundayIndex % projectionists.length];
        const curStream = streamers[sundayIndex % streamers.length];

        const curCheckin = checkins[sundayIndex % checkins.length];
        const curUsher1 = ushers[(sundayIndex * 3) % ushers.length];
        const curUsher2 = ushers[(sundayIndex * 3 + 1) % ushers.length];
        const curUsher3 = ushers[(sundayIndex * 3 + 2) % ushers.length];
        const curUsher4 = ushers[(sundayIndex * 3 + 3) % ushers.length];

        const cleanZone = zonePool[sundayIndex % zonePool.length];
        const outreachZone = zonePool[(sundayIndex + 1) % zonePool.length];

        events.push({
          id: `evt_${dateStr.replace(/-/g, '_')}`,
          date: dateStr,
          time: '10:00am - 11:45am',
          startTime: '10:00am',
          endTime: '11:45am',
          eventType: '主日',
          isCommunion,
          title: isCommunion ? '主日圣餐崇拜' : '主日崇拜',
          isHighlighted: isCommunion,
          highlightReason: isCommunion ? '圣餐主日' : undefined,
          theme: THEME_PRESETS[sundayIndex % THEME_PRESETS.length],
          scripture: SCRIPTURE_PRESETS[sundayIndex % SCRIPTURE_PRESETS.length],
          assignments: {
            speaker: curSpeaker ? { type: 'person', id: curSpeaker.id, name: curSpeaker.name } : { type: 'custom', id: 'none', name: '-' },
            translator: curTranslator ? { type: 'person', id: curTranslator.id, name: curTranslator.name } : { type: 'custom', id: 'none', name: '-' },
            chairman: curChairman ? { type: 'person', id: curChairman.id, name: curChairman.name } : { type: 'custom', id: 'none', name: '-' },
            worship_leader_1: curWL1 ? { type: 'person', id: curWL1.id, name: curWL1.name, isMusicDirector: sundayIndex % 2 === 0 } : null,
            worship_leader_2: curWL2 ? { type: 'person', id: curWL2.id, name: curWL2.name } : null,
            vocal_1: curVocal1 ? { type: 'person', id: curVocal1.id, name: curVocal1.name } : null,
            vocal_2: curVocal2 ? { type: 'person', id: curVocal2.id, name: curVocal2.name } : null,
            band_drum: curDrum ? { type: 'person', id: curDrum.id, name: curDrum.name } : { type: 'custom', id: 'none', name: '-' },
            band_bass: curBass ? { type: 'person', id: curBass.id, name: curBass.name } : { type: 'custom', id: 'none', name: '-' },
            band_guitar: curGuitar ? { type: 'person', id: curGuitar.id, name: curGuitar.name } : { type: 'custom', id: 'none', name: '-' },
            keyboard_piano: curPiano ? { type: 'person', id: curPiano.id, name: curPiano.name } : { type: 'custom', id: 'none', name: '-' },
            keyboard_synth: curSynth ? { type: 'person', id: curSynth.id, name: curSynth.name } : { type: 'custom', id: 'none', name: '-' },
            pa_lighting_1: curPA ? { type: 'person', id: curPA.id, name: curPA.name, isDoorKeeper: sundayIndex % 3 === 0 } : null,
            projection: curProj ? { type: 'person', id: curProj.id, name: curProj.name } : null,
            virtual_audio: curStream ? { type: 'person', id: curStream.id, name: curStream.name } : null,
            camera_1: { type: 'custom', id: 'custom', name: '-' },
            camera_2: { type: 'custom', id: 'custom', name: '-' },
            checkin_1: curCheckin ? { type: 'person', id: curCheckin.id, name: curCheckin.name, isUsherLeader: true } : null,
            usher_1: curUsher1 ? { type: 'person', id: curUsher1.id, name: curUsher1.name } : null,
            usher_2: curUsher2 ? { type: 'person', id: curUsher2.id, name: curUsher2.name } : null,
            usher_3: curUsher3 ? { type: 'person', id: curUsher3.id, name: curUsher3.name } : null,
            usher_4: curUsher4 ? { type: 'person', id: curUsher4.id, name: curUsher4.name } : null,
            cleaning_zone_1: { type: 'zone', id: cleanZone, name: cleanZone },
            outreach_zone_1: { type: 'zone', id: outreachZone, name: outreachZone },
          },
        });
      }

      // 2. 周五祷告会 (Friday Prayer Meeting)
      if (dayOfWeek === 5 && includeFridayPrayer) {
        prayerIndex++;
        const isMidnightPrayer = day >= 22; // 每月最后一个周五为半宵祷告会

        const curWL = worshipLeaders[(prayerIndex + 2) % worshipLeaders.length];
        const curVocal = vocalists[(prayerIndex + 1) % vocalists.length];
        const curDrum = drummers[prayerIndex % drummers.length];
        const curBass = bassists[prayerIndex % bassists.length];
        const curGuitar = guitarists[prayerIndex % guitarists.length];
        const curPiano = pianists[prayerIndex % pianists.length];
        const curPA = pas[prayerIndex % pas.length];
        const curProj = projectionists[prayerIndex % projectionists.length];
        const curStream = streamers[prayerIndex % streamers.length];

        events.push({
          id: `evt_${dateStr.replace(/-/g, '_')}`,
          date: dateStr,
          time: isMidnightPrayer ? '8:00pm - 11:30pm' : '8:00pm - 9:30pm',
          startTime: '8:00pm',
          endTime: isMidnightPrayer ? '11:30pm' : '9:30pm',
          eventType: '星期五祷告会',
          isCommunion: false,
          title: isMidnightPrayer ? '半宵守望祷告会' : '周五守望祷告会',
          isHighlighted: isMidnightPrayer,
          highlightReason: isMidnightPrayer ? '半宵守望祷告' : undefined,
          theme: isMidnightPrayer ? '守望呼求，兴起发光' : '同心合意，迫切祈求',
          assignments: {
            speaker: { type: 'custom', id: 'none', name: '-' },
            translator: { type: 'custom', id: 'none', name: '-' },
            chairman: { type: 'custom', id: 'none', name: '-' },
            worship_leader_1: curWL ? { type: 'person', id: curWL.id, name: curWL.name } : null,
            vocal_1: curVocal ? { type: 'person', id: curVocal.id, name: curVocal.name } : null,
            band_drum: curDrum ? { type: 'person', id: curDrum.id, name: curDrum.name } : { type: 'custom', id: 'none', name: '-' },
            band_bass: curBass ? { type: 'person', id: curBass.id, name: curBass.name } : { type: 'custom', id: 'none', name: '-' },
            band_guitar: curGuitar ? { type: 'person', id: curGuitar.id, name: curGuitar.name } : { type: 'custom', id: 'none', name: '-' },
            keyboard_piano: curPiano ? { type: 'person', id: curPiano.id, name: curPiano.name } : { type: 'custom', id: 'none', name: '-' },
            keyboard_synth: { type: 'custom', id: 'none', name: '-' },
            pa_lighting_1: curPA ? { type: 'person', id: curPA.id, name: curPA.name } : null,
            projection: curProj ? { type: 'person', id: curProj.id, name: curProj.name } : null,
            virtual_audio: curStream ? { type: 'person', id: curStream.id, name: curStream.name } : null,
            camera_1: { type: 'custom', id: 'none', name: '-' },
            camera_2: { type: 'custom', id: 'none', name: '-' },
            checkin_1: { type: 'custom', id: 'none', name: '-' },
            usher_1: { type: 'custom', id: 'none', name: '-' },
            usher_2: { type: 'custom', id: 'none', name: '-' },
            usher_3: { type: 'custom', id: 'none', name: '-' },
            usher_4: { type: 'custom', id: 'none', name: '-' },
            cleaning_zone_1: { type: 'custom', id: 'none', name: '-' },
            outreach_zone_1: { type: 'custom', id: 'none', name: '-' },
          },
        });
      }

      // 3. 节庆特别聚会 (Christmas, New Year's Eve, etc.)
      if (includeSpecialEvents) {
        // 圣诞节赞美崇拜 (12-25)
        if (currentMonthNum === 12 && day === 25 && dayOfWeek !== 0) {
          events.push({
            id: `evt_${dateStr.replace(/-/g, '_')}_christmas`,
            date: dateStr,
            time: '10:00am - 12:00pm',
            startTime: '10:00am',
            endTime: '12:00pm',
            eventType: '特别聚会/特会',
            isCommunion: true,
            title: '圣诞节感恩赞美崇拜',
            isHighlighted: true,
            highlightReason: '圣诞节庆典',
            theme: '新生王诞生，普世欢腾',
            assignments: {
              speaker: speakers[0] ? { type: 'person', id: speakers[0].id, name: speakers[0].name } : null,
              translator: translators[0] ? { type: 'person', id: translators[0].id, name: translators[0].name } : { type: 'custom', id: 'none', name: '-' },
              chairman: chairmen[0] ? { type: 'person', id: chairmen[0].id, name: chairmen[0].name } : null,
              worship_leader_1: worshipLeaders[0] ? { type: 'person', id: worshipLeaders[0].id, name: worshipLeaders[0].name, isMusicDirector: true } : null,
              vocal_1: vocalists[0] ? { type: 'person', id: vocalists[0].id, name: vocalists[0].name } : null,
              band_drum: drummers[0] ? { type: 'person', id: drummers[0].id, name: drummers[0].name } : null,
              band_bass: bassists[0] ? { type: 'person', id: bassists[0].id, name: bassists[0].name } : null,
              band_guitar: guitarists[0] ? { type: 'person', id: guitarists[0].id, name: guitarists[0].name } : null,
              keyboard_piano: pianists[0] ? { type: 'person', id: pianists[0].id, name: pianists[0].name } : null,
              pa_lighting_1: pas[0] ? { type: 'person', id: pas[0].id, name: pas[0].name, isDoorKeeper: true } : null,
              projection: projectionists[0] ? { type: 'person', id: projectionists[0].id, name: projectionists[0].name } : null,
              virtual_audio: streamers[0] ? { type: 'person', id: streamers[0].id, name: streamers[0].name } : null,
              checkin_1: checkins[0] ? { type: 'person', id: checkins[0].id, name: checkins[0].name, isUsherLeader: true } : null,
              usher_1: ushers[0] ? { type: 'person', id: ushers[0].id, name: ushers[0].name } : null,
              usher_2: ushers[1] ? { type: 'person', id: ushers[1].id, name: ushers[1].name } : null,
              cleaning_zone_1: { type: 'zone', id: 'Youth', name: 'Youth' },
              outreach_zone_1: { type: 'zone', id: 'P1', name: 'P1' },
            },
          });
        }

        // 年终跨年祷告会 (12-31)
        if (currentMonthNum === 12 && day === 31 && dayOfWeek !== 5) {
          events.push({
            id: `evt_${dateStr.replace(/-/g, '_')}_newyear_eve`,
            date: dateStr,
            time: '10:00pm - 12:30am',
            startTime: '10:00pm',
            endTime: '12:30am',
            eventType: '特别聚会/特会',
            isCommunion: false,
            title: '年终跨年守望感恩祷告会',
            isHighlighted: true,
            highlightReason: '跨年守望',
            theme: '数算神恩，迎接新岁',
            assignments: {
              speaker: speakers[1] ? { type: 'person', id: speakers[1].id, name: speakers[1].name } : null,
              translator: { type: 'custom', id: 'none', name: '-' },
              chairman: chairmen[1] ? { type: 'person', id: chairmen[1].id, name: chairmen[1].name } : null,
              worship_leader_1: worshipLeaders[1] ? { type: 'person', id: worshipLeaders[1].id, name: worshipLeaders[1].name } : null,
              vocal_1: vocalists[1] ? { type: 'person', id: vocalists[1].id, name: vocalists[1].name } : null,
              band_drum: drummers[0] ? { type: 'person', id: drummers[0].id, name: drummers[0].name } : null,
              band_bass: bassists[0] ? { type: 'person', id: bassists[0].id, name: bassists[0].name } : null,
              band_guitar: guitarists[0] ? { type: 'person', id: guitarists[0].id, name: guitarists[0].name } : null,
              keyboard_piano: pianists[0] ? { type: 'person', id: pianists[0].id, name: pianists[0].name } : null,
              pa_lighting_1: pas[0] ? { type: 'person', id: pas[0].id, name: pas[0].name } : null,
              projection: projectionists[0] ? { type: 'person', id: projectionists[0].id, name: projectionists[0].name } : null,
              virtual_audio: streamers[0] ? { type: 'person', id: streamers[0].id, name: streamers[0].name } : null,
              checkin_1: checkins[0] ? { type: 'person', id: checkins[0].id, name: checkins[0].name } : null,
              usher_1: ushers[0] ? { type: 'person', id: ushers[0].id, name: ushers[0].name } : null,
              usher_2: ushers[1] ? { type: 'person', id: ushers[1].id, name: ushers[1].name } : null,
              cleaning_zone_1: { type: 'zone', id: 'P2', name: 'P2' },
              outreach_zone_1: { type: 'zone', id: 'Youth', name: 'Youth' },
            },
          });
        }
      }
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 快捷生成全年度排班数据集 (52+ 主日与周五祷告会)
 */
export const generateAnnualScheduleData = (year = 2026): ServiceEvent[] => {
  return generateFutureYearSchedule({
    startYear: year,
    startMonth: 1,
    monthsCount: 12,
    includeFridayPrayer: true,
    includeSpecialEvents: true,
  });
};
