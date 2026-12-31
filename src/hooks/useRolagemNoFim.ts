import { useEffect, useRef } from "react";

/** Distância (px) do fundo que ainda conta como "estou acompanhando o fim". */
const MARGEM_DO_FIM = 80;

/**
 * Mantém um container rolável no fim da conversa ao abrir e ao chegar
 * mensagem nova, sem arrancar o leitor de volta quando ele subiu para
 * reler o histórico.
 */
export function useRolagemNoFim<T extends HTMLElement>(total: number) {
  const ref = useRef<T | null>(null);
  const acompanhandoODoFim = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const aoRolar = () => {
      acompanhandoODoFim.current =
        el.scrollHeight - el.scrollTop - el.clientHeight <= MARGEM_DO_FIM;
    };
    el.addEventListener("scroll", aoRolar, { passive: true });
    return () => el.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !acompanhandoODoFim.current) return;
    const id = requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
    return () => cancelAnimationFrame(id);
  }, [total]);

  return ref;
}
