// Runs the browser suites against a production build (`next start`) with every outside service
// replaced locally: PGlite for Neon, a fake Sumopod, an SMTP server, and stubbed R2 deletes.
//
//   node run.mjs                 every suite in suites/
//   node run.mjs hero-auth loop  only these suites
//   node run.mjs --build ...     run `npm run build` first
//
// Nothing here touches the real database, bucket, or email account: all env values are fakes.
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, readdirSync } from "node:fs";
import net from "node:net";
import { fileURLToPath, pathToFileURL } from "node:url";

const E2E = fileURLToPath(new URL("./", import.meta.url));
const ROOT = fileURLToPath(new URL("../", import.meta.url));
const TMP = fileURLToPath(new URL("./.tmp/", import.meta.url));
const PORTS = { app: 3123, backend: 4545, smtp: 4465, mailbox: 4466 };

const args = process.argv.slice(2);
const build = args.includes("--build");
const wanted = args.filter((arg) => !arg.startsWith("--"));
const listScripts = (folder) =>
  readdirSync(new URL(`./${folder}/`, import.meta.url))
    .filter((file) => file.endsWith(".mjs"))
    .map((file) => file.replace(/\.mjs$/, ""))
    .sort();
const allSuites = listScripts("suites");
const unknown = wanted.filter((name) => !allSuites.includes(name));
if (unknown.length) fail(`Suite tidak dikenal: ${unknown.join(", ")}. Pilihan: ${allSuites.join(", ")}`);
const suites = wanted.length ? wanted : allSuites;
const scriptPath = (name) => `${E2E}suites/${name}.mjs`;

function fail(message) {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

const portFree = (port) =>
  new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, "127.0.0.1");
  });

async function waitForPort(port, label, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) fail(`${label} berhenti sebelum siap (kode ${child.exitCode}). Lihat log di .tmp/.`);
    const open = await new Promise((resolve) => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => (socket.destroy(), resolve(true)));
      socket.once("error", () => resolve(false));
    });
    if (open) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  fail(`${label} tidak siap di port ${port} setelah 60 detik.`);
}

/** Git for Windows ships openssl outside PATH; try the usual places. */
function findOpenssl() {
  const candidates = ["openssl", "C:/Program Files/Git/usr/bin/openssl.exe", "C:/Program Files/Git/mingw64/bin/openssl.exe"];
  return candidates.find((bin) => spawnSync(bin, ["version"], { stdio: "ignore" }).status === 0);
}

function ensureSmtpCertificate() {
  const key = `${TMP}smtp-key.pem`;
  const cert = `${TMP}smtp-cert.pem`;
  if (existsSync(key) && existsSync(cert)) return;
  const openssl = findOpenssl();
  if (!openssl) fail("openssl tidak ditemukan. Pasang Git for Windows atau OpenSSL, lalu jalankan lagi.");
  const result = spawnSync(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "3650", "-subj", "/CN=localhost"], { stdio: "pipe" });
  if (result.status !== 0) fail(`Gagal membuat sertifikat SMTP uji:\n${result.stderr}`);
}

const children = [];
function start(label, command, commandArgs, options = {}) {
  const log = `${TMP}${label}.log`;
  const child = spawn(command, commandArgs, { ...options, stdio: ["ignore", "pipe", "pipe"] });
  const out = createWriteStream(log);
  child.stdout.pipe(out);
  child.stderr.pipe(out);
  children.push(child);
  return child;
}

function stopAll() {
  for (const child of children) if (child.exitCode === null) child.kill();
}
process.on("exit", stopAll);
process.on("SIGINT", () => process.exit(130));

// ---------------------------------------------------------------------------------------------

mkdirSync(TMP, { recursive: true });

if (!existsSync(`${E2E}node_modules/playwright`)) fail("Dependensi e2e belum terpasang. Jalankan: cd e2e && npm install && npx playwright install chromium");

if (build) {
  console.log("• npm run build");
  const result = spawnSync("npm", ["run", "build"], { cwd: ROOT, stdio: "inherit", shell: true });
  if (result.status !== 0) fail("Build gagal.");
}
if (!existsSync(`${ROOT}.next/BUILD_ID`)) fail("Belum ada build produksi. Jalankan `npm run build` di root, atau pakai `node run.mjs --build`.");

for (const [name, port] of Object.entries(PORTS)) {
  if (!(await portFree(port))) fail(`Port ${port} (${name}) sedang dipakai. Matikan proses itu dulu.`);
}

ensureSmtpCertificate();

