import { describe, expect, it } from "vitest";
import { identificarDistribuidora, recomendarUsinas, regrasCadastroUsina, regrasOfertaUsina } from "./catalogoUsinas";

const nomes = (r: ReturnType<typeof recomendarUsinas>) => r.compativeis.map(u => `${u.nome}:${u.desconto}`);

describe("recomendarUsinas", () => {
  it("CEMIG 1.200 kWh sem placa: Usina 26 com 28% é a recomendada", () => {
    const r = recomendarUsinas({ distribuidora: "cemig", consumoKwh: 1200, possuiPlaca: false });
    expect(r.compativeis[0]?.nome).toBe("Usina 26");
    expect(nomes(r)).toEqual(["Usina 26:28", "Usina 120:25", "Usina 114:25", "Usina 28:21"]);
  });
  it("Equatorial MA 400 kWh: Usina 121 com 17% e Usinas 114 e 120 com 15%", () => {
    expect(nomes(recomendarUsinas({ distribuidora: "equatorial-ma", consumoKwh: 400, possuiPlaca: false }))).toEqual(["Usina 121:17", "Usina 114:15", "Usina 120:15"]);
  });
  it("respeita consumo mínimo de cada usina", () => {
    const r = recomendarUsinas({ distribuidora: "equatorial-ma", consumoKwh: 300, possuiPlaca: false });
    expect(nomes(r)).toEqual(["Usina 121:17", "Usina 120:15"]);
    expect(recomendarUsinas({ distribuidora: "copel", consumoKwh: 799, possuiPlaca: false }).compativeis.some(u => u.nome === "Usina 25")).toBe(false);
  });
  it("placa solar bloqueia 28, 114 e 120 e exige excedente nas demais", () => {
    const r = recomendarUsinas({ distribuidora: "cemig", consumoKwh: 1500, possuiPlaca: true });
    expect(nomes(r)).toEqual(["Usina 26:28"]);
    expect(r.compativeis[0]?.sobAnalise).toBe(true);
    expect(recomendarUsinas({ distribuidora: "cemig", consumoKwh: 900, possuiPlaca: true }).compativeis).toEqual([]);
  });
  it("Usina 26 exige fatura mínima de R$ 300", () => {
    expect(recomendarUsinas({ distribuidora: "cemig", consumoKwh: 300, possuiPlaca: false, valorFatura: 250 }).compativeis.some(u => u.nome === "Usina 26")).toBe(false);
  });
  it("Desconto Especial Serena acima de 1.000 kWh na Usina 28", () => {
    const ce = recomendarUsinas({ distribuidora: "enel-ce", consumoKwh: 3000, possuiPlaca: false });
    expect(ce.compativeis.find(u => u.nome === "Usina 28")?.desconto).toBe(25);
  });
  it("Usina 26 faixas por consumo na COPEL", () => {
    const d = (c: number) => recomendarUsinas({ distribuidora: "copel", consumoKwh: c, possuiPlaca: false }).compativeis.find(u => u.nome === "Usina 26")?.desconto;
    expect([d(500), d(2000), d(4000)]).toEqual([12, 15, 16]);
  });
  it("sem distribuidora não recomenda nada", () => {
    expect(recomendarUsinas({ distribuidora: null, consumoKwh: 1000, possuiPlaca: false }).compativeis).toEqual([]);
  });
});

describe("identificarDistribuidora", () => {
  it("reconhece nomes livres", () => {
    expect(identificarDistribuidora("Equatorial Maranhão")).toBe("equatorial-ma");
    expect(identificarDistribuidora("CEMIG-D")).toBe("cemig");
    expect(identificarDistribuidora("CPFL Piratininga")).toBe("cpfl-piratininga");
    expect(identificarDistribuidora("Equatorial")).toBeNull();
  });
});

