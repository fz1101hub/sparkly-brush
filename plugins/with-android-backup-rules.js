const fs = require("fs");
const path = require("path");
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require("expo/config-plugins");

// The phone's own backup (Google) keeps up to 25 MB for each app: with more than that it saves
// nothing at all. The family's songs and the weekly family files stay out of it, so that there is
// always room for the brushings, the settings and the voices. From phone to phone, by cable or
// wireless, there is no such limit and everything goes.
const LEFT_OUT = ["canzoni", "backup"];

const excludes = (indent) => LEFT_OUT.map((folder) => `${indent}<exclude domain="file" path="${folder}" />`).join("\n");

/** Android 11 and earlier: only one list, for both. */
const FULL_BACKUP_XML = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
${excludes("  ")}
</full-backup-content>
`;

const EXTRACTION_XML = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>
${excludes("    ")}
  </cloud-backup>
</data-extraction-rules>
`;

function addBackupRules(manifest) {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  application.$["android:fullBackupContent"] = "@xml/backup_rules";
  application.$["android:dataExtractionRules"] = "@xml/data_extraction_rules";
  return manifest;
}

function withAndroidBackupRules(config) {
  config = withAndroidManifest(config, (modConfig) => {
    modConfig.modResults = addBackupRules(modConfig.modResults);
    return modConfig;
  });
  return withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const directory = path.join(modConfig.modRequest.platformProjectRoot, "app", "src", "main", "res", "xml");
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "backup_rules.xml"), FULL_BACKUP_XML);
      fs.writeFileSync(path.join(directory, "data_extraction_rules.xml"), EXTRACTION_XML);
      return modConfig;
    },
  ]);
}

module.exports = withAndroidBackupRules;
module.exports.addBackupRules = addBackupRules;
module.exports.FULL_BACKUP_XML = FULL_BACKUP_XML;
module.exports.EXTRACTION_XML = EXTRACTION_XML;
module.exports.LEFT_OUT = LEFT_OUT;
