import { describe, it, expect } from "vitest";
import { avaliarLeadFurado, ordenarLeadsValidosPrimeiro } from "./filtroLeadFurado";

describe("Filtro anti-lead furado", () => {
  it("sinaliza loja dentro de shopping", () => {
    expect(avaliarLeadFurado({ nome: "Padaria Sol", endereco: "Av. X, 100 - Shopping da Ilha, Loja 104B" })).toMatch(/condomínio/);
  });
  it("sinaliza quiosque", () => {
    expect(avaliarLeadFurado({ nome: "Quiosque do Açaí", endereco: "Praça Central" })).toMatch(/Quiosque/);
  });
  it("sinaliza agência de rede nacional", () => {
    expect(avaliarLeadFurado({ nome: "Banco do Brasil - Agência Centro" })).toMatch(/Rede nacional/);
  });
  it("sinaliza empresa encerrada", () => {
    expect(avaliarLeadFurado({ nome: "Açougue Bom", businessStatus: "CLOSED_PERMANENTLY" })).toMatch(/encerrada/);
  });
  it("não sinaliza comércio de rua comum", () => {
    expect(avaliarLeadFurado({ nome: "Panificadora Pão Quente", endereco: "Rua das Flores, 250 - Centro, São Luís - MA" })).toBeNull();
  });
  it("leva os sinalizados para o fim sem perder nenhum", () => {
    const l = [{ nome: "Quiosque A" }, { nome: "Padaria B" }, { nome: "Mercado C" }];
    expect(ordenarLeadsValidosPrimeiro(l).map(p => p.nome)).toEqual(["Padaria B", "Mercado C", "Quiosque A"]);
  });
});
