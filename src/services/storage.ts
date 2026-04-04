import AsyncStorage from "@react-native-async-storage/async-storage";

const OBJECTIVES_STORAGE_KEY = "@streakmaster/objectives";

export const FREE_PLAN_MAX_OBJECTIVES = 2;

export const PRO_FEATURE_MESSAGE =
  "No plano gratuito voce pode ter no maximo 2 objetivos. Assine o Pro para criar sem limite.";

export type Objective = {
  id: string;
  name: string;
  color: string;
  iconSVGDefault: string;
  /** Categoria atribuída pela IA (onboarding) ou vazia em objetivos antigos. */
  category?: string;
  checkedDates: Record<string, ObjectiveDateStatus>;
  /** Registos por data (check-in após concluir). */
  dayRecords?: Record<string, DayCheckInRecord>;
};

type CreateObjectiveInput = Omit<Objective, "checkedDates"> & {
  checkedDates?: Record<string, ObjectiveDateStatus>;
};

export type ObjectiveDateStatus = "concluido" | "falho";

/** Registro de check-in (texto + partilha com comunidade) por data YYYY-MM-DD. */
export type DayCheckInRecord = {
  text: string;
  isPublic: boolean;
};

function normalizeDayRecords(
  raw: unknown,
): Record<string, DayCheckInRecord> | undefined {
  if (!raw || typeof raw !== "object") {
    return undefined;
  }

  const out: Record<string, DayCheckInRecord> = {};

  Object.entries(raw as Record<string, unknown>).forEach(([date, value]) => {
    if (!value || typeof value !== "object") {
      return;
    }
    const o = value as Record<string, unknown>;
    if (typeof o.text !== "string") {
      return;
    }
    out[date] = {
      text: o.text,
      isPublic: o.isPublic === true,
    };
  });

  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeCheckedDates(
  checkedDates: Record<string, unknown> | undefined,
): Record<string, ObjectiveDateStatus> {
  if (!checkedDates || typeof checkedDates !== "object") {
    return {};
  }

  const normalized: Record<string, ObjectiveDateStatus> = {};

  Object.entries(checkedDates).forEach(([date, value]) => {
    if (value === "concluido" || value === "falho") {
      normalized[date] = value;
      return;
    }

    if (value === true) {
      normalized[date] = "concluido";
      return;
    }

    if (value === false) {
      normalized[date] = "falho";
    }
  });

  return normalized;
}

export async function getObjectives(): Promise<Objective[]> {
  try {
    const rawValue = await AsyncStorage.getItem(OBJECTIVES_STORAGE_KEY);

    if (!rawValue) {
      return [];
    }

    const parsed = JSON.parse(rawValue) as Objective[];
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map((objective) => ({
      ...objective,
      category:
        typeof objective.category === "string" && objective.category.trim().length > 0
          ? objective.category.trim()
          : undefined,
      checkedDates: normalizeCheckedDates(
        objective.checkedDates as unknown as Record<string, unknown>,
      ),
      dayRecords: normalizeDayRecords(objective.dayRecords),
    }));
  } catch {
    return [];
  }
}

export async function saveObjectives(objectives: Objective[]): Promise<void> {
  await AsyncStorage.setItem(
    OBJECTIVES_STORAGE_KEY,
    JSON.stringify(objectives),
  );
}

export async function addObjective(
  objective: CreateObjectiveInput,
): Promise<Objective[]> {
  const currentObjectives = await getObjectives();
  if (currentObjectives.length >= FREE_PLAN_MAX_OBJECTIVES) {
    throw new Error(PRO_FEATURE_MESSAGE);
  }

  const newObjective: Objective = {
    ...objective,
    checkedDates: objective.checkedDates ?? {},
  };

  const updatedObjectives = [...currentObjectives, newObjective];
  await saveObjectives(updatedObjectives);

  return updatedObjectives;
}

export async function deleteObjective(objectiveId: string): Promise<Objective[]> {
  const currentObjectives = await getObjectives();
  const updatedObjectives = currentObjectives.filter(
    (o) => String(o.id) !== String(objectiveId),
  );
  await saveObjectives(updatedObjectives);
  return updatedObjectives;
}

export async function updateObjective(
  objectiveId: string,
  changes: Partial<Omit<Objective, "id">>,
): Promise<Objective[]> {
  const currentObjectives = await getObjectives();

  const updatedObjectives = currentObjectives.map((objective) => {
    if (objective.id !== objectiveId) {
      return objective;
    }

    return {
      ...objective,
      ...changes,
      checkedDates: changes.checkedDates ?? objective.checkedDates ?? {},
      dayRecords:
        changes.dayRecords !== undefined
          ? changes.dayRecords
          : objective.dayRecords,
    };
  });

  await saveObjectives(updatedObjectives);
  return updatedObjectives;
}
