import {
  createContext,
  type FC,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsDark, usePalette } from '@/constants/palette';

export interface SnackbarOptions {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface SnackbarContextValue {
  showSnackbar: (options: SnackbarOptions) => void;
}

const SnackbarContext = createContext<SnackbarContextValue>({
  showSnackbar: () => {},
});

export function useSnackbar() {
  return useContext(SnackbarContext);
}

export const SnackbarProvider: FC<{ children: ReactNode }> = ({
  children,
}) => {
  const palette = usePalette();
  const isDark = useIsDark();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<SnackbarOptions | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function hide() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 16,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setCurrent(null);
    });
  }

  function showSnackbar(options: SnackbarOptions) {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCurrent(options);
    opacity.setValue(0);
    translateY.setValue(16);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    timerRef.current = setTimeout(() => {
      hide();
    }, options.durationMs ?? 3800);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleAction() {
    const fn = current?.onAction;
    hide();
    fn?.();
  }

  return (
    <SnackbarContext.Provider value={{ showSnackbar }}>
      {children}
      {current && (
        <View
          pointerEvents="box-none"
          style={[
            styles.overlay,
            { bottom: insets.bottom + 76 },
          ]}>
          <Animated.View
            style={[
              styles.bar,
              {
                backgroundColor: palette.snackbarBg,
                borderColor: isDark ? palette.border : 'transparent',
                opacity,
                transform: [{ translateY }],
              },
            ]}>
            <Text style={styles.message} numberOfLines={1}>
              {current.message}
            </Text>
            {current.actionLabel && (
              <Pressable
                onPress={handleAction}
                android_ripple={{
                  color: palette.snackbarAction + '40',
                  borderless: false,
                  foreground: true,
                }}
                style={({ pressed }) => [
                  styles.actionBtn,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <Text
                  style={[styles.actionText, { color: palette.snackbarAction }]}>
                  {current.actionLabel}
                </Text>
              </Pressable>
            )}
          </Animated.View>
        </View>
      )}
    </SnackbarContext.Provider>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  message: {
    flex: 1,
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '600',
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    overflow: 'hidden',
  },
  actionText: {
    color: '#60A5FA',
    fontSize: 14,
    fontWeight: '700',
  },
});
