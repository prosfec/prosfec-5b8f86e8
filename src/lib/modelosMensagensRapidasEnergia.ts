import type { CatalogoMensagensRapidas, CategoriaMensagemMesa, MensagemRapidaPendencia } from "./chatEventosEnergia";
import type { MotivoFollowupSolar } from "./reguaFollowupEnergia";

export interface ModeloOficialMensagemRapida extends MensagemRapidaPendencia {
  motivoFollowup?: MotivoFollowupSolar;
}

export const VERSAO_MODELOS_OFICIAIS = 1 as const;

export const MODELOS_OFICIAIS_PENDENCIA: readonly ModeloOficialMensagemRapida[] = [
  {
    id: "oficial-pend-01",
    titulo: "Pendência — Dados do cliente incompletos",
    texto: "Parceiro, pendência na ficha: faltam nome, telefone/WhatsApp e e-mail do cliente. Complete os dados para seguirmos com a análise.",
  },
  {
    id: "oficial-pend-02",
    titulo: "Pendência — Fatura não anexada",
    texto: "Parceiro, pendência: a fatura de energia do cliente ainda não foi anexada. Anexe a fatura completa e legível para iniciarmos a pré-análise.",
  },
  {
    id: "oficial-pend-03",
    titulo: "Pendência — Fatura ilegível ou incompleta",
    texto: "Parceiro, pendência: a fatura anexada está ilegível/incompleta. Reanexe a fatura completa, com titular, distribuidora, consumo/histórico e vencimento visíveis.",
  },
  {
    id: "oficial-pend-04",
    titulo: "Pendência — Divergência ficha x fatura",
    texto: "Parceiro, pendência: identificamos divergência entre a ficha e a fatura anexada. Corrija a ficha ou anexe a fatura correta do cliente.",
  },
  {
    id: "oficial-pend-05",
    titulo: "Pendência — Fatura desatualizada",
    texto: "Parceiro, pendência: a fatura anexada não é a mais recente. Anexe a fatura atualizada do cliente para refazermos a análise.",
  },
  {
    id: "oficial-pend-06",
    titulo: "Pendência documental — Falta RG frente",
    texto: "Parceiro, pendência documental: falta o RG frente do cliente. Anexe o documento completo e legível.",
  },
  {
    id: "oficial-pend-07",
    titulo: "Pendência documental — Falta RG verso",
    texto: "Parceiro, pendência documental: falta o RG verso do cliente. Anexe o documento completo e legível.",
  },
  {
    id: "oficial-pend-08",
    titulo: "Pendência documental — RG ilegível",
    texto: "Parceiro, pendência documental: o RG anexado está ilegível. Reanexe frente e verso em boa qualidade, sem cortes.",
  },
  {
    id: "oficial-pend-09",
    titulo: "Pendência documental — Falta conta de luz legível",
    texto: "Parceiro, pendência documental: falta a conta de luz legível do cliente. Anexe a fatura completa para validação.",
  },
  {
    id: "oficial-pend-10",
    titulo: "Pendência documental — Falta Cartão CNPJ",
    texto: "Parceiro, pendência documental: falta o Cartão CNPJ da empresa. Anexe o documento atualizado e legível.",
  },
  {
    id: "oficial-pend-11",
    titulo: "Pendência documental — Falta Contrato Social/CCMEI",
    texto: "Parceiro, pendência documental: falta o Contrato Social ou CCMEI da empresa. Anexe o documento completo e legível.",
  },
  {
    id: "oficial-pend-12",
    titulo: "Pendência documental — Documento não corresponde ao titular",
    texto: "Parceiro, pendência documental: o documento anexado não corresponde ao titular da fatura. Verifique e anexe o documento correto.",
  },
  {
    id: "oficial-pend-13",
    titulo: "Pendência documental — Documento cortado ou incompleto",
    texto: "Parceiro, pendência documental: o documento está cortado/incompleto. Reanexe o arquivo inteiro, com todas as páginas visíveis.",
  },
  {
    id: "oficial-pend-14",
    titulo: "Pendência — Atraso ou parcelamento na fatura",
    texto: "Parceiro, pendência: identificamos atraso/parcelamento ativo na fatura. O cliente precisa regularizar a situação junto à distribuidora para validar a contratação.",
  },
  {
    id: "oficial-pend-15",
    titulo: "Pendência — Proposta vencida",
    texto: "Parceiro, pendência: a proposta selecionada venceu a validade. Solicite uma nova cotação para atualizarmos as condições.",
  },
  {
    id: "oficial-pend-16",
    titulo: "Pendência — Genérica",
    texto: "Parceiro, identificamos uma pendência neste atendimento: [descrever]. Regularize para seguirmos com o processo.",
  },
];

