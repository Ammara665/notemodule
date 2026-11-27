import { useEffect } from "react";
import { Text, View, Platform } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PinModal from "../../src/components/PinModal";
import useAppStore from "../../src/store/useAppStore";
import { colors } from "../../src/constants/colors";
import { typography } from "../../src/constants/typography";
import {
  getActiveEvent,
  listenToDelegates,
  listenToSuppliers,
  listenToAppointments,
  listenToDentalGroups,
  listenToAgenda,
  ensureHeadlinePartner,
} from "../../src/firebase/firestoreService";

function TabLabel({ focused, children }) {
  return (
    <Text
      style={{
        fontSize: 10,
        fontWeight: typography.semibold,
        color: focused ? colors.gold : colors.textMuted,
        marginTop: -2,
      }}
      numberOfLines={1}
    >
      {children}
    </Text>
  );
}

export default function MainLayout() {
  const insets = useSafeAreaInsets();
  const activeEvent = useAppStore((state) => state.activeEvent);
  const setActiveEvent = useAppStore((state) => state.setActiveEvent);
  const setDelegates = useAppStore((state) => state.setDelegates);
  const setSuppliers = useAppStore((state) => state.setSuppliers);
  const setAppointments = useAppStore((state) => state.setAppointments);
  const setDentalGroups = useAppStore((state) => state.setDentalGroups);
  const setAgenda = useAppStore((state) => state.setAgenda);
  const pinModalVisible = useAppStore((state) => state.pinModalVisible);
  const activePinTab = useAppStore((state) => state.activePinTab);
  const closePinModal = useAppStore((state) => state.closePinModal);
  const unlockAdminForTab = useAppStore((state) => state.unlockAdminForTab);

  // Keep tab bar above Android system nav / gesture bar
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 8 : 0);
  const tabBarPaddingBottom = bottomInset > 0 ? bottomInset : 6;
  const tabBarHeight = 52 + tabBarPaddingBottom;

  // Browser reload can land on /delegates etc. without splash, so load the event here.
  useEffect(() => {
    if (activeEvent?.id) return;
    let cancelled = false;
    getActiveEvent()
      .then((event) => {
        if (!cancelled && event) setActiveEvent(event);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeEvent?.id, setActiveEvent]);

  // Keep Firestore listeners alive for the whole main app session.
  // Splash used to start them then unsubscribe on unmount, which left the store stale.
  useEffect(() => {
    if (!activeEvent?.id) return;

    const unsubs = [
      listenToDelegates(activeEvent.id, setDelegates),
      listenToSuppliers(activeEvent.id, setSuppliers),
      listenToAppointments(activeEvent.id, setAppointments),
      listenToDentalGroups(activeEvent.id, setDentalGroups),
      listenToAgenda(activeEvent.id, setAgenda),
    ];

    ensureHeadlinePartner(activeEvent.id, {
      description: activeEvent.headlinePartnerDescription || "",
    }).catch(() => {});

    return () => {
      unsubs.forEach((unsub) => {
        if (typeof unsub === "function") unsub();
      });
    };
  }, [
    activeEvent?.id,
    setDelegates,
    setSuppliers,
    setAppointments,
    setDentalGroups,
    setAgenda,
  ]);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        safeAreaInsets={{ bottom: 0 }}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.gold,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarActiveBackgroundColor: "transparent",
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            borderTopWidth: 1,
            paddingBottom: tabBarPaddingBottom,
            paddingTop: 4,
            height: tabBarHeight,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarIconStyle: {
            marginBottom: -4,
          },
          tabBarItemStyle: {
            paddingHorizontal: 0,
            marginHorizontal: -4,
            backgroundColor: "transparent",
          },
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: "Home",
            tabBarLabel: ({ focused, children }) => (
              <TabLabel focused={focused}>{children}</TabLabel>
            ),
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={20}
                color={focused ? colors.gold : colors.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="dental-group/[id]"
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
            tabBarLabel: ({ focused, children }) => (
              <TabLabel focused={focused}>{children}</TabLabel>
            ),
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "people" : "people-outline"}
                size={20}
                color={focused ? colors.gold : colors.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="suppliers"
          options={{
            title: "Partner",
            tabBarLabel: ({ focused, children }) => (
              <TabLabel focused={focused}>{children}</TabLabel>
            ),
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "business" : "business-outline"}
                size={20}
                color={focused ? colors.gold : colors.textMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            title: "Meeting Schedule",
            tabBarLabel: ({ focused, children }) => (
              <TabLabel focused={focused}>{children}</TabLabel>
            ),
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? "calendar" : "calendar-outline"}
                size={20}
                color={focused ? colors.gold : colors.textMuted}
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
