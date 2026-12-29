// Identificação jurídica única da administradora da plataforma.
// Contratos, termos e modelos leem daqui para nunca divergirem entre si.

export const EMPRESA_RAZAO_SOCIAL = "GRUPO LCA LTDA";
export const EMPRESA_CNPJ = "24.081.227/0001-77";
export const EMPRESA_ENDERECO =
  "Av. João Pessoa, nº 414, Bairro Sacavém, São Luís - MA, CEP: 65040-003";
export const EMPRESA_FORO = "São Luís/MA";

/** CNPJ mantido apenas para pagamentos, recebimentos, comissões e contabilidade (inclui a chave PIX). */
export const CNPJ_SETOR_FINANCEIRO = "69.499.389/0001-68";

export const EMPRESA_QUALIFICACAO = `${EMPRESA_RAZAO_SOCIAL}, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº ${EMPRESA_CNPJ}, com sede (matriz) na ${EMPRESA_ENDERECO}, atual administradora da PROSFEC e da PROSFEC Energy`;

export const NOTA_SETOR_FINANCEIRO = `sendo o CNPJ nº ${CNPJ_SETOR_FINANCEIRO} mantido exclusivamente como setor de controle de pagamentos, recebimentos de valores, comissões e contabilidade`;

/** Qualificação da administradora já com a nota do setor financeiro, sem ponto final. */
export const EMPRESA_QUALIFICACAO_COMPLETA = `${EMPRESA_QUALIFICACAO}, ${NOTA_SETOR_FINANCEIRO}`;
