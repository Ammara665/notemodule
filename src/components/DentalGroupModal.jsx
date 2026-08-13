import { useEffect, useState } from "react";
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
import { saveDentalGroupWithMembers } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import PhotoUploadField from "./PhotoUploadField";

function newLocalMember() {
  return {
    localKey: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    delegateId: null,
    name: "",
    jobTitle: "",
    photo: "",
  };
}

export default function DentalGroupModal({ visible, onClose, group }) {
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);

  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [practicesCount, setPracticesCount] = useState("");
  const [location, setLocation] = useState("");
  const [members, setMembers] = useState([newLocalMember()]);
  const [loading, setLoading] = useState(false);

  const isEditing = group !== null;

  useEffect(() => {
    if (!visible) return;

    if (group) {
      setName(group.name || "");
      setLogo(group.logo || "");
      setPracticesCount(
        group.practicesCount !== undefined && group.practicesCount !== null
          ? String(group.practicesCount)
          : ""
      );
      setLocation(group.location || "");
      const existing = (group.memberIds || [])
        .map((id) => delegates.find((d) => d.id === id))
        .filter(Boolean);
      const linked =
        existing.length > 0
          ? existing
          : delegates.filter((d) => d.dentalGroupId === group.id);
      setMembers(
        linked.length > 0
          ? linked.map((d) => ({
              localKey: d.id,
              delegateId: d.id,
              name: d.name || "",
              jobTitle: d.jobTitle || "",
              photo: d.photo || "",
            }))
          : [newLocalMember()]
      );
    } else {
      setName("");
      setLogo("");
      setPracticesCount("");
      setLocation("");
      setMembers([newLocalMember()]);
    }
  }, [visible, group, delegates]);

  function updateMember(localKey, patch) {
    setMembers((prev) =>
      prev.map((m) => (m.localKey === localKey ? { ...m, ...patch } : m))
    );
  }

  function removeMember(localKey) {
    setMembers((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((m) => m.localKey !== localKey);
    });
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert("Required", "Please enter dental group name");
      return;
    }
    if (!activeEvent?.id) {
      Alert.alert("Error", "No active event found");
      return;
    }

    const validMembers = members.filter((m) => (m.name || "").trim());
    if (validMembers.length === 0) {
      Alert.alert("Required", "Add at least one delegate for this dental group");
      return;
    }

    setLoading(true);
    try {
      await saveDentalGroupWithMembers({
        groupId: isEditing ? group.id : null,
        groupData: {
          name: name.trim(),
          logo: logo.trim(),
          practicesCount: practicesCount.trim(),
          location: location.trim(),
          eventId: activeEvent.id,
        },
        members: validMembers,
        previousMemberIds: isEditing ? group.memberIds || [] : [],
      });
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
              {isEditing ? "Edit Dental Group" : "Add Dental Group"}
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
              <Text style={styles.label}>Dental Group Name *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Smile Dental Group"
                placeholderTextColor={colors.textMuted}
                editable={!loading}
              />
            </View>

            <PhotoUploadField
              label="Logo"
              value={logo}
              onChange={setLogo}
              folder="dentalGroups"
              disabled={loading}
            />

            <View style={styles.field}>
              <Text style={styles.label}>No. of Practices</Text>
              <TextInput
                style={styles.input}
                value={practicesCount}
                onChangeText={setPracticesCount}
                placeholder="e.g. 12"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                editable={!loading}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                value={location}
                onChangeText={setLocation}
                placeholder="e.g. Dallas, Texas"
                placeholderTextColor={colors.textMuted}
                editable={!loading}
              />
            </View>

            <View style={styles.membersHeader}>
              <Text style={styles.sectionTitle}>Delegates</Text>
              <TouchableOpacity
                onPress={() => setMembers((prev) => [...prev, newLocalMember()])}
                activeOpacity={0.7}
                disabled={loading}
              >
                <Text style={styles.addMember}>+ Add Delegate</Text>
              </TouchableOpacity>
            </View>

            {members.map((member, index) => (
              <View key={member.localKey} style={styles.memberCard}>
                <View style={styles.memberTop}>
                  <Text style={styles.memberLabel}>
                    {"Delegate " + (index + 1)}
                  </Text>
                  {members.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => removeMember(member.localKey)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.danger}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <TextInput
                  style={styles.input}
                  value={member.name}
                  onChangeText={(text) =>
                    updateMember(member.localKey, { name: text })
                  }
                  placeholder="Delegate name *"
                  placeholderTextColor={colors.textMuted}
                  editable={!loading}
                />
                <View style={{ height: 10 }} />
                <TextInput
                  style={styles.input}
                  value={member.jobTitle}
                  onChangeText={(text) =>
                    updateMember(member.localKey, { jobTitle: text })
                  }
                  placeholder="Job title"
                  placeholderTextColor={colors.textMuted}
                  editable={!loading}
                />
                <View style={{ height: 10 }} />
                <PhotoUploadField
                  label="Photo"
                  value={member.photo}
                  onChange={(uri) =>
                    updateMember(member.localKey, { photo: uri })
                  }
                  folder="delegates"
                  disabled={loading}
                />
              </View>
            ))}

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
                  {isEditing ? "Save Changes" : "Add Dental Group"}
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
    maxHeight: "92%",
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
    marginBottom: 20,
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  scrollContent: {
    paddingBottom: 8,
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
  membersHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  addMember: {
    fontSize: typography.sm,
    color: colors.gold,
    fontWeight: typography.semibold,
  },
  memberCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    backgroundColor: colors.background,
  },
  memberTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  memberLabel: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textSecondary,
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
