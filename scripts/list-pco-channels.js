import "dotenv/config";

/**
 * Lists your Publishing channels so you can find PCO_CHANNEL_ID, and shows
 * whether a default_video_url is set (required for stream_type: channel_default_livestream
 * to actually resolve to something when someone watches). Run with: npm run list:pco-channels
 */
const appId = process.env.PCO_APP_ID;
const secret = process.env.PCO_SECRET;

if (!appId || !secret) {
  console.error("Set PCO_APP_ID and PCO_SECRET in .env before running this.");
  process.exit(1);
}

const token = Buffer.from(`${appId}:${secret}`).toString("base64");

const response = await fetch("https://api.planningcenteronline.com/publishing/v2/channels", {
  headers: { Authorization: `Basic ${token}` },
});

if (!response.ok) {
  console.error(`Planning Center API error (${response.status}):`, await response.text());
  process.exit(1);
}

const { data } = await response.json();

for (const channel of data) {
  console.log(`Channel ID: ${channel.id}`);
  console.log(`  Name:                ${channel.attributes.name}`);
  console.log(`  Default livestream:  ${channel.attributes.default_video_url || "(not set — set this in Publishing > Channel Settings first)"}`);
  console.log("");
}
