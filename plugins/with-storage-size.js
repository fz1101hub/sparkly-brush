const { withGradleProperties } = require("expo/config-plugins");

// AsyncStorage keeps at most 6 MB on Android unless told otherwise. With six children, each with
// the voices of the parents, the time capsules and a picture of their monster, that can run out.
const KEY = "AsyncStorage_db_size_in_MB";
const SIZE_IN_MB = "20";

function withSize(properties) {
  return [...properties.filter((item) => item.type !== "property" || item.key !== KEY), { type: "property", key: KEY, value: SIZE_IN_MB }];
}

module.exports = function withStorageSize(config) {
  return withGradleProperties(config, (modConfig) => {
    modConfig.modResults = withSize(modConfig.modResults);
    return modConfig;
  });
};
module.exports.withSize = withSize;
