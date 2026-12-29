// Perfil único da PROSFEC Energy. Cadastros antigos gravados como "Representante Comercial",
// "Assessor de Energia" ou "Corretor de Energia" são tratados como o mesmo perfil, para que
// ninguém perca acesso, leads, comissões ou rede enquanto o cadastro salvo não é atualizado.
export const PLANO_PARCEIRO_COMERCIAL = "Parceiro Comercial";
export const PLANOS_ENERGIA_LEGADOS = ["Representante Comercial", "Assessor de Energia", "Corretor de Energia"] as const;
export const ROTA_ACESSO_ENERGY = "/parceiro-energy";
export const URL_ACESSO_ENERGY = `https://prosfec.com.br${ROTA_ACESSO_ENERGY}`;

const normalizar = (plano?: string | null) => String(plano ?? "").trim().toUpperCase();

/** Nome antigo ainda salvo no cadastro (precisa ser atualizado para "Parceiro Comercial"). */
export function planoEnergiaLegado(plano?: string | null): boolean {
  const p = normalizar(plano);
  return PLANOS_ENERGIA_LEGADOS.some(legado => p.includes(legado.toUpperCase()));
}

/** Parceiro do portal solar, com o nome atual ou com qualquer nome antigo. */
export function isParceiroComercialEnergia(plano?: string | null): boolean {
  return normalizar(plano) === PLANO_PARCEIRO_COMERCIAL.toUpperCase() || planoEnergiaLegado(plano);
}

/** Nome exibido na tela: os nomes antigos aparecem sempre como "Parceiro Comercial". */
export function nomePlanoParceiro(plano?: string | null): string {
  return isParceiroComercialEnergia(plano) ? PLANO_PARCEIRO_COMERCIAL : String(plano ?? "");
}

export interface AtualizacaoPerfilEnergia {
  plano: typeof PLANO_PARCEIRO_COMERCIAL;
  planoAnterior: string;
  planoAlteradoEm: string;
  planoAlteradoPor: string;
}

/** Única alteração feita no cadastro antigo: o nome do perfil. Nada mais é tocado. */
export function montarAtualizacaoPerfilEnergia(planoAtual: string, agora: string, autor: string): AtualizacaoPerfilEnergia | null {
  if (!planoEnergiaLegado(planoAtual)) return null;
  return { plano: PLANO_PARCEIRO_COMERCIAL, planoAnterior: planoAtual, planoAlteradoEm: agora, planoAlteradoPor: autor };
}

/** Link de cadastro da PROSFEC Energy, com o convite de quem indicou quando houver. */
export function linkCadastroEnergy(origem: string, indicadorId?: string | null): string {
  const base = `${origem.replace(/\/+$/, "")}${ROTA_ACESSO_ENERGY}`;
  const id = String(indicadorId ?? "").trim();
  return id ? `${base}?ref=${encodeURIComponent(id)}` : base;
}
