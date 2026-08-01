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
import { addSupplier, updateSupplier } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";

const CATEGORIES = [
  "Recruitment",
  "Procurement",
  "Practice Sales",
  "Property",
  "Legal",
  "Finance",
  "Training",
  "Software",
  "Other",
];

export default function SupplierModal({ visible, onClose, supplier }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  const isEditing = supplier !== null;

  useEffect(() => {
    if (supplier) {
      setName(supplier.name || "");
      setCategory(supplier.category || "");
      setDescription(supplier.description || "");
      setLogo(supplier.logo || "");
    } else {
      setName("");
      setCategory("");
      setDescription("");
      setLogo("");
    }
  }, [supplier, visible]);

  async function handleSave() {
    if (name.trim() === "") {
      Alert.alert("Required", "Please enter supplier name");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        logo: logo.trim(),
        eventId: activeEvent.id,
      };

      if (isEditing) {
        await updateSupplier(supplier.id, data);
      } else {
        await addSupplier(data, activeEvent.meetingSlots);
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
              {isEditing ? "Edit Supplier" : "Add Supplier"}
            </Text>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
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
              <Text style={styles.label}>Category</Text>
              <Text
                style={[
                  styles.categoryPreview,
                  { color: category ? colors.textPrimary : colors.textMuted },
                ]}
              >
                {category || "Select a category"}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.categoryScroll}
              >
                {CATEGORIES.map((item) => {
                  const selected = category === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.categoryPill,
                        selected
                          ? styles.categoryPillSelected
                          : styles.categoryPillDefault,
                      ]}
                      onPress={() => setCategory(item)}
                      activeOpacity={0.7}
                      disabled={loading}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          {
                            color: selected
                              ? colors.surface
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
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

            <View style={styles.field}>
              <Text style={styles.label}>Logo URL</Text>
              <TextInput
                style={styles.input}
                value={logo}
                onChangeText={setLogo}
                placeholder="https://..."
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="url"
                editable={!loading}
              />
              <Text style={styles.hint}>
                Paste an image URL for the company logo
              </Text>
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
                  {isEditing ? "Save Changes" : "Add Supplier"}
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
    height: 80,
    textAlignVertical: "top",
  },
  categoryPreview: {
    fontSize: typography.md,
    marginBottom: 10,
  },
  categoryScroll: {
    marginBottom: 0,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryPillSelected: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
    borderWidth: 1,
  },
  categoryPillDefault: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
  },
  categoryPillText: {
    fontSize: typography.sm,
  },
  hint: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 6,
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
