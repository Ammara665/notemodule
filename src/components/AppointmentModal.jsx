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
  updateAppointment,
  assignDentalGroupSlot,
  clearDentalGroupSlot,
  deleteAppointment,
} from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { MEETING_SLOTS } from "../constants/meetingSlots";

export default function AppointmentModal({
  visible,
  onClose,
  appointment = null,
}) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);
  const speakers = useAppStore((state) => state.speakers);
  const suppliers = useAppStore((state) => state.suppliers);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const appointments = useAppStore((state) => state.appointments);

  const [step, setStep] = useState(1);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedParty, setSelectedParty] = useState(null);
  const [loading, setLoading] = useState(false);

  const isEditing = appointment !== null;

  useEffect(() => {
    if (!visible) {
      setStep(1);
      setSelectedSupplier(null);
      setSelectedSlot(null);
      setSelectedParty(null);
      setLoading(false);
      return;
    }

    if (appointment) {
      const foundSupplier = suppliers.find(
        (s) => s.id === appointment.supplierId
      );
      const supplier =
        foundSupplier ||
        (appointment.supplierId
          ? {
              id: appointment.supplierId,
              name: appointment.supplierName || "Unknown partner",
              slots: MEETING_SLOTS.map((s) => ({
                ...s,
                delegateId:
                  s.slotNumber === appointment.slotNumber
                    ? appointment.personId || appointment.delegateId
                    : null,
                delegateName:
                  s.slotNumber === appointment.slotNumber
                    ? appointment.personName || appointment.delegateName
                    : null,
              })),
            }
          : null);

      const slotNumber = appointment.slotNumber;
      const slotFromSupplier = (supplier?.slots || []).find(
        (s) => s.slotNumber === slotNumber
      );
      const slot =
        slotFromSupplier ||
        MEETING_SLOTS.find((s) => s.slotNumber === slotNumber) ||
        null;

      let party = null;
      if (appointment.dentalGroupId) {
        const group = dentalGroups.find(
          (g) => g.id === appointment.dentalGroupId
        );
        const members = delegates.filter(
          (d) =>
            d.dentalGroupId === appointment.dentalGroupId ||
            (group?.memberIds || []).includes(d.id)
        );
        party = {
          itemType: "dentalGroup",
          id: appointment.dentalGroupId,
          name:
            appointment.dentalGroupName ||
            group?.name ||
            appointment.personOrganisation ||
            "Dental Group",
          logo: group?.logo || "",
          location: group?.location || "",
          members,
        };
      } else if (appointment.personType === "speaker") {
        const personId = appointment.personId || appointment.delegateId;
        const found = speakers.find((s) => s.id === personId);
        party = {
          itemType: "speaker",
          personType: "speaker",
          id: personId,
          name: found?.name || appointment.personName || "Speaker",
          photo: found?.photo || "",
          jobTitle: found?.jobTitle || "",
          organisation: found?.organisation || "",
          totalMeetings: found?.totalMeetings ?? 0,
        };
      }

      setSelectedSupplier(supplier);
      setSelectedSlot(slot);
      setSelectedParty(party);
      setStep(supplier && slot && party ? 3 : 1);
      setLoading(false);
    } else {
      setStep(1);
      setSelectedSupplier(null);
      setSelectedSlot(null);
      setSelectedParty(null);
      setLoading(false);
    }
    // Do not depend on suppliers/delegates/etc — live updates were resetting the wizard
    // after save and keeping the modal stuck open on step 1.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, appointment?.id]);

  const supplierSlots =
    selectedSupplier?.slots?.length > 0
      ? selectedSupplier.slots
      : MEETING_SLOTS.map((s) => ({
          ...s,
          delegateId: null,
          delegateName: null,
        }));

  const availableSlots = selectedSupplier
    ? supplierSlots.filter(
        (slot) =>
          slot.delegateId === null ||
          (isEditing &&
            appointment &&
            selectedSupplier.id === appointment.supplierId &&
            slot.slotNumber === appointment.slotNumber)
      )
    : [];

  const availableParties = useMemo(() => {
    if (!selectedSlot) return [];

    const groups = dentalGroups
      .map((group) => {
        const members = delegates.filter(
          (d) =>
            d.dentalGroupId === group.id ||
            (group.memberIds || []).includes(d.id)
        );
        return {
          itemType: "dentalGroup",
          id: group.id,
          name: group.name,
          logo: group.logo || "",
          location: group.location || "",
          members,
        };
      })
      .filter((group) => {
        if (!group.members.length) return false;
        const busy = appointments.some((a) => {
          // Ignore the meeting currently being edited
          if (
            isEditing &&
            appointment?.dentalGroupId &&
            a.dentalGroupId === appointment.dentalGroupId &&
            a.slotNumber === appointment.slotNumber
          ) {
            return false;
          }
          return (
            a.dentalGroupId === group.id &&
            a.slotNumber === selectedSlot.slotNumber
          );
        });
        return !busy;
      });

    const freeSpeakers = speakers
      .filter((person) => {
        const busy = appointments.some((a) => {
          if (isEditing && appointment && a.id === appointment.id) {
            return false;
          }
          const aPersonId = a.personId || a.delegateId;
          return (
            aPersonId === person.id &&
            a.slotNumber === selectedSlot.slotNumber
          );
        });
        return !busy;
      })
      .map((s) => ({
        ...s,
        itemType: "speaker",
        personType: "speaker",
      }));

    return [...groups, ...freeSpeakers];
  }, [
    selectedSlot,
    dentalGroups,
    delegates,
    speakers,
    appointments,
    isEditing,
    appointment,
  ]);

  const partiesForList =
    selectedParty &&
    !availableParties.some(
      (p) => p.id === selectedParty.id && p.itemType === selectedParty.itemType
    )
      ? [selectedParty, ...availableParties]
      : availableParties;

  async function saveMeeting(party) {
    const supplier = selectedSupplier;
    const slot = selectedSlot;
    if (!supplier || !slot || !party || loading) {
      return;
    }

    setSelectedParty(party);
    setLoading(true);
    try {
      // Clear previous booking when editing, then create the new one
      if (isEditing && appointment) {
        if (appointment.dentalGroupId) {
          await clearDentalGroupSlot({
            dentalGroupId: appointment.dentalGroupId,
            slotNumber: appointment.slotNumber,
            appointments,
          });
        } else if (party.itemType === "dentalGroup") {
          await deleteAppointment(appointment);
        }
      }

      if (party.itemType === "dentalGroup") {
        await assignDentalGroupSlot({
          eventId: activeEvent.id,
          dentalGroupId: party.id,
          dentalGroupName: party.name,
          members: party.members,
          slotNumber: slot.slotNumber,
          slotTime: slot.slotTime,
          isBreak: false,
          supplierId: supplier.id,
          supplierName: supplier.name,
        });
      } else if (isEditing && appointment && !appointment.dentalGroupId) {
        await updateAppointment(appointment, {
          personId: party.id,
          personName: party.name,
          personType: "speaker",
          personOrganisation: party.organisation || "",
          delegateId: party.id,
          delegateName: party.name,
          supplierId: supplier.id,
          supplierName: supplier.name,
          eventId: activeEvent.id,
          slotNumber: slot.slotNumber,
          slotTime: slot.slotTime,
        });
      } else {
        await createAppointment({
          personId: party.id,
          personName: party.name,
          personType: "speaker",
          personOrganisation: party.organisation || "",
          delegateId: party.id,
          delegateName: party.name,
          supplierId: supplier.id,
          supplierName: supplier.name,
          eventId: activeEvent.id,
          slotNumber: slot.slotNumber,
          slotTime: slot.slotTime,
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

  function getStepTitle() {
    if (step === 1) return isEditing ? "Edit Partner" : "Select Partner";
    if (step === 2) return isEditing ? "Edit Time Slot" : "Select Time Slot";
    return isEditing
      ? "Edit Dental Group or Speaker"
      : "Select Dental Group or Speaker";
  }

  function isPartySelected(item) {
    return (
      selectedParty?.id === item.id && selectedParty?.itemType === item.itemType
    );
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
                setSelectedParty(null);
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
            All slots are filled for this partner
          </Text>
          <TouchableOpacity onPress={() => setStep(1)} activeOpacity={0.7}>
            <Text style={styles.linkButton}>Choose Different Partner</Text>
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
                setSelectedParty(null);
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

        {partiesForList.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={40} color={colors.border} />
            <Text style={styles.emptyTitle}>
              No dental groups or speakers available for this slot
            </Text>
            <Text style={styles.emptySubtitle}>
              All dental groups are busy at this time
            </Text>
            <TouchableOpacity onPress={() => setStep(2)} activeOpacity={0.7}>
              <Text style={styles.linkButton}>Choose Different Slot</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <FlatList
              data={partiesForList}
              keyExtractor={(item) => item.itemType + "-" + item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 12 }}
              renderItem={({ item }) => {
                const selected = isPartySelected(item);
                const isGroup = item.itemType === "dentalGroup";
                const imageUri = item.logo || item.photo;

                return (
                  <TouchableOpacity
                    style={[
                      styles.listCard,
                      styles.listCardColumn,
                      selected
                        ? styles.listCardSelected
                        : styles.listCardDefault,
                    ]}
                    onPress={() => saveMeeting(item)}
                    activeOpacity={0.8}
                    disabled={loading}
                  >
                    <View style={styles.listCardTop}>
                      {imageUri ? (
                        <Image
                          source={{ uri: imageUri }}
                          style={isGroup ? styles.logo : styles.avatar}
                        />
                      ) : (
                        <View
                          style={
                            isGroup ? styles.logoFallback : styles.avatarFallback
                          }
                        >
                          <Text
                            style={
                              isGroup ? styles.logoLetter : styles.avatarLetter
                            }
                          >
                            {(item.name || "?").charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={styles.cardInfo}>
                        <Text style={styles.cardName}>{item.name}</Text>
                        {isGroup && item.location ? (
                          <Text style={styles.organisation}>
                            {item.location}
                          </Text>
                        ) : null}
                        {!isGroup && item.jobTitle ? (
                          <Text style={styles.jobTitle}>{item.jobTitle}</Text>
                        ) : null}
                        {!isGroup && item.organisation ? (
                          <Text style={styles.organisation}>
                            {item.organisation}
                          </Text>
                        ) : null}
                      </View>
                      <View
                        style={
                          isGroup ? styles.typeTagGroup : styles.typeTagSpeaker
                        }
                      >
                        <Text
                          style={
                            isGroup
                              ? styles.typeTagGroupText
                              : styles.typeTagSpeakerText
                          }
                        >
                          {isGroup ? "Dental Group" : "Speaker"}
                        </Text>
                      </View>
                    </View>

                    {isGroup ? (
                      <View style={styles.nestedBlock}>
                        <Text style={styles.nestedLabel}>
                          {"Delegates (" + (item.members?.length || 0) + ")"}
                        </Text>
                        {(item.members || []).map((member) => (
                          <Text key={member.id} style={styles.nestedName}>
                            {"· " + (member.name || "Delegate")}
                          </Text>
                        ))}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />

            {loading ? (
              <View style={styles.savingRow}>
                <ActivityIndicator size="small" color={colors.gold} />
                <Text style={styles.savingText}>Saving meeting...</Text>
              </View>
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
    fontSize: typography.lg,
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
  listCardColumn: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 0,
  },
  listCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
  nestedBlock: {
    marginTop: 10,
    marginLeft: 64,
    paddingLeft: 10,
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
  savingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 12,
    paddingVertical: 12,
  },
  savingText: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontWeight: typography.semibold,
  },
});
