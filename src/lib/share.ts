import type { LinkDurationMinutes } from "@/lib/crypto";

interface ShareStatus {
  empresa: string;
  identificacao: string;
  createdAt: number;
  expiresAt: number;
  remainingMs: number;
  senha?: string;
}

function post(body: object, signal?: AbortSignal) {
  return fetch("/api/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal,
  });
}

export async function createShareLink(
  empresa: string,
  identificacao: string,
  senha: string,
  durationMinutes: LinkDurationMinutes
): Promise<{ token: string; createdAt: number; expiresAt: number }> {
  const response = await post({ action: "create", empresa, identificacao, senha, durationMinutes });
  if (!response.ok) throw new Error("Não foi possível criar o link.");
  return response.json();
}

export async function fetchShare(token: string, action: "status" | "reveal", signal?: AbortSignal): Promise<ShareStatus | null> {
  const started = performance.now();
  const response = await post({ token, action }, signal);
  if (response.status === 410) return null;
  if (!response.ok) throw new Error("Não foi possível consultar o link.");
  const data: ShareStatus = await response.json();
  data.remainingMs -= performance.now() - started;
  return data;
}
