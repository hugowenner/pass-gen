const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const INITIAL_CATEGORIES = [
  "SAP",
  "Windows",
  "Linux",
  "VMware",
  "Drivers",
  "Office",
  "Docker",
  "Kubernetes",
  "Redes",
  "Banco de Dados",
  "Cloud",
  "Ferramentas",
];

const SAMPLE_LINKS = [
  {
    name: "SAP GUI for Windows",
    category: "SAP",
    description: "Cliente oficial para acesso a ambientes SAP no Windows.",
    url: "https://tools.hana.ondemand.com/#sapgui",
    isFavorite: true,
    tags: ["sap", "windows", "cliente"],
  },
  {
    name: "Docker Desktop",
    category: "Docker",
    description: "Ambiente local para build e execução de contêineres Docker.",
    url: "https://www.docker.com/products/docker-desktop/",
    isFavorite: true,
    tags: ["docker", "containers", "dev"],
  },
  {
    name: "kubectl",
    category: "Kubernetes",
    description: "Ferramenta de linha de comando para administrar clusters Kubernetes.",
    url: "https://kubernetes.io/docs/tasks/tools/",
    isFavorite: false,
    tags: ["kubernetes", "cli", "cluster"],
  },
  {
    name: "VMware Workstation Player",
    category: "VMware",
    description: "Virtualização local para laboratórios e testes em máquinas virtuais.",
    url: "https://www.vmware.com/products/desktop-hypervisor/workstation-and-fusion",
    isFavorite: false,
    tags: ["vmware", "virtualizacao", "lab"],
  },
  {
    name: "DBeaver Community",
    category: "Banco de Dados",
    description: "Cliente universal para conexão e administração de bancos de dados.",
    url: "https://dbeaver.io/download/",
    isFavorite: true,
    tags: ["database", "sql", "ferramenta"],
  },
];

async function main() {
  for (const categoryName of INITIAL_CATEGORIES) {
    await prisma.category.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName },
    });
  }

  for (const link of SAMPLE_LINKS) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { name: link.category },
      select: { id: true },
    });

    const createdLink = await prisma.downloadLink.upsert({
      where: { url: link.url },
      update: {
        name: link.name,
        description: link.description,
        isFavorite: link.isFavorite,
        categoryId: category.id,
      },
      create: {
        name: link.name,
        description: link.description,
        url: link.url,
        isFavorite: link.isFavorite,
        categoryId: category.id,
      },
      select: { id: true },
    });

    for (const tagName of link.tags) {
      const tag = await prisma.tag.upsert({
        where: { name: tagName },
        update: {},
        create: { name: tagName },
        select: { id: true },
      });

      await prisma.linkTag.upsert({
        where: {
          linkId_tagId: {
            linkId: createdLink.id,
            tagId: tag.id,
          },
        },
        update: {},
        create: {
          linkId: createdLink.id,
          tagId: tag.id,
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