describe("Usina 121 — desconto por faixa de consumo e fidelidade", () => {
  const u121 = (distribuidora: Parameters<typeof recomendarUsinas>[0]["distribuidora"], consumoKwh: number) =>
    recomendarUsinas({ distribuidora, consumoKwh, possuiPlaca: false }).compativeis.find(u => u.nome === "Usina 121");
  const opcoes = (u: ReturnType<typeof u121>) => u?.fidelidade.map(f => `${f.rotulo}:${f.pct}`);
  it("Equatorial Goiás: sem fidelidade / 12 / 24 meses em cada faixa", () => {
    expect(opcoes(u121("equatorial-go", 500))).toEqual(["Sem fidelidade:18", "12 meses de fidelidade:20", "24 meses de fidelidade:21"]);
    expect(u121("equatorial-go", 1000)?.desconto).toBe(20);
    expect(u121("equatorial-go", 10000)?.desconto).toBe(22);
    expect(u121("equatorial-go", 10001)?.desconto).toBe(24);
    expect(opcoes(u121("equatorial-go", 25000))).toEqual(["Sem fidelidade:25", "12 meses de fidelidade:28", "24 meses de fidelidade:30"]);
  });
  it("mostra só as fidelidades disponíveis na faixa", () => {
    expect(opcoes(u121("enel-rj", 500))).toEqual(["Sem fidelidade:12", "12 meses de fidelidade:15"]);
    expect(u121("enel-rj", 1500)).toMatchObject({ desconto: 15, fidelidade: [] });
    expect(opcoes(u121("cpfl-paulista", 4000))).toEqual(["Sem fidelidade:12", "12 meses de fidelidade:15"]);
    expect(u121("cpfl-paulista", 4001)?.desconto).toBe(15);
    expect(opcoes(u121("neoenergia-elektro", 6000))).toEqual(["Sem fidelidade:18", "12 meses de fidelidade:20"]);
    expect(u121("light", 300)).toMatchObject({ desconto: 12, fidelidade: [] });
    expect(opcoes(u121("equatorial-ma", 5000))).toEqual(["Sem fidelidade:20", "12 meses de fidelidade:21", "24 meses de fidelidade:22"]);
    expect(opcoes(u121("copel", 12000))).toEqual(["Sem fidelidade:22", "12 meses de fidelidade:23", "24 meses de fidelidade:25"]);
  });
  it("respeita o consumo inicial de cada distribuidora e não atende distribuidoras fora da tabela", () => {
    expect(u121("copel", 249)).toBeUndefined();
    expect(u121("copel", 250)?.desconto).toBe(15);
    expect(u121("cemig", 1000)).toBeUndefined();
    expect(recomendarUsinas({ distribuidora: "copel", consumoKwh: 249, possuiPlaca: false }).recusadas.find(r => r.nome === "Usina 121")?.motivo).toMatch(/faixa mínima/);
  });
  it("Neoenergia Elektro de 250 a 4.999 kWh: 15% sem fidelidade, 16% com 12 meses e 18% com 24 meses", () => {
    expect(opcoes(u121("neoenergia-elektro", 300))).toEqual(["Sem fidelidade:15", "12 meses de fidelidade:16", "24 meses de fidelidade:18"]);
  });
  it("exige 250 kWh, não consulta Serasa, usa tarifa sem impostos e aceita uma ou duas faturas", () => {
    expect(u121("equatorial-go", 249)).toBeUndefined();
    expect(u121("equatorial-go", 250)?.condicoes).toMatchObject({ fatura: "Fatura única ou duas faturas", valorMinimo: "Consumo mín. 250 kWh", serasa: "Não consulta Serasa", regraTarifaria: "Desconto fixo na bandeira tarifária · tarifa SEM impostos" });
    expect(u121("equatorial-go", 250)?.regras).toMatch(/login e senha da distribuidora para validação/);
  });
  it("cliente com placa solar passa por análise com excedente acima de 200 kWh", () => {
    const r = recomendarUsinas({ distribuidora: "copel", consumoKwh: 300, possuiPlaca: true }).compativeis.find(u => u.nome === "Usina 121");
    expect(r).toMatchObject({ sobAnalise: true, desconto: 15 });
    expect(r?.condicoes.placaSolar).toBe("Atende · excedente acima de 200 kWh (sob análise)");
  });
  it("reconhece a Light", () => { expect(identificarDistribuidora("Light")).toBe("light"); });
});

