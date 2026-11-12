import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AppHeader from "../../src/components/AppHeader";
import PinModal from "../../src/components/PinModal";
import AgendaModal from "../../src/components/AgendaModal";
import SessionSpeakersModal from "../../src/components/SessionSpeakersModal";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToAgenda,
  deleteAgenda,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";

function getTypeStyle(type) {
  if (type === "meeting") {
    return { bg: "#eff6ff", text: "#3b82f6", label: "Meeting" };
  }
  if (type === "session") {
    return { bg: "#fffbeb", text: colors.gold, label: "Session" };
  }
  if (type === "social") {
    return { bg: "#fdf2f8", text: "#db2777", label: "Social" };
  }
  return { bg: colors.surfaceWarm, text: colors.textMuted, label: "Break" };
}

function isContentSession(item) {
  const type = String(item?.type || "").toLowerCase();
  const title = String(item?.title || "").toLowerCase();
  return type === "session" || title.includes("content session");
}

function isSpeakerDelegate(delegate) {
  return delegate.isSpeaker === true || delegate.isSpeaker === "true";
}

export default function AgendaScreen() {
  const router = useRouter();
  const {
    activeEvent,
    agenda,
    setAgenda,
    delegates,
    isAdminAgenda,
    setAdminAgenda,
  } = useAppStore();

  const [loading, setLoading] = useState(true);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [agendaModalVisible, setAgendaModalVisible] = useState(false);
  const [speakerModalVisible, setSpeakerModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  function getSessionSpeakers(item) {
    const ids = item.speakerIds || [];
    const live = ids
      .map((id) => delegates.find((d) => d.id === id && isSpeakerDelegate(d)))
      .filter(Boolean);
    if (live.length > 0) return live;

    return (item.speakers || []).map((speaker) => ({
      id: speaker.id,
      name: speaker.name,
      photo: speaker.photo,
      jobTitle: speaker.jobTitle,
    }));
  }

  function handleEditPress() {
    if (isAdminAgenda) {
      setAdminAgenda(false);
    } else {
      setPinModalVisible(true);
    }
  }

  function handlePinSuccess() {
    setAdminAgenda(true);
  }

  function handleDelete(item) {
    Alert.alert("Remove Agenda Item", "Remove " + item.title + "?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteAgenda(item.id);
          } catch (e) {
            Alert.alert("Error", e.message);
          }
        },
      },
    ]);
  }

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToAgenda(activeEvent.id, (data) => {
        setAgenda(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setAgenda]);

  function renderFab() {
    if (!isAdminAgenda) return null;
    return (
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          setSelectedItem(null);
          setAgendaModalVisible(true);
        }}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={colors.surface} />
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <AppHeader
        showBack={true}
        onBackPress={() => router.replace("/(main)/home")}
        showEdit={true}
        isAdminActive={isAdminAgenda}
        onEditPress={handleEditPress}
      />

      <View style={styles.container}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.gold} />
          </View>
        ) : !agenda || agenda.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons name="list-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No agenda items yet</Text>
            {isAdminAgenda ? (
              <Text style={styles.emptyHint}>Tap + to add an agenda item</Text>
            ) : null}
            {renderFab()}
          </View>
        ) : (
          <>
            <FlatList
              data={agenda}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const typeStyle = getTypeStyle(item.type);
                const sessionItem = isContentSession(item);
                const sessionSpeakers = sessionItem
                  ? getSessionSpeakers(item)
                  : [];

                return (
                  <View style={styles.card}>
                    <TouchableOpacity
                      activeOpacity={
                        isAdminAgenda && sessionItem ? 0.85 : 1
                      }
                      onPress={() => {
                        if (!isAdminAgenda || !sessionItem) return;
                        setSelectedItem(item);
                        setSpeakerModalVisible(true);
                      }}
                      disabled={!isAdminAgenda || !sessionItem}
                    >
                    <View style={styles.cardTop}>
                      <View style={styles.goldBar} />
                      <View style={styles.cardBody}>
                        <View style={styles.topRow}>
                          <View style={styles.timePill}>
                            <Ionicons
                              name="time-outline"
                              size={12}
                              color={colors.gold}
                            />
                            <Text style={styles.timeText}>
                              {item.time || "Time TBC"}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.typeTag,
                              { backgroundColor: typeStyle.bg },
                            ]}
                          >
                            <Text
                              style={[
                                styles.typeTagText,
                                { color: typeStyle.text },
                              ]}
                            >
                              {typeStyle.label}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.title}>{item.title}</Text>

                        {item.description ? (
                          <Text style={styles.description}>
                            {item.description}
                          </Text>
                        ) : null}

                        {sessionSpeakers.length > 0 ? (
                          <View style={styles.speakersWrap}>
                            {sessionSpeakers.map((speaker) => (
                              <View key={speaker.id} style={styles.speakerRow}>
                                {speaker.photo ? (
                                  <Image
                                    source={{ uri: speaker.photo }}
                                    style={styles.speakerAvatar}
                                    resizeMode="cover"
                                  />
                                ) : (
                                  <View style={styles.speakerAvatarFallback}>
                                    <Text style={styles.speakerLetter}>
                                      {(speaker.name || "?")
                                        .charAt(0)
                                        .toUpperCase()}
                                    </Text>
                                  </View>
                                )}
                                <View style={styles.speakerInfo}>
                                  <Text style={styles.speakerName}>
                                    {speaker.name}
                                  </Text>
                                  {speaker.jobTitle ? (
                                    <Text style={styles.speakerJob}>
                                      {speaker.jobTitle}
                                    </Text>
                                  ) : null}
                                </View>
                              </View>
                            ))}
                          </View>
                        ) : isAdminAgenda && sessionItem ? (
                          <Text style={styles.assignHint}>
                            Tap to assign speakers
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    </TouchableOpacity>

                    {isAdminAgenda ? (
                      <View style={styles.adminRow}>
                        <TouchableOpacity
                          style={styles.adminBtn}
                          onPress={() => {
                            setSelectedItem(item);
                            setAgendaModalVisible(true);
                          }}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name="create-outline"
                            size={18}
                            color={colors.gold}
                          />
                          <Text style={styles.adminBtnTextEdit}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.adminBtn}
                          onPress={() => handleDelete(item)}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={18}
                            color={colors.danger}
                          />
                          <Text style={styles.adminBtnTextDelete}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </View>
                );
              }}
            />
            {renderFab()}
          </>
        )}
      </View>

      <PinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={handlePinSuccess}
        tabName="agenda"
      />

      <AgendaModal
        visible={agendaModalVisible}
        onClose={() => {
          setAgendaModalVisible(false);
          setSelectedItem(null);
        }}
        item={selectedItem}
      />

      <SessionSpeakersModal
        visible={speakerModalVisible}
        onClose={() => {
          setSpeakerModalVisible(false);
          setSelectedItem(null);
        }}
        session={selectedItem}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    // backgroundColor: colors.navy,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: colors.textMuted,
    fontSize: typography.md,
    marginTop: 12,
  },
  emptyHint: {
    color: colors.gold,
    fontSize: typography.sm,
    marginTop: 6,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  cardTop: {
    flexDirection: "row",
  },
  goldBar: {
    width: 4,
    borderTopLeftRadius: 14,
    backgroundColor: colors.gold,
  },
  cardBody: {
    flex: 1,
    padding: 14,
    paddingRight: 16,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
    flexWrap: "wrap",
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeText: {
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.bold,
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeTagText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  title: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  description: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  speakersWrap: {
    marginTop: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  speakerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    flexGrow: 1,
    flexBasis: "46%",
    maxWidth: "48%",
  },
  speakerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  speakerAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  speakerLetter: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.textSecondary,
  },
  speakerInfo: {
    flex: 1,
    minWidth: 0,
  },
  speakerName: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.primary,
    flexShrink: 1,
  },
  speakerJob: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 1,
    flexShrink: 1,
  },
  assignHint: {
    marginTop: 10,
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.semibold,
  },
  adminRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  adminBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 10,
    paddingVertical: 10,
  },
  adminBtnTextEdit: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  adminBtnTextDelete: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.danger,
  },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
});
