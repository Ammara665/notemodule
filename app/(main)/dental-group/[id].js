import { useMemo, useState } from "react";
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
import { MEETING_SLOTS, sameSlot } from "../../../src/constants/meetingSlots";
import AppHeader from "../../../src/components/AppHeader";
import SlotAssignModal from "../../../src/components/SlotAssignModal";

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
  const [assignMember, setAssignMember] = useState(null);
  const [assignAppointment, setAssignAppointment] = useState(null);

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

  function getMemberSlotAppointment(memberId, slot) {
    return appointments.find(
      (a) =>
        (a.personId === memberId || a.delegateId === memberId) &&
        sameSlot(a.slotNumber, a.slotTime, slot.slotNumber, slot.slotTime)
    );
  }

  function openAssign(slot, member, appointment) {
    if (!isAdminPanel) return;
    setAssignSlot(slot);
    setAssignMember(member);
    setAssignAppointment(appointment || null);
    setAssignVisible(true);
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
            members.map((person) => {
              const isSpeaker =
                person.isSpeaker === true || person.isSpeaker === "true";
              return (
                <View key={person.id} style={styles.memberRow}>
                  {person.photo ? (
                    <Image
                      source={{ uri: person.photo }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={styles.avatarFallback}>
                      <Text style={styles.avatarLetter}>
                        {(person.name || "?").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={styles.memberNameRow}>
                      <Text style={styles.memberName}>{person.name}</Text>
                      {isSpeaker ? (
                        <View style={styles.speakerTag}>
                          <Text style={styles.speakerTagText}>Speaker</Text>
                        </View>
                      ) : null}
                    </View>
                    {person.jobTitle ? (
                      <Text style={styles.memberJob}>{person.jobTitle}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
            Meeting Slots (8)
          </Text>
          <Text style={styles.hint}>
            Assign each delegate to a partner for that time slot.
          </Text>

          {MEETING_SLOTS.map((slot) => (
            <View key={slot.slotNumber} style={styles.slotCard}>
              <Text style={styles.slotTime}>
                {"Meeting " + slot.slotNumber + " · " + slot.slotTime}
              </Text>

              {members.length === 0 ? (
                <Text style={styles.empty}>No delegates in this group</Text>
              ) : (
                members.map((person) => {
                  const appt = getMemberSlotAppointment(person.id, slot);
                  const isSpeaker =
                    person.isSpeaker === true || person.isSpeaker === "true";
                  const status = appt
                    ? appt.isBreak
                      ? "Break"
                      : appt.supplierName || "Partner"
                    : isAdminPanel
                      ? "Assign partner"
                      : "Not assigned";

                  return (
                    <TouchableOpacity
                      key={person.id}
                      style={[
                        styles.memberSlotRow,
                        appt?.isBreak && styles.memberSlotBreak,
                        appt && !appt.isBreak && styles.memberSlotMeeting,
                      ]}
                      activeOpacity={isAdminPanel ? 0.8 : 1}
                      onPress={() => {
                        if (!isAdminPanel) return;
                        openAssign(slot, person, appt);
                      }}
                    >
                      {person.photo ? (
                        <Image
                          source={{ uri: person.photo }}
                          style={styles.slotAvatar}
                        />
                      ) : (
                        <View style={styles.slotAvatarFallback}>
                          <Text style={styles.slotAvatarLetter}>
                            {(person.name || "?").charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <View style={styles.memberNameRow}>
                          <Text style={styles.memberName}>{person.name}</Text>
                          {isSpeaker ? (
                            <View style={styles.speakerTag}>
                              <Text style={styles.speakerTagText}>
                                Speaker
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.slotStatus,
                            !appt && styles.slotStatusMuted,
                          ]}
                        >
                          {status}
                        </Text>
                      </View>
                      {isAdminPanel ? (
                        <Ionicons
                          name={
                            appt ? "create-outline" : "add-circle-outline"
                          }
                          size={20}
                          color={appt ? colors.gold : colors.textMuted}
                        />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          ))}
        </ScrollView>
      </View>

      <SlotAssignModal
        visible={assignVisible}
        onClose={() => {
          setAssignVisible(false);
          setAssignSlot(null);
          setAssignMember(null);
          setAssignAppointment(null);
        }}
        group={group}
        member={assignMember}
        slot={assignSlot}
        existingAppointment={assignAppointment}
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
  memberNameRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  memberName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  speakerTag: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  speakerTagText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  memberJob: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  slotCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 12,
  },
  slotTime: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 10,
  },
  memberSlotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  memberSlotMeeting: {
    borderColor: colors.gold,
    backgroundColor: colors.surfaceWarm,
  },
  memberSlotBreak: {
    borderColor: colors.textMuted,
    backgroundColor: colors.surfaceWarm,
  },
  slotAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  slotAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  slotAvatarLetter: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  slotStatus: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  slotStatusMuted: {
    color: colors.textMuted,
  },
});
