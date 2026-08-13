import { useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import useAppStore from "../../../src/store/useAppStore";
import { colors } from "../../../src/constants/colors";
import { typography } from "../../../src/constants/typography";
import { MEETING_SLOTS } from "../../../src/constants/meetingSlots";
import AppHeader from "../../../src/components/AppHeader";
import SlotAssignModal from "../../../src/components/SlotAssignModal";
import { clearDentalGroupSlot } from "../../../src/firebase/firestoreService";

export default function DentalGroupDetailScreen() {
  const { id: rawId } = useLocalSearchParams();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const router = useRouter();
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const delegates = useAppStore((state) => state.delegates);
  const appointments = useAppStore((state) => state.appointments);
  const isAdminPanel = useAppStore((state) => state.isAdminPanel);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);

  const [assignVisible, setAssignVisible] = useState(false);
  const [assignSlot, setAssignSlot] = useState(null);

  const group = dentalGroups.find((g) => g.id === id);

  const members = useMemo(() => {
    if (!group) return [];

    const byMemberIds = (group.memberIds || [])
      .map((memberId) => delegates.find((d) => d.id === memberId))
      .filter(Boolean);

    if (byMemberIds.length > 0) return byMemberIds;

    // Fallback if memberIds is stale/empty but delegates are linked via dentalGroupId
    return delegates.filter((d) => d.dentalGroupId === group.id);
  }, [group, delegates]);

  function getGroupSlotAppointment(slotNumber) {
    return appointments.find(
      (a) => a.dentalGroupId === id && a.slotNumber === slotNumber
    );
  }

  function openAssign(slot) {
    if (!isAdminPanel) return;
    if (members.length === 0) {
      Alert.alert("No delegates", "Add delegates to this dental group first.");
      return;
    }
    setAssignSlot(slot);
    setAssignVisible(true);
  }

  function handleClearSlot(slotNumber, sampleAppt) {
    Alert.alert(
      sampleAppt?.isBreak ? "Remove Break" : "Remove Meeting",
      sampleAppt?.isBreak
        ? "Clear this break for the whole dental group?"
        : "Remove meeting with " +
            (sampleAppt?.supplierName || "partner") +
            " for all delegates in this group?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await clearDentalGroupSlot({
                dentalGroupId: id,
                slotNumber,
                appointments,
              });
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        <AppHeader
          showBack
          onBackPress={() => router.replace("/(main)/panel")}
          showEdit={false}
        />
        <View style={styles.centered}>
          <Text style={styles.notFound}>Dental group not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <AppHeader
        showBack
        onBackPress={() => router.replace("/(main)/panel")}
        showEdit
        isAdminActive={isAdminPanel}
        onEditPress={() => requestAdminToggle("dentalGroups")}
      />
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.hero}>
            {group.logo ? (
              <Image source={{ uri: group.logo }} style={styles.heroLogo} />
            ) : (
              <View style={styles.heroLogoFallback}>
                <Text style={styles.heroLetter}>
                  {(group.name || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <Text style={styles.heroName}>{group.name}</Text>
            {group.location ? (
              <Text style={styles.heroMeta}>{group.location}</Text>
            ) : null}
            {group.practicesCount ? (
              <Text style={styles.heroMeta}>
                {group.practicesCount + " practices"}
              </Text>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Delegates</Text>
          {members.length === 0 ? (
            <Text style={styles.empty}>No delegates in this dental group</Text>
          ) : (
            members.map((person) => (
              <View key={person.id} style={styles.memberRow}>
                {person.photo ? (
                  <Image source={{ uri: person.photo }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarLetter}>
                      {(person.name || "?").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{person.name}</Text>
                  {person.jobTitle ? (
                    <Text style={styles.memberJob}>{person.jobTitle}</Text>
                  ) : null}
                </View>
              </View>
            ))
          )}

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
            Meeting Slots (8)
          </Text>
          <Text style={styles.hint}>
            Assigning a partner or break applies to all delegates in this group.
          </Text>

          {MEETING_SLOTS.map((slot) => {
            const appt = getGroupSlotAppointment(slot.slotNumber);
            const isBreak = !!appt?.isBreak;
            const isMeeting = !!appt && !appt.isBreak;

            return (
              <TouchableOpacity
                key={slot.slotNumber}
                style={[
                  styles.slotRow,
                  isBreak && styles.slotBreak,
                  isMeeting && styles.slotMeeting,
                  !appt && styles.slotFree,
                ]}
                activeOpacity={isAdminPanel ? 0.8 : 1}
                onPress={() => {
                  if (!isAdminPanel) return;
                  if (appt) {
                    handleClearSlot(slot.slotNumber, appt);
                  } else {
                    openAssign(slot);
                  }
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.slotTime}>
                    {"Meeting " + slot.slotNumber + " · " + slot.slotTime}
                  </Text>
                  <Text style={styles.slotStatus}>
                    {isBreak
                      ? "Break (all delegates)"
                      : isMeeting
                        ? "Partner: " +
                          (appt.supplierName || "—") +
                          " (all delegates)"
                        : "Available — tap to assign"}
                  </Text>
                </View>
                {isAdminPanel ? (
                  <Ionicons
                    name={appt ? "close-circle-outline" : "add-circle-outline"}
                    size={20}
                    color={appt ? colors.danger : colors.gold}
                  />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <SlotAssignModal
        visible={assignVisible}
        onClose={() => {
          setAssignVisible(false);
          setAssignSlot(null);
        }}
        group={group}
        members={members}
        slot={assignSlot}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notFound: {
    color: colors.textMuted,
    fontSize: typography.md,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    alignItems: "center",
    marginBottom: 20,
  },
  heroLogo: {
    width: 72,
    height: 72,
    borderRadius: 14,
    marginBottom: 10,
  },
  heroLogoFallback: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  heroLetter: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  heroName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
  },
  heroMeta: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 10,
  },
  hint: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginBottom: 12,
  },
  empty: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontStyle: "italic",
    marginBottom: 8,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  memberName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  memberJob: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  slotFree: {
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  slotMeeting: {
    borderColor: colors.gold,
    backgroundColor: colors.surfaceWarm,
  },
  slotBreak: {
    borderColor: colors.textMuted,
    backgroundColor: colors.surfaceWarm,
  },
  slotTime: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  slotStatus: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
