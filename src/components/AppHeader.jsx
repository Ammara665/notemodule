import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  Dimensions,
  Image,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../constants/colors";

const { width: WINDOW_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const SCREEN_WIDTH =
  Platform.OS === "web" ? Math.min(WINDOW_WIDTH, 480) : WINDOW_WIDTH;

function getHeaderHeight(insetsTop) {
  // Scale with screen width so logo + text fit; clamp for small/large phones
  const fromWidth = SCREEN_WIDTH * 0.52;
  const fromHeight = SCREEN_HEIGHT * 0.22;
  const base = Math.min(fromWidth, fromHeight);
  const clamped = Math.min(Math.max(base, 150), 240);
  return Math.round(clamped + insetsTop);
}

export default function AppHeader({
  showBack,
  onBackPress,
  showEdit,
  isAdminActive,
  onEditPress,
}) {
  const insets = useSafeAreaInsets();
  const headerHeight = getHeaderHeight(insets.top);

  return (
    <View style={[styles.container, { height: headerHeight }]}>
      <StatusBar hidden />

      <Image
        source={require("../../assets/trans.logo.png")}
        style={[styles.logo, { height: headerHeight }]}
        resizeMode="contain"
      />

      <View style={[styles.overlay, { paddingTop: Math.max(insets.top, 8) }]}>
        <View style={styles.side}>
          {showBack ? (
            <TouchableOpacity
              onPress={onBackPress}
              activeOpacity={0.7}
              style={styles.iconButton}
            >
              <Ionicons name="arrow-back" size={24} color={colors.surface} />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconPlaceholder} />
          )}
        </View>

        <View style={styles.sideSpacer} />

        <View style={[styles.side, styles.sideRight]}>
          {showEdit ? (
            <TouchableOpacity
              onPress={onEditPress}
              activeOpacity={0.7}
              style={styles.iconButton}
            >
              <Ionicons
                name={
                  isAdminActive ? "lock-open-outline" : "lock-closed-outline"
                }
                size={22}
                color={isAdminActive ? colors.danger : colors.gold}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconPlaceholder} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: Platform.OS === "web" ? "100%" : SCREEN_WIDTH,
    backgroundColor: colors.navyDark,
    overflow: "hidden",
  },
  logo: {
    width: Platform.OS === "web" ? "100%" : SCREEN_WIDTH,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  side: {
    width: 40,
  },
  sideSpacer: {
    flex: 1,
  },
  sideRight: {
    alignItems: "flex-end",
  },
  iconButton: {
    padding: 4,
  },
  iconPlaceholder: {
    width: 32,
    height: 32,
  },
});
