import { describe, expect, it } from "vitest";
import {
  PLANO_PARCEIRO_COMERCIAL, isParceiroComercialEnergia, linkCadastroEnergy,
  montarAtualizacaoPerfilEnergia, nomePlanoParceiro, planoEnergiaLegado,
} from "./perfilParceiroEnergia";

describe("perfil único da PROSFEC Energy", () => {
  it("reconhece o nome atual e todos os nomes antigos como o mesmo perfil", () => {
    for (const plano of ["Parceiro Comercial", "Representante Comercial", "Assessor de Energia", "Corretor de Energia", " assessor de energia "]) {
      expect(isParceiroComercialEnergia(plano)).toBe(true);
      expect(nomePlanoParceiro(plano)).toBe("Parceiro Comercial");
    }
  });

  it("não confunde os planos da assessoria financeira com o perfil de energia", () => {
    for (const plano of ["Consultor Starter", "Consultor Executive", "MASTER PARTNER", "Executive Partner PROSFEC", "AFILIADO", "", undefined, null]) {
      expect(isParceiroComercialEnergia(plano)).toBe(false);
    }
    expect(nomePlanoParceiro("Consultor Starter")).toBe("Consultor Starter");
  });

  it("atualiza só o nome do perfil dos cadastros antigos e guarda o nome anterior", () => {
    expect(montarAtualizacaoPerfilEnergia("Assessor de Energia", "2026-12-29T18:00:00.000Z", "adm@prosfec.com.br")).toEqual({
      plano: PLANO_PARCEIRO_COMERCIAL,
      planoAnterior: "Assessor de Energia",
      planoAlteradoEm: "2026-12-29T18:00:00.000Z",
      planoAlteradoPor: "adm@prosfec.com.br",
    });
  });

  it("não altera quem já é Parceiro Comercial nem os planos financeiros", () => {
    expect(planoEnergiaLegado("Parceiro Comercial")).toBe(false);
    expect(montarAtualizacaoPerfilEnergia("Parceiro Comercial", "x", "y")).toBeNull();
    expect(montarAtualizacaoPerfilEnergia("Consultor Executive", "x", "y")).toBeNull();
  });

  it("monta o link de cadastro em /parceiro-energy mantendo o convite", () => {
    expect(linkCadastroEnergy("https://prosfec.com.br/", "abc123")).toBe("https://prosfec.com.br/parceiro-energy?ref=abc123");
    expect(linkCadastroEnergy("https://prosfec.com.br")).toBe("https://prosfec.com.br/parceiro-energy");
  });
});
