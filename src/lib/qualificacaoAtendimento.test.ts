import { describe, it, expect } from "vitest";
import { validarQualificacao, parseReais } from "./qualificacaoAtendimento";

const agora = new Date("2026-11-09T12:00:00Z");
const base = { nomeDecisor: "Marcos Silva", whatsapp: "(98) 99123-4567", email: " Marcos@Empresa.com.br ", mediaConta: "3.850,00", dataAtendimento: "2026-11-09T08:30" };

describe("qualificação do primeiro atendimento", () => {
  it("aceita ficha completa", () => {
    const r = validarQualificacao(base, agora);
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.dados.whatsapp).toBe("98991234567"); expect(r.dados.mediaContaReais).toBe(3850); }
  });
  it("exige e-mail válido do cliente e grava em minúsculas", () => {
    const r = validarQualificacao(base, agora);
    if (r.ok) expect(r.dados.email).toBe("marcos@empresa.com.br");
    expect(validarQualificacao({ ...base, email: "" }, agora).ok).toBe(false);
    expect(validarQualificacao({ ...base, email: "marcos@empresa" }, agora).ok).toBe(false);
  });
  it("exige nome e sobrenome", () => {
    expect(validarQualificacao({ ...base, nomeDecisor: "Dono" }, agora).ok).toBe(false);
  });
  it("exige celular com 11 dígitos", () => {
    expect(validarQualificacao({ ...base, whatsapp: "(98) 3212-3456" }, agora).ok).toBe(false);
  });
  it("exige conta maior que R$ 150", () => {
    expect(parseReais("150,00")).toBe(150);
    expect(validarQualificacao({ ...base, mediaConta: "150,00" }, agora).ok).toBe(false);
  });
  it("recusa data futura e com mais de 7 dias", () => {
    expect(validarQualificacao({ ...base, dataAtendimento: "2026-11-10T10:00" }, agora).ok).toBe(false);
    expect(validarQualificacao({ ...base, dataAtendimento: "2026-11-01T10:00" }, agora).ok).toBe(false);
  });
});

import { validarFatura as vf, validarEmpresaManual as vem } from "./qualificacaoAtendimento";
describe("fatura obrigatória", () => {
  it("recusa ausência de fatura", () => expect(vf(null).ok).toBe(false));
  it("recusa HEIC do iPhone", () => expect(vf({ name: "a.heic", type: "image/heic", size: 100 }).ok).toBe(false));
  it("recusa acima de 15 MB", () => expect(vf({ name: "a.pdf", type: "application/pdf", size: 15 * 1024 * 1024 + 1 }).ok).toBe(false));
  it("aceita PDF sem tipo informado pelo navegador", () => expect(vf({ name: "Conta Mês!.PDF", type: "", size: 500 })).toEqual({ ok: true, tipo: "application/pdf", ext: "pdf" }));
  it("cadastro manual exige empresa, cidade e UF", () => expect(vem({ nomeEmpresa: "", cidade: "", estado: "" }).ok).toBe(false));
});
