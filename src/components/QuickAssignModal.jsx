import { useState, useEffect, useMemo } from "react";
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
import {
  createAppointment,
  assignDentalGroupSlot,
} from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";

export default function QuickAssignModal({
  visible,
  onClose,
  mode,
  fixedItem,
  fixedSlot,
}) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);
  const speakers = useAppStore((state) => state.speakers);
  const suppliers = useAppStore((state) => state.suppliers);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const appointments = useAppStore((state) => state.appointments);

  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible === false) {
      setSelectedItem(null);
      setLoading(false);
    }
  }, [visible]);

  const availableSuppliers =
    mode === "delegate" && fixedSlot
      ? suppliers.filter((supplier) =>
          (supplier.slots || []).some(
            (slot) =>
              slot.slotNumber === fixedSlot.slotNumber &&
              slot.delegateId === null
          )
        )
      : [];

  const availableDentalGroups = useMemo(() => {
    if (mode !== "supplier" || !fixedSlot) return [];

    return dentalGroups
      .map((group) => {
        const members = delegates.filter(
          (d) =>
            d.dentalGroupId === group.id ||
            (group.memberIds || []).includes(d.id)
        );
        return { ...group, members, itemType: "dentalGroup" };
      })
      .filter((group) => {
        if (!group.members || group.members.length === 0) return false;
        const alreadyBooked = appointments.some(
          (a) =>
            a.dentalGroupId === group.id &&
            a.slotNumber === fixedSlot.slotNumber
        );
        return !alreadyBooked;
      });
  }, [mode, fixedSlot, dentalGroups, delegates, appointments]);

  const availableSpeakers = useMemo(() => {
    if (mode !== "supplier" || !fixedSlot) return [];

    return speakers
      .filter(
        (person) =>
          !appointments.some(
            (appointment) =>
              (appointment.personId === person.id ||
                appointment.delegateId === person.id) &&
              appointment.slotNumber === fixedSlot.slotNumber
          )
      )
      .map((s) => ({ ...s, itemType: "speaker", personType: "speaker" }));
  }, [mode, fixedSlot, speakers, appointments]);

  const listData =
    mode === "delegate"
      ? availableSuppliers
      : [...availableDentalGroups, ...availableSpeakers];

  async function handleConfirm() {
    if (!selectedItem) {
      Alert.alert("Select", "Please select one to continue");
      return;
    }

    setLoading(true);
    try {
      if (mode === "delegate") {
        await createAppointment({
          delegateId: fixedItem.id,
          delegateName: fixedItem.name,
          supplierId: selectedItem.id,
          supplierName: selectedItem.name,
          eventId: activeEvent.id,
          slotNumber: fixedSlot.slotNumber,
          slotTime: fixedSlot.slotTime,
        });
      } else if (selectedItem.itemType === "dentalGroup") {
        await assignDentalGroupSlot({
          eventId: activeEvent.id,
          dentalGroupId: selectedItem.id,
          dentalGroupName: selectedItem.name,
          members: selectedItem.members,
          slotNumber: fixedSlot.slotNumber,
          slotTime: fixedSlot.slotTime,
          isBreak: false,
          supplierId: fixedItem.id,
          supplierName: fixedItem.name,
        });
      } else {
        await createAppointment({
          personId: selectedItem.id,
          personName: selectedItem.name,
          personType: "speaker",
          personOrganisation: selectedItem.organisation || "",
          delegateId: selectedItem.id,
          delegateName: selectedItem.name,
          supplierId: fixedItem.id,
          supplierName: fixedItem.name,
          eventId: activeEvent.id,
          slotNumber: fixedSlot.slotNumber,
          slotTime: fixedSlot.slotTime,
        });
      }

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

  const isSupplierMode = mode === "supplier";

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
            <Text style={styles.title}>
              {mode === "delegate"
                ? "Available Partners"
                : "Available Dental Groups"}
            </Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.slotInfoCard}>
            <View style={styles.goldBar} />
            <View style={styles.slotInfoText}>
              <Text style={styles.slotTime}>{fixedSlot?.slotTime || ""}</Text>
              <Text style={styles.slotHint}>
                {mode === "delegate"
                  ? "Select a partner for " + (fixedItem?.name || "")
                  : "Select a dental group for " + (fixedItem?.name || "")}
              </Text>
            </View>
          </View>

          {listData.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons
                name="calendar-outline"
                size={44}
                color={colors.border}
              />
              <Text style={styles.emptyTitle}>
                {mode === "delegate"
                  ? "No partners available at this time"
                  : "No dental groups available at this time"}
              </Text>
              <Text style={styles.emptySubtitle}>
                All are booked at this slot
              </Text>
            </View>
          ) : (
            <FlatList
              data={listData}
              keyExtractor={(item) =>
                (item.itemType || item.personType || "item") + "-" + item.id
              }
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 8 }}
              renderItem={({ item }) => {
                const selected =
                  selectedItem?.id === item.id &&
                  selectedItem?.itemType === item.itemType;
                const imageUri = item.photo || item.logo;
                const freeSlots = item.slots?.filter(
                  (s) => s.delegateId === null
                ).length;
                const isDentalGroup = item.itemType === "dentalGroup";
                const isSpeaker = item.itemType === "speaker";

                return (
                  <TouchableOpacity
                    style={[
                      styles.listCard,
                      selected
                        ? styles.listCardSelected
                        : styles.listCardDefault,
                    ]}
                    onPress={() => setSelectedItem(item)}
                    activeOpacity={0.8}
                  >
                    {imageUri ? (
                      <Image
                        source={{ uri: imageUri }}
                        style={
                          mode === "delegate" || isDentalGroup
                            ? styles.logo
                            : styles.avatar
                        }
                      />
                    ) : (
                      <View
                        style={
                          mode === "delegate" || isDentalGroup
                            ? styles.logoFallback
                            : styles.avatarFallback
                        }
                      >
                        <Text style={styles.letter}>
                          {(item.name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.info}>
                      <View style={styles.nameRow}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        {isSupplierMode ? (
                          <View
                            style={
                              isSpeaker
                                ? styles.typeTagSpeaker
                                : styles.typeTagGroup
                            }
                          >
                            <Text
                              style={
                                isSpeaker
                                  ? styles.typeTagSpeakerText
                                  : styles.typeTagGroupText
                              }
                            >
                              {isSpeaker ? "Speaker" : "Dental Group"}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {mode === "delegate" ? (
                        <>
                          {item.category ? (
                            <Text style={styles.category}>{item.category}</Text>
                          ) : null}
                          <Text style={styles.meta}>
                            {(freeSlots ?? 0) + " slots still free"}
                          </Text>
                        </>
                      ) : isDentalGroup ? (
                        <>
                          {item.location ? (
                            <Text style={styles.organisation}>
                              {item.location}
                            </Text>
                          ) : null}
                          <Text style={styles.meta}>
                            {(item.members?.length || 0) +
                              " delegate" +
                              ((item.members?.length || 0) === 1 ? "" : "s")}
                          </Text>
                        </>
                      ) : (
                        <>
                          {item.jobTitle ? (
                            <Text style={styles.jobTitle}>{item.jobTitle}</Text>
                          ) : null}
                          {item.organisation ? (
                            <Text style={styles.organisation}>
                              {item.organisation}
                            </Text>
                          ) : null}
                          <Text style={styles.meta}>
                            {(item.totalMeetings ?? 0) + "/8 meetings"}
                          </Text>
                        </>
                      )}
                    </View>

                    {selected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={colors.gold}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          )}

          {selectedItem ? (
            <TouchableOpacity
              style={[
                styles.confirmButton,
                loading && styles.confirmButtonDisabled,
              ]}
              onPress={handleConfirm}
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
    maxHeight: "85%",
    minHeight: "60%",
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
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  slotInfoCard: {
    marginBottom: 16,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  goldBar: {
    width: 4,
    height: 36,
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  slotInfoText: {
    flex: 1,
  },
  slotTime: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  slotHint: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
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
    marginTop: 4,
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
  letter: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  itemName: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textPrimary,
    flex: 1,
  },
  typeTagGroup: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeTagGroupText: {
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
  category: {
    fontSize: typography.xs,
    color: colors.gold,
    marginTop: 2,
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
  meta: {
    fontSize: typography.xs,
    color: colors.textMuted,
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
