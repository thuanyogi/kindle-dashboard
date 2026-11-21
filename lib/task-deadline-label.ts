export interface TaskBadge {
  text: string;
  // Emphasised badges (overdue, due today, in progress) render filled black.
  urgent: boolean;
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// Calendar date (YYYY-MM-DD) of an instant in Vietnam, matching the task filter.
export function vietnamDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

const dayNumber = (date: string) => {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

// Deadline takes precedence over status; tasks without a due date keep their status tag.
export function taskBadge(
  task: { dueDate: string | null; status: string; tag?: string },
  today: string = vietnamDateString(),
): TaskBadge | null {
  if (task.dueDate && /^\d{4}-\d{2}-\d{2}/.test(task.dueDate)) {
    const diff = dayNumber(task.dueDate) - dayNumber(today);
    if (diff < 0) return { text: `Quá hạn ${-diff} ngày`, urgent: true };
    if (diff === 0) return { text: "Hôm nay", urgent: true };
    if (diff === 1) return { text: "Ngày mai", urgent: false };
    const [, m, d] = task.dueDate.slice(0, 10).split("-").map(Number);
    const weekday = WEEKDAYS[new Date(dayNumber(task.dueDate) * 86400000).getUTCDay()];
    return { text: diff < 7 ? `${weekday} ${d}/${m}` : `${d}/${m}`, urgent: false };
  }
  return task.tag ? { text: task.tag, urgent: task.status === "Doing" } : null;
}
