import { describe, expect, it } from "vitest";
import {
  catalogoMensagensRapidasInicial,
  criarNotaPendenciaMesa,
  criarNotaFollowupMesa,
  ehFollowupMesaSolar,
  documentoMensagensRapidas,
  ehPendenciaMesaSolar,
  ehPropostaSelecionadaSolar,
  estadoPropostaSelecionadaSolar,
  removerItemMensagemRapida,
  salvarItemMensagemRapida,
  textoPropostaSelecionadaLegada,
} from "./chatEventosEnergia";

describe("chat operacional solar — proposta selecionada e pendências rápidas", () => {
  it("reconhece nota oficial de proposta selecionada e rejeita texto digitado sem escolha oficial", () => {
    const notaOficial = { tipo: "proposta_selecionada", empresa: "Usina 121", papel: "parceiro", texto: "Proposta selecionada" };
    expect(ehPropostaSelecionadaSolar(notaOficial)).toBe(true);

    const textoFalso = { papel: "parceiro", texto: textoPropostaSelecionadaLegada("Usina 121") };
    expect(ehPropostaSelecionadaSolar(textoFalso, { status: "atendimento" })).toBe(false);

    const textoLegadoValido = { papel: "parceiro", texto: textoPropostaSelecionadaLegada("Usina 121") };
    expect(ehPropostaSelecionadaSolar(textoLegadoValido, { status: "atendimento", propostaEnergiaEscolhida: { empresa: "Usina 121" } })).toBe(true);

    const textoConversa = { papel: "parceiro", texto: "Escolhi a Usina 121, pode seguir?" };
    expect(ehPropostaSelecionadaSolar(textoConversa, { status: "atendimento", propostaEnergiaEscolhida: { empresa: "Usina 121" } })).toBe(false);
  });

  it("reconhece pendência apenas quando enviada pela Mesa", () => {
    const nota = criarNotaPendenciaMesa({ id: "p1", titulo: "Fatura incompleta", texto: "Enviar frente e verso." }, "2026-12-28T13:00:00.000Z", () => "n1");
    expect(ehPendenciaMesaSolar(nota)).toBe(true);
    expect(ehPendenciaMesaSolar({ ...nota, papel: "parceiro" })).toBe(false);
    expect(ehPendenciaMesaSolar({ papel: "adm", texto: "Pendência comum" })).toBe(false);
  });

  it("reflete o status correto no card de proposta selecionada", () => {
    expect(estadoPropostaSelecionadaSolar({ status: "atendimento" }).codigo).toBe("pendente");
    expect(estadoPropostaSelecionadaSolar({ status: "contrato_enviado" }).codigo).toBe("enviado");
    expect(estadoPropostaSelecionadaSolar({ status: "concluido" }).codigo).toBe("concluido");
    expect(estadoPropostaSelecionadaSolar({ status: "arquivado" }).codigo).toBe("encerrado");
  });

  it("cria, edita, valida e remove mensagens rápidas incrementando revisão", () => {
    const inicial = catalogoMensagensRapidasInicial();
    expect(() => salvarItemMensagemRapida(inicial, { titulo: "  ", texto: "Enviar RG" })).toThrow("título");
    expect(() => salvarItemMensagemRapida(inicial, { titulo: "RG ilegível", texto: "   " })).toThrow("texto");

    const c1 = salvarItemMensagemRapida(inicial, { titulo: "Fatura incompleta", texto: "Anexar fatura completa." }, () => "m1");
    expect(c1.revisao).toBe(1);
    expect(c1.itens).toEqual([{ id: "m1", titulo: "Fatura incompleta", texto: "Anexar fatura completa." }]);

    const c2 = salvarItemMensagemRapida(c1, { id: "m1", titulo: "Fatura recente", texto: "Anexar última fatura com QR Code." });
    expect(c2.revisao).toBe(2);
    expect(c2.itens).toEqual([{ id: "m1", titulo: "Fatura recente", texto: "Anexar última fatura com QR Code." }]);

    const c3 = removerItemMensagemRapida(c2, "m1");
    expect(c3.revisao).toBe(3);
    expect(c3.itens).toEqual([]);
  });
});

describe("follow-up da Mesa", () => {
  it("gera um evento exclusivo da Mesa sem converter texto comum ou pendência em follow-up", () => {
    const item = { id: "f1", titulo: "Retorno", texto: "Aguardamos seu retorno." };
    const nota = criarNotaFollowupMesa(item, "2026-12-28T14:00:00.000Z", () => "n1");
    expect(nota).toMatchObject({ id: "n1", tipo: "followup_mesa", titulo: item.titulo, texto: item.texto, papel: "adm", data: "2026-12-28T14:00:00.000Z" });
    expect(ehFollowupMesaSolar(nota)).toBe(true);
    expect(ehPendenciaMesaSolar(nota)).toBe(false);
    expect(ehFollowupMesaSolar({ ...nota, papel: "parceiro" })).toBe(false);
    expect(ehFollowupMesaSolar({ papel: "adm", texto: "Follow-up: Retorno" })).toBe(false);
    expect(ehFollowupMesaSolar(criarNotaPendenciaMesa(item, nota.data))).toBe(false);
  });
  it("mantém o catálogo de follow-up separado do catálogo existente de pendências", () => {
    expect(documentoMensagensRapidas("pendencia")).toBe("mensagens_rapidas_energia");
    expect(documentoMensagensRapidas("followup")).toBe("mensagens_rapidas_followup_energia");
  });
});
