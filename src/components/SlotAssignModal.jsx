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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { assignDentalGroupSlot } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { useState } from "react";

export default function SlotAssignModal({
  visible,
  onClose,
  group,
  members,
  slot,
}) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const suppliers = useAppStore((state) => state.suppliers);
  const appointments = useAppStore((state) => state.appointments);
  const [loading, setLoading] = useState(false);

  const availablePartners = !slot
    ? []
    : suppliers.filter((supplier) => {
        const slotRow = (supplier.slots || []).find(
          (s) => s.slotNumber === slot.slotNumber
        );
        const supplierFree = !slotRow || slotRow.delegateId === null;
        const alreadyBooked = appointments.some(
          (a) =>
            a.supplierId === supplier.id &&
            a.slotNumber === slot.slotNumber &&
            !a.isBreak
        );
        return supplierFree && !alreadyBooked;
      });

  async function assignPartner(supplier) {
    if (!group || !slot || !activeEvent) return;
    setLoading(true);
    try {
      await assignDentalGroupSlot({
        eventId: activeEvent.id,
        dentalGroupId: group.id,
        dentalGroupName: group.name,
        members,
        slotNumber: slot.slotNumber,
        slotTime: slot.slotTime,
        isBreak: false,
        supplierId: supplier.id,
        supplierName: supplier.name,
      });
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      Alert.alert("Error", e.message.replace("CONFLICT:", "").trim());
    }
  }

  async function assignBreak() {
    if (!group || !slot || !activeEvent) return;
    setLoading(true);
    try {
      await assignDentalGroupSlot({
        eventId: activeEvent.id,
        dentalGroupId: group.id,
        dentalGroupName: group.name,
        members,
        slotNumber: slot.slotNumber,
        slotTime: slot.slotTime,
        isBreak: true,
        supplierId: null,
        supplierName: "Break",
      });
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      Alert.alert("Error", e.message.replace("CONFLICT:", "").trim());
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.handleBar} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Assign Group Slot</Text>
              <Text style={styles.subtitle}>
                {(group?.name || "") +
                  " · Meeting " +
                  (slot?.slotNumber || "") +
                  " (" +
                  (slot?.slotTime || "") +
                  ")"}
              </Text>
              <Text style={styles.subtitle}>
                {"Applies to all " +
                  (members?.length || 0) +
                  " delegate" +
                  ((members?.length || 0) === 1 ? "" : "s")}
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
              <TouchableOpacity
                style={styles.breakBtn}
                onPress={assignBreak}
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
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.partnerRow}
                      onPress={() => assignPartner(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.partnerName}>{item.name}</Text>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  )}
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
  partnerName: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
    flex: 1,
  },
});
