import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

export default function ImageSourceModal({
  visible,
  onClose,
  onGallery,
  onCamera,
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16) + 12;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      style={webModalOverlay}
    >
      <Pressable style={[styles.backdrop, webModalBackdrop]} onPress={onClose}>
        <Pressable
          style={[styles.card, { paddingBottom: bottomPad }]}
          onPress={() => {}}
        >
          <View style={styles.handleBar} />
          <Text style={styles.title}>Upload Image</Text>
          <Text style={styles.subtitle}>Choose how you want to add a photo</Text>

          <TouchableOpacity
            style={styles.button}
            onPress={onGallery}
            activeOpacity={0.85}
          >
            <Ionicons name="images-outline" size={20} color={colors.surface} />
            <Text style={styles.buttonText}>Choose from Gallery</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            onPress={onCamera}
            activeOpacity={0.85}
          >
            <Ionicons name="camera-outline" size={20} color={colors.surface} />
            <Text style={styles.buttonText}>Take a Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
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
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  handleBar: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 16,
  },
  title: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.sm,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
  },
  button: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  buttonText: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.surface,
  },
  cancelBtn: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  cancelText: {
    fontSize: typography.md,
    color: colors.textMuted,
    fontWeight: typography.semibold,
    textAlign: "center",
  },
});
