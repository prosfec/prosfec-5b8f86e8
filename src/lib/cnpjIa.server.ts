import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

export interface EntradaCnpjIa {
  nome: string; cidade?: string; estado?: string; endereco?: string;
}

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["cnpjs"],
  properties: { cnpjs: { type: "array", items: { type: "string" } } },
} as const;

const INSTRUCOES = `Você identifica o CNPJ de estabelecimentos brasileiros a partir do nome fantasia e da localização.
Regras:
- Responda apenas com CNPJs que você conhece com segurança para este estabelecimento nesta cidade, no formato 00.000.000/0000-00.
- No máximo 3 números, do mais provável ao menos provável.
- Nunca invente, complete ou deduza um número. Se não souber com segurança, devolva a lista vazia.`;

/**
 * Sugere CNPJs candidatos pelo AI Gateway, sem pesquisa na web.
 * Devolve o texto bruto dos candidatos: quem chama valida os dígitos e confere na Receita Federal.
 */
export async function sugerirCnpjsIa(e: EntradaCnpjIa): Promise<string[]> {
  const dados = [
    `Nome: ${e.nome}`,
    e.cidade && `Cidade: ${e.cidade}`,
    e.estado && `UF: ${e.estado}`,
    e.endereco && `Endereço: ${e.endereco}`,
  ].filter(Boolean).join("\n");

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: INSTRUCOES,
      input: [{ role: "user", content: dados }],
      text: { format: { type: "json_schema", name: "cnpjs_candidatos", schema: SCHEMA, strict: true } },
    });
    let texto = "";
    let concluido = false;
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") texto += ev.delta;
      else if (ev.type === "response.completed") concluido = true;
    }
    if (!concluido) return [];
    const lista: unknown = (JSON.parse(texto) as { cnpjs?: unknown }).cnpjs;
    return Array.isArray(lista) ? lista.filter((c): c is string => typeof c === "string").slice(0, 3) : [];
  } catch (err) {
    if (err instanceof GatewayError) {
      console.warn(`[CNPJ Discovery] Sugestão por IA indisponível (${err.code}, HTTP ${err.httpStatus ?? "-"}).`);
    } else {
      console.warn("[CNPJ Discovery] Falha na sugestão por IA:", err);
    }
    return [];
  }
}
