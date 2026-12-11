const PlatformSetting = require('../models/PlatformSetting');
const env = require('../config/env');

async function getSetting(key, defaultValue) {
  const doc = await PlatformSetting.findOne({ key });
  return doc ? doc.value : defaultValue;
}

async function setSetting(key, value) {
  const doc = await PlatformSetting.findOneAndUpdate(
    { key },
    { value },
    { upsert: true, new: true }
  );
  return doc.value;
}

async function getCommissionPercent() {
  return getSetting('commissionPercent', env.DEFAULT_COMMISSION_PERCENT);
}

async function getAntiSnipeConfig() {
  const config = await getSetting('antiSnipe', {
    windowMinutes: env.ANTI_SNIPE_WINDOW_MINUTES,
    extendMinutes: env.ANTI_SNIPE_EXTEND_MINUTES,
    maxExtensions: env.ANTI_SNIPE_MAX_EXTENSIONS,
  });
  return config;
}

module.exports = {
  getSetting,
  setSetting,
  getCommissionPercent,
  getAntiSnipeConfig,
};
