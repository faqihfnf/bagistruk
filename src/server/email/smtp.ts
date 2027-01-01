import tls from "node:tls";

/**
 * Minimal SMTP submission client for one message per connection, over implicit TLS (port 465).
 * node:tls runs both under `next dev` (Node) and on Cloudflare Workers with nodejs_compat, so
 * the same code path is exercised locally and in production. STARTTLS (587) is deliberately not
 * supported: on Workers node:tls cannot upgrade a socket that is already open, so it would pass
 * locally and fail after deploy. Workers also block port 25.
 */

export type SmtpStage = "connect" | "greeting" | "auth" | "sender" | "recipient" | "data" | "timeout";

export class SmtpError extends Error {
  readonly stage: SmtpStage;
  /** Three-digit SMTP reply code, when the server answered. */
  readonly code: number | undefined;

  constructor(stage: SmtpStage, message: string, code?: number, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "SmtpError";
    this.stage = stage;
    this.code = code;
  }
}

/** Line-oriented connection; the real one wraps a TLS socket, tests pass a scripted fake. */
export interface SmtpTransport {
  write(data: string): Promise<void>;
  readLine(): Promise<string>;
  close(): void;
}

class TlsTransport implements SmtpTransport {
  private readonly socket: tls.TLSSocket;
  private buffer = "";
  private readonly lines: string[] = [];
  private waiter: { resolve: (line: string) => void; reject: (error: Error) => void } | null = null;
  private failure: Error | null = null;

  constructor(
    private readonly host: string,
    port: number
  ) {
    this.socket = tls.connect({ host, port, servername: host });
    this.socket.on("data", this.onData);
    this.socket.on("error", this.onError);
    this.socket.on("close", this.onClose);
  }

  private readonly onData = (chunk: Buffer | string) => {
    this.buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
    let end = this.buffer.indexOf("\r\n");
    while (end !== -1) {
      this.lines.push(this.buffer.slice(0, end));
      this.buffer = this.buffer.slice(end + 2);
      end = this.buffer.indexOf("\r\n");
    }
    if (this.waiter && this.lines.length > 0) {
      const { resolve } = this.waiter;
      this.waiter = null;
      resolve(this.lines.shift() as string);
    }
  };

  private readonly onError = (error: Error) => {
    this.fail(new SmtpError("connect", `Koneksi TLS ke server SMTP ${this.host} gagal: ${error.message}`, undefined, { cause: error }));
  };

  private readonly onClose = () => {
    this.fail(new SmtpError("connect", `Server SMTP ${this.host} menutup koneksi.`));
  };

  private fail(error: Error) {
    if (this.failure) return;
    this.failure = error;
    this.waiter?.reject(error);
    this.waiter = null;
  }

  readLine(): Promise<string> {
    const line = this.lines.shift();
    if (line !== undefined) return Promise.resolve(line);
    if (this.failure) return Promise.reject(this.failure);
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
    });
  }

  write(data: string): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    return new Promise((resolve, reject) => {
      this.socket.write(data, (error) => (error ? reject(error) : resolve()));
    });
  }

  close() {
    this.socket.off("data", this.onData);
    this.socket.off("close", this.onClose);
    this.socket.off("error", this.onError);
    // A reset while tearing down after QUIT is expected; log it instead of crashing the request.
    this.socket.on("error", (error) => console.warn(`[email] Koneksi SMTP ${this.host} ditutup dengan error.`, error));
    this.socket.destroy();
  }
}

interface Reply {
  code: number;
  lines: string[];
}

async function readReply(transport: SmtpTransport, stage: SmtpStage): Promise<Reply> {
  const lines: string[] = [];
  for (;;) {
    const line = await transport.readLine();
    const match = /^(\d{3})([ -])(.*)$/.exec(line);
    if (!match) throw new SmtpError(stage, `Balasan server SMTP tidak dikenali: ${line.slice(0, 120)}`);
    lines.push(match[3]);
    if (match[2] === " ") return { code: Number(match[1]), lines };
  }
}

async function expect(transport: SmtpTransport, stage: SmtpStage, accepted: number[], command?: string): Promise<Reply> {
  if (command !== undefined) await transport.write(`${command}\r\n`);
  const reply = await readReply(transport, stage);
  if (!accepted.includes(reply.code)) {
    throw new SmtpError(stage, `Server SMTP membalas ${reply.code} ${reply.lines.join(" ").slice(0, 200)}`, reply.code);
  }
  return reply;
}

function authMechanisms(ehlo: Reply): string[] {
  const auth = ehlo.lines
    .slice(1)
    .map((line) => line.toUpperCase())
    .find((line) => line.startsWith("AUTH ") || line.startsWith("AUTH="));
  return auth ? auth.slice(5).split(/\s+/) : [];
}

const base64 = (value: string) => Buffer.from(value, "utf8").toString("base64");

/** Lines that start with a dot get a second one, so the body cannot end the DATA early. */
export function dotStuff(message: string): string {
  return message.replace(/\r?\n/g, "\r\n").replace(/(^|\r\n)\./g, "$1..");
}

export interface SmtpSendOptions {
  host: string;
  port: number;
  username: string;
  password: string;
  /** Envelope sender (MAIL FROM); its domain is also the name sent with EHLO. */
  from: string;
  to: string;
  /** Full RFC 5322 message from buildMessage. */
  message: string;
  timeoutMs: number;
}

async function converse(transport: SmtpTransport, options: SmtpSendOptions): Promise<void> {
  await expect(transport, "greeting", [220]);
  const ehlo = await expect(transport, "greeting", [250], `EHLO ${options.from.split("@")[1] ?? "localhost"}`);

  const mechanisms = authMechanisms(ehlo);
  if (mechanisms.includes("PLAIN")) {
    await expect(transport, "auth", [235], `AUTH PLAIN ${base64(`\0${options.username}\0${options.password}`)}`);
  } else if (mechanisms.includes("LOGIN")) {
    await expect(transport, "auth", [334], "AUTH LOGIN");
    await expect(transport, "auth", [334], base64(options.username));
    await expect(transport, "auth", [235], base64(options.password));
  } else {
    throw new SmtpError("auth", "Server SMTP tidak menawarkan AUTH PLAIN atau AUTH LOGIN.");
  }

  await expect(transport, "sender", [250], `MAIL FROM:<${options.from}>`);
  await expect(transport, "recipient", [250, 251], `RCPT TO:<${options.to}>`);
  await expect(transport, "data", [354], "DATA");
  const body = dotStuff(options.message);
  await transport.write(`${body}${body.endsWith("\r\n") ? "" : "\r\n"}.\r\n`);
  await expect(transport, "data", [250]);

  // The message is already accepted; a failed QUIT only means the server hung up first.
  await expect(transport, "data", [221], "QUIT").catch((error: unknown) => {
    console.warn("[email] QUIT SMTP tidak dibalas, email sudah diterima server.", error);
  });
}

/** Real connection over implicit TLS. */
export function openTlsTransport(host: string, port: number): SmtpTransport {
  return new TlsTransport(host, port);
}

export async function sendSmtpMail(
  options: SmtpSendOptions,
  open: (host: string, port: number) => SmtpTransport = openTlsTransport
): Promise<void> {
  const transport = open(options.host, options.port);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new SmtpError("timeout", `Server SMTP ${options.host} tidak merespons dalam ${options.timeoutMs / 1000} detik.`)),
      options.timeoutMs
    );
  });
  try {
    await Promise.race([converse(transport, options), timeout]);
  } finally {
    clearTimeout(timer);
    transport.close();
  }
}
