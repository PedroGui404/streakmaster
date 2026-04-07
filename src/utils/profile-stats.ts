import type { Objective, ObjectiveDateStatus } from "@/src/services/storage";

function addCalendarDays(dateString: string, delta: number): string {
  const [y, mo, da] = dateString.split("-").map(Number);
  const date = new Date(y, mo - 1, da);
  date.setDate(date.getDate() + delta);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** Maior sequência consecutiva de dias "concluido" (calendário) para um objetivo. */
export function maxHistoricalStreakForObjective(
  checkedDates: Record<string, ObjectiveDateStatus>,
): number {
  const dates = Object.entries(checkedDates)
    .filter(([, s]) => s === "concluido")
    .map(([d]) => d)
    .sort((a, b) => a.localeCompare(b));

  if (dates.length === 0) {
    return 0;
  }

  let maxRun = 0;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = dates[i - 1]!;
    const curr = dates[i]!;
    if (addCalendarDays(prev, 1) === curr) {
      run += 1;
    } else {
      maxRun = Math.max(maxRun, run);
      run = 1;
    }
  }
  return Math.max(maxRun, run);
}

export function maxHistoricalStreakAcrossObjectives(objectives: Objective[]): number {
  return objectives.reduce(
    (acc, o) => Math.max(acc, maxHistoricalStreakForObjective(o.checkedDates)),
    0,
  );
}
