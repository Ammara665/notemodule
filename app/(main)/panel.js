import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../../src/components/AppHeader";
import DentalGroupModal from "../../src/components/DentalGroupModal";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import {
  deleteDentalGroup,
  listenToDentalGroups,
} from "../../src/firebase/firestoreService";
import useAppStore from "../../src/store/useAppStore";

export default function DentalGroupsScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const setDentalGroups = useAppStore((state) => state.setDentalGroups);
  const delegates = useAppStore((state) => state.delegates);
  const isAdminPanel = useAppStore((state) => state.isAdminPanel);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);

  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToDentalGroups(activeEvent.id, (data) => {
        setDentalGroups(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setDentalGroups]);

  function handleDelete(group) {
    Alert.alert("Remove Dental Group", "Remove " + group.name + "?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDentalGroup(group.id, group.memberIds || []);
          } catch (e) {
            Alert.alert("Error", e.message);
          }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={[]}>
      <AppHeader
        showBack
        onBackPress={() => router.replace("/(main)/home")}
        showEdit
        isAdminActive={isAdminPanel}
        onEditPress={() => requestAdminToggle("dentalGroups")}
      />

      <View style={styles.container}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.gold} />
          </View>
        ) : !dentalGroups || dentalGroups.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons name="business-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No dental groups added yet</Text>
            {isAdminPanel ? (
              <Text style={styles.emptyHint}>Tap + to add a dental group</Text>
            ) : null}
          </View>
        ) : (
          <FlatList
            data={dentalGroups}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Dental Groups</Text>
                <Text style={styles.sectionSubtitle}>
                  Connect with leading dental groups attending the summit.
                </Text>
              </View>
            }
            renderItem={({ item: group }) => {
              const linkedDelegates = delegates.filter(
                (d) =>
                  d.dentalGroupId === group.id ||
                  (group.memberIds || []).includes(d.id)
              );
              const memberCount =
                linkedDelegates.length || (group.memberIds || []).length;
              const practicesCount = group.practicesCount || "0";

              return (
                <TouchableOpacity
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push("/(main)/dental-group/" + group.id)
                  }
                >
                  <View style={styles.topRow}>
                    {group.logo ? (
                      <View style={styles.logoWrap}>
                        <Image
                          source={{ uri: group.logo }}
                          style={styles.logo}
                          resizeMode="cover"
                        />
                      </View>
                    ) : (
                      <View style={styles.logoFallback}>
                        <Text style={styles.logoLetter}>
                          {(group.name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.cardRight}>
                      <Text style={styles.name}>{group.name}</Text>

                      <View style={styles.tagsRow}>
                        <View style={styles.pill}>
                          <Ionicons
                            name="people-outline"
                            size={14}
                            color={colors.textSecondary}
                          />
                          <Text style={styles.pillText}>
                            {memberCount +
                              " Delegate" +
                              (memberCount !== 1 ? "s" : "")}
                          </Text>
                        </View>
                        <View style={styles.pill}>
                          <Ionicons
                            name="business-outline"
                            size={14}
                            color={colors.textSecondary}
                          />
                          <Text style={styles.pillText}>
                            {practicesCount +
                              " Practice" +
                              (String(practicesCount) !== "1" ? "s" : "")}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.arrowCircle}>
                      <Ionicons
                        name="arrow-forward"
                        size={16}
                        color={colors.textSecondary}
                      />
                    </View>
                  </View>

                  {isAdminPanel ? (
                    <View style={styles.adminIcons}>
                      <TouchableOpacity
                        onPress={() => {
                          setSelectedGroup(group);
                          setModalVisible(true);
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
                        onPress={() => handleDelete(group)}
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
        )}

        {isAdminPanel ? (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => {
              setSelectedGroup(null);
              setModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={28} color={colors.surface} />
          </TouchableOpacity>
        ) : null}
      </View>

      <DentalGroupModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedGroup(null);
        }}
        group={selectedGroup}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  sectionHeader: {
    paddingBottom: 12,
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
    paddingTop: 16,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    padding: 22,
    paddingTop: 15,
    minHeight: 190,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  topRow: {
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  logoWrap: {
    width: 130,
    height: 150,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
  },
  logo: {
    width: 130,
    height: 150,
  },
  logoFallback: {
    width: 110,
    height: 110,
    borderRadius: 14,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: colors.textSecondary,
    fontSize: typography.xl,
    fontWeight: typography.bold,
  },
  cardRight: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: typography.lg,
    fontWeight: "800",
    color: colors.primary,
    lineHeight: 24,
  },
  arrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 18,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  tagsRow: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 10,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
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
    elevation: 8,
  },
});
