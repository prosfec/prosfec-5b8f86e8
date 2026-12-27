import { describe, it, expect } from "vitest";
import { contaInativa } from "./inatividade";
import { assessorEnergiaDisponivel } from "./portalEnergia";

describe("bloqueio de acesso", () => {
  it("não bloqueia quem ficou dias sem usar o sistema", () => {
    const antigo = new Date(Date.now() - 30 * 86400000).toISOString();
    expect(contaInativa({ status: "ativo", dataUltimoAcesso: antigo } as any)).toBe(false);
    expect(contaInativa({ dataUltimoAcesso: antigo } as any)).toBe(false);
  });
  it("libera contas pausadas pela antiga regra de 3 dias", () => {
    expect(contaInativa({ status: "inativo", inativoPorInatividade: true })).toBe(false);
    expect(assessorEnergiaDisponivel({ nome: "Ana", status: "inativo", inativoPorInatividade: true })).toBe(true);
  });
  it("mantém o bloqueio manual", () => {
    expect(contaInativa({ status: "inativo" })).toBe(true);
    expect(contaInativa({ status: "inativo", inativoPorInatividade: false })).toBe(true);
    expect(assessorEnergiaDisponivel({ nome: "Ana", status: "inativo" })).toBe(false);
    expect(assessorEnergiaDisponivel({ nome: "Ana", statusManual: "bloqueado", inativoPorInatividade: true })).toBe(false);
  });
});
