// Local smoke test. Run after npm run build with Chrome and Playwright available.
// node --conditions=react-server --import tsx scripts/check-team.mjs
import { createRequire } from "node:module";
import { createServer } from "node:net";
async function freePort() {
  const listener = createServer();
  await new Promise((resolve, reject) =>
    listener.on("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}
const root = process.cwd();
const load = createRequire(root + "/package.json");
const fs = load("fs"),
  assert = load("assert/strict");
const { chromium } = load("playwright");
const { spawn } = load("child_process");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function checkLocal(check, { inbox = false } = {}) {
  const httpPort = await freePort();
  const url = "http://127.0.0.1:" + httpPort;
  const port = await freePort();
  // Isolated Upstash REST stub for the limiter. No credentials or external requests.
  const limiter = load("node:http").createServer((req, res) => {
    req.resume();
    res.setHeader("Content-Type", "application/json");
    const result = { result: 1 };
    setTimeout(
      () =>
        res.end(
          JSON.stringify(req.url.includes("pipeline") ? [result] : result),
        ),
      80,
    );
  });
  const redisPort = await freePort();
  await new Promise((resolve) =>
    limiter.listen(redisPort, "127.0.0.1", resolve),
  );
  limiter.unref();
  Object.assign(process.env, {
    NODE_ENV: "production",
    CRON_SECRET: "test-only-local-reminders",
    NEXTAUTH_SECRET: "local-auth-only-for-browser-tests",
    BOOKMYHOUR_OWNERSHIP_TRANSFER: "disabled",
    DATABASE_URL: "postgresql://postgres:test@127.0.0.1:" + port + "/postgres",
    NEXTAUTH_URL: url,
    APP_URL: url,
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    SMTP_HOST: "",
    SMTP_USER: "",
    SMTP_PASS: "",
    UPSTASH_REDIS_REST_URL: "http://127.0.0.1:" + redisPort,
    UPSTASH_REDIS_REST_TOKEN: "local",
    NEXT_PUBLIC_SITE_URL: url,
    NEXT_TELEMETRY_DISABLED: "1",
  });
  process.env.DIRECT_URL = process.env.DATABASE_URL;
  load("@next/env").loadEnvConfig(root);
  const Embedded = load("embedded-postgres").default;
  const databaseDir = fs.mkdtempSync(load("os").tmpdir() + "/bmh-ui-");
  const pg = new Embedded({
    databaseDir,
    port,
    user: "postgres",
    password: "test",
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });
  await pg.initialise();
  await pg.start();
  const messages = [];
  let smtp;
  let server, browser, prisma, db, client;
  try {
    client = pg.getPgClient();
    await client.connect();
    for (const name of fs
      .readdirSync("prisma/migrations")
      .filter((n) => /^\d/.test(n))
      .sort())
      await client.query(
        fs.readFileSync("prisma/migrations/" + name + "/migration.sql", "utf8"),
      );
    ({ prisma } = load("./app/lib/prisma.ts"));
    ({ db } = load("./app/lib/db.ts"));
    if (inbox) {
      const { localInbox } = await import("./local-inbox.mjs");
      smtp = await localInbox(databaseDir, messages);
    }
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        String(httpPort),
      ],
      { stdio: "inherit" },
    );
    await wait(1800);
    assert.equal(server.exitCode, null);
    browser = await chromium.launch({ channel: "chrome", headless: true });
    await check({ browser, url, prisma, messages });
  } finally {
    await browser?.close();
    server?.kill();
    smtp?.close();
    limiter.close();
    await prisma?.$disconnect();
    await db?.end();
    await client?.end();
    await pg.stop();
  }
}
