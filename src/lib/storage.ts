import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Thin JSON wrapper over AsyncStorage. Reads never throw: a corrupt or
 * half-written value returns null so the app boots with defaults instead of
 * crashing on launch.
 */
export const storage = {
  async getJson<T>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw == null) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async setJson(key: string, value: unknown): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage being full must not break the flow the user is in.
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Ignore — nothing actionable for the user.
    }
  },
};

export const storageKeys = {
  session: 'v3care.session.v1',
  cart: 'v3care.cart.v1',
  localBookings: 'v3care.localBookings.v1',
  recentSearches: 'v3care.recentSearches.v1',
} as const;
