"use client";

import { useEffect, useRef, useState } from "react";
import { generatePassword, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/lib/password";
import {
  EXPIRATION_MS,
  copyClipboard,
  createShareLink,
  formatDateTime,
  formatRemaining,
  truncateLink,
} from "@/lib/crypto";
import QRCode from "@/components/QRCode";
import Toast, { ToastState } from "@/components/Toast";
import {
  IconCheck,
  IconClock,
  IconCopy,
  IconExternalLink,
  IconEye,
  IconEyeOff,
  IconLink,
  IconLock,
  IconQrCode,
  IconRefresh,
  IconShield,
} from "@/components/Icons";

const DEFAULT_SYMBOLS = "!@#$%&*+-_=?";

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

const STEPS = [
  { n: 1 as const, label: "Gerar" },
  { n: 2 as const, label: "Proteger" },
  { n: 3 as const, label: "Compartilhar" },
];

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Etapas" className="flex items-center justify-center">
      {STEPS.map((s, i) => {
        const completed = step > s.n;
        const active = step === s.n;
        return (
          <div key={s.n} className="flex items-center">
            <div className="flex items-center gap-2">
              <span
                className={`tabular flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold transition ${
                  completed
                    ? "border-ramo-lime bg-ramo-lime text-ramo-ink"
                    : active
                      ? "border-ramo-lime bg-ramo-lime/15 text-ramo-lime"
                      : "border-ramo-border bg-ramo-surface text-ramo-faint"
                }`}
              >
                {completed ? <IconCheck className="h-3.5 w-3.5" /> : s.n}
              </span>
              <span
                className={`text-xs font-medium ${
                  active || completed ? "text-ramo-fg" : "text-ramo-faint"
                } ${active ? "inline" : "hidden sm:inline"}`}
              >
                {s.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-2.5 h-px w-6 transition sm:w-10 ${
                  step > s.n ? "bg-ramo-lime/60" : "bg-ramo-border"
                }`}
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}

export default function PasswordGenerator() {
  const [empresa, setEmpresa] = useState("");
  const [identificacao, setIdentificacao] = useState("");
  const [length, setLength] = useState(16);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);

  const [senha, setSenha] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(true);
  const [link, setLink] = useState<string | null>(null);
  const [linkCreatedAt, setLinkCreatedAt] = useState<number | null>(null);
  const [creatingLink, setCreatingLink] = useState(false);
  const [copiedField, setCopiedField] = useState<"senha" | "link" | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<ToastState | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!link) return;
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, [link]);

  const step = link ? 3 : senha ? 2 : 1;

  function notify(kind: ToastState["kind"], message: string) {
    setToast({ kind, message });
    setTimeout(() => setToast(null), 2600);
  }

  function handleGenerate() {
    try {
      const password = generatePassword({
        length,
        uppercase,
        lowercase,
        numbers,
        symbols,
        symbolsCharset: DEFAULT_SYMBOLS,
      });
      setSenha(password);
      setRevealed(true);
      setLink(null);
      setLinkCreatedAt(null);
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Erro ao gerar senha.");
    }
  }

  async function handleCreateLink() {
    if (!senha) return;
    setCreatingLink(true);
    try {
      const token = await createShareLink(empresa, identificacao, senha);
      const createdAt = Date.now();
      setLink(`${window.location.origin}/view#${token}`);
      setLinkCreatedAt(createdAt);
      setNow(createdAt);
    } catch {
      notify("error", "Erro ao criar o link. Tente novamente.");
    } finally {
      setCreatingLink(false);
    }
  }

  function handleReset() {
    setSenha(null);
    setLink(null);
    setLinkCreatedAt(null);
    setRevealed(true);
  }

  async function handleCopy(field: "senha" | "link", value: string) {
    const ok = await copyClipboard(value);
    if (ok) {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } else {
      notify("error", "Não foi possível copiar.");
    }
  }

  const sliderValue = Number.isFinite(length)
    ? Math.min(Math.max(length, MIN_PASSWORD_LENGTH), MAX_PASSWORD_LENGTH)
    : MIN_PASSWORD_LENGTH;

  const charOptions = [
    {
      id: "opt-uppercase",
      label: "Maiúsculas",
      hint: "A–Z",
      checked: uppercase,
      onChange: setUppercase,
    },
    {
      id: "opt-lowercase",
      label: "Minúsculas",
      hint: "a–z",
      checked: lowercase,
      onChange: setLowercase,
    },
    {
      id: "opt-numbers",
      label: "Números",
      hint: "0–9",
      checked: numbers,
      onChange: setNumbers,
    },
    {
      id: "opt-symbols",
      label: "Especiais",
      hint: "!@#",
      checked: symbols,
      onChange: setSymbols,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ramo-fg sm:text-2xl">
            Gerador de senhas
          </h1>
          <p className="mt-0.5 text-sm text-ramo-muted">
            Gere senhas fortes e compartilhe via link criptografado no navegador.
          </p>
        </div>
        <StepIndicator step={step} />
      </div>

      {/* Área principal de geração */}
      <section className="ramo-glass-card rounded-2xl p-5 sm:p-6">
        <div className="space-y-5">
          {/* Comprimento da senha */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="password-length"
                className="text-sm font-medium text-ramo-fg"
              >
                Tamanho da senha
              </label>
              <div className="flex items-center gap-2">
                <span className="tabular text-xs text-ramo-faint">
                  {MIN_PASSWORD_LENGTH}–{MAX_PASSWORD_LENGTH}
                </span>
                <input
                  id="password-length"
                  type="number"
                  min={MIN_PASSWORD_LENGTH}
                  max={MAX_PASSWORD_LENGTH}
                  value={length}
                  onChange={(e) => setLength(Number(e.target.value))}
                  className="tabular h-9 w-20 rounded-lg border border-ramo-border-strong bg-ramo-bg px-2.5 text-center font-mono text-sm font-semibold text-ramo-fg outline-none transition hover:border-ramo-faint focus:border-ramo-lime focus:ring-2 focus:ring-ramo-lime/25"
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Ajustar tamanho da senha"
              min={MIN_PASSWORD_LENGTH}
              max={MAX_PASSWORD_LENGTH}
              value={sliderValue}
              onChange={(e) => setLength(Number(e.target.value))}
              className="ramo-range w-full cursor-pointer"
            />
          </div>

          {/* Tipos de caracteres */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ramo-fg">
              Tipos de caracteres
            </legend>
            <div className="grid grid-cols-1 gap-2 min-[340px]:grid-cols-2 sm:gap-2.5">
              {charOptions.map((opt) => (
                <label
                  key={opt.id}
                  htmlFor={opt.id}
                  className={`ramo-press flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-sm transition focus-within:ring-2 focus-within:ring-ramo-lime/35 ${
                    opt.checked
                      ? "border-ramo-lime/55 bg-ramo-lime/10 text-ramo-fg"
                      : "border-ramo-border-strong bg-ramo-bg/60 text-ramo-muted hover:border-ramo-faint"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <input
                      id={opt.id}
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.onChange(e.target.checked)}
                      className="h-4 w-4 shrink-0 rounded border-ramo-border-strong bg-ramo-surface accent-[#a3e635]"
                    />
                    <span className="truncate font-medium">{opt.label}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-ramo-faint">
                    {opt.hint}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Identificação opcional para o compartilhamento */}
          <div className="border-t border-ramo-border pt-4">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-ramo-faint">
              Identificação para compartilhamento
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="empresa-input"
                  className="mb-1.5 block text-sm font-medium text-ramo-fg"
                >
                  Nome da empresa
                </label>
                <input
                  id="empresa-input"
                  type="text"
                  value={empresa}
                  onChange={(e) => setEmpresa(e.target.value)}
                  placeholder="Ex: Empresa"
                  className="h-11 w-full rounded-[10px] border border-ramo-border-strong bg-ramo-bg/80 px-3.5 text-sm text-ramo-fg placeholder:text-ramo-faint outline-none transition hover:border-ramo-faint focus:border-ramo-lime focus:ring-2 focus:ring-ramo-lime/25"
                />
              </div>

              <div>
                <label
                  htmlFor="identificacao-input"
                  className="mb-1.5 block text-sm font-medium text-ramo-fg"
                >
                  Identificação{" "}
                  <span className="font-normal text-ramo-faint">(opcional)</span>
                </label>
                <input
                  id="identificacao-input"
                  type="text"
                  value={identificacao}
                  onChange={(e) => setIdentificacao(e.target.value)}
                  placeholder="Ex: Servidor SAP"
                  className="h-11 w-full rounded-[10px] border border-ramo-border-strong bg-ramo-bg/80 px-3.5 text-sm text-ramo-fg placeholder:text-ramo-faint outline-none transition hover:border-ramo-faint focus:border-ramo-lime focus:ring-2 focus:ring-ramo-lime/25"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            className="ramo-press flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-ramo-lime px-5 text-sm font-semibold text-ramo-ink shadow-sm transition hover:bg-ramo-lime-hover"
          >
            <IconRefresh className="h-4 w-4 shrink-0" />
            <span>Gerar Senha</span>
          </button>
        </div>
      </section>

      {/* Destaque para a senha gerada + ação de cópia integrada */}
      {senha && (
        <section
          ref={resultRef}
          aria-live="polite"
          className="animate-fade-up ramo-glass-card space-y-4 rounded-2xl border-ramo-lime/35 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-ramo-fg">Senha gerada</h2>
            <span className="tabular inline-flex items-center gap-1.5 rounded-full border border-ramo-lime/35 bg-ramo-lime/10 px-2.5 py-0.5 text-xs font-medium text-ramo-lime">
              <IconShield className="h-3.5 w-3.5 shrink-0" />
              <span>{senha.length} caracteres</span>
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-ramo-border-strong bg-ramo-bg">
            <div className="px-4 py-3.5">
              <code className="block break-all font-mono text-base leading-relaxed tracking-wide text-ramo-lime sm:text-lg">
                {revealed ? senha : "•".repeat(Math.max(senha.length, 12))}
              </code>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ramo-border bg-ramo-surface/70 px-3 py-2.5">
              <span className="text-xs text-ramo-muted">
                {revealed ? "Visível na tela" : "Oculta"}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRevealed((v) => !v)}
                  aria-pressed={!revealed}
                  className="ramo-press inline-flex h-9 items-center gap-1.5 rounded-lg border border-ramo-border-strong bg-ramo-raised px-3 text-xs font-medium text-ramo-fg transition hover:border-ramo-faint hover:bg-[#262626] sm:text-sm"
                >
                  {revealed ? (
                    <>
                      <IconEyeOff className="h-4 w-4 shrink-0 text-ramo-muted" />
                      <span>Ocultar</span>
                    </>
                  ) : (
                    <>
                      <IconEye className="h-4 w-4 shrink-0 text-ramo-muted" />
                      <span>Mostrar</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy("senha", senha)}
                  className={`ramo-press inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition sm:text-sm ${
                    copiedField === "senha"
                      ? "border border-ramo-success/50 bg-ramo-success/15 text-ramo-success"
                      : "bg-ramo-lime text-ramo-ink hover:bg-ramo-lime-hover"
                  }`}
                >
                  {copiedField === "senha" ? (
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
              </div>
            </div>
          </div>

          {!link && (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleCreateLink}
                disabled={creatingLink}
                className="ramo-press flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-ramo-border-strong bg-ramo-raised px-4 text-sm font-semibold text-ramo-fg transition hover:border-ramo-lime/60 hover:bg-[#242424] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creatingLink ? (
                  <Spinner />
                ) : (
                  <IconLock className="h-4 w-4 shrink-0 text-ramo-lime" />
                )}
                <span>{creatingLink ? "Criptografando..." : "Criar Link Seguro"}</span>
              </button>
              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ramo-muted">
                <IconLock className="h-3.5 w-3.5 shrink-0 text-ramo-faint" />
                <span>A senha é protegida e só será exibida após abrir o link.</span>
              </p>
            </div>
          )}
        </section>
      )}

      {/* Link seguro + QR Code */}
      {link && linkCreatedAt && (
        <div className="animate-fade-up space-y-4">
          <section className="ramo-glass-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ramo-fg">
                <IconLink className="h-4 w-4 shrink-0 text-ramo-lime" />
                <span>Link seguro criado</span>
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-ramo-success/35 bg-ramo-success/10 px-2.5 py-0.5 text-xs font-medium text-ramo-success">
                <IconCheck className="h-3 w-3 shrink-0" />
                <span>Ativo</span>
              </span>
            </div>

            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl border border-ramo-border-strong bg-ramo-bg px-4 py-3 font-mono text-xs text-ramo-lime transition hover:border-ramo-lime/60"
            >
              <span className="min-w-0 break-all">{truncateLink(link)}</span>
              <IconExternalLink className="h-4 w-4 shrink-0 text-ramo-muted transition group-hover:text-ramo-lime" />
            </a>

            <button
              type="button"
              onClick={() => handleCopy("link", link)}
              className={`ramo-press flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition ${
                copiedField === "link"
                  ? "border border-ramo-success/50 bg-ramo-success/15 text-ramo-success"
                  : "bg-ramo-lime text-ramo-ink hover:bg-ramo-lime-hover"
              }`}
            >
              {copiedField === "link" ? (
                <>
                  <IconCheck className="h-4 w-4 shrink-0" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <IconCopy className="h-4 w-4 shrink-0" />
                  <span>Copiar Link</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-ramo-border bg-ramo-bg/70 px-4 py-3 text-xs min-[360px]:grid-cols-2">
              <div>
                <span className="flex items-center gap-1 text-ramo-faint">
                  <IconClock className="h-3.5 w-3.5 shrink-0" />
                  <span>Expira em</span>
                </span>
                <span className="tabular mt-0.5 block font-medium text-ramo-fg">
                  {formatRemaining(EXPIRATION_MS - (now - linkCreatedAt))}
                </span>
              </div>
              <div className="min-[360px]:text-right">
                <span className="block text-ramo-faint">Criado em</span>
                <span className="tabular mt-0.5 block font-medium text-ramo-fg">
                  {formatDateTime(linkCreatedAt)}
                </span>
              </div>
            </div>
          </section>

          <section className="ramo-glass-card space-y-3 rounded-2xl p-5 text-center sm:p-6">
            <h2 className="flex items-center justify-center gap-2 text-sm font-semibold text-ramo-fg">
              <IconQrCode className="h-4 w-4 shrink-0 text-ramo-lime" />
              <span>QR Code</span>
            </h2>
            <QRCode value={link} />
            <p className="text-xs text-ramo-muted">Escanear para abrir</p>
          </section>

          <button
            type="button"
            onClick={handleReset}
            className="ramo-press flex h-11 w-full items-center justify-center rounded-[10px] border border-ramo-border-strong bg-ramo-surface text-sm font-medium text-ramo-fg transition hover:border-ramo-faint hover:bg-ramo-raised"
          >
            Criar nova senha
          </button>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  );
}
