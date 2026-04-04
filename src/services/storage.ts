import AsyncStorage from "@react-native-async-storage/async-storage";

const OBJECTIVES_STORAGE_KEY = "@streakmaster/objectives";
const FREE_PLAN_MAX_OBJECTIVES = 1;
export const PRO_FEATURE_MESSAGE =
  "Recurso Pro: no plano gratuito voce pode criar apenas 1 objetivo.";

export type Objective = {
  id: string;
  name: string;
  color: string;
  iconSVGDefault: string;
  checkedDates: Record<string, ObjectiveDateStatus>;
};

type CreateObjectiveInput = Omit<Objective, "checkedDates"> & {
  checkedDates?: Record<string, ObjectiveDateStatus>;
};

export type ObjectiveDateStatus = "concluido" | "falho";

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
      checkedDates: normalizeCheckedDates(
        objective.checkedDates as unknown as Record<string, unknown>,
      ),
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
    };
  });

  await saveObjectives(updatedObjectives);
  return updatedObjectives;
}
