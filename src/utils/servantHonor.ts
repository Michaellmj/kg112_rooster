export interface ServantHonorLevel {
  level: number;
  title: string;
  badge: string;
  icon: string;
  minCount: number;
  maxCount: number | null;
  description: string;
  quote: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeBg: string;
  colorClass?: string;
  ringClass?: string;
  glowClass?: string;
}

export const DEFAULT_HONOR_LEVELS: ServantHonorLevel[] = [
  {
    level: 1,
    title: '初熟果子',
    badge: '🌱 初熟果子',
    icon: '🌱',
    minCount: 0,
    maxCount: 0,
    description: '怀揣初爱，如同初熟土产，甘心乐意随时听候差遣',
    quote: '主啊，我在这里，请差遣我！（以赛亚书 6:8）',
    bgClass: 'bg-slate-50 dark:bg-slate-900',
    borderClass: 'border-slate-300 dark:border-slate-700',
    textClass: 'text-slate-700 dark:text-slate-200',
    badgeBg: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 font-black',
    colorClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    ringClass: 'ring-slate-400',
    glowClass: 'from-slate-400/20 to-slate-200/5',
  },
  {
    level: 2,
    title: '忠心良仆',
    badge: '⭐ 忠心良仆',
    icon: '⭐',
    minCount: 1,
    maxCount: 5,
    description: '人在最小的事上忠心，默默摆上，作神喜悦的良善管家',
    quote: '人在最小的事上忠心，在大事上也忠心。（路加福音 16:10）',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    borderClass: 'border-emerald-300 dark:border-emerald-700',
    textClass: 'text-emerald-800 dark:text-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200 font-black',
    colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
    ringClass: 'ring-emerald-500',
    glowClass: 'from-emerald-500/20 to-emerald-200/5',
  },
  {
    level: 3,
    title: '基督精兵',
    badge: '🛡️ 基督精兵',
    icon: '🛡️',
    minCount: 6,
    maxCount: 14,
    description: '刚强壮胆，同心合意奔赴服侍战场，吹响得胜号角',
    quote: '你要和我同受苦难，好像基督耶稣的精兵。（提摩太后书 2:3）',
    bgClass: 'bg-cyan-50 dark:bg-cyan-950/40',
    borderClass: 'border-cyan-300 dark:border-cyan-700',
    textClass: 'text-cyan-800 dark:text-cyan-200',
    badgeBg: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-900/80 dark:text-cyan-200 font-black',
    colorClass: 'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-800',
    ringClass: 'ring-cyan-500',
    glowClass: 'from-cyan-500/20 to-cyan-200/5',
  },
  {
    level: 4,
    title: '金灯台守望者',
    badge: '🕯️ 金灯台守望者',
    icon: '🕯️',
    minCount: 15,
    maxCount: 24,
    description: '真理明灯，昼夜守望主殿，散发属天馨香与圣洁光芒',
    quote: '你们的光也当这样照在人前，叫他们看见你们的好行为。（马太福音 5:16）',
    bgClass: 'bg-blue-50 dark:bg-blue-950/40',
    borderClass: 'border-blue-300 dark:border-blue-700',
    textClass: 'text-blue-800 dark:text-blue-200',
    badgeBg: 'bg-blue-100 text-blue-900 dark:bg-blue-900/80 dark:text-blue-200 font-black',
    colorClass: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
    ringClass: 'ring-blue-500',
    glowClass: 'from-blue-500/20 to-blue-200/5',
  },
  {
    level: 5,
    title: '磐石同行者',
    badge: '🏛️ 磐石同行者',
    icon: '🏛️',
    minCount: 25,
    maxCount: 34,
    description: '坚固不可动摇，承托教会事工重任，同奔天路风雨无阻',
    quote: '你们务要坚固，不可动摇，常常竭力多作主工。（哥林多前书 15:58）',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    borderClass: 'border-indigo-300 dark:border-indigo-700',
    textClass: 'text-indigo-800 dark:text-indigo-200',
    badgeBg: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/80 dark:text-indigo-200 font-black',
    colorClass: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800',
    ringClass: 'ring-indigo-500',
    glowClass: 'from-indigo-500/20 to-indigo-200/5',
  },
  {
    level: 6,
    title: '圣殿荣耀柱石',
    badge: '🌟 圣殿荣耀柱石',
    icon: '🌟',
    minCount: 35,
    maxCount: 44,
    description: '在神殿中作坚立柱石，满载属灵榜样，一生坚守所信',
    quote: '得胜的，我要叫他在我神殿中作柱子，他也决不再从那里出去。（启示录 3:12）',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40',
    borderClass: 'border-amber-300 dark:border-amber-700',
    textClass: 'text-amber-800 dark:text-amber-200',
    badgeBg: 'bg-amber-100 text-amber-900 dark:bg-amber-900/80 dark:text-amber-200 font-black',
    colorClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
    ringClass: 'ring-amber-500',
    glowClass: 'from-amber-500/20 to-amber-200/5',
  },
  {
    level: 7,
    title: '荣美永恒冠冕',
    badge: '👑 荣美永恒冠冕',
    icon: '👑',
    minCount: 45,
    maxCount: null,
    description: '忠心到底，当跑之路已跑尽，领受公义与荣耀永不衰残的冠冕',
    quote: '好，你这又良善又忠心的仆人，可以进来享受你主人的快乐。（马太福音 25:21）',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40',
    borderClass: 'border-rose-300 dark:border-rose-700',
    textClass: 'text-rose-800 dark:text-rose-200',
    badgeBg: 'bg-rose-100 text-rose-900 dark:bg-rose-900/80 dark:text-rose-200 font-black',
    colorClass: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800',
    ringClass: 'ring-rose-500',
    glowClass: 'from-rose-500/20 to-rose-200/5',
  },
];

export const SERVANT_HONOR_LEVELS = DEFAULT_HONOR_LEVELS;

export function getServantHonor(
  annualServiceCount: number,
  customHonorLevels?: ServantHonorLevel[]
): ServantHonorLevel & {
  honor: ServantHonorLevel;
  nextHonor: ServantHonorLevel | null;
  neededForNext: number;
  progressPercent: number;
} {
  const levels = customHonorLevels && customHonorLevels.length > 0 ? customHonorLevels : DEFAULT_HONOR_LEVELS;
  const count = Math.max(0, annualServiceCount);
  
  let targetLvl = levels[0];
  let nextHonor: ServantHonorLevel | null = levels[1] || null;
  let neededForNext = targetLvl ? (nextHonor ? nextHonor.minCount - count : 0) : 0;
  let progressPercent = 0;

  for (let i = levels.length - 1; i >= 0; i--) {
    const lvl = levels[i];
    if (count >= lvl.minCount) {
      targetLvl = lvl;
      nextHonor = i < levels.length - 1 ? levels[i + 1] : null;
      if (nextHonor) {
        neededForNext = nextHonor.minCount - count;
        const currentBracketTotal = nextHonor.minCount - lvl.minCount;
        const currentProgress = count - lvl.minCount;
        progressPercent = Math.min(100, Math.round((currentProgress / currentBracketTotal) * 100));
      } else {
        neededForNext = 0;
        progressPercent = 100;
      }
      break;
    }
  }

  return {
    ...targetLvl,
    honor: targetLvl,
    nextHonor,
    neededForNext,
    progressPercent,
  };
}
