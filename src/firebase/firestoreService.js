import { db } from "./config";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  writeBatch,
  increment,
  serverTimestamp,
} from "firebase/firestore";

const mapDoc = (snap) => ({ id: snap.id, ...snap.data() });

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
    await deleteDoc(doc(db, "delegates", delegateId));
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

export async function addSupplier(data, meetingSlots) {
  try {
    const slots = meetingSlots.map((slot) => ({
      slotNumber: slot.slotNumber,
      slotTime: slot.slotTime,
      delegateId: null,
      delegateName: null,
    }));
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
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteSupplier(supplierId) {
  try {
    await deleteDoc(doc(db, "suppliers", supplierId));
  } catch (error) {
    throw new Error(error.message);
  }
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
    const conflictQuery = query(
      collection(db, "appointments"),
      where("eventId", "==", data.eventId),
      where("delegateId", "==", data.delegateId),
      where("slotNumber", "==", data.slotNumber)
    );
    const conflictSnapshot = await getDocs(conflictQuery);

    if (!conflictSnapshot.empty) {
      throw new Error(
        "CONFLICT:" +
          data.delegateName +
          " already has a meeting at " +
          data.slotTime
      );
    }

    const batch = writeBatch(db);

    const appointmentRef = doc(collection(db, "appointments"));
    batch.set(appointmentRef, {
      ...data,
      createdAt: serverTimestamp(),
    });

    const delegateRef = doc(db, "delegates", data.delegateId);
    batch.update(delegateRef, { totalMeetings: increment(1) });

    const supplierRef = doc(db, "suppliers", data.supplierId);
    const supplierDoc = await getDoc(supplierRef);
    if (!supplierDoc.exists()) {
      throw new Error("Supplier not found");
    }
    const currentSlots = supplierDoc.data().slots || [];
    const updatedSlots = currentSlots.map((slot) =>
      slot.slotNumber === data.slotNumber
        ? {
            ...slot,
            delegateId: data.delegateId,
            delegateName: data.delegateName,
          }
        : slot
    );
    batch.update(supplierRef, { slots: updatedSlots });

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

    const delegateRef = doc(db, "delegates", appointment.delegateId);
    batch.update(delegateRef, { totalMeetings: increment(-1) });

    const supplierRef = doc(db, "suppliers", appointment.supplierId);
    const supplierDoc = await getDoc(supplierRef);
    if (!supplierDoc.exists()) {
      throw new Error("Supplier not found");
    }
    const currentSlots = supplierDoc.data().slots || [];
    const updatedSlots = currentSlots.map((slot) =>
      slot.slotNumber === appointment.slotNumber
        ? {
            ...slot,
            delegateId: null,
            delegateName: null,
          }
        : slot
    );
    batch.update(supplierRef, { slots: updatedSlots });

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
