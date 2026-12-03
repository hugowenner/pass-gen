import Link from "next/link";
import type { ReactNode } from "react";
import { IconDownload, IconWrench } from "@/components/Icons";

interface RamoShellProps {
  children: ReactNode;
  showUtilityLinks?: boolean;
}

const ARCS = [
  "M-120 900C60 380 330 110 940 -20",
  "M-10 980C140 500 410 220 960 110",
  "M150 1010C250 610 480 380 980 280",
];

/**
 * Estrutura visual compartilhada inspirada no RamoOps:
 * luz ambiente, arcos da marca, cabeçalho compacto com logo oficial e área principal.
 */
export default function RamoShell({ children, showUtilityLinks = false }: RamoShellProps) {
  return (
    <div className="ramo-ambient relative isolate flex min-h-screen flex-col overflow-x-clip bg-ramo-bg text-ramo-fg">
      {/* Arcos decorativos derivados da identidade visual da Ramo */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <svg
          viewBox="0 0 900 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute -top-28 -right-44 h-[30rem] w-[30rem] opacity-30 max-sm:-right-64"
          fill="none"
        >
          {ARCS.map((d, index) => (
            <path
              key={d}
              d={d}
              stroke="#a3e635"
              strokeWidth={index === 1 ? 2 : 1.25}
              strokeOpacity={index === 1 ? 0.75 : 0.3 + index * 0.08}
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>

      {/* Cabeçalho compacto no padrão Header / PublicShell do RamoOps */}
      <header className="sticky top-0 z-30 border-b border-ramo-border bg-[#0a0a0a]/85 backdrop-blur-md">
        <div className="mx-auto flex min-h-[3.75rem] w-full max-w-3xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2.5 rounded-md py-0.5 transition hover:opacity-95"
            aria-label="Ramo — Gerador de senhas"
          >
            <span className="inline-flex shrink-0 items-center rounded-md border border-ramo-border bg-ramo-ink px-2.5 py-1">
              <img
                src="/images/ramo-logo.png"
                alt="Ramo"
                width={717}
                height={248}
                className="h-5 w-auto sm:h-6"
              />
            </span>
            <span aria-hidden="true" className="h-5 w-px shrink-0 bg-ramo-border" />
            <span className="truncate text-sm font-semibold tracking-tight text-ramo-fg sm:text-base">
              Gerador de senhas
            </span>
          </Link>

          {showUtilityLinks && (
            <nav aria-label="Utilitários" className="flex flex-wrap items-center gap-1.5">
              <Link
                href="/download-center"
                className="ramo-press inline-flex h-8 items-center gap-1.5 rounded-md border border-ramo-border bg-ramo-surface px-2.5 text-xs font-medium text-ramo-muted transition hover:border-ramo-border-strong hover:bg-ramo-raised hover:text-ramo-fg"
              >
                <IconDownload className="h-3.5 w-3.5 shrink-0 text-ramo-lime" />
                <span>Download Center</span>
              </Link>
              <Link
                href="/ferramentas/json-formatter"
                className="ramo-press inline-flex h-8 items-center gap-1.5 rounded-md border border-ramo-border bg-ramo-surface px-2.5 text-xs font-medium text-ramo-muted transition hover:border-ramo-border-strong hover:bg-ramo-raised hover:text-ramo-fg"
              >
                <IconWrench className="h-3.5 w-3.5 shrink-0 text-ramo-lime" />
                <span>Ferramentas</span>
              </Link>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
