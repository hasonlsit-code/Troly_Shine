import type { UserSchedule } from "./types";

export interface ScheduleStatus {
  greeting: string;
  badge: string;
  hint: string;
  timeText: string;
  dateText: string;
  dayName: string;
}

const WEEKDAYS_VI = [
  "Chủ nhật",
  "Thứ 2",
  "Thứ 3",
  "Thứ 4",
  "Thứ 5",
  "Thứ 6",
  "Thứ 7",
];

function toMinutes(hhmm: string, fallback: number): number {
  const parts = hhmm.split(":");
  if (parts.length !== 2) return fallback;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallback;
  return h * 60 + m;
}

export function getScheduleStatus(
  schedule: UserSchedule,
  now: Date = new Date()
): ScheduleStatus {
  // Format consistently for Asia/Ho_Chi_Minh when supported
  const vnParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const partMap = Object.fromEntries(vnParts.map((p) => [p.type, p.value]));
  const hour = Number(partMap.hour ?? now.getHours());
  const minute = Number(partMap.minute ?? now.getMinutes());
  const totalMin = hour * 60 + minute;

  const weekdayShort = partMap.weekday ?? "";
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayIndex = dayMap[weekdayShort] ?? now.getDay();
  const dayName = WEEKDAYS_VI[dayIndex] ?? "Hôm nay";
  const timeText = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const dateText = `${dayName}, ${partMap.day}/${partMap.month}/${partMap.year}`;

  const commuteMin = toMinutes(schedule.commuteTime, 7 * 60 + 30);
  const workStart = toMinutes(schedule.weekdayStart, 9 * 60);
  const workEnd = toMinutes(schedule.weekdayEnd, 17 * 60);
  const satStart = toMinutes(schedule.saturdayStart, 9 * 60);
  const satEnd = toMinutes(schedule.saturdayEnd, 12 * 60);

  let greeting = "Chào anh Shin";
  if (hour >= 5 && hour < 11) greeting = "Chào buổi sáng anh Shin";
  else if (hour >= 11 && hour < 14) greeting = "Chào buổi trưa anh Shin";
  else if (hour >= 14 && hour < 18) greeting = "Chào buổi chiều anh Shin";
  else if (hour >= 18 && hour < 22) greeting = "Chào buổi tối anh Shin";
  else greeting = "Khuya rồi anh Shin ơi";

  const isWeekday = dayIndex >= 1 && dayIndex <= 5;
  const isSaturday = dayIndex === 6;

  if (totalMin >= 23 * 60 || totalMin < 5 * 60) {
    return {
      greeting,
      badge: "Giờ nghỉ ngơi • Ưu tiên ngủ đủ",
      hint: "Đừng thức khuya quá nhé anh, mai còn dậy sớm nữa đấy.",
      timeText,
      dateText,
      dayName,
    };
  }

  if ((isWeekday || isSaturday) && totalMin >= 5 * 60 && totalMin < commuteMin) {
    return {
      greeting,
      badge: `Sắp đi làm (${schedule.commuteTime})`,
      hint: "Chuẩn bị gọn gàng rồi nghe nhanh điểm tin AI trên đường đi làm nhé anh!",
      timeText,
      dateText,
      dayName,
    };
  }

  if ((isWeekday || isSaturday) && totalMin >= commuteMin && totalMin < workStart) {
    return {
      greeting,
      badge: "Đang di chuyển / Chuẩn bị vào ca",
      hint: "Anh bật Voice Call hoặc nghe tóm tắt điểm tin sáng cho đỡ chán đường nhé.",
      timeText,
      dateText,
      dayName,
    };
  }

  if (isWeekday && totalMin >= workStart && totalMin < workEnd) {
    return {
      greeting,
      badge: `Giờ làm việc (${schedule.weekdayStart}–${schedule.weekdayEnd})`,
      hint: "Cần tra cứu nhanh, viết content hay giải bài toán UI/code cứ nhắn em.",
      timeText,
      dateText,
      dayName,
    };
  }

  if (isSaturday && totalMin >= satStart && totalMin < satEnd) {
    return {
      greeting,
      badge: `Ca sáng Thứ 7 (${schedule.saturdayStart}–${schedule.saturdayEnd})`,
      hint: "Cố nốt buổi sáng là chiều Thứ 7 tự do nghỉ ngơi & làm dự án riêng rồi!",
      timeText,
      dateText,
      dayName,
    };
  }

  if (dayIndex === 0 || (isSaturday && totalMin >= satEnd)) {
    return {
      greeting,
      badge: "Cuối tuần tự do",
      hint: "Thời gian tuyệt vời để ngủ bù, nghe nhạc, edit video hoặc dựng ý tưởng app mới.",
      timeText,
      dateText,
      dayName,
    };
  }

  return {
    greeting,
    badge: "Sau giờ làm • Thời gian cá nhân",
    hint: "Tối nay anh dành chút thời gian cho đồ án, edit video rồi đi ngủ sớm nha.",
    timeText,
    dateText,
    dayName,
  };
}
