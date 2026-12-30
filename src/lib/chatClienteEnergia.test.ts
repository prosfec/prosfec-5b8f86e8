import { describe, it, expect } from "vitest";
import express from "./mini-express";
import { registrarChatCliente, type StoreChatCliente } from "./chatClienteEnergia.server";
import { documentosDaPendencia, impedimentoLinkCliente, lerTokenCliente, montarTokenCliente, montarVisaoCliente, validarCamposCliente } from "./chatClienteEnergia";

const CODIGO = "0123456789abcdef0123456789abcdef";
const LEAD_ID = "leadSolar0001";
const TOKEN = montarTokenCliente(CODIGO, LEAD_ID);
const PDF = btoa("%PDF-1.4 conteudo");
const url = (n: string) => `https://firebasestorage.googleapis.com/v0/b/x/o/${n}`;

function leadBase(): Record<string, any> {
  return {
    nomeEmpresa: "Mercadinho Bom Preço", status: "atendimento", email: "cliente@email.com", telefone: "98991234567",
    parceiroId: "p1", comissaoParceiro: 900, comissaoParceiroPct: 40,
    linkCliente: { codigo: CODIGO, ativo: true },
    ficha: { tipo: "PF", nomeCompleto: "Marcos Vinícius Silva" },
    documentos: { contaLuz: { url: url("conta.pdf"), path: `documentos_energia/${LEAD_ID}/contaLuz_1.pdf` } },
    ofertasEnergia: { o1: { id: "o1", pacoteId: "pk", tipo: "gd", empresa: "Usina 121", desconto: "20", economia: "300,00", locacao: "", regras: "Regras da usina", pdfUrl: url("proposta.pdf"), pdfNome: "p.pdf", criadaEm: "2026-12-30T10:00:00.000Z" } },
    anotacoes: [
      { texto: "Bem-vindo ao atendimento", autor: "Mesa PROSFEC", papel: "adm", data: "2026-12-30T10:00:00.000Z" },
      { texto: "Cliente difícil, alinhar comissão", autor: "Mesa PROSFEC", papel: "adm", interna: true, data: "2026-12-30T10:01:00.000Z" },
      { id: "pk", tipo: "simulacao", ofertaIds: ["o1"], texto: "Pacote", papel: "adm", data: "2026-12-30T10:02:00.000Z" },
    ],
  };
}

function montar(lead: Record<string, any> | null = leadBase()) {
  const banco = { lead, versao: 1, apagados: [] as string[], enviados: [] as string[], agora: Date.parse("2026-12-30T12:00:00.000Z") };
  const store: StoreChatCliente = {
    ler: async () => (banco.lead ? { dados: structuredClone(banco.lead), versao: String(banco.versao) } : null),
    atualizar: async (_p, campos, versao) => {
      if (versao !== String(banco.versao) || !banco.lead) return false;
      banco.lead = { ...banco.lead, ...structuredClone(campos) }; banco.versao++;
      return true;
    },
    upload: async path => { banco.enviados.push(path); return url(encodeURIComponent(path)); },
    apagar: async path => { banco.apagados.push(path); },
    secret: () => "segredo-de-teste",
    agora: () => banco.agora,
  };
  const app = express();
  app.use(express.json());
  registrarChatCliente(app, store);
  const chamar = async (corpo: Record<string, unknown>, origin = "https://prosfec.com.br") => {
    let req: Request;
    if (corpo["acao"] === "documento") {
      const f = corpo["arquivo"] as { base64: string; tipo: string; nome: string };
      const form = new FormData();
      form.set("token", String(corpo["token"])); form.set("sessao", String(corpo["sessao"])); form.set("chave", String(corpo["chave"]));
      form.set("arquivo", new Blob([Uint8Array.from(atob(f.base64), c => c.charCodeAt(0))], { type: f.tipo }), f.nome);
      req = new Request("https://prosfec.com.br/api/public/chat-cliente", { method: "POST", headers: { origin }, body: form });
    } else req = new Request("https://prosfec.com.br/api/public/chat-cliente", { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(corpo) });
    const r: Response = await app.handle(req);
    return { status: r.status, dados: (await r.json()) as Record<string, any> };
  };
  const entrar = async () => (await chamar({ acao: "entrar", token: TOKEN, email: "Cliente@Email.com " })).dados["sessao"] as string;
  return { banco, chamar, entrar };
}

