import { describe, it, expect } from "vitest";
import { normalizarLinkAssinatura, mensagemLinkAssinatura, statusAposLinkAssinatura } from "./linkAssinatura";

describe("link de assinatura", () => {
  it("aceita apenas https", () => {
    expect(normalizarLinkAssinatura("https://app.zapsign.com.br/verificar/abc")).toBe("https://app.zapsign.com.br/verificar/abc");
    expect(normalizarLinkAssinatura("http://inseguro.com")).toBeNull();
    expect(normalizarLinkAssinatura("javascript:alert(1)")).toBeNull();
    expect(normalizarLinkAssinatura("texto")).toBeNull();
  });
  it("mensagem inclui cliente, assessor e link", () => {
    const m = mensagemLinkAssinatura("Maria", "João", "https://x.com/c");
    expect(m).toContain("Olá, Maria!");
    expect(m).toContain("João da PROSFEC Energy");
    expect(m).toContain("https://x.com/c");
  });
  it("link de assinatura move somente lead em Atendimento para Contrato enviado", () => {
    expect(statusAposLinkAssinatura("atendimento", true)).toBe("contrato_enviado");
    expect(statusAposLinkAssinatura("atendimento", false)).toBeNull();
    for (const outro of ["novo", undefined, "contrato_enviado", "em_validacao", "concluido", "arquivado"]) {
      expect(statusAposLinkAssinatura(outro, true)).toBeNull();
    }
  });
});
