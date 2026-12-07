import { beforeEach, describe, expect, it, vi } from "vitest";
import { catalogoInicial } from "./configuracaoUsinas";

const mocks = vi.hoisted(() => ({ dados: null as unknown, writes: [] as unknown[], user: { uid: "admin-teste" } as { uid: string } | null }));
vi.mock("../firebase", () => ({ db: {}, auth: { get currentUser() { return mocks.user; } } }));
const snapshot = () => ({ exists: () => mocks.dados !== null, data: () => structuredClone(mocks.dados) });
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, colecao: string, id: string) => ({ colecao, id }),
  getDoc: async () => snapshot(),
  serverTimestamp: () => "timestamp-teste",
  runTransaction: async (_db: unknown, callback: (t: unknown) => unknown) => callback({ get: async () => snapshot(), set: (ref: unknown, value: unknown) => { mocks.writes.push({ ref, value }); mocks.dados = structuredClone(value); } }),
}));
import { carregarCatalogoUsinas, salvarUsina } from "./catalogoUsinasFirestore";

beforeEach(() => { mocks.dados = null; mocks.writes = []; mocks.user = { uid: "admin-teste" }; });
describe("persistência do catálogo (Firestore simulado)", () => {
  it("ausência do documento usa os valores atuais sem gravação automática", async () => {
    expect(await carregarCatalogoUsinas()).toEqual(catalogoInicial()); expect(mocks.writes).toHaveLength(0);
  });
  it("salva e lê a alteração na configuração, preservando as demais usinas", async () => {
    const c = await carregarCatalogoUsinas(); const u = c.usinas[0]; if (!u) throw new Error("Usina ausente");
    const atualizado = await salvarUsina({ ...u, mensalidade: "Conforme consumo revisado" }, 0);
    expect(atualizado.revisao).toBe(1);
    expect((await carregarCatalogoUsinas()).usinas[0]?.mensalidade).toBe("Conforme consumo revisado");
    expect(atualizado.usinas.slice(1)).toEqual(c.usinas.slice(1));
    expect(mocks.writes).toEqual([expect.objectContaining({ ref: { colecao: "configuracoes", id: "catalogo_usinas" } })]);
  });
  it("bloqueia edição desatualizada sem sobrescrever a alteração de outro ADM", async () => {
    mocks.dados = { ...catalogoInicial(), revisao: 2 }; const u = catalogoInicial().usinas[0]; if (!u) throw new Error("Usina ausente");
    await expect(salvarUsina(u, 1)).rejects.toThrow(/Outro administrador/); expect(mocks.writes).toHaveLength(0);
  });
  it("bloqueia gravação sem sessão", async () => {
    mocks.user = null; const u = catalogoInicial().usinas[0]; if (!u) throw new Error("Usina ausente");
    await expect(salvarUsina(u, 0)).rejects.toThrow(/Entre novamente/); expect(mocks.writes).toHaveLength(0);
  });
  it("configuração inválida não é substituída silenciosamente pelo legado", async () => {
    mocks.dados = { ...catalogoInicial(), versao: 2 };
    await expect(carregarCatalogoUsinas()).rejects.toThrow(/Catálogo inválido/); expect(mocks.writes).toHaveLength(0);
  });
  it("atualiza comissão legada da 121 sem gravação na leitura ou alteração das outras condições", async () => {
    const c = catalogoInicial(); const u = c.usinas.find(u => u.id === "121"); if (!u) throw new Error("Usina ausente");
    u.comissao = { tipo: "escalonada", pct: 15, faixas: [{ ate: 3000, pct: 15 }, { ate: null, pct: 35 }], ciclo: "mensal_20" };
    mocks.dados = { ...c, revisao: 8 };
    const lido = await carregarCatalogoUsinas();
    expect(lido.revisao).toBe(8); expect(mocks.writes).toHaveLength(0);
    expect(lido.usinas.find(u => u.id === "121")).toEqual({ ...u, comissao: catalogoInicial().usinas.find(u => u.id === "121")?.comissao });
    expect(lido.usinas.filter(u => u.id !== "121")).toEqual(c.usinas.filter(u => u.id !== "121"));
    const editada = lido.usinas.find(u => u.id === "121"); if (!editada) throw new Error("Usina ausente");
    await salvarUsina(editada, 8);
    expect((await carregarCatalogoUsinas()).revisao).toBe(9);
    expect(mocks.writes).toHaveLength(1);
  });
  it("preserva futuras alterações do ADM no modelo já atualizado da 121", async () => {
    const c = catalogoInicial(); const u = c.usinas.find(u => u.id === "121"); if (!u) throw new Error("Usina ausente");
    u.comissao.recorrenciaPct = 2; mocks.dados = c;
    expect((await carregarCatalogoUsinas()).usinas.find(u => u.id === "121")?.comissao.recorrenciaPct).toBe(2);
  });
});