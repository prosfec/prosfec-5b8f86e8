/**
 * Grade de comissionamento PROSFEC Energy.
 * Base Faturada = kWh compensável × tarifa × (1 − desconto%).
 * Vendedor: % da usina sobre a base. Indicador (1ª geração): 5% fixo sobre a base.
 */
import type { ConfigUsina } from "./configuracaoUsinas";
export type CicloPagamentoEnergia = "mensal_20" | "mensal_25" | "semanal" | "quinzenal";

export const BONUS_REDE_PCT = 5;
export const USINAS_COMISSIONADAS = ["Usina 25", "Usina 26", "Usina 28", "Usina 102", "Usina 114", "Usina 120", "Usina 121"] as const;

const arred = (n: number) => Math.round(n * 100) / 100;

export function baseFaturadaEnergia(kwh: number, tarifa: number, descontoPct: number): number {
  if (!(kwh > 0) || !(tarifa > 0) || !(descontoPct >= 0) || descontoPct >= 100) return 0;
  return arred(kwh * tarifa * (1 - descontoPct / 100));
}

/** Número da usina a partir do nome da empresa ("Usina 121", legado "Sunne"/"Serena"). */
export function numeroUsina(empresa: string): number | null {
  const m = /usina\s*(\d+)/i.exec(empresa || "");
  if (m?.[1]) return Number(m[1]);
  if (/sunne/i.test(empresa || "")) return 120;
  if (/serena/i.test(empresa || "")) return 121;
  return null;
}

export function percentualVendedor(usina: number | null, base: number): number | null {
  if (usina === 121) {
    if (base <= 3000) return 15;
    if (base <= 10000) return 20;
    if (base <= 20000) return 25;
    if (base <= 50000) return 30;
    return 35;
  }
  if (usina === 120) return 25;
  if (usina !== null && [25, 26, 28, 102, 114].includes(usina)) return 40;
  return null;
}

export function cicloPagamentoUsina(usina: number | null): CicloPagamentoEnergia | null {
  if (usina === 121) return "mensal_20";
  if (usina === 120) return "mensal_25";
  if (usina !== null && [25, 26, 28, 102, 114].includes(usina)) return "semanal";
  return null;
}

export const ROTULO_CICLO: Record<CicloPagamentoEnergia, string> = {
  mensal_20: "Mensal — pagamento até dia 20 (2 parcelas)",
  mensal_25: "Mensal — fechamento dia 10, pagamento dia 25",
  semanal: "Semanal — pagamento na sexta-feira seguinte",
  quinzenal: "Quinzenal — vendas de 1 a 15 e de 16 ao último dia do mês; pagamento em até 5 dias após cada quinzena",
};

export interface CalculoComissaoEnergia {
  base: number; pctVendedor: number | null; comissaoVendedor: number;
  ciclo: CicloPagamentoEnergia | null; bonusRede: number;
}

export function calcularComissaoEnergia(empresa: string, kwh: number, tarifa: number, descontoPct: number, temIndicador: boolean, catalogo?: ConfigUsina[]): CalculoComissaoEnergia {
  const base = baseFaturadaEnergia(kwh, tarifa, descontoPct);
  const usina = numeroUsina(empresa);
  const configurada = catalogo?.find(u => u.nome === empresa);
  const pct = catalogo
    ? configurada ? configurada.comissao.tipo === "fixa" ? configurada.comissao.pct : configurada.comissao.faixas.find(f => f.ate === null || base <= f.ate)?.pct ?? null : null
    : percentualVendedor(usina, base);
  return {
    base,
    pctVendedor: pct,
    comissaoVendedor: pct === null ? 0 : arred(base * pct / 100),
    ciclo: catalogo ? configurada?.comissao.ciclo ?? null : cicloPagamentoUsina(usina),
    bonusRede: temIndicador ? arred(base * BONUS_REDE_PCT / 100) : 0,
  };
}
