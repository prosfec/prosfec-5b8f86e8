import { isParceiroComercialEnergia } from "./perfilParceiroEnergia";
export type StatusFunil = "novo" | "atendimento" | "concluido" | "arquivado";

export function statusFunil(lead: any): StatusFunil {
  const s = String(lead?.status || "novo");
  if (s === "cancelado") return "arquivado";
  if (s === "contrato_enviado" || s === "em_validacao") return "atendimento";
  return (["novo", "atendimento", "concluido", "arquivado"].includes(s) ? s : "novo") as StatusFunil;
}

/** Métricas de produção de um conjunto de leads solares. */
export function resumoLeads(leads: any[]) {
  const funil: Record<StatusFunil, number> = { novo: 0, atendimento: 0, concluido: 0, arquivado: 0 };
  let painel = 0, painelAtendimento = 0, painelConcluido = 0, kwhConcluido = 0;
  for (const l of leads || []) {
    const st = statusFunil(l);
    funil[st]++;
    if (st === "concluido") kwhConcluido += Number(l.consumoKwhMes) || 0;
    if (l?.origem === "painel_oportunidades") {
      painel++;
      if (st === "atendimento") painelAtendimento++;
      if (st === "concluido") painelConcluido++;
    }
  }
  const total = (leads || []).length;
  return {
    total, funil, painel, painelAtendimento, painelConcluido, manual: total - painel, kwhConcluido,
    conversao: total ? Math.round((funil.concluido / total) * 100) : 0,
    kwhMedio: funil.concluido ? Math.round(kwhConcluido / funil.concluido) : 0,
  };
}

export type CriterioRanking = "vendas" | "painel";

export function rankingEquipe(partners: any[], leads: any[], criterio: CriterioRanking = "vendas") {
  const porParceiro = new Map<string, any[]>();
  for (const l of leads || []) {
    if (!l?.parceiroId) continue;
    (porParceiro.get(l.parceiroId) || porParceiro.set(l.parceiroId, []).get(l.parceiroId)!).push(l);
  }
  const linhas = (partners || [])
    .filter(p => isParceiroComercialEnergia(String(p.plano || "")) || porParceiro.has(p.id))
    .map(p => ({ partner: p, ...resumoLeads(porParceiro.get(p.id) || []) }));
  const chave = (r: (typeof linhas)[number]) =>
    criterio === "painel" ? [r.painel, r.funil.concluido] : [r.funil.concluido, r.kwhConcluido];
  return linhas.sort((a, b) => {
    const [a1, a2] = chave(a), [b1, b2] = chave(b);
    return b1 - a1 || b2 - a2 || String(a.partner.nome || "").localeCompare(String(b.partner.nome || ""));
  });
}
