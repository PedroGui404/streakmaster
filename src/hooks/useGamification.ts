import { useMemo } from "react";

import type { ObjectiveDateStatus } from "@/src/services/storage";

/** Data local YYYY-MM-DD (alinhada ao calendário do dispositivo). */
export function getCalendarTodayString(): string {
  const n = new Date();
  const y = n.getFullYear();
  const m = String(n.getMonth() + 1).padStart(2, "0");
  const d = String(n.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addCalendarDays(dateString: string, delta: number): string {
  const [y, mo, da] = dateString.split("-").map(Number);
  const date = new Date(y, mo - 1, da);
  date.setDate(date.getDate() + delta);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function getPreviousDateString(dateString: string): string {
  return addCalendarDays(dateString, -1);
}

/**
 * Bônus por ofensiva: +2 por dia consecutivo após o 1.º, máx. +20 (a partir do 10.º dia).
 * Streak 1 → 0 | 5 → +8 | 10+ → +20
 */
export function streakBonusXp(streakLength: number): number {
  if (streakLength <= 1) {
    return 0;
  }
  if (streakLength >= 10) {
    return 20;
  }
  return (streakLength - 1) * 2;
}

export function xpForConcluidoDay(streakLength: number): number {
  return 10 + streakBonusXp(streakLength);
}

export type GamificationHistoryEntry = {
  date: string;
  status: ObjectiveDateStatus;
  /** XP ganho nesse dia (0 em falho). */
  xpEarned: number;
};

export type UseGamificationResult = {
  /** Nível atual (começa em 1). */
  level: number;
  /** XP acumulado dentro do nível atual (0 até xpMaxForLevel exclusivo). */
  xpCurrent: number;
  /** XP necessário para passar ao próximo nível = nível atual × 150. */
  xpMaxForLevel: number;
  /** Soma de todo o XP ganho com check-ins (concluído). */
  totalXp: number;
  /** Dias consecutivos concluídos terminando hoje (ofensiva). */
  currentStreak: number;
  /** Histórico cronológico de check-ins com XP por dia. */
  checkInHistory: GamificationHistoryEntry[];
  /** 0–1 para barra de progresso no nível. */
  levelProgress: number;
};

type LevelState = {
  level: number;
  xpInLevel: number;
  xpForNext: number;
};

/**
 * Curva: para sair do nível L são necessários L × 150 XP (acumulados neste nível).
 */
function levelFromTotalXp(totalXp: number): LevelState {
  let level = 1;
  let remaining = totalXp;

  while (remaining >= level * 150) {
    remaining -= level * 150;
    level += 1;
  }

  return {
    level,
    xpInLevel: remaining,
    xpForNext: level * 150,
  };
}

function computeCurrentStreak(
  checkedDates: Record<string, ObjectiveDateStatus>,
  today: string,
): number {
  let streak = 0;
  let cursor = today;

  while (checkedDates[cursor] === "concluido") {
    streak += 1;
    cursor = getPreviousDateString(cursor);
  }

  return streak;
}

function buildHistoryAndTotalXp(
  checkedDates: Record<string, ObjectiveDateStatus>,
): { totalXp: number; checkInHistory: GamificationHistoryEntry[] } {
  const entries = Object.entries(checkedDates).filter(
    ([, s]) => s === "concluido" || s === "falho",
  );
  entries.sort(([a], [b]) => a.localeCompare(b));

  let streak = 0;
  let lastConcluidoDate: string | null = null;
  let totalXp = 0;
  const checkInHistory: GamificationHistoryEntry[] = [];

  for (const [date, status] of entries) {
    if (status === "falho") {
      streak = 0;
      lastConcluidoDate = null;
      checkInHistory.push({ date, status, xpEarned: 0 });
      continue;
    }

    if (lastConcluidoDate && addCalendarDays(lastConcluidoDate, 1) === date) {
      streak += 1;
    } else {
      streak = 1;
    }

    lastConcluidoDate = date;
    const xpEarned = xpForConcluidoDay(streak);
    totalXp += xpEarned;
    checkInHistory.push({ date, status: "concluido", xpEarned });
  }

  return { totalXp, checkInHistory };
}

function getObjectiveTotalXp(
  checkedDates: Record<string, ObjectiveDateStatus>,
): number {
  return buildHistoryAndTotalXp(checkedDates).totalXp;
}

/** Nível (1+) a partir da soma de XP de todos os objetivos. */
export function getCombinedLevelFromObjectives(
  objectives: { checkedDates: Record<string, ObjectiveDateStatus> }[],
): number {
  let sum = 0;
  for (const o of objectives) {
    sum += getObjectiveTotalXp(o.checkedDates);
  }
  return levelFromTotalXp(sum).level;
}

export function useGamification(
  checkedDates: Record<string, ObjectiveDateStatus> | undefined,
): UseGamificationResult {
  return useMemo(() => {
    const safe = checkedDates ?? {};
    const today = getCalendarTodayString();

    const { totalXp, checkInHistory } = buildHistoryAndTotalXp(safe);
    const { level, xpInLevel, xpForNext } = levelFromTotalXp(totalXp);
    const currentStreak = computeCurrentStreak(safe, today);

    const levelProgress =
      xpForNext > 0 ? Math.max(0, Math.min(1, xpInLevel / xpForNext)) : 0;

    return {
      level,
      xpCurrent: xpInLevel,
      xpMaxForLevel: xpForNext,
      totalXp,
      currentStreak,
      checkInHistory,
      levelProgress,
    };
  }, [checkedDates]);
}
