import { config } from "./config.js";
import { nextServiceDay, applyTemplate } from "./schedule.js";
import { createBroadcast, setCategory, setThumbnail } from "./youtube.js";
import { createEpisode } from "./pco.js";

async function main() {
  const startsAt = nextServiceDay(config.schedule.timezone, config.schedule.startTime, config.schedule.dayOfWeek);

  console.log(`Creating stream + episode for ${startsAt.toFormat("cccc, LLLL d, yyyy 'at' h:mm a ZZZZ")}`);
  if (config.dryRun) console.log("Running in DRY RUN mode — no API calls will be made.\n");

  if (config.youtube.enabled) {
    const youtubeTitle = applyTemplate(config.youtube.titleTemplate, startsAt);
    const { broadcastId, watchUrl } = await createBroadcast({
      youtube: config.youtube,
      title: youtubeTitle,
      startsAt,
      dryRun: config.dryRun,
    });
    console.log(`✔ YouTube broadcast created: ${watchUrl} (id: ${broadcastId})`);

    await setCategory({
      youtube: config.youtube,
      broadcastId,
      title: youtubeTitle,
      categoryId: config.youtube.categoryId,
      dryRun: config.dryRun,
    });
    console.log(`✔ YouTube category set (id: ${config.youtube.categoryId})`);

    if (config.youtube.thumbnailUrl) {
      await setThumbnail({
        youtube: config.youtube,
        broadcastId,
        thumbnailUrl: config.youtube.thumbnailUrl,
        dryRun: config.dryRun,
      });
      console.log(`✔ YouTube thumbnail set`);
    }
  } else {
    console.log("… YouTube disabled (YOUTUBE_ENABLED=false) — skipping broadcast creation.");
  }

  if (config.pco.enabled) {
    const pcoTitle = applyTemplate(config.pco.titleTemplate, startsAt);
    const episode = await createEpisode({
      pco: config.pco,
      title: pcoTitle,
      dryRun: config.dryRun,
    });
    console.log(`✔ PCO episode created (id: ${episode.id})`);

    console.log("\nDone!");
  } else {
    console.log("… PCO disabled (PCO_ENABLED=false) — skipping episode creation.\n\nDone.");
  }
}

main().catch((error) => {
  console.error("Failed to create weekly stream:", error.message);
  process.exit(1);
});
