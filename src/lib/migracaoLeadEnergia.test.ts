import { describe, expect, it } from "vitest";
import {
  montarPayloadMigracaoLeadEnergia,
  parceirosElegiveisMigracaoEnergia,
  podeMigrarLeadEnergia,
  type ParceiroMigracaoEnergia,
} from "./migracaoLeadEnergia";

const PARCEIROS: ParceiroMigracaoEnergia[] = [
  { id: "p-2", nome: "Carlos Souza", email: "carlos@prosfec.com", cidade: "São Luís", whatsapp: "98999990002", status: "ativo" },
  { id: "p-1", nome: "Ana Lima", email: "ana@prosfec.com", cidade: "Imperatriz", whatsapp: "98999990001", status: "ativo", parentPartnerId: "m-1" },
  { id: "p-3", nome: "Bruno Bloqueado", email: "bruno@prosfec.com", status: "bloqueado" },
  { id: "p-4", nome: "Diana Manual", email: "diana@prosfec.com", status: "ativo", statusManual: "bloqueado" },
];

describe("podeMigrarLeadEnergia", () => {
  it("permite ADM migrar em qualquer etapa exceto concluido", () => {
    for (const status of ["novo", "qualificando", "atendimento", "contrato_enviado", "arquivado", "cancelado", undefined]) {
      expect(podeMigrarLeadEnergia({ status }, "admin")).toBe(true);
    }
    expect(podeMigrarLeadEnergia({ status: "concluido" }, "admin")).toBe(false);
  });

  it("bloqueia qualquer perfil diferente de admin", () => {
    expect(podeMigrarLeadEnergia({ status: "novo" }, "contador")).toBe(false);
    expect(podeMigrarLeadEnergia({ status: "atendimento" }, "")).toBe(false);
    expect(podeMigrarLeadEnergia({ status: "atendimento" }, undefined)).toBe(false);
  });
});

describe("parceirosElegiveisMigracaoEnergia", () => {
  it("exclui bloqueados e o parceiro atual, ordena alfabeticamente e filtra pela busca", () => {
    const lista = parceirosElegiveisMigracaoEnergia(PARCEIROS, "p-2");
    expect(lista.map((p) => p.id)).toEqual(["p-1"]);

    const semAtual = parceirosElegiveisMigracaoEnergia(PARCEIROS, "");
    expect(semAtual.map((p) => p.id)).toEqual(["p-1", "p-2"]);

    const porCidade = parceirosElegiveisMigracaoEnergia(PARCEIROS, "", "são luís");
    expect(porCidade.map((p) => p.id)).toEqual(["p-2"]);
  });
});

describe("montarPayloadMigracaoLeadEnergia", () => {
  it("atualiza campos do parceiro, masterPartnerId e registra histórico ao migrar", () => {
    const { campos, nota, registro } = montarPayloadMigracaoLeadEnergia({
      lead: { id: "lead-1", status: "atendimento", parceiroId: "p-2", parceiroNome: "Carlos Souza" },
      destino: PARCEIROS[1]!,
      userRole: "admin",
      agora: "2026-12-28T17:00:00.000Z",
      migradoPor: "ADM Geral",
    });

    expect(campos.parceiroId).toBe("p-1");
    expect(campos.parceiroNome).toBe("Ana Lima");
    expect(campos.parceiroEmail).toBe("ana@prosfec.com");
    expect(campos.parceiroWhatsapp).toBe("98999990001");
    expect(campos.masterPartnerId).toBe("m-1");
    expect(campos.historicoMigracoes).toHaveLength(1);
    expect(registro).toEqual({
      deParceiroId: "p-2",
      deParceiroNome: "Carlos Souza",
      paraParceiroId: "p-1",
      paraParceiroNome: "Ana Lima",
      migradoEm: "2026-12-28T17:00:00.000Z",
      migradoPor: "ADM Geral",
    });
    expect(nota.texto).toBe("🔄 Lead migrado de Carlos Souza para Ana Lima pelo ADM.");
  });

  it("diferencia vinculação de lead sem parceiro", () => {
    const { campos, nota } = montarPayloadMigracaoLeadEnergia({
      lead: { id: "lead-2", status: "novo", parceiroId: "", parceiroNome: "" },
      destino: PARCEIROS[0]!,
      userRole: "admin",
      agora: "2026-12-28T17:00:00.000Z",
    });

    expect(campos.parceiroId).toBe("p-2");
    expect(campos.historicoMigracoes[0]?.deParceiroNome).toBe("Sem parceiro");
    expect(nota.texto).toBe("🔄 Lead vinculado ao parceiro Carlos Souza pelo ADM.");
  });

  it("recusa migração de lead concluído, perfil não-ADM, parceiro bloqueado ou mesmo parceiro", () => {
    expect(() =>
      montarPayloadMigracaoLeadEnergia({
        lead: { status: "concluido", parceiroId: "p-2" },
        destino: PARCEIROS[1]!,
        userRole: "admin",
      }),
    ).toThrow(/concluídos/);

    expect(() =>
      montarPayloadMigracaoLeadEnergia({
        lead: { status: "novo", parceiroId: "p-2" },
        destino: PARCEIROS[1]!,
        userRole: "contador",
      }),
    ).toThrow(/ADM/);

    expect(() =>
      montarPayloadMigracaoLeadEnergia({
        lead: { status: "novo", parceiroId: "p-2" },
        destino: PARCEIROS[2]!,
        userRole: "admin",
      }),
    ).toThrow(/parceiro ativo/);

    expect(() =>
      montarPayloadMigracaoLeadEnergia({
        lead: { status: "novo", parceiroId: "p-2" },
        destino: PARCEIROS[0]!,
        userRole: "admin",
      }),
    ).toThrow(/já está vinculado/);
  });
});