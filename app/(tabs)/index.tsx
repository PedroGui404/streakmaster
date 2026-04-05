import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Calendar, type DateData } from "react-native-calendars";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import LottieView from "lottie-react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import {
  GamificationFlameIcon as Flame,
  GamificationStarIcon as Star,
} from "@/src/components/gamification-lucide-icons";

import { classifyHabitObjective } from "@/src/services/ai";
import {
  addObjective,
  deleteObjective,
  FREE_PLAN_MAX_OBJECTIVES,
  getObjectives,
  PRO_FEATURE_MESSAGE,
  type Objective,
  type ObjectiveDateStatus,
  updateObjective,
} from "@/src/services/storage";
import { colorForCategoryTag } from "@/src/utils/category-color";
import { getUserProfile } from "@/src/services/onboarding-storage";
import {
  CheckStatusIcon,
  FailStatusIcon,
} from "@/src/components/status-icons";
import {
  getCalendarTodayString,
  useGamification,
} from "@/src/hooks/useGamification";

function formatDatePtBr(dateString: string) {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) {
    return dateString;
  }
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR");
}

const calendarTheme = {
  backgroundColor: "#ffffff",
  calendarBackground: "#ffffff",
  textSectionTitleColor: "#64748b",
  monthTextColor: "#1f2937",
  textMonthFontSize: 15,
  textDayFontSize: 12,
  textDayHeaderFontSize: 10,
  arrowColor: "#475569",
  todayTextColor: "#2563eb",
  dayTextColor: "#1f2937",
  textDisabledColor: "#cbd5e1",
};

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
  const [isJournalModalVisible, setIsJournalModalVisible] = useState(false);
  const [journalDraft, setJournalDraft] = useState("");
  const [readonlyRecordDate, setReadonlyRecordDate] = useState<string | null>(null);
  const [isCreateObjectiveBusy, setIsCreateObjectiveBusy] = useState(false);
  const [isManageObjectivesModalVisible, setIsManageObjectivesModalVisible] =
    useState(false);
  const [objectivePendingDelete, setObjectivePendingDelete] = useState<Objective | null>(
    null,
  );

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

  const streakFlameColor = useMemo(() => {
    const s = gamification.currentStreak;
    if (s === 0) {
      return "#94A3B8";
    }
    if (s > 3) {
      return "#FF5A1F";
    }
    return "#F59E0B";
  }, [gamification.currentStreak]);

  const xpProgressPercent = Math.round(
    Math.max(0, Math.min(100, gamification.levelProgress * 100)),
  );

  const handleDayPress = (day: DateData) => {
    if (!selectedObjective) {
      return;
    }

    const selectedDay = day.dateString;
    const today = getCalendarTodayString();

    if (selectedDay > today) {
      return;
    }

    const status = selectedObjective.checkedDates[selectedDay];
    if (status === "concluido" && selectedDay < today) {
      setReadonlyRecordDate(selectedDay);
      return;
    }

    if (selectedDay !== today) {
      return;
    }

    setPendingDate(selectedDay);
    setIsStatusModalVisible(true);
  };

  const playResultAnimation = (status: ObjectiveDateStatus) => {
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

  const saveDateStatus = async (status: ObjectiveDateStatus) => {
    if (!selectedObjective || !pendingDate) {
      setIsStatusModalVisible(false);
      return;
    }

    const today = getCalendarTodayString();
    if (pendingDate !== today) {
      setIsStatusModalVisible(false);
      setPendingDate(null);
      return;
    }

    if (status === "concluido") {
      setIsStatusModalVisible(false);
      setJournalDraft("");
      setIsJournalModalVisible(true);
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
    playResultAnimation("falho");
  };

  const saveJournalRecord = async () => {
    if (!selectedObjective || !pendingDate) {
      setIsJournalModalVisible(false);
      return;
    }

    const today = getCalendarTodayString();
    if (pendingDate !== today) {
      setIsJournalModalVisible(false);
      setPendingDate(null);
      return;
    }

    const profile = await getUserProfile();
    const isPublic = profile?.shareWithCommunity === true;

    const nextCheckedDates = {
      ...selectedObjective.checkedDates,
      [pendingDate]: "concluido" as const,
    };

    const nextDayRecords = {
      ...(selectedObjective.dayRecords ?? {}),
      [pendingDate]: {
        text: journalDraft.trim(),
        isPublic,
      },
    };

    const updatedObjectives = await updateObjective(selectedObjective.id, {
      checkedDates: nextCheckedDates,
      dayRecords: nextDayRecords,
    });

    setObjectives(updatedObjectives);
    setIsJournalModalVisible(false);
    setPendingDate(null);
    setJournalDraft("");
    playResultAnimation("concluido");
  };

  const closeJournalModal = () => {
    setIsJournalModalVisible(false);
    setPendingDate(null);
    setJournalDraft("");
  };

  const closeModal = () => {
    setIsStatusModalVisible(false);
    setPendingDate(null);
  };

  const closeReadonlyJournal = () => {
    setReadonlyRecordDate(null);
  };

  const openCreateObjectiveModal = useCallback(() => {
    void (async () => {
      try {
        const list = await getObjectives();
        setObjectives(list);

        if (list.length >= FREE_PLAN_MAX_OBJECTIVES) {
          router.push("/premium");
          return;
        }

        setNewObjectiveName("");
        setIsCreateObjectiveModalVisible(true);
      } catch {
        Alert.alert("Erro", "Nao foi possivel carregar seus objetivos.");
      }
    })();
  }, [router]);

  const createObjective = async () => {
    const name = newObjectiveName.trim();
    if (!name) {
      Alert.alert("Nome obrigatorio", "Informe um nome para o objetivo.");
      return;
    }

    setIsCreateObjectiveBusy(true);
    let category = "Geral";
    try {
      category = await classifyHabitObjective(name);
    } catch {
      category = "Geral";
    }

    const color = colorForCategoryTag(category);

    try {
      const updated = await addObjective({
        id: `objective-${Date.now()}`,
        name,
        color,
        iconSVGDefault: "check",
        category,
      });
      setObjectives(updated);
      setSelectedObjectiveId(updated[updated.length - 1]?.id ?? null);
      setNewObjectiveName("");
      setIsCreateObjectiveModalVisible(false);
    } catch (error) {
      if (error instanceof Error && error.message === PRO_FEATURE_MESSAGE) {
        setIsCreateObjectiveModalVisible(false);
        router.push("/premium");
        return;
      }

      Alert.alert("Erro", "Nao foi possivel criar o objetivo.");
    } finally {
      setIsCreateObjectiveBusy(false);
    }
  };

  const closeManageModal = useCallback(() => {
    setObjectivePendingDelete(null);
    setIsManageObjectivesModalVisible(false);
  }, []);

  const executePendingDelete = useCallback(async () => {
    if (!objectivePendingDelete) {
      return;
    }
    const id = objectivePendingDelete.id;
    setObjectivePendingDelete(null);
    try {
      const next = await deleteObjective(id);
      setObjectives(next);
      setSelectedObjectiveId((prev) => (prev === id ? next[0]?.id ?? null : prev));
      if (next.length === 0) {
        setIsManageObjectivesModalVisible(false);
      }
    } catch {
      Alert.alert("Erro", "Nao foi possivel excluir o objetivo. Tente de novo.");
    }
  }, [objectivePendingDelete]);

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
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        <View style={styles.gamificationCardOuter}>
          <LinearGradient
            colors={["#2d3a4f", "#1a2332", "#0f1419"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gamificationCardGradient}
          >
            <View style={styles.gamificationHeaderRow}>
              <View style={styles.gamificationLevelBlock}>
                <View style={styles.gamificationStarWrap}>
                  <Star
                    size={22}
                    color="#FBBF24"
                    fill="#FBBF24"
                    strokeWidth={1.5}
                  />
                </View>
                <View style={styles.gamificationLevelTextCol}>
                  <Text style={styles.gamificationLevelCaption}>Nivel</Text>
                  <Text style={styles.gamificationLevelNumber}>
                    {gamification.level}
                  </Text>
                </View>
              </View>

              <View style={styles.gamificationStreakBlock}>
                <Flame
                  size={20}
                  color={streakFlameColor}
                  fill={
                    gamification.currentStreak > 0
                      ? streakFlameColor
                      : "transparent"
                  }
                  strokeWidth={gamification.currentStreak === 0 ? 2.1 : 1.65}
                />
                <View style={styles.gamificationStreakTextCol}>
                  <Text style={styles.gamificationStreakCaption}>Ofensiva</Text>
                  <Text style={styles.gamificationStreakValue}>
                    {gamification.currentStreak}{" "}
                    {gamification.currentStreak === 1 ? "dia" : "dias"}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.gamificationXpSection}>
              <View style={styles.gamificationXpLabels}>
                <Text style={styles.gamificationXpLabel}>XP no nivel</Text>
                <Text style={styles.gamificationXpFraction}>
                  {gamification.xpCurrent} / {gamification.xpMaxForLevel}
                </Text>
              </View>
              <View style={styles.gamificationProgressTrack}>
                <LinearGradient
                  colors={["#34D399", "#10B981", "#059669"]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={[
                    styles.gamificationProgressFill,
                    {
                      width: `${xpProgressPercent}%`,
                      minWidth: xpProgressPercent > 0 ? 4 : 0,
                    },
                  ]}
                />
              </View>
              <Text style={styles.gamificationTotalXpMuted}>
                Total: {gamification.totalXp} XP
              </Text>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.calendarWrapper}>
          <Calendar
            current={getCalendarTodayString()}
            enableSwipeMonths
            theme={calendarTheme}
            dayComponent={({ date }) => {
            if (!date) {
              return <View style={styles.dayContainer} />;
            }

            const status = selectedObjective?.checkedDates?.[date.dateString];
            const todayStr = getCalendarTodayString();
            const isFuture = date.dateString > todayStr;
            const isToday = date.dateString === todayStr;
            const canOpenReadonlyPast =
              status === "concluido" && date.dateString < todayStr;
            const pressable = isFuture ? false : isToday || canOpenReadonlyPast;

            return (
              <Pressable
                disabled={!pressable}
                style={[
                  styles.dayContainer,
                  isFuture && styles.dayContainerFuture,
                  !pressable && styles.dayContainerDisabled,
                ]}
                onPress={() => {
                  handleDayPress(buildDateData(date));
                }}
              >
                <Text style={styles.dayText}>{date.day}</Text>
                {status === "concluido" ? (
                  <CheckStatusIcon size={14} />
                ) : status === "falho" ? (
                  <FailStatusIcon size={14} />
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
            <View style={styles.objectivesTopActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.addObjectiveButton,
                  pressed && styles.addObjectiveButtonPressed,
                ]}
                onPress={openCreateObjectiveModal}
              >
                <FontAwesome name="plus" size={14} color="#FFFFFF" style={styles.addObjectiveIcon} />
                <Text style={styles.addObjectiveButtonText}>Novo objetivo</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.configButton,
                  pressed && styles.configButtonPressed,
                ]}
                onPress={() => setIsManageObjectivesModalVisible(true)}
                accessibilityLabel="Configurar objetivos"
              >
                <FontAwesome name="cog" size={20} color="#334155" />
              </Pressable>
            </View>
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
                <View style={styles.objectiveChipInner}>
                  <Text
                    style={[
                      styles.objectiveChipText,
                      isSelected && styles.objectiveChipTextSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {objective.name}
                  </Text>
                  {objective.category ? (
                    <Text
                      style={[
                        styles.objectiveChipCategory,
                        isSelected && styles.objectiveChipCategorySelected,
                      ]}
                      numberOfLines={1}
                    >
                      {objective.category}
                    </Text>
                  ) : null}
                </View>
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
      </ScrollView>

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
                ? `Voce concluiu ${selectedObjective.name}${
                    pendingDate && pendingDate !== getCalendarTodayString()
                      ? ` em ${formatDatePtBr(pendingDate)}`
                      : " hoje"
                  }?`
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
        visible={isJournalModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeJournalModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, styles.journalModalCard]}>
            <Text style={styles.modalTitle}>Deixe um registro do seu dia!</Text>
            <Text style={styles.journalHint}>
              Conte como foi — isso fica guardado neste objetivo.
            </Text>
            <TextInput
              value={journalDraft}
              onChangeText={setJournalDraft}
              placeholder="Como foi seu dia com este hábito?"
              placeholderTextColor="#9CA3AF"
              style={styles.journalInput}
              multiline
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.modalButton, styles.modalNoButton]}
                onPress={closeJournalModal}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalYesButton]}
                onPress={() => {
                  void saveJournalRecord();
                }}
              >
                <Text style={styles.modalButtonText}>Salvar Registro</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={readonlyRecordDate !== null}
        transparent
        animationType="fade"
        onRequestClose={closeReadonlyJournal}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, styles.readonlyModalCard]}>
            <Text style={styles.modalTitle}>
              Registro —{" "}
              {readonlyRecordDate ? formatDatePtBr(readonlyRecordDate) : ""}
            </Text>
            <ScrollView
              style={styles.readonlyScroll}
              contentContainerStyle={styles.readonlyScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              <Text style={styles.readonlyBody}>
                {readonlyRecordDate && selectedObjective?.dayRecords?.[readonlyRecordDate]
                  ? selectedObjective.dayRecords[readonlyRecordDate].text.trim() ||
                    "Nenhum texto neste registro."
                  : "Nenhum registro foi salvo neste dia."}
              </Text>
              {readonlyRecordDate &&
              selectedObjective?.dayRecords?.[readonlyRecordDate]?.isPublic ? (
                <Text style={styles.publicBadge}>Partilhado com a comunidade</Text>
              ) : null}
            </ScrollView>
            <Pressable style={styles.readonlyCloseButton} onPress={closeReadonlyJournal}>
              <Text style={styles.modalButtonText}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isCreateObjectiveModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isCreateObjectiveBusy) {
            setIsCreateObjectiveModalVisible(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Criar novo objetivo</Text>
            <Text style={styles.createModalHint}>
              A IA vai sugerir uma categoria automaticamente com base no nome.
            </Text>
            <TextInput
              value={newObjectiveName}
              onChangeText={setNewObjectiveName}
              placeholder="Ex: Treinar 30 minutos"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
              editable={!isCreateObjectiveBusy}
            />
            {isCreateObjectiveBusy ? (
              <View style={styles.createBusyRow}>
                <ActivityIndicator color="#2563EB" />
                <Text style={styles.createBusyText}>A classificar com IA…</Text>
              </View>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                style={[
                  styles.modalButton,
                  styles.modalNoButton,
                  isCreateObjectiveBusy && styles.modalButtonDisabled,
                ]}
                disabled={isCreateObjectiveBusy}
                onPress={() => setIsCreateObjectiveModalVisible(false)}
              >
                <Text style={styles.modalButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalButton,
                  styles.modalYesButton,
                  isCreateObjectiveBusy && styles.modalButtonDisabled,
                ]}
                disabled={isCreateObjectiveBusy}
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

      <Modal
        visible={isManageObjectivesModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeManageModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, styles.manageModalCard]}>
            <Text style={styles.modalTitle}>Objetivos e categorias</Text>
            <Text style={styles.manageModalSub}>
              Exclua um objetivo para libertar espaco no plano gratuito (max.{" "}
              {FREE_PLAN_MAX_OBJECTIVES}).
            </Text>
            <ScrollView
              style={styles.manageList}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {objectives.length === 0 ? (
                <Text style={styles.manageEmpty}>Nenhum objetivo para gerir.</Text>
              ) : (
                objectives.map((o) => (
                  <View key={o.id} style={styles.manageRow}>
                    <View style={styles.manageRowText}>
                      <Text style={styles.manageName} numberOfLines={2}>
                        {o.name}
                      </Text>
                      <View
                        style={[
                          styles.manageCategoryPill,
                          { borderColor: colorForCategoryTag(o.category ?? "Geral") },
                        ]}
                      >
                        <Text
                          style={[
                            styles.manageCategoryText,
                            { color: colorForCategoryTag(o.category ?? "Geral") },
                          ]}
                        >
                          {o.category?.trim() || "Sem categoria"}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      hitSlop={12}
                      style={({ pressed }) => [
                        styles.manageDeleteBtn,
                        pressed && styles.manageDeleteBtnPressed,
                      ]}
                      onPress={() => setObjectivePendingDelete(o)}
                    >
                      <FontAwesome name="trash" size={18} color="#B91C1C" />
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable style={styles.manageCloseButton} onPress={closeManageModal}>
              <Text style={styles.modalButtonText}>Fechar</Text>
            </Pressable>

            {objectivePendingDelete ? (
              <View style={styles.deleteConfirmOverlay}>
                <View style={styles.deleteConfirmCard}>
                  <Text style={styles.deleteConfirmTitle}>Excluir objetivo?</Text>
                  <Text style={styles.deleteConfirmBody}>
                    {`"${objectivePendingDelete.name}" e todo o historico deste habito serao removidos.`}
                  </Text>
                  <View style={styles.deleteConfirmActions}>
                    <Pressable
                      style={[styles.deleteConfirmBtn, styles.deleteConfirmBtnCancel]}
                      onPress={() => setObjectivePendingDelete(null)}
                    >
                      <Text style={styles.deleteConfirmBtnCancelText}>Cancelar</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.deleteConfirmBtn, styles.deleteConfirmBtnDanger]}
                      onPress={() => {
                        void executePendingDelete();
                      }}
                    >
                      <Text style={styles.deleteConfirmBtnDangerText}>Excluir</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}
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
    paddingTop: 10,
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  mainScroll: {
    flex: 1,
  },
  mainScrollContent: {
    paddingBottom: 28,
  },
  gamificationCardOuter: {
    marginBottom: 10,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
      default: {},
    }),
  },
  gamificationCardGradient: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  gamificationHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  gamificationLevelBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  gamificationStreakBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
    maxWidth: "46%",
  },
  gamificationStarWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "rgba(251, 191, 36, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.25)",
  },
  gamificationLevelTextCol: {
    flex: 1,
  },
  gamificationLevelCaption: {
    color: "rgba(226, 232, 240, 0.75)",
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 1,
  },
  gamificationLevelNumber: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    lineHeight: 26,
  },
  gamificationXpSection: {
    gap: 5,
  },
  gamificationXpLabels: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  gamificationXpLabel: {
    color: "rgba(226, 232, 240, 0.65)",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 0.35,
    textTransform: "uppercase",
    flex: 1,
  },
  gamificationXpFraction: {
    color: "#E2E8F0",
    fontSize: 11,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  gamificationProgressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  gamificationProgressFill: {
    height: "100%",
    borderRadius: 999,
  },
  gamificationTotalXpMuted: {
    color: "rgba(148, 163, 184, 0.9)",
    fontSize: 10,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  gamificationStreakTextCol: {
    flexShrink: 1,
    minWidth: 0,
  },
  gamificationStreakCaption: {
    color: "rgba(226, 232, 240, 0.65)",
    fontSize: 9,
    fontWeight: "600",
    letterSpacing: 0.35,
    textTransform: "uppercase",
    marginBottom: 1,
  },
  gamificationStreakValue: {
    color: "#F1F5F9",
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  calendarWrapper: {
    alignSelf: "stretch",
    marginBottom: 4,
  },
  dayContainer: {
    width: 30,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    paddingVertical: 1,
  },
  dayContainerFuture: {
    opacity: 0.45,
  },
  dayContainerDisabled: {
    opacity: 0.5,
  },
  dayText: {
    fontSize: 12,
    color: "#1f2937",
  },
  iconPlaceholder: {
    width: 14,
    height: 14,
  },
  objectivesSection: {
    marginTop: 10,
    paddingTop: 4,
  },
  objectivesHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  objectivesActions: {
    alignItems: "flex-end",
    gap: 8,
  },
  objectivesTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  addObjectiveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#059669",
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  addObjectiveButtonPressed: {
    opacity: 0.9,
  },
  addObjectiveIcon: {
    marginRight: 8,
  },
  addObjectiveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  configButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  configButtonPressed: {
    opacity: 0.75,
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
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#f7f7f7",
    maxWidth: 220,
  },
  objectiveChipInner: {
    gap: 2,
  },
  objectiveChipText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  objectiveChipTextSelected: {
    color: "#fff",
  },
  objectiveChipCategory: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6B7280",
    letterSpacing: 0.2,
  },
  objectiveChipCategorySelected: {
    color: "rgba(255,255,255,0.92)",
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
  createModalHint: {
    fontSize: 13,
    color: "#64748B",
    marginTop: -8,
    marginBottom: 12,
    lineHeight: 18,
  },
  createBusyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  createBusyText: {
    fontSize: 14,
    color: "#475569",
  },
  modalButtonDisabled: {
    opacity: 0.45,
  },
  manageModalCard: {
    maxHeight: "82%",
    position: "relative",
  },
  deleteConfirmOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,23,42,0.5)",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
    zIndex: 50,
  },
  deleteConfirmCard: {
    width: "100%",
    maxWidth: 300,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  deleteConfirmTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 10,
  },
  deleteConfirmBody: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 21,
    marginBottom: 20,
  },
  deleteConfirmActions: {
    flexDirection: "row",
    gap: 10,
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  deleteConfirmBtnCancel: {
    backgroundColor: "#F1F5F9",
  },
  deleteConfirmBtnCancelText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#475569",
  },
  deleteConfirmBtnDanger: {
    backgroundColor: "#DC2626",
  },
  deleteConfirmBtnDangerText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  manageModalSub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: -8,
    marginBottom: 12,
    lineHeight: 18,
  },
  manageList: {
    maxHeight: 280,
    marginBottom: 12,
  },
  manageEmpty: {
    color: "#64748B",
    fontSize: 14,
    paddingVertical: 16,
    textAlign: "center",
  },
  manageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E2E8F0",
    gap: 12,
  },
  manageRowText: {
    flex: 1,
    minWidth: 0,
  },
  manageName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0F172A",
    marginBottom: 6,
  },
  manageCategoryPill: {
    alignSelf: "flex-start",
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#FAFBFC",
  },
  manageCategoryText: {
    fontSize: 12,
    fontWeight: "700",
  },
  manageDeleteBtn: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#FEF2F2",
  },
  manageDeleteBtnPressed: {
    opacity: 0.85,
  },
  manageCloseButton: {
    alignSelf: "stretch",
    borderRadius: 10,
    paddingVertical: 14,
    backgroundColor: "#14A44D",
    alignItems: "center",
    justifyContent: "center",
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
  journalModalCard: {
    maxHeight: "85%",
  },
  /** Modal só leitura: coluna com scroll flexível e botão fixo (evita flex:1 do modalButton a cortar o Fechar). */
  readonlyModalCard: {
    maxHeight: "85%",
    flexDirection: "column",
  },
  journalHint: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 10,
    lineHeight: 18,
  },
  journalInput: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
    color: "#111827",
    minHeight: 120,
    fontSize: 15,
  },
  readonlyScroll: {
    flexGrow: 0,
    flexShrink: 1,
    maxHeight: 240,
    marginBottom: 12,
  },
  readonlyScrollContent: {
    paddingBottom: 4,
    flexGrow: 0,
  },
  readonlyBody: {
    fontSize: 15,
    color: "#374151",
    lineHeight: 22,
  },
  publicBadge: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: "700",
    color: "#2563EB",
  },
  readonlyCloseButton: {
    alignSelf: "stretch",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#14A44D",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    flexGrow: 0,
  },
});
