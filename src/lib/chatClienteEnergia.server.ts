import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { MiniExpressApp } from "./mini-express";
import {
  JANELA_TENTATIVAS_MS, LIMITE_MENSAGENS_MINUTO, LIMITE_TENTATIVAS_EMAIL, LIMITE_TEXTO_CLIENTE, ROTULOS_DOCUMENTO, VALIDADE_SESSAO_MS,
  documentosDoCliente, emailDoLead, emailValido, fichaComHerdados, lerTokenCliente, linkClienteAtivo, montarVisaoCliente, nomeCliente,
  statusDocumentoCliente, validarCamposCliente, type ChaveDocumentoCliente,
} from "./chatClienteEnergia";
import { pendenciasFichaSolar, validarOfertasEnergia, type LeadSolar, type OfertaEnergia } from "./validacaoFichaSolar";
import { textoPropostaSelecionadaLegada } from "./chatEventosEnergia";

export type StoreChatCliente = {
  /** Lê o documento com a versão usada como trava de concorrência. */
  ler: (path: string) => Promise<{ dados: Record<string, any>; versao: string } | null>;
  /** Grava só os campos informados se o documento ainda estiver na mesma versão; false em conflito. */
  atualizar: (path: string, campos: Record<string, unknown>, versao: string) => Promise<boolean>;
  upload: (path: string, arquivo: Blob, contentType: string) => Promise<string>;
  apagar: (path: string) => Promise<void>;
  secret: () => string;
  agora?: () => number;
};

const TIPOS: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const ARQUIVO_MAX = 15 * 1024 * 1024;
const LIMITE_DOCUMENTO_FIRESTORE = 700000;
const ORIGENS = ["https://prosfec.com.br", "https://www.prosfec.com.br", "https://prosfec.lovable.app", "https://id-preview--aa418b68-b669-401a-9959-d84246bcbbb6.lovable.app", "http://localhost:8080"];
const NEGADO = "Não foi possível confirmar o acesso. Confira o link e o e-mail informado.";
const pedidoSchema = z.object({
  acao: z.enum(["entrar", "carregar", "mensagem", "ficha", "documento", "escolher"]),
  token: z.string().max(160), sessao: z.string().max(100).optional(),
  email: z.string().max(254).optional(), texto: z.string().max(LIMITE_TEXTO_CLIENTE).optional(),
  campos: z.record(z.string().max(254)).optional(), chave: z.string().max(30).optional(), ofertaId: z.string().max(100).optional(),
});

function assinaturaValida(bytes: Uint8Array, tipo: string) {
  const h = Array.from(bytes.slice(0, 12));
  if (tipo === "application/pdf") return h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46;
  if (tipo === "image/jpeg") return h[0] === 0xff && h[1] === 0xd8;
  if (tipo === "image/png") return h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
  if (tipo === "image/webp") return h[0] === 0x52 && h[1] === 0x49 && h[8] === 0x57 && h[9] === 0x45;
  return false;
}
function iguais(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
class Recusa extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }

