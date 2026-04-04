import { useCallback, useState } from "react";
import { Image, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import Colors from "@/constants/Colors";
import { useColorScheme } from "@/components/useColorScheme";
import { getUserProfile } from "@/src/services/onboarding-storage";

export function HeaderProfile() {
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
    <View style={{ flexDirection: "row", alignItems: "center", marginRight: 14 }}>
      <Image
        source={
          uri
            ? { uri }
            : require("../../assets/images/icon.png")
        }
        style={{ width: 32, height: 32, borderRadius: 16, marginRight: 8 }}
      />
      <Text style={{ color: colors.text, fontWeight: "600" }} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}
