import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  FlatList,
  Image,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { updateAgenda } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { showAlert } from "../utils/dialog";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

function isSpeakerDelegate(delegate) {
  return delegate.isSpeaker === true || delegate.isSpeaker === "true";
}

export default function SessionSpeakersModal({ visible, onClose, session }) {
  const delegates = useAppStore((state) => state.delegates);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const speakerDelegates = useMemo(
    () => delegates.filter(isSpeakerDelegate),
    [delegates]
  );

  useEffect(() => {
    if (!visible) {
      setSelectedIds([]);
      setLoading(false);
      return;
    }
    setSelectedIds(session?.speakerIds || []);
  }, [visible, session?.id]);

  function toggleSpeaker(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSave() {
    if (!session?.id || loading) return;

    setLoading(true);
    try {
      const speakers = selectedIds
        .map((id) => speakerDelegates.find((d) => d.id === id))
        .filter(Boolean)
        .map((d) => ({
          id: d.id,
          name: d.name || "",
          photo: d.photo || "",
          jobTitle: d.jobTitle || "",
        }));

      await updateAgenda(session.id, {
        speakerIds: selectedIds,
        speakers,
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
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Assign Speakers</Text>
              <Text style={styles.subtitle} numberOfLines={2}>
                {session?.title || "Content session"}
              </Text>
            </View>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {speakerDelegates.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="mic-outline" size={40} color={colors.border} />
              <Text style={styles.emptyTitle}>No speaker delegates yet</Text>
              <Text style={styles.emptyHint}>
                Mark delegates as speakers on the Delegates screen first.
              </Text>
            </View>
          ) : (
            <FlatList
              data={speakerDelegates}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const selected = selectedIds.includes(item.id);
                return (
                  <TouchableOpacity
                    style={[
                      styles.personCard,
                      selected && styles.personCardSelected,
                    ]}
                    onPress={() => toggleSpeaker(item.id)}
                    activeOpacity={0.8}
                  >
                    {item.photo ? (
                      <Image
                        source={{ uri: item.photo }}
                        style={styles.avatar}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.avatarFallback}>
                        <Text style={styles.avatarLetter}>
                          {(item.name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.info}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.jobTitle ? (
                        <Text style={styles.jobTitle} numberOfLines={1}>
                          {item.jobTitle}
                        </Text>
                      ) : null}
                    </View>

                    <Ionicons
                      name={selected ? "checkbox" : "square-outline"}
                      size={22}
                      color={selected ? colors.gold : colors.textMuted}
                    />
                  </TouchableOpacity>
                );
              }}
            />
          )}

          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            activeOpacity={0.85}
            disabled={loading || speakerDelegates.length === 0}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text style={styles.saveButtonText}>Save Speakers</Text>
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
    paddingBottom: 16,
    maxHeight: "88%",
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
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headerCopy: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  subtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 4,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: typography.md,
    color: colors.textMuted,
    marginTop: 12,
  },
  emptyHint: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 16,
  },
  listContent: {
    paddingBottom: 8,
  },
  personCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    marginBottom: 10,
  },
  personCardSelected: {
    borderColor: colors.gold,
    backgroundColor: "#fffbeb",
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  jobTitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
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
