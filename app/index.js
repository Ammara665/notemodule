import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../src/constants/colors";
import { typography } from "../src/constants/typography";
import { getActiveEvent } from "../src/firebase/firestoreService";
import useAppStore from "../src/store/useAppStore";

export default function SplashScreen() {
  const router = useRouter();
  const setActiveEvent = useAppStore((state) => state.setActiveEvent);

  useEffect(() => {
    async function loadApp() {
      try {
        const event = await getActiveEvent();
        if (event) {
          setActiveEvent(event);
        }
        router.replace("/(main)/home");
      } catch (e) {
        console.error("App load error:", e);
        router.replace("/(main)/home");
      }
    }

    loadApp();
  }, [router, setActiveEvent]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.line} />
        <Text style={styles.title}>DLS Connect</Text>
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
