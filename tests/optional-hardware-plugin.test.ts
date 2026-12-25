import { describe, expect, it } from "vitest";

import config from "../app.config";
import { addOptionalHardware, OPTIONAL_FEATURES } from "../plugins/with-optional-hardware";

describe("hardware facoltativo su Android", () => {
  it("dichiara ogni componente non obbligatorio, una sola volta e senza toccare gli altri", () => {
    const manifest = {
      manifest: {
        "uses-feature": [
          { $: { "android:name": "android.hardware.camera" } },
          { $: { "android:name": "android.hardware.faketouch", "android:required": "true" } },
        ],
      },
    };
    const twice = addOptionalHardware(addOptionalHardware(manifest as never)) as unknown as typeof manifest;
    const features = twice.manifest["uses-feature"];
    expect(features).toHaveLength(OPTIONAL_FEATURES.length + 1);
    expect(features.find((feature) => feature.$["android:name"] === "android.hardware.camera")?.$).toMatchObject({ "android:required": "false" });
    expect(config.plugins).toContain("./plugins/with-optional-hardware");
  });
});
