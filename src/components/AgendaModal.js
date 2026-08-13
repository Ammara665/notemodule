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
  Alert,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import { addAgenda, updateAgenda } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";

const TYPE_OPTIONS = ["session", "meeting", "break", "social"];

export default function AgendaModal({ visible, onClose, item }) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [type, setType] = useState("session");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);
  const agenda = useAppStore((state) => state.agenda);

  const isEditing = item !== null;

  useEffect(() => {
    if (item) {
      setTitle(item.title || "");
      setTime(item.time || "");
      setType(item.type || "session");
      setDescription(item.description || "");
      setSortOrder(
        item.sortOrder !== undefined && item.sortOrder !== null
          ? String(item.sortOrder)
          : ""
      );
    } else {
      setTitle("");
      setTime("");
      setType("session");
      setDescription("");
      const nextOrder =
        agenda.length > 0
          ? Math.max(...agenda.map((a) => a.sortOrder || 0)) + 1
          : 1;
      setSortOrder(String(nextOrder));
    }
  }, [item, visible, agenda]);

  async function handleSave() {
    if (title.trim() === "") {
      Alert.alert("Required", "Please enter agenda title");
      return;
    }

    setLoading(true);
    try {
      const data = {
        title: title.trim(),
        time: time.trim(),
        type: type.trim() || "session",
        description: description.trim(),
        sortOrder: Number(sortOrder) || 0,
      };

      if (isEditing) {
        await updateAgenda(item.id, data);
      } else {
        await addAgenda({ ...data, eventId: activeEvent.id });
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
              {isEditing ? "Edit Agenda Item" : "Add Agenda Item"}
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
            <View style={styles.field}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Content Session"
                placeholderTextColor={colors.textMuted}
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Time</Text>
              <TextInput
                style={styles.input}
                value={time}
                onChangeText={setTime}
                placeholder="e.g. 11:05 - 11:50"
                placeholderTextColor={colors.textMuted}
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Type</Text>
              <View style={styles.typeRow}>
                {TYPE_OPTIONS.map((option) => {
                  const selected = type === option;
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[
                        styles.typeChip,
                        selected && styles.typeChipSelected,
                      ]}
                      onPress={() => setType(option)}
                      activeOpacity={0.8}
                      disabled={loading}
                    >
                      <Text
                        style={[
                          styles.typeChipText,
                          selected && styles.typeChipTextSelected,
                        ]}
                      >
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Sort Order</Text>
              <TextInput
                style={styles.input}
                value={sortOrder}
                onChangeText={setSortOrder}
                placeholder="e.g. 1"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.descriptionInput]}
                value={description}
                onChangeText={setDescription}
                placeholder="Brief description of this agenda item..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={4}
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
                <Text style={styles.saveButtonText}>
                  {isEditing ? "Save Changes" : "Add Agenda Item"}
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
    flex: 1,
    marginRight: 12,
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
  descriptionInput: {
    height: 100,
    textAlignVertical: "top",
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceWarm,
  },
  typeChipSelected: {
    borderColor: colors.gold,
    backgroundColor: "#fffbeb",
  },
  typeChipText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.textMuted,
  },
  typeChipTextSelected: {
    color: colors.gold,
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
