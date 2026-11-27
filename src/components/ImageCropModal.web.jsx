import { useCallback, useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Cropper from "react-easy-crop";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { webModalBackdrop, webModalOverlay } from "../constants/webLayout";

export default function ImageCropModal({ visible, imageUri, onCancel, onConfirm }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const croppedPixelsRef = useRef(null);

  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    croppedPixelsRef.current = null;
  }, [imageUri, visible]);

  const onCropComplete = useCallback((_area, croppedAreaPixels) => {
    croppedPixelsRef.current = croppedAreaPixels;
  }, []);

  function handleConfirm() {
    onConfirm(croppedPixelsRef.current);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      style={webModalOverlay}
    >
      <Pressable style={[styles.backdrop, webModalBackdrop]} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Text style={styles.title}>Crop image</Text>
          <Text style={styles.subtitle}>Drag and zoom, then use this photo</Text>

          <View style={styles.cropBox}>
            {imageUri ? (
              <Cropper
                image={imageUri}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.useBtn}
            onPress={handleConfirm}
            activeOpacity={0.85}
          >
            <Text style={styles.useText}>Use photo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={onCancel}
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
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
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
    marginBottom: 12,
  },
  cropBox: {
    position: "relative",
    width: "100%",
    height: 280,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: colors.navy,
  },
  useBtn: {
    backgroundColor: colors.gold,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  useText: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.surface,
  },
  cancelBtn: {
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelText: {
    fontSize: typography.md,
    color: colors.textMuted,
    fontWeight: typography.semibold,
  },
});
