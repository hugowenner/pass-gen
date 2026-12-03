"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { CreateLinkState } from "@/app/download-center/types";

export async function createLinkAction(
  _prevState: CreateLinkState,
  formData: FormData
): Promise<CreateLinkState> {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const categoryName = String(formData.get("category") ?? "").trim();
  const tagsInput = String(formData.get("tags") ?? "").trim();
  const isFavorite = formData.get("isFavorite") === "on";

  if (!name || !description || !url || !categoryName) {
    return { status: "error", message: "Preencha nome, descrição, URL e categoria." };
  }

  try {
    new URL(url);
  } catch {
    return { status: "error", message: "A URL informada é inválida." };
  }

  const category = await prisma.category.findUnique({
    where: { name: categoryName },
    select: { id: true },
  });

  if (!category) {
    return { status: "error", message: "Categoria não encontrada." };
  }

  const normalizedTags = [...new Set(tagsInput.split(",").map((item) => item.trim()).filter(Boolean))];

  try {
    await prisma.$transaction(async (tx) => {
      const createdLink = await tx.downloadLink.create({
        data: {
          name,
          description,
          url,
          isFavorite,
          categoryId: category.id,
        },
        select: { id: true },
      });

      if (normalizedTags.length === 0) {
        return;
      }

      const tags = await Promise.all(
        normalizedTags.map((tagName) =>
          tx.tag.upsert({
            where: { name: tagName },
            update: {},
            create: { name: tagName },
            select: { id: true },
          })
        )
      );

      await tx.linkTag.createMany({
        data: tags.map((tag) => ({
          linkId: createdLink.id,
          tagId: tag.id,
        })),
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { status: "error", message: "Já existe um link cadastrado para esta URL." };
    }
    throw error;
  }

  revalidatePath("/download-center");
  return { status: "success", message: "Link cadastrado com sucesso." };
}

export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const rawLinkId = String(formData.get("linkId") ?? "").trim();
  const linkId = Number(rawLinkId);

  if (!rawLinkId || Number.isNaN(linkId)) {
    return;
  }

  const link = await prisma.downloadLink.findUnique({
    where: { id: linkId },
    select: { id: true, isFavorite: true },
  });

  if (!link) {
    return;
  }

  await prisma.downloadLink.update({
    where: { id: link.id },
    data: { isFavorite: !link.isFavorite },
  });

  revalidatePath("/download-center");
}
