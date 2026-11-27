import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { updateEvent, updateSupplier } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { isHeadlinePartner } from "../constants/headlinePartner";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

export default function HeadlinePartnerModal({ visible, onClose }) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const setActiveEvent = useAppStore((state) => state.setActiveEvent);
  const suppliers = useAppStore((state) => state.suppliers);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const headlinePartner = (suppliers || []).find(isHeadlinePartner);

  useEffect(() => {
    if (visible && activeEvent) {
      setDescription(
        headlinePartner?.description ||
          activeEvent.headlinePartnerDescription ||
          ""
      );
    }
  }, [visible, activeEvent, headlinePartner?.description]);

  async function handleSave() {
    if (!activeEvent?.id) {
      showAlert("Error", "No active event found");
      return;
    }

    setLoading(true);
    try {
      const trimmed = description.trim();
      const data = {
        headlinePartnerDescription: trimmed,
      };
      if (headlinePartner?.id) {
        await updateSupplier(headlinePartner.id, { description: trimmed });
      }
      await updateEvent(activeEvent.id, data);
      setActiveEvent({ ...activeEvent, ...data });
      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      showAlert("Error", e.message);
    }
  }

  function handleClose() {
    if (loading) return;
    onClose();
  }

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
            <Text style={styles.title}>Edit Headline Partner</Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.descriptionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="Description of the headline partner"
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              editable={!loading}
            />
          </View>

          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            activeOpacity={0.85}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text style={styles.saveButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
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
    paddingBottom: 28,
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
    marginBottom: 24,
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: Platform.select({ web: 16, default: typography.md }),
    color: colors.textPrimary,
  },
  descriptionInput: {
    minHeight: 140,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.surface,
  },
});
