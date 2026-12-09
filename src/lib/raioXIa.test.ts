import { describe, it, expect } from "vitest";
import { normalizarRaioXIa } from "./raioXIa";

const base = { segmento: "Açougue", perfilOperacional: "", kwhMin: 3000, kwhMax: 2500, cargas: [{ nome: "Câmara fria", percentual: 60, detalhe: "" }, { nome: "Iluminação", percentual: 20, detalhe: "" }], pontoCritico: "", argumento: "", premissas: [], confianca: "alta" };

describe("normalizarRaioXIa", () => {
  it("ordena a faixa de consumo e faz as cargas somarem 100%", () => {
    const r = normalizarRaioXIa(base, "t")!;
    expect([r.kwhMin, r.kwhMax]).toEqual([2500, 3000]);
    expect(r.cargas.reduce((s, c) => s + c.percentual, 0)).toBe(100);
  });
  it("rejeita consumo ausente ou sem segmento", () => {
    expect(normalizarRaioXIa({ ...base, kwhMin: 0 }, "t")).toBeNull();
    expect(normalizarRaioXIa({ ...base, segmento: "" }, "t")).toBeNull();
  });
});
