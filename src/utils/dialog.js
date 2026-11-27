import { Alert, Platform } from "react-native";

export function showAlert(title, message) {
  if (Platform.OS !== "web") {
    Alert.alert(title, message);
    return;
  }
  window.alert(title + (message ? "\n\n" + message : ""));
}

export function showConfirm(title, message, confirmText, onConfirm) {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: confirmText, style: "destructive", onPress: onConfirm },
    ]);
    return;
  }
  if (window.confirm(title + "\n\n" + message)) onConfirm();
}
