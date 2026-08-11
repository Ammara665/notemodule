import { View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import PinModal from "../../src/components/PinModal";
import useAppStore from "../../src/store/useAppStore";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";

export default function MainLayout() {
  const pinModalVisible = useAppStore((state) => state.pinModalVisible);
  const activePinTab = useAppStore((state) => state.activePinTab);
  const closePinModal = useAppStore((state) => state.closePinModal);
  const unlockAdminForTab = useAppStore((state) => state.unlockAdminForTab);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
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
          name="speakers"
          options={{
            href: null,
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="panel"
          options={{
            href: null,
            headerShown: false,
          }}
        />
        <Tabs.Screen
          name="agenda"
          options={{
            href: null,
            headerShown: false,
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
          name="speaker/[id]"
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
            title: "Partner",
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
            title: "Meeting Schedule",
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
        onClose={closePinModal}
        onSuccess={() => unlockAdminForTab(activePinTab)}
        tabName={activePinTab || ""}
      />
    </View>
  );
}
