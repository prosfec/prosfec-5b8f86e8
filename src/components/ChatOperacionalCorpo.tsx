import type { ReactNode } from "react";
import { useRolagemNoFim } from "../hooks/useRolagemNoFim";

/** Corpo rolável do Chat Operacional: abre nas últimas mensagens e as acompanha. */
export function ChatOperacionalCorpo({ total, children }: { total: number; children: ReactNode }) {
  const ref = useRolagemNoFim<HTMLDivElement>(total);
  return (
    <div className="chat-op-body" ref={ref}>
      {children}
    </div>
  );
}
