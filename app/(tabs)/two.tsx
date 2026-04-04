import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemeMode } from "@/src/contexts/theme-context";

export default function TabTwoScreen() {
  const { themeMode, setThemeMode } = useThemeMode();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Configuracoes</Text>
      <Text style={styles.subtitle}>Escolha o tema do aplicativo</Text>

      <View style={styles.row}>
        <Pressable
          style={[
            styles.themeButton,
            themeMode === "light" && styles.themeButtonSelected,
          ]}
          onPress={() => setThemeMode("light")}
        >
          <Text
            style={[
              styles.themeButtonText,
              themeMode === "light" && styles.themeButtonTextSelected,
            ]}
          >
            Light Mode
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.themeButton,
            themeMode === "dark" && styles.themeButtonSelected,
          ]}
          onPress={() => setThemeMode("dark")}
        >
          <Text
            style={[
              styles.themeButtonText,
              themeMode === "dark" && styles.themeButtonTextSelected,
            ]}
          >
            Dark Mode
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 8,
    color: "#111827",
  },
  subtitle: {
    fontSize: 14,
    color: "#4B5563",
    marginBottom: 18,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  themeButton: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#F9FAFB",
  },
  themeButtonSelected: {
    borderColor: "#2563EB",
    backgroundColor: "#EFF6FF",
  },
  themeButtonText: {
    color: "#1F2937",
    fontWeight: "600",
  },
  themeButtonTextSelected: {
    color: "#1D4ED8",
  },
});
