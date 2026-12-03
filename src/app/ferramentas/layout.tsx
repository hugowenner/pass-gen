import type { ReactNode } from "react";
import ToolboxSidebar from "@/components/ToolboxSidebar";

export default function FerramentasLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#0d1117] px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <ToolboxSidebar />
        <div>{children}</div>
      </div>
    </main>
  );
}
