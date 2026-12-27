/**
 * Conta pausada manualmente (pelo ADM ou pelo Master).
 * A antiga regra automática de 3 dias sem uso foi desativada: contas que ela
 * pausou (inativoPorInatividade) voltam a ser tratadas como ativas.
 */
export function contaInativa(partner: { status?: unknown; inativoPorInatividade?: unknown } | null | undefined): boolean {
  return partner?.status === "inativo" && partner?.inativoPorInatividade !== true;
}
