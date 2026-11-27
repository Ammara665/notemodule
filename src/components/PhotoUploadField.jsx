import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { Ionicons } from "@expo/vector-icons";
import ImageSourceModal from "./ImageSourceModal";
import ImageCropModal from "./ImageCropModal";
import { uploadImageToCloudinary } from "../services/cloudinaryService";
import { colors } from "../constants/colors";
import { typography } from "../constants/typography";
import { showAlert } from "../utils/dialog";

const MAX_DIMENSION = 1280;
const JPEG_QUALITY = 0.7;

export default function PhotoUploadField({
  label = "Photo",
  value,
  onChange,
  folder = "images",
  disabled = false,
  allowsEditing = true,
}) {
  const [sourceModalVisible, setSourceModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cropAsset, setCropAsset] = useState(null);

  async function requestGalleryPermission() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showAlert(
        "Permission needed",
        "Please allow photo library access to upload images."
      );
      return false;
    }
    return true;
  }

  async function requestCameraPermission() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      showAlert(
        "Permission needed",
        "Please allow camera access to take photos."
      );
      return false;
    }
    return true;
  }

  async function prepareImageForUpload(asset) {
    if (!asset?.uri) {
      throw new Error("No image selected.");
    }

    const width = asset.width || 0;
    const height = asset.height || 0;
    const actions = [];

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      if (width >= height) {
        actions.push({ resize: { width: MAX_DIMENSION } });
      } else {
        actions.push({ resize: { height: MAX_DIMENSION } });
      }
    }

    const result = await ImageManipulator.manipulateAsync(asset.uri, actions, {
      compress: JPEG_QUALITY,
      format: ImageManipulator.SaveFormat.JPEG,
    });

    return result.uri;
  }

  function clampCrop(pixels, imgW, imgH) {
    let originX = Math.max(0, Math.round(pixels.x));
    let originY = Math.max(0, Math.round(pixels.y));
    let width = Math.max(1, Math.round(pixels.width));
    let height = Math.max(1, Math.round(pixels.height));
    if (originX + width > imgW) width = Math.max(1, imgW - originX);
    if (originY + height > imgH) height = Math.max(1, imgH - originY);
    return { originX, originY, width, height };
  }

  async function handlePickedAsset(asset) {
    if (!asset?.uri || uploading) return;

    setUploading(true);
    try {
      const preparedUri = await prepareImageForUpload(asset);
      const secureUrl = await uploadImageToCloudinary(preparedUri, folder);
      onChange(secureUrl);
    } catch (e) {
      showAlert("Upload failed", e.message || "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  function afterPicked(asset) {
    if (!asset?.uri) return;
    if (Platform.OS === "web") {
      setCropAsset(asset);
      return;
    }
    handlePickedAsset(asset);
  }

  async function handleCropConfirm(croppedAreaPixels) {
    const asset = cropAsset;
    setCropAsset(null);
    if (!asset?.uri) return;

    if (!croppedAreaPixels) {
      await handlePickedAsset(asset);
      return;
    }

    try {
      const imgW = asset.width || 0;
      const imgH = asset.height || 0;
      if (imgW > 0 && imgH > 0) {
        const crop = clampCrop(croppedAreaPixels, imgW, imgH);
        const result = await ImageManipulator.manipulateAsync(
          asset.uri,
          [{ crop }],
          { compress: 1, format: ImageManipulator.SaveFormat.JPEG }
        );
        await handlePickedAsset({
          ...asset,
          uri: result.uri,
          width: result.width,
          height: result.height,
        });
        return;
      }
    } catch (_) {
      // Fall back to the original photo so upload still works.
    }

    await handlePickedAsset(asset);
  }

  async function handleGallery() {
    if (uploading) return;
    setSourceModalVisible(false);
    const allowed = await requestGalleryPermission();
    if (!allowed) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: Platform.OS === "web" ? false : allowsEditing,
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      afterPicked(result.assets[0]);
    }
  }

  async function handleCamera() {
    if (uploading) return;
    setSourceModalVisible(false);
    const allowed = await requestCameraPermission();
    if (!allowed) return;

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: Platform.OS === "web" ? false : allowsEditing,
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      afterPicked(result.assets[0]);
    }
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      {value ? (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: value }}
            style={styles.preview}
            resizeMode="contain"
          />
          {!disabled && !uploading ? (
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() => onChange("")}
              activeOpacity={0.7}
            >
              <Ionicons name="close-circle" size={22} color={colors.danger} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <TouchableOpacity
        style={[
          styles.uploadBtn,
          (disabled || uploading) && styles.uploadBtnDisabled,
        ]}
        onPress={() => {
          if (!uploading && !disabled) setSourceModalVisible(true);
        }}
        activeOpacity={0.85}
        disabled={disabled || uploading}
      >
        {uploading ? (
          <>
            <ActivityIndicator size="small" color={colors.gold} />
            <Text style={styles.uploadText}>Uploading...</Text>
          </>
        ) : (
          <>
            <Ionicons
              name="cloud-upload-outline"
              size={18}
              color={colors.gold}
            />
            <Text style={styles.uploadText}>
              {value ? "Change Image" : "Upload Image"}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <ImageSourceModal
        visible={sourceModalVisible}
        onClose={() => {
          if (!uploading) setSourceModalVisible(false);
        }}
        onGallery={handleGallery}
        onCamera={handleCamera}
      />

      <ImageCropModal
        visible={!!cropAsset}
        imageUri={cropAsset?.uri}
        onCancel={() => setCropAsset(null)}
        onConfirm={handleCropConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  previewWrap: {
    alignSelf: "flex-start",
    marginBottom: 10,
    position: "relative",
  },
  preview: {
    width: 88,
    height: 88,
    borderRadius: 12,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  removeBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: colors.surface,
    borderRadius: 12,
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  uploadBtnDisabled: {
    opacity: 0.6,
  },
  uploadText: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.gold,
  },
});
