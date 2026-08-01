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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import useAppStore from "../../src/store/useAppStore";
import {
  listenToSuppliers,
  deleteSupplier,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import SupplierModal from "../../src/components/SupplierModal";

function getSlotsBadge(slots) {
  if (!slots || slots.length === 0) {
    return null;
  }

  const filled = slots.filter((s) => s.delegateId !== null).length;
  const total = slots.length;

  if (filled === 0) {
    return {
      label: "0/" + total + " Slots",
      bg: colors.border,
      text: colors.textMuted,
    };
  }

  if (filled >= 1 && filled <= 6) {
    return {
      label: filled + "/" + total + " Slots",
      bg: "#713f12",
      text: colors.gold,
    };
  }

  return {
    label: filled + "/" + total + " Slots",
    bg: "#7f1d1d",
    text: colors.danger,
  };
}

export default function SuppliersScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const suppliers = useAppStore((state) => state.suppliers);
  const setSuppliers = useAppStore((state) => state.setSuppliers);
  const isAdminSuppliers = useAppStore((state) => state.isAdminSuppliers);
  const [loading, setLoading] = useState(true);
  const [supplierModalVisible, setSupplierModalVisible] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);

  useEffect(() => {
    if (activeEvent) {
      const unsubscribe = listenToSuppliers(activeEvent.id, (data) => {
        setSuppliers(data);
        setLoading(false);
      });
      return unsubscribe;
    }
    setLoading(false);
  }, [activeEvent, setSuppliers]);

  function handleDelete(supplier) {
    Alert.alert(
      "Remove Supplier",
      "Are you sure you want to remove " + supplier.name + "?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteSupplier(supplier.id);
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={colors.gold} />
      </SafeAreaView>
    );
  }

  if (!suppliers || suppliers.length === 0) {
    return (
      <SafeAreaView style={styles.centered}>
        <Ionicons name="business-outline" size={48} color={colors.border} />
        <Text style={styles.emptyTitle}>No suppliers added yet</Text>
        {isAdminSuppliers ? (
          <Text style={styles.emptyHint}>Tap + to add a supplier</Text>
        ) : null}
        {isAdminSuppliers ? (
          <TouchableOpacity
            style={styles.fab}
            onPress={() => {
              setSelectedSupplier(null);
              setSupplierModalVisible(true);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={28} color={colors.surface} />
          </TouchableOpacity>
        ) : null}
        <SupplierModal
          visible={supplierModalVisible}
          onClose={() => {
            setSupplierModalVisible(false);
            setSelectedSupplier(null);
          }}
          supplier={selectedSupplier}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={suppliers}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item: supplier }) => {
          const badge = getSlotsBadge(supplier.slots);

          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push("/(main)/supplier/" + supplier.id)}
            >
              {supplier.logo ? (
                <Image source={{ uri: supplier.logo }} style={styles.logo} />
              ) : (
                <View style={styles.logoFallback}>
                  <Text style={styles.logoLetter}>
                    {(supplier.name || "?").charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}

              <View style={styles.info}>
                <Text style={styles.name}>{supplier.name}</Text>

                {supplier.category ? (
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryText}>
                      {supplier.category}
                    </Text>
                  </View>
                ) : null}

                {supplier.description ? (
                  <Text style={styles.description} numberOfLines={2}>
                    {supplier.description}
                  </Text>
                ) : null}
              </View>

              <View style={styles.right}>
                {badge ? (
                  <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.badgeText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                ) : null}

                {isAdminSuppliers ? (
                  <View style={styles.adminIcons}>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedSupplier(supplier);
                        setSupplierModalVisible(true);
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
                      onPress={() => handleDelete(supplier)}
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

      {isAdminSuppliers ? (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            setSelectedSupplier(null);
            setSupplierModalVisible(true);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={28} color={colors.surface} />
        </TouchableOpacity>
      ) : null}
      <SupplierModal
        visible={supplierModalVisible}
        onClose={() => {
          setSupplierModalVisible(false);
          setSelectedSupplier(null);
        }}
        supplier={selectedSupplier}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  info: {
    flex: 1,
  },
  name: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.textPrimary,
  },
  categoryPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    marginTop: 4,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryText: {
    fontSize: typography.xs,
    color: colors.gold,
    fontWeight: typography.semibold,
  },
  description: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginTop: 4,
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