export const MODELOS_OFICIAIS_FOLLOWUP: readonly ModeloOficialMensagemRapida[] = [
  {
    id: "oficial-fup-01",
    titulo: "Follow-up — Proposta não selecionada",
    texto: "Parceiro, alguma novidade com o cliente? Após a aprovação dele, selecione a oferta escolhida para gerarmos o contrato.",
    motivoFollowup: "proposta_nao_selecionada",
  },
  {
    id: "oficial-fup-02",
    titulo: "Follow-up — Contrato aguardando assinatura",
    texto: "Parceiro, o contrato ainda aguarda assinatura do cliente. Reforce com ele a assinatura para seguirmos com o processo.",
    motivoFollowup: "contrato_aguardando_assinatura",
  },
  {
    id: "oficial-fup-03",
    titulo: "Follow-up — Aguardando confirmação do cliente",
    texto: "Parceiro, conseguiu a confirmação do cliente sobre a proposta apresentada? Assim que ele aprovar, selecione a oferta para avançarmos.",
    motivoFollowup: "proposta_nao_selecionada",
  },
  {
    id: "oficial-fup-04",
    titulo: "Follow-up — Aguardando regularização da pendência",
    texto: "Parceiro, ainda aguardamos a regularização da pendência informada anteriormente. Assim que corrigir, nos avise por este chat para revalidarmos.",
    motivoFollowup: "pendencia_sem_regularizacao",
  },
  {
    id: "oficial-fup-05",
    titulo: "Follow-up — Proposta perto do vencimento",
    texto: "Parceiro, a proposta enviada está perto de vencer a validade. Se o cliente aprovou, selecione a oferta para garantirmos as condições apresentadas.",
    motivoFollowup: "proposta_perto_vencimento",
  },
];

function normalizarChave(titulo: string): string {
  return titulo.trim().toLowerCase().replace(/\s+/g, " ");
}

export function modelosOficiaisDaCategoria(categoria: CategoriaMensagemMesa): readonly ModeloOficialMensagemRapida[] {
  return categoria === "followup" ? MODELOS_OFICIAIS_FOLLOWUP : MODELOS_OFICIAIS_PENDENCIA;
}

/**
 * Mescla os modelos oficiais em um catálogo ainda não versionado, preservando
 * integralmente todas as mensagens já cadastradas pelo administrador.
 */
export function mesclarModelosOficiais(
  catalogo: CatalogoMensagensRapidas,
  categoria: CategoriaMensagemMesa,
): CatalogoMensagensRapidas {
  if (catalogo.modelosOficiaisVersao === VERSAO_MODELOS_OFICIAIS) return catalogo;
  const oficiais = modelosOficiaisDaCategoria(categoria);
  const idsExistentes = new Set(catalogo.itens.map(i => i.id));
  const titulosExistentes = new Set(catalogo.itens.map(i => normalizarChave(i.titulo)));
  const extras: MensagemRapidaPendencia[] = [];
  for (const modelo of oficiais) {
    if (idsExistentes.has(modelo.id) || titulosExistentes.has(normalizarChave(modelo.titulo))) continue;
    extras.push({
      id: modelo.id,
      titulo: modelo.titulo,
      texto: modelo.texto,
      ...(modelo.motivoFollowup ? { motivoFollowup: modelo.motivoFollowup } : {}),
    });
  }
  return {
    ...catalogo,
    modelosOficiaisVersao: VERSAO_MODELOS_OFICIAIS,
    itens: [...catalogo.itens, ...extras],
  };
}