import { useRouter } from "expo-router";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AppHeader from "../../src/components/AppHeader";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";

const { width: WINDOW_WIDTH } = Dimensions.get("window");
const width =
  Platform.OS === "web" ? Math.min(WINDOW_WIDTH, 480) : WINDOW_WIDTH;
const CARD_WIDTH = (width - 48) / 2;

export default function HomeScreen() {
  const router = useRouter();

  const CARDS = [
    {
      title: "Delegates",
      icon: "people-outline",
      route: "/(main)/delegates",
    },
    {
      title: "Partners",
      icon: "business-outline",
      route: "/(main)/suppliers",
    },
    {
      title: "Agenda",
      icon: "list-outline",
      route: "/(main)/agenda",
    },
    {
      title: "Meeting Schedule",
      icon: "calendar-outline",
      route: "/(main)/schedule",
    },
    {
      title: "Dental Groups",
      icon: "tooth-outline",
      iconSet: "material",
      route: "/(main)/panel",
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <AppHeader showBack={false} showEdit={false} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>DENTAL LEADERS SUMMIT</Text>
          <View style={styles.goldDivider} />
          <Text style={styles.heroTagline}>
            {"Connecting the Leaders Shaping the\nFuture of Group Dentistry"}
          </Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons
                name="location-outline"
                size={14}
                color={colors.gold}
              />
              <Text style={styles.metaText}>DALLAS, TEXAS</Text>
            </View>

            <View style={styles.metaDivider} />

            <View style={styles.metaItem}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={colors.gold}
              />
              <Text style={styles.metaText}>4 FEBRUARY 2027</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardsSection}>
          <View style={styles.grid}>
            {CARDS.map((card) => (
              <TouchableOpacity
                key={card.title}
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => router.push(card.route)}
              >
                {card.iconSet === "material" ? (
                  <MaterialCommunityIcons
                    name={card.icon}
                    size={30}
                    color={colors.navy}
                    style={styles.cardIcon}
                  />
                ) : (
                  <Ionicons
                    name={card.icon}
                    size={30}
                    color={colors.navy}
                    style={styles.cardIcon}
                  />
                )}
                <View style={styles.cardUnderline} />
                <Text style={styles.cardTitle}>{card.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Lead · Connect · Grow</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // backgroundColor: colors.navy,
  },
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: "center",
  },
  heroTitle: {
    fontSize: typography.xxl,
    fontWeight: "900",
    color: colors.primary,
    textAlign: "center",
    letterSpacing: 1,
  },
  goldDivider: {
    height: 2,
    width: 80,
    backgroundColor: colors.gold,
    marginVertical: 12,
  },
  heroTagline: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.textSecondary,
    letterSpacing: 0.5,
  },
  metaDivider: {
    width: 1,
    height: 16,
    backgroundColor: colors.border,
  },
  cardsSection: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 14,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    minHeight: 112,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardIcon: {
    marginBottom: 6,
  },
  cardUnderline: {
    height: 2,
    width: 28,
    backgroundColor: colors.gold,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
  },
  cardSubtitle: {
    fontSize: typography.xs,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 4,
  },
  footer: {
    alignItems: "center",
    marginTop: 24,
    paddingBottom: 8,
  },
  footerText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    letterSpacing: 2,
  },
});

