import { describe, expect, it } from "vitest";
import {
  adicionarHorasUteis,
  avaliarFollowupLead,
  configReguaFollowupInicial,
  estaEmHorarioComercial,
  registrarFollowupTratado,
  ROTULO_MOTIVO_FOLLOWUP,
  TEXTO_FOLLOWUP_ESGOTADO,
  validarConfigReguaFollowup,
  zerarFollowupEstado,
} from "./reguaFollowupEnergia";

// Helper: horário local de America/Araguaina (UTC-3)
const arag = (isoLocal: string) => new Date(`${isoLocal}-03:00`);

describe("reguaFollowupEnergia", () => {
  const cfg = configReguaFollowupInicial();

  it("respeita horário comercial seg–sex 09:00–17:30 em America/Araguaina", () => {
    expect(estaEmHorarioComercial(arag("2026-08-03T08:59:00"), cfg)).toBe(false); // segunda 08:59
    expect(estaEmHorarioComercial(arag("2026-08-03T09:00:00"), cfg)).toBe(true);  // segunda 09:00
    expect(estaEmHorarioComercial(arag("2026-08-03T17:29:00"), cfg)).toBe(true);  // segunda 17:29
    expect(estaEmHorarioComercial(arag("2026-08-03T17:30:00"), cfg)).toBe(false); // segunda 17:30
    expect(estaEmHorarioComercial(arag("2026-08-08T11:00:00"), cfg)).toBe(false); // sábado
    expect(estaEmHorarioComercial(arag("2026-08-09T11:00:00"), cfg)).toBe(false); // domingo
  });

  it("calcula 4 horas úteis atravessando fim do expediente", () => {
    // Segunda 15:00 + 4h úteis = 2h30 até 17:30 + 1h30 na terça = terça 10:30
    const prazo = adicionarHorasUteis(arag("2026-08-03T15:00:00"), 4, cfg);
    expect(prazo.toISOString()).toBe(arag("2026-08-04T10:30:00").toISOString());
  });

  it("sinaliza proposta não selecionada (4h úteis, dia seguinte manhã) e proposta perto do vencimento (3º dia)", () => {
    const simIso = arag("2026-08-03T10:00:00").toISOString(); // segunda 10:00
    const lead: Record<string, unknown> = {
      status: "atendimento",
      anotacoes: [{ id: "sim-1", tipo: "simulacao", papel: "adm", data: simIso }],
    };

    // Antes de 4h úteis (13:59) -> sem bolinha azul
    expect(avaliarFollowupLead(lead, arag("2026-08-03T13:59:00"), cfg).bolinhaAzul).toBe(false);

    // Após 4h úteis (14:00) -> 1º follow-up
    const r1 = avaliarFollowupLead(lead, arag("2026-08-03T14:00:00"), cfg);
    expect(r1.bolinhaAzul).toBe(true);
    expect(r1.motivo).toBe("proposta_nao_selecionada");
    expect(r1.rotulo).toBe(ROTULO_MOTIVO_FOLLOWUP.proposta_nao_selecionada);

    // Trata o 1º follow-up na segunda 14:10 -> remove bolinha e respeita 1/dia
    lead["followupEstado"] = registrarFollowupTratado(undefined, r1.motivo, r1.ancoraEm, arag("2026-08-03T14:10:00"));
    expect(avaliarFollowupLead(lead, arag("2026-08-03T16:00:00"), cfg).bolinhaAzul).toBe(false);

    // Terça 09:00 -> 2º follow-up
    const r2 = avaliarFollowupLead(lead, arag("2026-08-04T09:00:00"), cfg);
    expect(r2.bolinhaAzul).toBe(true);
    expect(r2.motivo).toBe("proposta_nao_selecionada");

    // Trata o 2º follow-up na terça 09:30 -> não repete na terça nem quarta
    lead["followupEstado"] = registrarFollowupTratado(lead["followupEstado"] as any, r2.motivo, r2.ancoraEm, arag("2026-08-04T09:30:00"));
    expect(avaliarFollowupLead(lead, arag("2026-08-05T11:00:00"), cfg).bolinhaAzul).toBe(false);

    // Quinta 09:00 (3 dias de validade) -> proposta perto do vencimento
    const r3 = avaliarFollowupLead(lead, arag("2026-08-06T09:00:00"), cfg);
    expect(r3.bolinhaAzul).toBe(true);
    expect(r3.motivo).toBe("proposta_perto_vencimento");
    expect(r3.rotulo).toBe(ROTULO_MOTIVO_FOLLOWUP.proposta_perto_vencimento);

    // Trata na quinta -> não gera outro no mesmo dia
    lead["followupEstado"] = registrarFollowupTratado(lead["followupEstado"] as any, r3.motivo, r3.ancoraEm, arag("2026-08-06T09:15:00"));
    expect(avaliarFollowupLead(lead, arag("2026-08-06T15:00:00"), cfg).bolinhaAzul).toBe(false);
  });

  it("sinaliza contrato aguardando assinatura (24h, depois 48h, teto 3 -> esgotado)", () => {
    const linkIso = arag("2026-08-03T10:00:00").toISOString(); // segunda 10:00
    const lead: Record<string, unknown> = {
      status: "contrato_enviado",
      anotacoes: [{ id: "lk-1", papel: "adm", data: linkIso, linkAssinatura: "https://assinatura.exemplo/1" }],
    };

    expect(avaliarFollowupLead(lead, arag("2026-08-04T09:59:00"), cfg).bolinhaAzul).toBe(false);
    const c1 = avaliarFollowupLead(lead, arag("2026-08-04T10:00:00"), cfg);
    expect(c1.bolinhaAzul).toBe(true);
    expect(c1.motivo).toBe("contrato_aguardando_assinatura");

    lead["followupEstado"] = registrarFollowupTratado(undefined, c1.motivo, c1.ancoraEm, arag("2026-08-04T10:15:00"));
    // Antes de 48h (quarta 10:15) -> falso
    expect(avaliarFollowupLead(lead, arag("2026-08-05T15:00:00"), cfg).bolinhaAzul).toBe(false);
    // Após 48h (quinta 10:15) -> 2ª cobrança
    const c2 = avaliarFollowupLead(lead, arag("2026-08-06T10:15:00"), cfg);
    expect(c2.bolinhaAzul).toBe(true);
    lead["followupEstado"] = registrarFollowupTratado(lead["followupEstado"] as any, c2.motivo, c2.ancoraEm, arag("2026-08-06T10:20:00"));

    // 48h depois cai no sábado 10:20 -> fora do horário comercial não sinaliza; segunda 09:00 sinaliza 3ª cobrança
    expect(avaliarFollowupLead(lead, arag("2026-08-08T10:30:00"), cfg).bolinhaAzul).toBe(false);
    const c3 = avaliarFollowupLead(lead, arag("2026-08-10T09:00:00"), cfg);
    expect(c3.bolinhaAzul).toBe(true);
    lead["followupEstado"] = registrarFollowupTratado(lead["followupEstado"] as any, c3.motivo, c3.ancoraEm, arag("2026-08-10T09:10:00"));

    // Após atingir teto de 3 cobranças -> para de gerar bolinha azul e sinaliza esgotado
    const esg = avaliarFollowupLead(lead, arag("2026-08-13T10:00:00"), cfg);
    expect(esg.bolinhaAzul).toBe(false);
    expect(esg.esgotado).toBe(true);
    expect(esg.rotuloEsgotado).toBe(TEXTO_FOLLOWUP_ESGOTADO);
  });

  it("sinaliza pendência sem regularização (24h úteis, 3 dias úteis -> esgotado)", () => {
    const pendIso = arag("2026-08-03T11:00:00").toISOString(); // segunda 11:00
    const lead: Record<string, unknown> = {
      status: "atendimento",
      anotacoes: [{ id: "p-1", tipo: "pendencia_mesa", papel: "adm", data: pendIso, titulo: "Fatura", texto: "Anexar" }],
    };

    expect(avaliarFollowupLead(lead, arag("2026-08-04T10:59:00"), cfg).bolinhaAzul).toBe(false);
    const p1 = avaliarFollowupLead(lead, arag("2026-08-04T11:00:00"), cfg);
    expect(p1.bolinhaAzul).toBe(true);
    expect(p1.motivo).toBe("pendencia_sem_regularizacao");

    lead["followupEstado"] = registrarFollowupTratado(undefined, p1.motivo, p1.ancoraEm, arag("2026-08-04T11:10:00"));
    // 3 dias úteis após segunda 11:00 = quinta 11:00
    expect(avaliarFollowupLead(lead, arag("2026-08-05T15:00:00"), cfg).bolinhaAzul).toBe(false);
    const p2 = avaliarFollowupLead(lead, arag("2026-08-06T11:00:00"), cfg);
    expect(p2.bolinhaAzul).toBe(true);

    lead["followupEstado"] = registrarFollowupTratado(lead["followupEstado"] as any, p2.motivo, p2.ancoraEm, arag("2026-08-06T11:15:00"));
    const esg = avaliarFollowupLead(lead, arag("2026-08-10T11:00:00"), cfg);
    expect(esg.bolinhaAzul).toBe(false);
    expect(esg.esgotado).toBe(true);
    expect(esg.rotuloEsgotado).toBe(TEXTO_FOLLOWUP_ESGOTADO);
  });

  it("prioriza contrato > proposta > pendência e respeita resposta do parceiro ou movimentação de etapa", () => {
    const simIso = arag("2026-08-03T09:00:00").toISOString();
    const pendIso = arag("2026-08-03T09:05:00").toISOString();
    const lead: Record<string, unknown> = {
      status: "atendimento",
      anotacoes: [
        { id: "sim-1", tipo: "simulacao", papel: "adm", data: simIso },
        { id: "p-1", tipo: "pendencia_mesa", papel: "adm", data: pendIso },
      ],
    };
    // Na terça 11:00 ambos estão vencidos -> proposta tem prioridade sobre pendência
    const r = avaliarFollowupLead(lead, arag("2026-08-04T11:00:00"), cfg);
    expect(r.bolinhaAzul).toBe(true);
    expect(r.motivo).toBe("proposta_nao_selecionada");

    // Resposta do parceiro remove a bolinha azul automaticamente
    const comResposta = { ...lead, ultimaMovimentacaoParceiroEm: arag("2026-08-04T10:00:00").toISOString() };
    expect(avaliarFollowupLead(comResposta, arag("2026-08-04T11:00:00"), cfg).bolinhaAzul).toBe(false);

    // Movimentação de etapa remove a bolinha azul e zera estado
    const movido = { ...lead, statusAtualizadoEm: arag("2026-08-04T10:00:00").toISOString(), followupEstado: zerarFollowupEstado() };
    expect(avaliarFollowupLead(movido, arag("2026-08-04T11:00:00"), cfg).bolinhaAzul).toBe(false);
  });

  it("permite ajustar prazos da régua pela configuração", () => {
    const custom = validarConfigReguaFollowup({ propostaPrimeiroHorasUteis: 2, contratoMaximo: 2 });
    expect(custom.propostaPrimeiroHorasUteis).toBe(2);
    expect(custom.contratoMaximo).toBe(2);
    const simIso = arag("2026-08-03T10:00:00").toISOString();
    const lead = { status: "atendimento", anotacoes: [{ id: "s", tipo: "simulacao", papel: "adm", data: simIso }] };
    expect(avaliarFollowupLead(lead, arag("2026-08-03T12:00:00"), custom).bolinhaAzul).toBe(true);
  });
});