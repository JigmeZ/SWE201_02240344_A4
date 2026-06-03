// Ensure metro config extends Expo's default so expo-doctor is satisfied.
const { getDefaultConfig } = require("expo/metro-config");
module.exports = getDefaultConfig(__dirname);
