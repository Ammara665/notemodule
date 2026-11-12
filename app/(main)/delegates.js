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
        d.organisation?.toLowerCase().includes(q) ||
        ((d.isSpeaker === true || d.isSpeaker === "true") &&
          "speaker".startsWith(q))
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

  function renderSectionHeader() {
    return (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Delegates</Text>
        <Text style={styles.sectionSubtitle}>
          Connect with delegates attending the summit.
        </Text>
      </View>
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
          {renderSectionHeader()}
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
      <>
      {renderSectionHeader()}
      <FlatList
        data={filteredDelegates}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item: delegate }) => {
          const isSpeaker =
            delegate.isSpeaker === true || delegate.isSpeaker === "true";

          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push("/(main)/delegate/" + delegate.id)}
            >
              <View style={styles.topRow}>
                {delegate.photo ? (
                  <View style={styles.avatarWrap}>
                    <Image
                      source={{ uri: delegate.photo }}
                      style={styles.avatar}
                      resizeMode="cover"
                    />
                  </View>
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarLetter}>
                      {(delegate.name || "?").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}

                <View style={styles.cardRight}>
                  <View style={styles.nameRow}>
                    <View style={styles.nameAndTag}>
                      <Text style={styles.name} numberOfLines={2}>
                        {delegate.name}
                      </Text>
                      {isSpeaker ? (
                        <View style={styles.speakerTag}>
                          <Text style={styles.speakerTagText}>Speaker</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.arrowCircle}>
                      <Ionicons
                        name="arrow-forward"
                        size={16}
                        color={colors.textSecondary}
                      />
                    </View>
                  </View>

                  {delegate.jobTitle ? (
                    <Text style={styles.jobTitle} numberOfLines={1}>
                      {delegate.jobTitle}
                    </Text>
                  ) : null}

                  {delegate.organisation ? (
                    <View style={styles.locationRow}>
                      <Ionicons
                        name="business-outline"
                        size={12}
                        color={colors.gold}
                      />
                      <Text style={styles.organisation} numberOfLines={1}>
                        {delegate.organisation}
                      </Text>
                    </View>
                  ) : null}
                </View>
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
            </TouchableOpacity>
          );
        }}
      />
      </>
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
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: typography.xl,
    fontWeight: "800",
    color: colors.primary,
  },
  sectionSubtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  topRow: {
    flexDirection: "row",
    gap: 12,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
  },
  avatar: {
    width: 96,
    height: 96,
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 12,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    color: colors.textSecondary,
    fontSize: typography.xl,
    fontWeight: typography.bold,
  },
  cardRight: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  nameAndTag: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginRight: 8,
  },
  speakerTag: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  speakerTagText: {
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.gold,
  },
  name: {
    fontSize: typography.lg,
    fontWeight: "800",
    color: colors.primary,
  },
  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  jobTitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  organisation: {
    fontSize: typography.xs,
    color: colors.textMuted,
    flex: 1,
  },
  adminIcons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    justifyContent: "flex-end",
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
