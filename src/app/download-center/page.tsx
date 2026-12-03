import DownloadCenterClient from "@/components/DownloadCenterClient";
import { prisma } from "@/lib/prisma";
import { createLinkAction, toggleFavoriteAction } from "@/app/download-center/actions";
import { initialCreateLinkState } from "@/app/download-center/types";

export const dynamic = "force-dynamic";

export default async function DownloadCenterPage() {
  const [categories, links] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
    }),
    prisma.downloadLink.findMany({
      include: {
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const normalizedLinks = links.map((link) => ({
    id: link.id,
    name: link.name,
    description: link.description,
    url: link.url,
    isFavorite: link.isFavorite,
    category: link.category.name,
    tags: link.tags.map((entry) => entry.tag.name),
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  }));

  return (
    <main className="min-h-screen bg-[#0d1117] px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="rounded-2xl border border-slate-800 bg-[#161b22] px-6 py-6 shadow-xl shadow-black/20">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">Download Center</h1>
          <p className="mt-2 text-sm text-slate-400">
            Catálogo de ferramentas de TI com pesquisa instantânea, filtros e favoritos.
          </p>
        </header>

        <DownloadCenterClient
          categories={categories.map((item) => item.name)}
          links={normalizedLinks}
          createLinkAction={createLinkAction}
          toggleFavoriteAction={toggleFavoriteAction}
          initialCreateState={initialCreateLinkState}
        />
      </div>
    </main>
  );
}
