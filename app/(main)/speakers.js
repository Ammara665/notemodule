import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToSpeakers,
  deleteSpeaker,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import SpeakerModal from "../../src/components/SpeakerModal";
import AppHeader from "../../src/components/AppHeader";

function getMeetingBadge(totalMeetings) {
  if (totalMeetings === 0) {
    return {
      label: "Available",
      bg: colors.border,
      text: colors.textMuted,
    };
  }
  if (totalMeetings >= 1 && totalMeetings <= 4) {
    return {
      label: totalMeetings + " Meetings",
      bg: "#713f12",
      text: colors.gold,
    };
  }
  if (totalMeetings >= 5 && totalMeetings <= 7) {
    return {
      label: totalMeetings + " Meetings",
      bg: "#7c2d12",
      text: "#fb923c",
    };
  }
  return {
    label: "Full",
    bg: "#7f1d1d",
    text: colors.danger,
  };
}

export default function SpeakersScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const speakers = useAppStore((state) => state.speakers);
  const setSpeakers = useAppStore((state) => state.setSpeakers);
  const isAdminSpeakers = useAppStore((state) => state.isAdminSpeakers);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);
  const [loading, setLoading] = useState(true);
  const [speakerModalVisible, setSpeakerModalVisible] = useState(false);
  const [selectedSpeaker, setSelectedSpeaker] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSpeakers = useMemo(() => {
    if (!searchQuery.trim()) return speakers;
    const q = searchQuery.toLowerCase().trim();
    return speakers.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.jobTitle?.toLowerCase().includes(q) ||
        s.organisation?.toLowerCase().includes(q)
    );
  }, [speakers, searchQuery]);

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToSpeakers(activeEvent.id, (data) => {
        setSpeakers(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setSpeakers]);

  function handleDelete(speaker) {
    Alert.alert(
      "Remove Speaker",
      "Remove " + speaker.name + "?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteSpeaker(speaker.id);
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  function renderHeader() {
    return (
      <AppHeader
        showBack
        onBackPress={() => router.replace("/(main)/home")}
        showEdit
        isAdminActive={isAdminSpeakers}
        onEditPress={() => requestAdminToggle("speakers")}
      />
    );
  }

  function renderSearchBar() {
    return (
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons
            name="search-outline"
            size={18}
            color={colors.textMuted}
          />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search speakers..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        {renderHeader()}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      </SafeAreaView>
    );
  }

  if (!speakers || speakers.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        {renderHeader()}
        <View style={styles.container}>
          {renderSearchBar()}
          <View style={styles.centered}>
            <Ionicons name="mic-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No speakers added yet</Text>
            {isAdminSpeakers ? (
              <Text style={styles.emptyHint}>Tap + to add a speaker</Text>
            ) : null}
          </View>
          {isAdminSpeakers ? (
            <TouchableOpacity
              style={styles.fab}
              onPress={() => {
                setSelectedSpeaker(null);
                setSpeakerModalVisible(true);
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={28} color={colors.surface} />
            </TouchableOpacity>
          ) : null}
          <SpeakerModal
            visible={speakerModalVisible}
            onClose={() => {
              setSpeakerModalVisible(false);
              setSelectedSpeaker(null);
            }}
            speaker={selectedSpeaker}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      {renderHeader()}
      <View style={styles.container}>
      {renderSearchBar()}
      {searchQuery && filteredSpeakers.length > 0 ? (
        <Text style={styles.resultsCount}>
          {filteredSpeakers.length +
            " result" +
            (filteredSpeakers.length === 1 ? "" : "s") +
            " found"}
        </Text>
      ) : null}

      {filteredSpeakers.length === 0 && searchQuery ? (
        <View style={styles.centered}>
          <Ionicons name="search-outline" size={48} color={colors.border} />
          <Text style={styles.emptyTitle}>
            {"No results for \"" + searchQuery + "\""}
          </Text>
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Text style={styles.clearSearch}>Clear search</Text>
          </TouchableOpacity>
        </View>
      ) : (
      <FlatList
        data={filteredSpeakers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item: speaker }) => {
          const badge = getMeetingBadge(speaker.totalMeetings ?? 0);

          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push("/(main)/speaker/" + speaker.id)}
            >
              {speaker.photo ? (
                <Image source={{ uri: speaker.photo }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarLetter}>
                    {(speaker.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={styles.info}>
                <Text style={styles.name}>{speaker.name}</Text>
                {speaker.jobTitle ? (
                  <Text style={styles.jobTitle}>{speaker.jobTitle}</Text>
                ) : null}
                {speaker.organisation ? (
                  <Text style={styles.organisation}>
                    {speaker.organisation}
                  </Text>
                ) : null}
                {speaker.bio ? (
                  <Text style={styles.bio} numberOfLines={1}>
                    {speaker.bio}
                  </Text>
                ) : null}
              </View>

              <View style={styles.right}>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>
                    {badge.label}
                  </Text>
                </View>

                {isAdminSpeakers ? (
                  <View style={styles.adminIcons}>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedSpeaker(speaker);
                        setSpeakerModalVisible(true);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="create-outline"
                        size={18}
                        color={colors.gold}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDelete(speaker)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.danger}
                      />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        }}
      />
      )}

      {isAdminSpeakers ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            setSelectedSpeaker(null);
            setSpeakerModalVisible(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color={colors.surface} />
        </TouchableOpacity>
      ) : null}

      <SpeakerModal
        visible={speakerModalVisible}
        onClose={() => {
          setSpeakerModalVisible(false);
          setSelectedSpeaker(null);
        }}
        speaker={selectedSpeaker}
      />
      </View>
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
    backgroundColor: colors.background,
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
    marginTop: 8,
  },
  clearSearch: {
    color: colors.gold,
    fontSize: typography.sm,
    marginTop: 8,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
    backgroundColor: colors.background,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.textPrimary,
    padding: 0,
  },
  resultsCount: {
    fontSize: typography.xs,
    color: colors.textMuted,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  separator: {
    height: 10,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
    color: colors.textSecondary,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  jobTitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  organisation: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  bio: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
    fontStyle: "italic",
  },
  right: {
    alignItems: "flex-end",
    gap: 10,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  adminIcons: {
    flexDirection: "row",
    gap: 12,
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
