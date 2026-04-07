import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { EditProfileModal } from "@/src/components/edit-profile-modal";
import {
  getUserProfile,
  saveUserProfile,
  type UserProfile,
} from "@/src/services/onboarding-storage";
import { useThemeMode } from "@/src/contexts/theme-context";

export default function TabTwoScreen() {
  const { themeMode, setThemeMode } = useThemeMode();
  const isDark = themeMode === "dark";
  const t = useMemo(() => (isDark ? palette.dark : palette.light), [isDark]);

  const [shareWithCommunity, setShareWithCommunity] = useState(false);
  const [editVisible, setEditVisible] = useState(false);

  const loadProfile = useCallback(async () => {
    const p = await getUserProfile();
    setShareWithCommunity(p?.shareWithCommunity ?? false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile]),
  );

  const onShareToggle = useCallback(async (value: boolean) => {
    const p = await getUserProfile();
    if (!p) {
      Alert.alert(
        "Perfil",
        "Não encontrámos o teu perfil. Completa o onboarding para usar esta opção.",
      );
      return;
    }
    try {
      const next: UserProfile = { ...p, shareWithCommunity: value };
      await saveUserProfile(next);
      setShareWithCommunity(value);
    } catch {
      Alert.alert("Erro", "Não foi possível guardar a preferência.");
    }
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: t.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.screenTitle, { color: t.text }]}>Menu</Text>
        <Text style={[styles.screenSub, { color: t.muted }]}>
          Ajustes da conta e aparência
        </Text>

        <Text style={[styles.sectionTitle, { color: t.section }]}>
          Aparência
        </Text>
        <Text style={[styles.sectionSub, { color: t.muted }]}>
          Tema do aplicativo
        </Text>

        <View style={styles.row}>
          <Pressable
            style={[
              styles.themeButton,
              { borderColor: t.border, backgroundColor: t.surface },
              themeMode === "light" && [
                styles.themeButtonSelected,
                { borderColor: t.accent, backgroundColor: t.accentMuted },
              ],
            ]}
            onPress={() => setThemeMode("light")}
          >
            <Text
              style={[
                styles.themeButtonText,
                { color: t.text },
                themeMode === "light" && [
                  styles.themeButtonTextSelected,
                  { color: t.accent },
                ],
              ]}
            >
              Claro
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.themeButton,
              { borderColor: t.border, backgroundColor: t.surface },
              themeMode === "dark" && [
                styles.themeButtonSelected,
                { borderColor: t.accent, backgroundColor: t.accentMuted },
              ],
            ]}
            onPress={() => setThemeMode("dark")}
          >
            <Text
              style={[
                styles.themeButtonText,
                { color: t.text },
                themeMode === "dark" && [
                  styles.themeButtonTextSelected,
                  { color: t.accent },
                ],
              ]}
            >
              Escuro
            </Text>
          </Pressable>
        </View>

        <View style={[styles.divider, { backgroundColor: t.border }]} />

        <Text style={[styles.sectionTitle, { color: t.section }]}>
          Comunidade
        </Text>
        <View
          style={[
            styles.card,
            {
              backgroundColor: t.surface,
              borderColor: t.border,
            },
          ]}
        >
          <View style={styles.cardRow}>
            <View style={styles.cardTextCol}>
              <Text style={[styles.cardTitle, { color: t.text }]}>
                Partilhar com a comunidade
              </Text>
              <Text style={[styles.cardBody, { color: t.muted }]}>
                Quando ativo, os teus registos públicos podem aparecer no feed da
                comunidade.
              </Text>
            </View>
            <Switch
              value={shareWithCommunity}
              onValueChange={(v) => void onShareToggle(v)}
              trackColor={{ false: t.switchTrackOff, true: t.switchTrackOn }}
              thumbColor="#FFFFFF"
              ios_backgroundColor={t.switchTrackOff}
            />
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: t.border }]} />

        <Text style={[styles.sectionTitle, { color: t.section }]}>Perfil</Text>
        <Pressable
          style={({ pressed }) => [
            styles.editProfileBtn,
            {
              backgroundColor: t.surface,
              borderColor: t.border,
              opacity: pressed ? 0.92 : 1,
            },
          ]}
          onPress={() => setEditVisible(true)}
        >
          <Text style={[styles.editProfileBtnText, { color: t.text }]}>
            Editar perfil
          </Text>
          <Text style={[styles.editProfileHint, { color: t.muted }]}>
            Foto, fotos padrão e nome
          </Text>
        </Pressable>
      </ScrollView>

      <EditProfileModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        isDark={isDark}
        onSaved={() => void loadProfile()}
      />
    </View>
  );
}

const palette = {
  light: {
    bg: "#F4F6FB",
    surface: "#FFFFFF",
    text: "#0F172A",
    muted: "#64748B",
    section: "#334155",
    border: "#E2E8F0",
    accent: "#4F46E5",
    accentMuted: "#EEF2FF",
    switchTrackOff: "#CBD5E1",
    switchTrackOn: "#818CF8",
  },
  dark: {
    bg: "#0F172A",
    surface: "#1E293B",
    text: "#F8FAFC",
    muted: "#94A3B8",
    section: "#E2E8F0",
    border: "rgba(148,163,184,0.2)",
    accent: "#A78BFA",
    accentMuted: "rgba(167,139,250,0.18)",
    switchTrackOff: "#475569",
    switchTrackOn: "#7C3AED",
  },
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scroll: {
    padding: 20,
    paddingBottom: 32,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  screenSub: {
    fontSize: 15,
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  sectionSub: {
    fontSize: 14,
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  themeButton: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  themeButtonSelected: {
    borderWidth: 2,
  },
  themeButtonText: {
    fontWeight: "700",
    fontSize: 15,
  },
  themeButtonTextSelected: {},
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 28,
    alignSelf: "stretch",
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  cardTextCol: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  editProfileBtn: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  editProfileBtnText: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  editProfileHint: {
    fontSize: 13,
  },
});
