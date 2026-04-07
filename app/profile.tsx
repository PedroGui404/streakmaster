import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Calendar, type DateData } from "react-native-calendars";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CommunityPostCard, type CommunityFeedPost } from "@/src/components/community-post-card";
import { GamificationStarIcon } from "@/src/components/gamification-lucide-icons";
import {
  ProfileTargetIcon,
  ProfileTrophyIcon,
} from "@/src/components/profile-lucide-icons";
import { colorForCategoryTag } from "@/src/utils/category-color";
import { getCombinedLevelFromObjectives } from "@/src/hooks/useGamification";
import { getUserProfile } from "@/src/services/onboarding-storage";
import { getObjectives, type Objective } from "@/src/services/storage";
import { maxHistoricalStreakAcrossObjectives } from "@/src/utils/profile-stats";

function formatDatePtBr(dateString: string) {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) {
    return dateString;
  }
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type JournalEntry = {
  objectiveId: string;
  objectiveName: string;
  category: string;
  objectiveColor: string;
  text: string;
};

function buildJournalByDate(objectives: Objective[]): Record<string, JournalEntry[]> {
  const map: Record<string, JournalEntry[]> = {};

  for (const o of objectives) {
    const records = o.dayRecords ?? {};
    for (const [date, rec] of Object.entries(records)) {
      const text = rec.text?.trim() ?? "";
      if (!text) {
        continue;
      }
      if (!map[date]) {
        map[date] = [];
      }
      map[date].push({
        objectiveId: o.id,
        objectiveName: o.name,
        category: o.category?.trim() || "Geral",
        objectiveColor: o.color,
        text,
      });
    }
  }

  return map;
}

const calendarTheme = {
  backgroundColor: "#FFFFFF",
  calendarBackground: "#FFFFFF",
  textSectionTitleColor: "#64748b",
  monthTextColor: "#0f172a",
  textMonthFontSize: 17,
  textMonthFontWeight: "700" as const,
  textDayFontSize: 13,
  textDayHeaderFontSize: 11,
  arrowColor: "#475569",
  todayTextColor: "#4f46e5",
  dayTextColor: "#1e293b",
  textDisabledColor: "#cbd5e1",
  selectedDayBackgroundColor: "#312e81",
  selectedDayTextColor: "#ffffff",
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [profileName, setProfileName] = useState("Você");
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [objs, profile] = await Promise.all([getObjectives(), getUserProfile()]);
    setObjectives(objs);
    if (profile?.name?.trim()) {
      setProfileName(profile.name.trim());
    }
    setProfileAvatar(profile?.profileImageUri ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load]),
  );

  const journalByDate = useMemo(() => buildJournalByDate(objectives), [objectives]);

  const maxStreak = useMemo(
    () => maxHistoricalStreakAcrossObjectives(objectives),
    [objectives],
  );

  const activeCount = objectives.length;

  const combinedLevel = useMemo(
    () => getCombinedLevelFromObjectives(objectives),
    [objectives],
  );

  const markedDates = useMemo(() => {
    const out: Record<string, object> = {};
    for (const d of Object.keys(journalByDate)) {
      out[d] = {
        marked: true,
        dotColor: "#C5A028",
      };
    }
    if (selectedDate) {
      const prev = out[selectedDate];
      out[selectedDate] = {
        ...(prev && typeof prev === "object" ? prev : {}),
        selected: true,
        selectedColor: "#312e81",
        selectedTextColor: "#ffffff",
      };
    }
    return out;
  }, [journalByDate, selectedDate]);

  const selectedEntries = selectedDate ? journalByDate[selectedDate] ?? [] : [];

  const toFeedPost = useCallback(
    (entry: JournalEntry, date: string): CommunityFeedPost => ({
      id: `${entry.objectiveId}-${date}`,
      authorName: profileName,
      avatarUri: profileAvatar,
      category: `${entry.objectiveName} · ${entry.category}`,
      body: entry.text,
      timeLabel: formatDatePtBr(date),
      isOwn: true,
      initialLikes: 0,
    }),
    [profileName, profileAvatar],
  );

  const onDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
  };

  if (loading) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: Math.max(24, insets.bottom + 16) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageIntro}>Estatísticas de todos os teus objetivos</Text>

      <View style={styles.statGrid}>
        <LinearGradient
          colors={["#fffbeb", "#fef3c7"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.statCard}
        >
          <ProfileTrophyIcon size={24} color="#b45309" strokeWidth={2} />
          <Text style={styles.statValue}>{maxStreak}</Text>
          <Text style={styles.statLabel}>Ofensiva máxima</Text>
          <Text style={styles.statHint}>histórica</Text>
        </LinearGradient>

        <LinearGradient
          colors={["#eff6ff", "#dbeafe"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.statCard}
        >
          <ProfileTargetIcon size={24} color="#1d4ed8" strokeWidth={2} />
          <Text style={styles.statValue}>{activeCount}</Text>
          <Text style={styles.statLabel}>Objetivos</Text>
          <Text style={styles.statHint}>ativos</Text>
        </LinearGradient>

        <LinearGradient
          colors={["#fdf4ff", "#fae8ff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.statCard}
        >
          <GamificationStarIcon size={24} color="#a21caf" fill="#a21caf" strokeWidth={1.75} />
          <Text style={styles.statValue}>{combinedLevel}</Text>
          <Text style={styles.statLabel}>Nível</Text>
          <Text style={styles.statHint}>global (XP)</Text>
        </LinearGradient>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Histórico de registos</Text>
        <Text style={styles.sectionSub}>
          Dias com ponto dourado têm comentário guardado. Toca num dia para ler.
        </Text>

        <View style={styles.calendarShell}>
          <Calendar
            enableSwipeMonths
            markingType="dot"
            markedDates={markedDates}
            onDayPress={onDayPress}
            theme={calendarTheme}
          />
        </View>

        {!selectedDate ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Escolhe um dia</Text>
            <Text style={styles.emptyBody}>
              Seleciona uma data no calendário. Se existir um registo da tua reflexão
              (após marcar concluído), ele aparece aqui num formato elegante.
            </Text>
          </View>
        ) : selectedEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Sem registo neste dia</Text>
            <Text style={styles.emptyBody}>
              Não há comentário guardado para {formatDatePtBr(selectedDate)}. Os
              registos são criados quando concluis o hábito e escreves no diário
              desse dia.
            </Text>
          </View>
        ) : (
          <View style={styles.postsBlock}>
            {selectedEntries.map((entry) => (
              <CommunityPostCard
                key={`${entry.objectiveId}-${selectedDate}`}
                post={toFeedPost(entry, selectedDate)}
                categoryTint={
                  entry.objectiveColor || colorForCategoryTag(entry.category)
                }
                noOuterMargin
              />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  loadingBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f8fafc",
  },
  pageIntro: {
    fontSize: 14,
    color: "#64748b",
    marginBottom: 16,
    lineHeight: 20,
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 28,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: "30%",
    minWidth: 100,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    gap: 4,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0f172a",
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
    letterSpacing: 0.2,
  },
  statHint: {
    fontSize: 10,
    fontWeight: "600",
    color: "#64748b",
    marginTop: -2,
  },
  section: {
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 13,
    color: "#64748b",
    lineHeight: 19,
    marginBottom: 16,
  },
  calendarShell: {
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 18,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "#e8ecf1",
    borderStyle: "dashed",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 21,
    color: "#64748b",
  },
  postsBlock: {
    gap: 12,
  },
});
