import { db } from "./config";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  writeBatch,
  increment,
  serverTimestamp,
  arrayRemove,
} from "firebase/firestore";
import {
  MEETING_SLOTS,
  toSlotNumber,
  sameSlot,
  mapSupplierSlots,
  findSupplierSlot,
} from "../constants/meetingSlots";

const mapDoc = (snap) => ({ id: snap.id, ...snap.data() });

async function getSupplierSlotMeetings({
  eventId,
  supplierId,
  slotNumber,
  slotTime,
  exceptId,
}) {
  if (!eventId || !supplierId) return [];
  const q = query(
    collection(db, "appointments"),
    where("eventId", "==", eventId),
    where("supplierId", "==", supplierId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(mapDoc)
    .filter(
      (item) =>
        item.id !== exceptId &&
        !item.isBreak &&
        sameSlot(item.slotNumber, item.slotTime, slotNumber, slotTime)
    );
}

function sameGroupBookings(meetings, dentalGroupId) {
  if (!dentalGroupId) return meetings.length === 0;
  return meetings.every((item) => item.dentalGroupId === dentalGroupId);
}

async function collectAppointmentDocs(filters) {
  const byId = new Map();
  for (const { field, value } of filters) {
    if (value == null || value === "") continue;
    const snap = await getDocs(
      query(collection(db, "appointments"), where(field, "==", value))
    );
    snap.forEach((item) => byId.set(item.id, item));
  }
  return [...byId.values()];
}

function clearSlotsForPeople(slots, personIds) {
  return (slots || []).map((slot) => {
    if (slot.delegateId && personIds.has(slot.delegateId)) {
      return {
        ...slot,
        delegateId: null,
        delegateName: null,
        dentalGroupId: null,
      };
    }
    return slot;
  });
}

async function adjustSpeakerMeetings(batch, personId, amount) {
  if (!personId) return;
  const delegateRef = doc(db, "delegates", personId);
  const delegateDoc = await getDoc(delegateRef);
  if (delegateDoc.exists()) {
    batch.update(delegateRef, { totalMeetings: increment(amount) });
    return;
  }
  const speakerRef = doc(db, "speakers", personId);
  const speakerDoc = await getDoc(speakerRef);
  if (speakerDoc.exists()) {
    batch.update(speakerRef, { totalMeetings: increment(amount) });
  }
}

// SECTION 1 — EVENTS

export async function getActiveEvent() {
  try {
    const q = query(collection(db, "events"), where("isActive", "==", true));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return null;
    }
    return mapDoc(snapshot.docs[0]);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToActiveEvent(callback) {
  try {
    const q = query(collection(db, "events"), where("isActive", "==", true));
    return onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) {
          callback(null);
        } else {
          callback(mapDoc(snapshot.docs[0]));
        }
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function verifyAdminPIN(eventId, pin) {
  try {
    const eventDoc = await getDoc(doc(db, "events", eventId));
    if (!eventDoc.exists()) {
      return false;
    }
    const data = eventDoc.data();
    const storedPin = data.adminPIN || data.adminPin;
    return String(storedPin) === String(pin);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateEvent(eventId, data) {
  try {
    await updateDoc(doc(db, "events", eventId), data);
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 2 — DELEGATES

export async function getDelegates(eventId) {
  try {
    const q = query(
      collection(db, "delegates"),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToDelegates(eventId, callback) {
  try {
    const q = query(
      collection(db, "delegates"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map(mapDoc)
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        callback(items);
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function addDelegate(data) {
  try {
    const docRef = await addDoc(collection(db, "delegates"), {
      ...data,
      totalMeetings: 0,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateDelegate(delegateId, data) {
  try {
    await updateDoc(doc(db, "delegates", delegateId), data);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteDelegate(delegateId) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "delegates", delegateId));

    const groupsQuery = query(
      collection(db, "dentalGroups"),
      where("memberIds", "array-contains", delegateId)
    );
    const groupsSnap = await getDocs(groupsQuery);
    groupsSnap.forEach((groupDoc) => {
      batch.update(groupDoc.ref, { memberIds: arrayRemove(delegateId) });
    });

    const appointmentDocs = await collectAppointmentDocs([
      { field: "personId", value: delegateId },
      { field: "delegateId", value: delegateId },
    ]);
    const supplierIds = new Set();
    appointmentDocs.forEach((item) => {
      batch.delete(item.ref);
      const supplierId = item.data().supplierId;
      if (supplierId) supplierIds.add(supplierId);
    });

    const personIds = new Set([delegateId]);
    for (const supplierId of supplierIds) {
      const supplierRef = doc(db, "suppliers", supplierId);
      const supplierSnap = await getDoc(supplierRef);
      if (!supplierSnap.exists()) continue;
      batch.update(supplierRef, {
        slots: clearSlotsForPeople(supplierSnap.data().slots, personIds),
      });
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 3 — SUPPLIERS

export async function getSuppliers(eventId) {
  try {
    const q = query(
      collection(db, "suppliers"),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToSuppliers(eventId, callback) {
  try {
    const q = query(
      collection(db, "suppliers"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map(mapDoc)
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        callback(items);
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function addSupplier(data, meetingSlots) {
  try {
    const source =
      Array.isArray(meetingSlots) && meetingSlots.length > 0
        ? meetingSlots
        : MEETING_SLOTS;
    const slots = MEETING_SLOTS.map((canonical, index) => {
      const raw =
        source.find(
          (slot) =>
            toSlotNumber(slot.slotNumber, slot.slotTime, source) ===
            canonical.slotNumber
        ) || source[index] || {};
      return {
        slotNumber: canonical.slotNumber,
        slotTime: raw.slotTime || canonical.slotTime,
        delegateId: null,
        delegateName: null,
      };
    });
    const docRef = await addDoc(collection(db, "suppliers"), {
      ...data,
      slots,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateSupplier(supplierId, data) {
  try {
    await updateDoc(doc(db, "suppliers", supplierId), data);
    if (data.name) {
      const appointmentDocs = await collectAppointmentDocs([
        { field: "supplierId", value: supplierId },
      ]);
      if (appointmentDocs.length > 0) {
        const batch = writeBatch(db);
        appointmentDocs.forEach((item) => {
          batch.update(item.ref, { supplierName: data.name });
        });
        await batch.commit();
      }
    }
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteSupplier(supplierId) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "suppliers", supplierId));

    const appointmentDocs = await collectAppointmentDocs([
      { field: "supplierId", value: supplierId },
    ]);
    appointmentDocs.forEach((item) => batch.delete(item.ref));

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

function emptyHeadlineSlots() {
  return MEETING_SLOTS.map((slot) => ({
    slotNumber: slot.slotNumber,
    slotTime: slot.slotTime,
    delegateId: null,
    delegateName: null,
  }));
}

export async function ensureHeadlinePartner(eventId, extras = {}) {
  if (!eventId) return null;

  const ref = doc(db, "suppliers", "headline-" + eventId);
  const snap = await getDoc(ref);
  const description = extras.description || "";

  if (snap.exists()) {
    const data = snap.data() || {};
    const patch = {};
    if (data.isHeadlinePartner !== true) patch.isHeadlinePartner = true;
    if (!Array.isArray(data.slots) || data.slots.length === 0) {
      patch.slots = emptyHeadlineSlots();
    }
    if (!data.description && description) patch.description = description;
    if (Object.keys(patch).length > 0) {
      await updateDoc(ref, patch);
    }
    return { id: snap.id, ...data, ...patch };
  }

  const payload = {
    name: "DayDream",
    category: "Headline Partner",
    description,
    logo: "",
    isHeadlinePartner: true,
    eventId,
    slots: emptyHeadlineSlots(),
    createdAt: serverTimestamp(),
  };
  await setDoc(ref, payload);
  return { id: ref.id, ...payload };
}

// SECTION 4 — APPOINTMENTS

export async function getAppointments(eventId) {
  try {
    const q = query(
      collection(db, "appointments"),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToAppointments(eventId, callback) {
  try {
    const q = query(
      collection(db, "appointments"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        callback(snapshot.docs.map(mapDoc));
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function createAppointment(data) {
  try {
    const personId = data.personId || data.delegateId;
    const personName = data.personName || data.delegateName;
    const personType = data.personType || "delegate";
    const personOrganisation = data.personOrganisation || "";
    const delegateId = data.delegateId || personId;
    const delegateName = data.delegateName || personName;
    const slotNumber =
      toSlotNumber(data.slotNumber, data.slotTime) ?? data.slotNumber;
    const slotTime = data.slotTime;

    const conflictQuery = query(
      collection(db, "appointments"),
      where("eventId", "==", data.eventId),
      where("personId", "==", personId),
      where("slotNumber", "==", slotNumber)
    );
    const conflictSnapshot = await getDocs(conflictQuery);

    if (!conflictSnapshot.empty) {
      throw new Error(
        "CONFLICT: " + personName + " already has a meeting at " + slotTime
      );
    }

    const batch = writeBatch(db);

    const appointmentRef = doc(collection(db, "appointments"));
    batch.set(appointmentRef, {
      ...data,
      personId,
      personName,
      personType,
      personOrganisation,
      delegateId,
      delegateName,
      slotNumber,
      slotTime,
      createdAt: serverTimestamp(),
    });

    if (personType === "delegate") {
      const delegateRef = doc(db, "delegates", personId);
      batch.update(delegateRef, { totalMeetings: increment(1) });
    }
    if (personType === "speaker") {
      await adjustSpeakerMeetings(batch, personId, 1);
    }

    if (!data.isBreak && data.supplierId) {
      const others = await getSupplierSlotMeetings({
        eventId: data.eventId,
        supplierId: data.supplierId,
        slotNumber,
        slotTime,
      });
      if (
        others.length > 0 &&
        !sameGroupBookings(others, data.dentalGroupId)
      ) {
        throw new Error(
          "CONFLICT: This partner is already booked at " + slotTime
        );
      }

      const supplierRef = doc(db, "suppliers", data.supplierId);
      const supplierDoc = await getDoc(supplierRef);
      if (!supplierDoc.exists()) {
        throw new Error("Supplier not found");
      }
      const currentSlots = supplierDoc.data().slots || [];
      const updatedSlots = mapSupplierSlots(
        currentSlots,
        slotNumber,
        slotTime,
        {
          delegateId,
          delegateName,
        }
      );
      batch.update(supplierRef, { slots: updatedSlots });
    }

    await batch.commit();
    return appointmentRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteAppointment(appointment) {
  try {
    const batch = writeBatch(db);

    const appointmentRef = doc(db, "appointments", appointment.id);
    batch.delete(appointmentRef);

    const personId = appointment.personId || appointment.delegateId;
    const personType =
      appointment.personType ||
      (appointment.delegateId || appointment.personId ? "delegate" : null);

    if (personType === "delegate" && personId) {
      const delegateRef = doc(db, "delegates", personId);
      const delegateDoc = await getDoc(delegateRef);
      if (delegateDoc.exists()) {
        batch.update(delegateRef, { totalMeetings: increment(-1) });
      }
    } else if (personType === "speaker" && personId) {
      await adjustSpeakerMeetings(batch, personId, -1);
    }

    if (appointment.supplierId) {
      const others = await getSupplierSlotMeetings({
        eventId: appointment.eventId,
        supplierId: appointment.supplierId,
        slotNumber: appointment.slotNumber,
        slotTime: appointment.slotTime,
        exceptId: appointment.id,
      });
      const supplierRef = doc(db, "suppliers", appointment.supplierId);
      const supplierDoc = await getDoc(supplierRef);
      if (supplierDoc.exists()) {
        const currentSlots = supplierDoc.data().slots || [];
        const remaining = others[0];
        const updatedSlots = mapSupplierSlots(
          currentSlots,
          appointment.slotNumber,
          appointment.slotTime,
          remaining
            ? {
                delegateId: remaining.personId || remaining.delegateId,
                delegateName:
                  remaining.personName || remaining.delegateName,
              }
            : {
                delegateId: null,
                delegateName: null,
                dentalGroupId: null,
              }
        );
        batch.update(supplierRef, { slots: updatedSlots });
      }
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateAppointment(appointment, data) {
  try {
    const personId = data.personId || data.delegateId;
    const personName = data.personName || data.delegateName;
    const personType = data.personType || "delegate";
    const personOrganisation = data.personOrganisation || "";
    const delegateId = data.delegateId || personId;
    const delegateName = data.delegateName || personName;
    const slotNumber =
      toSlotNumber(data.slotNumber, data.slotTime) ?? data.slotNumber;
    const slotTime = data.slotTime;

    const conflictQuery = query(
      collection(db, "appointments"),
      where("eventId", "==", data.eventId),
      where("personId", "==", personId),
      where("slotNumber", "==", slotNumber)
    );
    const conflictSnapshot = await getDocs(conflictQuery);
    const otherConflict = conflictSnapshot.docs.find(
      (d) => d.id !== appointment.id
    );
    if (otherConflict) {
      throw new Error(
        "CONFLICT: " + personName + " already has a meeting at " + slotTime
      );
    }

    // Also check legacy delegateId field conflicts
    const legacyConflictQuery = query(
      collection(db, "appointments"),
      where("eventId", "==", data.eventId),
      where("delegateId", "==", personId),
      where("slotNumber", "==", slotNumber)
    );
    const legacyConflictSnapshot = await getDocs(legacyConflictQuery);
    const otherLegacyConflict = legacyConflictSnapshot.docs.find(
      (d) => d.id !== appointment.id
    );
    if (otherLegacyConflict) {
      throw new Error(
        "CONFLICT: " + personName + " already has a meeting at " + slotTime
      );
    }

    const batch = writeBatch(db);
    const appointmentRef = doc(db, "appointments", appointment.id);

    batch.update(appointmentRef, {
      personId,
      personName,
      personType,
      personOrganisation,
      delegateId,
      delegateName,
      supplierId: data.supplierId || null,
      supplierName: data.supplierName || "",
      eventId: data.eventId,
      slotNumber,
      slotTime,
      isBreak: !!data.isBreak,
      dentalGroupId: data.dentalGroupId || appointment.dentalGroupId || null,
      dentalGroupName:
        data.dentalGroupName || appointment.dentalGroupName || "",
    });

    const oldPersonId = appointment.personId || appointment.delegateId;
    const oldPersonType =
      appointment.personType ||
      (appointment.delegateId || appointment.personId ? "delegate" : null);
    const personChanged =
      oldPersonId !== personId || oldPersonType !== personType;

    if (personChanged) {
      if (oldPersonType === "delegate" && oldPersonId) {
        const oldDelegateRef = doc(db, "delegates", oldPersonId);
        const oldDelegateDoc = await getDoc(oldDelegateRef);
        if (oldDelegateDoc.exists()) {
          batch.update(oldDelegateRef, { totalMeetings: increment(-1) });
        }
      } else if (oldPersonType === "speaker" && oldPersonId) {
        await adjustSpeakerMeetings(batch, oldPersonId, -1);
      }

      if (personType === "delegate" && personId) {
        const newDelegateRef = doc(db, "delegates", personId);
        const newDelegateDoc = await getDoc(newDelegateRef);
        if (newDelegateDoc.exists()) {
          batch.update(newDelegateRef, { totalMeetings: increment(1) });
        }
      } else if (personType === "speaker" && personId) {
        await adjustSpeakerMeetings(batch, personId, 1);
      }
    }

    const oldSupplierId = appointment.supplierId;
    const oldSlotNumber = appointment.slotNumber;
    const supplierOrSlotChanged =
      oldSupplierId !== data.supplierId ||
      !sameSlot(
        oldSlotNumber,
        appointment.slotTime,
        slotNumber,
        slotTime
      );

    if (supplierOrSlotChanged) {
      if (oldSupplierId) {
        const oldOthers = await getSupplierSlotMeetings({
          eventId: data.eventId || appointment.eventId,
          supplierId: oldSupplierId,
          slotNumber: oldSlotNumber,
          slotTime: appointment.slotTime,
          exceptId: appointment.id,
        });
        const oldSupplierRef = doc(db, "suppliers", oldSupplierId);
        const oldSupplierDoc = await getDoc(oldSupplierRef);
        if (oldSupplierDoc.exists()) {
          const oldSlots = oldSupplierDoc.data().slots || [];
          const remaining = oldOthers[0];
          const clearedSlots = mapSupplierSlots(
            oldSlots,
            oldSlotNumber,
            appointment.slotTime,
            remaining
              ? {
                  delegateId: remaining.personId || remaining.delegateId,
                  delegateName:
                    remaining.personName || remaining.delegateName,
                }
              : { delegateId: null, delegateName: null, dentalGroupId: null }
          );
          batch.update(oldSupplierRef, { slots: clearedSlots });
        }
      }

      if (data.supplierId) {
        const newSupplierRef = doc(db, "suppliers", data.supplierId);
        const newSupplierDoc = await getDoc(newSupplierRef);
        if (newSupplierDoc.exists()) {
          const newSlots = newSupplierDoc.data().slots || [];
          const filledSlots = mapSupplierSlots(
            newSlots,
            slotNumber,
            slotTime,
            { delegateId, delegateName }
          );
          batch.update(newSupplierRef, { slots: filledSlots });
        }
      }
    } else if (personChanged && data.supplierId) {
      const supplierRef = doc(db, "suppliers", data.supplierId);
      const supplierDoc = await getDoc(supplierRef);
      if (supplierDoc.exists()) {
        const currentSlots = supplierDoc.data().slots || [];
        const updatedSlots = mapSupplierSlots(
          currentSlots,
          slotNumber,
          slotTime,
          { delegateId, delegateName }
        );
        batch.update(supplierRef, { slots: updatedSlots });
      }
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getDelegateAppointments(delegateId, eventId) {
  try {
    const q = query(
      collection(db, "appointments"),
      where("delegateId", "==", delegateId),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getSupplierAppointments(supplierId, eventId) {
  try {
    const q = query(
      collection(db, "appointments"),
      where("supplierId", "==", supplierId),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 5 — SPEAKERS

export async function getSpeakers(eventId) {
  try {
    const q = query(
      collection(db, "speakers"),
      where("eventId", "==", eventId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToSpeakers(eventId, callback) {
  try {
    const q = query(
      collection(db, "speakers"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        callback(snapshot.docs.map(mapDoc));
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function addSpeaker(data) {
  try {
    const docRef = await addDoc(collection(db, "speakers"), {
      ...data,
      totalMeetings: 0,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateSpeaker(speakerId, data) {
  try {
    await updateDoc(doc(db, "speakers", speakerId), data);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteSpeaker(speakerId) {
  try {
    await deleteDoc(doc(db, "speakers", speakerId));
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 6 — PANELS (legacy)

export async function getPanels(eventId) {
  try {
    const q = query(
      collection(db, "panels"),
      where("eventId", "==", eventId),
      orderBy("createdAt")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(mapDoc);
  } catch (error) {
    throw new Error(error.message);
  }
}

export function listenToPanels(eventId, callback) {
  try {
    const q = query(
      collection(db, "panels"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        callback(snapshot.docs.map(mapDoc));
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function addPanel(data) {
  try {
    const docRef = await addDoc(collection(db, "panels"), {
      ...data,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updatePanel(panelId, data) {
  try {
    await updateDoc(doc(db, "panels", panelId), data);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deletePanel(panelId) {
  try {
    await deleteDoc(doc(db, "panels", panelId));
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 6B — DENTAL GROUPS

export function listenToDentalGroups(eventId, callback) {
  try {
    const q = query(
      collection(db, "dentalGroups"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map(mapDoc)
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        callback(items);
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function saveDentalGroupWithMembers({
  groupId,
  groupData,
  members,
  previousMemberIds = [],
}) {
  try {
    const batch = writeBatch(db);
    let dentalGroupId = groupId;
    let groupRef;

    if (groupId) {
      groupRef = doc(db, "dentalGroups", groupId);
      batch.update(groupRef, {
        name: groupData.name,
        logo: groupData.logo || "",
        practicesCount: groupData.practicesCount || "",
      });
    } else {
      groupRef = doc(collection(db, "dentalGroups"));
      dentalGroupId = groupRef.id;
      batch.set(groupRef, {
        name: groupData.name,
        logo: groupData.logo || "",
        practicesCount: groupData.practicesCount || "",
        eventId: groupData.eventId,
        memberIds: [],
        createdAt: serverTimestamp(),
      });
    }

    const memberIds = [];
    const idsToCheck = [
      ...members.map((m) => m.delegateId).filter(Boolean),
      ...previousMemberIds.filter(Boolean),
    ];
    const existingDelegateIds = new Set();
    await Promise.all(
      [...new Set(idsToCheck)].map(async (id) => {
        const snap = await getDoc(doc(db, "delegates", id));
        if (snap.exists()) existingDelegateIds.add(id);
      })
    );

    for (const member of members) {
      const name = (member.name || "").trim();
      if (!name) continue;

      const payload = {
        name,
        jobTitle: (member.jobTitle || "").trim(),
        photo: member.photo || "",
        organisation: groupData.name,
        dentalGroupId,
        phone: "",
        eventId: groupData.eventId,
        isSpeaker: member.isSpeaker === true || member.isSpeaker === "true",
      };

      if (member.delegateId && existingDelegateIds.has(member.delegateId)) {
        const delegateRef = doc(db, "delegates", member.delegateId);
        batch.update(delegateRef, payload);
        memberIds.push(member.delegateId);
      } else if (member.delegateId) {
        const delegateRef = doc(db, "delegates", member.delegateId);
        batch.set(delegateRef, {
          ...payload,
          totalMeetings: 0,
          createdAt: serverTimestamp(),
        });
        memberIds.push(member.delegateId);
      } else {
        const delegateRef = doc(collection(db, "delegates"));
        batch.set(delegateRef, {
          ...payload,
          totalMeetings: 0,
          createdAt: serverTimestamp(),
        });
        memberIds.push(delegateRef.id);
      }
    }

    const removedIds = previousMemberIds.filter(
      (id) => id && !memberIds.includes(id)
    );
    for (const removedId of removedIds) {
      if (!existingDelegateIds.has(removedId)) continue;
      const delegateRef = doc(db, "delegates", removedId);
      batch.update(delegateRef, {
        dentalGroupId: null,
        organisation: "",
      });
    }

    batch.update(groupRef, { memberIds });

    const groupAppointments = await collectAppointmentDocs([
      { field: "dentalGroupId", value: dentalGroupId },
    ]);
    groupAppointments.forEach((item) => {
      batch.update(item.ref, {
        dentalGroupName: groupData.name,
        personOrganisation: groupData.name,
      });
    });

    await batch.commit();
    return dentalGroupId;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteDentalGroup(groupId, memberIds = []) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "dentalGroups", groupId));

    const ids = new Set(memberIds.filter(Boolean));
    const linkedSnap = await getDocs(
      query(collection(db, "delegates"), where("dentalGroupId", "==", groupId))
    );
    linkedSnap.forEach((delegateDoc) => ids.add(delegateDoc.id));

    for (const memberId of ids) {
      batch.delete(doc(db, "delegates", memberId));
    }

    const appointmentFilters = [{ field: "dentalGroupId", value: groupId }];
    for (const memberId of ids) {
      appointmentFilters.push({ field: "personId", value: memberId });
      appointmentFilters.push({ field: "delegateId", value: memberId });
    }
    const appointmentDocs = await collectAppointmentDocs(appointmentFilters);
    const supplierIds = new Set();
    appointmentDocs.forEach((item) => {
      batch.delete(item.ref);
      const supplierId = item.data().supplierId;
      if (supplierId) supplierIds.add(supplierId);
    });

    for (const supplierId of supplierIds) {
      const supplierRef = doc(db, "suppliers", supplierId);
      const supplierSnap = await getDoc(supplierRef);
      if (!supplierSnap.exists()) continue;
      batch.update(supplierRef, {
        slots: clearSlotsForPeople(supplierSnap.data().slots, ids),
      });
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function assignDentalGroupSlot({
  eventId,
  dentalGroupId,
  dentalGroupName,
  members,
  slotNumber,
  slotTime,
  isBreak,
  supplierId,
  supplierName,
}) {
  try {
    if (!members || members.length === 0) {
      throw new Error("This dental group has no delegates yet");
    }

    const batch = writeBatch(db);
    const canonicalSlotNumber =
      toSlotNumber(slotNumber, slotTime) ?? slotNumber;

    for (const member of members) {
      const personId = member.id;
      const conflictQuery = query(
        collection(db, "appointments"),
        where("eventId", "==", eventId),
        where("personId", "==", personId),
        where("slotNumber", "==", canonicalSlotNumber)
      );
      const conflictSnapshot = await getDocs(conflictQuery);
      if (!conflictSnapshot.empty) {
        throw new Error(
          "CONFLICT: " +
            (member.name || "A delegate") +
            " already has a booking at " +
            slotTime
        );
      }
    }

    if (!isBreak && supplierId) {
      const supplierRef = doc(db, "suppliers", supplierId);
      const supplierDoc = await getDoc(supplierRef);
      if (!supplierDoc.exists()) {
        throw new Error("Supplier not found");
      }
      const currentSlots = supplierDoc.data().slots || [];
      const target = findSupplierSlot(
        currentSlots,
        canonicalSlotNumber,
        slotTime
      );
      if (target && target.delegateId !== null) {
        throw new Error("This partner is already booked at this time slot");
      }
      const updatedSlots = mapSupplierSlots(
        currentSlots,
        canonicalSlotNumber,
        slotTime,
        {
          delegateId: members[0].id,
          delegateName: dentalGroupName || members[0].name,
          dentalGroupId,
        }
      );
      batch.update(supplierRef, { slots: updatedSlots });
    }

    for (const member of members) {
      const appointmentRef = doc(collection(db, "appointments"));
      batch.set(appointmentRef, {
        personId: member.id,
        personName: member.name,
        personType: "delegate",
        personOrganisation: dentalGroupName || member.organisation || "",
        delegateId: member.id,
        delegateName: member.name,
        supplierId: isBreak ? null : supplierId,
        supplierName: isBreak ? "Break" : supplierName,
        eventId,
        slotNumber: canonicalSlotNumber,
        slotTime,
        isBreak: !!isBreak,
        dentalGroupId,
        dentalGroupName: dentalGroupName || "",
        createdAt: serverTimestamp(),
      });

      const delegateRef = doc(db, "delegates", member.id);
      batch.update(delegateRef, { totalMeetings: increment(1) });
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function clearDentalGroupSlot({
  dentalGroupId,
  slotNumber,
  appointments,
}) {
  try {
    const matching = (appointments || []).filter(
      (a) =>
        a.dentalGroupId === dentalGroupId &&
        sameSlot(a.slotNumber, a.slotTime, slotNumber, a.slotTime)
    );

    if (matching.length === 0) {
      return;
    }

    const personIds = [
      ...new Set(
        matching
          .map((a) => a.personId || a.delegateId)
          .filter(Boolean)
      ),
    ];
    const supplierId = matching.find((a) => a.supplierId)?.supplierId || null;

    const batch = writeBatch(db);

    for (const appointment of matching) {
      batch.delete(doc(db, "appointments", appointment.id));
    }

    for (const personId of personIds) {
      const delegateRef = doc(db, "delegates", personId);
      const delegateDoc = await getDoc(delegateRef);
      if (delegateDoc.exists()) {
        batch.update(delegateRef, { totalMeetings: increment(-1) });
      }
    }

    if (supplierId) {
      const supplierRef = doc(db, "suppliers", supplierId);
      const supplierDoc = await getDoc(supplierRef);
      if (supplierDoc.exists()) {
        const currentSlots = supplierDoc.data().slots || [];
        const sample = matching[0];
        const updatedSlots = mapSupplierSlots(
          currentSlots,
          slotNumber,
          sample?.slotTime,
          {
            delegateId: null,
            delegateName: null,
            dentalGroupId: null,
          }
        );
        batch.update(supplierRef, { slots: updatedSlots });
      }
    }

    await batch.commit();
  } catch (error) {
    throw new Error(error.message);
  }
}

// SECTION 7 — AGENDA

export function listenToAgenda(eventId, callback) {
  try {
    const q = query(
      collection(db, "agenda"),
      where("eventId", "==", eventId)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map(mapDoc)
          .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        callback(items);
      },
      (error) => {
        throw new Error(error.message);
      }
    );
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function addAgenda(data) {
  try {
    const docRef = await addDoc(collection(db, "agenda"), {
      ...data,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function updateAgenda(agendaId, data) {
  try {
    await updateDoc(doc(db, "agenda", agendaId), data);
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteAgenda(agendaId) {
  try {
    await deleteDoc(doc(db, "agenda", agendaId));
  } catch (error) {
    throw new Error(error.message);
  }
}
