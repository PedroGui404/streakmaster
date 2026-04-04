import { useThemeMode } from "@/src/contexts/theme-context";

export function useColorScheme() {
  const { themeMode } = useThemeMode();
  return themeMode;
}
