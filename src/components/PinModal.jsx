import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Vibration,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { verifyAdminPIN } from "../firebase/firestoreService";
import useAppStore from "../store/useAppStore";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

const rows = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "⌫"],
];

export default function PinModal({ visible, onClose, onSuccess, tabName }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const activeEvent = useAppStore((state) => state.activeEvent);

  function handleDigit(digit) {
    if (digit === "⌫") {
      setPin((prev) => prev.slice(0, -1));
      setError("");
    } else if (digit === "") {
      return;
    } else if (pin.length < 4) {
      setPin((prev) => prev + digit);
      setError("");
    }
  }

  async function handleVerify() {
    if (loading) return;
    setLoading(true);
    console.log("activeEvent:", activeEvent);
    console.log("activeEvent.id:", activeEvent?.id);
    console.log("pin entered:", pin);
    try {
      if (!activeEvent) {
        setError("No active event found");
        setPin("");
        setLoading(false);
        return;
      }

      const isValid = await verifyAdminPIN(activeEvent.id, pin);

      if (isValid) {
        setPin("");
        setError("");
        setLoading(false);
        onSuccess();
        onClose();
      } else {
        Vibration.vibrate(400);
        setError("Incorrect PIN. Try again.");
        setPin("");
        setLoading(false);
      }
    } catch (e) {
      setError("Something went wrong. Try again.");
      setPin("");
      setLoading(false);
    }
  }

  useEffect(() => {
    if (pin.length === 4) {
      handleVerify();
    }
  }, [pin]);

  function handleClose() {
    setPin("");
    setError("");
    setLoading(false);
    onClose();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      style={webModalOverlay}
    >
      <Pressable style={[styles.backdrop, webModalBackdrop]} onPress={handleClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Ionicons
            name="lock-closed"
            size={32}
            color={colors.gold}
            style={styles.lockIcon}
          />

          <Text style={styles.title}>Admin Access</Text>
          <Text style={styles.subtitle}>
            {"Enter PIN to unlock " + tabName + " editing"}
          </Text>

          <View style={styles.dotsRow}>
            {[0, 1, 2, 3].map((index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  pin.length > index ? styles.dotFilled : styles.dotEmpty,
                ]}
              />
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.pad}>
            {rows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.padRow}>
                {row.map((digit, digitIndex) => {
                  if (digit === "") {
                    return (
                      <View
                        key={"empty-" + digitIndex}
                        style={styles.digitPlaceholder}
                      />
                    );
                  }

                  return (
                    <TouchableOpacity
                      key={digit}
                      style={[
                        styles.digitButton,
                        digit === "⌫" && styles.backspaceButton,
                      ]}
                      onPress={() => handleDigit(digit)}
                      activeOpacity={0.7}
                      disabled={loading}
                    >
                      {digit === "⌫" ? (
                        <Ionicons
                          name="backspace-outline"
                          size={22}
                          color={colors.textSecondary}
                        />
                      ) : (
                        <Text style={styles.digitText}>{digit}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

          {loading ? (
            <ActivityIndicator
              size="small"
              color={colors.gold}
              style={styles.loader}
            />
          ) : null}

          <TouchableOpacity onPress={handleClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 28,
    width: 320,
    alignItems: "center",
  },
  lockIcon: {
    marginBottom: 12,
  },
  title: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dotFilled: {
    backgroundColor: colors.gold,
  },
  dotEmpty: {
    backgroundColor: colors.border,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  errorText: {
    fontSize: typography.xs,
    color: colors.danger,
    marginBottom: 12,
    textAlign: "center",
  },
  pad: {
    alignItems: "center",
  },
  padRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  digitPlaceholder: {
    width: 72,
    height: 72,
  },
  digitButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  backspaceButton: {
    backgroundColor: colors.surfaceWarm,
  },
  digitText: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  loader: {
    marginTop: 8,
  },
  cancelButton: {
    marginTop: 16,
  },
  cancelText: {
    fontSize: typography.sm,
    color: colors.textMuted,
  },
});
