import { useState } from "react";
import { View, TouchableOpacity } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import PinModal from "../../src/components/PinModal";
import useAppStore from "../../src/store/useAppStore";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";

export default function MainLayout() {
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [activePinTab, setActivePinTab] = useState(null);

  const isAdminDelegates = useAppStore((state) => state.isAdminDelegates);
  const setAdminDelegates = useAppStore((state) => state.setAdminDelegates);
  const isAdminSuppliers = useAppStore((state) => state.isAdminSuppliers);
  const setAdminSuppliers = useAppStore((state) => state.setAdminSuppliers);
  const isAdminSchedule = useAppStore((state) => state.isAdminSchedule);
  const setAdminSchedule = useAppStore((state) => state.setAdminSchedule);

  function handleEditPress(tabName) {
    if (tabName === "delegates") {
      if (isAdminDelegates) {
        setAdminDelegates(false);
        return;
      }
    }
    if (tabName === "suppliers") {
      if (isAdminSuppliers) {
        setAdminSuppliers(false);
        return;
      }
    }
    if (tabName === "schedule") {
      if (isAdminSchedule) {
        setAdminSchedule(false);
        return;
      }
    }

    setActivePinTab(tabName);
    setPinModalVisible(true);
  }

  function handlePinSuccess() {
    if (activePinTab === "delegates") setAdminDelegates(true);
    if (activePinTab === "suppliers") setAdminSuppliers(true);
    if (activePinTab === "schedule") setAdminSchedule(true);
  }

  function getEditIconColor(tabName) {
    if (tabName === "delegates" && isAdminDelegates) return colors.danger;
    if (tabName === "suppliers" && isAdminSuppliers) return colors.danger;
    if (tabName === "schedule" && isAdminSchedule) return colors.danger;
    return colors.gold;
  }

  function getEditIconName(tabName) {
    if (tabName === "delegates" && isAdminDelegates) return "lock-open-outline";
    if (tabName === "suppliers" && isAdminSuppliers) return "lock-open-outline";
    if (tabName === "schedule" && isAdminSchedule) return "lock-open-outline";
    return "create-outline";
  }

  function EditButton({ tabName }) {
    return (
      <TouchableOpacity
        onPress={() => handleEditPress(tabName)}
        style={{ paddingRight: 16 }}
        activeOpacity={0.7}
      >
        <Ionicons
          name={getEditIconName(tabName)}
          size={22}
          color={getEditIconColor(tabName)}
        />
      </TouchableOpacity>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.primary },
          headerTitleStyle: {
            color: colors.surface,
            fontSize: typography.lg,
            fontWeight: typography.bold,
          },
          headerTintColor: colors.surface,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            paddingBottom: 8,
            paddingTop: 6,
            height: 65,
          },
          tabBarActiveTintColor: colors.gold,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarLabelStyle: {
            fontSize: typography.xs,
            fontWeight: typography.semibold,
          },
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="delegate/[id]"
          options={{
            href: null,
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="supplier/[id]"
          options={{
            href: null,
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="delegates"
          options={{
            title: "Delegates",
            headerTitle: "Delegates",
            headerRight: () => <EditButton tabName="delegates" />,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "people" : "people-outline"}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="suppliers"
          options={{
            title: "Suppliers",
            headerTitle: "Suppliers",
            headerRight: () => <EditButton tabName="suppliers" />,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "business" : "business-outline"}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            title: "Schedule",
            headerTitle: "Schedule",
            headerRight: () => <EditButton tabName="schedule" />,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "calendar" : "calendar-outline"}
                size={size}
                color={color}
              />
            ),
          }}
        />
      </Tabs>

      <PinModal
        visible={pinModalVisible}
        onClose={() => setPinModalVisible(false)}
        onSuccess={handlePinSuccess}
        tabName={activePinTab || ""}
      />
    </View>
  );
}
