"use client";

import { useEffect, useState } from "react";
import {
  EXPIRATION_MS,
  copyClipboard,
  formatDateTime,
  formatRemaining,
  revealSharedPassword,
} from "@/lib/crypto";
import Toast, { ToastState } from "@/components/Toast";
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconLock,
} from "@/components/Icons";

type ViewState =
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "expired"; empresa: string }
  | {
      status: "ready";
      empresa: string;
      identificacao: string;
      senha: string;
      createdAt: number;
    };

function Spinner({ dark = false }: { dark?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`h-4 w-4 animate-spin rounded-full border-2 ${
        dark ? "border-ramo-ink/30 border-t-ramo-ink" : "border-white/30 border-t-white"
      }`}
    />
  );
}

export default function PasswordViewer() {
  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [revealed, setRevealed] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hideCountdown, setHideCountdown] = useState<number | null>(null);

  function notify(kind: ToastState["kind"], message: string) {
    setToast({ kind, message });
    setTimeout(() => setToast(null), 2600);
  }

  // 1. Obter o token do hash da URL no cliente
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) {
      setState({ status: "invalid" });
      return;
    }

    revealSharedPassword(hash)
      .then((result) => {
        if (result.expired) {
          setState({ status: "expired", empresa: result.empresa });
        } else {
          setState({
            status: "ready",
            empresa: result.empresa,
            identificacao: result.identificacao,
            senha: result.senha,
            createdAt: result.createdAt,
          });
        }
      })
      .catch(() => setState({ status: "invalid" }));
  }, []);

  // 2. Monitorar e verificar ativamente a expiração da senha
  useEffect(() => {
    if (state.status !== "ready") return;

    const id = setInterval(() => {
      const currentNow = Date.now();
      setNow(currentNow);

      if (currentNow - state.createdAt > EXPIRATION_MS) {
        // Zera o estado da senha imediatamente ao expirar em tempo de execução
        setState({ status: "expired", empresa: state.empresa });
        setRevealed(false);
      }
    }, 5000);

    return () => clearInterval(id);
  }, [state]);

  // 3. Temporizador de auto-ocultação da senha (30 segundos)
  useEffect(() => {
    if (!revealed) {
      setHideCountdown(null);
      return;
    }

    setHideCountdown(30);
    const interval = setInterval(() => {
      setHideCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(interval);
          setRevealed(false);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [revealed]);

  function handleReveal() {
    setRevealing(true);
    setTimeout(() => {
      setRevealed(true);
      setRevealing(false);
    }, 350);
  }

  function handleHide() {
    setRevealed(false);
  }

  async function handleCopy(senha: string) {
    const ok = await copyClipboard(senha);
    if (ok) {
      setCopied(true);
      notify("success", "Senha copiada! Será apagada do clipboard em 30s.");
      setTimeout(() => setCopied(false), 1800);

      // Limpeza agendada do clipboard após 30 segundos
      setTimeout(async () => {
        try {
          await copyClipboard("");
          notify("success", "Clipboard limpo por segurança.");
        } catch {
          // Falha aceitável caso a página perca o foco
        }
      }, 30000);
    } else {
      notify("error", "Não foi possível copiar.");
    }
  }

  if (state.status === "loading") {
    return (
      <div className="ramo-glass-card flex items-center justify-center gap-2.5 rounded-2xl p-8 text-sm text-ramo-muted">
        <Spinner />
        <span>Carregando...</span>
      </div>
    );
  }

  if (state.status === "invalid") {
    return (
      <div
        role="alert"
        className="animate-fade-up flex items-center justify-center gap-2.5 rounded-2xl border border-ramo-critical/40 bg-ramo-critical/10 p-8 text-sm font-medium text-ramo-critical-text"
      >
        <IconAlert className="h-5 w-5 shrink-0" />
        <span>Link inválido ou corrompido.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="animate-fade-up ramo-glass-card rounded-2xl p-5 sm:p-6">
        <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-ramo-fg">
          <IconLock className="h-4 w-4 shrink-0 text-ramo-lime" />
          <span>Senha protegida</span>
        </h2>

        <dl className="mb-5 divide-y divide-ramo-border rounded-xl border border-ramo-border bg-ramo-bg/70 text-sm">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-ramo-muted">Empresa</dt>
            <dd className="truncate font-medium text-ramo-fg">{state.empresa}</dd>
          </div>
          {state.status === "ready" && state.identificacao && (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-ramo-muted">Identificação</dt>
              <dd className="truncate font-medium text-ramo-fg">{state.identificacao}</dd>
            </div>
          )}
        </dl>

        {state.status === "expired" ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-ramo-warning/40 bg-ramo-warning/10 px-4 py-3 text-sm font-medium text-ramo-warning"
          >
            <IconClock className="h-4 w-4 shrink-0" />
            <span>Este link expirou.</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ramo-faint">
                Senha
              </label>
              <code className="block break-all rounded-xl border border-ramo-border-strong bg-ramo-bg px-4 py-3.5 font-mono text-base leading-relaxed tracking-wide text-ramo-lime sm:text-lg">
                {revealed ? state.senha : "█".repeat(Math.max(state.senha.length, 10))}
              </code>
            </div>

            {!revealed ? (
              <button
                type="button"
                onClick={handleReveal}
                disabled={revealing}
                className="ramo-press flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ramo-lime text-sm font-semibold text-ramo-ink transition hover:bg-ramo-lime-hover disabled:cursor-not-allowed disabled:opacity-70"
              >
                {revealing ? (
                  <Spinner dark />
                ) : (
                  <IconEye className="h-4 w-4 shrink-0" />
                )}
                <span>Mostrar senha</span>
              </button>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleHide}
                  className="ramo-press inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-ramo-border-strong bg-ramo-raised px-4 text-sm font-medium text-ramo-fg transition hover:border-ramo-faint hover:bg-[#262626]"
                >
                  <IconEyeOff className="h-4 w-4 shrink-0 text-ramo-muted" />
                  <span>Ocultar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(state.senha)}
                  className={`ramo-press inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-sm font-semibold transition ${
                    copied
                      ? "border border-ramo-success/50 bg-ramo-success/15 text-ramo-success"
                      : "bg-ramo-lime text-ramo-ink hover:bg-ramo-lime-hover"
                  }`}
                >
                  {copied ? (
                    <>
                      <IconCheck className="h-4 w-4 shrink-0" />
                      <span>Copiada</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="h-4 w-4 shrink-0" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {revealed && hideCountdown !== null && (
              <p className="tabular flex items-center justify-center gap-1.5 text-center text-xs text-ramo-muted">
                <IconClock className="h-3.5 w-3.5 shrink-0 text-ramo-faint" />
                <span>A senha será ocultada automaticamente em {hideCountdown}s.</span>
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-ramo-border bg-ramo-bg/70 px-4 py-3 text-xs min-[360px]:grid-cols-2">
              <div>
                <span className="flex items-center gap-1 text-ramo-faint">
                  <IconClock className="h-3.5 w-3.5 shrink-0" />
                  <span>Expira em</span>
                </span>
                <span className="tabular mt-0.5 block font-medium text-ramo-fg">
                  {formatRemaining(EXPIRATION_MS - (now - state.createdAt))}
                </span>
              </div>
              <div className="min-[360px]:text-right">
                <span className="block text-ramo-faint">Criado em</span>
                <span className="tabular mt-0.5 block font-medium text-ramo-fg">
                  {formatDateTime(state.createdAt)}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      <Toast toast={toast} />
    </div>
  );
}
