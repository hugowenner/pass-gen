"use client";

import ToolLayout from "@/components/tools/ToolLayout";
import { useToolState } from "@/hooks/useToolState";

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "JSON inválido.";
}

export default function JsonFormatterTool() {
  const { input, output, loading, error, setInput, setOutput, setLoading, setError: setToolError, reset } =
    useToolState("");

  function parseInput() {
    return JSON.parse(input);
  }

  function setError(message: string) {
    setOutput("");
    setToolError(message);
  }

  function clearError() {
    setToolError("");
  }

  function handleFormat() {
    setLoading(true);
    try {
      const parsed = parseInput();
      setOutput(JSON.stringify(parsed, null, 2));
      clearError();
    } catch (error) {
      setError(`Erro de sintaxe: ${extractErrorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  function handleMinify() {
    setLoading(true);
    try {
      const parsed = parseInput();
      setOutput(JSON.stringify(parsed));
      clearError();
    } catch (error) {
      setError(`Erro de sintaxe: ${extractErrorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  function handleValidate() {
    setLoading(true);
    try {
      const parsed = parseInput();
      setOutput(JSON.stringify(parsed, null, 2));
      clearError();
    } catch (error) {
      setError(`Erro de sintaxe: ${extractErrorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ToolLayout
      title="JSON Formatter"
      description="Formate, minifique e valide JSON com retorno de erro de sintaxe."
      inputLabel="Entrada JSON"
      outputLabel="Resultado"
      input={input}
      output={output}
      loading={loading}
      error={error}
      onInputChange={setInput}
      onClear={reset}
      actionButtons={
        <>
          <button
            onClick={handleFormat}
            disabled={loading}
            className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Formatar JSON
          </button>
          <button
            onClick={handleMinify}
            disabled={loading}
            className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Minificar JSON
          </button>
          <button
            onClick={handleValidate}
            disabled={loading}
            className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Validar JSON
          </button>
        </>
      }
    />
  );
}
