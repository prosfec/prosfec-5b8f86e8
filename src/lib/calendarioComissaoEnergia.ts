import type { CicloPagamentoEnergia } from "./comissoesEnergia";

export const CICLOS_SOLARES = ["semanal", "quinzenal", "mensal_25"] as const;
export type CicloSolar = (typeof CICLOS_SOLARES)[number];
export const NOMES_CICLOS: Record<CicloSolar, string> = { semanal: "Semanal", quinzenal: "Quinzenal", mensal_25: "Mensal" };
export interface LeadComissaoSolar {
  id?: string; nomeEmpresa?: string; parceiroId?: string; parceiroNome?: string;
  status?: string; comissaoStatus?: string; comissaoParceiro?: number | string;
  calendarioComissaoVersao?: number; cicloPagamento?: CicloPagamentoEnergia;
  pagamentoPrevistoEm?: string; fechadoEm?: unknown; atualizadoEm?: unknown;
  dataCriacao?: unknown; criadoEm?: unknown;
}
// Venda própria e bônus de rede (5%) vivem no mesmo contrato, com campos e pedidos de saque separados.
export type TipoComissaoSolar = "vendas" | "rede";
export const CAMPOS_COMISSAO = {
  vendas: { dono: "parceiroId", valor: "comissaoParceiro", status: "comissaoStatus", solicitadaEm: "comissaoSolicitadaEm", solicitacaoId: "comissaoSolicitacaoId", pagaEm: "comissaoPagaEm", origem: "energia_solar" },
  rede: { dono: "patrocinadorId", valor: "comissaoPatrocinador", status: "comissaoPatrocinadorStatus", solicitadaEm: "comissaoPatrocinadorSolicitadaEm", solicitacaoId: "comissaoPatrocinadorSolicitacaoId", pagaEm: "comissaoPatrocinadorPagaEm", origem: "energia_rede" },
} as const;
export function tipoDaOrigem(origem: unknown): TipoComissaoSolar | null {
  return origem === "energia_solar" ? "vendas" : origem === "energia_rede" ? "rede" : null;
}
// Reaproveita o mesmo calendário: troca só o valor e o status lidos do contrato.
export function visaoComissao(lead: Record<string, unknown>, tipo: TipoComissaoSolar): LeadComissaoSolar {
  if (tipo === "vendas") return lead as LeadComissaoSolar;
  const status = lead["comissaoPatrocinadorStatus"];
  return {
    ...(lead as LeadComissaoSolar),
    comissaoParceiro: Number(lead["comissaoPatrocinador"]) || 0,
    comissaoStatus: typeof status === "string" && status ? status : "acumulada",
  };
}
// Datas civis sempre em Brasília, independentemente do dispositivo do parceiro.
export function diaBrasilia(data: Date): Date {
  const partes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(data);
  const valor = (tipo: string) => Number(partes.find(p => p.type === tipo)?.value);
  return new Date(Date.UTC(valor("year"), valor("month") - 1, valor("day")));
}
const dia = (ano: number, mes: number, numero: number) => new Date(Date.UTC(ano, mes, numero));
export function cicloDoLead(lead: LeadComissaoSolar): CicloSolar {
  // O marcador só nasce nos novos fechamentos; não reinterpretar contratos históricos.
  return lead.calendarioComissaoVersao === 1 && (lead.cicloPagamento === "semanal" || lead.cicloPagamento === "quinzenal") ? lead.cicloPagamento : "mensal_25";
}
export function primeiroPagamento(ciclo: CicloSolar, fechamento: Date): Date {
  const d = diaBrasilia(fechamento), a = d.getUTCFullYear(), m = d.getUTCMonth(), n = d.getUTCDate();
  if (ciclo === "quinzenal") return n <= 15 ? dia(a, m, 20) : dia(a, m + 1, 5);
  if (ciclo === "semanal") {
    const semana = d.getUTCDay();
    if (semana === 0 || semana === 6) throw new Error("Vendas do ciclo semanal só podem ser concluídas de segunda a sexta.");
    return dia(a, m, n + (5 - semana) + 7);
  }
  return dia(a, m + (n > 10 ? 1 : 0), 25);
}
export function proximaJanela(ciclo: CicloSolar, hoje: Date): Date {
  const d = diaBrasilia(hoje), a = d.getUTCFullYear(), m = d.getUTCMonth(), n = d.getUTCDate();
  if (ciclo === "semanal") return dia(a, m, n + (5 - d.getUTCDay() + 7) % 7);
  if (ciclo === "quinzenal") return n <= 5 ? dia(a, m, 5) : n <= 20 ? dia(a, m, 20) : dia(a, m + 1, 5);
  return dia(a, m + (n > 25 ? 1 : 0), 25);
}
export function pagamentoOriginal(lead: LeadComissaoSolar): Date | null {
  if (lead.calendarioComissaoVersao === 1 && lead.pagamentoPrevistoEm) {
    const d = new Date(lead.pagamentoPrevistoEm);
    return Number.isFinite(d.getTime()) ? d : null;
  }
  const raw = lead.fechadoEm || lead.atualizadoEm || lead.dataCriacao || lead.criadoEm;
  if (!raw) return null;
  const d = typeof (raw as { toDate?: unknown }).toDate === "function" ? (raw as { toDate: () => Date }).toDate() : new Date(raw as string);
  return Number.isFinite(d.getTime()) ? primeiroPagamento("mensal_25", d) : null;
}
export function dataPagamentoAtual(lead: LeadComissaoSolar, hoje: Date = new Date()): Date | null {
  const original = pagamentoOriginal(lead);
  if (!original) return null;
  const janela = proximaJanela(cicloDoLead(lead), hoje);
  return original > janela ? original : janela;
}
export function liberadoHoje(lead: LeadComissaoSolar, hoje: Date = new Date()): boolean {
  const data = dataPagamentoAtual(lead, hoje);
  return lead.status === "concluido" && (lead.comissaoStatus || "acumulada") === "acumulada" && Number(lead.comissaoParceiro) > 0 && data?.getTime() === diaBrasilia(hoje).getTime();
}
export function liquidavelPelaMesa(lead: LeadComissaoSolar, hoje: Date = new Date()): boolean {
  const original = pagamentoOriginal(lead);
  return lead.status === "concluido" && ["acumulada", "solicitada"].includes(lead.comissaoStatus || "acumulada") && Number(lead.comissaoParceiro) > 0 && !!original && original <= diaBrasilia(hoje);
}
export function formatarDiaPagamento(data: Date): string {
  return data.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}
export function resumoComissoes(leads: LeadComissaoSolar[], hoje: Date = new Date()) {
  const total = (lista: LeadComissaoSolar[]) => lista.reduce((s, l) => s + Math.round(Number(l.comissaoParceiro || 0) * 100), 0) / 100;
  const concluidos = leads.filter(l => l.status === "concluido" && Number(l.comissaoParceiro) > 0);
  const recebido = total(concluidos.filter(l => l.comissaoStatus === "paga"));
  const solicitado = total(concluidos.filter(l => l.comissaoStatus === "solicitada"));
  const liberado = total(concluidos.filter(l => liberadoHoje(l, hoje)));
  const acumulado = total(concluidos.filter(l => (l.comissaoStatus || "acumulada") === "acumulada"));
  return { total: total(concluidos), recebido, solicitado, liberado, aguardando: acumulado - liberado, acumulado };
}