"use client";

import { useActionState, useMemo, useState } from "react";
import type { CreateLinkState } from "@/app/download-center/types";

export interface DownloadCenterLink {
  id: number;
  name: string;
  category: string;
  description: string;
  tags: string[];
  url: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DownloadCenterClientProps {
  categories: string[];
  links: DownloadCenterLink[];
  createLinkAction: (state: CreateLinkState, formData: FormData) => Promise<CreateLinkState>;
  toggleFavoriteAction: (formData: FormData) => Promise<void>;
  initialCreateState: CreateLinkState;
}

type SortKey = "name" | "recent" | "favorites";

function formatDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeForSearch(value: string) {
  return value.toLocaleLowerCase("pt-BR");
}

export default function DownloadCenterClient({
  categories,
  links,
  createLinkAction,
  toggleFavoriteAction,
  initialCreateState,
}: DownloadCenterClientProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [copiedLinkId, setCopiedLinkId] = useState<number | null>(null);
  const [actionState, formAction, isSubmitting] = useActionState(createLinkAction, initialCreateState);

  const visibleLinks = useMemo(() => {
    const normalizedSearch = normalizeForSearch(search.trim());

    const filtered = links.filter((link) => {
      const matchesCategory = categoryFilter === "all" || link.category === categoryFilter;
      if (!matchesCategory) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const searchable = normalizeForSearch(
        [link.name, link.description, link.category, link.url, link.tags.join(" ")].join(" ")
      );
      return searchable.includes(normalizedSearch);
    });

    filtered.sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name, "pt-BR");
      }
      if (sortBy === "favorites") {
        if (a.isFavorite === b.isFavorite) {
          return a.name.localeCompare(b.name, "pt-BR");
        }
        return a.isFavorite ? -1 : 1;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return filtered;
  }, [links, search, categoryFilter, sortBy]);

  async function copyUrl(linkId: number, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLinkId(linkId);
      setTimeout(() => setCopiedLinkId(null), 1600);
    } catch {
      setCopiedLinkId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#161b22] p-5 shadow-xl shadow-black/20 sm:p-6">
        <h2 className="text-base font-semibold text-slate-100">Cadastrar link</h2>
        <form action={formAction} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Nome</span>
            <input
              name="name"
              required
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              placeholder="Ex: VMware Workstation"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Categoria</span>
            <select
              name="category"
              required
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              defaultValue=""
            >
              <option value="" disabled>
                Selecione
              </option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 md:col-span-2">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Descrição</span>
            <textarea
              name="description"
              required
              rows={3}
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              placeholder="Descrição curta da ferramenta"
            />
          </label>

          <label className="space-y-1.5 md:col-span-2">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">URL</span>
            <input
              name="url"
              required
              type="url"
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              placeholder="https://exemplo.com/download"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Tags (separadas por vírgula)
            </span>
            <input
              name="tags"
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              placeholder="virtualização, lab, iso"
            />
          </label>

          <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-300">
            <input
              name="isFavorite"
              type="checkbox"
              className="h-4 w-4 rounded border-slate-600 bg-[#0d1117] accent-brand-500"
            />
            Favorito
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? "Cadastrando..." : "Cadastrar link"}
            </button>
          </div>
        </form>

        {actionState.status !== "idle" && (
          <p
            className={`mt-3 text-sm ${
              actionState.status === "success" ? "text-emerald-400" : "text-red-400"
            }`}
          >
            {actionState.message}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#161b22] p-5 shadow-xl shadow-black/20 sm:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Pesquisa</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, tag, descrição, URL..."
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Categoria</span>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="all">Todas</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-400">Ordenar por</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortKey)}
              className="w-full rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="name">Nome</option>
              <option value="recent">Mais recentes</option>
              <option value="favorites">Favoritos</option>
            </select>
          </label>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {visibleLinks.map((link) => (
          <article
            key={link.id}
            className="rounded-2xl border border-slate-800 bg-[#161b22] p-5 shadow-xl shadow-black/20 transition hover:border-slate-700"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-slate-100">{link.name}</h3>
                <p className="mt-1 inline-flex rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-xs text-slate-300">
                  {link.category}
                </p>
              </div>
              <form action={toggleFavoriteAction}>
                <input type="hidden" name="linkId" value={link.id} />
                <button
                  type="submit"
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    link.isFavorite
                      ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                      : "border-slate-700 bg-slate-800/60 text-slate-300 hover:border-slate-600"
                  }`}
                  title={link.isFavorite ? "Remover dos favoritos" : "Favoritar"}
                >
                  {link.isFavorite ? "★ Favorito" : "☆ Favoritar"}
                </button>
              </form>
            </div>

            <p className="mt-3 text-sm text-slate-300">{link.description}</p>

            <div className="mt-3 flex flex-wrap gap-2">
              {link.tags.length === 0 ? (
                <span className="rounded-md border border-slate-700 bg-slate-800/70 px-2 py-1 text-xs text-slate-400">
                  Sem tags
                </span>
              ) : (
                link.tags.map((tag) => (
                  <span
                    key={`${link.id}-${tag}`}
                    className="rounded-md border border-brand-500/30 bg-brand-500/10 px-2 py-1 text-xs text-brand-200"
                  >
                    #{tag}
                  </span>
                ))
              )}
            </div>

            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 block truncate rounded-lg border border-slate-700 bg-[#0d1117] px-3 py-2 text-sm text-brand-300 hover:border-brand-500/40"
              title={link.url}
            >
              {link.url}
            </a>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-500"
              >
                Abrir
              </a>
              <button
                onClick={() => copyUrl(link.id, link.url)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
              >
                {copiedLinkId === link.id ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-1 rounded-lg border border-slate-800 bg-[#0d1117] px-3 py-2 text-xs text-slate-400 sm:grid-cols-2">
              <span>Criado em: {formatDate(link.createdAt)}</span>
              <span className="sm:text-right">Atualizado em: {formatDate(link.updatedAt)}</span>
            </div>
          </article>
        ))}
      </section>

      {visibleLinks.length === 0 && (
        <section className="rounded-2xl border border-slate-800 bg-[#161b22] p-6 text-center text-sm text-slate-400">
          Nenhum link encontrado para os filtros selecionados.
        </section>
      )}
    </div>
  );
}
