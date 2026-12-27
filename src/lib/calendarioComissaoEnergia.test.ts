import { describe, expect, it } from "vitest";
import { cicloDoLead, primeiroPagamento, dataPagamentoAtual, liberadoHoje, liquidavelPelaMesa, resumoComissoes } from "./calendarioComissaoEnergia";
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
  it("considera o dia de Brasília na virada UTC", () => {
    expect(liberadoHoje(lead("quinzenal", "2027-01-15"), new Date("2027-01-21T01:00:00Z"))).toBe(true);
  });
});