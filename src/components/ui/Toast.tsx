import { CircleAlert, CircleCheck, Info, X } from 'lucide-react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './Text';
import { colors, radius, shadow, spacing } from '@/theme';

export type ToastTone = 'success' | 'error' | 'info';

type ToastRecord = {
  id: string;
  message: string;
  tone: ToastTone;
};

type ToastApi = {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const VISIBLE_MS = 4000;
const MAX_VISIBLE = 3;

let sequence = 0;
/** Date.now() alone collides when two toasts are raised in the same millisecond. */
const nextId = () => {
  sequence += 1;
  return `toast-${Date.now()}-${sequence}`;
};

/**
 * App-wide toasts, anchored below the status bar.
 *
 * Timers are tracked in a ref and cleared on unmount, so a toast raised just
 * before the user navigates away cannot fire against an unmounted tree.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const insets = useSafeAreaInsets();

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const trimmed = message.trim();
      if (trimmed.length === 0) return;

      const id = nextId();
      setToasts((current) => [...current, { id, message: trimmed, tone }].slice(-MAX_VISIBLE));

      const timer = setTimeout(() => dismiss(id), VISIBLE_MS);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      timers.current.clear();
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      show,
      success: (message: string) => show(message, 'success'),
      error: (message: string) => show(message, 'error'),
      info: (message: string) => show(message, 'info'),
      dismiss,
    }),
    [dismiss, show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <View pointerEvents="box-none" style={[styles.host, { top: insets.top + spacing.sm }]}>
        {toasts.map((toast) => (
          <Animated.View
            key={toast.id}
            entering={FadeInUp.duration(220)}
            exiting={FadeOutUp.duration(160)}
            layout={LinearTransition.duration(180)}
          >
            <ToastCard toast={toast} onDismiss={() => dismiss(toast.id)} />
          </Animated.View>
        ))}
      </View>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastRecord; onDismiss: () => void }) {
  const palette = tonePalette(toast.tone);
  const Icon = toast.tone === 'success' ? CircleCheck : toast.tone === 'error' ? CircleAlert : Info;

  return (
    <View style={[styles.toast, { borderLeftColor: palette.accent }]}>
      <Icon size={18} color={palette.accent} />
      <Text variant="bodyMedium" style={styles.message}>
        {toast.message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        hitSlop={10}
        onPress={onDismiss}
      >
        <X size={16} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

function tonePalette(tone: ToastTone): { accent: string } {
  switch (tone) {
    case 'success':
      return { accent: colors.success };
    case 'error':
      return { accent: colors.danger };
    case 'info':
      return { accent: colors.info };
  }
}

/** Toasts are used from nearly every screen, so the hook throws if unwrapped. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  host: {
    gap: spacing.sm,
    left: spacing.base,
    position: 'absolute',
    right: spacing.base,
    zIndex: 1000,
  },
  toast: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...shadow.card,
  },
  message: {
    flex: 1,
  },
});
