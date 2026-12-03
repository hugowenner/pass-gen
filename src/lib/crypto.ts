/** Decodificação de links legados e utilitários compartilhados. */

const MINUTE_MS = 60_000;
export const DEFAULT_LINK_DURATION_MINUTES = 24 * 60;

export const LINK_DURATIONS = [
  { minutes: 15, label: "15 minutos" },
  { minutes: 60, label: "1 hora" },
  { minutes: 360, label: "6 horas" },
  { minutes: 720, label: "12 horas" },
  { minutes: DEFAULT_LINK_DURATION_MINUTES, label: "24 horas" },
  { minutes: 7 * 24 * 60, label: "7 dias" },
] as const;

export type LinkDurationMinutes = (typeof LINK_DURATIONS)[number]["minutes"];

export interface SharedPassword {
  empresa: string;
  identificacao: string;
  senha: string;
  createdAt: number; // epoch ms
  durationMinutes?: LinkDurationMinutes;
}

export interface RevealResult {
  empresa: string;
  identificacao: string;
  senha: string;
  createdAt: number;
  expiresAt: number;
  expired: boolean;
}

function base64ToBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function fromUrlSafeBase64(input: string): string {
  let base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  return base64;
}

/**
 * Descriptografa o token e verifica o prazo de visualização no site.
 * Lança erro se o token estiver corrompido/inválido.
 */
export async function revealSharedPassword(token: string): Promise<RevealResult> {
  let jsonBytes: Uint8Array | null = null;
  let rawKey: Uint8Array | null = null;
  let iv: Uint8Array | null = null;
  let ciphertext: Uint8Array | null = null;
  let plaintext: ArrayBuffer | null = null;

  try {
    if (!token || typeof token !== "string") {
      throw new Error("Token inválido ou inexistente.");
    }

    jsonBytes = base64ToBuffer(fromUrlSafeBase64(token));
    const json = new TextDecoder().decode(jsonBytes);

    let parsed: { k?: string; iv?: string; c?: string };
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("Formato de token corrompido.");
    }

    if (!parsed || !parsed.k || !parsed.iv || !parsed.c) {
      throw new Error("Token incompleto ou inválido.");
    }

    rawKey = base64ToBuffer(parsed.k);
    iv = base64ToBuffer(parsed.iv);
    ciphertext = base64ToBuffer(parsed.c);

    const key = await crypto.subtle.importKey("raw", rawKey as BufferSource, "AES-GCM", false, [
      "decrypt",
    ]);

    plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );

    const payload = JSON.parse(new TextDecoder().decode(plaintext)) as SharedPassword;

    if (!payload || !Number.isFinite(payload.createdAt) || !payload.empresa) {
      throw new Error("Dados decodificados inválidos.");
    }

    const durationMinutes =
      payload.durationMinutes === undefined ? DEFAULT_LINK_DURATION_MINUTES : payload.durationMinutes;
    if (!LINK_DURATIONS.some((duration) => duration.minutes === durationMinutes)) {
      throw new Error("Prazo de visualização inválido.");
    }

    const expiresAt = payload.createdAt + durationMinutes * MINUTE_MS;
    const expired = Date.now() >= expiresAt;

    return {
      empresa: payload.empresa,
      identificacao: payload.identificacao ?? "",
      senha: expired ? "" : payload.senha,
      createdAt: payload.createdAt,
      expiresAt,
      expired,
    };
  } catch (error) {
    throw new Error(
      "Falha ao descriptografar: " + (error instanceof Error ? error.message : "Erro interno.")
    );
  } finally {
    // Sobrescrever buffers na memória por razões de segurança
    if (jsonBytes) jsonBytes.fill(0);
    if (rawKey) rawKey.fill(0);
    if (iv) iv.fill(0);
    if (ciphertext) ciphertext.fill(0);
    if (plaintext) new Uint8Array(plaintext).fill(0);
  }
}

/**
 * Copia um texto para a área de transferência.
 */
export async function copyClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Formata o tempo restante até a expiração (ex: "23h 59min").
 */
export function formatRemaining(msRemaining: number): string {
  if (msRemaining <= 0) return "Expirado";
  const totalMinutes = Math.ceil(msRemaining / MINUTE_MS);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor(totalMinutes / 60);
  if (days > 0) return hours % 24 ? days + "d " + (hours % 24) + "h" : days + "d";
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}min`;
}

/**
 * Formata uma data/hora no padrão "DD/MM/AAAA às HH:MM".
 */
export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const dataStr = date.toLocaleDateString("pt-BR");
  const horaStr = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${dataStr} às ${horaStr}`;
}

/**
 * Encurta visualmente um link para exibição, mantendo o link real intacto
 * (usado apenas para copiar/abrir). Ex: .../view#eyJrIjoi…9In0
 */
export function truncateLink(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hash) {
      const token = parsed.hash.replace(/^#/, "");
      const base = `${parsed.origin}${parsed.pathname}#`;
      if (token.length <= 16) return `${base}${token}`;
      return `${base}${token.slice(0, 8)}…${token.slice(-6)}`;
    }
    const segments = parsed.pathname.split("/");
    const token = segments.pop() ?? "";
    const base = `${parsed.origin}${segments.join("/")}/`;
    if (token.length <= 16) return `${base}${token}`;
    return `${base}${token.slice(0, 8)}…${token.slice(-6)}`;
  } catch {
    return url;
  }
}
