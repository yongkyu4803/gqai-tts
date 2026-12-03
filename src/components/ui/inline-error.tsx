import type { ReactNode } from "react";
import { GQAIIcon } from "@/components/ui/gqai-icon";

export function InlineError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div id={id} role="alert" className="flex items-start gap-2 rounded-panel border border-border-strong bg-muted p-3 text-sm leading-relaxed">
      <GQAIIcon name="status-error" className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
