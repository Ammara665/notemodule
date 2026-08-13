import { useState } from "react";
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
import AppHeader from "../../../src/components/AppHeader";
import PinModal from "../../../src/components/PinModal";
import QuickAssignModal from "../../../src/components/QuickAssignModal";
import useAppStore from "../../../src/store/useAppStore";
import { colors } from "../../../src/constants/colors";
import { typography } from "../../../src/constants/typography";
import { deleteAppointment } from "../../../src/firebase/firestoreService";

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

export default function SpeakerDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const speakers = useAppStore((state) => state.speakers);
  const appointments = useAppStore((state) => state.appointments);
  const isAdminSpeakers = useAppStore((state) => state.isAdminSpeakers);
  const setAdminSpeakers = useAppStore((state) => state.setAdminSpeakers);

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [quickAssignVisible, setQuickAssignVisible] = useState(false);
  const [quickAssignSlot, setQuickAssignSlot] = useState(null);

  const speaker = speakers.find((s) => s.id === id);
  const speakerAppointments = appointments.filter(
    (a) => a.personId === id || a.delegateId === id
  );

  function handleEditPress() {
    if (isAdminSpeakers) {
      setAdminSpeakers(false);
    } else {
      setPinModalVisible(true);
    }
  }

  function handlePinSuccess() {
    setAdminSpeakers(true);
  }

  function handleDeleteAppointment(appointment) {
    Alert.alert(
      "Remove Meeting",
      "Remove meeting with " +
        appointment.supplierName +
        " at " +
        appointment.slotTime +
        "?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAppointment({
                id: appointment.id,
                delegateId: appointment.personId || appointment.delegateId,
                supplierId: appointment.supplierId,
                slotNumber: appointment.slotNumber,
                personType: appointment.personType || "speaker",
                personId: appointment.personId || appointment.delegateId,
              });
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  if (!speaker) {
    return (
      <View style={styles.root}>
        <AppHeader
          showBack={true}
          onBackPress={() => router.replace("/(main)/speakers")}
          showEdit={false}
        />
        <View style={styles.centered}>
          <Text style={styles.notFound}>Speaker not found</Text>
        </View>
      </View>
    );
  }

  const progressWidth = (speakerAppointments.length / 8) * 100 + "%";

  return (
    <View style={styles.root}>
      <AppHeader
        showBack={true}
        onBackPress={() => router.replace("/(main)/speakers")}
        showEdit={true}
        isAdminActive={isAdminSpeakers}
        onEditPress={handleEditPress}
      />

      <SafeAreaView style={styles.container} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.profileSection}>
            <View style={styles.profileRow}>
              {speaker.photo ? (
                <Image
                  source={{ uri: speaker.photo }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarLetter}>
                    {(speaker.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={styles.profileInfo}>
                <Text style={styles.name}>{speaker.name}</Text>
                {speaker.jobTitle ? (
                  <Text style={styles.jobTitle}>{speaker.jobTitle}</Text>
                ) : null}
                {speaker.organisation ? (
                  <Text style={styles.organisation}>
                    {speaker.organisation}
                  </Text>
                ) : null}
                {speaker.phone ? (
                  <View style={styles.phoneRow}>
                    <Ionicons
                      name="call-outline"
                      size={12}
                      color={colors.textMuted}
                    />
                    <Text style={styles.phone}>{speaker.phone}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          {speaker.bio ? (
            <View style={styles.bioCard}>
              <View style={styles.bioHeader}>
                <Ionicons
                  name="person-outline"
                  size={16}
                  color={colors.gold}
                />
                <Text style={styles.bioTitle}>About</Text>
              </View>
              <Text style={styles.bioText}>{speaker.bio}</Text>
            </View>
          ) : null}

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Meetings Scheduled</Text>
              <Text style={styles.summaryValue}>
                {speakerAppointments.length + "/8"}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
          </View>

          <View style={styles.scheduleSection}>
            <Text style={styles.sectionTitle}>Meeting Schedule</Text>

            {MEETING_SLOTS.map((slot) => {
              const appointment = speakerAppointments.find(
                (a) => a.slotNumber === slot.slotNumber
              );

              return (
                <View key={slot.slotNumber} style={styles.slotRow}>
                  <Text style={styles.timeLabel}>{slot.slotTime}</Text>

                  {appointment ? (
                    isAdminSpeakers ? (
                      <TouchableOpacity
                        style={[styles.slotCard, styles.slotCardFilled]}
                        activeOpacity={0.7}
                        onPress={() => handleDeleteAppointment(appointment)}
                      >
                        <View style={styles.slotCardRow}>
                          <View style={styles.dotGold} />
                          <Text style={styles.slotName}>
                            {appointment.supplierName}
                          </Text>
                        </View>
                        <Text style={styles.slotSubtext}>
                          Confirmed meeting
                        </Text>
                        <View style={styles.deleteHint}>
                          <Ionicons
                            name="trash-outline"
                            size={12}
                            color={colors.danger}
                          />
                          <Text style={styles.deleteHintText}>
                            Tap to remove
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <View style={[styles.slotCard, styles.slotCardFilled]}>
                        <View style={styles.slotCardRow}>
                          <View style={styles.dotGold} />
                          <Text style={styles.slotName}>
                            {appointment.supplierName}
                          </Text>
                        </View>
                        <Text style={styles.slotSubtext}>
                          Confirmed meeting
                        </Text>
                      </View>
                    )
                  ) : (
                    <TouchableOpacity
                      style={[styles.slotCard, styles.slotCardEmpty]}
                      activeOpacity={isAdminSpeakers ? 0.7 : 1}
                      onPress={() => {
                        if (!isAdminSpeakers) return;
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
                      {isAdminSpeakers ? (
                        <Text style={styles.tapHint}>Tap to assign</Text>
                      ) : null}
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>

      <PinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={handlePinSuccess}
        tabName="speakers"
      />

      <QuickAssignModal
        visible={quickAssignVisible}
        onClose={() => {
          setQuickAssignVisible(false);
          setQuickAssignSlot(null);
        }}
        mode="delegate"
        fixedItem={speaker}
        fixedSlot={quickAssignSlot}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  notFound: {
    fontSize: typography.md,
    color: colors.textMuted,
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
  bioCard: {
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bioHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  bioTitle: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  bioText: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 22,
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
  deleteHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  deleteHintText: {
    fontSize: typography.xs,
    color: colors.danger,
  },
});
