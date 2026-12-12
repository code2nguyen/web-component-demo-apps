import EmbeddedPostgres from "embedded-postgres";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { migrate } from "postgres-migrations";
import pg from "pg";
import { getMigrations } from "better-auth/db/migration";
import { faker } from "@faker-js/faker";
import { SignJWT } from "jose";
import { setTimeout as sleep } from "node:timers/promises";

if (existsSync(".env")) process.loadEnvFile();
const env = process.env,
  dir = resolve("node_modules/.folio"),
  mode = process.argv[2];
function secret(name) {
  const path = dir + "/" + name;
  if (!existsSync(path))
    writeFileSync(path, randomBytes(32).toString("hex"), { mode: 0o600 });
  return readFileSync(path, "utf8");
}
env.PORT = mode === "test" ? "4173" : env.PORT || "3000";
env.HOST = mode === "test" ? "127.0.0.1" : env.HOST || "127.0.0.1";
env.ORIGIN = mode !== "test" && env.ORIGIN ? env.ORIGIN : "http://127.0.0.1:" + env.PORT;
env.BETTER_AUTH_SECRET ||= secret("auth");
const password = secret("db");
if (mode === "test") delete env.DATABASE_URL;
const cluster = env.DATABASE_URL
  ? null
  : new EmbeddedPostgres({
      databaseDir: dir + (mode === "test" ? "/tests" : "/data"),
      user: "postgres",
      password,
      port: 55439,
      persistent: true,
      autoRehydrateSymlinks: true,
      postgresFlags: ["-k", "/tmp", "-h", "127.0.0.1"],
      onLog: () => {},
    });
env.DATABASE_URL ||=
  "postgres://postgres:" + password + "@127.0.0.1:55439/postgres";
const children = [];
function launch(name, args, extra = {}) {
  const child = spawn(name, args, {
    env: { ...env, ...extra },
    stdio: "inherit",
  });
  children.push(child);
  child.once("exit", (code) => {
    if (!closing) stop(code || 1);
  });
}
let closing = false,
  db;
async function stop(code = 0) {
  if (closing) return;
  closing = true;
  // Drain HTTP before closing its service connections.
  for (const child of children.reverse()) {
    if (child.exitCode !== null || child.signalCode !== null) continue;
    const exited = new Promise(resolve => child.once("exit", resolve));
    child.kill("SIGTERM");
    await Promise.race([exited, sleep(3000)]);
  }
  await db?.end();
  await cluster?.stop();
  process.exit(code);
}
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => stop());
async function main() {
  if (cluster) {
    if (
      !existsSync(dir + (mode === "test" ? "/tests" : "/data") + "/PG_VERSION")
    )
      await cluster.initialise();
    await cluster.start();
  }
  const client = new pg.Client({ connectionString: env.DATABASE_URL });
  await client.connect();
  await migrate({ client }, resolve("web/migrations"));
  const { auth, db: pool } = await import("./src/lib/server/auth.js");
  db = pool;
  await (await getMigrations(auth.options)).runMigrations();
  for (const role of ["curator", "director", "viewer"]) {
    const email = role + "@example.test";
    if (
      !(await db.query('select 1 from "user" where email=$1', [email])).rowCount
    ) {
      await auth.api.signUpEmail({
        body: { email, password: "FolioDemo!42", name: role },
      });
      await db.query('update "user" set role=$1 where email=$2', [role, email]);
    }
  }
  faker.seed(471);
  if (!(await client.query("select 1 from gallery.objects limit 1")).rowCount) {
    const titles = [
      "Café Bleu",
      "Café Noir",
      "ضوء المساء ".repeat(17),
      "海の波",
      "Hà Nội 🌿",
      '<script> & "archive"',
      "שמש",
      "été",
      "A".repeat(60),
    ];
    for (let i = 0; i < 600; i++)
      titles.push(faker.commerce.productAdjective() + " " + faker.word.noun());
    await client.query(
      `insert into gallery.objects
 select i, 'F-'||lpad(i::text,6,'0'), title,case when i%3<>0 then 'Atelier '||i%203 end,
 case when i%5<>0 then 1600+i%420 end, (i-1)%600+1,
 case when i%101=0 then 4000000000 when i<=2 then 950 else (i::bigint*81271)%120000 end,
 lower(translate(normalize(title,NFC),'éàộ','eao'))||' f-'||lpad(i::text,6,'0'),case when i%10=3 then 150 else i%7 end
 from (select i, ($1::text[])[case when i<=9 then i when i%10=0 then 3+(i/10)%7 else 10+i%600 end] title from generate_series(1,100000) i) s`,
      [titles],
    );
  }
  for (let i = 1; i <= 30; i++) {
    const room = Array.from({ length: i === 2 ? 500 : 4 }, (_, j) => ({
      id: j + 1,
      label: "",
    }));
    await client.query(
      `insert into gallery.shows(id,title,status,rooms,starts,ends) values(md5($1::text)::uuid,$2,$3,$4,'2027-01-01','2027-06-30') on conflict do nothing`,
      [
        i,
        i === 1 ? "Tide" : i === 2 ? "Panorama" : "Study " + i,
        i > 25 ? "Submitted" : "Draft",
        JSON.stringify({ "Gallery A": room, "Gallery B": [] }),
      ],
    );
  }
  await client.end();
  if (mode === "seed") return stop();
  const jwt = secret("jwt");
  launch(dir + "/postgrest", [], {
    PGRST_DB_URI: env.DATABASE_URL,
    PGRST_DB_SCHEMAS: "gallery",
    PGRST_SERVER_HOST: "127.0.0.1",
    PGRST_SERVER_PORT: "3417",
    PGRST_JWT_SECRET: jwt,
  });
  launch(dir + "/mailpit", [
    "--listen",
    "127.0.0.1:8126",
    "--smtp",
    "127.0.0.1:11256",
    "--disable-version-check",
  ]);
  env.SERVICE_TOKEN = await new SignJWT({ role: "folio_service" })
    .setProtectedHeader({ alg: "HS256" })
    .sign(new TextEncoder().encode(jwt));
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch("http://127.0.0.1:3417/shows?limit=1", {
        headers: { authorization: "Bearer " + env.SERVICE_TOKEN },
      });
      if (res.ok) break;
      if (i === 79) throw Error(await res.text());
    } catch (e) {
      if (i === 79) throw e;
    }
    await sleep(100);
  }
  launch(process.execPath, ["web/build/index.js"]);
}
main().catch((e) => {
  console.error(e);
  stop(1);
});
