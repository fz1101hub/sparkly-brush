import type { ExpoConfig } from "expo/config";

const rawBundleId = "com.app.sparklybrush";
const bundleId =
  rawBundleId
    .replace(/[-_]/g, ".")
    .replace(/[^a-zA-Z0-9.]/g, "")
    .replace(/\.+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .toLowerCase()
    .split(".")
    .map((segment) => {
      return /^[a-zA-Z]/.test(segment) ? segment : "x" + segment;
    })
    .join(".") || "com.app.sparklybrush";
const env = {
  appName: "Sparkly Brush",
  appSlug: "sparkly-brush",
  scheme: "sparklybrush",
  iosBundleId: bundleId,
  androidPackage: bundleId,
};
const CALENDAR_USAGE = "Sparkly Brush opens the calendar form only when you add a dentist visit: it does not read your events.";
const REMINDERS_USAGE = "Sparkly Brush does not use your phone’s reminders.";
const e2eBuild = process.env.EXPO_PUBLIC_E2E === "1";

const config: ExpoConfig = {
  name: env.appName,
  slug: env.appSlug,
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: env.scheme,
  // The theme provider follows the system scheme on every platform; "light" would force
  // Android to light while the splash plugin already makes iOS automatic.
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    // Portrait only also on iPad: without full screen, iPadOS multitasking ignores the lock.
    requireFullScreen: true,
    // The backup picker must reach iCloud Drive, where families usually keep the .brushlings file.
    usesIcloudStorage: true,
    bundleIdentifier: env.iosBundleId,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleAllowMixedLocalizations: true,
      // UIFileSharingEnabled stays off: the documents folder also holds the live databases, which
      // the Files app could move or delete. The backup screen opens and shares the family files.
      // The phone's own backup then has everything (sessions are in SQLite, the rest here).
      RCTAsyncStorageExcludeFromBackup: false,
      // For «Save image» in the share sheet of the postcard; `locales` has the translations.
      NSPhotoLibraryAddUsageDescription: "Sparkly Brush saves the postcard to your photos only when you choose “Save Image”.",
      // expo-calendar links the calendar and the reminders, so Apple wants a reason for both. The
      // app only opens the system's form, already filled in, and asks no permission for it. Its
      // config plugin stays out: on Android it would add the permissions blocked below.
      NSCalendarsUsageDescription: CALENDAR_USAGE,
      NSCalendarsFullAccessUsageDescription: CALENDAR_USAGE,
      NSRemindersUsageDescription: REMINDERS_USAGE,
      NSRemindersFullAccessUsageDescription: REMINDERS_USAGE,
      // NSBluetoothAlwaysUsageDescription comes from the react-native-ble-plx plugin below and
      // is localized through `locales` (InfoPlist.strings) in the supported languages.
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#EAF4FF",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      // Themed icons (Android 13 and later): a white silhouette tinted by the system.
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    package: env.androidPackage,
    blockedPermissions: [
      // The dentist visit goes through the calendar's own form: nothing to read or write.
      "android.permission.READ_CALENDAR",
      "android.permission.WRITE_CALENDAR",
      // expo-sensors declares it for the step counter: the app only asks the accelerometer whether
      // the phone lies face down.
      "android.permission.ACTIVITY_RECOGNITION",
      // react-native-ble-plx retains scoped sdk-23 location declarations for Android 11
      // and below; block unscoped declarations contributed by its Android AAR.
      "android.permission.ACCESS_COARSE_LOCATION",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
      // androidx.work (used by the home-screen widget for its headless task) declares it for
      // foreground workers; the widget's worker never asks to run in the foreground.
      "android.permission.FOREGROUND_SERVICE",
    ],
    intentFilters: [
      {
        action: "VIEW",
        data: [
          {
            scheme: env.scheme,
            host: "*",
          },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  locales: {
    it: "./locales/native/it.json",
    en: "./locales/native/en.json",
    de: "./locales/native/de.json",
    fr: "./locales/native/fr.json",
    es: "./locales/native/es.json",
    pt: "./locales/native/pt.json",
    nl: "./locales/native/nl.json",
    pl: "./locales/native/pl.json",
    ro: "./locales/native/ro.json",
    uk: "./locales/native/uk.json",
    ar: "./locales/native/ar.json",
  },
  plugins: [
    // The generated /_sitemap route must not ship: unknown links land on +not-found instead.
    ["expo-router", { sitemap: false }],
    "expo-asset",
    ["expo-document-picker", { iCloudContainerEnvironment: "Production" }],
    "expo-font",
    // Local reminders only: no push token or server is ever requested, so the push
    // entitlement that expo-notifications adds is removed (this plugin must come first).
    "./plugins/with-local-notifications-only",
    // Android shows only the outline of this icon: without it the coloured one is a white square.
    ["expo-notifications", { icon: "./assets/images/notification-icon.png", color: "#2457D6" }],
    "./plugins/with-optional-hardware",
    "./plugins/with-android-orientation-compat",
    // Long-press shortcut «Start brushing» (voce 43), opening sparklybrush://start.
    "./plugins/with-android-shortcuts",
    // What Google's backup of the phone leaves out, to stay under its limit for each app.
    "./plugins/with-android-backup-rules",
    // Room for the voices, the drawings and the stories of a whole family.
    "./plugins/with-storage-size",
    // The accelerometer needs no permission; the step counter, which would, is not used.
    ["expo-sensors", { motionPermission: false }],
    [
      // Home-screen widget with the streak and the next brushing (voce 42), Android only.
      "react-native-android-widget",
      {
        widgets: [
          {
            name: "Streak",
            label: "Sparkly Brush",
            description: "Smile streak and next brushing",
            minWidth: "180dp",
            minHeight: "110dp",
            targetCellWidth: 3,
            targetCellHeight: 2,
            resizeMode: "horizontal|vertical",
            widgetCategory: "home_screen",
            // Noon and midnight change the sentence: every three hours is enough and spares the battery.
            updatePeriodMillis: 10800000,
          },
        ],
      },
    ],
    [
      "expo-localization",
      {
        supportedLocales: {
          ios: ["it", "en", "de", "fr", "es", "pt", "nl", "pl", "ro", "uk", "ar"],
          android: ["it", "en", "de", "fr", "es", "pt", "nl", "pl", "ro", "uk", "ar"],
        },
      },
    ],
    [
      "expo-local-authentication",
      {
        // English fallback; `locales` provides the translated InfoPlist.strings.
        faceIDPermission: "Sparkly Brush uses Face ID only to open the parents’ area.",
      },
    ],
    "expo-sharing",
    "expo-sqlite",
    "expo-status-bar",
    [
      // The microphone only for the parent's voice message (voce 61), asked when recording.
      // English fallback; `locales` provides the translated InfoPlist.strings.
      "expo-audio",
      {
        microphonePermission: "Sparkly Brush uses the microphone only when you or your child record a message or a story.",
        recordAudioAndroid: true,
        enableBackgroundRecording: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      // The front camera only as a mirror while brushing (voce 76), the back one for a picture of
      // the child's drawing: no video, no barcode scanner. The same microphone text as expo-audio, so neither plugin removes it.
      "expo-camera",
      {
        cameraPermission: "Sparkly Brush uses the camera as a mirror while brushing, without taking photos, and to photograph the monster your child has drawn: the picture stays on this phone.",
        microphonePermission: "Sparkly Brush uses the microphone only when you or your child record a message or a story.",
        recordAudioAndroid: false,
        barcodeScannerEnabled: false,
      },
    ],
    [
      "react-native-ble-plx",
      {
        isBackgroundEnabled: false,
        neverForLocation: true,
        // English fallback; `locales` provides the translated InfoPlist.strings.
        bluetoothAlwaysPermission:
          "Sparkly Brush uses Bluetooth to connect to your Philips Sonicare for Kids toothbrush and record brushing sessions.",
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 220,
        resizeMode: "contain",
        backgroundColor: "#F7F9FF",
        dark: {
          backgroundColor: "#10162A",
        },
      },
    ],
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: e2eBuild ? ["x86_64"] : ["armeabi-v7a", "arm64-v8a"],
          minSdkVersion: 24,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
