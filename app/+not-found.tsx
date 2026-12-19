import { useRouter } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { EmptyState, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';

/** Reached only from a bad deep link. */
export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Page not found" />
      <EmptyState
        icon={Compass}
        title="This page does not exist"
        message="The link you followed is no longer valid. Everything is still one tap away from home."
        actionLabel="Go to home"
        onAction={() => router.replace('/(tabs)')}
        secondaryActionLabel="Browse services"
        onSecondaryAction={() => router.replace('/(tabs)/services')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
});
