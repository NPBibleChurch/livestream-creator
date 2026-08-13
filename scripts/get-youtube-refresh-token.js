import "dotenv/config";
import http from "node:http";
import { google } from "googleapis";

/**
 * One-time interactive script: opens a local server, walks you through Google's
 * OAuth consent screen, and prints the refresh token to store as YT_REFRESH_TOKEN.
 * Run with: npm run auth:youtube
 */
const REDIRECT_URI = "http://localhost:3333/oauth2callback";
const SCOPES = ["https://www.googleapis.com/auth/youtube"];

const clientId = process.env.YT_CLIENT_ID;
const clientSecret = process.env.YT_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error("Set YT_CLIENT_ID and YT_CLIENT_SECRET in .env before running this.");
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent", // forces a refresh_token even if you've authorized before
  scope: SCOPES,
});

console.log("Open this URL, sign in with the YouTube channel's account, and approve access:\n");
console.log(authUrl, "\n");
console.log("Waiting for the redirect...");

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  const code = url.searchParams.get("code");

  if (!code) {
    res.writeHead(400);
    res.end("Missing authorization code.");
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Authorized - you can close this tab and return to the terminal.");
  server.close();

  const { tokens } = await oauth2Client.getToken(code);
  console.log(`\nYT_REFRESH_TOKEN=${tokens.refresh_token}`);
  console.log("\nSave this as the YT_REFRESH_TOKEN secret/env var. Treat it like a password.");
});

server.listen(3333);
