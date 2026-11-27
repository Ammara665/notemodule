import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import useAppStore from "../../src/store/useAppStore";
import { deleteAppointment } from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import AppointmentModal from "../../src/components/AppointmentModal";
import AppHeader from "../../src/components/AppHeader";
import {
  MEETING_SLOTS,
  toSlotNumber,
} from "../../src/constants/meetingSlots";
import { showAlert, showConfirm } from "../../src/utils/dialog";

export default function ScheduleScreen() {
  const router = useRouter();
  const appointments = useAppStore((state) => state.appointments);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const suppliers = useAppStore((state) => state.suppliers);
  const isAdminSchedule = useAppStore((state) => state.isAdminSchedule);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);
  const [appointmentModalVisible, setAppointmentModalVisible] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  function getDentalGroupName(appointment) {
    if (appointment.dentalGroupName) return appointment.dentalGroupName;
    if (appointment.dentalGroupId) {
      const group = dentalGroups.find((g) => g.id === appointment.dentalGroupId);
      if (group?.name) return group.name;
    }
    return (
      appointment.personOrganisation ||
      appointment.organisation ||
      "—"
    );
  }

  // One card per partner + dental group at a slot (several delegates share it)
  const entriesBySlot = useMemo(() => {
    const map = {};
    for (const slot of MEETING_SLOTS) {
      map[slot.slotNumber] = [];
    }

    const grouped = {};

    for (const appointment of appointments || []) {
      if (appointment.isBreak) continue;
      if (
        appointment.supplierId &&
        !(suppliers || []).some((s) => s.id === appointment.supplierId)
      ) {
        continue;
      }
      if (
        appointment.dentalGroupId &&
        !(dentalGroups || []).some((g) => g.id === appointment.dentalGroupId)
      ) {
        continue;
      }

      const slotNumber = toSlotNumber(
        appointment.slotNumber,
        appointment.slotTime
      );
      if (!map[slotNumber]) continue;

      const isSpeaker = appointment.personType === "speaker";
      const supplierId = appointment.supplierId || "";
      const groupId = appointment.dentalGroupId || null;
      const key = groupId
        ? slotNumber + "|" + supplierId + "|" + groupId
        : slotNumber + "|" + appointment.id;

      if (!grouped[key]) {
        grouped[key] = {
          id: key,
          kind: isSpeaker ? "speaker" : "delegate",
          sample: appointment,
          groupAppointments: [],
          supplierName: appointment.supplierName || "—",
          dentalGroupName: isSpeaker ? "—" : getDentalGroupName(appointment),
          dentalGroupId: groupId,
          delegateNames: [],
          speakerName: isSpeaker ? appointment.personName || "—" : "—",
          isBreak: false,
          slotNumber,
        };
      }

      grouped[key].groupAppointments.push(appointment);
      const name = appointment.personName || appointment.delegateName || "";
      if (name && !grouped[key].delegateNames.includes(name)) {
        grouped[key].delegateNames.push(name);
      }
    }

    for (const entry of Object.values(grouped)) {
      map[entry.slotNumber].push(entry);
    }

    return map;
  }, [appointments, dentalGroups, suppliers]);

  function handleDeleteEntry(entry) {
    const count = entry.delegateNames.length;
    const label =
      entry.kind === "speaker"
        ? entry.speakerName
        : entry.dentalGroupName && entry.dentalGroupName !== "—"
          ? entry.dentalGroupName +
            (count ? " (" + count + " delegate" + (count === 1 ? "" : "s") + ")" : "")
          : entry.delegateNames[0] || "this meeting";

    showConfirm(
      "Remove Meeting",
      "Remove meeting between " + entry.supplierName + " and " + label + "?",
      "Remove",
      async () => {
        try {
          const toRemove =
            entry.groupAppointments && entry.groupAppointments.length > 0
              ? entry.groupAppointments
              : [entry.sample];
          for (const item of toRemove) {
            await deleteAppointment(item);
          }
        } catch (e) {
          showAlert("Error", e.message);
        }
      }
    );
  }

  function handleEditEntry(entry) {
    // Prefer a sample that carries dentalGroupId so edit can replace the whole group meeting
    setSelectedAppointment(entry.sample);
    setAppointmentModalVisible(true);
  }

  function handleCloseModal() {
    setAppointmentModalVisible(false);
    setSelectedAppointment(null);
  }

  function renderHeader() {
    return (
      <AppHeader
        showBack
        onBackPress={() => router.replace("/(main)/home")}
        showEdit
        isAdminActive={isAdminSchedule}
        onEditPress={() => requestAdminToggle("schedule")}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      {renderHeader()}
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.eventHeader}>
            <Text style={styles.eventName}>Scheduled Meetings</Text>
            <Text style={styles.eventDate}>Event date: 4 February 2027</Text>
          </View>

          {MEETING_SLOTS.map((slot, index) => {
            const entries = entriesBySlot[slot.slotNumber] || [];

            return (
              <View key={slot.slotNumber}>
                <View style={styles.slotHeader}>
                  <View style={styles.goldBar} />
                  <Text style={styles.slotTitle}>
                    {"Meeting " + (index + 1)}
                  </Text>
                  <Text style={styles.slotTime}>{slot.slotTime}</Text>
                </View>

                {entries.length === 0 ? (
                  <View style={styles.emptySlot}>
                    <Text style={styles.emptySlotText}>
                      No meetings scheduled
                    </Text>
                  </View>
                ) : (
                  entries.map((entry) => (
                    <View key={entry.id} style={styles.appointmentCard}>
                      <View style={styles.appointmentRow}>
                        <View style={styles.appointmentInfo}>
                          <Text style={styles.partyLine}>
                            <Text style={styles.partyLabel}>Partner: </Text>
                            {entry.supplierName}
                          </Text>
                          <Text style={styles.partyLine}>
                            <Text style={styles.partyLabel}>
                              Dental Group:{" "}
                            </Text>
                            {entry.dentalGroupName}
                          </Text>
                          {entry.delegateNames.length > 0 ? (
                            <View style={styles.nestedBlock}>
                              <Text style={styles.nestedLabel}>
                                {"Delegates (" +
                                  entry.delegateNames.length +
                                  ")"}
                              </Text>
                              {entry.delegateNames.map((name) => (
                                <Text key={name} style={styles.nestedName}>
                                  {"· " + name}
                                </Text>
                              ))}
                            </View>
                          ) : null}
                        </View>

                        {isAdminSchedule ? (
                          <View style={styles.adminIcons}>
                            {entry.kind === "speaker" ? (
                            <TouchableOpacity
                              onPress={() => handleEditEntry(entry)}
                              style={styles.iconButton}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="create-outline"
                                size={18}
                                color={colors.gold}
                              />
                            </TouchableOpacity>
                            ) : null}
                            <TouchableOpacity
                              onPress={() => handleDeleteEntry(entry)}
                              style={styles.iconButton}
                              activeOpacity={0.7}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={18}
                                color={colors.danger}
                              />
                            </TouchableOpacity>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </View>
            );
          })}
        </ScrollView>

        {isAdminSchedule ? (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => {
              setSelectedAppointment(null);
              setAppointmentModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={28} color={colors.surface} />
          </TouchableOpacity>
        ) : null}

        <AppointmentModal
          visible={appointmentModalVisible}
          onClose={handleCloseModal}
          appointment={selectedAppointment}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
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
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    paddingTop: 8,
  },
  eventHeader: {
    marginTop: 16,
    marginBottom: 8,
    alignItems: "center",
  },
  eventName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
    marginBottom: 8,
  },
  eventDate: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: 8,
  },
  slotHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    marginTop: 16,
  },
  goldBar: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: colors.gold,
    marginRight: 10,
  },
  slotTitle: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  slotTime: {
    fontSize: typography.sm,
    color: colors.gold,
    marginLeft: 8,
  },
  emptySlot: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  emptySlotText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontStyle: "italic",
    textAlign: "center",
  },
  appointmentCard: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 6,
  },
  appointmentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  appointmentInfo: {
    flex: 1,
  },
  partyLine: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  partyLabel: {
    fontWeight: typography.bold,
    color: colors.primary,
  },
  nestedBlock: {
    marginTop: 6,
    marginBottom: 2,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: colors.gold,
  },
  nestedLabel: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.textMuted,
    marginBottom: 2,
  },
  nestedName: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 1,
  },
  adminIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 8,
    paddingTop: 2,
  },
  iconButton: {
    padding: 4,
  },
});
