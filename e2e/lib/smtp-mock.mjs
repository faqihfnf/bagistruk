// Implicit-TLS SMTP stand-in for Sumopod; captured mails are served at http://127.0.0.1:4466/emails.
import http from "node:http";
import tls from "node:tls";
import { readFileSync } from "node:fs";

const emails = [];
// run.mjs creates this throwaway self-signed certificate; the app trusts it via NODE_TLS_REJECT_UNAUTHORIZED=0.
const dir = new URL("../.tmp/", import.meta.url);
tls.createServer({ key: readFileSync(new URL("smtp-key.pem", dir)), cert: readFileSync(new URL("smtp-cert.pem", dir)) }, (socket) => {
  let buffer = "";
  let data = null;
  let to = [];
  socket.write("220 mock ESMTP\r\n");
  socket.on("data", (chunk) => {
    buffer += chunk.toString("latin1");
    let i;
    while ((i = buffer.indexOf("\r\n")) >= 0) {
      const line = buffer.slice(0, i);
      buffer = buffer.slice(i + 2);
      if (data !== null) {
        if (line === ".") {
          const raw = data.join("\r\n");
          const text = raw.split(/\r\n\r\n/).slice(1).map((part) => {
            const b64 = part.split("\r\n--")[0].replace(/\r\n/g, "");
            // Invalid base64 characters are skipped, never thrown, so non-base64 parts decode to noise.
            return Buffer.from(b64, "base64").toString("utf8");
          }).join("\n");
          emails.push({ to, raw, text });
          data = null;
          socket.write("250 queued\r\n");
        } else data.push(line.startsWith("..") ? line.slice(1) : line);
        continue;
      }
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === "EHLO") socket.write("250-mock\r\n250 AUTH PLAIN LOGIN\r\n");
      else if (cmd === "AUTH") socket.write("235 ok\r\n");
      else if (cmd === "MAIL") { to = []; socket.write("250 ok\r\n"); }
      else if (cmd === "RCPT") { to.push(line.replace(/.*<|>.*/g, "")); socket.write("250 ok\r\n"); }
      else if (cmd === "DATA") { data = []; socket.write("354 go\r\n"); }
      else if (cmd === "QUIT") { socket.write("221 bye\r\n"); socket.end(); }
      else socket.write("250 ok\r\n");
    }
  });
  socket.on("error", (error) => console.error("smtp socket", error.message));
}).listen(4465, "127.0.0.1");

http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(emails));
}).listen(4466, "127.0.0.1");
console.log("smtp mock on 4465, emails on 4466");
