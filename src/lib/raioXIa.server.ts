import { streamResponse } from "@lovable.dev/ai-gateway";
import { normalizarRaioXIa, type RaioXIa } from "./raioXIa";

export interface EntradaRaioXIa {
  nome: string; categoria?: string; tipos?: string[]; endereco?: string; cidade?: string; estado?: string;
  avaliacoes?: number; nota?: number; horario?: string; aberto24h?: boolean; website?: string; priceLevel?: string;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["segmento", "perfilOperacional", "kwhMin", "kwhMax", "cargas", "pontoCritico", "argumento", "premissas", "confianca"],
  properties: {
    segmento: { type: "string" },
    perfilOperacional: { type: "string" },
    kwhMin: { type: "number" },
    kwhMax: { type: "number" },
    cargas: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["nome", "percentual", "detalhe"],
        properties: { nome: { type: "string" }, percentual: { type: "number" }, detalhe: { type: "string" } },
      },
    },
    pontoCritico: { type: "string" },
    argumento: { type: "string" },
    premissas: { type: "array", items: { type: "string" } },
    confianca: { type: "string", enum: ["alta", "media", "baixa"] },
  },
} as const;

const INSTRUCOES = `Você é um engenheiro eletricista consultor de eficiência energética no Brasil.
Estime, com o máximo de realismo, o consumo mensal de energia (kWh/mês) de um estabelecimento comercial a partir dos dados públicos abaixo.
Regras:
- Baseie-se nos equipamentos típicos do segmento (refrigeração, câmaras frias, fornos, climatização, motores, equipamentos médicos, iluminação), no porte provável e no horário de funcionamento.
- NÃO use o número de avaliações do Google como medida de consumo; use-o só como indício fraco de movimento.
- Faixa realista e estreita (máx. ~35% entre mínimo e máximo). Pequenos comércios costumam ficar entre 300 e 1.500 kWh/mês; não exagere.
- "cargas": 2 a 5 grupos de carga com percentual estimado do consumo (somando 100) e um detalhe curto.
- "pontoCritico": a carga ou horário que mais pesa na fatura, em uma frase.
- "argumento": 2 a 3 frases técnicas, em português, que o parceiro comercial pode usar para abordar o dono com autoridade. Não cite marcas de usinas ou empresas de energia, não prometa percentuais de desconto.
- "premissas": até 4 suposições usadas.
- "confianca": baixa quando os dados forem insuficientes.
Responda em português do Brasil.`;

export async function gerarRaioXIa(e: EntradaRaioXIa): Promise<RaioXIa | null> {
  const dados = [
    `Nome: ${e.nome}`,
    e.categoria && `Categoria: ${e.categoria}`,
    e.tipos?.length && `Tipos (Google): ${e.tipos.slice(0, 8).join(", ")}`,
    e.endereco && `Endereço: ${e.endereco}`,
    (e.cidade || e.estado) && `Cidade/UF: ${[e.cidade, e.estado].filter(Boolean).join(" / ")}`,
    e.horario && `Horário: ${e.horario}`,
    e.aberto24h && `Funciona 24 horas`,
    typeof e.avaliacoes === "number" && `Avaliações no Google: ${e.avaliacoes}`,
    typeof e.nota === "number" && `Nota: ${e.nota}`,
    e.priceLevel && `Faixa de preço: ${e.priceLevel}`,
    e.website && `Site: ${e.website}`,
  ].filter(Boolean).join("\n");

  const stream = await streamResponse({
    model: "openai/gpt-6.1-sol",
    instructions: INSTRUCOES,
    input: [{ role: "user", content: dados }],
    text: { format: { type: "json_schema", name: "raio_x_energetico", schema: SCHEMA, strict: true } },
  });
  let texto = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") texto += ev.delta;
  }
  try {
    return normalizarRaioXIa(JSON.parse(texto), new Date().toISOString());
  } catch {
    return null;
  }
}
