import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ dados: {} as Record<string, unknown>, user: { uid: "adm-teste" } as { uid: string } | null }));
vi.mock("../firebase", () => ({ db: {}, auth: { get currentUser() { return mocks.user; } } }));
const snapshot = (ref: { id: string }) => ({ exists: () => ref.id in mocks.dados, data: () => structuredClone(mocks.dados[ref.id]) });
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, _colecao: string, id: string) => ({ id }),
  getDoc: async (ref: { id: string }) => snapshot(ref),
  serverTimestamp: () => "agora",
  runTransaction: async (_db: unknown, callback: (tx: unknown) => unknown) => callback({
    get: async (ref: { id: string }) => snapshot(ref),
    set: (ref: { id: string }, valor: unknown) => { mocks.dados[ref.id] = structuredClone(valor); },
  }),
}));
import { carregarMensagensRapidasPendencia, excluirMensagemRapidaPendencia, salvarMensagemRapidaPendencia } from "./mensagensRapidasPendenciaFirestore";

beforeEach(() => { mocks.dados = {}; mocks.user = { uid: "adm-teste" }; });
describe("modelos separados de follow-up (Firestore simulado)", () => {
  it("cria, edita e exclui follow-up sem alterar os modelos de pendência", async () => {
    await salvarMensagemRapidaPendencia({ id: "p1", titulo: "Fatura", texto: "Envie a fatura." }, 0);
    const pendencias = await carregarMensagensRapidasPendencia();
    const criado = await salvarMensagemRapidaPendencia({ id: "f1", titulo: "Retorno", texto: "Aguardamos seu retorno." }, 0, "followup");
    expect(criado.revisao).toBe(1);
    expect((await carregarMensagensRapidasPendencia("followup")).itens).toEqual(criado.itens);
    const editado = await salvarMensagemRapidaPendencia({ id: "f1", titulo: "Acompanhamento", texto: "Podemos prosseguir?" }, 1, "followup");
    expect(editado.itens.find(i => i.id === "f1")).toEqual({ id: "f1", titulo: "Acompanhamento", texto: "Podemos prosseguir?" });
    const excluido = await excluirMensagemRapidaPendencia("f1", 2, "followup");
    expect(excluido.itens.some(i => i.id === "f1")).toBe(false);
    expect(excluido.itens).toHaveLength(5);
    expect(await carregarMensagensRapidasPendencia()).toEqual(pendencias);
  });
  it("recusa edição desatualizada sem sobrescrever outro ADM", async () => {
    await salvarMensagemRapidaPendencia({ id: "f1", titulo: "Retorno", texto: "Retorne." }, 0, "followup");
    await expect(salvarMensagemRapidaPendencia({ id: "f1", titulo: "Alterado", texto: "Outra mensagem" }, 0, "followup")).rejects.toThrow("Outro administrador");
    await expect(excluirMensagemRapidaPendencia("f1", 0, "followup")).rejects.toThrow("Outro administrador");
    expect((await carregarMensagensRapidasPendencia("followup")).itens.find(i => i.id === "f1")?.titulo).toBe("Retorno");
  });
  it("não grava modelos sem sessão", async () => {
    mocks.user = null;
    await expect(salvarMensagemRapidaPendencia({ titulo: "Retorno", texto: "Retorne." }, 0, "followup")).rejects.toThrow("Entre novamente");
    await expect(excluirMensagemRapidaPendencia("f1", 0, "followup")).rejects.toThrow("Entre novamente");
    expect(mocks.dados).toEqual({});
  });
});