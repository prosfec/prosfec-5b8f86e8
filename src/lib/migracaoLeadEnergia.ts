export interface ParceiroMigracaoEnergia {
  id: string;
  nome: string;
  email?: string;
  whatsapp?: string;
  cidade?: string;
  plano?: string;
  status?: string;
  statusManual?: string;
  parentPartnerId?: string;
}

export interface RegistroMigracaoLeadEnergia {
  deParceiroId: string;
  deParceiroNome: string;
  paraParceiroId: string;
  paraParceiroNome: string;
  migradoEm: string;
  migradoPor: string;
}

export interface LeadEnergiaMinimoMigracao {
  id?: string;
  status?: string;
  nomeEmpresa?: string;
  parceiroId?: string;
  parceiroNome?: string;
  historicoMigracoes?: RegistroMigracaoLeadEnergia[];
}

export function podeMigrarLeadEnergia(
  lead: { status?: string } | null | undefined,
  userRole: string | null | undefined,
): boolean {
  if (!lead || userRole !== "admin") return false;
  return (lead.status || "novo") !== "concluido";
}

export function parceiroBloqueadoParaMigracao(parceiro: ParceiroMigracaoEnergia): boolean {
  return parceiro.status === "bloqueado" || parceiro.statusManual === "bloqueado";
}

export function parceirosElegiveisMigracaoEnergia(
  parceiros: ParceiroMigracaoEnergia[],
  parceiroAtualId?: string,
  busca?: string,
): ParceiroMigracaoEnergia[] {
  const atual = (parceiroAtualId || "").trim();
  const termo = (busca || "").trim().toLowerCase();

  return parceiros
    .filter((p) => {
      if (!p.id || parceiroBloqueadoParaMigracao(p)) return false;
      if (atual && p.id === atual) return false;
      if (!termo) return true;
      const campos = [p.nome, p.email, p.cidade, p.whatsapp, p.plano];
      return campos.some((c) => String(c || "").toLowerCase().includes(termo));
    })
    .slice()
    .sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR"));
}

export function montarPayloadMigracaoLeadEnergia(params: {
  lead: LeadEnergiaMinimoMigracao;
  destino: ParceiroMigracaoEnergia;
  userRole: string;
  agora?: string;
  migradoPor?: string;
}) {
  const { lead, destino, userRole } = params;
  if (!podeMigrarLeadEnergia(lead, userRole)) {
    throw new Error("Somente o ADM pode migrar leads que ainda não foram concluídos.");
  }
  if (!destino.id || parceiroBloqueadoParaMigracao(destino)) {
    throw new Error("Selecione um parceiro ativo para receber o lead.");
  }
  const origemId = (lead.parceiroId || "").trim();
  if (origemId && origemId === destino.id) {
    throw new Error("Este lead já está vinculado ao parceiro selecionado.");
  }

  const agora = params.agora || new Date().toISOString();
  const migradoPor = (params.migradoPor || "Administrador").trim() || "Administrador";
  const origemNome = origemId ? (lead.parceiroNome || "Parceiro anterior").trim() : "Sem parceiro";
  const destinoNome = (destino.nome || "Parceiro").trim();

  const registro: RegistroMigracaoLeadEnergia = {
    deParceiroId: origemId,
    deParceiroNome: origemNome,
    paraParceiroId: destino.id,
    paraParceiroNome: destinoNome,
    migradoEm: agora,
    migradoPor,
  };

  const historicoAnterior = Array.isArray(lead.historicoMigracoes) ? lead.historicoMigracoes : [];
  const textoNota = origemId
    ? `🔄 Lead migrado de ${origemNome} para ${destinoNome} pelo ADM.`
    : `🔄 Lead vinculado ao parceiro ${destinoNome} pelo ADM.`;

  const nota = {
    texto: textoNota,
    autor: "Mesa PROSFEC",
    papel: "adm" as const,
    data: agora,
    automatica: true,
  };

  const campos = {
    parceiroId: destino.id,
    parceiroNome: destinoNome,
    parceiroEmail: (destino.email || "").trim(),
    parceiroWhatsapp: (destino.whatsapp || "").trim(),
    masterPartnerId: (destino.parentPartnerId || "").trim(),
    atualizadoEm: agora,
    ultimaMovimentacaoMesaEm: agora,
    ultimaMovimentacaoMesaTexto: textoNota,
    historicoMigracoes: [...historicoAnterior, registro],
  };

  return { campos, nota, registro };
}