describe("link do cliente — regras puras", () => {
  it("lê o token e recusa formatos inválidos", () => {
    expect(lerTokenCliente(TOKEN)).toEqual({ codigo: CODIGO, leadId: LEAD_ID });
    expect(lerTokenCliente("curto")).toBeNull();
    expect(lerTokenCliente(`${CODIGO}../x`)).toBeNull();
  });
  it("só gera link com e-mail do cliente e atendimento aberto", () => {
    expect(impedimentoLinkCliente(leadBase())).toBeNull();
    expect(impedimentoLinkCliente({ ...leadBase(), email: "" })).toMatch(/e-mail/);
    expect(impedimentoLinkCliente({ ...leadBase(), status: "concluido" })).toMatch(/encerrado/);
  });
  it("vincula a pendência ao documento citado", () => {
    expect(documentosDaPendencia("Pendência — Fatura ilegível ou incompleta", "Reanexe a fatura")).toEqual(["contaLuz"]);
    expect(documentosDaPendencia("Pendência documental — Falta RG frente", "falta o RG frente do cliente")).toEqual(["rgFrente"]);
    expect(documentosDaPendencia("Pendência documental — Falta RG verso", "falta o RG verso")).toEqual(["rgVerso"]);
    expect(documentosDaPendencia("Pendência documental — RG ilegível", "Reanexe frente e verso")).toEqual(["rgFrente", "rgVerso"]);
    expect(documentosDaPendencia("Falta Cartão CNPJ", "")).toEqual(["cartaoCnpj"]);
    expect(documentosDaPendencia("Falta Contrato Social/CCMEI", "")).toEqual(["contratoSocial"]);
    expect(documentosDaPendencia("Pendência — Proposta vencida", "Solicite nova cotação")).toEqual([]);
  });
  it("mostra o chat ao cliente sem notas internas, valores da ficha, arquivos ou comissões", () => {
    const visao = montarVisaoCliente(leadBase());
    const bruto = JSON.stringify(visao);
    expect(visao.mensagens.map(m => m.texto)).toEqual(["Bem-vindo ao atendimento", "Pacote"]);
    expect(bruto).not.toContain("alinhar comissão");
    expect(bruto).not.toContain("conta.pdf");
    expect(bruto).not.toContain("comissaoParceiro");
    expect(bruto).not.toContain("cliente@email.com");
    expect(visao.documentos).toEqual([
      { chave: "contaLuz", rotulo: "Conta de luz", status: "recebido" },
      { chave: "rgFrente", rotulo: "RG/CNH frente", status: "pendente" },
      { chave: "rgVerso", rotulo: "RG/CNH verso", status: "pendente" },
    ]);
    expect(visao.ofertas["o1"]?.empresa).toBe("Usina 121");
    expect(visao.pendenciasEscolha).toContain("CPF");
  });
  it("cliente só preenche campo ainda vazio e com CPF válido", () => {
    expect(validarCamposCliente(leadBase(), { cpf: "111.111.111-11" })).toEqual({ ok: false, erro: "Confira o CPF informado." });
    expect(validarCamposCliente(leadBase(), { nomeCompleto: "Outro Nome" }).ok).toBe(false);
    expect(validarCamposCliente(leadBase(), { cpf: "52998224725", profissao: "Comerciante" })).toEqual({ ok: true, campos: { cpf: "529.982.247-25", profissao: "Comerciante" } });
  });
});

