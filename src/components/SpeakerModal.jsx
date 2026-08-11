import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { addSpeaker, updateSpeaker } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";

export default function SpeakerModal({ visible, onClose, speaker }) {
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [phone, setPhone] = useState("");
  const [photo, setPhoto] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  const isEditing = speaker !== null;

  useEffect(() => {
    if (speaker) {
      setName(speaker.name || "");
      setJobTitle(speaker.jobTitle || "");
      setOrganisation(speaker.organisation || "");
      setPhone(speaker.phone || "");
      setPhoto(speaker.photo || "");
      setBio(speaker.bio || "");
    } else {
      setName("");
      setJobTitle("");
      setOrganisation("");
      setPhone("");
      setPhoto("");
      setBio("");
    }
  }, [speaker, visible]);

  async function handleSave() {
    if (name.trim() === "") {
      Alert.alert("Required", "Please enter speaker name");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: name.trim(),
        jobTitle: jobTitle.trim(),
        organisation: organisation.trim(),
        phone: phone.trim(),
        photo: photo.trim(),
        bio: bio.trim(),
      };

      if (isEditing) {
        await updateSpeaker(speaker.id, data);
      } else {
        await addSpeaker({ ...data, eventId: activeEvent.id });
      }

      setLoading(false);
      onClose();
    } catch (e) {
      setLoading(false);
      Alert.alert("Error", e.message);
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
    keyboardType,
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
          keyboardType={keyboardType || "default"}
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
    >
      <Pressable style={styles.backdrop} onPress={handleClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <Text style={styles.title}>
              {isEditing ? "Edit Speaker" : "Add Speaker"}
            </Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <AppField
              label="Full Name *"
              value={name}
              onChangeText={setName}
              placeholder="Enter speaker name"
              autoCapitalize="words"
            />
            <AppField
              label="Job Title"
              value={jobTitle}
              onChangeText={setJobTitle}
              placeholder="e.g. Keynote Speaker"
              autoCapitalize="words"
            />
            <AppField
              label="Organisation"
              value={organisation}
              onChangeText={setOrganisation}
              placeholder="e.g. Smile Dental Group"
              autoCapitalize="words"
            />
            <AppField
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
              autoCapitalize="none"
            />
            <AppField
              label="Photo URL"
              value={photo}
              onChangeText={setPhoto}
              placeholder="https://..."
              keyboardType="url"
              autoCapitalize="none"
            />
            <Text style={styles.hint}>Paste image URL for speaker photo</Text>
            <AppField
              label="Bio"
              value={bio}
              onChangeText={setBio}
              placeholder="Brief speaker biography..."
              multiline
              numberOfLines={4}
              style={styles.bioInput}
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
                  {isEditing ? "Save Changes" : "Add Speaker"}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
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
    fontSize: typography.md,
    color: colors.textPrimary,
  },
  multilineInput: {
    textAlignVertical: "top",
  },
  bioInput: {
    height: 100,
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
    marginBottom: 16,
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
