import { useMemo } from "react";

import type { ObjectiveDateStatus } from "@/src/services/storage";

type UseGamificationResult = {
  currentStreak: number;
  xpTotal: number;
  level: number;
  levelMinXp: number;
  levelMaxXp: number;
  xpInCurrentLevel: number;
  xpRangeCurrentLevel: number;
  levelProgress: number;
};

type LevelRange = {
  level: number;
  minXp: number;
  maxXp: number;
};

function getTodayDateString() {
  return new Date().toISOString().split("T")[0];
}

function getPreviousDateString(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - 1);
  return date.toISOString().split("T")[0];
}

function getLevelRange(xpTotal: number): LevelRange {
  if (xpTotal <= 100) {
    return { level: 1, minXp: 0, maxXp: 100 };
  }

  if (xpTotal <= 300) {
    return { level: 2, minXp: 101, maxXp: 300 };
  }

  if (xpTotal <= 600) {
    return { level: 3, minXp: 301, maxXp: 600 };
  }

  const extraXp = xpTotal - 600;
  const block = Math.floor(extraXp / 300);
  const level = 4 + block;
  const minXp = 601 + block * 300;
  const maxXp = minXp + 299;

  return { level, minXp, maxXp };
}

export function useGamification(
  checkedDates: Record<string, ObjectiveDateStatus> | undefined,
): UseGamificationResult {
  return useMemo(() => {
    const safeCheckedDates = checkedDates ?? {};
    const statuses = Object.values(safeCheckedDates);

    const concludedCount = statuses.filter(
      (status) => status === "concluido",
    ).length;
    const failedCount = statuses.filter((status) => status === "falho").length;

    const xpTotal = concludedCount * 10 - failedCount * 5;

    let currentStreak = 0;
    let cursor = getTodayDateString();

    while (safeCheckedDates[cursor] === "concluido") {
      currentStreak += 1;
      cursor = getPreviousDateString(cursor);
    }

    const levelRange = getLevelRange(xpTotal);
    const xpRangeCurrentLevel = levelRange.maxXp - levelRange.minXp + 1;
    const xpInCurrentLevel = Math.max(0, xpTotal - levelRange.minXp + 1);
    const levelProgress = Math.max(
      0,
      Math.min(1, xpInCurrentLevel / xpRangeCurrentLevel),
    );

    return {
      currentStreak,
      xpTotal,
      level: levelRange.level,
      levelMinXp: levelRange.minXp,
      levelMaxXp: levelRange.maxXp,
      xpInCurrentLevel,
      xpRangeCurrentLevel,
      levelProgress,
    };
  }, [checkedDates]);
}
