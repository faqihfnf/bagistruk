// Local stand-in for Neon's HTTP SQL endpoint (backed by PGlite) and Sumopod's chat API.
// Started by run.mjs; /sql-direct lets suites read or seed the database.
import http from "node:http";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { receipt } from "./helpers.mjs";

// Usage: node mock-backend.mjs <migration.sql>... <port>
const args = process.argv.slice(2);
const PORT = Number(args.pop() ?? 4545);
const db = new PGlite();
for (const migrationPath of args) {
  for (const statement of readFileSync(migrationPath, "utf8").split("--> statement-breakpoint")) {
    if (statement.trim()) await db.exec(statement);
  }
}

// Neon answers in raw text; hand every value back untouched so the driver parses it itself.
const OIDS = [16, 17, 20, 21, 23, 25, 26, 114, 700, 701, 1042, 1043, 1082, 1083, 1114, 1184, 1186, 1700, 2950, 3802,
  1000, 1005, 1007, 1009, 1015, 1016, 1021, 1022, 1115, 1182, 1185, 1231, 2951, 199, 3807];
const parsers = Object.fromEntries(OIDS.map((oid) => [oid, (value) => value]));
const log = [];

async function run(target, q) {
  const res = await target.query(q.query, q.params ?? [], { rowMode: "array", parsers });
  log.push(q.query.slice(0, 80));
  return {
    command: q.query.trim().split(/\s+/)[0].toUpperCase(),
    rowCount: res.affectedRows ?? res.rows.length,
    fields: res.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
    rows: res.rows.map((row) => row.map((v) => (v === null ? null : typeof v === "string" ? v : String(v)))),
  };
}

const readBody = (req) => new Promise((resolve) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => resolve(s)); });
const send = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };

http.createServer(async (req, res) => {
  try {
    if (req.url === "/health") return send(res, 200, { ok: true, queries: log.length });
    if (req.url === "/sql-direct" && req.method === "POST") {
      const body = JSON.parse(await readBody(req));
      const out = await db.query(body.query, body.params ?? []);
      return send(res, 200, out.rows);
    }
    if (req.url === "/sql" && req.method === "POST") {
      const body = JSON.parse(await readBody(req));
      try {
        if (Array.isArray(body.queries)) {
          const results = await db.transaction(async (tx) => {
            const out = [];
            for (const q of body.queries) out.push(await run(tx, q));
            return out;
          });
          return send(res, 200, { results });
        }
        return send(res, 200, await run(db, body));
      } catch (error) {
        console.error("SQL error:", error.message, "\n", JSON.stringify(body).slice(0, 400));
        return send(res, 400, { message: error.message, code: error.code });
      }
    }
    if (req.url === "/v1/chat/completions" && req.method === "POST") {
      const body = JSON.parse(await readBody(req));
      if (!JSON.stringify(body).includes("data:image/")) return send(res, 400, { error: "no image" });
      return send(res, 200, { choices: [{ message: { content: JSON.stringify(receipt) } }] });
    }
    send(res, 404, { error: "not found" });
  } catch (error) {
    console.error(error);
    send(res, 500, { message: String(error) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`mock backend on ${PORT}`));
