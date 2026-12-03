import React from "react";
import JsonFormatterTool from "@/components/tools/JsonFormatterTool";

const ComingSoonTool: React.FC = () =>
  React.createElement(
    "section",
    {
      className:
        "rounded-2xl border border-slate-800 bg-[#161b22] p-5 text-sm text-slate-400 shadow-xl shadow-black/20 sm:p-6",
    },
    "Esta ferramenta será implementada nas próximas sprints."
  );

export type Tool = {
  id: string;
  name: string;
  description: string;
  category: string;
  component: React.FC;
};

export const toolRegistry: Tool[] = [
  {
    id: "download-center",
    name: "Download Center",
    description: "Catálogo de links para ferramentas de TI.",
    category: "Toolbox",
    component: ComingSoonTool,
  },
  {
    id: "json-formatter",
    name: "JSON Formatter",
    description: "Formata, minifica e valida conteúdo JSON.",
    category: "Toolbox Core",
    component: JsonFormatterTool,
  },
  {
    id: "jwt-decoder",
    name: "JWT Decoder",
    description: "Decodificação de token JWT.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "base64",
    name: "Base64",
    description: "Codificação e decodificação Base64.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "hash-generator",
    name: "Hash Generator",
    description: "Geração de hashes para textos.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "uuid-generator",
    name: "UUID Generator",
    description: "Geração de UUID para identificadores únicos.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "timestamp",
    name: "Timestamp",
    description: "Conversão entre timestamp e data legível.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "url-encoder",
    name: "URL Encoder",
    description: "Encode/decode de URLs.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "regex-tester",
    name: "Regex Tester",
    description: "Validação e teste de expressões regulares.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
  {
    id: "dns-lookup",
    name: "DNS Lookup",
    description: "Consulta de registros DNS.",
    category: "Toolbox Core",
    component: ComingSoonTool,
  },
];

export function getToolById(id: string): Tool | undefined {
  return toolRegistry.find((tool) => tool.id === id);
}
