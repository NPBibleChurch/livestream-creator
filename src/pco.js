import { fetchImage } from "./images.js";

const PCO_BASE = "https://api.planningcenteronline.com/publishing/v2";
const PCO_UPLOAD_URL = "https://upload.planningcenteronline.com/v2/files";

function authHeader({ appId, secret }) {
  const token = Buffer.from(`${appId}:${secret}`).toString("base64");
  return `Basic ${token}`;
}

async function pcoRequest(pcoConfig, path, body) {
  const response = await fetch(`${PCO_BASE}${path}`, {
    method: "POST",
    headers: {
      Authorization: authHeader(pcoConfig),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Planning Center API error (${response.status}) on ${path}: ${text}`);
  }

  return response.json();
}

/**
 * Downloads an image from a URL and uploads it to PCO's shared file service,
 * returning its (short-lived, single-use) file id. The id must be attached to a
 * resource — e.g. as an episode's `art` attribute — within about an hour, or it's
 * discarded.
 */
async function uploadFile(pcoConfig, imageUrl) {
  const { buffer, mimeType, filename } = await fetchImage(imageUrl);

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }), filename);

  const response = await fetch(PCO_UPLOAD_URL, {
    method: "POST",
    headers: { Authorization: authHeader(pcoConfig) },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Planning Center upload error (${response.status}): ${text}`);
  }

  const { data } = await response.json();
  return data[0].id;
}

/**
 * Creates a new episode directly under the channel, with no series attached.
 * stream_type "channel_default_livestream" tells Publishing to use the channel's
 * own default livestream URL rather than a URL we'd otherwise have to pass in —
 * so the episode always points at "whatever's live now" on that channel.
 * The series gets connected later, same as the manual workflow.
 *
 * Art: if `pco.artUrl` is set, the image at that URL is downloaded and uploaded fresh
 * on every run — PCO has no reliable way to reuse a previously-attached image by ID.
 */
export async function createEpisode({ pco: pcoConfig, title, dryRun }) {
  let artId = null;

  if (pcoConfig.artUrl) {
    if (dryRun) {
      artId = "DRY-RUN-ART-ID";
    } else {
      artId = await uploadFile(pcoConfig, pcoConfig.artUrl);
    }
  }

  if (dryRun) {
    console.log("[dry run] Would create PCO episode:", {
      channelId: pcoConfig.channelId,
      title,
      stream_type: "channel_default_livestream",
      art: artId,
    });
    return { id: "DRY-RUN-EPISODE-ID" };
  }

  const { data } = await pcoRequest(pcoConfig, `/channels/${pcoConfig.channelId}/episodes`, {
    data: {
      type: "Episode",
      attributes: {
        title,
        stream_type: "channel_default_livestream",
        ...(artId ? { art: artId } : {}),
      },
    },
  });

  return data;
}
