import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

import {
  BUILTIN_AVATAR_IDS,
  builtinAvatarKey,
  getProfileImageSource,
} from "@/src/utils/profile-image";
import {
  getUserProfile,
  saveUserProfile,
  type UserProfile,
} from "@/src/services/onboarding-storage";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Tema da superfície (menu claro/escuro). */
  isDark: boolean;
  onSaved?: () => void;
};

export function EditProfileModal({
  visible,
  onClose,
  isDark,
  onSaved,
}: Props) {
  const c = isDark ? colors.dark : colors.light;
  const [name, setName] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = await getUserProfile();
      setName(p?.name?.trim() ?? "");
      setImageUri(p?.profileImageUri ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      void load();
    }
  }, [visible, load]);

  const pickFromGallery = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Permissão",
        "Precisamos de acesso à galeria para escolher uma foto.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  }, []);

  const selectBuiltin = useCallback((id: (typeof BUILTIN_AVATAR_IDS)[number]) => {
    setImageUri(builtinAvatarKey(id));
  }, []);

  const handleSave = useCallback(async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert("Nome", "Informe o teu nome.");
      return;
    }

    const existing = await getUserProfile();
    if (!existing) {
      Alert.alert(
        "Perfil",
        "Não foi possível carregar o perfil. Completa o onboarding se ainda não o fizeste.",
      );
      return;
    }

    setSaving(true);
    try {
      const next: UserProfile = {
        ...existing,
        name: trimmed,
        profileImageUri: imageUri,
      };
      await saveUserProfile(next);
      onSaved?.();
      onClose();
    } catch {
      Alert.alert("Erro", "Não foi possível guardar. Tenta de novo.");
    } finally {
      setSaving(false);
    }
  }, [name, imageUri, onClose, onSaved]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: c.bg }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.header, { borderBottomColor: c.border }]}>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Fechar">
            <Text style={[styles.headerBtn, { color: c.muted }]}>Cancelar</Text>
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>Editar perfil</Text>
          <Pressable
            onPress={() => void handleSave()}
            disabled={saving}
            hitSlop={12}
            accessibilityLabel="Guardar perfil"
          >
            <Text style={[styles.headerBtn, styles.headerBtnPrimary, { color: c.accent }]}>
              {saving ? "…" : "Guardar"}
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={c.accent} />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.label, { color: c.text }]}>Foto</Text>
            <View style={styles.previewWrap}>
              <Image
                source={getProfileImageSource(imageUri)}
                style={styles.preview}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: c.accent, opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => void pickFromGallery()}
            >
              <Text style={styles.primaryBtnText}>Carregar da galeria</Text>
            </Pressable>

            <Text style={[styles.sectionLabel, { color: c.muted }]}>
              Fotos padrão (podes trocar os ficheiros em assets/images)
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.avatarRow}
            >
              {BUILTIN_AVATAR_IDS.map((id) => {
                const key = builtinAvatarKey(id);
                const selected =
                  imageUri === key || (imageUri == null && id === "icon");
                return (
                  <Pressable
                    key={id}
                    onPress={() => selectBuiltin(id)}
                    style={[
                      styles.avatarOption,
                      {
                        borderColor: selected ? c.accent : c.border,
                        backgroundColor: c.surface,
                      },
                    ]}
                  >
                    <Image
                      source={getProfileImageSource(key)}
                      style={styles.avatarOptionImg}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.label, { color: c.text, marginTop: 8 }]}>Nome</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="O teu nome"
              placeholderTextColor={c.placeholder}
              style={[
                styles.input,
                {
                  color: c.text,
                  borderColor: c.border,
                  backgroundColor: c.surface,
                },
              ]}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const colors = {
  light: {
    bg: "#F8FAFC",
    surface: "#FFFFFF",
    text: "#0F172A",
    muted: "#64748B",
    border: "#E2E8F0",
    accent: "#4F46E5",
    placeholder: "#94A3B8",
  },
  dark: {
    bg: "#0F172A",
    surface: "#1E293B",
    text: "#F8FAFC",
    muted: "#94A3B8",
    border: "rgba(148,163,184,0.25)",
    accent: "#A78BFA",
    placeholder: "#64748B",
  },
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: {
    fontSize: 16,
    fontWeight: "600",
    minWidth: 72,
  },
  headerBtnPrimary: {
    textAlign: "right",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  previewWrap: {
    alignItems: "center",
    marginBottom: 16,
  },
  preview: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: "#E2E8F0",
  },
  primaryBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 24,
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  sectionLabel: {
    fontSize: 12,
    marginBottom: 10,
    fontWeight: "600",
  },
  avatarRow: {
    gap: 12,
    paddingVertical: 4,
    marginBottom: 8,
  },
  avatarOption: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    overflow: "hidden",
  },
  avatarOptionImg: {
    width: "100%",
    height: "100%",
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
});
