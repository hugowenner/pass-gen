"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  copyClipboard,
  formatDateTime,
  formatRemaining,
  revealSharedPassword,
} from "@/lib/crypto";
import { fetchShare } from "@/lib/share";
import PasswordMask from "@/components/PasswordMask";
import Toast, { ToastState } from "@/components/Toast";
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconCopy,
  IconEye,
  IconEyeOff,
} from "@/components/Icons";

type ViewState =
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "unavailable" }
  | { status: "retired" }
  | { status: "expired"; empresa: string }
  | {
      status: "ready";
      empresa: string;
      identificacao: string;
      access: { legacyPassword: string } | { token: string; deadline: number; wallDeadline: number };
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
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const revealed = revealedPassword !== null;
  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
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

  useEffect(() => {
    const token = window.location.hash.slice(1);
    const controller = new AbortController();
    if (!token) {
      setState({ status: "invalid" });
      return;
    }

    if (token.startsWith("s1_")) {
      setState({ status: "retired" });
      return;
    }

    if (token.startsWith("s2_")) {
      fetchShare(token, "status", controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          if (!result || result.remainingMs <= 0) {
            setState({ status: "expired", empresa: "" });
            return;
          }
          setRemainingMs(result.remainingMs);
          setState({
            status: "ready",
            empresa: result.empresa,
            identificacao: result.identificacao,
            createdAt: result.createdAt,
            expiresAt: result.expiresAt,
            access: {
              token,
              deadline: performance.now() + result.remainingMs,
              wallDeadline: Date.now() + result.remainingMs,
            },
          });
        })
        .catch(() => {
          if (!controller.signal.aborted) setState({ status: "unavailable" });
        });
    } else {
      revealSharedPassword(token)
        .then((result) => {
          if (controller.signal.aborted) return;
          if (result.expired) {
            setState({ status: "expired", empresa: result.empresa });
            return;
          }
          setRemainingMs(result.expiresAt - Date.now());
          setState({
            status: "ready",
            empresa: result.empresa,
            identificacao: result.identificacao,
            createdAt: result.createdAt,
            expiresAt: result.expiresAt,
            access: { legacyPassword: result.senha },
          });
        })
        .catch(() => {
          if (!controller.signal.aborted) setState({ status: "invalid" });
        });
    }

    return () => controller.abort();
  }, []);

  const timeRemaining = useCallback(() => {
    if (state.status !== "ready") return 0;
    const { access, expiresAt } = state;
    return "token" in access
      ? Math.min(access.deadline - performance.now(), access.wallDeadline - Date.now())
      : expiresAt - Date.now();
  }, [state]);

  const expire = useCallback(() => {
    if (state.status !== "ready") return;
    setRevealedPassword(null);
    setState({ status: "expired", empresa: state.empresa });
  }, [state]);

  const checkExpiration = useCallback(() => {
    const remaining = timeRemaining();
    setRemainingMs(remaining);
    if (remaining > 0) return false;
    expire();
    return true;
  }, [expire, timeRemaining]);

  useEffect(() => {
    if (state.status !== "ready") return;

    let timeout: ReturnType<typeof setTimeout>;
    function checkAndSchedule() {
      clearTimeout(timeout);
      if (!checkExpiration()) timeout = setTimeout(checkAndSchedule, Math.ceil(timeRemaining()));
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
  }, [state.status, checkExpiration, timeRemaining]);

  async function togglePassword() {
    if (state.status !== "ready" || loadingPassword || checkExpiration()) return;
    if (revealed) {
      setRevealedPassword(null);
      return;
    }
    if ("legacyPassword" in state.access) {
      setRevealedPassword(state.access.legacyPassword);
      return;
    }

    setLoadingPassword(true);
    try {
      const result = await fetchShare(state.access.token, "reveal");
      if (!result || result.remainingMs <= 0) {
        expire();
      } else if (!checkExpiration() && typeof result.senha === "string") {
        setRevealedPassword(result.senha);
      }
    } catch {
      notify("error", "Não foi possível revelar a senha. Tente novamente.");
    } finally {
      setLoadingPassword(false);
    }
  }

  // 3. Temporizador de auto-ocultação da senha (30 segundos)
  useEffect(() => {
    if (!revealed) {
      setHideCountdown(null);
      return;
    }

    const deadline = performance.now() + 30_000;
    const wallDeadline = Date.now() + 30_000;
    setHideCountdown(30);
    function updateVisibility() {
      const remaining = Math.min(deadline - performance.now(), wallDeadline - Date.now());
      if (remaining > 0) {
        setHideCountdown(Math.ceil(remaining / 1000));
        return;
      }

      if (document.activeElement === copyButtonRef.current) {
        visibilityButtonRef.current?.focus();
      }
      setRevealedPassword(null);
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

  if (state.status === "retired") {
    return (
      <div role="status" className="ramo-glass-card rounded-2xl p-5 text-sm text-ramo-muted">
        Este link usa o formato antigo de armazenamento e deixou de funcionar. Solicite um novo link.
      </div>
    );
  }

  if (state.status === "invalid" || state.status === "unavailable") {
    return (
      <div
        role="alert"
        className="animate-fade-up flex items-center justify-center gap-2.5 rounded-2xl border border-ramo-critical/40 bg-ramo-critical/10 p-8 text-sm font-medium text-ramo-critical-text"
      >
        <IconAlert className="h-5 w-5 shrink-0" />
        <span>{state.status === "invalid" ? "Link inválido ou corrompido." : "Não foi possível consultar o link. Tente novamente."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="animate-fade-up ramo-glass-card rounded-2xl p-5 sm:p-6">
        {state.empresa && (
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
        )}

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
                {revealedPassword ?? <PasswordMask />}
              </code>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                ref={visibilityButtonRef}
                type="button"
                onClick={togglePassword}
                aria-disabled={loadingPassword}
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
                  onClick={() => { if (revealedPassword !== null) void handleCopy(revealedPassword); }}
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
                  {formatRemaining(remainingMs)}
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
        <p className="mt-4 text-xs leading-relaxed text-ramo-muted">Links novos deixam de fornecer a senha após o prazo. A expiração não apaga senhas já copiadas.
          Links legados que levavam a chave na URL ainda permitem recuperar a senha. Para protegê-la,
          gere outra senha e compartilhe um link novo. Trate o link como uma credencial.</p>
      </section>

      <Toast toast={toast} />
    </div>
  );
}
