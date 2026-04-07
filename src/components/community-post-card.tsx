import { useCallback, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { getProfileImageSource } from "@/src/utils/profile-image";
import FontAwesome from "@expo/vector-icons/FontAwesome";

export type CommunityFeedPost = {
  id: string;
  authorName: string;
  avatarUri: string | null;
  category: string;
  body: string;
  timeLabel: string;
  isOwn: boolean;
  initialLikes: number;
};

type Props = {
  post: CommunityFeedPost;
  categoryTint: string;
  /** Remove margens laterais fixas (ex.: ecrã de perfil). */
  noOuterMargin?: boolean;
};

export function CommunityPostCard({
  post,
  categoryTint,
  noOuterMargin = false,
}: Props) {
  const [likes, setLikes] = useState(post.initialLikes);
  const [liked, setLiked] = useState(false);

  const onLike = useCallback(() => {
    setLiked((prev) => {
      if (!prev) {
        setLikes((c) => c + 1);
        return true;
      }
      setLikes((c) => Math.max(0, c - 1));
      return false;
    });
  }, []);

  const onComment = useCallback(() => {
    // UI apenas — lógica futura
  }, []);

  return (
    <View style={[styles.card, noOuterMargin && styles.cardFlush]}>
      <View style={styles.row}>
        <Image source={getProfileImageSource(post.avatarUri)} style={styles.avatar} />
        <View style={styles.main}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {post.authorName}
            </Text>
            {post.isOwn ? (
              <View style={styles.youBadge}>
                <Text style={styles.youBadgeText}>Você</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.metaRow}>
            <View style={[styles.categoryPill, { borderColor: categoryTint }]}>
              <Text style={[styles.categoryText, { color: categoryTint }]}>{post.category}</Text>
            </View>
            <Text style={styles.time}>{post.timeLabel}</Text>
          </View>
          <Text style={styles.body}>{post.body}</Text>
          <View style={styles.actions}>
            <Pressable
              onPress={onLike}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionPressed]}
              accessibilityRole="button"
              accessibilityLabel="Curtir"
            >
              <FontAwesome
                name={liked ? "heart" : "heart-o"}
                size={18}
                color={liked ? "#EF4444" : "#64748B"}
              />
              <Text style={[styles.actionCount, liked && styles.actionCountLiked]}>{likes}</Text>
            </Pressable>
            <Pressable
              onPress={onComment}
              style={({ pressed }) => [styles.actionBtn, pressed && styles.actionPressed]}
              accessibilityRole="button"
              accessibilityLabel="Comentar"
            >
              <FontAwesome name="comment-o" size={18} color="#64748B" />
              <Text style={styles.actionLabel}>Comentar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardFlush: {
    marginHorizontal: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F1F5F9",
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
    flexShrink: 1,
  },
  youBadge: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  youBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#4F46E5",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  categoryPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#FAFBFC",
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "700",
  },
  time: {
    fontSize: 12,
    color: "#94A3B8",
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: "#334155",
    marginBottom: 12,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingRight: 8,
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },
  actionCountLiked: {
    color: "#EF4444",
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748B",
  },
});
