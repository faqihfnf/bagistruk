import { describe, expect, it, vi } from "vitest";
import { SmtpError, type SmtpTransport, dotStuff, sendSmtpMail } from "./smtp";

type Handler = (command: string) => string[];

/** Fake server: answers each command the client writes with the reply lines the handler returns. */
class FakeServer implements SmtpTransport {
  readonly written: string[] = [];
  readonly queue: string[] = ["220 smtp.test ESMTP ready"];
  closed = false;
  private inData = false;

  constructor(private readonly handler: Handler) {}

  async write(data: string) {
    this.written.push(data);
    if (this.inData) {
      this.inData = false;
      this.queue.push("250 2.0.0 queued as ABC123");
      return;
    }
    const command = data.replace(/\r\n$/, "");
    const reply = this.handler(command);
    if (command === "DATA" && reply[0]?.startsWith("354")) this.inData = true;
    this.queue.push(...reply);
  }

  async readLine() {
    const line = this.queue.shift();
    if (line === undefined) throw new Error(`no reply queued after ${this.written.at(-1)}`);
    return line;
  }

  close() {
    this.closed = true;
  }
}

function standardServer(overrides: Record<string, string[]> = {}, ehlo = ["250-smtp.test", "250 AUTH PLAIN LOGIN"]): Handler {
  return (command) => {
    const key = Object.keys(overrides).find((prefix) => command.startsWith(prefix));
    if (key) return overrides[key];
    if (command.startsWith("EHLO")) return ehlo;
    if (command.startsWith("AUTH PLAIN")) return ["235 2.7.0 Authentication successful"];
    if (command.startsWith("MAIL FROM")) return ["250 2.1.0 Ok"];
    if (command.startsWith("RCPT TO")) return ["250 2.1.5 Ok"];
    if (command === "DATA") return ["354 End data with <CR><LF>.<CR><LF>"];
    if (command === "QUIT") return ["221 2.0.0 Bye"];
    return ["500 unexpected"];
  };
}

const options = {
  host: "smtp.test",
  port: 465,
  username: "user@bagistruk.my.id",
  password: "rahasia",
  from: "login@bagistruk.my.id",
  to: "host@example.com",
  message: "Subject: Tes\r\n\r\nIsi\r\n",
  timeoutMs: 2000,
};

describe("sendSmtpMail", () => {
  it("sends one message over implicit TLS with AUTH PLAIN", async () => {
    const server = new FakeServer(standardServer());
    await sendSmtpMail(options, () => server);

    const commands = server.written.map((line) => line.split("\r\n")[0]);
    expect(commands).toEqual([
      "EHLO bagistruk.my.id",
      `AUTH PLAIN ${Buffer.from("\0user@bagistruk.my.id\0rahasia").toString("base64")}`,
      "MAIL FROM:<login@bagistruk.my.id>",
      "RCPT TO:<host@example.com>",
      "DATA",
      "Subject: Tes",
      "QUIT",
    ]);
    expect(server.written[5]).toBe("Subject: Tes\r\n\r\nIsi\r\n.\r\n");
    expect(server.closed).toBe(true);
  });

  it("falls back to AUTH LOGIN", async () => {
    const fallback = standardServer({}, ["250-smtp.test", "250 AUTH LOGIN"]);
    let awaiting: "username" | "password" | null = null;
    const server = new FakeServer((command) => {
      if (awaiting === "username") {
        awaiting = "password";
        return ["334 UGFzc3dvcmQ6"];
      }
      if (awaiting === "password") {
        awaiting = null;
        return ["235 2.7.0 Authentication successful"];
      }
      if (command === "AUTH LOGIN") {
        awaiting = "username";
        return ["334 VXNlcm5hbWU6"];
      }
      return fallback(command);
    });
    await sendSmtpMail(options, () => server);

    expect(server.written.slice(1, 4).map((line) => line.trim())).toEqual([
      "AUTH LOGIN",
      Buffer.from("user@bagistruk.my.id").toString("base64"),
      Buffer.from("rahasia").toString("base64"),
    ]);
  });

  it("reports a rejected login with its stage and code", async () => {
    const server = new FakeServer(standardServer({ "AUTH PLAIN": ["535 5.7.8 Authentication failed"] }));
    const error = (await sendSmtpMail(options, () => server).catch((e: unknown) => e)) as SmtpError;

    expect(error.stage).toBe("auth");
    expect(error.code).toBe(535);
    expect(error.message).not.toContain("rahasia");
    expect(server.closed).toBe(true);
  });

  it("reports a rejected sender separately from a rejected recipient", async () => {
    const sender = (await sendSmtpMail(options, () =>
      new FakeServer(standardServer({ "MAIL FROM": ["553 5.7.1 Sender not owned"] }))
    ).catch((e: unknown) => e)) as SmtpError;
    expect([sender.stage, sender.code]).toEqual(["sender", 553]);

    const recipient = (await sendSmtpMail(options, () =>
      new FakeServer(standardServer({ "RCPT TO": ["550 5.1.1 No such user"] }))
    ).catch((e: unknown) => e)) as SmtpError;
    expect([recipient.stage, recipient.code]).toEqual(["recipient", 550]);
  });

  it("still succeeds when the server hangs up instead of answering QUIT", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const server = new FakeServer(standardServer({ QUIT: [] }));
    await expect(sendSmtpMail(options, () => server)).resolves.toBeUndefined();
  });

  it("gives up after the timeout and closes the connection", async () => {
    const stalled: SmtpTransport & { closed: boolean } = {
      closed: false,
      write: async () => undefined,
      readLine: () => new Promise<string>(() => undefined),
      close() {
        this.closed = true;
      },
    };
    const error = (await sendSmtpMail({ ...options, timeoutMs: 20 }, () => stalled).catch((e: unknown) => e)) as SmtpError;
    expect(error.stage).toBe("timeout");
    expect(stalled.closed).toBe(true);
  });
});

describe("dotStuff", () => {
  it("doubles a leading dot on every line and normalizes line endings", () => {
    expect(dotStuff(".a\n.b\r\nc.")).toBe("..a\r\n..b\r\nc.");
  });
});
