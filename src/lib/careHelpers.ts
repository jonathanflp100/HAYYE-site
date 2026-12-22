import type { CarePlanItem, CareReminder, HabitLog } from '../types';

export const WEEKDAYS_PT: { key: string; short: string; jsDay: number }[] = [
  { key: 'dom', short: 'Dom', jsDay: 0 },
  { key: 'seg', short: 'Seg', jsDay: 1 },
  { key: 'ter', short: 'Ter', jsDay: 2 },
  { key: 'qua', short: 'Qua', jsDay: 3 },
  { key: 'qui', short: 'Qui', jsDay: 4 },
  { key: 'sex', short: 'Sex', jsDay: 5 },
  { key: 'sab', short: 'Sáb', jsDay: 6 },
];

export function toLocalDateKey(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLogDateKey(log: HabitLog): string {
  if (log.log_date && /^\d{4}-\d{2}-\d{2}/.test(log.log_date)) {
    return log.log_date.slice(0, 10);
  }
  const raw = log.logged_at || log.created_at;
  if (!raw) return '';
  return toLocalDateKey(raw);
}

export function normalizeReminderDays(days: string[] | string | null | undefined): string[] {
  if (Array.isArray(days)) {
    return days.map((d) => String(d).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof days === 'string') {
    return days
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

export function computeDailyProgress(
  items: CarePlanItem[],
  logs: HabitLog[],
  dateKey = toLocalDateKey(new Date())
): { percent: number; completedCount: number; totalItems: number; byItem: Record<string, number> } {
  const byItem: Record<string, number> = {};
  logs.forEach((log) => {
    if (getLogDateKey(log) === dateKey) {
      byItem[log.care_plan_item_id] =
        (byItem[log.care_plan_item_id] || 0) + (Number(log.value) || 0);
    }
  });

  if (items.length === 0) {
    return { percent: 0, completedCount: 0, totalItems: 0, byItem };
  }

  let pctSum = 0;
  let completedCount = 0;

  items.forEach((item) => {
    const target = Math.max(1, Number(item.target) || 1);
    const current = Math.max(0, byItem[item.id] || 0);
    const itemPct = Math.min(100, (current / target) * 100);
    pctSum += itemPct;
    if (current >= target) {
      completedCount += 1;
    }
  });

  return {
    percent: Math.round(pctSum / items.length),
    completedCount,
    totalItems: items.length,
    byItem,
  };
}

export function buildWeeklyChartData(
  items: CarePlanItem[],
  logs: HabitLog[]
): { dayLabel: string; dateKey: string; percent: number; logsCount: number }[] {
  const result: { dayLabel: string; dateKey: string; percent: number; logsCount: number }[] = [];
  const today = new Date();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = toLocalDateKey(d);
    const weekday = WEEKDAYS_PT.find((w) => w.jsDay === d.getDay())?.short || '';
    const dayLogs = logs.filter((l) => getLogDateKey(l) === key);
    const progress = computeDailyProgress(items, dayLogs, key);

    const percent =
      items.length > 0
        ? progress.percent
        : Math.min(100, dayLogs.length * 25);

    result.push({
      dayLabel: offset === 0 ? 'Hoje' : weekday,
      dateKey: key,
      percent,
      logsCount: dayLogs.length,
    });
  }

  return result;
}

const FIRED_STORAGE_KEY = 'hayye_fired_reminders';

function wasFiredRecently(id: string, minuteStamp: string): boolean {
  try {
    const raw = sessionStorage.getItem(FIRED_STORAGE_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw) as Record<string, string>;
    return map[id] === minuteStamp;
  } catch {
    return false;
  }
}

function markFired(id: string, minuteStamp: string): void {
  try {
    const raw = sessionStorage.getItem(FIRED_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[id] = minuteStamp;
    sessionStorage.setItem(FIRED_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

async function triggerLocalPwaNotification(title: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions = {
    body: 'Lembrete do seu cuidado diário na HAYYE.',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `hayye-reminder-${title}`,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(`HAYYE · ${title}`, options);
        return;
      }
    }
    new Notification(`HAYYE · ${title}`, options);
  } catch {
    // ignore notification errors in restricted contexts
  }
}

export function checkAndFireDueReminders(reminders: CareReminder[]): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const now = new Date();
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const todayKey = WEEKDAYS_PT.find((w) => w.jsDay === now.getDay())?.key || '';
  const minuteStamp = `${toLocalDateKey(now)}_${currentHHMM}`;

  reminders.forEach((rem) => {
    if (!rem.active) return;
    const remTime = (rem.time || '').slice(0, 5);
    if (remTime !== currentHHMM) return;

    const days = normalizeReminderDays(rem.days);
    if (days.length > 0 && !days.includes(todayKey)) return;

    if (!wasFiredRecently(rem.id, minuteStamp)) {
      markFired(rem.id, minuteStamp);
      void triggerLocalPwaNotification(rem.title);
    }
  });
}
