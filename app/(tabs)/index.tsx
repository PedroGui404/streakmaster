import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Calendar, type DateData } from "react-native-calendars";
import { useRouter } from "expo-router";
import LottieView from "lottie-react-native";

import {
  addObjective,
  getObjectives,
  PRO_FEATURE_MESSAGE,
  type Objective,
  type ObjectiveDateStatus,
  updateObjective,
} from "@/src/services/storage";
import {
  CheckStatusIcon,
  FailStatusIcon,
} from "@/src/components/status-icons";
import { useGamification } from "@/src/hooks/useGamification";

function getTodayDateString() {
  return new Date().toISOString().split("T")[0];
}

export default function HomeScreen() {
  const router = useRouter();
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(
    null,
  );
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  const [isStatusModalVisible, setIsStatusModalVisible] = useState(false);
  const [isCreateObjectiveModalVisible, setIsCreateObjectiveModalVisible] =
    useState(false);
  const [newObjectiveName, setNewObjectiveName] = useState("");
  const [isConfettiVisible, setIsConfettiVisible] = useState(false);
  const [resultAnimationType, setResultAnimationType] = useState<
    "concluido" | "naoconcluido" | null
  >(null);

  useEffect(() => {
    const loadObjectives = async () => {
      const data = await getObjectives();

      if (data.length === 0) {
        try {
          const created = await addObjective({
            id: "default-objective",
            name: "Objetivo Principal",
            color: "#2563EB",
            iconSVGDefault: "check",
          });
          setObjectives(created);
          setSelectedObjectiveId(created[0]?.id ?? null);
        } catch (error) {
          if (error instanceof Error && error.message === PRO_FEATURE_MESSAGE) {
            Alert.alert("Recurso Pro", PRO_FEATURE_MESSAGE, [
              { text: "Ver planos", onPress: () => router.push("/premium") },
              { text: "Ok", style: "cancel" },
            ]);
          }
        }
        return;
      }

      setObjectives(data);
      setSelectedObjectiveId(data[0].id);
    };

    void loadObjectives();
  }, []);

  const selectedObjective = useMemo(
    () => objectives.find((objective) => objective.id === selectedObjectiveId),
    [objectives, selectedObjectiveId],
  );
  const gamification = useGamification(selectedObjective?.checkedDates);

  const handleDayPress = (day: DateData) => {
    if (!selectedObjective) {
      return;
    }

    const selectedDay = day.dateString;
    const today = getTodayDateString();

    // Future dates are not interactive for completion tracking.
    if (selectedDay > today) {
      return;
    }

    setPendingDate(selectedDay);
    setIsStatusModalVisible(true);
  };

  const saveDateStatus = async (status: ObjectiveDateStatus) => {
    if (!selectedObjective || !pendingDate) {
      setIsStatusModalVisible(false);
      return;
    }

    const nextCheckedDates = {
      ...selectedObjective.checkedDates,
      [pendingDate]: status,
    };

    const updatedObjectives = await updateObjective(selectedObjective.id, {
      checkedDates: nextCheckedDates,
    });

    setObjectives(updatedObjectives);
    setIsStatusModalVisible(false);
    setPendingDate(null);

    if (status === "concluido") {
      setResultAnimationType("concluido");
      setIsConfettiVisible(true);
      setTimeout(() => {
        setIsConfettiVisible(false);
        setResultAnimationType(null);
      }, 2200);
      return;
    }

    setResultAnimationType("naoconcluido");
    setIsConfettiVisible(true);
    setTimeout(() => {
      setIsConfettiVisible(false);
      setResultAnimationType(null);
    }, 2200);
  };

  const closeModal = () => {
    setIsStatusModalVisible(false);
    setPendingDate(null);
  };

  const createObjective = async () => {
    const name = newObjectiveName.trim();
    if (!name) {
      Alert.alert("Nome obrigatorio", "Informe um nome para o objetivo.");
      return;
    }

    const palette = ["#2563EB", "#7C3AED", "#EA580C", "#0891B2", "#16A34A"];
    const color = palette[Math.floor(Math.random() * palette.length)];

    try {
      const updated = await addObjective({
        id: `objective-${Date.now()}`,
        name,
        color,
        iconSVGDefault: "check",
      });
      setObjectives(updated);
      setSelectedObjectiveId(updated[updated.length - 1]?.id ?? null);
      setNewObjectiveName("");
      setIsCreateObjectiveModalVisible(false);
    } catch (error) {
      if (error instanceof Error && error.message === PRO_FEATURE_MESSAGE) {
        Alert.alert("Recurso Pro", PRO_FEATURE_MESSAGE, [
          { text: "Ver planos", onPress: () => router.push("/premium") },
          { text: "Ok", style: "cancel" },
        ]);
        return;
      }

      Alert.alert("Erro", "Nao foi possivel criar o objetivo.");
    }
  };

  const buildDateData = (date: { dateString: string; day: number; month: number; year: number }): DateData => {
    const timestamp = new Date(`${date.dateString}T00:00:00`).getTime();
    return {
      dateString: date.dateString,
      day: date.day,
      month: date.month,
      year: date.year,
      timestamp,
    };
  };

  return (
    <View style={styles.container}>
      <View style={styles.gamificationCard}>
        <View style={styles.gamificationTopRow}>
          <Text style={styles.streakText}>🔥 Streak atual: {gamification.currentStreak} dias</Text>
          <Text style={styles.levelBadge}>Nivel {gamification.level}</Text>
        </View>
        <Text style={styles.xpText}>
          XP Total: {gamification.xpTotal} | Progresso: {gamification.xpInCurrentLevel}/{gamification.xpRangeCurrentLevel}
        </Text>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(gamification.levelProgress * 100)}%` },
            ]}
          />
        </View>
      </View>

      <View style={styles.calendarWrapper}>
        <Calendar
          current={new Date().toISOString().slice(0, 10)}
          enableSwipeMonths
          dayComponent={({ date }) => {
            if (!date) {
              return <View style={styles.dayContainer} />;
            }

            const status = selectedObjective?.checkedDates?.[date.dateString];
            const isFuture = date.dateString > getTodayDateString();

            return (
              <Pressable
                style={[styles.dayContainer, isFuture && styles.dayContainerFuture]}
                onPress={() => {
                  handleDayPress(buildDateData(date));
                }}
              >
                <Text style={styles.dayText}>{date.day}</Text>
                {status === "concluido" ? (
                  <CheckStatusIcon />
                ) : status === "falho" ? (
                  <FailStatusIcon />
                ) : (
                  <View style={styles.iconPlaceholder} />
                )}
              </Pressable>
            );
          }}
        />
      </View>

      <View style={styles.objectivesSection}>
        <View style={styles.objectivesHeader}>
          <Text style={styles.objectivesTitle}>Objetivos</Text>
          <View style={styles.objectivesActions}>
            <Pressable onPress={() => setIsCreateObjectiveModalVisible(true)}>
              <Text style={styles.addObjectiveLink}>+ Novo objetivo</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/premium")}>
              <Text style={styles.proLink}>Ver planos Pro</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.objectivesScrollContent}
        >
          {objectives.map((objective) => {
            const isSelected = objective.id === selectedObjectiveId;

            return (
              <Pressable
                key={objective.id}
                style={[
                  styles.objectiveChip,
                  isSelected && {
                    backgroundColor: objective.color,
                    borderColor: objective.color,
                  },
                ]}
                onPress={() => setSelectedObjectiveId(objective.id)}
              >
                <Text
                  style={[
                    styles.objectiveChipText,
                    isSelected && styles.objectiveChipTextSelected,
                  ]}
                >
                  {objective.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {objectives.length === 0 ? (
          <Text style={styles.emptyText}>
            Nenhum objetivo encontrado. Crie um objetivo para visualizar no
            calendario.
          </Text>
        ) : null}
      </View>

      <Modal
        visible={isStatusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {selectedObjective
                ? `Voce concluiu ${selectedObjective.name} hoje?`
                : "Voce concluiu este objetivo hoje?"}
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.modalYesButton]}
                onPress={() => {
                  void saveDateStatus("concluido");
                }}
              >
                <Text style={styles.modalButtonText}>Sim</Text>
              </Pressable>

              <Pressable
                style={[styles.modalButton, styles.modalNoButton]}
                onPress={() => {
                  void saveDateStatus("falho");
                }}
              >
                <Text style={styles.modalButtonText}>Nao</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isCreateObjectiveModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsCreateObjectiveModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Criar novo objetivo</Text>
            <TextInput
              value={newObjectiveName}
              onChangeText={setNewObjectiveName}
              placeholder="Ex: Treinar 30 minutos"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.modalNoButton]}
                onPress={() => setIsCreateObjectiveModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalYesButton]}
                onPress={() => {
                  void createObjective();
                }}
              >
                <Text style={styles.modalButtonText}>Criar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={isConfettiVisible} transparent animationType="fade">
        <View style={styles.confettiOverlay}>
          <LottieView
            source={
              resultAnimationType === "concluido"
                ? require("@/assets/gifs/concluido.json")
                : require("@/assets/gifs/naoconcluido.json")
            }
            autoPlay
            loop={false}
            style={styles.confettiAnimation}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  gamificationCard: {
    backgroundColor: "#111827",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  gamificationTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  streakText: {
    color: "#F9FAFB",
    fontWeight: "700",
    fontSize: 15,
  },
  levelBadge: {
    color: "#111827",
    backgroundColor: "#F59E0B",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontWeight: "700",
    fontSize: 12,
  },
  xpText: {
    color: "#E5E7EB",
    fontSize: 12,
    marginBottom: 8,
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "#374151",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#22C55E",
    borderRadius: 999,
  },
  calendarWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  dayContainer: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 2,
  },
  dayContainerFuture: {
    opacity: 0.45,
  },
  dayText: {
    fontSize: 13,
    color: "#1f2937",
  },
  iconPlaceholder: {
    width: 18,
    height: 18,
  },
  objectivesSection: {
    marginTop: 16,
  },
  objectivesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  objectivesActions: {
    alignItems: "flex-end",
    gap: 6,
  },
  addObjectiveLink: {
    color: "#059669",
    fontSize: 13,
    fontWeight: "700",
  },
  objectivesTitle: {
    fontSize: 16,
    fontWeight: "600",
  },
  proLink: {
    color: "#2563EB",
    fontSize: 13,
    fontWeight: "700",
  },
  objectivesScrollContent: {
    paddingRight: 12,
    gap: 8,
  },
  objectiveChip: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#f7f7f7",
  },
  objectiveChipText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  objectiveChipTextSelected: {
    color: "#fff",
  },
  emptyText: {
    marginTop: 10,
    color: "#666",
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  modalTitle: {
    fontSize: 16,
    color: "#111827",
    fontWeight: "600",
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  modalYesButton: {
    backgroundColor: "#14A44D",
  },
  modalNoButton: {
    backgroundColor: "#D93025",
  },
  modalButtonText: {
    color: "#fff",
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    color: "#111827",
  },
  confettiOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    pointerEvents: "none",
  },
  confettiAnimation: {
    width: "100%",
    height: "100%",
  },
});
