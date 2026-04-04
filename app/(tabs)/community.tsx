import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { CommunityPostCard, type CommunityFeedPost } from "@/src/components/community-post-card";
import { MOCK_COMMUNITY_POSTS } from "@/src/data/community-mock";
import { getUserProfile } from "@/src/services/onboarding-storage";
import { getObjectives, type Objective } from "@/src/services/storage";

const CATEGORY_TINTS = [
  "#4F46E5",
  "#0D9488",
  "#EA580C",
  "#DB2777",
  "#CA8A04",
  "#0891B2",
  "#7C3AED",
  "#16A34A",
];

function tintForCategory(category: string): string {
  let h = 0;
  for (let i = 0; i < category.length; i++) {
    h = (h * 31 + category.charCodeAt(i)) | 0;
  }
  return CATEGORY_TINTS[Math.abs(h) % CATEGORY_TINTS.length];
}

function formatFeedTime(sortTime: number): string {
  const diff = Date.now() - sortTime;
  if (diff < 60_000) {
    return "agora";
  }
  if (diff < 3_600_000) {
    return `há ${Math.max(1, Math.floor(diff / 60_000))} min`;
  }
  if (diff < 86_400_000) {
    return `há ${Math.max(1, Math.floor(diff / 3_600_000))} h`;
  }
  return new Date(sortTime).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
  });
}

function collectActiveCategories(
  objectives: Objective[],
  profileObjectiveCategory?: string,
): string[] {
  const set = new Set<string>();
  objectives.forEach((o) => {
    const c = o.category?.trim();
    if (c) {
      set.add(c);
    }
  });
  if (set.size === 0 && profileObjectiveCategory?.trim()) {
    set.add(profileObjectiveCategory.trim());
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

type FeedPostWithSort = CommunityFeedPost & { sortTime: number };

function buildUserPublicPosts(
  objectives: Objective[],
  userName: string,
  userAvatar: string | null,
): FeedPostWithSort[] {
  const out: FeedPostWithSort[] = [];

  objectives.forEach((obj) => {
    const category = obj.category?.trim() || "Geral";
    const records = obj.dayRecords ?? {};
    Object.entries(records).forEach(([dateStr, rec]) => {
      if (!rec.isPublic) {
        return;
      }
      if (obj.checkedDates[dateStr] !== "concluido") {
        return;
      }
      const text = rec.text?.trim() ?? "";
      if (!text) {
        return;
      }
      const sortTime = new Date(`${dateStr}T15:00:00`).getTime();
      out.push({
        id: `me-${obj.id}-${dateStr}`,
        authorName: userName || "Você",
        avatarUri: userAvatar,
        category,
        body: text,
        timeLabel: formatFeedTime(sortTime),
        isOwn: true,
        initialLikes: 0,
        sortTime,
      });
    });
  });

  return out;
}

export default function CommunityScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [profileName, setProfileName] = useState("Você");
  const [profileAvatar, setProfileAvatar] = useState<string | null>(null);
  const [profileCategory, setProfileCategory] = useState<string | undefined>();

  const load = useCallback(async () => {
    const [objs, profile] = await Promise.all([getObjectives(), getUserProfile()]);
    setObjectives(objs);
    if (profile?.name?.trim()) {
      setProfileName(profile.name.trim());
    }
    setProfileAvatar(profile?.profileImageUri ?? null);
    setProfileCategory(profile?.objectiveCategory?.trim());
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load().finally(() => setLoading(false));
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const activeCategories = useMemo(
    () => collectActiveCategories(objectives, profileCategory),
    [objectives, profileCategory],
  );

  const feedPosts = useMemo(() => {
    const catSet = new Set(activeCategories.map((c) => c.toLowerCase()));

    const userPosts = buildUserPublicPosts(objectives, profileName, profileAvatar);

    let mocksFiltered = MOCK_COMMUNITY_POSTS.filter((m) => {
      if (catSet.size === 0) {
        return true;
      }
      return catSet.has(m.category.toLowerCase());
    });

    if (catSet.size > 0 && mocksFiltered.length === 0) {
      mocksFiltered = MOCK_COMMUNITY_POSTS.slice(0, 6);
    }

    const mockAsFeed: FeedPostWithSort[] = mocksFiltered.map((m) => ({
      id: m.id,
      authorName: m.authorName,
      avatarUri: m.avatarUrl,
      category: m.category,
      body: m.body,
      timeLabel: formatFeedTime(m.sortTime),
      isOwn: false,
      initialLikes: m.initialLikes,
      sortTime: m.sortTime,
    }));

    const merged = [...userPosts, ...mockAsFeed].sort((a, b) => b.sortTime - a.sortTime);

    return merged.map(({ sortTime: _s, ...rest }) => rest);
  }, [objectives, profileName, profileAvatar, activeCategories]);

  const listHeader = useMemo(
    () => (
      <View style={styles.headerBlock}>
        <Text style={styles.sectionLabel}>Suas categorias</Text>
        <Text style={styles.sectionSub}>
          Conquistas da comunidade na mesma linha dos teus hábitos (IA).
        </Text>
        {activeCategories.length === 0 ? (
          <View style={styles.emptyChips}>
            <Text style={styles.emptyChipsText}>
              Completa o onboarding ou cria um objetivo classificado para ver tags aqui.
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {activeCategories.map((cat) => (
              <View
                key={cat}
                style={[styles.chip, { borderColor: tintForCategory(cat), backgroundColor: `${tintForCategory(cat)}12` }]}
              >
                <Text style={[styles.chipText, { color: tintForCategory(cat) }]}>{cat}</Text>
              </View>
            ))}
          </ScrollView>
        )}
        <Text style={[styles.sectionLabel, styles.feedLabel]}>Feed</Text>
      </View>
    ),
    [activeCategories],
  );

  if (loading && objectives.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={feedPosts}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />
        }
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyFeed}>
            <Text style={styles.emptyFeedTitle}>Ainda não há publicações</Text>
            <Text style={styles.emptyFeedText}>
              Marca um dia como concluído, guarda um registo e ativa a partilha com a comunidade
              para apareceres aqui.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <CommunityPostCard post={item} categoryTint={tintForCategory(item.category)} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
  },
  listContent: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  headerBlock: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  sectionSub: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 6,
    marginBottom: 14,
    lineHeight: 20,
  },
  feedLabel: {
    marginTop: 20,
    marginBottom: 4,
  },
  chipsRow: {
    gap: 10,
    paddingVertical: 2,
  },
  chip: {
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "700",
  },
  emptyChips: {
    backgroundColor: "#E2E8F0",
    borderRadius: 12,
    padding: 14,
  },
  emptyChipsText: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20,
  },
  emptyFeed: {
    marginHorizontal: 24,
    marginTop: 32,
    alignItems: "center",
  },
  emptyFeedTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 8,
  },
  emptyFeedText: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 21,
  },
});
