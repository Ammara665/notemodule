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
import useAppStore from "../../../src/store/useAppStore";
import { colors } from "../../../src/constants/colors";
import { typography } from "../../../src/constants/typography";
import QuickAssignModal from "../../../src/components/QuickAssignModal";
import AppHeader from "../../../src/components/AppHeader";
import {
  deleteAppointment,
  clearDentalGroupSlot,
} from "../../../src/firebase/firestoreService";
import { MEETING_SLOTS } from "../../../src/constants/meetingSlots";

export default function SupplierDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const suppliers = useAppStore((state) => state.suppliers);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const appointments = useAppStore((state) => state.appointments);
  const isAdminSuppliers = useAppStore((state) => state.isAdminSuppliers);
  const [quickAssignVisible, setQuickAssignVisible] = useState(false);
  const [quickAssignSlot, setQuickAssignSlot] = useState(null);

  const supplier = suppliers.find((s) => s.id === id);
  const supplierAppointments = appointments.filter((a) => a.supplierId === id);

  function getSlotDisplay(slotNumber) {
    const slotAppts = supplierAppointments.filter(
      (a) => a.slotNumber === slotNumber
    );
    if (slotAppts.length === 0) return null;

    const groupAppt = slotAppts.find((a) => a.dentalGroupId);
    if (groupAppt) {
      const group = dentalGroups.find((g) => g.id === groupAppt.dentalGroupId);
      return {
        kind: "dentalGroup",
        sample: groupAppt,
        title:
          groupAppt.dentalGroupName ||
          group?.name ||
          groupAppt.personOrganisation ||
          "Dental Group",
        subtitle:
          slotAppts.length +
          " delegate" +
          (slotAppts.length === 1 ? "" : "s"),
        tag: "Dental Group",
      };
    }

    const appointment = slotAppts[0];
    return {
      kind: appointment.personType === "speaker" ? "speaker" : "other",
      sample: appointment,
      title: appointment.personName || appointment.delegateName || "—",
      subtitle: appointment.personOrganisation || "",
      tag: appointment.personType === "speaker" ? "Speaker" : null,
    };
  }

  const filledSlots = MEETING_SLOTS.filter(
    (slot) => getSlotDisplay(slot.slotNumber) !== null
  ).length;

  function handleDeleteSlot(display) {
    const appointment = display.sample;
    Alert.alert(
      "Remove Meeting",
      display.kind === "dentalGroup"
        ? "Remove meeting with " +
            display.title +
            " (all nested delegates) at " +
            appointment.slotTime +
            "?"
        : "Remove meeting with " +
            display.title +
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
              if (display.kind === "dentalGroup" && appointment.dentalGroupId) {
                await clearDentalGroupSlot({
                  dentalGroupId: appointment.dentalGroupId,
                  slotNumber: appointment.slotNumber,
                  appointments,
                });
              } else {
                await deleteAppointment({
                  id: appointment.id,
                  delegateId: appointment.personId || appointment.delegateId,
                  supplierId: appointment.supplierId,
                  slotNumber: appointment.slotNumber,
                  personType: appointment.personType || "delegate",
                  personId: appointment.personId || appointment.delegateId,
                });
              }
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  if (!supplier) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        <AppHeader showBack onBackPress={() => router.replace("/(main)/suppliers")} showEdit={false} />
        <View style={styles.centered}>
          <Text style={styles.notFound}>Supplier not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const progressWidth = (filledSlots / 8) * 100 + "%";

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <AppHeader showBack onBackPress={() => router.replace("/(main)/suppliers")} showEdit={false} />
      <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            {supplier.logo ? (
              <Image source={{ uri: supplier.logo }} style={styles.logo} />
            ) : (
              <View style={styles.logoFallback}>
                <Text style={styles.logoLetter}>
                  {(supplier.name || "?").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <View style={styles.profileInfo}>
              <Text style={styles.name}>{supplier.name}</Text>
              {supplier.category ? (
                <View style={styles.categoryPill}>
                  <Text style={styles.categoryText}>{supplier.category}</Text>
                </View>
              ) : null}
              {supplier.description ? (
                <Text style={styles.description} numberOfLines={3}>
                  {supplier.description}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Meeting Slots</Text>
            <Text style={styles.summaryValue}>
              {filledSlots + "/8 filled"}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
        </View>

        <View style={styles.scheduleSection}>
          <Text style={styles.sectionTitle}>Meeting Schedule</Text>

          {MEETING_SLOTS.map((slot) => {
            const display = getSlotDisplay(slot.slotNumber);

            return (
              <View key={slot.slotNumber} style={styles.slotRow}>
                <Text style={styles.timeLabel}>{slot.slotTime}</Text>

                {display ? (
                  isAdminSuppliers ? (
                    <TouchableOpacity
                      style={[styles.slotCard, styles.slotCardFilled]}
                      activeOpacity={0.7}
                      onPress={() => handleDeleteSlot(display)}
                    >
                      <View style={styles.slotCardRow}>
                        <View style={styles.dotGold} />
                        <Text style={styles.slotName}>{display.title}</Text>
                      </View>
                      {display.subtitle ? (
                        <Text style={styles.slotSubtext}>
                          {display.subtitle}
                        </Text>
                      ) : null}
                      {display.tag === "Dental Group" ? (
                        <View style={styles.typeTagDelegate}>
                          <Text style={styles.typeTagDelegateText}>
                            Dental Group
                          </Text>
                        </View>
                      ) : null}
                      {display.tag === "Speaker" ? (
                        <View style={styles.typeTagSpeaker}>
                          <Text style={styles.typeTagSpeakerText}>
                            Speaker
                          </Text>
                        </View>
                      ) : null}
                      <View style={styles.deleteHint}>
                        <Ionicons
                          name="trash-outline"
                          size={12}
                          color={colors.danger}
                        />
                        <Text style={styles.deleteHintText}>Tap to remove</Text>
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.slotCard, styles.slotCardFilled]}>
                      <View style={styles.slotCardRow}>
                        <View style={styles.dotGold} />
                        <Text style={styles.slotName}>{display.title}</Text>
                      </View>
                      {display.subtitle ? (
                        <Text style={styles.slotSubtext}>
                          {display.subtitle}
                        </Text>
                      ) : null}
                      {display.tag === "Dental Group" ? (
                        <View style={styles.typeTagDelegate}>
                          <Text style={styles.typeTagDelegateText}>
                            Dental Group
                          </Text>
                        </View>
                      ) : null}
                      {display.tag === "Speaker" ? (
                        <View style={styles.typeTagSpeaker}>
                          <Text style={styles.typeTagSpeakerText}>
                            Speaker
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  )
                ) : (
                  <TouchableOpacity
                    style={[styles.slotCard, styles.slotCardEmpty]}
                    activeOpacity={isAdminSuppliers ? 0.7 : 1}
                    onPress={() => {
                      if (!isAdminSuppliers) return;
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
                    {isAdminSuppliers ? (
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
        mode="supplier"
        fixedItem={supplier}
        fixedSlot={quickAssignSlot}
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
  logo: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  logoFallback: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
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
  categoryPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 6,
  },
  categoryText: {
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.bold,
  },
  description: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 6,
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
  typeTagDelegate: {
    alignSelf: "flex-start",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  typeTagDelegateText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: "#3b82f6",
  },
  typeTagSpeaker: {
    alignSelf: "flex-start",
    backgroundColor: "#fffbeb",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 4,
  },
  typeTagSpeakerText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.gold,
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