const migrations = readdirSync(`${ROOT}drizzle`)
  .filter((file) => file.endsWith(".sql"))
  .sort()
  .map((file) => `${ROOT}drizzle/${file}`);

console.log("• menyalakan mock backend, SMTP, dan next start");
const backend = start("mock-backend", process.execPath, [`${E2E}lib/mock-backend.mjs`, ...migrations, String(PORTS.backend)], { cwd: E2E });
const smtp = start("smtp-mock", process.execPath, [`${E2E}lib/smtp-mock.mjs`], { cwd: E2E });
await waitForPort(PORTS.backend, "Mock backend", backend);
await waitForPort(PORTS.mailbox, "SMTP mock", smtp);

const appOrigin = `http://localhost:${PORTS.app}`;
// Every key the app reads is set here, so values from the developer's own .env never leak in
// (Next only fills in keys the process does not already have).
const appEnv = {
  ...process.env,
  NODE_OPTIONS: `--import ${pathToFileURL(`${E2E}lib/preload.mjs`).href}`,
  DATABASE_URL: "postgresql://e2e:e2e@ep-e2e.localtest.me/neondb?sslmode=require",
  DATABASE_URL_UNPOOLED: "postgresql://e2e:e2e@ep-e2e.localtest.me/neondb?sslmode=require",
  R2_ACCOUNT_ID: "e2eaccount",
  R2_ACCESS_KEY_ID: "e2ekey",
  R2_SECRET_ACCESS_KEY: "e2esecret",
  R2_BUCKET_NAME: "bagistruk-receipts",
  SUMOPOD_API_KEY: "e2e-key",
  SUMOPOD_BASE_URL: `http://127.0.0.1:${PORTS.backend}/v1`,
  SUMOPOD_VISION_MODEL: "gemini/e2e",
  PUBLIC_APP_URL: appOrigin,
  BETTER_AUTH_URL: appOrigin,
  BETTER_AUTH_SECRET: "e2e-secret-with-more-than-32-characters!",
  GOOGLE_CLIENT_ID: "e2e-client.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "e2e-google-secret",
  SMTP_HOST: "localhost",
  SMTP_PORT: String(PORTS.smtp),
  SMTP_USERNAME: "e2e",
  SMTP_PASSWORD: "e2e",
  EMAIL_FROM: "BagiStruk <login@bagistruk.test>",
  NODE_TLS_REJECT_UNAUTHORIZED: "0",
  // Cloudflare's test keys: the widget always passes.
  TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
};
const app = start("next", process.execPath, [`${ROOT}node_modules/next/dist/bin/next`, "start", "-p", String(PORTS.app)], { cwd: ROOT, env: appEnv });
await waitForPort(PORTS.app, "next start", app);

/**
 * Runs one suite, echoing its output. It fails on a non-zero exit (a crash or an explicit exit
 * code) or on any line starting with FAIL, the marker every suite prints for a failed check.
 */
function runSuite(suite) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath(suite)], { cwd: E2E, env: { ...process.env, BASE: appOrigin } });
    let failedChecks = 0;
    let pending = "";
    const onData = (chunk, stream) => {
      stream.write(chunk);
      pending += chunk.toString();
      const lines = pending.split("\n");
      pending = lines.pop();
      failedChecks += lines.filter((line) => /^\s*FAIL\b/.test(line)).length;
    };
    child.stdout.on("data", (chunk) => onData(chunk, process.stdout));
    child.stderr.on("data", (chunk) => onData(chunk, process.stderr));
    const timer = setTimeout(() => child.kill(), 10 * 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      if (/^\s*FAIL\b/.test(pending)) failedChecks++;
      resolve({ ok: code === 0 && failedChecks === 0, code, failedChecks });
    });
  });
}

const results = [];
for (const suite of suites) {
  console.log(`\n━━ ${suite}`);
  const started = Date.now();
  const outcome = await runSuite(suite);
  results.push({ suite, ...outcome, seconds: Math.round((Date.now() - started) / 1000) });
}

stopAll();
console.log("\nRingkasan:");
for (const { suite, ok, code, failedChecks, seconds } of results) {
  const why = ok ? "" : failedChecks ? `, ${failedChecks} cek gagal` : `, keluar dengan kode ${code}`;
  console.log(`  ${ok ? "✔" : "✖"} ${suite} (${seconds} dtk${why})`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\n${failed} suite gagal. Screenshot dan log ada di e2e/.tmp/.` : "\nSemua suite lulus.");
process.exit(failed ? 1 : 0);
