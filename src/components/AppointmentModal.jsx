import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { createAppointment } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";

function getMeetingBadge(totalMeetings) {
  if (totalMeetings === 0) {
    return {
      label: "Available",
      bg: colors.border,
      text: colors.textMuted,
    };
  }
  if (totalMeetings >= 1 && totalMeetings <= 4) {
    return {
      label: totalMeetings + " Meetings",
      bg: "#713f12",
      text: colors.gold,
    };
  }
  if (totalMeetings >= 5 && totalMeetings <= 7) {
    return {
      label: totalMeetings + " Meetings",
      bg: "#7c2d12",
      text: "#fb923c",
    };
  }
  return {
    label: "Full",
    bg: "#7f1d1d",
    text: colors.danger,
  };
}

export default function AppointmentModal({ visible, onClose }) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);
  const speakers = useAppStore((state) => state.speakers);
  const suppliers = useAppStore((state) => state.suppliers);
  const appointments = useAppStore((state) => state.appointments);

  const [step, setStep] = useState(1);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedDelegate, setSelectedDelegate] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible === false) {
      setStep(1);
      setSelectedSupplier(null);
      setSelectedSlot(null);
      setSelectedDelegate(null);
      setLoading(false);
    }
  }, [visible]);

  const availableSlots = selectedSupplier
    ? (selectedSupplier.slots || []).filter((slot) => slot.delegateId === null)
    : [];

  const combinedList = [
    ...delegates.map((d) => ({ ...d, personType: "delegate" })),
    ...speakers.map((s) => ({ ...s, personType: "speaker" })),
  ];

  const availablePeople = selectedSlot
    ? combinedList.filter(
        (person) =>
          !appointments.some(
            (appointment) =>
              appointment.personId === person.id &&
              appointment.slotNumber === selectedSlot.slotNumber
          ) &&
          !appointments.some(
            (appointment) =>
              appointment.delegateId === person.id &&
              appointment.slotNumber === selectedSlot.slotNumber
          )
      )
    : [];

  async function handleSave() {
    if (!selectedSupplier || !selectedSlot || !selectedDelegate) {
      Alert.alert("Error", "Please complete all steps");
      return;
    }

    setLoading(true);
    try {
      await createAppointment({
        personId: selectedDelegate.id,
        personName: selectedDelegate.name,
        personType: selectedDelegate.personType,
        personOrganisation: selectedDelegate.organisation || "",
        delegateId: selectedDelegate.id,
        delegateName: selectedDelegate.name,
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
        eventId: activeEvent.id,
        slotNumber: selectedSlot.slotNumber,
        slotTime: selectedSlot.slotTime,
      });
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      if (e.message.includes("CONFLICT")) {
        Alert.alert("Conflict", e.message.replace("CONFLICT:", ""));
      } else {
        Alert.alert("Error", e.message);
      }
    }
  }

  function handleClose() {
    if (loading) return;
    onClose();
  }

  function getStepTitle() {
    if (step === 1) return "Select Supplier";
    if (step === 2) return "Select Time Slot";
    return "Select Delegate or Speaker";
  }

  function renderStep1() {
    return (
      <FlatList
        data={suppliers}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: supplier }) => {
          const filled = (supplier.slots || []).filter(
            (s) => s.delegateId !== null
          ).length;
          const selected = selectedSupplier?.id === supplier.id;

          return (
            <TouchableOpacity
              style={[
                styles.listCard,
                selected ? styles.listCardSelected : styles.listCardDefault,
              ]}
              onPress={() => {
                setSelectedSupplier(supplier);
                setSelectedSlot(null);
                setSelectedDelegate(null);
                setStep(2);
              }}
              activeOpacity={0.8}
            >
              {supplier.logo ? (
                <Image source={{ uri: supplier.logo }} style={styles.logo} />
              ) : (
                <View style={styles.logoFallback}>
                  <Text style={styles.logoLetter}>
                    {(supplier.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>{supplier.name}</Text>
                {supplier.category ? (
                  <Text style={styles.cardCategory}>{supplier.category}</Text>
                ) : null}
              </View>
              <Text style={styles.slotsCount}>{filled + "/8"}</Text>
            </TouchableOpacity>
          );
        }}
      />
    );
  }

  function renderStep2() {
    if (availableSlots.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={40} color={colors.border} />
          <Text style={styles.emptyTitle}>
            All slots are filled for this supplier
          </Text>
          <TouchableOpacity onPress={() => setStep(1)} activeOpacity={0.7}>
            <Text style={styles.linkButton}>Choose Different Supplier</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={availableSlots}
        keyExtractor={(item) => String(item.slotNumber)}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: slot }) => {
          const selected = selectedSlot?.slotNumber === slot.slotNumber;

          return (
            <TouchableOpacity
              style={[
                styles.slotCard,
                selected ? styles.listCardSelected : styles.listCardDefault,
              ]}
              onPress={() => {
                setSelectedSlot(slot);
                setSelectedDelegate(null);
                setStep(3);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.slotGoldBar} />
              <View>
                <Text style={styles.slotTitle}>
                  {"Meeting " + slot.slotNumber}
                </Text>
                <Text style={styles.slotTime}>{slot.slotTime}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    );
  }

  function renderStep3() {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.summaryCard}>
          <Text style={styles.summarySupplier}>{selectedSupplier?.name}</Text>
          <Text style={styles.summarySlot}>{selectedSlot?.slotTime}</Text>
        </View>

        {availablePeople.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={40} color={colors.border} />
            <Text style={styles.emptyTitle}>
              No delegates or speakers available for this slot
            </Text>
            <Text style={styles.emptySubtitle}>
              All delegates are busy at this time
            </Text>
            <TouchableOpacity onPress={() => setStep(2)} activeOpacity={0.7}>
              <Text style={styles.linkButton}>Choose Different Slot</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <FlatList
              data={availablePeople}
              keyExtractor={(item) => item.personType + "-" + item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 12 }}
              renderItem={({ item: person }) => {
                const selected = selectedDelegate?.id === person.id;
                const badge = getMeetingBadge(person.totalMeetings ?? 0);

                return (
                  <TouchableOpacity
                    style={[
                      styles.listCard,
                      selected
                        ? styles.listCardSelected
                        : styles.listCardDefault,
                    ]}
                    onPress={() => setSelectedDelegate(person)}
                    activeOpacity={0.8}
                  >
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
                    <View style={styles.cardInfo}>
                      <Text style={styles.cardName}>{person.name}</Text>
                      {person.jobTitle ? (
                        <Text style={styles.jobTitle}>{person.jobTitle}</Text>
                      ) : null}
                      {person.organisation ? (
                        <Text style={styles.organisation}>
                          {person.organisation}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.rightCol}>
                      <View
                        style={
                          person.personType === "speaker"
                            ? styles.typeTagSpeaker
                            : styles.typeTagDelegate
                        }
                      >
                        <Text
                          style={
                            person.personType === "speaker"
                              ? styles.typeTagSpeakerText
                              : styles.typeTagDelegateText
                          }
                        >
                          {person.personType === "speaker"
                            ? "Speaker"
                            : "Delegate"}
                        </Text>
                      </View>
                      <View
                        style={[styles.badge, { backgroundColor: badge.bg }]}
                      >
                        <Text style={[styles.badgeText, { color: badge.text }]}>
                          {badge.label}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />

            {selectedDelegate ? (
              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  loading && styles.confirmButtonDisabled,
                ]}
                onPress={handleSave}
                activeOpacity={0.85}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={styles.confirmButtonText}>Confirm Meeting</Text>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            {step > 1 ? (
              <TouchableOpacity
                onPress={() => setStep(step - 1)}
                activeOpacity={0.7}
                style={styles.headerSide}
              >
                <Ionicons
                  name="arrow-back"
                  size={22}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            ) : (
              <View style={styles.headerSide} />
            )}

            <Text style={styles.title}>{getStepTitle()}</Text>

            <TouchableOpacity
              onPress={handleClose}
              activeOpacity={0.7}
              style={styles.headerSideRight}
            >
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.stepIndicator}>
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                style={[
                  styles.stepDot,
                  {
                    backgroundColor:
                      step === item ? colors.gold : colors.border,
                  },
                ]}
              />
            ))}
          </View>

          {step === 1
            ? renderStep1()
            : step === 2
              ? renderStep2()
              : renderStep3()}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: "90%",
    minHeight: "70%",
  },
  handleBar: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerSide: {
    width: 32,
  },
  headerSideRight: {
    width: 32,
    alignItems: "flex-end",
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
    flex: 1,
  },
  stepIndicator: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginBottom: 20,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  listCardSelected: {
    borderColor: colors.gold,
    backgroundColor: colors.surfaceWarm,
  },
  listCardDefault: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  logoFallback: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: colors.textSecondary,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    color: colors.textSecondary,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  cardCategory: {
    fontSize: typography.xs,
    color: colors.gold,
    marginTop: 2,
  },
  slotsCount: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  jobTitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  organisation: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  rightCol: {
    alignItems: "flex-end",
    gap: 6,
  },
  typeTagDelegate: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeTagDelegateText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: "#3b82f6",
  },
  typeTagSpeaker: {
    backgroundColor: "#fffbeb",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeTagSpeakerText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  slotCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  slotGoldBar: {
    width: 4,
    height: 36,
    borderRadius: 2,
    backgroundColor: colors.gold,
    marginRight: 12,
  },
  slotTitle: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  slotTime: {
    fontSize: typography.sm,
    color: colors.gold,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: typography.md,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
  linkButton: {
    fontSize: typography.sm,
    color: colors.gold,
    marginTop: 16,
    fontWeight: typography.semibold,
  },
  summaryCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
  },
  summarySupplier: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  summarySlot: {
    fontSize: typography.xs,
    color: colors.gold,
    marginTop: 2,
  },
  confirmButton: {
    backgroundColor: colors.gold,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 12,
  },
  confirmButtonDisabled: {
    backgroundColor: colors.border,
  },
  confirmButtonText: {
    color: colors.surface,
    fontWeight: typography.bold,
    fontSize: typography.md,
  },
});
