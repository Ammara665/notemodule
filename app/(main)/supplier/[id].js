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
import { deleteAppointment } from "../../../src/firebase/firestoreService";
import {
  MEETING_SLOTS,
  sameSlot,
} from "../../../src/constants/meetingSlots";
import {
  getSupplierLogoResizeMode,
  getSupplierLogoSource,
} from "../../../src/constants/headlinePartner";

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

  function getSlotDisplay(slotNumber, slotTime) {
    const slotAppts = supplierAppointments.filter((a) =>
      sameSlot(a.slotNumber, a.slotTime, slotNumber, slotTime)
    );
    if (slotAppts.length === 0) return null;

    const appointment = slotAppts[0];
    const group = appointment.dentalGroupId
      ? dentalGroups.find((g) => g.id === appointment.dentalGroupId)
      : null;
    const isSpeaker = appointment.personType === "speaker";
    const names = [
      ...new Set(
        slotAppts
          .map((a) => a.personName || a.delegateName)
          .filter(Boolean)
      ),
    ];
    return {
      kind: isSpeaker ? "speaker" : "delegate",
      sample: appointment,
      allAppointments: slotAppts,
      title: names.join(", ") || "—",
      subtitle:
        appointment.dentalGroupName ||
        group?.name ||
        appointment.personOrganisation ||
        "",
      tag: isSpeaker
        ? "Speaker"
        : group || appointment.dentalGroupId
          ? "Dental Group"
          : null,
    };
  }

  function handleDeleteSlot(display) {
    const appointment = display.sample;
    Alert.alert(
      "Remove Meeting",
      "Remove meeting with " +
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
              const toRemove = display.allAppointments || [appointment];
              for (const item of toRemove) {
                await deleteAppointment({
                  id: item.id,
                  delegateId: item.personId || item.delegateId,
                  supplierId: item.supplierId,
                  slotNumber: item.slotNumber,
                  slotTime: item.slotTime,
                  eventId: item.eventId,
                  personType: item.personType || "delegate",
                  personId: item.personId || item.delegateId,
                  isBreak: !!item.isBreak,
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

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <AppHeader showBack onBackPress={() => router.replace("/(main)/suppliers")} showEdit={false} />
      <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileSection}>
          <View style={styles.profileRow}>
            {getSupplierLogoSource(supplier) ? (
              <View style={styles.logoWrap}>
                <Image
                  source={getSupplierLogoSource(supplier)}
                  style={styles.logo}
                  resizeMode={getSupplierLogoResizeMode(supplier)}
                />
              </View>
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
            </View>
          </View>
          {supplier.description ? (
            <Text style={styles.description}>{supplier.description}</Text>
          ) : null}
        </View>

        <View style={styles.scheduleSection}>
          <Text style={styles.sectionTitle}>Meeting Schedule</Text>

          {MEETING_SLOTS.map((slot, index) => {
            const display = getSlotDisplay(slot.slotNumber, slot.slotTime);

            return (
              <View key={slot.slotNumber} style={styles.slotRow}>
                <View style={styles.timeCol}>
                  <Text style={styles.timeLabel}>
                    {"Meeting " + (index + 1)}
                  </Text>
                  <Text style={styles.timeLabel}>{slot.slotTime}</Text>
                </View>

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
  logoWrap: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
  },
  logo: {
    width: 96,
    height: 96,
  },
  logoFallback: {
    width: 96,
    height: 96,
    borderRadius: 12,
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
    marginTop: 14,
    lineHeight: 20,
  },
  scheduleSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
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
  timeCol: {
    width: 90,
  },
  timeLabel: {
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
