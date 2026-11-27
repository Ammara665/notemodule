import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  createAppointment,
  updateAppointment,
  deleteAppointment,
} from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { sameSlot, canonicalSlot } from "../constants/meetingSlots";
import { isHeadlinePartner } from "../constants/headlinePartner";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";
import { useState } from "react";

export default function SlotAssignModal({
  visible,
  onClose,
  group,
  member,
  slot,
  existingAppointment,
}) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const suppliers = useAppStore((state) => state.suppliers);
  const appointments = useAppStore((state) => state.appointments);
  const [loading, setLoading] = useState(false);

  const availablePartners = !slot
    ? []
    : suppliers.filter((supplier) => {
        const others = appointments.filter(
          (a) =>
            a.supplierId === supplier.id &&
            a.id !== existingAppointment?.id &&
            !a.isBreak &&
            sameSlot(
              a.slotNumber,
              a.slotTime,
              slot.slotNumber,
              slot.slotTime
            )
        );
        if (others.length === 0) return true;
        // Same partner can meet several delegates from this dental group
        return others.every((a) => a.dentalGroupId && a.dentalGroupId === group?.id);
      });

  async function saveWithPartner(supplier) {
    if (!group || !member || !slot || !activeEvent) return;
    const canonical = canonicalSlot(slot) || slot;
    setLoading(true);
    try {
      const payload = {
        personId: member.id,
        personName: member.name,
        personType: "delegate",
        personOrganisation: group.name || member.organisation || "",
        delegateId: member.id,
        delegateName: member.name,
        supplierId: supplier.id,
        supplierName: supplier.name,
        eventId: activeEvent.id,
        slotNumber: canonical.slotNumber,
        slotTime: canonical.slotTime,
        isBreak: false,
        dentalGroupId: group.id,
        dentalGroupName: group.name || "",
      };

      if (existingAppointment) {
        await updateAppointment(existingAppointment, payload);
      } else {
        await createAppointment(payload);
      }
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      showAlert("Error", e.message.replace("CONFLICT:", "").trim());
    }
  }

  async function saveBreak() {
    if (!group || !member || !slot || !activeEvent) return;
    const canonical = canonicalSlot(slot) || slot;
    setLoading(true);
    try {
      if (existingAppointment) {
        await deleteAppointment(existingAppointment);
      }
      await createAppointment({
        personId: member.id,
        personName: member.name,
        personType: "delegate",
        personOrganisation: group.name || member.organisation || "",
        delegateId: member.id,
        delegateName: member.name,
        supplierId: null,
        supplierName: "Break",
        eventId: activeEvent.id,
        slotNumber: canonical.slotNumber,
        slotTime: canonical.slotTime,
        isBreak: true,
        dentalGroupId: group.id,
        dentalGroupName: group.name || "",
      });
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      showAlert("Error", e.message.replace("CONFLICT:", "").trim());
    }
  }

  async function removeMeeting() {
    if (!existingAppointment) return;
    setLoading(true);
    try {
      await deleteAppointment(existingAppointment);
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      showAlert("Error", e.message);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      style={webModalOverlay}
    >
      <Pressable style={[styles.backdrop, webModalBackdrop]} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.handleBar} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {existingAppointment ? "Change Meeting" : "Assign Partner"}
              </Text>
              <Text style={styles.subtitle}>
                {(member?.name || "Delegate") +
                  " · Meeting " +
                  (slot?.slotNumber || "") +
                  " (" +
                  (slot?.slotTime || "") +
                  ")"}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={colors.gold} />
            </View>
          ) : (
            <>
              {existingAppointment ? (
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={removeMeeting}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                  <Text style={styles.removeText}>Remove this meeting</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                style={styles.breakBtn}
                onPress={saveBreak}
                activeOpacity={0.85}
              >
                <Ionicons name="cafe-outline" size={18} color={colors.gold} />
                <Text style={styles.breakText}>Break</Text>
              </TouchableOpacity>

              <Text style={styles.sectionLabel}>Available Partners</Text>

              {availablePartners.length === 0 ? (
                <Text style={styles.empty}>
                  No partners free at this time slot
                </Text>
              ) : (
                <FlatList
                  data={availablePartners}
                  keyExtractor={(item) => item.id}
                  style={{ maxHeight: 320 }}
                  renderItem={({ item }) => {
                    const current =
                      existingAppointment &&
                      existingAppointment.supplierId === item.id;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.partnerRow,
                          current && styles.partnerRowCurrent,
                        ]}
                        onPress={() => saveWithPartner(item)}
                        activeOpacity={0.8}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.partnerName}>{item.name}</Text>
                          {isHeadlinePartner(item) ? (
                            <Text style={styles.partnerCategory}>
                              Headline Partner
                            </Text>
                          ) : null}
                        </View>
                        <Ionicons
                          name={current ? "checkmark-circle" : "chevron-forward"}
                          size={18}
                          color={current ? colors.gold : colors.textMuted}
                        />
                      </TouchableOpacity>
                    );
                  }}
                />
              )}
            </>
          )}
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
    paddingBottom: 32,
    maxHeight: "80%",
  },
  handleBar: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  subtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    marginTop: 4,
  },
  centered: {
    paddingVertical: 40,
    alignItems: "center",
  },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  removeText: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.danger,
  },
  breakBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 16,
    backgroundColor: colors.surfaceWarm,
  },
  breakText: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  sectionLabel: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  empty: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontStyle: "italic",
  },
  partnerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: colors.background,
  },
  partnerRowCurrent: {
    borderColor: colors.gold,
    backgroundColor: colors.surfaceWarm,
  },
  partnerName: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
  },
  partnerCategory: {
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.bold,
    marginTop: 2,
  },
});
