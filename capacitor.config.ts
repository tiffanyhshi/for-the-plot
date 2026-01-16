import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: process.env.CAPACITOR_APP_ID || "com.tiffanyshi.fortheplot",
  appName: "2026 Bingo",
  webDir: "public",
  server: {
    url: process.env.CAPACITOR_SERVER_URL || "http://localhost:3000",
    // url: "https://for-the-plot.onrender.com",
    cleartext: process.env.NODE_ENV === "development",
  },
  ios: {
    scheme: "2026 Bingo",
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#488AFF",
      sound: "beep.wav",
    },
    GoogleAuth: {
      scopes: ["profile", "email"],
      serverClientId: process.env.GOOGLE_CLIENT_ID, // Web client for backend
      iosClientId: process.env.GOOGLE_IOS_CLIENT_ID, // iOS client for mobile
      forceCodeForRefreshToken: true,
    },
    SignInWithApple: {
      clientId: process.env.APPLE_CLIENT_ID,
      redirectURI: process.env.APPLE_REDIRECT_URI,
      responseType: "code id_token",
      scope: "email name",
      state: "state",
    },
  },
};

export default config;
