import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { LINK_DURATIONS } from "@/lib/crypto";

export const runtime = "nodejs";

const TOKEN_PREFIX = "s2_";
const TOKEN_PATTERN = /^s2_[A-Za-z0-9_-]{39,3800}$/;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const TOKEN_CONTEXT = Buffer.from("pass-gen/share/s2", "utf8");
const MAX_BODY_BYTES = 4096;

interface SharedPayload {
  empresa: string;
  identificacao: string;
  senha: string;
  createdAt: number;
  expiresAt: number;
}

function reply(body: object, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "CDN-Cache-Control": "no-store",
      "Vercel-CDN-Cache-Control": "no-store",
    },
  });
}

function getEncryptionKey() {
  const value = process.env.SHARE_TOKEN_KEY;
  return value && /^[0-9a-fA-F]{64}$/.test(value) ? Buffer.from(value, "hex") : null;
}

function seal(payload: SharedPayload, key: Buffer) {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(TOKEN_CONTEXT);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return TOKEN_PREFIX + Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

function unseal(token: string, key: Buffer): SharedPayload | null {
  const encoded = token.slice(TOKEN_PREFIX.length);
  const bytes = Buffer.from(encoded, "base64url");
  const headerBytes = IV_BYTES + TAG_BYTES;
  if (bytes.length <= headerBytes || bytes.toString("base64url") !== encoded) return null;

  try {
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
    decipher.setAAD(TOKEN_CONTEXT);
    decipher.setAuthTag(bytes.subarray(IV_BYTES, headerBytes));
    const data = Buffer.concat([decipher.update(bytes.subarray(headerBytes)), decipher.final()]);
    return JSON.parse(data.toString("utf8"));
  } catch {
    return null;
  }
}

async function parseBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const body = await parseBody(request);
  if (!body) return reply({ error: "invalid" }, 400);

  if (body.action === "create") {
    const { empresa, identificacao, senha, durationMinutes } = body;
    const duration = LINK_DURATIONS.find(({ minutes }) => minutes === durationMinutes);
    if (!duration || typeof empresa !== "string" || empresa.length > 160 ||
      typeof identificacao !== "string" || identificacao.length > 160 ||
      typeof senha !== "string" || senha.length < 4 || senha.length > 64) {
      return reply({ error: "invalid" }, 400);
    }

    const key = getEncryptionKey();
    if (!key) return reply({ error: "configuration" }, 503);
    const createdAt = Date.now();
    const expiresAt = createdAt + duration.minutes * 60_000;
    const token = seal({
      empresa: empresa.trim() || "Sem nome",
      identificacao: identificacao.trim(),
      senha,
      createdAt,
      expiresAt,
    }, key);
    return reply({ token, createdAt, expiresAt }, 201);
  }

  const { action, token } = body;
  if ((action !== "status" && action !== "reveal") || typeof token !== "string") {
    return reply({ error: "invalid" }, 400);
  }
  if (/^s1_[A-Za-z0-9_-]{43}$/.test(token)) return reply({ error: "retired" }, 410);
  if (!TOKEN_PATTERN.test(token)) return reply({ error: "invalid" }, 400);

  const key = getEncryptionKey();
  if (!key) return reply({ error: "configuration" }, 503);
  const payload = unseal(token, key);
  if (!payload) return reply({ error: "invalid" }, 400);

  const { senha, empresa, identificacao, createdAt, expiresAt } = payload;
  const serverNow = Date.now();
  if (serverNow >= expiresAt) return reply({ error: "unavailable" }, 410);

  return reply({
    empresa, identificacao, createdAt, expiresAt, remainingMs: expiresAt - serverNow,
    ...(action === "reveal" ? { senha } : {}),
  });
}
