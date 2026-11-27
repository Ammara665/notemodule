import { Platform } from "react-native";

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

function getUploadUrl() {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary is not configured. Set EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET in your .env file."
    );
  }
  return "https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/image/upload";
}

async function appendFile(formData, uri) {
  const filename = uri.split("/").pop() || "upload.jpg";
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? "image/" + match[1].toLowerCase() : "image/jpeg";

  if (Platform.OS === "web") {
    const response = await fetch(uri);
    const blob = await response.blob();
    formData.append("file", blob, filename);
    return;
  }

  formData.append("file", {
    uri,
    name: filename,
    type,
  });
}

/**
 * Uploads a local image URI to Cloudinary via unsigned multipart upload.
 * Returns the secure_url string. Does not write to Firestore.
 */
export async function uploadImageToCloudinary(uri, folder) {
  if (!uri) {
    throw new Error("No image selected.");
  }

  const uploadUrl = getUploadUrl();
  const formData = new FormData();

  await appendFile(formData, uri);
  formData.append("upload_preset", UPLOAD_PRESET);

  if (folder) {
    formData.append("folder", folder);
  }

  let response;
  try {
    response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });
  } catch (error) {
    throw new Error(
      "Could not reach Cloudinary. Check your network connection and try again."
    );
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("Cloudinary returned an invalid response.");
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      "Cloudinary upload failed (" + response.status + ").";
    throw new Error(message);
  }

  if (!data?.secure_url) {
    throw new Error("Cloudinary upload succeeded but no secure URL was returned.");
  }

  return data.secure_url;
}
