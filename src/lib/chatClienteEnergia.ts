// Link do cliente no Chat Operacional solar (/chat-cliente/<token>).
// Regras puras, compartilhadas entre o servidor, os painéis e a tela do cliente.
import { DISTRIBUIDORAS } from "./catalogoUsinas";
import { pendenciasFichaSolar, tipoFichaSolar, urlPdfSegura, type LeadSolar } from "./validacaoFichaSolar";

export const ROTA_CHAT_CLIENTE = "/chat-cliente";
export const TAMANHO_CODIGO_LINK = 32;
export const LIMITE_TEXTO_CLIENTE = 2000;
export const LIMITE_MENSAGENS_MINUTO = 6;
export const LIMITE_TENTATIVAS_EMAIL = 8;
export const JANELA_TENTATIVAS_MS = 15 * 60 * 1000;
export const VALIDADE_SESSAO_MS = 12 * 60 * 60 * 1000;
export const ESTADOS_CIVIS_CLIENTE = ["Solteiro(a)", "Casado(a)", "União Estável", "Divorciado(a)", "Viúvo(a)"] as const;

export type ChaveDocumentoCliente = "contaLuz" | "rgFrente" | "rgVerso" | "cartaoCnpj" | "contratoSocial";
export const ROTULOS_DOCUMENTO: Record<ChaveDocumentoCliente, string> = {
  contaLuz: "Conta de luz",
  rgFrente: "RG/CNH frente",
  rgVerso: "RG/CNH verso",
  cartaoCnpj: "Cartão CNPJ",
  contratoSocial: "Contrato Social ou CCMEI",
};
const DOCS_PF: ChaveDocumentoCliente[] = ["contaLuz", "rgFrente", "rgVerso"];
const DOCS_PJ: ChaveDocumentoCliente[] = [...DOCS_PF, "cartaoCnpj", "contratoSocial"];

export type ChaveCampoCliente = "nomeCompleto" | "cpf" | "email" | "telefone" | "estadoCivil" | "profissao" | "razaoSocial" | "cnpj" | "distribuidora";
const CAMPOS_PF: [ChaveCampoCliente, string][] = [
  ["nomeCompleto", "Nome completo do titular"], ["cpf", "CPF"], ["email", "E-mail"], ["telefone", "Telefone"],
  ["estadoCivil", "Estado civil"], ["profissao", "Profissão"], ["distribuidora", "Distribuidora de energia"],
];
const CAMPOS_PJ: [ChaveCampoCliente, string][] = [["razaoSocial", "Razão social"], ["cnpj", "CNPJ"], ...CAMPOS_PF];

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const mapa = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});
const fechado = (lead: LeadSolar) => ["concluido", "arquivado", "cancelado"].includes(lead["status"]);

/** Token do link: 32 caracteres aleatórios seguidos do identificador do atendimento. */
export function montarTokenCliente(codigo: string, leadId: string): string {
  return `${codigo}${leadId}`;
}
export function lerTokenCliente(token: unknown): { codigo: string; leadId: string } | null {
  if (typeof token !== "string" || token.length > 160) return null;
  const codigo = token.slice(0, TAMANHO_CODIGO_LINK);
  const leadId = token.slice(TAMANHO_CODIGO_LINK);
  if (!/^[a-f0-9]{32}$/.test(codigo) || !/^[A-Za-z0-9_-]{6,100}$/.test(leadId)) return null;
  return { codigo, leadId };
}
export function urlChatCliente(origem: string, codigo: string, leadId: string): string {
  return `${origem.replace(/\/+$/, "")}${ROTA_CHAT_CLIENTE}/${montarTokenCliente(codigo, leadId)}`;
}

