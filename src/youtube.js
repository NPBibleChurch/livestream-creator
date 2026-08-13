import { google } from "googleapis";
import { Readable } from "node:stream";
import { fetchImage } from "./images.js";

/**
 * Builds an authenticated YouTube Data API client from a stored OAuth2 refresh token.
 * YouTube retired default/persistent broadcasts, so a new event-specific broadcast
 * is required each week — but it's bound to the same persistent stream (and stream key)
 * every time, so nothing in OBS/your encoder ever needs to change.
 */
function getYoutubeClient({ clientId, clientSecret, refreshToken }) {
  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });
  return google.youtube({ version: "v3", auth });
}

/**
 * Creates a new event-specific broadcast, binds it to the existing persistent stream,
 * and returns its watch URL. No scheduled end time is set — enableAutoStop still ends
 * the broadcast automatically shortly after the encoder stops streaming.
 */
export async function createBroadcast({
  youtube: youtubeConfig,
  title,
  startsAt,
  dryRun,
}) {
  const scheduledStartTime = startsAt.toISO();

  if (dryRun) {
    console.log("[dry run] Would create YouTube broadcast:", {
      title,
      scheduledStartTime,
      streamId: youtubeConfig.streamId,
      privacyStatus: youtubeConfig.privacyStatus,
    });
    return { broadcastId: "DRY-RUN-ID", watchUrl: "https://youtube.com/watch?v=DRY-RUN-ID" };
  }

  const youtube = getYoutubeClient(youtubeConfig);

  const { data: broadcast } = await youtube.liveBroadcasts.insert({
    part: ["snippet", "status", "contentDetails"],
    requestBody: {
      snippet: {
        title,
        scheduledStartTime,
      },
      status: {
        privacyStatus: youtubeConfig.privacyStatus,
        selfDeclaredMadeForKids: false,
      },
      contentDetails: {
        enableAutoStart: true,
        enableAutoStop: true,
        enableDvr: true,
        monitorStream: { enableMonitorStream: false },
      },
    },
  });

  await youtube.liveBroadcasts.bind({
    id: broadcast.id,
    part: ["id"],
    streamId: youtubeConfig.streamId,
  });

  return {
    broadcastId: broadcast.id,
    watchUrl: `https://www.youtube.com/watch?v=${broadcast.id}`,
  };
}

/**
 * Sets the broadcast's video category (see https://developers.google.com/youtube/v3/docs/videoCategories/list
 * for valid IDs — defaults to 22, "People & Blogs"). A broadcast is also a video, so this
 * goes through videos.update rather than any liveBroadcasts method. Per the API docs, an
 * unset snippet property is deleted (not left alone) on update, so title has to be resent
 * alongside categoryId — safe here since this runs right after creation, before anything
 * else (e.g. a description) could have been set on the video.
 */
export async function setCategory({ youtube: youtubeConfig, broadcastId, title, categoryId, dryRun }) {
  if (dryRun) {
    console.log("[dry run] Would set YouTube category:", { broadcastId, categoryId });
    return;
  }

  const youtube = getYoutubeClient(youtubeConfig);

  await youtube.videos.update({
    part: ["snippet"],
    requestBody: {
      id: broadcastId,
      snippet: {
        title,
        categoryId,
      },
    },
  });
}

/**
 * Downloads and sets the broadcast's thumbnail. YouTube has no "reuse an existing
 * thumbnail" option — the image has to be uploaded fresh each time.
 */
export async function setThumbnail({ youtube: youtubeConfig, broadcastId, thumbnailUrl, dryRun }) {
  if (!thumbnailUrl) return;

  if (dryRun) {
    console.log("[dry run] Would set YouTube thumbnail:", { broadcastId, thumbnailUrl });
    return;
  }

  const { buffer, mimeType } = await fetchImage(thumbnailUrl);
  const youtube = getYoutubeClient(youtubeConfig);

  await youtube.thumbnails.set({
    videoId: broadcastId,
    media: {
      mimeType,
      body: Readable.from(buffer),
    },
  });
}
