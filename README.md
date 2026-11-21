# Weekly Livestream Setup

Every Monday morning, this automatically:

1. Creates the upcoming week's **YouTube livestream broadcast** (Sunday by default — see `DAY_OF_WEEK` below), bound to your existing persistent stream (same stream key you already use in OBS/your encoder — nothing there needs to change).
2. Creates a matching **Planning Center Publishing episode** on your sermon channel, set to use the channel's default livestream URL. Live time comes from the channel's own default availability (configured once in Publishing settings) rather than being set per-episode. The episode isn't attached to a series — you connect that later, same as your normal workflow.

Runs as a scheduled GitHub Actions workflow. No server to maintain. MIT licensed — see [LICENSE](LICENSE).

Either side can be turned off independently by setting `YOUTUBE_ENABLED=false` or `PCO_ENABLED=false` in `.env` — useful if you only use one of the two platforms. Both default to enabled, and at least one must stay on. A disabled service's own required env vars (e.g. `YT_CLIENT_ID` when YouTube is off) aren't required.

## One-time setup

### 1. YouTube

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project (or use an existing one) and enable the **YouTube Data API v3**.
2. Under **APIs & Services > Credentials**, create an **OAuth client ID** of type **Desktop app**. Note the Client ID and Client Secret.
3. Under **OAuth consent screen**, add the Google account that manages your YouTube channel as a test user (unless your app is published/verified).
4. Copy `.env.example` to `.env` and fill in `YT_CLIENT_ID` / `YT_CLIENT_SECRET`.
5. Run:
   ```
   npm install
   npm run auth:youtube
   ```
   This opens a URL — sign in with the account that manages the channel, approve access, then copy the printed `YT_REFRESH_TOKEN` into `.env`.
6. Find the ID of the persistent stream you already use in your encoder:
   ```
   npm run list:youtube-streams
   ```
   Copy the matching `YT_STREAM_ID` into `.env`. (If nothing shows up, go live once from YouTube Studio using your normal setup first — that creates the persistent stream.)
7. (Optional) To set a thumbnail on the broadcast, set `YT_THUMBNAIL_URL` in `.env` to a public `.png`/`.jpg` image URL. YouTube has no way to reuse a previously-uploaded thumbnail by ID, so this image is downloaded and uploaded fresh every run.
8. (Optional) The video category defaults to **People & Blogs** (`22`). To use a different one, set `YT_CATEGORY_ID` in `.env` — see [videoCategories.list](https://developers.google.com/youtube/v3/docs/videoCategories/list) for valid IDs (they're region-dependent; query with your channel's `regionCode` to see what's assignable).
9. (Optional) The broadcast's privacy defaults to `public`. Set `YT_PRIVACY_STATUS` in `.env` to `unlisted` or `private` instead if you don't want it publicly visible (e.g. while you're still testing).

The broadcast has no scheduled end time — it's expected to be ended by stopping the encoder. `enableAutoStop` is on, so YouTube ends the broadcast automatically shortly after it stops receiving the stream.

### 2. Planning Center Publishing

1. Go to your channel's settings in Publishing and confirm **Default livestream link** is set under Formats (this is what episodes with `channel_default_livestream` will point to). If it's blank, set it now — otherwise "Watch Live" won't resolve to anything. Also confirm a **Default availability** is configured for the channel — new episodes inherit their live time from this instead of getting one created per-episode.
2. Create a Personal Access Token at [api.planningcenteronline.com/oauth/applications](https://api.planningcenteronline.com/oauth/applications). Note the Application ID and Secret — these need to belong to a user with access to Publishing.
3. Add `PCO_APP_ID` / `PCO_SECRET` to `.env`.
4. Find your channel ID:
   ```
   npm run list:pco-channels
   ```
   Copy the matching `PCO_CHANNEL_ID` into `.env`.
5. (Optional) To set episode art, set `PCO_ART_URL` in `.env` to a public `.png`/`.jpg` image URL. It's downloaded and uploaded fresh on every run.

### 3. Test it locally

```
npm run create-stream:dry-run
```

This logs exactly what it would create on both platforms without calling either API. Once that looks right, drop `:dry-run` to actually create the upcoming service's real broadcast + episode and confirm they show up correctly.

By default this targets the next **Sunday**, at **10:30** local time, in the **America/Indiana/Indianapolis** timezone. Override any of these in `.env`:

- `DAY_OF_WEEK` — full day name (`Monday`, `Tuesday`, etc.), case-insensitive.
- `START_TIME` — 24-hour `HH:MM`.
- `TIMEZONE` — an [IANA timezone name](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) (e.g. `America/Chicago`).

### 4. Wire it up to GitHub Actions

1. Push this repo to GitHub.
2. Under **Settings > Secrets and variables > Actions > Secrets**, add:
   `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `YT_STREAM_ID`, `PCO_APP_ID`, `PCO_SECRET`, `PCO_CHANNEL_ID`
   Add `YT_THUMBNAIL_URL` / `PCO_ART_URL` too if you're using them — they're plain public URLs, so they work the same from Actions as they do locally.
3. The workflow file itself ([.github/workflows/weekly-stream.yml](.github/workflows/weekly-stream.yml)) doesn't need editing — every other setting is read from repository **Variables** (same Settings tab, next to Secrets, no quoting needed) and falls back to the same defaults as running locally if left unset:
   `YT_CATEGORY_ID`, `YT_PRIVACY_STATUS`, `YOUTUBE_ENABLED`, `PCO_ENABLED`, `TIMEZONE`, `START_TIME`, `DAY_OF_WEEK`, `YOUTUBE_TITLE_TEMPLATE`, `PCO_TITLE_TEMPLATE`. This keeps the workflow file itself generic — set church-specific values as Variables rather than committing them.
4. The workflow runs automatically every Monday. You can also trigger it manually anytime from the **Actions** tab (`workflow_dispatch`) — check the "Dry run" box there to log what would be created without calling either API, useful for testing without waiting for Monday.

## Notes

- **Refresh token expiry**: separately from the Testing-mode 7-day expiry above, Google can also invalidate a refresh token if it goes unused for 6 months, or if you revoke app access. If the workflow starts failing with an auth error, just rerun `npm run auth:youtube`.

<!-- Counter: 1 -->
