"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { toolRegistry } from "@/tools/registry";

export default function ToolboxSidebar() {
  const pathname = usePathname();

  return (
    <aside className="h-fit rounded-2xl border border-slate-800 bg-[#161b22] p-4 shadow-xl shadow-black/20">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Ferramentas</h2>
      <nav className="space-y-1.5">
        {toolRegistry.map((tool) => {
          const href =
            tool.id === "download-center"
              ? "/download-center"
              : tool.id === "json-formatter"
                ? "/ferramentas/json-formatter"
                : undefined;

          if (!href) {
            return (
              <div
                key={tool.id}
                className="rounded-lg border border-slate-800/70 bg-slate-900/30 px-3 py-2 text-sm text-slate-500"
              >
                {tool.name}
              </div>
            );
          }

          const isActive = pathname === href || (href !== "/download-center" && pathname.startsWith(href));

          return (
            <Link
              key={tool.id}
              href={href}
              className={`block rounded-lg border px-3 py-2 text-sm transition ${
                isActive
                  ? "border-brand-500/40 bg-brand-500/10 text-brand-200"
                  : "border-slate-800 bg-slate-900/40 text-slate-300 hover:border-slate-700 hover:bg-slate-900/70"
              }`}
            >
              {tool.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
