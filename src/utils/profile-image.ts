import type { ImageSourcePropType } from "react-native";

const FALLBACK = require("@/assets/images/icon.png") as ImageSourcePropType;

const BUILTIN: Record<string, ImageSourcePropType> = {
  icon: require("@/assets/images/icon.png"),
  splash: require("@/assets/images/splash-icon.png"),
  adaptive: require("@/assets/images/adaptive-icon.png"),
  favicon: require("@/assets/images/favicon.png"),
};

/** IDs das fotos padrão (editáveis em `assets/images/`). */
export const BUILTIN_AVATAR_IDS = ["icon", "splash", "adaptive", "favicon"] as const;

export type BuiltinAvatarId = (typeof BUILTIN_AVATAR_IDS)[number];

export function builtinAvatarKey(id: BuiltinAvatarId): string {
  return `builtin:${id}`;
}

export function isBuiltinAvatar(uri: string | null | undefined): boolean {
  return !!uri?.startsWith("builtin:");
}

export function getProfileImageSource(
  profileImageUri: string | null | undefined,
): ImageSourcePropType {
  if (!profileImageUri?.trim()) {
    return FALLBACK;
  }
  const v = profileImageUri.trim();
  if (v.startsWith("builtin:")) {
    const key = v.slice("builtin:".length);
    return BUILTIN[key] ?? FALLBACK;
  }
  return { uri: v };
}
