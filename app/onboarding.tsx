import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  Layout,
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useColorScheme } from "@/components/useColorScheme";
import { classifyHabitObjective } from "@/src/services/ai";
import {
  saveUserProfile,
  setOnboardingComplete,
  type UserProfile,
} from "@/src/services/onboarding-storage";
import { addObjective, getObjectives } from "@/src/services/storage";
import { colorForCategoryTag } from "@/src/utils/category-color";

const TOTAL_STEPS = 5;

const HABIT_ATTEMPT_OPTIONS: { id: string; label: string }[] = [
  { id: "never", label: "Nunca" },
  { id: "1-2", label: "1–2 vezes" },
  { id: "3-5", label: "3–5 vezes" },
  { id: "5+", label: "Mais de 5 vezes" },
];

type Theme = {
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  accentMuted: string;
  border: string;
  chipBg: string;
  chipActive: string;
  progressTrack: string;
};

function useOnboardingTheme(): Theme {
  const scheme = useColorScheme();
  const dark = scheme === "dark";
  return useMemo(
    () =>
      dark
        ? {
            bg: "#070A12",
            surface: "#12182A",
            text: "#F8FAFC",
            textMuted: "rgba(248,250,252,0.55)",
            accent: "#A78BFA",
            accentMuted: "rgba(167,139,250,0.35)",
            border: "rgba(148,163,184,0.2)",
            chipBg: "#1E293B",
            chipActive: "#5B21B6",
            progressTrack: "rgba(148,163,184,0.25)",
          }
        : {
            bg: "#F4F6FB",
            surface: "#FFFFFF",
            text: "#0F172A",
            textMuted: "rgba(15,23,42,0.55)",
            accent: "#4F46E5",
            accentMuted: "rgba(79,70,229,0.15)",
            border: "rgba(15,23,42,0.08)",
            chipBg: "#EEF2FF",
            chipActive: "#4F46E5",
            progressTrack: "rgba(15,23,42,0.12)",
          },
    [dark],
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useOnboardingTheme();

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [mainObjective, setMainObjective] = useState("");
  const [habitAttemptsPast, setHabitAttemptsPast] = useState<string | null>(null);
  const [shareWithCommunity, setShareWithCommunity] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const progressTarget = (step + 1) / TOTAL_STEPS;
  const progressAnim = useSharedValue(progressTarget);

  useEffect(() => {
    progressAnim.value = withTiming(progressTarget, { duration: 380 });
  }, [progressAnim, progressTarget]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value * 100}%`,
  }));

  const pickImage = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setProfileImageUri(result.assets[0].uri);
    }
  }, []);

  const canContinue = useMemo(() => {
    switch (step) {
      case 0:
        return name.trim().length > 0;
      case 1:
        return age.trim().length > 0 && city.trim().length > 0;
      case 2:
        return mainObjective.trim().length > 0;
      case 3:
        return habitAttemptsPast !== null;
      case 4:
        return true;
      default:
        return false;
    }
  }, [step, name, age, city, mainObjective, habitAttemptsPast]);

  const goNext = useCallback(() => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
      return;
    }

    void (async () => {
      setSubmitting(true);
      const objectiveText = mainObjective.trim();
      let category = "Geral";
      try {
        category = await classifyHabitObjective(objectiveText);
      } catch (error) {
        if (__DEV__) {
          console.warn("[Onboarding] Falha na classificação IA:", error);
        }
        category = "Geral";
      }

      const profile: UserProfile = {
        name: name.trim(),
        profileImageUri,
        age: age.trim(),
        city: city.trim(),
        mainObjective: objectiveText,
        objectiveCategory: category,
        habitAttemptsPast: habitAttemptsPast ?? "",
        shareWithCommunity,
      };

      try {
        const existing = await getObjectives();
        if (existing.length === 0) {
          await addObjective({
            id: "default-objective",
            name: objectiveText,
            color: colorForCategoryTag(category),
            iconSVGDefault: "check",
            category,
          });
        }

        await saveUserProfile(profile);
        await setOnboardingComplete();
        router.replace("/(tabs)");
      } catch {
        Alert.alert(
          "Erro",
          "Não foi possível concluir o cadastro. Verifique sua conexão e tente de novo.",
        );
      } finally {
        setSubmitting(false);
      }
    })();
  }, [
    step,
    name,
    profileImageUri,
    age,
    city,
    mainObjective,
    habitAttemptsPast,
    shareWithCommunity,
    router,
  ]);

  const goBack = useCallback(() => {
    if (step > 0) {
      setStep((s) => s - 1);
    }
  }, [step]);

  const primaryLabel = step === TOTAL_STEPS - 1 ? "Começar" : "Continuar";

  return (
    <View style={[styles.root, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
      <View style={styles.topRow}>
        {step > 0 ? (
          <Pressable
            onPress={goBack}
            hitSlop={12}
            style={({ pressed }) => [
              styles.backBtn,
              { borderColor: theme.border, opacity: pressed ? 0.7 : 1 },
            ]}>
            <Text style={[styles.backText, { color: theme.text }]}>Voltar</Text>
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <Text style={[styles.stepCounter, { color: theme.textMuted }]}>
          {step + 1} / {TOTAL_STEPS}
        </Text>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: theme.progressTrack }]}>
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: theme.accent },
            progressBarStyle,
          ]}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Animated.View
            key={step}
            layout={Layout.springify().damping(18).stiffness(220)}
            entering={SlideInRight.duration(320).springify()}
            exiting={SlideOutLeft.duration(220)}
            style={styles.stepBlock}>
            {step === 0 && (
              <StepNamePhoto
                theme={theme}
                name={name}
                onChangeName={setName}
                profileImageUri={profileImageUri}
                onPickImage={pickImage}
              />
            )}
            {step === 1 && (
              <StepAgeCity
                theme={theme}
                age={age}
                city={city}
                onAge={setAge}
                onCity={setCity}
              />
            )}
            {step === 2 && (
              <StepObjective
                theme={theme}
                value={mainObjective}
                onChange={setMainObjective}
              />
            )}
            {step === 3 && (
              <StepAttempts
                theme={theme}
                selectedId={habitAttemptsPast}
                onSelect={setHabitAttemptsPast}
              />
            )}
            {step === 4 && (
              <StepCommunity
                theme={theme}
                value={shareWithCommunity}
                onChange={setShareWithCommunity}
              />
            )}
          </Animated.View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            onPress={goNext}
            disabled={!canContinue || submitting}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: theme.accent,
                opacity: !canContinue || submitting ? 0.45 : pressed ? 0.92 : 1,
              },
            ]}>
            <Text style={styles.primaryBtnText}>
              {submitting ? "Salvando…" : primaryLabel}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function StepNamePhoto({
  theme,
  name,
  onChangeName,
  profileImageUri,
  onPickImage,
}: {
  theme: Theme;
  name: string;
  onChangeName: (v: string) => void;
  profileImageUri: string | null;
  onPickImage: () => void;
}) {
  return (
    <>
      <Text style={[styles.question, { color: theme.text }]}>Qual é o seu nome?</Text>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Vamos personalizar sua jornada no StreakMaster.
      </Text>
      <Pressable
        onPress={onPickImage}
        style={({ pressed }) => [
          styles.avatarWrap,
          {
            borderColor: theme.border,
            backgroundColor: theme.surface,
            opacity: pressed ? 0.9 : 1,
          },
        ]}>
        {profileImageUri ? (
          <Image source={{ uri: profileImageUri }} style={styles.avatarImg} />
        ) : (
          <Text style={[styles.avatarPlaceholder, { color: theme.textMuted }]}>
            Toque para adicionar foto
          </Text>
        )}
      </Pressable>
      <TextInput
        value={name}
        onChangeText={onChangeName}
        placeholder="Seu nome"
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
        autoCapitalize="words"
        autoCorrect
      />
    </>
  );
}

function StepAgeCity({
  theme,
  age,
  city,
  onAge,
  onCity,
}: {
  theme: Theme;
  age: string;
  city: string;
  onAge: (v: string) => void;
  onCity: (v: string) => void;
}) {
  return (
    <>
      <Text style={[styles.question, { color: theme.text }]}>Idade e cidade</Text>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Ajuda a contextualizar seus hábitos (fica só no seu aparelho).
      </Text>
      <TextInput
        value={age}
        onChangeText={onAge}
        placeholder="Idade"
        placeholderTextColor={theme.textMuted}
        keyboardType="number-pad"
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      />
      <TextInput
        value={city}
        onChangeText={onCity}
        placeholder="Cidade"
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
            marginTop: 14,
          },
        ]}
        autoCapitalize="words"
        autoCorrect
      />
    </>
  );
}

function StepObjective({
  theme,
  value,
  onChange,
}: {
  theme: Theme;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <>
      <Text style={[styles.question, { color: theme.text }]}>
        Qual é o seu principal objetivo agora?
      </Text>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Seja específico: isso guia o calendário e o foco diário.
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Ex.: Treinar 4x por semana, ler 20 min…"
        placeholderTextColor={theme.textMuted}
        multiline
        textAlignVertical="top"
        style={[
          styles.input,
          styles.inputMultiline,
          {
            color: theme.text,
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      />
    </>
  );
}

function StepAttempts({
  theme,
  selectedId,
  onSelect,
}: {
  theme: Theme;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <>
      <Text style={[styles.question, { color: theme.text }]}>
        Quantas vezes você já tentou criar esse hábito e parou?
      </Text>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Sem julgamento — só para acompanhar sua evolução.
      </Text>
      <View style={styles.chips}>
        {HABIT_ATTEMPT_OPTIONS.map((opt) => {
          const active = selectedId === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => onSelect(opt.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.chipActive : theme.chipBg,
                  borderColor: active ? theme.chipActive : theme.border,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? "#FFFFFF" : theme.text },
                ]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

function StepCommunity({
  theme,
  value,
  onChange,
}: {
  theme: Theme;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <>
      <Text style={[styles.question, { color: theme.text }]}>
        Deseja compartilhar seu progresso com a Comunidade?
      </Text>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Fica mais fácil manter o ritmo quando outras pessoas veem suas conquistas.
      </Text>
      <View
        style={[
          styles.toggleCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={[styles.toggleTitle, { color: theme.text }]}>
              Compartilhar com a Comunidade
            </Text>
            <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
              Você pode mudar isso depois nas configurações.
            </Text>
          </View>
          <Switch
            value={value}
            onValueChange={onChange}
            trackColor={{ false: theme.progressTrack, true: theme.accentMuted }}
            thumbColor={value ? theme.accent : "#f4f4f5"}
            ios_backgroundColor={theme.progressTrack}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  backPlaceholder: {
    width: 72,
  },
  backText: {
    fontSize: 16,
    fontWeight: "600",
  },
  stepCounter: {
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  progressTrack: {
    height: 6,
    marginHorizontal: 20,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  stepBlock: {
    flex: 1,
    minHeight: 360,
  },
  question: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
    lineHeight: 36,
    marginBottom: 12,
  },
  hint: {
    fontSize: 17,
    lineHeight: 24,
    marginBottom: 28,
  },
  avatarWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    alignSelf: "center",
    marginBottom: 28,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontSize: 18,
  },
  inputMultiline: {
    minHeight: 140,
    paddingTop: 16,
  },
  chips: {
    gap: 12,
  },
  chip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 20,
  },
  chipText: {
    fontSize: 18,
    fontWeight: "600",
  },
  toggleCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginTop: 8,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  toggleTextCol: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 6,
  },
  toggleSub: {
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  primaryBtn: {
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
});
