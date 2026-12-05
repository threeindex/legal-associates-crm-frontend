import { addDays, parseDate, toISODate } from './format';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const FREQUENCIES = ['Monthly', 'Quarterly', 'Half-yearly', 'Annual', 'Custom'];

const STEP = { Monthly: 1, Quarterly: 3, 'Half-yearly': 6, Annual: 12 };
// Financial year in India starts in April (month index 3).
const ANCHOR = { Monthly: 0, Quarterly: 0, 'Half-yearly': 3, Annual: 3 };

function absMonth(d) {
  return d.getFullYear() * 12 + d.getMonth();
}

function fromAbs(abs) {
  return new Date(Math.floor(abs / 12), abs % 12, 1);
}

function fyLabel(startYear) {
  return `FY ${startYear}-${String(startYear + 1).slice(2)}`;
}

function labelFor(frequency, start, end) {
  if (frequency === 'Monthly') return `${MON[start.getMonth()]} ${start.getFullYear()}`;
  if (frequency === 'Quarterly') {
    return `${MON[start.getMonth()]} to ${MON[end.getMonth()]} ${end.getFullYear()}`;
  }
  if (frequency === 'Half-yearly') {
    const fyStart = start.getMonth() >= 3 ? start.getFullYear() : start.getFullYear() - 1;
    return `${start.getMonth() === 3 ? 'H1' : 'H2'} ${fyLabel(fyStart)}`;
  }
  if (frequency === 'Annual') {
    const fyStart = start.getMonth() >= 3 ? start.getFullYear() : start.getFullYear() - 1;
    return fyLabel(fyStart);
  }
  return `${MON[start.getMonth()]} ${start.getFullYear()} to ${MON[end.getMonth()]} ${end.getFullYear()}`;
}

/** Periods whose end falls between `from` and `to` (inclusive). */
export function generatePeriods({ frequency, customMonths = 3, effectiveFrom, from, to }) {
  const step = frequency === 'Custom' ? Math.max(1, Number(customMonths) || 1) : STEP[frequency];
  const anchor =
    frequency === 'Custom'
      ? absMonth(parseDate(effectiveFrom || from)) % step
      : ANCHOR[frequency] % step;
  const fromD = parseDate(from);
  const toD = parseDate(to);
  const periods = [];
  let startAbs = Math.floor((absMonth(fromD) - anchor) / step) * step + anchor;
  for (let guard = 0; guard < 120; guard += 1) {
    const start = fromAbs(startAbs);
    const endFirst = fromAbs(startAbs + step - 1);
    const end = new Date(endFirst.getFullYear(), endFirst.getMonth() + 1, 0);
    if (end > toD) break;
    if (end >= fromD) {
      periods.push({
        periodStart: toISODate(start),
        periodEnd: toISODate(end),
        label: labelFor(frequency, start, end),
      });
    }
    startAbs += step;
  }
  return periods;
}

/** Due date from configurable rule: N months after period end, on a given day of month. */
export function dueDateFor(periodEnd, rule = {}) {
  const { dueMonthsAfterEnd = 1, dueDay = 20 } = rule;
  const end = parseDate(periodEnd);
  const base = new Date(end.getFullYear(), end.getMonth() + dueMonthsAfterEnd, 1);
  const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(dueDay, last));
  return toISODate(base);
}

export function taskKey(registrationId, filingTypeId, periodStart) {
  return `${registrationId}|${filingTypeId}|${periodStart}`;
}

/**
 * Idempotent task generation. Returns only tasks that do not exist yet, keyed by
 * registration, filing type and period start.
 */
export function generateTasks({ schedule, filingType, existing = [], from, to }) {
  const rule = { dueMonthsAfterEnd: filingType.dueMonthsAfterEnd, dueDay: filingType.dueDay };
  const known = new Set(existing.map((r) => taskKey(r.registrationId, r.filingTypeId, r.periodStart)));
  const periods = generatePeriods({
    frequency: schedule.frequency,
    customMonths: schedule.customMonths,
    effectiveFrom: schedule.effectiveFrom,
    from: from > schedule.effectiveFrom ? from : schedule.effectiveFrom,
    to,
  });
  return periods
    .filter((p) => !known.has(taskKey(schedule.registrationId, schedule.filingTypeId, p.periodStart)))
    .map((p) => {
      const dueDate = dueDateFor(p.periodEnd, rule);
      return {
        registrationId: schedule.registrationId,
        clientId: schedule.clientId,
        branchId: schedule.branchId,
        scheduleId: schedule.id,
        filingTypeId: schedule.filingTypeId,
        period: p.label,
        periodStart: p.periodStart,
        periodEnd: p.periodEnd,
        dueDate,
        originalDueDate: dueDate,
        dueDateOverrideReason: null,
        status: 'Upcoming',
        assignedTo: schedule.assignedTo,
        filedOn: null,
        ackNumber: null,
        notes: [],
      };
    });
}

export function shiftWindow(isoDate, days) {
  return addDays(isoDate, days);
}
