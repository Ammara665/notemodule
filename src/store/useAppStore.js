import { create } from "zustand";

const useAppStore = create((set) => ({

  // Active Event
  activeEvent: null,
  setActiveEvent: (event) => set({ activeEvent: event }),

  // Delegates
  delegates: [],
  setDelegates: (delegates) => set({ delegates }),

  // Suppliers
  suppliers: [],
  setSuppliers: (suppliers) => set({ suppliers }),

  // Appointments
  appointments: [],
  setAppointments: (appointments) => set({ appointments }),

  // Admin mode — separate per tab
  isAdminDelegates: false,
  isAdminSuppliers: false,
  isAdminSchedule: false,
  setAdminDelegates: (val) => set({ isAdminDelegates: val }),
  setAdminSuppliers: (val) => set({ isAdminSuppliers: val }),
  setAdminSchedule: (val) => set({ isAdminSchedule: val }),
  resetAdminModes: () => set({
    isAdminDelegates: false,
    isAdminSuppliers: false,
    isAdminSchedule: false,
  }),

  // Clear everything on event change
  clearStore: () => set({
    activeEvent: null,
    delegates: [],
    suppliers: [],
    appointments: [],
    isAdminDelegates: false,
    isAdminSuppliers: false,
    isAdminSchedule: false,
  }),

}));

export default useAppStore;