describe("link do cliente — ponte do servidor", () => {
  it("libera o chat somente com o e-mail cadastrado e mensagem neutra no erro", async () => {
    const { chamar, banco } = montar();
    const errado = await chamar({ acao: "entrar", token: TOKEN, email: "outro@email.com" });
    expect(errado.status).toBe(403);
    expect(errado.dados["visao"]).toBeUndefined();
    expect(banco.lead?.["linkClienteTentativas"].total).toBe(1);
    const certo = await chamar({ acao: "entrar", token: TOKEN, email: "CLIENTE@email.com" });
    expect(certo.status).toBe(200);
    expect(certo.dados["sessao"]).toBeTruthy();
    expect((await chamar({ acao: "carregar", token: TOKEN, sessao: "1.abc" })).status).toBe(401);
    expect((await chamar({ acao: "entrar", token: TOKEN, email: "cliente@email.com" }, "https://outro.site")).status).toBe(403);
  });
  it("bloqueia após muitas tentativas de e-mail", async () => {
    const { chamar } = montar();
    for (let i = 0; i < 8; i++) await chamar({ acao: "entrar", token: TOKEN, email: `x${i}@email.com` });
    expect((await chamar({ acao: "entrar", token: TOKEN, email: "cliente@email.com" })).status).toBe(429);
  });
  it("link encerrado, substituído ou atendimento concluído deixa de abrir", async () => {
    for (const mudanca of [{ linkCliente: { codigo: CODIGO, ativo: false } }, { linkCliente: { codigo: "f".repeat(32), ativo: true } }, { status: "concluido" }, { status: "cancelado" }]) {
      const { chamar, entrar, banco } = montar();
      const sessao = await entrar();
      banco.lead = { ...banco.lead, ...mudanca };
      expect((await chamar({ acao: "carregar", token: TOKEN, sessao })).status).toBe(403);
      expect((await chamar({ acao: "mensagem", token: TOKEN, sessao, texto: "oi" })).status).toBe(403);
    }
  });
  it("grava a mensagem como Cliente, avisa Mesa e parceiro e limita o envio por minuto", async () => {
    const { chamar, entrar, banco } = montar();
    const sessao = await entrar();
    const r = await chamar({ acao: "mensagem", token: TOKEN, sessao, texto: " Olá, enviei a conta " });
    expect(r.status).toBe(200);
    const nota = banco.lead?.["anotacoes"].at(-1);
    expect(nota).toMatchObject({ texto: "Olá, enviei a conta", papel: "cliente", autor: "Marcos Silva" });
    expect(banco.lead?.["ultimaMovimentacaoParceiroEm"]).toBe("2026-12-30T12:00:00.000Z");
    expect(banco.lead?.["ultimaMovimentacaoClienteEm"]).toBe("2026-12-30T12:00:00.000Z");
    expect(banco.lead?.["comissaoParceiro"]).toBe(900);
    for (let i = 0; i < 5; i++) expect((await chamar({ acao: "mensagem", token: TOKEN, sessao, texto: `m${i}` })).status).toBe(200);
    expect((await chamar({ acao: "mensagem", token: TOKEN, sessao, texto: "demais" })).status).toBe(429);
  });
  it("envia documento pendente direto na ficha, sem expor o arquivo, e trava novo envio", async () => {
    const { chamar, entrar, banco } = montar();
    const sessao = await entrar();
    const arquivo = { base64: PDF, tipo: "application/pdf", nome: "rg.pdf" };
    const r = await chamar({ acao: "documento", token: TOKEN, sessao, chave: "rgFrente", arquivo });
    expect(r.status).toBe(200);
    expect(banco.lead?.["documentos"].rgFrente).toMatchObject({ tipo: "application/pdf", enviadoPor: "cliente" });
    expect(banco.lead?.["documentos"].contaLuz.path).toContain("contaLuz_1.pdf");
    expect(JSON.stringify(r.dados)).not.toContain("rgFrente_cliente");
    expect(r.dados["visao"].documentos[1].status).toBe("recebido");
    expect((await chamar({ acao: "documento", token: TOKEN, sessao, chave: "rgFrente", arquivo })).status).toBe(409);
    expect((await chamar({ acao: "documento", token: TOKEN, sessao, chave: "contaLuz", arquivo })).status).toBe(409);
    expect((await chamar({ acao: "documento", token: TOKEN, sessao, chave: "rgVerso", arquivo: { ...arquivo, base64: btoa("nao e pdf") } })).status).toBe(400);
    expect((await chamar({ acao: "documento", token: TOKEN, sessao, chave: "cartaoCnpj", arquivo })).status).toBe(400);
  });
  it("substitui o documento quando a Mesa abre pendência e apaga o arquivo antigo", async () => {
    const lead = leadBase();
    lead["documentosReenvio"] = { contaLuz: { notaId: "pend1", em: "2026-12-30T11:00:00.000Z" } };
    lead["anotacoes"].push({ id: "pend1", tipo: "pendencia_mesa", titulo: "Fatura ilegível", texto: "Reanexe a fatura", papel: "adm", documentos: ["contaLuz"], data: "2026-12-30T11:00:00.000Z" });
    const { chamar, entrar, banco } = montar(lead);
    const sessao = await entrar();
    const antes = (await chamar({ acao: "carregar", token: TOKEN, sessao })).dados["visao"];
    expect(antes.mensagens.at(-1).documentos).toEqual([{ chave: "contaLuz", rotulo: "Conta de luz", aberto: true }]);
    const r = await chamar({ acao: "documento", token: TOKEN, sessao, chave: "contaLuz", arquivo: { base64: PDF, tipo: "application/pdf", nome: "nova.pdf" } });
    expect(r.status).toBe(200);
    expect(banco.apagados).toEqual([`documentos_energia/${LEAD_ID}/contaLuz_1.pdf`]);
    expect(banco.lead?.["documentosReenvio"]).toEqual({});
    expect(banco.lead?.["documentos"].contaLuz.path).toContain("contaLuz_cliente_");
    expect(r.dados["visao"].mensagens.find((m: any) => m.tipo === "pendencia").documentos[0].aberto).toBe(false);
    expect(banco.lead?.["anotacoes"].at(-1).texto).toContain("Cliente substituiu Conta de luz");
  });
  it("pendência de reenvio mantém a seleção bloqueada mesmo com arquivo antigo recebido", async () => {
    const lead = leadBase();
    lead["ficha"] = { tipo: "PF", nomeCompleto: "Marcos Silva", cpf: "529.982.247-25", email: "cliente@email.com", telefone: "98991234567", estadoCivil: "Casado(a)", profissao: "Comerciante" };
    lead["documentos"].rgFrente = { url: url("rg1.pdf") };
    lead["documentos"].rgVerso = { url: url("rg2.pdf") };
    lead["documentosReenvio"] = { contaLuz: { notaId: "n1" } };
    const { chamar, entrar } = montar(lead);
    const sessao = await entrar();
    expect(montarVisaoCliente(lead).pendenciasEscolha).toEqual(["Conta de luz"]);
    expect((await chamar({ acao: "escolher", token: TOKEN, sessao, ofertaId: "o1" })).status).toBe(400);
  });
  it("uma gravação simultânea não sobrescreve mensagens da Mesa", async () => {
    let lead = leadBase();
    let versao = 1;
    let conflito = false;
    const store: StoreChatCliente = {
      ler: async () => ({ dados: structuredClone(lead), versao: String(versao) }),
      atualizar: async (_p, campos, lida) => {
        if (campos["anotacoes"] && !conflito) {
          conflito = true; lead["anotacoes"].push({ texto: "Resposta simultânea da Mesa", papel: "adm", data: "2026-12-30T12:00:00.000Z" }); versao++;
          return false;
        }
        if (lida !== String(versao)) return false;
        lead = { ...lead, ...structuredClone(campos) }; versao++; return true;
      },
      upload: async () => "", apagar: async () => undefined, secret: () => "teste", agora: () => Date.parse("2026-12-30T12:00:00.000Z"),
    };
    const app = express(); app.use(express.json()); registrarChatCliente(app, store);
    const pedir = async (body: Record<string, unknown>) => {
      const r: Response = await app.handle(new Request("https://prosfec.com.br/api/public/chat-cliente", { method: "POST", headers: { origin: "https://prosfec.com.br", "content-type": "application/json" }, body: JSON.stringify(body) }));
      return { status: r.status, dados: await r.json() };
    };
    const sessao = (await pedir({ acao: "entrar", token: TOKEN, email: "cliente@email.com" })).dados.sessao;
    expect((await pedir({ acao: "mensagem", token: TOKEN, sessao, texto: "Mensagem do cliente" })).status).toBe(200);
    expect(lead["anotacoes"].slice(-2).map((n: Record<string, string>) => n["texto"])).toEqual(["Resposta simultânea da Mesa", "Mensagem do cliente"]);
  });
  it("cliente só seleciona a proposta com ficha e documentos completos", async () => {
    const { chamar, entrar, banco } = montar();
    const sessao = await entrar();
    expect((await chamar({ acao: "escolher", token: TOKEN, sessao, ofertaId: "o1" })).status).toBe(400);
    expect(banco.lead?.["propostaEnergiaEscolhida"]).toBeUndefined();
    expect((await chamar({ acao: "ficha", token: TOKEN, sessao, campos: { cpf: "529.982.247-25", estadoCivil: "Casado(a)", profissao: "Comerciante" } })).status).toBe(200);
    const arquivo = { base64: PDF, tipo: "application/pdf", nome: "rg.pdf" };
    await chamar({ acao: "documento", token: TOKEN, sessao, chave: "rgFrente", arquivo });
    await chamar({ acao: "documento", token: TOKEN, sessao, chave: "rgVerso", arquivo });
    const r = await chamar({ acao: "escolher", token: TOKEN, sessao, ofertaId: "o1" });
    expect(r.status).toBe(200);
    expect(banco.lead?.["propostaEnergiaEscolhida"]).toMatchObject({ ofertaId: "o1", empresa: "Usina 121", tipo: "gd", selecionadaPor: "cliente" });
    expect(banco.lead?.["ficha"].email).toBe("cliente@email.com");
    expect(banco.lead?.["anotacoes"].at(-1)).toMatchObject({ tipo: "proposta_selecionada", papel: "cliente", ofertaId: "o1" });
    expect(r.dados["visao"].escolhida).toBe("o1");
    expect((await chamar({ acao: "escolher", token: TOKEN, sessao, ofertaId: "outra" })).status).toBe(409);
  });
});
