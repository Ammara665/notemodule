import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Platform,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import { addPanel, updatePanel } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import PhotoUploadField from "./PhotoUploadField";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

export default function PanelModal({ visible, onClose, panel }) {
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  const isEditing = panel !== null;

  useEffect(() => {
    if (panel) {
      setTitle(panel.title || "");
      setImage(panel.image || "");
      setTime(panel.time || "");
      setDescription(panel.description || "");
    } else {
      setTitle("");
      setImage("");
      setTime("");
      setDescription("");
    }
  }, [panel, visible]);

  async function handleSave() {
    if (title.trim() === "") {
      showAlert("Required", "Please enter panel title");
      return;
    }

    setLoading(true);
    try {
      const data = {
        title: title.trim(),
        image: image.trim(),
        time: time.trim(),
        description: description.trim(),
      };

      if (isEditing) {
        await updatePanel(panel.id, data);
      } else {
        await addPanel({ ...data, eventId: activeEvent.id });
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

  function AppField({
    label,
    value,
    onChangeText,
    placeholder,
    autoCapitalize,
    multiline,
    numberOfLines,
    style,
  }) {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          style={[styles.input, multiline && styles.multilineInput, style]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCapitalize={autoCapitalize || "sentences"}
          editable={!loading}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? "top" : "center"}
        />
      </View>
    );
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
              {isEditing ? "Edit Panel" : "Add Panel"}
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
            contentContainerStyle={{ paddingBottom: 4 }}
          >
            <AppField
              label="Panel Title *"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. CEO Roundtable Discussion"
            />
            <AppField
              label="Time"
              value={time}
              onChangeText={setTime}
              placeholder="e.g. 11:05 - 11:50"
            />
            <Text style={styles.hint}>Enter the session time</Text>
            <PhotoUploadField
              label="Photo"
              value={image}
              onChange={setImage}
              folder="panels"
              disabled={loading}
            />
            <AppField
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Describe the panel session, members, topics..."
              multiline
              numberOfLines={6}
              style={styles.descriptionInput}
            />
            <Text style={styles.hint}>Maximum 6 lines shown on screen</Text>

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
                  {isEditing ? "Save Changes" : "Add Panel"}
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
    textAlignVertical: "top",
  },
  descriptionInput: {
    height: 120,
  },
  hint: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: -10,
    marginBottom: 16,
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