export function emailDoLead(lead: LeadSolar): string {
  return (texto(mapa(lead["ficha"])["email"]) || texto(lead["email"])).toLowerCase();
}
export function emailValido(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}
export function linkClienteAtivo(lead: LeadSolar): string | null {
  const link = mapa(lead["linkCliente"]);
  return link["ativo"] === true && /^[a-f0-9]{32}$/.test(String(link["codigo"] || "")) && !fechado(lead) ? String(link["codigo"]) : null;
}
/** Motivo que impede gerar o link agora, ou null quando pode gerar. */
export function impedimentoLinkCliente(lead: LeadSolar): string | null {
  if (fechado(lead)) return "Atendimento encerrado: o link do cliente não está disponível.";
  if (!emailValido(emailDoLead(lead))) return "Cadastre o e-mail do cliente em Ficha & Documentos antes de gerar o link.";
  return null;
}
export function nomeCliente(lead: LeadSolar): string {
  const nome = texto(mapa(lead["ficha"])["nomeCompleto"]) || texto(lead["contatoNome"]) || texto(lead["nomeRepresentante"]) || "";
  const partes = nome.split(/\s+/).filter(Boolean);
  return (partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1]}` : partes[0] || "Cliente").slice(0, 60);
}

/** Ficha com e-mail e telefone herdados do cadastro inicial, para a conferência de ficha completa. */
export function fichaComHerdados(lead: LeadSolar): Record<string, any> {
  const ficha = { ...mapa(lead["ficha"]) };
  if (!texto(ficha["email"]) && texto(lead["email"])) ficha["email"] = texto(lead["email"]);
  if (!texto(ficha["telefone"]) && texto(lead["telefone"])) ficha["telefone"] = texto(lead["telefone"]);
  return ficha;
}

export function documentosDoCliente(lead: LeadSolar): ChaveDocumentoCliente[] {
  return tipoFichaSolar(lead) === "PJ" ? DOCS_PJ : DOCS_PF;
}
export function statusDocumentoCliente(lead: LeadSolar, chave: ChaveDocumentoCliente): "pendente" | "recebido" | "reenvio" {
  if (!urlPdfSegura(mapa(mapa(lead["documentos"])[chave])["url"])) return "pendente";
  return mapa(lead["documentosReenvio"])[chave] ? "reenvio" : "recebido";
}

/** Documentos citados em uma pendência da Mesa (título + texto), liberados para reenvio pelo cliente. */
export function documentosDaPendencia(titulo: string, corpo: string): ChaveDocumentoCliente[] {
  const t = `${titulo} ${corpo}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const achados = new Set<ChaveDocumentoCliente>();
  if (/fatura|conta de luz|conta de energia/.test(t)) achados.add("contaLuz");
  if (/cartao (do )?cnpj/.test(t)) achados.add("cartaoCnpj");
  if (/contrato social|ccmei/.test(t)) achados.add("contratoSocial");
  if (/\b(rg|cnh)\b/.test(t)) {
    const frente = /frente/.test(t), verso = /verso/.test(t);
    if (frente || !verso) achados.add("rgFrente");
    if (verso || !frente) achados.add("rgVerso");
  }
  return (Object.keys(ROTULOS_DOCUMENTO) as ChaveDocumentoCliente[]).filter(c => achados.has(c));
}

