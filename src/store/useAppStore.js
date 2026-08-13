import { create } from "zustand";

const useAppStore = create((set, get) => ({

  // Active Event
  activeEvent: null,
  setActiveEvent: (event) => set({ activeEvent: event }),

  // Delegates
  delegates: [],
  setDelegates: (delegates) => set({ delegates }),

  // Suppliers
  suppliers: [],
  setSuppliers: (suppliers) => set({ suppliers }),

  // Speakers
  speakers: [],
  setSpeakers: (speakers) => set({ speakers }),

  // Panels (legacy) + Dental Groups
  panels: [],
  setPanels: (panels) => set({ panels }),
  dentalGroups: [],
  setDentalGroups: (dentalGroups) => set({ dentalGroups }),

  // Agenda
  agenda: [],
  setAgenda: (agenda) => set({ agenda }),

  // Appointments
  appointments: [],
  setAppointments: (appointments) => set({ appointments }),

  // Admin mode — separate per tab
  isAdminDelegates: false,
  isAdminSuppliers: false,
  isAdminSchedule: false,
  isAdminSpeakers: false,
  isAdminPanel: false,
  isAdminAgenda: false,
  setAdminDelegates: (val) => set({ isAdminDelegates: val }),
  setAdminSuppliers: (val) => set({ isAdminSuppliers: val }),
  setAdminSchedule: (val) => set({ isAdminSchedule: val }),
  setAdminSpeakers: (val) => set({ isAdminSpeakers: val }),
  setAdminPanel: (val) => set({ isAdminPanel: val }),
  setAdminAgenda: (val) => set({ isAdminAgenda: val }),
  resetAdminModes: () => set({
    isAdminDelegates: false,
    isAdminSuppliers: false,
    isAdminSchedule: false,
    isAdminSpeakers: false,
    isAdminPanel: false,
    isAdminAgenda: false,
  }),

  // PIN modal (shared across screens via AppHeader)
  pinModalVisible: false,
  activePinTab: null,
  openPinModal: (tab) => set({ pinModalVisible: true, activePinTab: tab }),
  closePinModal: () => set({ pinModalVisible: false }),

  requestAdminToggle: (tabName) => {
    const state = get();
    if (tabName === "delegates" && state.isAdminDelegates) {
      set({ isAdminDelegates: false });
      return;
    }
    if (tabName === "suppliers" && state.isAdminSuppliers) {
      set({ isAdminSuppliers: false });
      return;
    }
    if (tabName === "schedule" && state.isAdminSchedule) {
      set({ isAdminSchedule: false });
      return;
    }
    if (tabName === "speakers" && state.isAdminSpeakers) {
      set({ isAdminSpeakers: false });
      return;
    }
    if ((tabName === "panel" || tabName === "dentalGroups") && state.isAdminPanel) {
      set({ isAdminPanel: false });
      return;
    }
    set({ pinModalVisible: true, activePinTab: tabName });
  },

  unlockAdminForTab: (tabName) => {
    if (tabName === "delegates") set({ isAdminDelegates: true });
    if (tabName === "suppliers") set({ isAdminSuppliers: true });
    if (tabName === "schedule") set({ isAdminSchedule: true });
    if (tabName === "speakers") set({ isAdminSpeakers: true });
    if (tabName === "panel" || tabName === "dentalGroups") set({ isAdminPanel: true });
  },

  // Clear everything on event change
  clearStore: () => set({
    activeEvent: null,
    delegates: [],
    suppliers: [],
    speakers: [],
    panels: [],
    dentalGroups: [],
    agenda: [],
    appointments: [],
    isAdminDelegates: false,
    isAdminSuppliers: false,
    isAdminSchedule: false,
    isAdminSpeakers: false,
    isAdminPanel: false,
    isAdminAgenda: false,
    pinModalVisible: false,
    activePinTab: null,
  }),

}));

export default useAppStore;
