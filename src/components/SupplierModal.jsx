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
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { addSupplier, updateSupplier } from "../firebase/firestoreService";
import { MEETING_SLOTS } from "../constants/meetingSlots";
import useAppStore from "../store/useAppStore";
import PhotoUploadField from "./PhotoUploadField";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

export default function SupplierModal({ visible, onClose, supplier }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  const isEditing = supplier !== null;

  useEffect(() => {
    if (supplier) {
      setName(supplier.name || "");
      setDescription(supplier.description || "");
      setLogo(supplier.logo || "");
    } else {
      setName("");
      setDescription("");
      setLogo("");
    }
  }, [supplier, visible]);

  async function handleSave() {
    if (name.trim() === "") {
      showAlert("Required", "Please enter supplier name");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: name.trim(),
        category: isEditing ? supplier.category || "" : "",
        description: description.trim(),
        logo: logo.trim(),
        eventId: activeEvent.id,
      };

      if (isEditing) {
        await updateSupplier(supplier.id, data);
      } else {
        await addSupplier(data, MEETING_SLOTS);
      }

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
            <Text style={styles.title}>
              {isEditing ? "Edit Partner" : "Add Partner"}
            </Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid
            extraScrollHeight={0}
            extraHeight={0}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.field}>
              <Text style={styles.label}>Company Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Dental Recruit Pro"
                placeholderTextColor={colors.textMuted}
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.multilineInput]}
                value={description}
                onChangeText={setDescription}
                placeholder="Brief description of services offered"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                editable={!loading}
              />
            </View>

            <PhotoUploadField
              label="Logo"
              value={logo}
              onChange={setLogo}
              folder="suppliers"
              disabled={loading}
              allowsEditing={false}
            />

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.surface} />
              ) : (
                <Text style={styles.saveButtonText}>
                  {isEditing ? "Save Changes" : "Add Partner"}
                </Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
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
    paddingBottom: 16,
    maxHeight: "90%",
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
  scrollContent: {
    paddingBottom: 4,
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
  multilineInput: {
    height: 80,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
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
