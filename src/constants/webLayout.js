import { Platform } from "react-native";

export const WEB_APP_MAX_WIDTH = 480;

export const webModalOverlay =
  Platform.OS === "web"
    ? {
        maxWidth: WEB_APP_MAX_WIDTH,
        width: "100%",
        marginLeft: "auto",
        marginRight: "auto",
        left: 0,
        right: 0,
      }
    : undefined;

export const webModalBackdrop =
  Platform.OS === "web"
    ? {
        maxWidth: WEB_APP_MAX_WIDTH,
        width: "100%",
        alignSelf: "center",
      }
    : {};
