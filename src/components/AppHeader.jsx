import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import {
  Dimensions,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { colors } from "../constants/colors";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const HEADER_HEIGHT = 230;

export default function AppHeader({
  showBack,
  onBackPress,
  showEdit,
  isAdminActive,
  onEditPress,
}) {
  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Image
        source={require("../../assets/trans.logo.png")}
        style={styles.logo}
        resizeMode="cover"
      />

      <View style={styles.overlay}>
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
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
    backgroundColor: colors.navyDark,
    overflow: "hidden",
  },
  logo: {
    width: SCREEN_WIDTH,
    height: HEADER_HEIGHT,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 12,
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
