export const MEETING_SLOTS = [
  { slotNumber: 1, slotTime: "10:20 - 10:40" },
  { slotNumber: 2, slotTime: "10:45 - 11:05" },
  { slotNumber: 3, slotTime: "11:55 - 12:15" },
  { slotNumber: 4, slotTime: "12:20 - 12:40" },
  { slotNumber: 5, slotTime: "14:20 - 14:40" },
  { slotNumber: 6, slotTime: "14:45 - 15:05" },
  { slotNumber: 7, slotTime: "15:55 - 16:15" },
  { slotNumber: 8, slotTime: "16:20 - 16:40" },
];

function normTime(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function isZeroIndexed(slots) {
  return (
    Array.isArray(slots) &&
    slots.some((slot) => Number(slot.slotNumber) === 0)
  );
}

/** Map any stored slot (0–7 or 1–8, or by time) to the on-screen meeting number 1–8. */
export function toSlotNumber(slotNumber, slotTime, slotsHint) {
  if (slotTime) {
    const byTime = MEETING_SLOTS.find(
      (slot) => normTime(slot.slotTime) === normTime(slotTime)
    );
    if (byTime) return byTime.slotNumber;
  }

  const n = Number(slotNumber);
  if (!Number.isFinite(n)) return null;

  if (isZeroIndexed(slotsHint) || n === 0) {
    return n + 1;
  }

  if (n >= 1 && n <= 8) return n;
  return null;
}

export function sameSlot(aNumber, aTime, bNumber, bTime, slotsHint) {
  const a = toSlotNumber(aNumber, aTime, slotsHint);
  const b = toSlotNumber(bNumber, bTime, slotsHint);
  return a !== null && a === b;
}

export function canonicalSlot(slot, slotsHint) {
  if (!slot) return null;
  const slotNumber = toSlotNumber(
    slot.slotNumber,
    slot.slotTime,
    slotsHint
  );
  const found = MEETING_SLOTS.find((item) => item.slotNumber === slotNumber);
  if (!found) return slot;
  return {
    ...slot,
    slotNumber: found.slotNumber,
    slotTime: found.slotTime,
  };
}

export function mapSupplierSlots(slots, slotNumber, slotTime, patch) {
  const target = toSlotNumber(slotNumber, slotTime, slots);
  return (slots || []).map((slot) =>
    toSlotNumber(slot.slotNumber, slot.slotTime, slots) === target
      ? { ...slot, ...patch }
      : slot
  );
}

export function findSupplierSlot(slots, slotNumber, slotTime) {
  const target = toSlotNumber(slotNumber, slotTime, slots);
  return (
    (slots || []).find(
      (slot) => toSlotNumber(slot.slotNumber, slot.slotTime, slots) === target
    ) || null
  );
}
