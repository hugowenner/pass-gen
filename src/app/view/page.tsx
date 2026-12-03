"use client";

import PasswordViewer from "@/components/PasswordViewer";
import RamoShell from "@/components/RamoShell";

export default function ViewPage() {
  return (
    <RamoShell>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ramo-fg sm:text-2xl">
            Acesso temporário
          </h1>
          <p className="mt-0.5 text-sm text-ramo-muted">
            Acesso temporário e seguro — este link expira em 24 horas.
          </p>
        </div>

        <PasswordViewer />
      </div>
    </RamoShell>
  );
}
