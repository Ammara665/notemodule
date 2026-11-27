import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { colors } from "../src/constants/colors";

// Keep the neutral native splash up until the cream JS splash has painted.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const app = (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </SafeAreaProvider>
  );

  if (Platform.OS === "web") {
    return (
      <View
        style={{
          maxWidth: 480,
          width: "100%",
          alignSelf: "center",
          flex: 1,
          backgroundColor: colors.background,
        }}
      >
        {app}
      </View>
    );
  }

  return app;
}
