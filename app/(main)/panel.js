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
import PinModal from "../../src/components/PinModal";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToPanels,
  deletePanel,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import PanelModal from "../../src/components/PanelModal";

export default function PanelScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const panels = useAppStore((state) => state.panels);
  const setPanels = useAppStore((state) => state.setPanels);
  const isAdminPanel = useAppStore((state) => state.isAdminPanel);
  const setAdminPanel = useAppStore((state) => state.setAdminPanel);

  const [loading, setLoading] = useState(true);
  const [panelModalVisible, setPanelModalVisible] = useState(false);
  const [selectedPanel, setSelectedPanel] = useState(null);
  const [pinModalVisible, setPinModalVisible] = useState(false);

  function handleEditPress() {
    if (isAdminPanel) {
      setAdminPanel(false);
    } else {
      setPinModalVisible(true);
    }
  }

  function handlePinSuccess() {
    setAdminPanel(true);
  }

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToPanels(activeEvent.id, (data) => {
        setPanels(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setPanels]);

  function handleDelete(panel) {
    Alert.alert("Remove Panel", "Remove " + panel.title + "?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await deletePanel(panel.id);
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
        showBack={true}
        onBackPress={() => router.back()}
        showEdit={true}
        isAdminActive={isAdminPanel}
        onEditPress={handleEditPress}
      />

      <View style={styles.container}>
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.gold} />
          </View>
        ) : !panels || panels.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons
              name="people-circle-outline"
              size={48}
              color={colors.border}
            />
            <Text style={styles.emptyTitle}>No panels added yet</Text>
            {isAdminPanel ? (
              <Text style={styles.emptyHint}>Tap + to add a panel</Text>
            ) : null}
          </View>
        ) : (
          <FlatList
            data={panels}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item: panel }) => (
              <View style={styles.card}>
                {panel.image ? (
                  <Image
                    source={{ uri: panel.image }}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Ionicons
                      name="image-outline"
                      size={32}
                      color={colors.border}
                    />
                    <Text style={styles.noImageText}>No image</Text>
                  </View>
                )}

                <View style={styles.infoSection}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLeft}>
                      <View style={styles.timePillWrap}>
                        <View style={styles.timePill}>
                          <Ionicons
                            name="time-outline"
                            size={12}
                            color={colors.gold}
                          />
                          <Text style={styles.timeText}>
                            {panel.time || "Time TBC"}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.panelTitle}>{panel.title}</Text>

                      {panel.description ? (
                        <Text style={styles.description} numberOfLines={6}>
                          {panel.description}
                        </Text>
                      ) : null}
                    </View>

                    {isAdminPanel ? (
                      <View style={styles.adminIcons}>
                        <TouchableOpacity
                          onPress={() => {
                            setSelectedPanel(panel);
                            setPanelModalVisible(true);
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
                          onPress={() => handleDelete(panel)}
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
                </View>
              </View>
            )}
          />
        )}

        {isAdminPanel ? (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => {
              setSelectedPanel(null);
              setPanelModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={28} color={colors.surface} />
          </TouchableOpacity>
        ) : null}
      </View>

      <PinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={handlePinSuccess}
        tabName="panel"
      />

      <PanelModal
        visible={panelModalVisible}
        onClose={() => {
          setPanelModalVisible(false);
          setSelectedPanel(null);
        }}
        panel={selectedPanel}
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
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: 160,
  },
  imagePlaceholder: {
    height: 100,
    backgroundColor: colors.surfaceWarm,
    justifyContent: "center",
    alignItems: "center",
  },
  noImageText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 4,
  },
  infoSection: {
    padding: 14,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  infoLeft: {
    flex: 1,
  },
  timePillWrap: {
    marginBottom: 8,
  },
  timePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.bold,
  },
  panelTitle: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 6,
  },
  description: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  adminIcons: {
    gap: 8,
    marginLeft: 12,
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
