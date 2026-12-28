import { describe, expect, it } from "vitest";
import { DISTRIBUIDORAS, recomendarUsinas } from "./catalogoUsinas";
import { calcularComissaoEnergia } from "./comissoesEnergia";
import { atualizarCondicoesOficiais, atualizarModeloComissao121, atualizarUsina, catalogoInicial, usinasDoCatalogo, validarCatalogo } from "./configuracaoUsinas";

describe("catálogo editável de usinas", () => {
  it("preserva as sete usinas, todos os descontos, limites e condições do catálogo atual", () => {
    const c = catalogoInicial();
    expect(c.usinas).toHaveLength(7);
    expect(() => validarCatalogo(c)).not.toThrow();
    const usinas = usinasDoCatalogo(c);
    for (const d of DISTRIBUIDORAS) for (const consumoKwh of [0, 100, 149, 150, 199, 200, 259, 260, 350, 800, 999, 1000, 1999, 2000, 3000, 3001, 4999, 5000, 5001, 9999, 10000, 50000]) for (const possuiPlaca of [false, true]) {
      const perfil = { distribuidora: d.id, consumoKwh, possuiPlaca };
      expect(recomendarUsinas(perfil, usinas)).toEqual(recomendarUsinas(perfil));
    }
  });
  it("preserva as comissões, ciclos e bônus de 5% atuais", () => {
    const c = catalogoInicial();
    for (const u of c.usinas) for (const kwh of [141, 3000, 3001, 10000, 10001, 20001, 50001]) {
      expect(calcularComissaoEnergia(u.nome, kwh, 1, 0, true, c.usinas)).toEqual(calcularComissaoEnergia(u.nome, kwh, 1, 0, true));
    }
    expect(calcularComissaoEnergia("Usina 120", 141, 0.84285, 20, true, c.usinas).bonusRede).toBe(4.75);
  });
  it("adiciona nova usina e aplica desconto e comissão configurados sem alterar o catálogo anterior", () => {
    const original = catalogoInicial(); const base = original.usinas[0];
    if (!base) throw new Error("Catálogo inicial vazio");
    const nova = { ...structuredClone(base), id: "122", nome: "Usina 122", comissao: { ...base.comissao, pct: 33 }, atendimentos: [{ distribuidora: "cemig" as const, disponibilidade: "Alta" as const, faixas: [{ de: 0, ate: null, pct: 45, maximo: 45, detalhe: "Oferta de teste" }] }] };
    const c = atualizarUsina(original, nova);
    expect(original.usinas).toHaveLength(7); expect(c.usinas).toHaveLength(8);
    expect(recomendarUsinas({ distribuidora: "cemig", consumoKwh: 1000, possuiPlaca: false }, usinasDoCatalogo(c)).compativeis[0]?.desconto).toBe(45);
    expect(calcularComissaoEnergia("Usina 122", 1000, 1, 20, true, c.usinas)).toMatchObject({ comissaoVendedor: 264, pctVendedor: 33, bonusRede: 40 });
  });
  it("pausar uma usina remove só as novas recomendações, mantendo a comissão disponível para seu histórico", () => {
    const c = catalogoInicial(); const u = c.usinas.find(u => u.id === "121"); if (!u) throw new Error("Usina ausente");
    const atualizado = atualizarUsina(c, { ...u, ativa: false });
    expect(recomendarUsinas({ distribuidora: "equatorial-go", consumoKwh: 1000, possuiPlaca: false }, usinasDoCatalogo(atualizado)).compativeis.some(u => u.nome === "Usina 121")).toBe(false);
    expect(calcularComissaoEnergia("Usina 121", 1000, 1, 0, false, atualizado.usinas).pctVendedor).toBe(30);
  });
  it("rejeita nomes duplicados", () => {
    const c = catalogoInicial(); const u = c.usinas[0]; if (!u) throw new Error("Usina ausente");
    expect(() => atualizarUsina(c, { ...u, id: "duplicada" })).toThrow(/Já existe/);
  });
  it("nova usina pode configurar faixas por kWh, antecipação e recorrência", () => {
    const c = catalogoInicial(); const base = c.usinas.find(u => u.id === "121"); if (!base) throw new Error("Usina ausente");
    const salvo = atualizarUsina(c, { ...structuredClone(base), id: "nova", nome: "Nova usina" });
    const relido = JSON.parse(JSON.stringify(salvo));
    expect(() => validarCatalogo(relido)).not.toThrow();
    expect(calcularComissaoEnergia("Nova usina", 5001, 0.85, 20, true, relido.usinas)).toMatchObject({ pctVendedor: 35, antecipacaoPct: 15, recorrenciaPct: 1, ciclo: "quinzenal" });
  });
  it("modelo por reais preserva o critério monetário e aceita antecipação fixa", () => {
    const c = catalogoInicial(); const u = c.usinas.find(u => u.id === "120"); if (!u) throw new Error("Usina ausente");
    u.comissao = { tipo: "escalonada", pct: 25, criterio: "reais", faixas: [{ ate: 1000, pct: 25 }, { ate: null, pct: 40 }], antecipacaoPct: 10, recorrenciaPct: 1, ciclo: "mensal_25" };
    expect(() => validarCatalogo(c)).not.toThrow();
    expect(calcularComissaoEnergia(u.nome, 5001, 0.1, 0, false, c.usinas)).toMatchObject({ pctVendedor: 25, antecipacaoPct: 10, recorrenciaEstimada: 5 });
  });
  it("rejeita percentuais inválidos de antecipação e recorrência", () => {
    for (const campo of ["antecipacaoPct", "recorrenciaPct"] as const) {
      const c = catalogoInicial(); const u = c.usinas[0]; if (!u) throw new Error("Usina ausente");
      u.comissao[campo] = 101; expect(() => validarCatalogo(c)).toThrow(/entre 0 e 100/);
    }
    const c = catalogoInicial(); const f = c.usinas.find(u => u.id === "121")?.comissao.faixas[0]; if (!f) throw new Error("Faixa ausente");
    f.antecipacaoPct = -1; expect(() => validarCatalogo(c)).toThrow(/Antecipação/);
  });
  it("permite cadastrar e editar o ciclo quinzenal, mantendo os ciclos anteriores", () => {
    const original = catalogoInicial();
    const base = original.usinas[0];
    if (!base) throw new Error("Usina ausente");
    const nova = { ...structuredClone(base), id: "122", nome: "Usina 122", comissao: { ...base.comissao, ciclo: "quinzenal" as const } };
    const cadastrado = atualizarUsina(original, nova);
    const relido = JSON.parse(JSON.stringify(cadastrado));
    expect(() => validarCatalogo(relido)).not.toThrow();
    expect(calcularComissaoEnergia("Usina 122", 141, 0.84285, 20, true, relido.usinas).ciclo).toBe("quinzenal");
    const editado = atualizarUsina(cadastrado, { ...base, comissao: { ...base.comissao, ciclo: "quinzenal" } });
    expect(calcularComissaoEnergia(base.nome, 141, 0.84285, 20, true, editado.usinas).ciclo).toBe("quinzenal");
    expect(original.usinas[0]?.comissao.ciclo).toBe("semanal");
  });
  it("rejeita descontos inválidos e faixas de consumo com lacunas", () => {
    const c = catalogoInicial(); const f = c.usinas[0]?.atendimentos[0]?.faixas[0]; if (!f) throw new Error("Faixa ausente");
    f.pct = 120; expect(() => validarCatalogo(c)).toThrow(/Desconto/);
    f.pct = 20;
    const g = c.usinas.flatMap(u => u.atendimentos).find(a => a.faixas.length > 1)?.faixas[1]; if (!g) throw new Error("Faixa ausente");
    g.de += 1; expect(() => validarCatalogo(c)).toThrow(/contínuas/);
  });
  it("rejeita faixas de comissão fora de ordem", () => {
    const c = catalogoInicial(); const u = c.usinas.find(u => u.id === "121"); if (!u) throw new Error("Usina ausente");
    u.comissao.faixas = [{ ate: 5000, pct: 15 }, { ate: 1000, pct: 20 }, { ate: null, pct: 25 }];
    expect(() => validarCatalogo(c)).toThrow(/crescentes/);
  });
});

