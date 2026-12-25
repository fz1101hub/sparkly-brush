const { withAndroidManifest } = require("expo/config-plugins");

// Android derives «required» hardware from the permissions, and Google Play then hides the app
// from the devices without it (many tablets have no autofocus camera or no Bluetooth LE). Here
// every one of them is an extra: the guided timer works without the handle, camera or microphone.
const OPTIONAL_FEATURES = [
  "android.hardware.bluetooth",
  "android.hardware.bluetooth_le",
  "android.hardware.camera",
  "android.hardware.camera.any",
  "android.hardware.camera.autofocus",
  "android.hardware.camera.front",
  "android.hardware.location",
  "android.hardware.location.gps",
  "android.hardware.location.network",
  "android.hardware.microphone",
];

function addOptionalHardware(manifest) {
  const kept = (manifest.manifest["uses-feature"] ?? []).filter(
    (feature) => !OPTIONAL_FEATURES.includes(feature.$?.["android:name"]),
  );
  manifest.manifest["uses-feature"] = [
    ...kept,
    ...OPTIONAL_FEATURES.map((name) => ({ $: { "android:name": name, "android:required": "false" } })),
  ];
  return manifest;
}

function withOptionalHardware(config) {
  return withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = addOptionalHardware(modConfig.modResults);
    return modConfig;
  });
}

module.exports = withOptionalHardware;
module.exports.addOptionalHardware = addOptionalHardware;
module.exports.OPTIONAL_FEATURES = OPTIONAL_FEATURES;
