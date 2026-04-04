import AsyncStorage from "@react-native-async-storage/async-storage";

export const ONBOARDING_COMPLETE_KEY = "@streakmaster/onboarding-complete";
export const USER_PROFILE_KEY = "@streakmaster/user-profile";

export type UserProfile = {
  name: string;
  profileImageUri: string | null;
  age: string;
  city: string;
  mainObjective: string;
  /** Uma palavra retornada pelo classificador (IA). */
  objectiveCategory?: string;
  habitAttemptsPast: string;
  shareWithCommunity: boolean;
};

export async function hasCompletedOnboarding(): Promise<boolean> {
  const value = await AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY);
  return value === "true";
}

export async function setOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true");
}

export async function getUserProfile(): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(USER_PROFILE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
}

export async function saveOnboardingProfile(profile: UserProfile): Promise<void> {
  await saveUserProfile(profile);
  await setOnboardingComplete();
}
