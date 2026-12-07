import { describe, expect, it } from "vitest";
import { baseFaturadaEnergia, calcularComissaoEnergia, numeroUsina } from "./comissoesEnergia";

describe("comissões de energia", () => {
  it("bônus de rede é 5% da base (exemplo 141 kWh × 0,84285 × 80%)", () => {
    const c = calcularComissaoEnergia("Usina 120", 141, 0.84285, 20, true);
    expect(c.base).toBe(95.07);
    expect(c.bonusRede).toBe(4.75);
  });
  it("sem indicador não há bônus", () => {
    expect(calcularComissaoEnergia("Usina 120", 141, 0.84285, 20, false).bonusRede).toBe(0);
  });
  it("Usina 120 paga 25% no ciclo do dia 25", () => {
    const c = calcularComissaoEnergia("Usina 120", 1000, 1, 20, false);
    expect(c.pctVendedor).toBe(25); expect(c.comissaoVendedor).toBe(200); expect(c.ciclo).toBe("mensal_25");
  });
  it("Usinas GD próprias pagam 40% semanal", () => {
    for (const u of ["Usina 25", "Usina 26", "Usina 28", "Usina 102", "Usina 114"]) {
      const c = calcularComissaoEnergia(u, 1000, 1, 0, false);
      expect(c.pctVendedor).toBe(40); expect(c.ciclo).toBe("semanal");
    }
  });
  it("Usina 121: de 250 a 5000 kWh, adesão de 30% e antecipação de 10%", () => {
    for (const kwh of [250, 1000, 5000]) expect(calcularComissaoEnergia("Usina 121", kwh, 0.85, 20, false)).toMatchObject({ pctVendedor: 30, antecipacaoPct: 10 });
    expect(calcularComissaoEnergia("Usina 121", 249, 0.85, 20, false).pctVendedor).toBeNull();
  });
  it("Usina 121: acima de 5000 até 10000 kWh, adesão de 35% e antecipação de 15%", () => {
    for (const kwh of [5000.1, 5001, 10000]) expect(calcularComissaoEnergia("Usina 121", kwh, 0.1, 50, false)).toMatchObject({ pctVendedor: 35, antecipacaoPct: 15 });
  });
  it("Usina 121: acima de 10000 kWh, adesão de 40% e antecipação de 20%", () => {
    for (const kwh of [10000.1, 10001, 50001]) expect(calcularComissaoEnergia("Usina 121", kwh, 0.1, 50, false)).toMatchObject({ pctVendedor: 40, antecipacaoPct: 20 });
  });
  it("adesão fica separada da antecipação no exemplo de R$ 680", () => {
    expect(calcularComissaoEnergia("Usina 121", 1000, 0.85, 20, true)).toMatchObject({ base: 680, comissaoVendedor: 204, antecipacaoPrimeiroBoleto: 68, bonusRede: 34 });
  });
  it("recorrência da Usina 121 é estimada em 1% da base, sem somar à adesão", () => {
    expect(calcularComissaoEnergia("Usina 121", 1000, 0.85, 20, false)).toMatchObject({ recorrenciaPct: 1, recorrenciaEstimada: 6.8, comissaoVendedor: 204 });
  });
  it("Usina 121 usa o ciclo quinzenal", () => {
    expect(calcularComissaoEnergia("Usina 121", 1000, 0.85, 20, false).ciclo).toBe("quinzenal");
  });
  it("todas as usinas usam a mesma base e override, sem impor percentuais da 121", () => {
    for (const u of ["Usina 25", "Usina 26", "Usina 28", "Usina 102", "Usina 114", "Usina 120", "Usina 121"]) {
      const c = calcularComissaoEnergia(u, 1000, 0.85, 20, true);
      expect(c.base).toBe(680); expect(c.bonusRede).toBe(34);
      if (u !== "Usina 121") { expect(c.antecipacaoPct).toBe(0); expect(c.recorrenciaPct).toBe(0); }
    }
  });
  it("empresa sem regra fica para a Mesa digitar", () => {
    expect(calcularComissaoEnergia("AlugSol", 1000, 1, 0, true).pctVendedor).toBeNull();
    expect(numeroUsina("Serena")).toBe(121);
    expect(baseFaturadaEnergia(0, 1, 0)).toBe(0);
  });
});
