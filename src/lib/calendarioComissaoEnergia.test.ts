import { describe, expect, it } from "vitest";
import { cicloDoLead, primeiroPagamento, dataPagamentoAtual, liberadoHoje, liquidavelPelaMesa, resumoComissoes, visaoComissao, tipoDaOrigem, CAMPOS_COMISSAO } from "./calendarioComissaoEnergia";
const d = (s: string) => new Date(`${s}T12:00:00-03:00`);
const lead = (cicloPagamento: "semanal" | "quinzenal" | "mensal_25", fechado: string) => ({ status: "concluido", comissaoParceiro: 100, calendarioComissaoVersao: 1, cicloPagamento, fechadoEm: d(fechado).toISOString(), pagamentoPrevistoEm: primeiroPagamento(cicloPagamento, d(fechado)).toISOString() });
describe("calendário financeiro solar", () => {
  it("todos os contratos antigos continuam mensais mesmo com ciclo salvo", () => {
    expect(cicloDoLead({ cicloPagamento: "semanal" })).toBe("mensal_25");
    expect(cicloDoLead({ cicloPagamento: "quinzenal" })).toBe("mensal_25");
  });
  it("mensal preserva o corte dia 10 e pagamento dia 25", () => {
    expect(primeiroPagamento("mensal_25", d("2027-01-10")).toISOString()).toBe("2027-01-25T00:00:00.000Z");
    expect(primeiroPagamento("mensal_25", d("2027-01-11")).toISOString()).toBe("2027-02-25T00:00:00.000Z");
  });
  it("quinzena 1–15 paga dia 20; 16–fim paga dia 5 do mês seguinte", () => {
    expect(primeiroPagamento("quinzenal", d("2027-01-15")).toISOString()).toBe("2027-01-20T00:00:00.000Z");
    for (const s of ["2027-01-16", "2027-01-31"]) expect(primeiroPagamento("quinzenal", d(s)).toISOString()).toBe("2027-02-05T00:00:00.000Z");
  });
  it("fevereiro e virada do ano pagam sempre dia 5", () => {
    expect(primeiroPagamento("quinzenal", d("2028-02-29")).toISOString()).toBe("2028-03-05T00:00:00.000Z");
    expect(primeiroPagamento("quinzenal", d("2027-12-31")).toISOString()).toBe("2028-01-05T00:00:00.000Z");
  });
  it("vendas de segunda a sexta pagam na sexta seguinte", () => {
    for (const n of ["04", "05", "06", "07", "08"]) expect(primeiroPagamento("semanal", d(`2027-01-${n}`)).toISOString()).toBe("2027-01-15T00:00:00.000Z");
  });
  it("não permite conclusão semanal sábado ou domingo", () => {
    for (const n of ["09", "10"]) expect(() => primeiroPagamento("semanal", d(`2027-01-${n}`))).toThrow();
  });
  it.each([["semanal", "2027-01-04", "2027-01-15", "2027-01-16", "2027-01-22"], ["quinzenal", "2027-01-15", "2027-01-20", "2027-01-21", "2027-02-05"], ["mensal_25", "2027-01-10", "2027-01-25", "2027-01-26", "2027-02-25"]] as const)("%s libera só no dia e rola para o próximo ciclo", (c, f, pago, depois, proximo) => {
    const l = lead(c, f);
    expect(liberadoHoje(l, d(pago))).toBe(true);
    expect(liberadoHoje(l, d(depois))).toBe(false);
    expect(dataPagamentoAtual(l, d(depois))?.toISOString()).toBe(`${proximo}T00:00:00.000Z`);
    expect(liberadoHoje(l, d(proximo))).toBe(true);
    expect(liquidavelPelaMesa(l, d(depois))).toBe(true);
  });
  it("não antecipa vendas da semana vigente nem mistura ciclos coincidentes", () => {
    expect(liberadoHoje(lead("semanal", "2027-01-15"), d("2027-01-15"))).toBe(false);
    expect(cicloDoLead(lead("quinzenal", "2027-01-15"))).toBe("quinzenal");
  });
  it("saldo separa pagos, solicitados, liberados e futuros sem dupla contagem", () => {
    const l = lead("semanal", "2027-01-04");
    expect(resumoComissoes([l, { ...l, comissaoStatus: "paga" }, { ...l, comissaoStatus: "solicitada" }, lead("semanal", "2027-01-15")], d("2027-01-15"))).toEqual({ total: 400, recebido: 100, solicitado: 100, liberado: 100, aguardando: 100, acumulado: 200 });
  });
  it("não libera contrato pago ou solicitado novamente", () => {
    const l = lead("quinzenal", "2027-01-15");
    expect(liberadoHoje({ ...l, comissaoStatus: "paga" }, d("2027-01-20"))).toBe(false);
    expect(liberadoHoje({ ...l, comissaoStatus: "solicitada" }, d("2027-01-20"))).toBe(false);
    expect(liquidavelPelaMesa({ ...l, comissaoStatus: "paga" }, d("2027-01-20"))).toBe(false);
  });
  it("contrato sem data válida não libera saque automaticamente", () => {
    expect(liberadoHoje({ status: "concluido", comissaoParceiro: 100 }, d("2027-01-25"))).toBe(false);
  });
  it("bônus de rede usa o mesmo calendário, independente da comissão do vendedor", () => {
    const contrato = { ...lead("semanal", "2027-01-04"), comissaoStatus: "paga", comissaoPatrocinador: 5 };
    const rede = visaoComissao(contrato, "rede");
    expect(liberadoHoje(rede, d("2027-01-15"))).toBe(true);
    expect(liberadoHoje(rede, d("2027-01-16"))).toBe(false);
    expect(liberadoHoje(rede, d("2027-01-22"))).toBe(true);
    expect(liberadoHoje(visaoComissao(contrato, "vendas"), d("2027-01-15"))).toBe(false);
    expect(liberadoHoje(visaoComissao({ ...contrato, comissaoStatus: "acumulada", comissaoPatrocinadorStatus: "solicitada" }, "rede"), d("2027-01-15"))).toBe(false);
    expect(liquidavelPelaMesa(visaoComissao({ ...contrato, comissaoPatrocinadorStatus: "paga" }, "rede"), d("2027-01-15"))).toBe(false);
  });
  it("resumo da rede soma só os 5% e ignora contratos sem bônus", () => {
    const base = { ...lead("quinzenal", "2027-01-15"), comissaoParceiro: 100 };
    const lista = [{ ...base, comissaoPatrocinador: 4.75 }, { ...base, comissaoPatrocinador: 10, comissaoPatrocinadorStatus: "paga" }, { ...base, comissaoPatrocinador: 0 }, { ...base }];
    expect(resumoComissoes(lista.map(l => visaoComissao(l, "rede")), d("2027-01-20"))).toEqual({ total: 14.75, recebido: 10, solicitado: 0, liberado: 4.75, aguardando: 0, acumulado: 4.75 });
  });
  it("bônus de contrato antigo fica no mensal e pedidos de rede têm origem própria", () => {
    const antigo = visaoComissao({ status: "concluido", cicloPagamento: "semanal", fechadoEm: d("2027-01-05").toISOString(), comissaoPatrocinador: 5 }, "rede");
    expect(cicloDoLead(antigo)).toBe("mensal_25");
    expect(liberadoHoje(antigo, d("2027-01-15"))).toBe(false);
    expect(liberadoHoje(antigo, d("2027-01-25"))).toBe(true);
    expect(tipoDaOrigem("energia_rede")).toBe("rede");
    expect(tipoDaOrigem("energia_solar")).toBe("vendas");
    expect(tipoDaOrigem("vendas")).toBeNull();
    expect(CAMPOS_COMISSAO.rede.origem).not.toBe(CAMPOS_COMISSAO.vendas.origem);
  });
  it("considera o dia de Brasília na virada UTC", () => {
    expect(liberadoHoje(lead("quinzenal", "2027-01-15"), new Date("2027-01-21T01:00:00Z"))).toBe(true);
  });
});