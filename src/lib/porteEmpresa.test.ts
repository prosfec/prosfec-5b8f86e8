import { describe, it, expect } from "vitest";
import { classificarPorte } from "./porteEmpresa";

describe("classificarPorte", () => {
  it("supermercado é grande porte", () => {
    expect(classificarPorte({ primaryType: "supermarket", avaliacoes: 20 })).toBe("grande");
  });
  it("palavra de grande porte no nome classifica como grande", () => {
    expect(classificarPorte({ nome: "Distribuidora Aliança", primaryType: "store", avaliacoes: 3 })).toBe("grande");
  });
  it("muitas avaliações não tornam um comércio grande porte", () => {
    expect(classificarPorte({ primaryType: "bakery", avaliacoes: 400 })).toBe("pequeno");
  });
  it("avaliações entre 81 e 250 não tornam um comércio médio porte", () => {
    expect(classificarPorte({ primaryType: "bakery", avaliacoes: 120 })).toBe("pequeno");
  });
  it("faixa de preço cara não torna um comércio médio porte", () => {
    const caro = { primaryType: "restaurant", avaliacoes: 10, priceLevel: "PRICE_LEVEL_VERY_EXPENSIVE" };
    expect(classificarPorte(caro)).toBe("pequeno");
  });
  it("hotel é médio porte mesmo com poucas avaliações", () => {
    expect(classificarPorte({ primaryType: "hotel", avaliacoes: 5 })).toBe("medio");
  });
  it("escritório de contabilidade com até 35 avaliações é prestador", () => {
    expect(classificarPorte({ primaryType: "accounting", avaliacoes: 35 })).toBe("prestador");
  });
  it("escritório com mais de 35 avaliações não é prestador", () => {
    expect(classificarPorte({ primaryType: "accounting", avaliacoes: 36 })).toBe("pequeno");
  });
  it("padaria de bairro é pequeno porte", () => {
    expect(classificarPorte({ primaryType: "bakery", avaliacoes: 40 })).toBe("pequeno");
  });
});
