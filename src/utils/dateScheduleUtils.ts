import { ServiceEvent } from '../types/roster';

/**
 * Generate standard monthly events for a given year and month:
 * - Every Sunday is a '主日' (10:00am - 11:45am)
 * - 1st Sunday of the month has isCommunion: true (圣餐主日)
 * - The last Friday of the month is a '星期五祷告会' (8:00pm - 9:30pm)
 */
export function generateDefaultMonthEvents(year: number, month: number): ServiceEvent[] {
  const events: ServiceEvent[] = [];
  const pad = (n: number) => String(n).padStart(2, '0');

  // Days in month (month is 1-indexed: 1 = Jan, 9 = Sep, 12 = Dec)
  const totalDays = new Date(year, month, 0).getDate();

  const sundays: number[] = [];
  const fridays: number[] = [];

  for (let day = 1; day <= totalDays; day++) {
    // Construct local date without UTC offset issues
    const d = new Date(year, month - 1, day);
    const dayOfWeek = d.getDay(); // 0 = Sunday, 5 = Friday
    if (dayOfWeek === 0) sundays.push(day);
    if (dayOfWeek === 5) fridays.push(day);
  }

  // 1. Generate Sunday services
  sundays.forEach((day, index) => {
    const isFirstSunday = index === 0;
    const dateStr = `${year}-${pad(month)}-${pad(day)}`;
    const eventId = `evt_${year}_${pad(month)}_${pad(day)}`;

    events.push({
      id: eventId,
      date: dateStr,
      time: '10:00am - 11:45am',
      startTime: '10:00am',
      endTime: '11:45am',
      eventType: '主日',
      isCommunion: isFirstSunday,
      title: isFirstSunday ? `${month}月第一周圣餐主日崇拜` : `${month}月主日崇拜 (第${index + 1}周)`,
      isHighlighted: isFirstSunday,
      theme: isFirstSunday ? '在基督里合一与记念' : undefined,
      notes: isFirstSunday ? '备有圣餐礼，请招待员协助分发圣餐杯盘。' : undefined,
      assignments: {
        speaker: null,
        chairman: null,
        worship_leader_1: null,
        vocal_1: null,
        band_drum: null,
        band_bass: null,
        band_guitar: null,
        keyboard_piano: null,
        keyboard_synth: null,
        pa_lighting_1: null,
        projection: null,
        virtual_audio: null,
        camera_1: null,
        checkin_1: null,
        usher_1: null,
        usher_2: null,
        usher_3: null,
        usher_4: null,
        cleaning_zone_1: null,
      },
    });
  });

  // 2. Generate the Last Friday Prayer Meeting
  if (fridays.length > 0) {
    const lastFridayDay = fridays[fridays.length - 1];
    const dateStr = `${year}-${pad(month)}-${pad(lastFridayDay)}`;
    const eventId = `evt_${year}_${pad(month)}_${pad(lastFridayDay)}_prayer`;

    events.push({
      id: eventId,
      date: dateStr,
      time: '8:00pm - 9:30pm',
      startTime: '8:00pm',
      endTime: '9:30pm',
      eventType: '星期五祷告会',
      isCommunion: false,
      title: '月终全教会守望祷告会',
      isHighlighted: true,
      highlightReason: '月末全教会守望祷告会 (8:00pm - 9:30pm)',
      theme: '同心合意，专心祷告',
      notes: '晚上8:00pm准时开始，请服侍人员提前15分钟到场预备。',
      assignments: {
        speaker: null,
        chairman: null,
        worship_leader_1: null,
        keyboard_piano: null,
        pa_lighting_1: null,
        projection: null,
        virtual_audio: null,
        usher_1: null,
        cleaning_zone_1: null,
      },
    });
  }

  // Sort events chronologically
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Get the 5-month window around the current month:
 * [Current Month - 2, Current Month - 1, Current Month, Current Month + 1, Current Month + 2]
 */
export function getRosterWindowMonths(baseDate: Date = new Date()): {
  months: string[];
  currentMonth: string;
} {
  const months: string[] = [];
  const currentYear = baseDate.getFullYear();
  const currentMonthIdx = baseDate.getMonth(); // 0-indexed

  // 3-month window: [Previous Month, Current Month, Next Month]
  for (let offset = -1; offset <= 1; offset++) {
    const d = new Date(currentYear, currentMonthIdx + offset, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    months.push(`${y}-${m}`);
  }

  const currentMonth = `${currentYear}-${String(currentMonthIdx + 1).padStart(2, '0')}`;
  return { months, currentMonth };
}
