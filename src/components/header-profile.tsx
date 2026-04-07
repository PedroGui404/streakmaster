import { useCallback, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { type Href, useRouter } from "expo-router";

import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { getUserProfile } from "@/src/services/onboarding-storage";
import { getProfileImageSource } from "@/src/utils/profile-image";

export function HeaderProfile() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? "light"];
  const [name, setName] = useState("Você");
  const [uri, setUri] = useState<string | null>(null);

  const load = useCallback(async () => {
    const profile = await getUserProfile();
    if (profile?.name?.trim()) {
      setName(profile.name.trim());
    }
    setUri(profile?.profileImageUri ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Pressable
      onPress={() => router.push("/profile" as Href)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        marginRight: 14,
        opacity: pressed ? 0.75 : 1,
      })}
      accessibilityRole="button"
      accessibilityLabel="Abrir perfil"
      hitSlop={8}
    >
      <Image
        source={getProfileImageSource(uri)}
        style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }}
      />
      <Text style={{ color: colors.text, fontWeight: "600", maxWidth: 120 }} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}
