import { config } from "./config.js";
import { nextServiceDay, applyTemplate } from "./schedule.js";
import { createBroadcast, setCategory, setThumbnail } from "./youtube.js";
import { createEpisode } from "./pco.js";

async function runYoutube(startsAt) {
  if (!config.youtube.enabled) {
    console.log("… YouTube disabled (YOUTUBE_ENABLED=false) — skipping broadcast creation.");
    return;
  }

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
}

async function runPco(startsAt) {
  if (!config.pco.enabled) {
    console.log("… PCO disabled (PCO_ENABLED=false) — skipping episode creation.");
    return;
  }

  const pcoTitle = applyTemplate(config.pco.titleTemplate, startsAt);
  const episode = await createEpisode({
    pco: config.pco,
    title: pcoTitle,
    dryRun: config.dryRun,
  });
  console.log(`✔ PCO episode created (id: ${episode.id})`);
}

async function main() {
  const startsAt = nextServiceDay(config.schedule.timezone, config.schedule.startTime, config.schedule.dayOfWeek);

  console.log(`Creating stream + episode for ${startsAt.toFormat("cccc, LLLL d, yyyy 'at' h:mm a ZZZZ")}`);
  if (config.dryRun) console.log("Running in DRY RUN mode — no API calls will be made.\n");

  const tasks = [
    { name: "YouTube", run: () => runYoutube(startsAt) },
    { name: "PCO", run: () => runPco(startsAt) },
  ];

  const failures = [];
  for (const task of tasks) {
    try {
      await task.run();
    } catch (error) {
      console.error(`✘ ${task.name} step failed: ${error.message}`);
      failures.push(task.name);
    }
  }

  if (failures.length > 0) {
    console.log(`\nDone with errors — failed steps: ${failures.join(", ")}.`);
    process.exitCode = 1;
  } else {
    console.log("\nDone!");
  }
}

main().catch((error) => {
  console.error("Failed to create weekly stream:", error.message);
  process.exit(1);
});
