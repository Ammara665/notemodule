import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { colors } from "../src/constants/colors";
import { typography } from "../src/constants/typography";
import { getActiveEvent } from "../src/firebase/firestoreService";
import useAppStore from "../src/store/useAppStore";

export default function AppSplashScreen() {
  const router = useRouter();
  const setActiveEvent = useAppStore((state) => state.setActiveEvent);
  const [nativeSplashHidden, setNativeSplashHidden] = useState(false);

  const hideNativeSplash = useCallback(async () => {
    if (nativeSplashHidden) return;
    try {
      await SplashScreen.hideAsync();
    } catch (_) {
      // already hidden
    }
    setNativeSplashHidden(true);
  }, [nativeSplashHidden]);

  useEffect(() => {
    let cancelled = false;

    async function loadApp() {
      try {
        const event = await getActiveEvent();
        if (cancelled) return;
        if (event) {
          setActiveEvent(event);
        }
        router.replace("/(main)/home");
      } catch (e) {
        console.error("App load error:", e);
        if (!cancelled) {
          router.replace("/(main)/home");
        }
      }
    }

    loadApp();
    return () => {
      cancelled = true;
    };
  }, [router, setActiveEvent]);

  return (
    <SafeAreaView
      style={styles.container}
      onLayout={() => {
        // Cream JS splash is on screen — dismiss the neutral native splash.
        hideNativeSplash();
      }}
    >
      <View style={styles.content}>
        <View style={styles.line} />
        <Text
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          DLS Connect
        </Text>
        <Text style={styles.subtitle}>Dental Leaders Summit</Text>
        <Text style={styles.tagline}>Lead · Connect · Grow</Text>
        <View style={styles.line} />
        <ActivityIndicator size="small" color={colors.gold} style={styles.spinner} />
        <Text style={styles.loadingText}>Loading event...</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  line: {
    height: 2,
    width: 60,
    backgroundColor: colors.gold,
    marginVertical: 16,
  },
  title: {
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.lg,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  tagline: {
    fontSize: typography.sm,
    color: colors.gold,
    textAlign: "center",
    marginTop: 8,
  },
  spinner: {
    marginTop: 24,
  },
  loadingText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 12,
  },
});