describe("informativo oficial de regras e descontos", () => {
  const usina = (nome: string, distribuidora: Parameters<typeof recomendarUsinas>[0]["distribuidora"], consumoKwh: number) =>
    recomendarUsinas({ distribuidora, consumoKwh, possuiPlaca: false }).compativeis.find(u => u.nome === nome);
  it("Usina 28: Equatorial GO 29% (32% a partir de 5.000 kWh), Neoenergia PE 27% e Cemig com 20% em 1 ano", () => {
    expect(usina("Usina 28", "equatorial-go", 300)).toMatchObject({ desconto: 29, descontoMaximo: 29 });
    expect([1000, 2000, 5000, 10000].map(c => usina("Usina 28", "equatorial-go", c)?.desconto)).toEqual([29, 29, 32, 32]);
    expect([300, 1500, 12000].map(c => usina("Usina 28", "neoenergia-pe", c)?.desconto)).toEqual([27, 27, 27]);
    expect(usina("Usina 28", "cemig", 500)).toMatchObject({ desconto: 18, descontoMaximo: 28, detalhe: "Desconto padrão sem fidelidade (1 ano: 20% · 5 anos: 28%)" });
  });
  it("Usina 102: de 1.000 a 5.000 kWh o padrão é 12% sem fidelidade em PE e TO; acima de 5.000 kWh MS e MT chegam a 25%", () => {
    expect(usina("Usina 102", "neoenergia-pe", 2000)).toMatchObject({ desconto: 12, descontoMaximo: 22 });
    expect(usina("Usina 102", "energisa-to", 2000)).toMatchObject({ desconto: 12, descontoMaximo: 20 });
    expect(usina("Usina 102", "energisa-ms", 6000)).toMatchObject({ desconto: 20, descontoMaximo: 25 });
    expect(usina("Usina 102", "neoenergia-pe", 6000)).toMatchObject({ desconto: 20, descontoMaximo: 30 });
  });
  it("Usina 120: descontos do informativo, sem consulta ao Serasa, mantendo Energisa MS e Enel RJ", () => {
    const d = (id: Parameters<typeof recomendarUsinas>[0]["distribuidora"]) => usina("Usina 120", id, 500)?.desconto;
    expect([d("equatorial-go"), d("energisa-mt"), d("neoenergia-cosern"), d("equatorial-pi"), d("neoenergia-coelba"), d("neoenergia-pe"), d("cemig"), d("enel-ce")]).toEqual([15, 15, 15, 15, 20, 15, 25, 20]);
    expect([d("energisa-ms"), d("enel-rj")]).toEqual([25, 15]);
    expect(usina("Usina 120", "cemig", 100)?.condicoes).toMatchObject({ serasa: "Não consulta Serasa", valorMinimo: "Consumo mín. 100 kWh", fatura: "Duas faturas" });
  });
  it("Usina 26 cita a Prosfec Energy no onboarding", () => {
    expect(usina("Usina 26", "cemig", 500)?.regras).toContain("usina e Prosfec Energy");
  });
  it("reconhece a Light", () => { expect(identificarDistribuidora("Light")).toBe("light"); });
});

describe("condições visuais da usina", () => {
  it("monta os 6 blocos com mensalidade conforme consumo", () => {
    const u = recomendarUsinas({ distribuidora: "cemig", consumoKwh: 500, possuiPlaca: false }).compativeis.find(x => x.nome === "Usina 28")!;
    expect(u.condicoes).toEqual({ fatura: "Fatura única sem portabilidade", mensalidade: "Conforme consumo", valorMinimo: "Consumo mín. 200 kWh", serasa: "Consulta Serasa/SPC e análise jurídica", placaSolar: "Não atende", regraTarifaria: "Desconto fixo na bandeira tarifária · tarifa COM impostos" });
  });
  it("informa excedente mínimo quando a usina atende placa solar", () => {
    const u = recomendarUsinas({ distribuidora: "cemig", consumoKwh: 1500, possuiPlaca: true }).compativeis.find(x => x.nome === "Usina 26")!;
    expect(u.condicoes.placaSolar).toBe("Atende · excedente acima de 1.000 kWh (sob análise)");
    expect(u.condicoes.valorMinimo).toBe("Consumo mín. 260 kWh · fatura mín. R$ 300,00");
  });
});

describe("regras operacionais exibidas abaixo dos 6 blocos", () => {
  it("mostra só o texto do cadastro da usina, sem o resumo de desconto montado ao aplicar", () => {
    const u = recomendarUsinas({ distribuidora: "cemig", consumoKwh: 1500, possuiPlaca: true }).compativeis.find(x => x.nome === "Usina 26")!;
    expect(regrasOfertaUsina(u)).not.toBe(u.regras);
    expect(regrasCadastroUsina(regrasOfertaUsina(u))).toBe(u.regras);
  });
  it("mantém inteiro um texto que não começa pelo resumo de desconto e ignora valores inválidos", () => {
    expect(regrasCadastroUsina("Regras digitadas pela Mesa\n\nSegundo parágrafo")).toBe("Regras digitadas pela Mesa\n\nSegundo parágrafo");
    expect(regrasCadastroUsina(undefined)).toBe("");
  });
});
