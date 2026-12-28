import { describe, expect, it } from "vitest";
import { catalogoMensagensRapidasInicial } from "./chatEventosEnergia";
import {
  mesclarModelosOficiais,
  MODELOS_OFICIAIS_FOLLOWUP,
  MODELOS_OFICIAIS_PENDENCIA,
  VERSAO_MODELOS_OFICIAIS,
} from "./modelosMensagensRapidasEnergia";

describe("modelosMensagensRapidasEnergia", () => {
  it("contém os 16 modelos oficiais de pendência e os 5 de follow-up vinculados aos motivos", () => {
    expect(MODELOS_OFICIAIS_PENDENCIA).toHaveLength(16);
    expect(MODELOS_OFICIAIS_FOLLOWUP).toHaveLength(5);
    const motivos = new Set(MODELOS_OFICIAIS_FOLLOWUP.map(m => m.motivoFollowup));
    expect(motivos.has("proposta_nao_selecionada")).toBe(true);
    expect(motivos.has("contrato_aguardando_assinatura")).toBe(true);
    expect(motivos.has("pendencia_sem_regularizacao")).toBe(true);
    expect(motivos.has("proposta_perto_vencimento")).toBe(true);
  });

  it("mescla modelos oficiais preservando intactas as mensagens já criadas pelo ADM", () => {
    const existente = {
      ...catalogoMensagensRapidasInicial(),
      revisao: 3,
      itens: [{ id: "custom-1", titulo: "Minha pendência própria", texto: "Texto customizado" }],
    };
    const mesclado = mesclarModelosOficiais(existente, "pendencia");
    expect(mesclado.modelosOficiaisVersao).toBe(VERSAO_MODELOS_OFICIAIS);
    expect(mesclado.itens[0]).toEqual({ id: "custom-1", titulo: "Minha pendência própria", texto: "Texto customizado" });
    expect(mesclado.itens).toHaveLength(17);
  });

  it("não reinsere modelos oficiais depois que o catálogo já foi versionado", () => {
    const jaVersionado = {
      versao: 1 as const,
      revisao: 4,
      modelosOficiaisVersao: VERSAO_MODELOS_OFICIAIS,
      itens: [{ id: "custom-1", titulo: "Só a minha", texto: "Texto" }],
    };
    expect(mesclarModelosOficiais(jaVersionado, "followup").itens).toHaveLength(1);
  });
});