describe("descontos por fidelidade configuráveis", () => {
  it("nova usina com 12/24 meses oferece as opções na recomendação", () => {
    const c = catalogoInicial(); const base = c.usinas[0]; if (!base) throw new Error("Catálogo vazio");
    const nova = { ...structuredClone(base), id: "130", nome: "Usina 130", consumoMinimo: 0, atendimentos: [{ distribuidora: "light" as const, disponibilidade: null, faixas: [{ de: 300, ate: 1000, pct: 10, f12: 12, f24: 14, maximo: 14, detalhe: "Teste" }, { de: 1000, ate: null, pct: 15, maximo: 15, detalhe: "Teste" }] }] };
    const r = (consumoKwh: number) => recomendarUsinas({ distribuidora: "light", consumoKwh, possuiPlaca: false }, usinasDoCatalogo(atualizarUsina(c, nova))).compativeis.find(u => u.nome === "Usina 130");
    expect(r(500)?.fidelidade.map(f => f.pct)).toEqual([10, 12, 14]);
    expect(r(2000)?.fidelidade).toEqual([]);
    expect(r(299)).toBeUndefined();
  });
  it("rejeita máximo menor que o desconto com fidelidade", () => {
    const c = catalogoInicial(); const base = c.usinas[0]; if (!base) throw new Error("Catálogo vazio");
    const nova = { ...structuredClone(base), id: "131", nome: "Usina 131", atendimentos: [{ distribuidora: "light" as const, disponibilidade: null, faixas: [{ de: 0, ate: null, pct: 10, f24: 20, maximo: 10, detalhe: "Teste" }] }] };
    expect(() => atualizarUsina(c, nova)).toThrow();
  });
  it("catálogo salvo antes da tabela recebe as faixas novas da 121 uma única vez", () => {
    const c = catalogoInicial(); const u = c.usinas.find(x => x.id === "121"); if (!u) throw new Error("Usina ausente");
    const { versaoDescontos: _v, ...antigo } = u;
    const legado = { ...c, usinas: c.usinas.map(x => x.id === "121" ? { ...antigo, atendimentos: [{ distribuidora: "cemig" as const, disponibilidade: null, faixas: [{ de: 0, ate: null, pct: 21, maximo: 28, detalhe: "Antigo" }] }] } : x) };
    const atualizado = atualizarModeloComissao121(legado).usinas.find(x => x.id === "121");
    expect(atualizado?.versaoDescontos).toBe(2);
    expect(atualizado?.atendimentos.map(a => a.distribuidora).sort()).toEqual(["copel", "cpfl-paulista", "enel-rj", "equatorial-go", "equatorial-ma", "light", "neoenergia-elektro"]);
    const editado = { ...c, usinas: c.usinas.map(x => x.id === "121" ? { ...x, atendimentos: [] } : x) };
    expect(atualizarModeloComissao121(editado).usinas.find(x => x.id === "121")?.atendimentos).toEqual([]);
  });
});

