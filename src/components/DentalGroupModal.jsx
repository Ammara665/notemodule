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
  Platform,
  Switch,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Ionicons } from "@expo/vector-icons";
import { saveDentalGroupWithMembers } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";
import PhotoUploadField from "./PhotoUploadField";

function newLocalMember() {
  return {
    localKey: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    delegateId: null,
    name: "",
    jobTitle: "",
    photo: "",
    isSpeaker: false,
  };
}

function hydrateMembers(group, delegates) {
  const existing = (group.memberIds || [])
    .map((id) => delegates.find((d) => d.id === id))
    .filter(Boolean);
  const linked =
    existing.length > 0
      ? existing
      : delegates.filter((d) => d.dentalGroupId === group.id);

  if (linked.length === 0) return [newLocalMember()];

  return linked.map((d) => ({
    localKey: d.id,
    delegateId: d.id,
    name: d.name || "",
    jobTitle: d.jobTitle || "",
    photo: d.photo || "",
    isSpeaker: d.isSpeaker === true || d.isSpeaker === "true",
  }));
}

export default function DentalGroupModal({ visible, onClose, group }) {
  const activeEvent = useAppStore((state) => state.activeEvent);

  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [practicesCount, setPracticesCount] = useState("");
  const [members, setMembers] = useState([newLocalMember()]);
  const [loading, setLoading] = useState(false);

  const isEditing = group !== null;
  const groupId = group?.id || null;

  // Hydrate only when the modal opens / group changes — NOT on every delegates snapshot
  // (live store updates were resetting fields, dismissing the keyboard, and janking scroll).
  useEffect(() => {
    if (!visible) return;

    const delegates = useAppStore.getState().delegates || [];

    if (group) {
      setName(group.name || "");
      setLogo(group.logo || "");
      setPracticesCount(
        group.practicesCount !== undefined && group.practicesCount !== null
          ? String(group.practicesCount)
          : ""
      );
      setMembers(hydrateMembers(group, delegates));
    } else {
      setName("");
      setLogo("");
      setPracticesCount("");
      setMembers([newLocalMember()]);
    }
    setLoading(false);
  }, [visible, groupId]);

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
      showAlert("Required", "Please enter dental group name");
      return;
    }
    if (!activeEvent?.id) {
      showAlert("Error", "No active event found");
      return;
    }

    const validMembers = members.filter((m) => (m.name || "").trim());
    if (validMembers.length === 0) {
      showAlert("Required", "Add at least one delegate for this dental group");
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
          eventId: activeEvent.id,
        },
        members: validMembers,
        previousMemberIds: isEditing ? group.memberIds || [] : [],
      });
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
            enableAutomaticScroll
            enableResetScrollToCoords={false}
            keyboardOpeningTime={0}
            extraScrollHeight={Platform.OS === "ios" ? 40 : 100}
            extraHeight={Platform.OS === "ios" ? 40 : 100}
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
              allowsEditing={false}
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
                <View style={styles.speakerRow}>
                  <View style={styles.speakerCopy}>
                    <Text style={styles.label}>Also a speaker</Text>
                    <Text style={styles.speakerHint}>
                      Show a Speaker tag on this delegate
                    </Text>
                  </View>
                  <Switch
                    value={!!member.isSpeaker}
                    onValueChange={(value) =>
                      updateMember(member.localKey, { isSpeaker: value })
                    }
                    disabled={loading}
                    trackColor={{ false: colors.border, true: colors.goldLight }}
                    thumbColor={member.isSpeaker ? colors.gold : colors.surface}
                  />
                </View>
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
    paddingBottom: 24,
    flexGrow: 1,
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
  speakerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 12,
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
