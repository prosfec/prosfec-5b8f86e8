import type { LeadSolar } from "./validacaoFichaSolar";

export type CategoriaMensagemMesa = "pendencia" | "followup";

export function documentoMensagensRapidas(categoria: CategoriaMensagemMesa): string {
  return categoria === "followup" ? "mensagens_rapidas_followup_energia" : "mensagens_rapidas_energia";
}

export interface MensagemRapidaPendencia {
  id: string;
  titulo: string;
  texto: string;
}

export interface CatalogoMensagensRapidas {
  versao: 1;
  revisao: number;
  itens: MensagemRapidaPendencia[];
}

export const LIMITE_TITULO_MENSAGEM_RAPIDA = 80;
export const LIMITE_TEXTO_MENSAGEM_RAPIDA = 2000;
export const LIMITE_ITENS_MENSAGEM_RAPIDA = 50;

export function textoPropostaSelecionadaLegada(empresa: string): string {
  return `Proposta selecionada: ${empresa}. Ficha preenchida e documentos obrigatórios anexados; aguardando conferência da Mesa.`;
}

/**
 * Reconhece apenas confirmações oficiais de proposta:
 * - Notas novas gravadas com tipo "proposta_selecionada" (só emitidas por escolherPropostaEnergia).
 * - Notas legadas que batem exatamente com o texto gerado pelo sistema E cujo lead possui
 *   propostaEnergiaEscolhida oficial com a mesma empresa (impede falsificação via texto digitado).
 */
export function ehPropostaSelecionadaSolar(nota: Record<string, unknown>, lead?: LeadSolar): boolean {
  if (nota["tipo"] === "proposta_selecionada") return true;
  const escolhida = lead?.["propostaEnergiaEscolhida"];
  const empresa = escolhida && typeof escolhida === "object" ? (escolhida as Record<string, unknown>)["empresa"] : undefined;
  if (nota["papel"] === "parceiro" && typeof empresa === "string" && empresa.trim() && nota["texto"] === textoPropostaSelecionadaLegada(empresa)) {
    return true;
  }
  return false;
}

export function ehPendenciaMesaSolar(nota: Record<string, unknown>): boolean {
  return nota["tipo"] === "pendencia_mesa" && (nota["papel"] || "adm") !== "parceiro";
}

export function estadoPropostaSelecionadaSolar(lead: LeadSolar): { codigo: "pendente" | "enviado" | "concluido" | "encerrado"; texto: string } {
  const status = lead["status"];
  if (status === "concluido") return { codigo: "concluido", texto: "Atendimento concluído" };
  if (status === "arquivado" || status === "cancelado") return { codigo: "encerrado", texto: "Atendimento encerrado" };
  if (status === "contrato_enviado") return { codigo: "enviado", texto: "Contrato enviado para assinatura" };
  return { codigo: "pendente", texto: "Aguardando conferência da Mesa" };
}

export function catalogoMensagensRapidasInicial(): CatalogoMensagensRapidas {
  return { versao: 1, revisao: 0, itens: [] };
}

export function validarMensagemRapida(titulo: string, texto: string): { titulo: string; texto: string } {
  const t = titulo.trim();
  const body = texto.trim();
  if (!t) throw new Error("Informe um título para a mensagem rápida.");
  if (t.length > LIMITE_TITULO_MENSAGEM_RAPIDA) throw new Error(`O título pode ter no máximo ${LIMITE_TITULO_MENSAGEM_RAPIDA} caracteres.`);
  if (!body) throw new Error("Informe o texto da mensagem.");
  if (body.length > LIMITE_TEXTO_MENSAGEM_RAPIDA) throw new Error(`O texto pode ter no máximo ${LIMITE_TEXTO_MENSAGEM_RAPIDA} caracteres.`);
  return { titulo: t, texto: body };
}

export function validarCatalogoMensagensRapidas(raw: unknown): CatalogoMensagensRapidas {
  if (!raw || typeof raw !== "object") return catalogoMensagensRapidasInicial();
  const obj = raw as Record<string, unknown>;
  const revisao = typeof obj["revisao"] === "number" && Number.isInteger(obj["revisao"]) && obj["revisao"] >= 0 ? obj["revisao"] : 0;
  const lista = Array.isArray(obj["itens"]) ? obj["itens"] : [];
  const itens: MensagemRapidaPendencia[] = [];
  for (const item of lista) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (typeof r["id"] !== "string" || !r["id"].trim()) continue;
    if (typeof r["titulo"] !== "string" || !r["titulo"].trim()) continue;
    if (typeof r["texto"] !== "string" || !r["texto"].trim()) continue;
    itens.push({ id: r["id"].trim(), titulo: r["titulo"].trim(), texto: r["texto"].trim() });
  }
  return { versao: 1, revisao, itens };
}

export function salvarItemMensagemRapida(
  atual: CatalogoMensagensRapidas,
  entrada: { id?: string; titulo: string; texto: string },
  gerarId: () => string = () => crypto.randomUUID(),
): CatalogoMensagensRapidas {
  const limpo = validarMensagemRapida(entrada.titulo, entrada.texto);
  const existente = entrada.id ? atual.itens.some(i => i.id === entrada.id) : false;
  if (!existente && atual.itens.length >= LIMITE_ITENS_MENSAGEM_RAPIDA) {
    throw new Error(`Limite de ${LIMITE_ITENS_MENSAGEM_RAPIDA} mensagens rápidas atingido.`);
  }
  const itens = existente
    ? atual.itens.map(i => i.id === entrada.id ? { id: i.id, ...limpo } : i)
    : [...atual.itens, { id: entrada.id?.trim() || gerarId(), ...limpo }];
  return { versao: 1, revisao: atual.revisao + 1, itens };
}

export function removerItemMensagemRapida(atual: CatalogoMensagensRapidas, id: string): CatalogoMensagensRapidas {
  const itens = atual.itens.filter(i => i.id !== id);
  if (itens.length === atual.itens.length) return atual;
  return { versao: 1, revisao: atual.revisao + 1, itens };
}

export function criarNotaPendenciaMesa(item: MensagemRapidaPendencia, agora: string, gerarId: () => string = () => crypto.randomUUID()) {
  const limpo = validarMensagemRapida(item.titulo, item.texto);
  return {
    id: gerarId(),
    tipo: "pendencia_mesa",
    titulo: limpo.titulo,
    texto: limpo.texto,
    autor: "Mesa PROSFEC",
    papel: "adm",
    data: agora,
  };
}

export function ehFollowupMesaSolar(nota: Record<string, unknown>): boolean {
  return nota["tipo"] === "followup_mesa" && nota["papel"] === "adm";
}

export function criarNotaFollowupMesa(item: MensagemRapidaPendencia, agora: string, gerarId: () => string = () => crypto.randomUUID()) {
  return { ...criarNotaPendenciaMesa(item, agora, gerarId), tipo: "followup_mesa" };
}