describe("aplicação do informativo oficial no catálogo já salvo", () => {
  // Catalog as saved before the official sheet: old terms, own commissions and no marker.
  const salvoAntigo = () => {
    const c = catalogoInicial();
    return { ...c, revisao: 7, usinas: c.usinas.map(u => {
      const { versaoCondicoes: _v, ...semMarca } = u;
      if (u.id === "120") return { ...semMarca, serasa: "Análise de crédito Serasa", comissao: { ...u.comissao, pct: 27 }, ativa: false, atendimentos: u.atendimentos.filter(a => a.distribuidora !== "neoenergia-pe").map(a =>
        a.distribuidora === "equatorial-go" ? { ...a, disponibilidade: "Baixa" as const, faixas: [{ de: 0, ate: null, pct: 25, maximo: 25, detalhe: "Antigo" }] }
          : a.distribuidora === "energisa-ms" ? { ...a, faixas: [{ de: 0, ate: null, pct: 26, maximo: 26, detalhe: "Ajuste do ADM" }] }
            : a.distribuidora === "celesc" ? { ...a, faixas: [{ de: 0, ate: null, pct: 15, maximo: 15, detalhe: "Antigo" }] } : a) };
      if (u.id === "121") return { ...semMarca, consumoMinimo: 200, aceitaPlaca: false, excedenteMinimo: 0, tarifa: "com" as const, serasa: "Consulta Serasa/SPC e análise jurídica", fatura: "Fatura única sem portabilidade", regras: "Regras antigas da 28" };
      if (u.id === "26") return { ...semMarca, regras: "Onboarding com duas ligações (usina e BM Energia)." };
      if (u.id === "25") return { ...semMarca, regras: "Texto ajustado pelo ADM" };
      if (u.id === "28") return { ...semMarca, atendimentos: [...u.atendimentos.map(a => a.distribuidora === "equatorial-go" ? { ...a, faixas: [{ de: 0, ate: null, pct: 20, maximo: 30, detalhe: "Antigo" }] } : a), { distribuidora: "light" as const, disponibilidade: null, faixas: [{ de: 0, ate: null, pct: 11, maximo: 11, detalhe: "Incluída pelo ADM" }] }] };
      return semMarca;
    }) };
  };
  const de = (c: ReturnType<typeof atualizarCondicoesOficiais>, id: string) => { const u = c.usinas.find(x => x.id === id); if (!u) throw new Error("Usina ausente"); return u; };
  const pct = (u: ReturnType<typeof de>, d: string) => u.atendimentos.find(a => a.distribuidora === d)?.faixas.map(f => f.pct);

  it("atualiza regras e descontos e continua válido para salvar", () => {
    const c = atualizarCondicoesOficiais(salvoAntigo());
    expect(() => validarCatalogo(c)).not.toThrow();
    expect(c.revisao).toBe(7);
    expect(de(c, "121")).toMatchObject({ consumoMinimo: 250, aceitaPlaca: true, excedenteMinimo: 200, tarifa: "sem", serasa: "Não consulta Serasa", fatura: "Fatura única ou duas faturas" });
    expect(de(c, "120").serasa).toBe("Não consulta Serasa");
    expect(pct(de(c, "120"), "equatorial-go")).toEqual([15]);
    expect(pct(de(c, "120"), "neoenergia-pe")).toEqual([15]);
    expect(pct(de(c, "28"), "equatorial-go")).toEqual([29, 29, 32]);
    expect(de(c, "26").regras).toBe("Onboarding com duas ligações (usina e Prosfec Energy).");
    expect(c.usinas.every(u => u.versaoCondicoes === 1)).toBe(true);
  });
  it("não remove nada da 120 nem da 28 e preserva comissão, ciclo, status e disponibilidade salvos", () => {
    const c = atualizarCondicoesOficiais(salvoAntigo());
    expect(pct(de(c, "120"), "energisa-ms")).toEqual([26]);
    expect(pct(de(c, "120"), "enel-rj")).toEqual([15]);
    expect(de(c, "120").atendimentos).toHaveLength(21);
    expect(de(c, "120")).toMatchObject({ ativa: false, comissao: { pct: 27, ciclo: "mensal_25" } });
    expect(de(c, "120").atendimentos.find(a => a.distribuidora === "equatorial-go")?.disponibilidade).toBe("Baixa");
    expect(pct(de(c, "28"), "light")).toEqual([11]);
    expect(de(c, "121").comissao).toEqual(catalogoInicial().usinas.find(u => u.id === "121")?.comissao);
    expect(de(c, "25").regras).toBe("Texto ajustado pelo ADM");
  });
  it("aplica uma única vez: edições do ADM feitas depois não são sobrescritas e usinas novas ficam intactas", () => {
    const c = atualizarCondicoesOficiais(salvoAntigo());
    const u120 = de(c, "120");
    const editado = atualizarUsina(c, { ...u120, serasa: "Consulta interna", atendimentos: u120.atendimentos.filter(a => a.distribuidora !== "enel-rj") });
    const nova = { ...structuredClone(de(c, "25")), id: "uuid-nova", nome: "Usina 130", regras: "BM Energia" };
    const { versaoCondicoes: _v, ...novaSemMarca } = nova;
    const relido = atualizarCondicoesOficiais(JSON.parse(JSON.stringify(atualizarUsina(editado, novaSemMarca))));
    expect(de(relido, "120").serasa).toBe("Consulta interna");
    expect(de(relido, "120").atendimentos.some(a => a.distribuidora === "enel-rj")).toBe(false);
    expect(de(relido, "uuid-nova")).toMatchObject({ regras: "BM Energia" });
    expect(de(relido, "uuid-nova").versaoCondicoes).toBeUndefined();
  });
  it("catálogo novo já nasce igual ao informativo", () => {
    const c = catalogoInicial();
    expect(atualizarCondicoesOficiais(c)).toEqual(c);
  });
});
