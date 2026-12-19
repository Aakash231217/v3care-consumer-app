import { Image } from 'expo-image';
import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useSessionStore } from '@/store/session';
import { colors, spacing } from '@/theme';

/**
 * Boot gate.
 *
 * Waits for the persisted session to be read, then sends the customer either to
 * the city picker (first launch) or straight into the app. Rendering a Redirect
 * before hydration finishes would bounce an existing user to the city picker on
 * every cold start.
 */
export default function BootScreen() {
  const hydrated = useSessionStore((state) => state.hydrated);
  const city = useSessionStore((state) => state.city);

  if (!hydrated) {
    return (
      <View style={styles.container}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          contentFit="contain"
          transition={0}
        />
        <ActivityIndicator color={colors.primary} />
        <Text variant="caption" tone="muted">
          Getting things ready
        </Text>
      </View>
    );
  }

  return <Redirect href={city ? '/(tabs)' : '/city'} />;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    flex: 1,
    gap: spacing.base,
    justifyContent: 'center',
  },
  logo: {
    height: 68,
    marginBottom: spacing.sm,
    width: 160,
  },
});
