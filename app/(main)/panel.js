import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import AppHeader from "../../src/components/AppHeader";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToDentalGroups,
  deleteDentalGroup,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import { MEETING_SLOTS } from "../../src/constants/meetingSlots";
import DentalGroupModal from "../../src/components/DentalGroupModal";

export default function DentalGroupsScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const dentalGroups = useAppStore((state) => state.dentalGroups);
  const setDentalGroups = useAppStore((state) => state.setDentalGroups);
  const delegates = useAppStore((state) => state.delegates);
  const appointments = useAppStore((state) => state.appointments);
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

  function getAvailableSlotsCount(group) {
    let free = 0;
    for (const slot of MEETING_SLOTS) {
      const taken = appointments.some(
        (a) =>
          a.dentalGroupId === group.id && a.slotNumber === slot.slotNumber
      );
      if (!taken) free += 1;
    }
    return free;
  }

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
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item: group }) => {
              const linkedDelegates = delegates.filter(
                (d) =>
                  d.dentalGroupId === group.id ||
                  (group.memberIds || []).includes(d.id)
              );
              const memberCount =
                linkedDelegates.length || (group.memberIds || []).length;
              const availableSlots = getAvailableSlotsCount(group);

              return (
                <TouchableOpacity
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push("/(main)/dental-group/" + group.id)
                  }
                >
                  {group.logo ? (
                    <Image source={{ uri: group.logo }} style={styles.logo} />
                  ) : (
                    <View style={styles.logoFallback}>
                      <Text style={styles.logoLetter}>
                        {(group.name || "?").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={styles.info}>
                    <Text style={styles.name}>{group.name}</Text>
                    {group.location ? (
                      <Text style={styles.meta}>{group.location}</Text>
                    ) : null}
                    <Text style={styles.meta}>
                      {memberCount +
                        " delegate" +
                        (memberCount === 1 ? "" : "s") +
                        " · " +
                        availableSlots +
                        " free slots"}
                    </Text>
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
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  )}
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
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 100,
  },
  separator: { height: 10 },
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
  logo: {
    width: 52,
    height: 52,
    borderRadius: 10,
  },
  logoFallback: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.surfaceWarm,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: colors.textSecondary,
    fontSize: typography.lg,
    fontWeight: typography.bold,
  },
  info: { flex: 1 },
  name: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  meta: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 2,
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
    elevation: 8,
  },
});
