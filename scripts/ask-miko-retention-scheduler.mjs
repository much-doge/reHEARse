import pg from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for Ask Miko retention scheduling");

const pool = new pg.Pool({ connectionString: databaseUrl, max: 2 });
const listener = await pool.connect();
let expiryTimer;
let refreshQueue = Promise.resolve();
let stopping = false;

async function refreshExpirySchedule() {
  if (stopping) return;
  if (expiryTimer) clearTimeout(expiryTimer);
  await pool.query("DELETE FROM ask_miko_teaser_session WHERE retention_expires_at<=clock_timestamp()");
  const result = await pool.query(
    `SELECT extract(epoch FROM (min(retention_expires_at)-clock_timestamp()))*1000 AS delay_ms
       FROM ask_miko_teaser_session`,
  );
  const delayMs = result.rows[0]?.delay_ms;
  if (delayMs === null || delayMs === undefined) return;
  const boundedDelayMs = Math.max(0, Math.min(Number(delayMs), 2_147_000_000));
  expiryTimer = setTimeout(enqueueExpiryRefresh, boundedDelayMs);
}

function enqueueExpiryRefresh() {
  refreshQueue = refreshQueue.then(refreshExpirySchedule).catch((error) => {
    console.error("Ask Miko retention scheduler lost its database schedule");
    console.error(error instanceof Error ? error.message : "unknown scheduler error");
    process.exitCode = 1;
    process.exit();
  });
}

listener.on("notification", (message) => {
  if (message.channel === "ask_miko_teaser_retention_schedule") enqueueExpiryRefresh();
});
listener.on("error", () => {
  console.error("Ask Miko retention scheduler lost its notification connection");
  process.exit(1);
});
listener.on("end", () => {
  if (!stopping) {
    console.error("Ask Miko retention scheduler notification connection ended");
    process.exit(1);
  }
});

await listener.query("LISTEN ask_miko_teaser_retention_schedule");
await refreshExpirySchedule();

async function stopScheduler() {
  if (stopping) return;
  stopping = true;
  if (expiryTimer) clearTimeout(expiryTimer);
  listener.removeAllListeners("notification");
  await listener.query("UNLISTEN ask_miko_teaser_retention_schedule").catch(() => undefined);
  listener.release();
  await pool.end();
}

process.on("SIGTERM", () => void stopScheduler());
process.on("SIGINT", () => void stopScheduler());
