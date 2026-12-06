import { useQuery } from "@tanstack/react-query";
import { carregarCatalogoUsinas } from "../lib/catalogoUsinasFirestore";

export const CATALOGO_USINAS_KEY = ["configuracoes", "catalogo_usinas"] as const;
export function useCatalogoUsinas(enabled = true) {
  return useQuery({ queryKey: CATALOGO_USINAS_KEY, queryFn: carregarCatalogoUsinas, enabled, staleTime: 60000, retry: false, refetchOnWindowFocus: false });
}