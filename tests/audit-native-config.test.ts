import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import config from "../app.config";
import nativeEnglish from "../locales/native/en.json";
import { withSize } from "../plugins/with-storage-size";
import { addBackupRules, EXTRACTION_XML, FULL_BACKUP_XML, LEFT_OUT } from "../plugins/with-android-backup-rules";

import { SUPPORTED_LOCALES } from "@/lib/locale-types";

function pluginOptions(name: string): Record<string, unknown> {
  const plugin = config.plugins?.find(
    (candidate) => Array.isArray(candidate) && candidate[0] === name,
  );

  expect(plugin, `Missing ${name} config plugin`).toBeDefined();
  return (plugin as [string, Record<string, unknown>])[1];
}

describe("native permission configuration", () => {
  it("blocks unscoped BLE location permissions while retaining never-for-location BLE", () => {
    expect(config.android?.blockedPermissions).toEqual(
      expect.arrayContaining([
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
      ]),
    );

    expect(pluginOptions("react-native-ble-plx")).toMatchObject({
      neverForLocation: true,
    });
  });

  it("blocks the foreground-service permission that WorkManager brings with the widget", () => {
    expect(config.android?.blockedPermissions).toContain("android.permission.FOREGROUND_SERVICE");
  });

  it("describes the Bluetooth permission once, through the BLE plugin, with the English fallback", () => {
    expect(config.ios?.infoPlist).not.toHaveProperty("NSBluetoothAlwaysUsageDescription");
    expect(pluginOptions("react-native-ble-plx").bluetoothAlwaysPermission).toBe(
      nativeEnglish.ios.NSBluetoothAlwaysUsageDescription,
    );
    for (const locale of ["it", "en", "de", "fr", "es"]) {
      expect(config.locales).toHaveProperty(locale, `./locales/native/${locale}.json`);
    }
  });

  it("follows the system colour scheme on both platforms with a matching dark splash", () => {
    expect(config.userInterfaceStyle).toBe("automatic");
    const splash = pluginOptions("expo-splash-screen") as { backgroundColor: string; dark: { backgroundColor: string } };
    expect(splash.dark.backgroundColor).not.toBe(splash.backgroundColor);
  });

  it("keeps portrait on iPad and large Android screens and ships no sitemap route", () => {
    expect(config.orientation).toBe("portrait");
    expect(config.ios?.requireFullScreen).toBe(true);
    expect(config.plugins).toContain("./plugins/with-android-orientation-compat");
    expect(pluginOptions("expo-router")).toMatchObject({ sitemap: false });
  });

  it("keeps songs and weekly files out of Google's backup, which over 25 MB saves nothing", () => {
    expect(config.plugins).toContain("./plugins/with-android-backup-rules");
    const manifest = { manifest: { application: [{ $: { "android:name": ".MainApplication", "android:allowBackup": "true" } }] } } as unknown as Parameters<typeof addBackupRules>[0];
    expect((addBackupRules(manifest) as unknown as { manifest: { application: { $: Record<string, string> }[] } }).manifest.application[0].$).toEqual({
      "android:name": ".MainApplication",
      "android:allowBackup": "true",
      "android:fullBackupContent": "@xml/backup_rules",
      "android:dataExtractionRules": "@xml/data_extraction_rules",
    });
    // The folders are the ones the app writes in; from phone to phone everything still goes.
    const folders = [
      /const FOLDER = "(\w+)"/.exec(readFileSync("lib/own-song-files.native.ts", "utf8"))![1],
      /new Directory\(Paths\.document, "(\w+)"\)/.exec(readFileSync("lib/family-backup.native.ts", "utf8"))![1],
    ];
    expect(LEFT_OUT).toEqual(folders);
    for (const folder of folders) for (const xml of [FULL_BACKUP_XML, EXTRACTION_XML]) expect(xml).toContain(`<exclude domain="file" path="${folder}" />`);
    expect(EXTRACTION_XML).not.toContain("device-transfer");
  });

  it("lets the backup picker reach iCloud Drive and ships EAS profiles with remote build numbers", async () => {
    expect(config.ios?.usesIcloudStorage).toBe(true);
    expect(pluginOptions("expo-document-picker")).toMatchObject({ iCloudContainerEnvironment: "Production" });
    const eas = (await import("../eas.json")).default as {
      cli: { appVersionSource: string };
      build: Record<string, { autoIncrement?: boolean; distribution?: string }>;
    };
    expect(eas.cli.appVersionSource).toBe("remote");
    expect(eas.build.production.autoIncrement).toBe(true);
    expect(eas.build.preview.distribution).toBe("internal");
  });

  it("lists only plugins whose packages the app uses", () => {
    const names = (config.plugins ?? []).map((plugin) => (Array.isArray(plugin) ? plugin[0] : plugin));
    expect(names).not.toContain("expo-image");
  });

  it("does not enable Expo audio in the background and explains the microphone with the English fallback", () => {
    expect(pluginOptions("expo-audio")).toMatchObject({
      enableBackgroundPlayback: false,
      enableBackgroundRecording: false,
      microphonePermission: nativeEnglish.ios.NSMicrophoneUsageDescription,
      recordAudioAndroid: true,
    });
  });

  it("reads the accelerometer without asking for anything: no step counter on either phone", () => {
    expect(pluginOptions("expo-sensors")).toEqual({ motionPermission: false });
    expect(config.android?.blockedPermissions).toContain("android.permission.ACTIVITY_RECOGNITION");
    expect(config.ios?.infoPlist).not.toHaveProperty("NSMotionUsageDescription");
  });

  it("gives the family's voices and drawings room on Android, once", () => {
    expect(config.plugins).toContain("./plugins/with-storage-size");
    const other = { type: "property", key: "org.gradle.jvmargs", value: "-Xmx2048m" };
    const size = { type: "property", key: "AsyncStorage_db_size_in_MB", value: "20" };
    expect(withSize([other, { ...size, value: "6" }])).toEqual([other, size]);
    expect(withSize(withSize([other]))).toEqual([other, size]);
  });

  it("uses the camera as a mirror and for a drawing: no barcode scanner, no microphone of its own", () => {
    const camera = pluginOptions("expo-camera");
    expect(camera).toMatchObject({
      cameraPermission: nativeEnglish.ios.NSCameraUsageDescription,
      recordAudioAndroid: false,
      barcodeScannerEnabled: false,
    });
    // Both plugins write NSMicrophoneUsageDescription: the same text, so the order does not matter.
    expect(camera.microphonePermission).toBe(pluginOptions("expo-audio").microphonePermission);
    for (const locale of SUPPORTED_LOCALES) {
      const strings = JSON.parse(readFileSync(`locales/native/${locale}.json`, "utf8")) as { ios: Record<string, string> };
      expect(strings.ios.NSMicrophoneUsageDescription, locale).toBeTruthy();
      expect(strings.ios.NSCameraUsageDescription, locale).toBeTruthy();
      // The picture of the drawing is said too, not only the mirror.
      expect(strings.ios.NSCameraUsageDescription.length, locale).toBeGreaterThan(90);
    }
  });

  it("opens the calendar form without any calendar permission, and tells Apple why it links it", () => {
    expect(config.android?.blockedPermissions).toEqual(expect.arrayContaining(["android.permission.READ_CALENDAR", "android.permission.WRITE_CALENDAR"]));
    expect(config.plugins?.flat()).not.toContain("expo-calendar");
    for (const key of ["NSCalendarsUsageDescription", "NSCalendarsFullAccessUsageDescription", "NSRemindersUsageDescription", "NSRemindersFullAccessUsageDescription"] as const) {
      expect(config.ios?.infoPlist).toHaveProperty(key, nativeEnglish.ios[key]);
      for (const locale of SUPPORTED_LOCALES) {
        const strings = JSON.parse(readFileSync(`locales/native/${locale}.json`, "utf8")) as { ios: Record<string, string> };
        expect(strings.ios[key], `${locale} ${key}`).toBeTruthy();
      }
    }
  });
});
