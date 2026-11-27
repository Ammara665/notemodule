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
  Image,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  createAppointment,
  deleteAppointment,
} from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { sameSlot, canonicalSlot } from "../constants/meetingSlots";
import {
  getSupplierLogoResizeMode,
  getSupplierLogoSource,
} from "../constants/headlinePartner";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

function isPersonAtSlot(appointment, person, slot) {
  return (
    (appointment.personId === person.id ||
      appointment.delegateId === person.id) &&
    sameSlot(
      appointment.slotNumber,
      appointment.slotTime,
      slot.slotNumber,
      slot.slotTime
    )
  );
}

function isBusyAtSlot(person, appointments, slot) {
  return appointments.some(
    (appointment) =>
      !appointment.isBreak && isPersonAtSlot(appointment, person, slot)
  );
}

function isOnBreakAtSlot(person, appointments, slot) {
  return appointments.some(
    (appointment) =>
      appointment.isBreak && isPersonAtSlot(appointment, person, slot)
  );
}

function findBreakAtSlot(person, appointments, slot) {
  return appointments.find(
    (appointment) =>
      appointment.isBreak && isPersonAtSlot(appointment, person, slot)
  );
}

export default function QuickAssignModal({
  visible,
  onClose,
  mode,
  fixedItem,
  fixedSlot,
}) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);
  const suppliers = useAppStore((state) => state.suppliers);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const appointments = useAppStore((state) => state.appointments);

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedDelegateIds, setSelectedDelegateIds] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible === false) {
      setSelectedItem(null);
      setSelectedGroupId(null);
      setSelectedDelegateIds([]);
      setLoading(false);
    }
  }, [visible]);

  const availableSuppliers =
    mode === "delegate" && fixedSlot
      ? suppliers.filter((supplier) =>
          (supplier.slots || []).some(
            (slot) =>
              sameSlot(
                slot.slotNumber,
                slot.slotTime,
                fixedSlot.slotNumber,
                fixedSlot.slotTime,
                supplier.slots
              ) && slot.delegateId === null
          )
        )
      : [];

  const occupyingMeetings = useMemo(() => {
    if (mode !== "supplier" || !fixedSlot || !fixedItem) return [];
    return appointments.filter(
      (a) =>
        a.supplierId === fixedItem.id &&
        !a.isBreak &&
        sameSlot(
          a.slotNumber,
          a.slotTime,
          fixedSlot.slotNumber,
          fixedSlot.slotTime
        )
    );
  }, [mode, fixedSlot, fixedItem, appointments]);

  const lockedGroupId = useMemo(() => {
    if (occupyingMeetings.length === 0) return null;
    const groupIds = [
      ...new Set(occupyingMeetings.map((a) => a.dentalGroupId).filter(Boolean)),
    ];
    if (groupIds.length === 1 && occupyingMeetings.every((a) => a.dentalGroupId)) {
      return groupIds[0];
    }
    return "LOCKED";
  }, [occupyingMeetings]);

  const groupSections = useMemo(() => {
    if (mode !== "supplier" || !fixedSlot) return [];
    if (lockedGroupId === "LOCKED") return [];

    const bookedIds = new Set(
      occupyingMeetings.map((a) => a.personId || a.delegateId)
    );

    const groups = (dentalGroups || [])
      .map((group) => {
        const members = delegates.filter(
          (d) =>
            (d.dentalGroupId === group.id ||
              (group.memberIds || []).includes(d.id)) &&
            !bookedIds.has(d.id) &&
            !isBusyAtSlot(d, appointments, fixedSlot)
        );
        return {
          id: group.id,
          name: group.name,
          logo: group.logo || "",
          members,
        };
      })
      .filter((group) => group.members.length > 0);

    if (lockedGroupId) {
      return groups.filter((group) => group.id === lockedGroupId);
    }
    return groups;
  }, [
    mode,
    fixedSlot,
    lockedGroupId,
    occupyingMeetings,
    dentalGroups,
    delegates,
    appointments,
  ]);

  const ungroupedDelegates = useMemo(() => {
    if (mode !== "supplier" || !fixedSlot || lockedGroupId) return [];
    const groupedIds = new Set(
      (dentalGroups || []).flatMap((group) => [
        ...(group.memberIds || []),
        ...delegates
          .filter((d) => d.dentalGroupId === group.id)
          .map((d) => d.id),
      ])
    );
    return delegates.filter(
      (d) =>
        !groupedIds.has(d.id) &&
        !d.dentalGroupId &&
        !isBusyAtSlot(d, appointments, fixedSlot)
    );
  }, [
    mode,
    fixedSlot,
    lockedGroupId,
    dentalGroups,
    delegates,
    appointments,
  ]);

  function selectCount(group, count) {
    setSelectedItem(null);
    setSelectedGroupId(group.id);
    setSelectedDelegateIds(group.members.slice(0, count).map((m) => m.id));
  }

  function toggleDelegate(group, member) {
    setSelectedItem(null);
    if (selectedGroupId !== group.id) {
      setSelectedGroupId(group.id);
      setSelectedDelegateIds([member.id]);
      return;
    }
    setSelectedDelegateIds((prev) =>
      prev.includes(member.id)
        ? prev.filter((id) => id !== member.id)
        : [...prev, member.id]
    );
  }

  async function replaceBreakThenCreate(person, payload) {
    const existingBreak = findBreakAtSlot(person, appointments, {
      slotNumber: payload.slotNumber,
      slotTime: payload.slotTime,
    });
    if (existingBreak) {
      await deleteAppointment(existingBreak);
    }
    await createAppointment(payload);
  }

  async function handleConfirm() {
    const slot = canonicalSlot(fixedSlot) || fixedSlot;
    if (mode === "delegate") {
      if (!selectedItem) {
        showAlert("Select", "Please select one to continue");
        return;
      }
      setLoading(true);
      try {
        await createAppointment({
          personId: fixedItem.id,
          personName: fixedItem.name,
          personType: "delegate",
          delegateId: fixedItem.id,
          delegateName: fixedItem.name,
          supplierId: selectedItem.id,
          supplierName: selectedItem.name,
          eventId: activeEvent.id,
          slotNumber: slot.slotNumber,
          slotTime: slot.slotTime,
          dentalGroupId: fixedItem.dentalGroupId || null,
        });
        setLoading(false);
        onClose();
      } catch (e) {
        setLoading(false);
        if (e.message.includes("CONFLICT")) {
          showAlert("Conflict", e.message.replace("CONFLICT:", ""));
        } else {
          showAlert("Error", e.message);
        }
      }
      return;
    }

    if (selectedDelegateIds.length === 0 && !selectedItem) {
      showAlert("Select", "Choose how many delegates for this meeting");
      return;
    }

    setLoading(true);
    try {
      if (selectedItem) {
        await replaceBreakThenCreate(selectedItem, {
          personId: selectedItem.id,
          personName: selectedItem.name,
          personType:
            selectedItem.isSpeaker === true || selectedItem.isSpeaker === "true"
              ? "speaker"
              : "delegate",
          personOrganisation: selectedItem.organisation || "",
          delegateId: selectedItem.id,
          delegateName: selectedItem.name,
          supplierId: fixedItem.id,
          supplierName: fixedItem.name,
          eventId: activeEvent.id,
          slotNumber: slot.slotNumber,
          slotTime: slot.slotTime,
        });
      } else {
        const group = groupSections.find((g) => g.id === selectedGroupId);
        const chosen = (group?.members || []).filter((m) =>
          selectedDelegateIds.includes(m.id)
        );
        for (const member of chosen) {
          await replaceBreakThenCreate(member, {
            personId: member.id,
            personName: member.name,
            personType: "delegate",
            personOrganisation: group?.name || member.organisation || "",
            delegateId: member.id,
            delegateName: member.name,
            supplierId: fixedItem.id,
            supplierName: fixedItem.name,
            eventId: activeEvent.id,
            slotNumber: slot.slotNumber,
            slotTime: slot.slotTime,
            dentalGroupId: group?.id || null,
            dentalGroupName: group?.name || "",
          });
        }
      }
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      if (e.message.includes("CONFLICT")) {
        showAlert("Conflict", e.message.replace("CONFLICT:", ""));
      } else {
        showAlert("Error", e.message);
      }
    }
  }

  function handleClose() {
    if (loading) return;
    onClose();
  }

  function renderDelegateMode() {
    return (
      <>
        {availableSuppliers.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons
              name="calendar-outline"
              size={44}
              color={colors.border}
            />
            <Text style={styles.emptyTitle}>
              No partners available at this time
            </Text>
            <Text style={styles.emptySubtitle}>All are booked at this slot</Text>
          </View>
        ) : (
          <FlatList
            data={availableSuppliers}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
            renderItem={({ item }) => {
              const selected = selectedItem?.id === item.id;
              const freeSlots = item.slots?.filter(
                (s) => s.delegateId === null
              ).length;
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
                  {getSupplierLogoSource(item) ? (
                    <Image
                      source={getSupplierLogoSource(item)}
                      style={styles.logo}
                      resizeMode={getSupplierLogoResizeMode(item)}
                    />
                  ) : (
                    <View style={styles.logoFallback}>
                      <Text style={styles.letter}>
                        {(item.name || "?").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.info}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {item.category ? (
                      <Text style={styles.category}>{item.category}</Text>
                    ) : null}
                    <Text style={styles.meta}>
                      {(freeSlots ?? 0) + " slots still free"}
                    </Text>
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
      </>
    );
  }

  function renderSupplierMode() {
    const noGroups = groupSections.length === 0 && ungroupedDelegates.length === 0;

    if (noGroups) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={44} color={colors.border} />
          <Text style={styles.emptyTitle}>
            No delegates available at this time
          </Text>
          <Text style={styles.emptySubtitle}>
            {lockedGroupId === "LOCKED"
              ? "This partner is already booked at this slot"
              : "All delegates are booked at this slot"}
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 8 }}
      >
        {groupSections.map((group) => {
          const active = selectedGroupId === group.id;
          return (
            <View key={group.id} style={styles.groupCard}>
              <View style={styles.groupHeader}>
                {group.logo ? (
                  <Image source={{ uri: group.logo }} style={styles.groupLogo} />
                ) : (
                  <View style={styles.groupLogoFallback}>
                    <Text style={styles.letter}>
                      {(group.name || "?").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.groupName}>{group.name}</Text>
                  <Text style={styles.meta}>
                    {group.members.length +
                      " delegate" +
                      (group.members.length !== 1 ? "s" : "") +
                      " available"}
                  </Text>
                </View>
              </View>

              <Text style={styles.countLabel}>How many delegates?</Text>
              <View style={styles.countRow}>
                {group.members.map((_, index) => {
                  const count = index + 1;
                  const selected = active && selectedDelegateIds.length === count;
                  return (
                    <TouchableOpacity
                      key={count}
                      style={[
                        styles.countChip,
                        selected && styles.countChipSelected,
                      ]}
                      onPress={() => selectCount(group, count)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.countChipText,
                          selected && styles.countChipTextSelected,
                        ]}
                      >
                        {count}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {group.members.map((member) => {
                const checked =
                  active && selectedDelegateIds.includes(member.id);
                const isSpeaker =
                  member.isSpeaker === true || member.isSpeaker === "true";
                const onBreak = isOnBreakAtSlot(
                  member,
                  appointments,
                  fixedSlot
                );
                return (
                  <TouchableOpacity
                    key={member.id}
                    style={[
                      styles.memberRow,
                      checked && styles.memberRowSelected,
                    ]}
                    onPress={() => toggleDelegate(group, member)}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name={checked ? "checkbox" : "square-outline"}
                      size={20}
                      color={checked ? colors.gold : colors.textMuted}
                    />
                    {member.photo ? (
                      <Image
                        source={{ uri: member.photo }}
                        style={styles.memberAvatar}
                      />
                    ) : (
                      <View style={styles.memberAvatarFallback}>
                        <Text style={styles.memberLetter}>
                          {(member.name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.memberName}>{member.name}</Text>
                        {isSpeaker ? (
                          <View style={styles.typeTagSpeaker}>
                            <Text style={styles.typeTagSpeakerText}>
                              Speaker
                            </Text>
                          </View>
                        ) : null}
                        {onBreak ? (
                          <View style={styles.typeTagBreak}>
                            <Text style={styles.typeTagBreakText}>Break</Text>
                          </View>
                        ) : null}
                      </View>
                      {member.jobTitle ? (
                        <Text style={styles.jobTitle}>{member.jobTitle}</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          );
        })}

        {ungroupedDelegates.length > 0 ? (
          <View style={styles.groupCard}>
            <Text style={styles.groupName}>Other delegates</Text>
            {ungroupedDelegates.map((person) => {
              const selected = selectedItem?.id === person.id;
              const isSpeaker =
                person.isSpeaker === true || person.isSpeaker === "true";
              const onBreak = isOnBreakAtSlot(person, appointments, fixedSlot);
              return (
                <TouchableOpacity
                  key={person.id}
                  style={[
                    styles.memberRow,
                    selected && styles.memberRowSelected,
                  ]}
                  onPress={() => {
                    setSelectedGroupId(null);
                    setSelectedDelegateIds([]);
                    setSelectedItem(person);
                  }}
                  activeOpacity={0.8}
                >
                  {person.photo ? (
                    <Image
                      source={{ uri: person.photo }}
                      style={styles.memberAvatar}
                    />
                  ) : (
                    <View style={styles.memberAvatarFallback}>
                      <Text style={styles.memberLetter}>
                        {(person.name || "?").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.memberName}>{person.name}</Text>
                      {isSpeaker ? (
                        <View style={styles.typeTagSpeaker}>
                          <Text style={styles.typeTagSpeakerText}>
                            Speaker
                          </Text>
                        </View>
                      ) : null}
                      {onBreak ? (
                        <View style={styles.typeTagBreak}>
                          <Text style={styles.typeTagBreakText}>Break</Text>
                        </View>
                      ) : null}
                    </View>
                    {person.jobTitle ? (
                      <Text style={styles.jobTitle}>{person.jobTitle}</Text>
                    ) : null}
                  </View>
                  {selected ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={colors.gold}
                    />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    );
  }

  const canConfirm =
    mode === "delegate"
      ? !!selectedItem
      : selectedDelegateIds.length > 0 || !!selectedItem;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      style={webModalOverlay}
    >
      <Pressable style={[styles.backdrop, webModalBackdrop]} onPress={handleClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === "delegate" ? "Available Partners" : "Available Delegates"}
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
                  : "Select delegates from a dental group for " +
                    (fixedItem?.name || "")}
              </Text>
            </View>
          </View>

          {mode === "delegate" ? renderDelegateMode() : renderSupplierMode()}

          {canConfirm ? (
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
                <Text style={styles.confirmButtonText}>
                  {mode === "supplier" && selectedDelegateIds.length > 1
                    ? "Confirm " +
                      selectedDelegateIds.length +
                      " Delegates"
                    : "Confirm Meeting"}
                </Text>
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
  groupCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.background,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  groupLogo: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  groupLogoFallback: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  groupName: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  countLabel: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  countRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  countChip: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  countChipSelected: {
    borderColor: colors.gold,
    backgroundColor: colors.surfaceWarm,
  },
  countChipText: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  countChipTextSelected: {
    color: colors.gold,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginBottom: 4,
  },
  memberRowSelected: {
    backgroundColor: colors.surfaceWarm,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  memberAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  memberLetter: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  memberName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textPrimary,
    flex: 1,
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
  typeTagBreak: {
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeTagBreakText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.textMuted,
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
