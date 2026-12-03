import { notFound } from "next/navigation";
import { getToolById } from "@/tools/registry";

export default function JsonFormatterPage() {
  const tool = getToolById("json-formatter");
  if (!tool) {
    notFound();
  }

  const ToolComponent = tool.component;
  return <ToolComponent />;
}
