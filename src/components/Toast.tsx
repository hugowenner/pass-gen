"use client";

import { IconAlert, IconCheck } from "@/components/Icons";

export type ToastKind = "success" | "error";

export interface ToastState {
  kind: ToastKind;
  message: string;
}

interface ToastProps {
  toast: ToastState | null;
}

export default function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const isSuccess = toast.kind === "success";

  return (
    <div
      className="animate-fade-up pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-lg border bg-ramo-raised px-4 py-3 text-sm font-medium text-ramo-fg shadow-ramo-overlay ${
          isSuccess ? "border-ramo-success/40" : "border-ramo-critical/45"
        }`}
      >
        {isSuccess ? (
          <IconCheck className="h-4 w-4 shrink-0 text-ramo-success" />
        ) : (
          <IconAlert className="h-4 w-4 shrink-0 text-ramo-critical-text" />
        )}
        <span className="min-w-0 flex-1">{toast.message}</span>
      </div>
    </div>
  );
}
