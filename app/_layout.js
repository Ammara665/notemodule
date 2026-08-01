import { Stack } from "expo-router";
import { colors } from "../src/constants/colors";

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
