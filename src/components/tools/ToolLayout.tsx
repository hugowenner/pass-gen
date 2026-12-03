"use client";

import { useState, type ReactNode } from "react";

interface ToolLayoutProps {
  title: string;
  description: string;
  inputLabel: string;
  outputLabel: string;
  input: string;
  output: string;
  loading: boolean;
  error: string;
  onInputChange: (value: string) => void;
  onClear: () => void;
  actionButtons?: ReactNode;
}

export default function ToolLayout({
  title,
  description,
  inputLabel,
  outputLabel,
  input,
  output,
  loading,
  error,
  onInputChange,
  onClear,
  actionButtons,
}: ToolLayoutProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  async function handleCopy() {
    if (!output.trim() || loading) {
      return;
    }

    try {
      await navigator.clipboard.writeText(output);
      setCopyError("");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
      setCopyError("Não foi possível copiar o resultado.");
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-[#161b22] p-5 shadow-xl shadow-black/20 sm:p-6">
      <header className="mb-4">
        <h1 className="text-xl font-semibold text-slate-100 sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{inputLabel}</span>
          <textarea
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            rows={18}
            className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 font-mono text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            placeholder="Insira o conteúdo de entrada"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">{outputLabel}</span>
          <textarea
            value={output}
            readOnly
            rows={18}
            className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 font-mono text-sm text-slate-100 outline-none"
            placeholder="O resultado será exibido aqui"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {actionButtons}
        <button
          onClick={handleCopy}
          disabled={loading || !output.trim()}
          className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {copied ? "Copiado!" : "Copiar resultado"}
        </button>
        <button
          onClick={() => {
            setCopyError("");
            setCopied(false);
            onClear();
          }}
          disabled={loading}
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Limpar campos
        </button>
      </div>

      <div className="mt-3 min-h-6">
        {loading && <p className="text-sm text-slate-400">Processando...</p>}
        {!loading && (error || copyError) && (
          <p className="text-sm text-red-400" role="status">
            {error || copyError}
          </p>
        )}
      </div>
    </section>
  );
}
