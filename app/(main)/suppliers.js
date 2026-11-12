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
  listenToSuppliers,
  deleteSupplier,
} from "../../src/firebase/firestoreService";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import SupplierModal from "../../src/components/SupplierModal";
import HeadlinePartnerModal from "../../src/components/HeadlinePartnerModal";
import AppHeader from "../../src/components/AppHeader";
import { isHeadlinePartner } from "../../src/constants/headlinePartner";

const daydreamLogo = require("../../assets/images/daydream-green.jpg");

export default function SuppliersScreen() {
  const router = useRouter();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const suppliers = useAppStore((state) => state.suppliers);
  const setSuppliers = useAppStore((state) => state.setSuppliers);
  const isAdminSuppliers = useAppStore((state) => state.isAdminSuppliers);
  const requestAdminToggle = useAppStore((state) => state.requestAdminToggle);
  const [loading, setLoading] = useState(true);
  const [supplierModalVisible, setSupplierModalVisible] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [headlineModalVisible, setHeadlineModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const headlinePartner = useMemo(
    () => (suppliers || []).find(isHeadlinePartner),
    [suppliers]
  );
  const regularPartners = useMemo(
    () => (suppliers || []).filter((s) => !isHeadlinePartner(s)),
    [suppliers]
  );

  const filteredPartners = useMemo(() => {
    if (!searchQuery.trim()) return regularPartners;
    const q = searchQuery.toLowerCase().trim();
    return regularPartners.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.category?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
    );
  }, [regularPartners, searchQuery]);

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

  function renderHeader() {
    return (
      <AppHeader
        showBack
        onBackPress={() => router.replace("/(main)/home")}
        showEdit
        isAdminActive={isAdminSuppliers}
        onEditPress={() => requestAdminToggle("suppliers")}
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
            placeholder="Search partners..."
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

  function renderHeadlinePartner() {
    const description =
      headlinePartner?.description ||
      activeEvent?.headlinePartnerDescription ||
      "";

    return (
      <View style={styles.headlineWrap}>
        <View style={styles.headlineTitleRow}>
          <View style={styles.headlineSideLine} />
          <Text style={styles.headlineTitle}>Headline Partner</Text>
          <View style={styles.headlineSideLine} />
        </View>

        <TouchableOpacity
          style={styles.headlineCard}
          activeOpacity={headlinePartner?.id ? 0.85 : 1}
          onPress={() => {
            if (!headlinePartner?.id) return;
            router.push("/(main)/supplier/" + headlinePartner.id);
          }}
        >
          <View style={styles.headlineLogoWrap}>
            <Image
              source={daydreamLogo}
              style={styles.headlineLogo}
              resizeMode="contain"
            />
          </View>

            {description ? (
              <Text style={styles.headlineDescription}>
                {description}
              </Text>
            ) : isAdminSuppliers ? (
              <Text style={styles.headlinePlaceholder}>
                Add a description
              </Text>
            ) : null}

          {isAdminSuppliers ? (
            <TouchableOpacity
              style={styles.headlineEdit}
              onPress={() => setHeadlineModalVisible(true)}
              activeOpacity={0.7}
            >
              <Ionicons
                name="create-outline"
                size={18}
                color={colors.gold}
              />
            </TouchableOpacity>
          ) : null}
        </TouchableOpacity>
      </View>
    );
  }

  function renderSectionHeader() {
    return (
      <View>
        {!searchQuery ? renderHeadlinePartner() : null}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Partners</Text>
          <Text style={styles.sectionSubtitle}>
            Connect with leading partners at the summit.
          </Text>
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

  if (!regularPartners || regularPartners.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={[]}>
        {renderHeader()}
        <View style={styles.container}>
          {renderSearchBar()}
          <View style={styles.listContent}>{renderSectionHeader()}</View>
          <View style={styles.centered}>
            <Ionicons name="business-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No suppliers added yet</Text>
            {isAdminSuppliers ? (
              <Text style={styles.emptyHint}>Tap + to add a supplier</Text>
            ) : null}
          </View>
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
          <HeadlinePartnerModal
            visible={headlineModalVisible}
            onClose={() => setHeadlineModalVisible(false)}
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
        {searchQuery && filteredPartners.length > 0 ? (
          <Text style={styles.resultsCount}>
            {filteredPartners.length +
              " result" +
              (filteredPartners.length === 1 ? "" : "s") +
              " found"}
          </Text>
        ) : null}

        {filteredPartners.length === 0 && searchQuery ? (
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
            data={filteredPartners}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={renderSectionHeader}
            contentContainerStyle={styles.listContent}
            renderItem={({ item: supplier }) => {
              return (
                <TouchableOpacity
                  style={styles.card}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push("/(main)/supplier/" + supplier.id)
                  }
                >
                  <View style={styles.topRow}>
                    {supplier.logo ? (
                      <View style={styles.logoWrap}>
                        <Image
                          source={{ uri: supplier.logo }}
                          style={styles.logo}
                          resizeMode="cover"
                        />
                      </View>
                    ) : (
                      <View style={styles.logoFallback}>
                        <Text style={styles.logoLetter}>
                          {(supplier.name || "?").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={styles.cardRight}>
                      <View style={styles.nameRow}>
                        <Text style={styles.name} numberOfLines={2}>
                          {supplier.name}
                        </Text>
                        <View style={styles.arrowCircle}>
                          <Ionicons
                            name="arrow-forward"
                            size={16}
                            color={colors.textSecondary}
                          />
                        </View>
                      </View>

                      {supplier.description ? (
                        <Text style={styles.description} numberOfLines={4}>
                          {supplier.description}
                        </Text>
                      ) : null}
                    </View>
                  </View>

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
                </TouchableOpacity>
              );
            }}
          />
        )}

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
        <HeadlinePartnerModal
          visible={headlineModalVisible}
          onClose={() => setHeadlineModalVisible(false)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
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
  headlineWrap: {
    marginTop: 12,
    marginBottom: 8,
    alignItems: "center",
  },
  headlineCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    width: "100%",
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: "center",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  headlineTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 16,
    gap: 10,
  },
  headlineSideLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.gold,
  },
  headlineTitle: {
    fontSize: typography.xl,
    fontWeight: "800",
    color: colors.primary,
    textAlign: "center",
  },
  headlinePlaceholder: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  headlineLogoWrap: {
    alignSelf: "stretch",
    width: "100%",
    paddingVertical: 8,
    marginBottom: 16,
  },
  headlineLogo: {
    width: "100%",
    height: 96,
  },
  headlineDescription: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  headlineEdit: {
    alignSelf: "flex-end",
    marginTop: 12,
    marginRight: 16,
  },
  sectionHeader: {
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
    alignItems: "flex-start",
  },
  logoWrap: {
    width: 118,
    height: 118,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.surfaceWarm,
  },
  logo: {
    width: 118,
    height: 118,
  },
  logoFallback: {
    width: 118,
    height: 118,
    borderRadius: 12,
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
  },
  nameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  name: {
    fontSize: typography.lg,
    fontWeight: "800",
    color: colors.primary,
    flex: 1,
    marginRight: 8,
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
  description: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 8,
    lineHeight: 20,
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
