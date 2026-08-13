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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToDelegates,
  deleteDelegate,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import DelegateModal from "../../src/components/DelegateModal";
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

export default function DelegatesScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const delegates = useAppStore((state) => state.delegates);
  const setDelegates = useAppStore((state) => state.setDelegates);
  const isAdminDelegates = useAppStore((state) => state.isAdminDelegates);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);
  const [loading, setLoading] = useState(true);
  const [delegateModalVisible, setDelegateModalVisible] = useState(false);
  const [selectedDelegate, setSelectedDelegate] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredDelegates = useMemo(() => {
    if (!searchQuery.trim()) return delegates;
    const q = searchQuery.toLowerCase().trim();
    return delegates.filter(
      (d) =>
        d.name?.toLowerCase().includes(q) ||
        d.jobTitle?.toLowerCase().includes(q) ||
        d.organisation?.toLowerCase().includes(q)
    );
  }, [delegates, searchQuery]);

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToDelegates(activeEvent.id, (data) => {
        setDelegates(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setDelegates]);

  function handleDelete(delegate) {
    Alert.alert(
      "Remove Delegate",
      "Are you sure you want to remove " + delegate.name + "?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDelegate(delegate.id);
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
        isAdminActive={isAdminDelegates}
        onEditPress={() => requestAdminToggle("delegates")}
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
            placeholder="Search delegates..."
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

  if (!delegates || delegates.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        {renderHeader()}
        <View style={styles.container}>
          {renderSearchBar()}
          <View style={styles.centered}>
            <Ionicons name="people-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No delegates added yet</Text>
            {isAdminDelegates ? (
              <Text style={styles.emptyHint}>Tap + to add a delegate</Text>
            ) : null}
          </View>
          {isAdminDelegates ? (
            <TouchableOpacity
              style={styles.fab}
              onPress={() => {
                setSelectedDelegate(null);
                setDelegateModalVisible(true);
              }}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={28} color={colors.surface} />
            </TouchableOpacity>
          ) : null}
          <DelegateModal
            visible={delegateModalVisible}
            onClose={() => {
              setDelegateModalVisible(false);
              setSelectedDelegate(null);
            }}
            delegate={selectedDelegate}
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
      {searchQuery && filteredDelegates.length > 0 ? (
        <Text style={styles.resultsCount}>
          {filteredDelegates.length +
            " result" +
            (filteredDelegates.length === 1 ? "" : "s") +
            " found"}
        </Text>
      ) : null}

      {filteredDelegates.length === 0 && searchQuery ? (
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
        data={filteredDelegates}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item: delegate }) => {
          const badge = getMeetingBadge(delegate.totalMeetings ?? 0);

          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push("/(main)/delegate/" + delegate.id)}
            >
              {delegate.photo ? (
                <Image
                  source={{ uri: delegate.photo }}
                  style={styles.avatar}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarLetter}>
                    {(delegate.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={styles.info}>
                <Text style={styles.name}>{delegate.name}</Text>
                {delegate.jobTitle ? (
                  <Text style={styles.jobTitle}>{delegate.jobTitle}</Text>
                ) : null}
                {delegate.organisation ? (
                  <Text style={styles.organisation}>
                    {delegate.organisation}
                  </Text>
                ) : null}
              </View>

              <View style={styles.right}>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>
                    {badge.label}
                  </Text>
                </View>

                {isAdminDelegates ? (
                  <View style={styles.adminIcons}>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedDelegate(delegate);
                        setDelegateModalVisible(true);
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
                      onPress={() => handleDelete(delegate)}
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

      {isAdminDelegates ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            setSelectedDelegate(null);
            setDelegateModalVisible(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color={colors.surface} />
        </TouchableOpacity>
      ) : null}
      <DelegateModal
        visible={delegateModalVisible}
        onClose={() => {
          setDelegateModalVisible(false);
          setSelectedDelegate(null);
        }}
        delegate={selectedDelegate}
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
