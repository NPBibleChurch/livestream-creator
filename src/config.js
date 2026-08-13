import "dotenv/config";

const YT_REQUIRED_VARS = ["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN", "YT_STREAM_ID"];
const PCO_REQUIRED_VARS = ["PCO_APP_ID", "PCO_SECRET", "PCO_CHANNEL_ID"];
const VALID_PRIVACY_STATUSES = ["public", "unlisted", "private"];

/**
 * Loads and validates environment configuration.
 * Throws if a required variable is missing so failures happen before any API calls.
 * YOUTUBE_ENABLED / PCO_ENABLED (default true) let either side be skipped entirely —
 * a disabled service's own required vars aren't enforced.
 */
function loadConfig() {
  const youtubeEnabled = process.env.YOUTUBE_ENABLED !== "false";
  const pcoEnabled = process.env.PCO_ENABLED !== "false";

  if (!youtubeEnabled && !pcoEnabled) {
    throw new Error("At least one of YouTube or PCO must be enabled (YOUTUBE_ENABLED / PCO_ENABLED).");
  }

  const required = [
    ...(youtubeEnabled ? YT_REQUIRED_VARS : []),
    ...(pcoEnabled ? PCO_REQUIRED_VARS : []),
  ];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  const privacyStatus = process.env.YT_PRIVACY_STATUS || "public";
  if (!VALID_PRIVACY_STATUSES.includes(privacyStatus)) {
    throw new Error(`Invalid YT_PRIVACY_STATUS "${privacyStatus}" — must be one of: ${VALID_PRIVACY_STATUSES.join(", ")}`);
  }

  return {
    youtube: {
      enabled: youtubeEnabled,
      clientId: process.env.YT_CLIENT_ID,
      clientSecret: process.env.YT_CLIENT_SECRET,
      refreshToken: process.env.YT_REFRESH_TOKEN,
      streamId: process.env.YT_STREAM_ID,
      titleTemplate: process.env.YOUTUBE_TITLE_TEMPLATE || "Sunday Service — {date}",
      thumbnailUrl: process.env.YT_THUMBNAIL_URL || null,
      categoryId: process.env.YT_CATEGORY_ID || "22", // People & Blogs
      privacyStatus,
    },
    pco: {
      enabled: pcoEnabled,
      appId: process.env.PCO_APP_ID,
      secret: process.env.PCO_SECRET,
      channelId: process.env.PCO_CHANNEL_ID,
      titleTemplate: process.env.PCO_TITLE_TEMPLATE || "Sunday Service — {date}",
      artUrl: process.env.PCO_ART_URL || null,
    },
    schedule: {
      timezone: process.env.TIMEZONE || "America/Indiana/Indianapolis",
      startTime: process.env.START_TIME || "10:30",
      dayOfWeek: process.env.DAY_OF_WEEK || "Sunday",
    },
    dryRun: process.env.DRY_RUN === "true",
  };
}

export const config = loadConfig();
