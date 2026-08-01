import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import useAppStore from "../../../src/store/useAppStore";
import { colors } from "../../../src/constants/colors";
import { typography } from "../../../src/constants/typography";
import QuickAssignModal from "../../../src/components/QuickAssignModal";

const MEETING_SLOTS = [
  { slotNumber: 1, slotTime: "10:20 - 10:40" },
  { slotNumber: 2, slotTime: "10:45 - 11:05" },
  { slotNumber: 3, slotTime: "11:55 - 12:15" },
  { slotNumber: 4, slotTime: "12:20 - 12:40" },
  { slotNumber: 5, slotTime: "14:20 - 14:40" },
  { slotNumber: 6, slotTime: "14:45 - 15:05" },
  { slotNumber: 7, slotTime: "15:55 - 16:15" },
  { slotNumber: 8, slotTime: "16:20 - 16:40" },
];

export default function DelegateDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const delegates = useAppStore((state) => state.delegates);
  const appointments = useAppStore((state) => state.appointments);
  const isAdminDelegates = useAppStore((state) => state.isAdminDelegates);
  const [quickAssignVisible, setQuickAssignVisible] = useState(false);
  const [quickAssignSlot, setQuickAssignSlot] = useState(null);

  const delegate = delegates.find((d) => d.id === id);
  const delegateAppointments = appointments.filter((a) => a.delegateId === id);

  if (!delegate) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.notFound}>Delegate not found</Text>
      </SafeAreaView>
    );
  }

  const progressWidth = (delegateAppointments.length / 8) * 100 + "%";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.7}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {delegate.name}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            {delegate.photo ? (
              <Image
                source={{ uri: delegate.photo }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarLetter}>
                  {(delegate.name || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.profileInfo}>
              <Text style={styles.name}>{delegate.name}</Text>
              {delegate.jobTitle ? (
                <Text style={styles.jobTitle}>{delegate.jobTitle}</Text>
              ) : null}
              {delegate.organisation ? (
                <Text style={styles.organisation}>{delegate.organisation}</Text>
              ) : null}
              {delegate.phone ? (
                <View style={styles.phoneRow}>
                  <Ionicons
                    name="call-outline"
                    size={12}
                    color={colors.textMuted}
                  />
                  <Text style={styles.phone}>{delegate.phone}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Meetings Scheduled</Text>
            <Text style={styles.summaryValue}>
              {delegateAppointments.length + "/8"}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </View>

        <View style={styles.scheduleSection}>
          <Text style={styles.sectionTitle}>Meeting Schedule</Text>

          {MEETING_SLOTS.map((slot) => {
            const appointment = delegateAppointments.find(
              (a) => a.slotNumber === slot.slotNumber
            );

            return (
              <View key={slot.slotNumber} style={styles.slotRow}>
                <Text style={styles.timeLabel}>{slot.slotTime}</Text>

                {appointment ? (
                  <View style={[styles.slotCard, styles.slotCardFilled]}>
                    <View style={styles.slotCardRow}>
                      <View style={styles.dotGold} />
                      <Text style={styles.slotName}>
                        {appointment.supplierName}
                      </Text>
                    </View>
                    <Text style={styles.slotSubtext}>Confirmed meeting</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.slotCard, styles.slotCardEmpty]}
                    activeOpacity={isAdminDelegates ? 0.7 : 1}
                    onPress={() => {
                      if (!isAdminDelegates) return;
                      setQuickAssignSlot({
                        slotNumber: slot.slotNumber,
                        slotTime: slot.slotTime,
                      });
                      setQuickAssignVisible(true);
                    }}
                  >
                    <View style={styles.slotCardRow}>
                      <View style={styles.dotMuted} />
                      <Text style={styles.availableText}>Available</Text>
                    </View>
                    {isAdminDelegates ? (
                      <Text style={styles.tapHint}>Tap to assign</Text>
                    ) : null}
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <QuickAssignModal
        visible={quickAssignVisible}
        onClose={() => {
          setQuickAssignVisible(false);
          setQuickAssignSlot(null);
        }}
        mode="delegate"
        fixedItem={delegate}
        fixedSlot={quickAssignSlot}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  notFound: {
    fontSize: typography.md,
    color: colors.textMuted,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backButton: {
    marginRight: 12,
  },
  headerTitle: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileSection: {
    padding: 20,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  jobTitle: {
    fontSize: typography.md,
    color: colors.textSecondary,
    marginTop: 2,
  },
  organisation: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 2,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  phone: {
    fontSize: typography.sm,
    color: colors.textMuted,
  },
  summaryCard: {
    margin: 16,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLabel: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  summaryValue: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginTop: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
  },
  scheduleSection: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 12,
    marginTop: 4,
  },
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  timeLabel: {
    width: 90,
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  slotCard: {
    flex: 1,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
  },
  slotCardFilled: {
    borderColor: colors.gold,
    backgroundColor: colors.surface,
  },
  slotCardEmpty: {
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  slotCardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dotGold: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },
  dotMuted: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  slotName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  slotSubtext: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  availableText: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontStyle: "italic",
  },
  tapHint: {
    fontSize: typography.xs,
    color: colors.gold,
    marginTop: 2,
  },
});
