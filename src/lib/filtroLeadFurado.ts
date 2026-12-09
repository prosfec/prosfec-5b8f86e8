/** Sinaliza oportunidades com baixa chance de fatura própria ou de decisor local. */
export interface PlaceFiltravel { nome?: string; endereco?: string; businessStatus?: string; primaryType?: string; types?: string[] }

const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const REGRAS: { motivo: string; termos: RegExp }[] = [
  { motivo: "Empresa encerrada no Google", termos: /^$/ },
  { motivo: "Provável energia de condomínio (shopping ou galeria)", termos: /\b(shopping|mall|galeria|centro comercial|piso [a-z]?\d|loja \d+[a-z]?|l\d{1,2}\b|box \d+)/ },
  { motivo: "Quiosque ou ponto provisório, sem medição própria", termos: /\b(quiosque|kiosk|banca|trailer|food truck|ambulante)\b/ },
  { motivo: "Rede nacional, decisão fora da unidade", termos: /\b(banco do brasil|bradesco|itau|santander|caixa economica|mcdonald|burger king|subway|drogasil|droga raia|pague menos|magazine luiza|casas bahia|carrefour|assai|atacadao|correios|lotérica|loterica)\b/ },
];

export function avaliarLeadFurado(p: PlaceFiltravel): string | null {
  if (p.businessStatus === "CLOSED_PERMANENTLY") return REGRAS[0]!.motivo;
  const tipos = (p.types || []).concat(p.primaryType || "");
  if (tipos.includes("shopping_mall")) return REGRAS[1]!.motivo;
  const texto = normal(`${p.nome || ""} ${p.endereco || ""}`);
  for (const r of REGRAS.slice(1)) if (r.termos.test(texto)) return r.motivo;
  return null;
}

/** Mantém a ordem original, levando os leads sinalizados para o fim da lista. */
export function ordenarLeadsValidosPrimeiro<T extends PlaceFiltravel>(lista: T[]): T[] {
  return [...lista.filter(p => !avaliarLeadFurado(p)), ...lista.filter(p => !!avaliarLeadFurado(p))];
}
