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
  Switch,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import { addDelegate, updateDelegate } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";
import PhotoUploadField from "./PhotoUploadField";

function AppField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  editable = true,
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType || "default"}
        autoCapitalize={autoCapitalize || "sentences"}
        editable={editable}
      />
    </View>
  );
}

export default function DelegateModal({ visible, onClose, delegate }) {
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [photo, setPhoto] = useState("");
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  const isEditing = delegate !== null;

  useEffect(() => {
    if (!visible) return;

    if (delegate) {
      setName(delegate.name || "");
      setJobTitle(delegate.jobTitle || "");
      setOrganisation(delegate.organisation || "");
      setPhoto(delegate.photo || "");
      setIsSpeaker(delegate.isSpeaker === true || delegate.isSpeaker === "true");
    } else {
      setName("");
      setJobTitle("");
      setOrganisation("");
      setPhoto("");
      setIsSpeaker(false);
    }
  }, [delegate?.id, visible]);

  async function handleSave() {
    if (name.trim() === "") {
      showAlert("Required", "Please enter delegate name");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: name.trim(),
        jobTitle: jobTitle.trim(),
        organisation: organisation.trim(),
        phone: isEditing ? delegate.phone || "" : "",
        photo: photo.trim(),
        isSpeaker,
      };

      if (isEditing) {
        await updateDelegate(delegate.id, data);
      } else {
        await addDelegate({ ...data, eventId: activeEvent.id });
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
              {isEditing ? "Edit Delegate" : "Add Delegate"}
            </Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid
            enableAutomaticScroll
            enableResetScrollToCoords={false}
            keyboardOpeningTime={0}
            extraScrollHeight={Platform.OS === "ios" ? 40 : 80}
            extraHeight={Platform.OS === "ios" ? 40 : 80}
            contentContainerStyle={styles.scrollContent}
          >
            <AppField
              label="Name *"
              value={name}
              onChangeText={setName}
              placeholder="Enter delegate name"
              autoCapitalize="words"
              editable={!loading}
            />
            <AppField
              label="Job Title"
              value={jobTitle}
              onChangeText={setJobTitle}
              placeholder="e.g. Practice Owner"
              autoCapitalize="words"
              editable={!loading}
            />
            <AppField
              label="Organisation"
              value={organisation}
              onChangeText={setOrganisation}
              placeholder="e.g. Smile Dental Group"
              autoCapitalize="words"
              editable={!loading}
            />
            <PhotoUploadField
              label="Photo"
              value={photo}
              onChange={setPhoto}
              folder="delegates"
              disabled={loading}
            />

            <View style={styles.speakerRow}>
              <View style={styles.speakerCopy}>
                <Text style={styles.label}>Also a speaker</Text>
                <Text style={styles.speakerHint}>
                  Show a Speaker tag on this delegate's card
                </Text>
              </View>
              <Switch
                value={isSpeaker}
                onValueChange={setIsSpeaker}
                disabled={loading}
                trackColor={{ false: colors.border, true: colors.goldLight }}
                thumbColor={isSpeaker ? colors.gold : colors.surface}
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
                <Text style={styles.saveButtonText}>
                  {isEditing ? "Save Changes" : "Add Delegate"}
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
    paddingBottom: 24,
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
  speakerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
    paddingVertical: 8,
  },
  speakerCopy: {
    flex: 1,
  },
  speakerHint: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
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
