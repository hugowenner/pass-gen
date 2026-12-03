"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  copyClipboard,
  formatDateTime,
  formatRemaining,
  revealSharedPassword,
} from "@/lib/crypto";
import PasswordMask from "@/components/PasswordMask";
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
      expiresAt: number;
    };

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
    />
  );
}

export default function PasswordViewer() {
  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [hideCountdown, setHideCountdown] = useState<number | null>(null);
  const visibilityButtonRef = useRef<HTMLButtonElement>(null);
  const copyButtonRef = useRef<HTMLButtonElement>(null);

  function notify(kind: ToastState["kind"], message: string) {
    setToast({ kind, message });
  }

  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timeout);
  }, [toast]);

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
            expiresAt: result.expiresAt,
          });
        }
      })
      .catch(() => setState({ status: "invalid" }));
  }, []);

  const checkExpiration = useCallback(() => {
    if (state.status !== "ready") return true;
    const currentNow = Date.now();
    setNow(currentNow);
    if (currentNow < state.expiresAt) return false;

    setState({ status: "expired", empresa: state.empresa });
    setRevealed(false);
    return true;
  }, [state]);

  useEffect(() => {
    if (state.status !== "ready" || checkExpiration()) return;

    let timeout: ReturnType<typeof setTimeout>;
    function checkAndSchedule() {
      clearTimeout(timeout);
      if (state.status !== "ready" || checkExpiration()) return;
      timeout = setTimeout(checkAndSchedule, Math.max(0, state.expiresAt - Date.now()));
    }

    checkAndSchedule();
    const interval = setInterval(checkExpiration, 5000);
    document.addEventListener("visibilitychange", checkAndSchedule);
    window.addEventListener("focus", checkAndSchedule);
    window.addEventListener("pageshow", checkAndSchedule);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", checkAndSchedule);
      window.removeEventListener("focus", checkAndSchedule);
      window.removeEventListener("pageshow", checkAndSchedule);
    };
  }, [state, checkExpiration]);

  // 3. Temporizador de auto-ocultação da senha (30 segundos)
  useEffect(() => {
    if (!revealed) {
      setHideCountdown(null);
      return;
    }

    const deadline = Date.now() + 30_000;
    setHideCountdown(30);
    function updateVisibility() {
      const remaining = deadline - Date.now();
      if (remaining > 0) {
        setHideCountdown(Math.ceil(remaining / 1000));
        return;
      }

      if (document.activeElement === copyButtonRef.current) {
        visibilityButtonRef.current?.focus();
      }
      setRevealed(false);
    }
    const interval = setInterval(updateVisibility, 1000);
    const timeout = setTimeout(updateVisibility, 30_000);
    document.addEventListener("visibilitychange", updateVisibility);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, [revealed]);

  async function handleCopy(senha: string) {
    if (checkExpiration()) return;
    const ok = await copyClipboard(senha);
    if (ok) {
      setCopied(true);
      notify("success", "Senha copiada.");
      setTimeout(() => setCopied(false), 1800);
    } else {
      setCopied(false);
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
            <span>A visualização no site expirou.</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ramo-faint">
                Senha
              </label>
              <code className="block break-all rounded-xl border border-ramo-border-strong bg-ramo-bg px-4 py-3.5 font-mono text-base leading-relaxed tracking-wide text-ramo-lime sm:text-lg">
                {revealed ? state.senha : <PasswordMask />}
              </code>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                ref={visibilityButtonRef}
                type="button"
                onClick={() => {
                  if (!checkExpiration()) setRevealed((visible) => !visible);
                }}
                className={"ramo-press inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-sm font-semibold transition " + (
                  revealed
                    ? "border border-ramo-border-strong bg-ramo-raised text-ramo-fg hover:border-ramo-faint hover:bg-[#262626]"
                    : "bg-ramo-lime text-ramo-ink hover:bg-ramo-lime-hover"
                )}
              >
                {revealed ? <IconEyeOff className="h-4 w-4 shrink-0" /> : <IconEye className="h-4 w-4 shrink-0" />}
                <span>{revealed ? "Ocultar" : "Mostrar senha"}</span>
              </button>
              {revealed && (
                <button
                  type="button"
                  ref={copyButtonRef}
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
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <IconCopy className="h-4 w-4 shrink-0" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              )}
            </div>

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
                  <span>Visualização disponível por</span>
                </span>
                <span className="tabular mt-0.5 block font-medium text-ramo-fg">
                  {formatRemaining(state.expiresAt - now)}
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
        <p className="mt-4 text-xs leading-relaxed text-ramo-muted">Mesmo após o prazo de visualização no site, uma cópia do link completo permite recuperar a senha. Trate o link como uma credencial.</p>
      </section>

      <Toast toast={toast} />
    </div>
  );
}
