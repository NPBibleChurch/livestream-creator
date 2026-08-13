import "dotenv/config";
import { google } from "googleapis";

/**
 * Lists your channel's existing liveStream resources so you can find the ID of
 * the persistent stream already wired into OBS/your encoder — no need to create
 * a new one. Run with: npm run list:youtube-streams
 */
const clientId = process.env.YT_CLIENT_ID;
const clientSecret = process.env.YT_CLIENT_SECRET;
const refreshToken = process.env.YT_REFRESH_TOKEN;

if (!clientId || !clientSecret || !refreshToken) {
  console.error("Set YT_CLIENT_ID, YT_CLIENT_SECRET, and YT_REFRESH_TOKEN in .env before running this.");
  process.exit(1);
}

const auth = new google.auth.OAuth2(clientId, clientSecret);
auth.setCredentials({ refresh_token: refreshToken });
const youtube = google.youtube({ version: "v3", auth });

const { data } = await youtube.liveStreams.list({
  part: ["id", "snippet", "cdn"],
  mine: true,
});

if (!data.items?.length) {
  console.log("No existing live streams found on this channel.");
} else {
  for (const stream of data.items) {
    console.log(`Stream ID: ${stream.id}`);
    console.log(`  Title:        ${stream.snippet.title}`);
    console.log(`  Ingestion:    ${stream.cdn.ingestionType}`);
    console.log(`  Stream key:   ${stream.cdn.ingestionInfo?.streamName}`);
    console.log("");
  }
  console.log("Set YT_STREAM_ID to the ID of the stream you already use in your encoder.");
}