function digitos(v: string) { return v.replace(/\D/g, ""); }
export function cpfValido(valor: string): boolean {
  const d = digitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

/** Valida e normaliza os campos que o cliente preenche; só aceita campos ainda vazios na ficha. */
export function validarCamposCliente(lead: LeadSolar, entrada: unknown): { ok: true; campos: Record<string, string> } | { ok: false; erro: string } {
  const bruto = mapa(entrada);
  const ficha = fichaComHerdados(lead);
  const permitidos = (tipoFichaSolar(lead) === "PJ" ? CAMPOS_PJ : CAMPOS_PF).filter(([k]) => !texto(ficha[k]));
  const campos: Record<string, string> = {};
  for (const [chave, rotulo] of permitidos) {
    const v = texto(bruto[chave]).replace(/\s+/g, " ");
    if (!v) continue;
    if (chave === "cpf") {
      if (!cpfValido(v)) return { ok: false, erro: "Confira o CPF informado." };
      const d = digitos(v);
      campos[chave] = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
    } else if (chave === "cnpj") {
      const d = digitos(v);
      if (d.length !== 14) return { ok: false, erro: "Confira o CNPJ informado." };
      campos[chave] = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
    } else if (chave === "telefone") {
      const d = digitos(v);
      if (d.length < 10 || d.length > 11) return { ok: false, erro: "Informe o telefone com DDD." };
      campos[chave] = d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    } else if (chave === "email") {
      if (!emailValido(v.toLowerCase())) return { ok: false, erro: "Informe um e-mail válido." };
      campos[chave] = v.toLowerCase();
    } else if (chave === "estadoCivil") {
      if (!(ESTADOS_CIVIS_CLIENTE as readonly string[]).includes(v)) return { ok: false, erro: "Selecione o estado civil." };
      campos[chave] = v;
    } else if (chave === "distribuidora") {
      if (!DISTRIBUIDORAS.some(d => d.nome === v)) return { ok: false, erro: "Selecione a distribuidora de energia." };
      campos[chave] = v;
    } else {
      if (v.length < 2 || v.length > 160) return { ok: false, erro: `Confira o campo ${rotulo}.` };
      if (chave === "nomeCompleto" && v.split(" ").filter(p => p.length >= 2).length < 2) return { ok: false, erro: "Informe nome e sobrenome do titular." };
      campos[chave] = v;
    }
  }
  if (!Object.keys(campos).length) return { ok: false, erro: "Preencha pelo menos um campo pendente." };
  return { ok: true, campos };
}

export interface MensagemCliente {
  id: string;
  tipo: "texto" | "pendencia" | "followup" | "simulacao" | "escolha" | "solicitacao";
  lado: "mesa" | "parceiro" | "cliente";
  autor: string;
  titulo?: string;
  texto: string;
  data: string;
  ofertaIds?: string[];
  documentos?: { chave: ChaveDocumentoCliente; rotulo: string; aberto: boolean }[];
  anexo?: { url: string; nome: string };
  linkAssinatura?: string;
}
export interface OfertaCliente {
  id: string; tipo: "gd" | "alugsol"; empresa: string; desconto: string; economia: string; locacao: string;
  fidelidade: string; regras: string; observacao: string; pdfUrl: string;
}
export interface VisaoCliente {
  titulo: string;
  cliente: string;
  etapa: string;
  mensagens: MensagemCliente[];
  ficha: { tipo: "PF" | "PJ"; campos: { chave: ChaveCampoCliente; rotulo: string; preenchido: boolean }[] };
  documentos: { chave: ChaveDocumentoCliente; rotulo: string; status: "pendente" | "recebido" | "reenvio" }[];
  ofertas: Record<string, OfertaCliente>;
  escolhida: string | null;
  pendenciasEscolha: string[];
}

const ETAPAS: Record<string, string> = {
  novo: "Análise inicial", atendimento: "Em atendimento", contrato_enviado: "Contrato enviado para assinatura",
};

/**
 * Projeção segura do atendimento para o cliente: nunca inclui notas internas, valores já
 * preenchidos da ficha, arquivos enviados, comissões ou dados da parceria.
 */
export function montarVisaoCliente(lead: LeadSolar): VisaoCliente {
  const notas: Record<string, any>[] = Array.isArray(lead["anotacoes"]) ? lead["anotacoes"].filter((n: unknown) => n && typeof n === "object") : [];
  const visiveis = notas.filter(n => n["interna"] !== true);
  const ultimaPendencia = new Map<string, number>();
  visiveis.forEach((n, i) => {
    if (n["tipo"] === "pendencia_mesa" && Array.isArray(n["documentos"])) for (const c of n["documentos"]) ultimaPendencia.set(String(c), i);
  });
  const docs = documentosDoCliente(lead);
  const mensagens: MensagemCliente[] = visiveis.map((n, i) => {
    const papel = n["papel"] === "cliente" ? "cliente" : n["papel"] === "parceiro" ? "parceiro" : "mesa";
    const tipo = n["tipo"] === "pendencia_mesa" ? "pendencia" : n["tipo"] === "followup_mesa" ? "followup" : n["tipo"] === "simulacao" ? "simulacao"
      : n["tipo"] === "proposta_selecionada" ? "escolha" : n["tipo"] === "solicitacao_cotacao" ? "solicitacao" : "texto";
    const msg: MensagemCliente = {
      id: texto(n["id"]) || `${i}-${texto(n["data"])}`,
      tipo, lado: papel,
      autor: papel === "mesa" ? "Mesa PROSFEC" : texto(n["autor"]).slice(0, 80) || (papel === "cliente" ? "Você" : "Parceiro"),
      texto: texto(n["texto"]),
      data: texto(n["data"]),
    };
    if (texto(n["titulo"])) msg.titulo = texto(n["titulo"]);
    if (tipo === "escolha" && texto(n["empresa"])) msg.titulo = texto(n["empresa"]);
    if (tipo === "simulacao" && Array.isArray(n["ofertaIds"])) msg.ofertaIds = n["ofertaIds"].filter((id: unknown): id is string => typeof id === "string");
    if (tipo === "pendencia" && Array.isArray(n["documentos"])) {
      msg.documentos = docs.filter(c => n["documentos"].includes(c)).map(chave => ({
        chave, rotulo: ROTULOS_DOCUMENTO[chave],
        aberto: ultimaPendencia.get(chave) === i && statusDocumentoCliente(lead, chave) !== "recebido",
      }));
    }
    if (urlPdfSegura(n["anexoUrl"])) msg.anexo = { url: n["anexoUrl"], nome: texto(n["anexoNome"]).slice(0, 120) || "Documento" };
    if (urlPdfSegura(n["linkAssinatura"])) msg.linkAssinatura = n["linkAssinatura"];
    return msg;
  });
  const ofertas: Record<string, OfertaCliente> = {};
  for (const [id, bruto] of Object.entries(mapa(lead["ofertasEnergia"]))) {
    const o = mapa(bruto);
    if (!texto(o["empresa"]) || !urlPdfSegura(o["pdfUrl"])) continue;
    ofertas[id] = {
      id, tipo: o["tipo"] === "alugsol" ? "alugsol" : "gd", empresa: texto(o["empresa"]), desconto: texto(o["desconto"]),
      economia: texto(o["economia"]), locacao: texto(o["locacao"]), fidelidade: texto(o["fidelidade"]),
      regras: texto(o["regras"]), observacao: texto(o["observacao"]), pdfUrl: o["pdfUrl"],
    };
  }
  const tipo = tipoFichaSolar(lead);
  const ficha = fichaComHerdados(lead);
  const escolhida = texto(mapa(lead["propostaEnergiaEscolhida"])["ofertaId"]);
  return {
    titulo: texto(lead["nomeEmpresa"]).slice(0, 120) || "Seu atendimento",
    cliente: nomeCliente(lead),
    etapa: ETAPAS[String(lead["status"] || "novo")] || "Em atendimento",
    mensagens,
    ficha: { tipo, campos: (tipo === "PJ" ? CAMPOS_PJ : CAMPOS_PF).map(([chave, rotulo]) => ({ chave, rotulo, preenchido: !!texto(ficha[chave]) })) },
    documentos: docs.map(chave => ({ chave, rotulo: ROTULOS_DOCUMENTO[chave], status: statusDocumentoCliente(lead, chave) })),
    ofertas,
    escolhida: escolhida || null,
    pendenciasEscolha: pendenciasFichaSolar({ ...lead, ficha }),
  };
}
