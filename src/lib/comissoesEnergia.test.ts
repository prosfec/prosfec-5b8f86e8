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
  it("Usina 121 é escalonada pela base faturada", () => {
    expect(calcularComissaoEnergia("Usina 121", 3000, 1, 0, false).pctVendedor).toBe(15);
    expect(calcularComissaoEnergia("Usina 121", 3001, 1, 0, false).pctVendedor).toBe(20);
    expect(calcularComissaoEnergia("Usina 121", 10001, 1, 0, false).pctVendedor).toBe(25);
    expect(calcularComissaoEnergia("Usina 121", 20001, 1, 0, false).pctVendedor).toBe(30);
    expect(calcularComissaoEnergia("Usina 121", 50001, 1, 0, false).pctVendedor).toBe(35);
    expect(calcularComissaoEnergia("Usina 121", 3000, 1, 0, false).ciclo).toBe("mensal_20");
  });
  it("empresa sem regra fica para a Mesa digitar", () => {
    expect(calcularComissaoEnergia("AlugSol", 1000, 1, 0, true).pctVendedor).toBeNull();
    expect(numeroUsina("Serena")).toBe(121);
    expect(baseFaturadaEnergia(0, 1, 0)).toBe(0);
  });
});
