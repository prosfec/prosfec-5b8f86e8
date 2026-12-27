// Classificação determinística (sem IA) do porte da empresa a partir dos dados
// nativos do Google Places. Grande e Médio saem só de categoria e palavras-chave
// (popularidade não é tamanho); avaliações só separam o Prestador / Autônomo.

export type NivelEmpresa = "prestador" | "pequeno" | "medio" | "grande";

export interface PlacePorteInput {
  nome?: string;
  categoria?: string;
  primaryType?: string;
  types?: string[];
  avaliacoes?: number;
}

export const NIVEIS: Record<NivelEmpresa, { rotulo: string; badge: string }> = {
  prestador: { rotulo: "Prestador / Autônomo", badge: "💼 Prestador / Autônomo" },
  pequeno: { rotulo: "Pequeno Porte", badge: "🏪 Pequeno Porte (Comércio Local)" },
  medio: { rotulo: "Médio Porte", badge: "🏢 Médio Porte" },
  grande: { rotulo: "Grande Porte", badge: "🏭 Grande Porte / Redes" },
};

const GRANDE = ["supermarket", "hypermarket", "wholesale", "hospital", "factory", "manufactur", "industr", "shopping_mall", "department_store", "warehouse", "distribution", "atacad", "atacarejo", "hipermercado", "distribuidora", "indústria", "industria", "s/a", " s.a", "ltda matriz", "centro de distribui", "frigorífico", "frigorifico"];
const MEDIO = ["car_dealer", "hotel", "resort", "university", "secondary_school", "school", "gym", "fitness_center", "concession", "colégio", "colegio", "faculdade", "concessionária", "concessionaria", "academia"];
const PRESTADOR = ["lawyer", "accounting", "insurance_agency", "real_estate_agency", "consultant", "dentist", "doctor", "physiotherapist", "psychologist", "travel_agency", "electrician", "plumber", "painter", "locksmith", "moving_company", "roofing_contractor", "general_contractor", "corporate_office", "finance", "advoca", "contab", "consult", "escritório", "escritorio", "despachante", "imobiliária", "imobiliaria", "corretor", "seguros", "assessoria", "serviços", "servicos", "informática", "informatica"];

/** Acima disso, um escritório ou clínica deixa de ser tratado como autônomo. */
const LIMITE_AVALIACOES_PRESTADOR = 35;

const contem = (texto: string, termos: string[]) => termos.some((t) => texto.includes(t));

export function classificarPorte(p: PlacePorteInput): NivelEmpresa {
  const tipos = [p.primaryType || "", ...(p.types || [])].join(" ").toLowerCase();
  const nome = ` ${(p.nome || "").toLowerCase()} ${(p.categoria || "").toLowerCase()}`;
  const texto = `${tipos} ${nome}`;
  const av = Number(p.avaliacoes) || 0;

  if (contem(texto, GRANDE)) return "grande";
  if (contem(texto, MEDIO)) return "medio";
  if (contem(texto, PRESTADOR) && av <= LIMITE_AVALIACOES_PRESTADOR) return "prestador";
  return "pequeno";
}