export function registrarChatCliente(app: MiniExpressApp, store: StoreChatCliente) {
  const agora = () => (store.agora ? store.agora() : Date.now());
  const assinar = (leadId: string, codigo: string, email: string, exp: number) => {
    const secret = store.secret();
    if (!secret) throw new Recusa(503, "Atendimento indisponível. Tente novamente.");
    return createHmac("sha256", secret).update(`chat-cliente:${leadId}:${codigo}:${email}:${exp}`).digest("hex");
  };
  const sessaoValida = (sessao: unknown, leadId: string, codigo: string, email: string) => {
    const [exp, sig] = typeof sessao === "string" ? sessao.split(".") : [];
    const expira = Number(exp);
    if (!sig || !Number.isFinite(expira) || expira < agora() || expira > agora() + VALIDADE_SESSAO_MS + 60000) return false;
    return iguais(sig, assinar(leadId, codigo, email, expira));
  };
  const caminho = (leadId: string) => `leads_energia/${leadId}`;

  /** Lê o lead do link ativo; qualquer falha devolve a mesma mensagem neutra. */
  async function abrir(token: unknown) {
    const ids = lerTokenCliente(token);
    if (!ids) throw new Recusa(403, NEGADO);
    const doc = await store.ler(caminho(ids.leadId));
    const codigo = doc ? linkClienteAtivo(doc.dados) : null;
    if (!doc || !codigo || !iguais(codigo, ids.codigo)) throw new Recusa(403, NEGADO);
    return { ...ids, lead: doc.dados as LeadSolar, versao: doc.versao };
  }

  /** Aplica uma mudança com trava de versão, relendo o lead quando outra pessoa gravou no meio. */
  async function gravar(token: unknown, sessao: unknown, mudar: (lead: LeadSolar, leadId: string) => Promise<Record<string, unknown>> | Record<string, unknown>) {
    for (let tentativa = 0; tentativa < 4; tentativa++) {
      const atual = await abrir(token);
      if (!sessaoValida(sessao, atual.leadId, atual.codigo, emailDoLead(atual.lead))) throw new Recusa(401, "Sua sessão expirou. Informe o e-mail novamente.");
      const campos = await mudar(atual.lead, atual.leadId);
      const novo = { ...atual.lead, ...campos };
      if (new TextEncoder().encode(JSON.stringify(novo)).length > LIMITE_DOCUMENTO_FIRESTORE) throw new Recusa(413, "O histórico deste atendimento está cheio. Fale com seu consultor.");
      if (await store.atualizar(caminho(atual.leadId), campos, atual.versao)) return novo as LeadSolar;
    }
    throw new Recusa(409, "O atendimento foi atualizado ao mesmo tempo. Tente novamente.");
  }
  const notas = (lead: LeadSolar): Record<string, any>[] => (Array.isArray(lead["anotacoes"]) ? lead["anotacoes"] : []);
  const movimento = (iso: string) => ({ atualizadoEm: iso, ultimaMovimentacaoParceiroEm: iso, ultimaMovimentacaoClienteEm: iso });

  app.post("/api/public/chat-cliente", async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      if (!ORIGENS.includes(String(req.headers?.origin || ""))) return res.status(403).json({ error: "Abra o atendimento pelo link enviado pela PROSFEC Energy." });
      // Mensagens/dados pequenos via JSON. Arquivos em multipart, com leitura só do cabeçalho
      // para validar o tipo real e envio do Blob ao armazenamento sem cópias base64.
      if (String(req.rawBody || "").length > 20000 || Number(req.headers?.["content-length"] || 0) > ARQUIVO_MAX + 20000) return res.status(413).json({ error: "Envio acima do limite permitido." });
      let corpo = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
      let arquivoCliente: File | null = null;
      if (String(req.headers?.["content-type"] || "").includes("multipart/form-data")) {
        const form: FormData = await req.rawRequest.formData();
        const arquivo = form.get("arquivo");
        if (!arquivo || typeof arquivo === "string") return res.status(400).json({ error: "Selecione um documento para enviar." });
        arquivoCliente = arquivo;
        corpo = { acao: "documento", token: form.get("token"), sessao: form.get("sessao"), chave: form.get("chave") };
      }
      const pedido = pedidoSchema.safeParse(corpo);
      if (!pedido.success) return res.status(400).json({ error: "Confira os dados enviados e tente novamente." });
      corpo = pedido.data;
      const acao = String(corpo["acao"] || "");
      const iso = new Date(agora()).toISOString();

      if (acao === "entrar") {
        const email = String(corpo["email"] || "").trim().toLowerCase();
        // Reserva uma tentativa no banco antes de conferir o e-mail. A trava de versão
        // impede vários pedidos paralelos de contornarem o limite ou perderem a contagem.
        for (let tentativa = 0; tentativa < 4; tentativa++) {
          const atual = await abrir(corpo["token"]);
          const esperado = emailDoLead(atual.lead);
          const t = atual.lead["linkClienteTentativas"] && typeof atual.lead["linkClienteTentativas"] === "object" ? atual.lead["linkClienteTentativas"] : {};
          const inicio = Date.parse(String(t["inicio"] || ""));
          const naJanela = Number.isFinite(inicio) && agora() - inicio < JANELA_TENTATIVAS_MS;
          const total = naJanela ? Number(t["total"]) || 0 : 0;
          if (total >= LIMITE_TENTATIVAS_EMAIL) throw new Recusa(429, "Muitas tentativas. Aguarde alguns minutos ou peça um novo link ao seu consultor.");
          const reservou = await store.atualizar(caminho(atual.leadId), { linkClienteTentativas: { inicio: naJanela ? t["inicio"] : iso, total: total + 1 } }, atual.versao);
          if (!reservou) continue;
          if (!emailValido(email) || !emailValido(esperado) || !iguais(email, esperado)) return res.status(403).json({ error: NEGADO });
          const exp = agora() + VALIDADE_SESSAO_MS;
          return res.json({ sessao: `${exp}.${assinar(atual.leadId, atual.codigo, esperado, exp)}`, visao: montarVisaoCliente(atual.lead) });
        }
        throw new Recusa(429, "Muitas tentativas simultâneas. Aguarde alguns instantes.");
      }

      if (acao === "carregar") {
        const atual = await abrir(corpo["token"]);
        if (!sessaoValida(corpo["sessao"], atual.leadId, atual.codigo, emailDoLead(atual.lead))) return res.status(401).json({ error: "Sua sessão expirou. Informe o e-mail novamente." });
        return res.json({ visao: montarVisaoCliente(atual.lead) });
      }

      if (acao === "mensagem") {
        const texto = String(corpo["texto"] || "").trim();
        if (!texto || texto.length > LIMITE_TEXTO_CLIENTE) return res.status(400).json({ error: `Escreva uma mensagem de até ${LIMITE_TEXTO_CLIENTE} caracteres.` });
        const novo = await gravar(corpo["token"], corpo["sessao"], lead => {
          const recentes = notas(lead).filter(n => n?.["papel"] === "cliente" && agora() - Date.parse(String(n["data"] || "")) < 60000).length;
          if (recentes >= LIMITE_MENSAGENS_MINUTO) throw new Recusa(429, "Você enviou muitas mensagens em pouco tempo. Aguarde um minuto.");
          return { anotacoes: [...notas(lead), { id: crypto.randomUUID(), texto, autor: nomeCliente(lead), papel: "cliente", data: iso }], ...movimento(iso) };
        });
        return res.json({ visao: montarVisaoCliente(novo) });
      }

      if (acao === "ficha") {
        const novo = await gravar(corpo["token"], corpo["sessao"], lead => {
          const r = validarCamposCliente(lead, corpo["campos"]);
          if (!r.ok) throw new Recusa(400, r.erro);
          const nota = { id: crypto.randomUUID(), texto: "Cliente atualizou os dados da ficha.", autor: nomeCliente(lead), papel: "cliente", data: iso, automatica: true };
          return { ficha: { ...fichaComHerdados(lead), ...r.campos }, anotacoes: [...notas(lead), nota], ...movimento(iso) };
        });
        return res.json({ visao: montarVisaoCliente(novo) });
      }

      if (acao === "documento") {
        const chave = String(corpo["chave"] || "") as ChaveDocumentoCliente;
        if (!arquivoCliente) return res.status(400).json({ error: "Selecione um documento para enviar." });
        const tipo = arquivoCliente.type;
        if (!TIPOS[tipo]) return res.status(400).json({ error: "Envie o documento em PDF ou foto (JPG, PNG ou WEBP)." });
        if (arquivoCliente.size >= ARQUIVO_MAX || arquivoCliente.size <= 0) return res.status(413).json({ error: "Envie um arquivo não vazio com menos de 15 MB." });
        const cabecalho = new Uint8Array(await arquivoCliente.slice(0, 12).arrayBuffer());
        if (!assinaturaValida(cabecalho, tipo)) return res.status(400).json({ error: "O arquivo enviado não é um PDF ou imagem válida." });
        const nome = String(arquivoCliente.name || "documento").replace(/[^\w.\- ]/g, "_").slice(0, 100);
        const arquivoParaUpload = arquivoCliente;
        let enviado: { url: string; path: string } | null = null;
        let anterior = "";
        const liberado = (lead: LeadSolar) => {
          if (!documentosDoCliente(lead).includes(chave)) throw new Recusa(400, "Documento não solicitado neste atendimento.");
          if (statusDocumentoCliente(lead, chave) === "recebido") throw new Recusa(409, "Este documento já foi recebido. Só é possível reenviar quando houver uma pendência aberta.");
        };
        try {
          const novo = await gravar(corpo["token"], corpo["sessao"], async (lead, leadId) => {
            liberado(lead);
            if (!enviado) {
              const path = `documentos_energia/${leadId}/${chave}_cliente_${agora()}_${crypto.randomUUID()}.${TIPOS[tipo]}`;
              enviado = { url: await store.upload(path, arquivoParaUpload, tipo), path };
            }
            const docs = lead["documentos"] && typeof lead["documentos"] === "object" ? lead["documentos"] : {};
            const antigo = String(docs[chave]?.path || "");
            anterior = antigo.startsWith(`documentos_energia/${leadId}/`) && !antigo.includes("/simulacao_") ? antigo : "";
            const reenvio = { ...(lead["documentosReenvio"] && typeof lead["documentosReenvio"] === "object" ? lead["documentosReenvio"] : {}) };
            const substituiu = !!docs[chave]?.url;
            delete reenvio[chave];
            const nota = { id: crypto.randomUUID(), tipo: "documento_cliente", documento: chave, texto: `Cliente ${substituiu ? "substituiu" : "enviou"} ${ROTULOS_DOCUMENTO[chave]}. Arquivo disponível em Ficha & Documentos.`, autor: nomeCliente(lead), papel: "cliente", data: iso, automatica: true };
            return {
              documentos: { ...docs, [chave]: { url: enviado.url, path: enviado.path, nome, tipo, enviadoEm: iso, enviadoPor: "cliente" } },
              documentosReenvio: reenvio, anotacoes: [...notas(lead), nota], ...movimento(iso),
            };
          });
          // Substituição direta: o arquivo antigo sai do armazenamento (melhor esforço).
          if (anterior) await store.apagar(anterior).catch(() => undefined);
          return res.json({ visao: montarVisaoCliente(novo) });
        } catch (erro) {
          const orfao = enviado as { url: string; path: string } | null;
          // Uma resposta perdida pode ter sido confirmada no banco: nunca apagar nessa
          // situação. Só descartar o upload quando a recusa é lógica e conhecida.
          if (orfao && erro instanceof Recusa) await store.apagar(orfao.path).catch(() => undefined);
          throw erro;
        }
      }

      if (acao === "escolher") {
        const ofertaId = String(corpo["ofertaId"] || "");
        // A regra do banco confere a ficha já gravada: herda antes e-mail/telefone do cadastro inicial.
        await gravar(corpo["token"], corpo["sessao"], lead => {
          const ficha = fichaComHerdados(lead);
          return JSON.stringify(ficha) === JSON.stringify(lead["ficha"] || {}) ? { atualizadoEm: iso } : { ficha, atualizadoEm: iso };
        });
        const novo = await gravar(corpo["token"], corpo["sessao"], lead => {
          if (lead["propostaEnergiaEscolhida"]?.ofertaId === ofertaId) return { atualizadoEm: iso };
          if (lead["propostaEnergiaEscolhida"]) throw new Recusa(409, "Outra proposta já foi selecionada. Fale com seu consultor.");
          const pendencias = pendenciasFichaSolar(lead);
          if (pendencias.length) throw new Recusa(400, `Para selecionar, falta: ${pendencias.join(", ")}.`);
          const oferta: OfertaEnergia | undefined = lead["ofertasEnergia"]?.[ofertaId];
          if (!oferta || validarOfertasEnergia([oferta])) throw new Recusa(404, "Proposta não encontrada. Atualize a página.");
          const autor = nomeCliente(lead);
          const nota = {
            id: crypto.randomUUID(), tipo: "proposta_selecionada", ofertaId, empresa: oferta.empresa, modalidade: oferta.tipo,
            ...(typeof oferta.desconto === "string" && oferta.desconto ? { desconto: oferta.desconto } : {}),
            ...(typeof oferta.fidelidade === "string" && oferta.fidelidade ? { fidelidade: oferta.fidelidade } : {}),
            ...(typeof oferta.economia === "string" && oferta.economia ? { economia: oferta.economia } : {}),
            ...(typeof oferta.locacao === "string" && oferta.locacao ? { locacao: oferta.locacao } : {}),
            texto: textoPropostaSelecionadaLegada(oferta.empresa), autor: `${autor} (cliente)`, papel: "cliente", data: iso,
          };
          return {
            propostaEnergiaEscolhida: { ofertaId, empresa: oferta.empresa, tipo: oferta.tipo, selecionadaEm: iso, selecionadaPor: "cliente" },
            anotacoes: [...notas(lead), nota], ...movimento(iso),
          };
        });
        return res.json({ visao: montarVisaoCliente(novo) });
      }

      return res.status(400).json({ error: "Ação inválida." });
    } catch (erro) {
      if (erro instanceof Recusa) return res.status(erro.status).json({ error: erro.message });
      return res.status(503).json({ error: "Não foi possível concluir agora. Tente novamente em instantes." });
    }
  });
}
