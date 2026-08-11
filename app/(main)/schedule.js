import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToAppointments,
  deleteAppointment,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import AppointmentModal from "../../src/components/AppointmentModal";
import AppHeader from "../../src/components/AppHeader";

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

export default function ScheduleScreen() {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const appointments = useAppStore((state) => state.appointments);
  const setAppointments = useAppStore((state) => state.setAppointments);
  const isAdminSchedule = useAppStore((state) => state.isAdminSchedule);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);
  const [loading, setLoading] = useState(true);
  const [appointmentModalVisible, setAppointmentModalVisible] = useState(false);

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToAppointments(activeEvent.id, (data) => {
        setAppointments(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setAppointments]);

  function getSlotAppointments(slotNumber) {
    return appointments.filter((a) => a.slotNumber === slotNumber);
  }

  function handleDeleteAppointment(appointment) {
    Alert.alert(
      "Remove Meeting",
      "Remove meeting between " +
        appointment.delegateName +
        " and " +
        appointment.supplierName +
        "?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAppointment(appointment);
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  function renderHeader() {
    return (
      <AppHeader
        showBack={false}
        showEdit
        isAdminActive={isAdminSchedule}
        onEditPress={() => requestAdminToggle("schedule")}
      />
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        {renderHeader()}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      {renderHeader()}
      <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeEvent ? (
          <View style={styles.eventHeader}>
            <Text style={styles.eventName}>{activeEvent.name}</Text>
            <Text style={styles.eventDate}>{activeEvent.date}</Text>
          </View>
        ) : null}

        {MEETING_SLOTS.map((slot) => {
          const slotAppointments = getSlotAppointments(slot.slotNumber);

          return (
            <View key={slot.slotNumber}>
              <View style={styles.slotHeader}>
                <View style={styles.goldBar} />
                <Text style={styles.slotTitle}>
                  {"Meeting " + slot.slotNumber}
                </Text>
                <Text style={styles.slotTime}>{slot.slotTime}</Text>
              </View>

              {slotAppointments.length === 0 ? (
                <View style={styles.emptySlot}>
                  <Text style={styles.emptySlotText}>
                    No meetings scheduled
                  </Text>
                </View>
              ) : (
                slotAppointments.map((appointment) => (
                  <View key={appointment.id} style={styles.appointmentCard}>
                    <View style={styles.appointmentRow}>
                      <View style={styles.appointmentInfo}>
                        <Text style={styles.supplierName}>
                          {appointment.supplierName}
                        </Text>

                        <View style={styles.delegateRow}>
                          <Ionicons
                            name="arrow-forward"
                            size={12}
                            color={colors.gold}
                          />
                          <Text style={styles.delegateName}>
                            {appointment.delegateName}
                          </Text>
                        </View>

                        {appointment.delegateOrganisation ? (
                          <Text style={styles.organisation}>
                            {appointment.delegateOrganisation}
                          </Text>
                        ) : null}
                      </View>

                      {isAdminSchedule ? (
                        <TouchableOpacity
                          onPress={() => handleDeleteAppointment(appointment)}
                          style={styles.deleteButton}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color={colors.danger}
                          />
                        </TouchableOpacity>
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
          onPress={() => setAppointmentModalVisible(true)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color={colors.surface} />
        </TouchableOpacity>
      ) : null}

      <AppointmentModal
        visible={appointmentModalVisible}
        onClose={() => setAppointmentModalVisible(false)}
      />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    // backgroundColor: colors.navy,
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
    marginBottom: 0,
  },
  eventName: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  eventDate: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginBottom: 16,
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
    alignItems: "center",
  },
  appointmentInfo: {
    flex: 1,
  },
  supplierName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  delegateRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  delegateName: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  organisation: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  deleteButton: {
    padding: 4,
  },
});
