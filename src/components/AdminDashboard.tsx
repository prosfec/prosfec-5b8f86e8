// @ts-nocheck
import { Timestamp } from "firebase/firestore";
import { CICLOS_SOLARES, NOMES_CICLOS, cicloDoLead, primeiroPagamento, liquidavelPelaMesa, proximaJanela, formatarDiaPagamento, visaoComissao, tipoDaOrigem, CAMPOS_COMISSAO, type CicloSolar, type TipoComissaoSolar } from "../lib/calendarioComissaoEnergia";
import { RankingEquipeEnergia } from "./RankingEquipeEnergia";
import ModalCriarSimulacaoEnergia from "./ModalCriarSimulacaoEnergia";
import { CardPropostasChatEnergia } from "./CardPropostasChatEnergia";
import { CardSolicitacaoCotacaoEnergia } from "./CardSolicitacaoCotacaoEnergia";
import { CardFollowupMesaEnergia, CardPendenciaMesaEnergia, CardPropostaSelecionadaEnergia } from "./CardEventosChatEnergia";
import { LinkClienteChatEnergia } from "./LinkClienteChatEnergia";
import { documentosDaPendencia, documentosDoCliente, ROTULOS_DOCUMENTO, type ChaveDocumentoCliente } from "../lib/chatClienteEnergia";
import { MensagensRapidasPendencia } from "./MensagensRapidasPendencia";
import { ModalConfigReguaFollowup } from "./ModalConfigReguaFollowup";
import { ModalMigrarLeadEnergia } from "./ModalMigrarLeadEnergia";
import { ehSolicitacaoCotacaoSolar } from "../lib/solicitacaoCotacaoSolar";
import { criarNotaFollowupMesa, criarNotaPendenciaMesa, ehFollowupMesaSolar, ehPendenciaMesaSolar, ehPropostaSelecionadaSolar, type CategoriaMensagemMesa, type MensagemRapidaPendencia } from "../lib/chatEventosEnergia";
import { avaliarFollowupLead, configReguaFollowupInicial, registrarFollowupTratado, zerarFollowupEstado, type ConfigReguaFollowup, type MotivoFollowupSolar } from "../lib/reguaFollowupEnergia";
import { montarPayloadMigracaoLeadEnergia, podeMigrarLeadEnergia, type ParceiroMigracaoEnergia } from "../lib/migracaoLeadEnergia";
import { carregarConfigReguaFollowup } from "../lib/reguaFollowupFirestore";
import { Button } from "./ui/button";
import { calcularComissaoEnergia, numeroUsina, ROTULO_CICLO, BONUS_REDE_PCT } from "../lib/comissoesEnergia";
import AdminUsinasTab from "./AdminUsinasTab";
import { useCatalogoUsinas } from "../hooks/useCatalogoUsinas";
import { Trophy } from "lucide-react";
import { AnexoChamadoBotao } from "./AnexoChamadoBotao";
import { LinkAssinaturaChat } from "./LinkAssinaturaChat";
import { normalizarLinkAssinatura, statusAposLinkAssinatura } from "../lib/linkAssinatura";
import { FichaCnpjBotao } from "./FichaCnpjBotao";
import { contaInativa } from "../lib/inatividade";
import React, { useState, useEffect, useRef } from "react";
import { 
  collection, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  writeBatch,
  query, 
  orderBy,
  addDoc,
  setDoc,
  getDoc,
  arrayUnion,
  where,
  runTransaction,
  getCountFromServer
} from "firebase/firestore";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { toast } from "sonner";
import { db, auth, createNotification, storage } from "../firebase";
import { ref as storageRef, uploadBytes, getDownloadURL as storageGetUrl } from "firebase/storage";
import { PLANO_PARCEIRO_COMERCIAL, PLANOS_ENERGIA_LEGADOS, URL_ACESSO_ENERGY, isParceiroComercialEnergia, montarAtualizacaoPerfilEnergia, nomePlanoParceiro } from "@/lib/perfilParceiroEnergia";
import { PendenciaItem, SolicitacaoComissao } from "../types";
import { 
  Users, 
  TrendingUp, 
  Handshake, 
  Search, 
  Download, 
  Trash2, 
  ExternalLink, 
  Phone, 
  Mail, 
  Calendar, 
  MapPin, 
  Briefcase, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  Clock, 
  Filter, 
  DollarSign, 
  Activity, 
  X,
  RefreshCw,
  Copy,
  ChevronRight,
  CreditCard,
  Bell,
  UserCheck,
  UserX,
  ShieldAlert,
  ShieldCheck,
  Coins,
  Receipt,
  Megaphone,
  Plus,
  Edit,
  Pencil,
  MessageSquare,
  FileText,
  Eye,
  EyeOff,
  LayoutGrid,
  Settings,
  List,
  UserPlus,
  Sparkles,
  Key,
  ArrowRightLeft,
  Lock,
  Send,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Save,
  Link2,
  Calculator,
  Menu,
  Sun,
  Moon,
  LogOut,
  Zap
} from "lucide-react";

import { 
  formatCurrencyBRL, 
  getAppDomain, 
  calculateLeadMultilevelCommissions, 
  buildLeadMultilevelFirestorePayload, 
  calculateMultilevelCommission, 
  getServiceCommissionRate, 
  getMasterTeamServiceOverrideRate, 
  isFranquiaDigital, 
  getPlanServiceLabel,
  isMensalidadeItem,
  withoutMensalidades,
  onlyMensalidades,
  buildWhatsAppUrl,

} from "../utils";
import LeadWorkspaceModal, { ETAPAS_LABELS } from "./LeadWorkspaceModal";
import { STEPS_CONFIG } from "./LeadStepTimeline";
import AdminServicosContabilidadeTab from "./AdminServicosContabilidadeTab";
import { LeadEnergiaCardCompacto, LeadEnergiaDetalheModal } from "./LeadEnergiaKanban";
import { ChatOperacionalCorpo } from "./ChatOperacionalCorpo";
import DossieOportunidadeEnergia from "./DossieOportunidadeEnergia";
import { FichaLeadErrorBoundary } from "./FichaLeadErrorBoundary";
import FichaLeadEnergiaModal, { fichaDocumentosEnviados, fichaDocumentosTotal } from "./FichaLeadEnergiaModal";

const getStatusLabel = (status: string) => {
  switch (status.toLowerCase()) {
    case "novo": return "Novo";
    case "contatado": return "Em Contato / Análise";
    case "aprovado": return "Aprovado";
    case "reprovado": return "Reprovado";
    case "concluido": return "Concluído";
    default: return status;
  }
};

interface Announcement {
  id: string;
  titulo: string;
  mensagem: string;
  imagemUrl?: string;
  linkUrl?: string;
  linkTexto?: string;
  publicoAlvo: "todos" | "executive" | "franquia" | "agent";
  ativo: boolean;
  dataCriacao: string;
}

interface Lead {
  id: string;
  nome: string;
  whatsapp: string;
  email: string;
  cnpj: string;
  cidade: string;
  interesse: string;
  status: string;
  dataCriacao: string;
  razaoSocial?: string;
  porte?: string;
  dataAbertura?: string;
  ramo?: string;
  menosDe12Meses?: boolean;
  capitalSocial?: number;
  mediaReceitaMensal?: number;
  seloEmpregaMulher?: boolean;
  faturamentoAnual?: number;
  cargo?: string;
  situacaoCadastral?: string;
  possuiDeclaracaoFaturamento?: boolean;
  autorizaCompartilhamentoEcac?: boolean;
  possuiRestricaoSerasa?: boolean;
  possuiDividasTributarias?: boolean;
  bancoPrincipal?: string;
  objetivoRecurso?: string;
  tempoParaCaptacao?: string;
  limiteEstimado?: number;
  nivelPreparacao?: "alto" | "medio" | "baixo";
  principaisAlertas?: string[];
  recomendações?: string[];
  etapa?: number;
  parceiroId?: string;
  parceiroNome?: string;
  valorAprovado?: number;
  comissaoPaga?: boolean;
  pendente?: boolean;
  pendenciaDescricao?: string;
  pendencias?: {
    mensagem: string;
    status: 'pendente' | 'resolvida';
    resposta?: string;
    historico?: PendenciaItem[];
  } | null;
  govbrLogin?: string;
  govbrSenha?: string;
  serasaLogin?: string;
  serasaSenha?: string;
  historicoEtapas?: any[];
  socios?: Array<{
    nome: string;
    cpf: string;
    dataNascimento: string;
    participacao: number;
    nomeMae?: string;
    telefone?: string;
    rg?: string;
    orgaoEmissor?: string;
    cargo?: string;
  }>;
  enderecoSocioPrincipal?: {
    cep: string;
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
    uf: string;
    complemento?: string;
  };
}

interface Partner {
  id: string;
  nome: string;
  whatsapp: string;
  email: string;
  cnpj?: string;
  cidade: string;
  interesse: string;
  status: string;
  dataCriacao: string;
  cpf?: string;
  dataNascimento?: string;
  chavePix?: string;
  plano?: string;
  aceitouTermos?: boolean;
  dataUltimoPagamento?: string;
  duracaoDias?: number;
  parentPartnerId?: string;
  parentPartnerNome?: string;
  isTeamMember?: boolean;
  dataUltimoAcesso?: string;
  inativoPorInatividade?: boolean;
  motivoInativacao?: string;
  dataReativacao?: string;
  statusManual?: string;
  dataAtualizacaoStatus?: string;
  cacaLeadsCredits?: number;
  cacaLeadsCount?: number;
  cacaLeadsLastDate?: string;
}

export const getPlanName = (plano?: string) => {
  if (!plano) return "STARTER";
  if (isParceiroComercialEnergia(plano)) return nomePlanoParceiro(plano);
  const p = plano.toUpperCase();
  if (p.includes("FRANQUIA") || p.includes("DIGITAL") || p.includes("MASTER")) {
    return "Master Partner";
  }
  return plano;
};

export const getCommissionMultiplier = (plano?: string) => {
  if (!plano) return 0.005; // 0.5% default fallback
  const p = plano.toUpperCase();
  if (p.includes("EXEC")) return 0.015; // 1.5%
  if (p.includes("FRANQUIA") || p.includes("DIGITAL") || p.includes("MASTER")) return 0.030; // 3.0%
  if (p.includes("STARTER")) return 0.005; // 0.5%
  if (p === "GOLD") return 0.015;
  if (p === "PLATINUM") return 0.030;
  if (p === "SILVER") return 0.005;
  return 0.005;
};

export const getCommissionRateText = (plano?: string) => {
  const p = plano?.toUpperCase() || "";
  if (p.includes("EXEC")) return "1,5%";
  if (p.includes("FRANQUIA") || p.includes("DIGITAL") || p.includes("MASTER")) return "3,0% (Direta + até 2,5% Equipe)";
  if (p.includes("STARTER")) return "0,5%";
  
  // Legacy / existing fallbacks:
  if (p === "SILVER") return "0,5%";
  if (p === "GOLD") return "1,5%";
  if (p === "PLATINUM") return "3,0% (Direta + até 2,5% Equipe)";
  
  return "0,5%"; // Default fallback
};

export const getCommissionDetailText = (plano?: string) => {
  const p = plano?.toUpperCase() || "";
  if (p.includes("EXECUTIVE")) return "1,5% do crédito liberado";
  if (p.includes("FRANQUIA") || p.includes("DIGITAL") || p.includes("MASTER")) return "3,0% do crédito liberado (3,0% direta + até 2,5% sobre equipe)";
  if (p.includes("STARTER")) return "0,5% do crédito liberado";
  
  // Legacy / existing fallbacks:
  if (p === "SILVER") return "0,5% do crédito liberado";
  if (p === "GOLD") return "1,5% do crédito liberado";
  if (p === "PLATINUM") return "3,0% do crédito liberado (3,0% direta + até 2,5% sobre equipe)";
  
  return "0,5% do crédito liberado"; // Default fallback
};

export const isParceiroDeRede = (partner: Partner): boolean =>
  !!partner.parentPartnerId ||
  partner.isTeamMember === true ||
  !!(partner.plano && (partner.plano.toUpperCase().includes("CONSULTOR") || partner.plano.toUpperCase().includes("EQUIPE")));

export const getSubscriptionStatus = (partner: Partner) => {
  const isTeamMember = partner.isTeamMember === true || (partner.plano && (partner.plano.toUpperCase().includes("CONSULTOR") || partner.plano.toUpperCase().includes("EQUIPE")));
  const isAfiliado = !!(partner.plano && partner.plano.toUpperCase().includes("AFILIADO"));

  if (isParceiroComercialEnergia(partner.plano) && partner.statusManual !== "bloqueado" && partner.status !== "bloqueado") {
    return {
      status: "ativa" as const,
      daysLeft: 9999,
      expiryDate: new Date(Date.now() + 9999 * 24 * 60 * 60 * 1000),
      formattedExpiry: "Isento (Parceiro Comercial)",
      isTrial: false,
      isExempt: true,
      isManualBlocked: false
    };
  }

  if (isAfiliado) {
    return {
      status: "ativa" as const,
      daysLeft: 9999,
      expiryDate: new Date(Date.now() + 9999 * 24 * 60 * 60 * 1000),
      formattedExpiry: "Isento (Afiliado)",
      isTrial: false,
      isExempt: true,
      isManualBlocked: false
    };
  }

  if (partner.parentPartnerId && isTeamMember) {
    return {
      status: "ativa" as const,
      daysLeft: 9999,
      expiryDate: new Date(Date.now() + 9999 * 24 * 60 * 60 * 1000),
      formattedExpiry: "Isento (Vendedor)",
      isTrial: false,
      isExempt: true,
      isManualBlocked: false
    };
  }

  // Se bloqueado explicitamente pela administração
  if (partner.statusManual === "bloqueado" || partner.status === "bloqueado") {
    return {
      status: "vencida" as const,
      daysLeft: 0,
      expiryDate: new Date(),
      formattedExpiry: "Bloqueado pelo ADM",
      isTrial: false,
      isExempt: false,
      isManualBlocked: true
    };
  }

  const hasPaid = !!partner.dataUltimoPagamento;
  const isManualActive = partner.statusManual === "ativo" || partner.status === "ativo";
  const baseDateStr = partner.dataUltimoPagamento || partner.dataCriacao;
  if (!baseDateStr) {
    return {
      status: "ativa" as const,
      daysLeft: 3,
      formattedExpiry: "-",
      isTrial: !isManualActive,
      isManualBlocked: false
    };
  }
  
  const baseDate = new Date(baseDateStr);
  const duration = partner.duracaoDias !== undefined ? partner.duracaoDias : (hasPaid || isManualActive ? 365 : 3);
  
  const expiryDate = new Date(baseDate.getTime() + duration * 24 * 60 * 60 * 1000);
  const today = new Date();
  
  // Compare midnight to midnight
  const todayReset = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const expiryReset = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());
  
  const diffTime = expiryReset.getTime() - todayReset.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  
  let status: "ativa" | "vencendo" | "vencida" = "ativa";
  // For standard 30 days we warn with 5 days left. For a 3 day trial, we warn when there is <= 1 day left or expired.
  const warningThreshold = duration <= 3 ? 1 : 5;
  if (diffDays <= 0) {
    if (isManualActive && !hasPaid) {
      status = "ativa";
    } else {
      status = "vencida";
    }
  } else if (diffDays <= warningThreshold) {
    status = "vencendo";
  }
  
  return {
    status,
    daysLeft: diffDays <= 0 && isManualActive && !hasPaid ? 365 : diffDays,
    expiryDate,
    formattedExpiry: expiryDate.toLocaleDateString("pt-BR"),
    isTrial: !hasPaid && !isManualActive,
    isManualBlocked: false
  };
};

import { 
  DEFAULT_SERVICES_CATALOG, 
  sanitizeAndSyncServicosList, 
  ServiceCatalogItem, 
  readPaymentLink, 
  isServiceWithoutUpfrontCost,
  isDemandAccountingService,
  cleanForFirestore,
  sanitizeServiceCatalogForFirestore,
  formatTemplateLabel,
  DEFAULT_MENSALIDADES,
  normalizeMensalidades,
  DEFAULT_ASSINATURA_PARCEIRO,
  normalizeAssinaturaParceiro,
  DEFAULT_CONTRATOS_ASSESSORIA,
  normalizeContratosAssessoria,
  type ContratosAssessoria,
  type PlanoAssessoriaKey,
  type AssinaturaParceiro,
  type MensalidadesAssessoria

} from "../utils/serviceUtils";
export { DEFAULT_SERVICES_CATALOG };
export type { ServiceCatalogItem };

export default function AdminDashboard({ onExit }: { onExit: () => void }) {
  // Segurança: a sessão administrativa vem SEMPRE do Firebase Auth.
  // Nada de sessionStorage nem de senha embutida no código.
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [checkingSession, setCheckingSession] = useState<boolean>(true);
  const [userRole, setUserRole] = useState<"admin" | "contador">("admin");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  const [loggingIn, setLoggingIn] = useState(false);

  // Aparência (somente visual): clara por padrão, tecnológica opcional.
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("prosfec_admin_theme");
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    return () => root.classList.remove("dark");
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("prosfec_admin_theme", next);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const [leads, setLeads] = useState<Lead[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [recargas, setRecargas] = useState<any[]>([]);
  const [comissoes, setComissoes] = useState<SolicitacaoComissao[]>([]);
  const [comissoesFilter, setComissoesFilter] = useState<"todas" | "pendente" | "pago" | "recusado">("todas");
  const [comissoesSearch, setComissoesSearch] = useState("");
  const [processingComissaoId, setProcessingComissaoId] = useState<string | null>(null);
  const [comissaoReceiptText, setComissaoReceiptText] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"leads" | "leads_energia" | "partners" | "announcements" | "recargas" | "comissoes" | "precos" | "servicos_contabilidade" | "usinas">("leads_energia");
  const catalogoUsinas = useCatalogoUsinas(isAuthenticated && (activeTab === "leads_energia" || activeTab === "usinas"));
  const nomesUsinas = catalogoUsinas.data?.usinas.filter(u => u.ativa).map(u => u.nome) || [];

  // ⚡ Leads Energia Solar (coleção leads_energia — esteira isolada do crédito)
  const [leadsEnergia, setLeadsEnergia] = useState<any[]>([]);
  const [configReguaFollowup, setConfigReguaFollowup] = useState<ConfigReguaFollowup>(configReguaFollowupInicial);
  const [agoraFollowup, setAgoraFollowup] = useState<Date>(() => new Date());
  const [energiaStatusFilter, setEnergiaStatusFilter] = useState<"todos" | "novo" | "atendimento" | "concluido" | "arquivado">("todos");
  const [energiaSubTab, setEnergiaSubTab] = useState<"kanban" | "ciclo" | "ranking">("kanban");
  const [energiaNotaDraft, setEnergiaNotaDraft] = useState<Record<string, string>>({});
  const [energiaNotaInterna, setEnergiaNotaInterna] = useState<Record<string, boolean>>({});
  const [energiaDocumentoPendencia, setEnergiaDocumentoPendencia] = useState<Record<string, string>>({});
  const [energiaAnexoDraft, setEnergiaAnexoDraft] = useState<Record<string, File | null>>({});
  const [energiaLinkDraft, setEnergiaLinkDraft] = useState<Record<string, string | undefined>>({});
  const [energiaSavingId, setEnergiaSavingId] = useState<string | null>(null);
  const [energiaLimparConfirmId, setEnergiaLimparConfirmId] = useState<string | null>(null);
  const [energiaParceiroFilter, setEnergiaParceiroFilter] = useState<string>("todos");
  const [energiaEstadoFilter, setEnergiaEstadoFilter] = useState<string>("todos");
  const [energiaBusca, setEnergiaBusca] = useState<string>("");
  const [energiaFechamentoLeadId, setEnergiaFechamentoLeadId] = useState<string | null>(null);
  const [simulacaoEnergiaLeadId, setSimulacaoEnergiaLeadId] = useState<string | null>(null);
  const [fichaEnergiaLeadId, setFichaEnergiaLeadId] = useState<string | null>(null);
  const [detalheEnergiaLeadId, setDetalheEnergiaLeadId] = useState<string | null>(null);
  const [migrandoEnergiaLeadId, setMigrandoEnergiaLeadId] = useState<string | null>(null);
  const [unificandoPerfisEnergia, setUnificandoPerfisEnergia] = useState(false);
  const [migrandoEnergiaSalvando, setMigrandoEnergiaSalvando] = useState(false);
  const [energiaFechamentoFatura, setEnergiaFechamentoFatura] = useState<string>("");
  const [energiaFechamentoComissao, setEnergiaFechamentoComissao] = useState<string>("");
  const [energiaFechamentoEmpresas, setEnergiaFechamentoEmpresas] = useState<string[]>([]);
  const [energiaFechamentoTarifa, setEnergiaFechamentoTarifa] = useState<string>("");
  const [energiaFechamentoDesconto, setEnergiaFechamentoDesconto] = useState<string>("");
  const [energiaFechamentoUsina, setEnergiaFechamentoUsina] = useState<string>("");
  const [energiaFechamentoBonus, setEnergiaFechamentoBonus] = useState<string>("");
  const [energiaFechamentoIndicador, setEnergiaFechamentoIndicador] = useState<{ id: string; nome: string } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showLeadPortalSenha, setShowLeadPortalSenha] = useState<Record<string, boolean>>({});
  const [copiedLeadPortalSenha, setCopiedLeadPortalSenha] = useState<Record<string, boolean>>({});
  const [customBasePrices, setCustomBasePrices] = useState<Record<string, number>>({});
  const [editPrices, setEditPrices] = useState<Record<string, number>>({});
  const [customServices, setCustomServices] = useState<ServiceCatalogItem[]>(DEFAULT_SERVICES_CATALOG);
  // Snapshot do catálogo como está salvo, usado para versionar as cláusulas contratuais
  const catalogSnapshotRef = useRef<ServiceCatalogItem[]>(DEFAULT_SERVICES_CATALOG);
  const [newServNome, setNewServNome] = useState("");
  const [newServValor, setNewServValor] = useState<number | "">("");
  const [newServLinkPagamento, setNewServLinkPagamento] = useState("");
  const [editMensalidades, setEditMensalidades] = useState<MensalidadesAssessoria>(DEFAULT_MENSALIDADES);
  const [editAssinaturaParceiro, setEditAssinaturaParceiro] = useState<AssinaturaParceiro>(DEFAULT_ASSINATURA_PARCEIRO);
  const [editContratosAssessoria, setEditContratosAssessoria] = useState<ContratosAssessoria>(DEFAULT_CONTRATOS_ASSESSORIA);
  const contratosAssessoriaSalvosRef = useRef<ContratosAssessoria>(DEFAULT_CONTRATOS_ASSESSORIA);


  const CREDIT_PRODUCTS = [
    { code: "REDEBE_DIAGNOSTICO_360", name: "Estruturação Financeira Corporativa + Diagnóstico 360", defaultPrice: 49.90 }
  ];

  useEffect(() => {
    setEditPrices(customBasePrices);
  }, [customBasePrices]);

  const [subFilter, setSubFilter] = useState<"todos" | "teste_ativo" | "cobranca_pendente" | "assinatura_ativa" | "assinatura_vencida">("todos");
  
  // Search and Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [porteFilter, setPorteFilter] = useState("todos");
  const [preparacaoFilter, setPreparacaoFilter] = useState("todos");
  const [etapaFilter, setEtapaFilter] = useState("todos");
  const [ratingFilter, setRatingFilter] = useState("todos");
  const [quickFilter, setQuickFilter] = useState<"todos" | "pendentes" | "novos" | "atendimento" | "concluidos">("todos");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [isPendingPanelCollapsed, setIsPendingPanelCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [leadsViewMode, setLeadsViewMode] = useState<"grid" | "list">("list");
  const [hideTeamMembers, setHideTeamMembers] = useState<boolean>(true);
  const [pendingReports, setPendingReports] = useState<{ byLead: Record<string, number>; byDoc: Record<string, number> }>({ byLead: {}, byDoc: {} });
  const [onlyPendingPdf, setOnlyPendingPdf] = useState(false);
  const [onlyRecentMoves, setOnlyRecentMoves] = useState(false);
  const [movimentacoesVistas, setMovimentacoesVistas] = useState<Record<string, string>>({});

  // Pagination
  const [leadsPage, setLeadsPage] = useState(1);
  const [partnersPage, setPartnersPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setLeadsPage(1);
  }, [searchTerm, statusFilter, porteFilter, preparacaoFilter, etapaFilter, ratingFilter, quickFilter]);

  useEffect(() => {
    setPartnersPage(1);
  }, [searchTerm, statusFilter, porteFilter]);

  // Selection for details
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [editingPendenciaDesc, setEditingPendenciaDesc] = useState("");
  const [editingPendenciasMsg, setEditingPendenciasMsg] = useState("");
  const [editingPendenciasStatus, setEditingPendenciasStatus] = useState<'pendente' | 'resolvida'>("pendente");
  const [savingPendencia, setSavingPendencia] = useState(false);

  // Lead Workspace Modal State
  const [workspaceLead, setWorkspaceLead] = useState<any | null>(null);

  // Passo 6 Sub-etapas & Servicos Recomendados State
  const [editingSubEtapasPasso6, setEditingSubEtapasPasso6] = useState<{ id: string; titulo: string; concluida: boolean }[]>([]);
  const [savingSubEtapas, setSavingSubEtapas] = useState(false);
  const [savingComissaoId, setSavingComissaoId] = useState<string | null>(null);
  const [savingRecusaId, setSavingRecusaId] = useState<string | null>(null);
  const [editingServicosRecomendados, setEditingServicosRecomendados] = useState<any[]>([]);
  const [savingServicos, setSavingServicos] = useState(false);

  const prevSelectedLeadIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (selectedLead) {
      setEditingPendenciaDesc(selectedLead.pendenciaDescricao || "");
      if (prevSelectedLeadIdRef.current !== selectedLead.id) {
        prevSelectedLeadIdRef.current = selectedLead.id;
        setEditingPendenciasMsg("");
      }
      const pStatus = selectedLead.pendencias?.status;
      setEditingPendenciasStatus(pStatus === "resolvida" && !selectedLead.pendente ? "resolvida" : "pendente");

      const rawServicos = selectedLead.servicosRecomendados || [];
      const currentServicos = sanitizeAndSyncServicosList(rawServicos, customServices);
      setEditingServicosRecomendados(currentServicos);

      // Verificação de Integridade: As sub-etapas do Passo 6 só são carregadas e exibidas se o lead estiver no Passo 6
      const isPasso6OrAbove = (selectedLead.etapa || 1) >= 6;

      if (isPasso6OrAbove) {
        if (selectedLead.subEtapasPasso6 && Array.isArray(selectedLead.subEtapasPasso6) && selectedLead.subEtapasPasso6.length > 0) {
          if (currentServicos.length > 0) {
            // Filtro de Integridade: Preserva apenas sub-etapas verificadas do Diagnóstico (Passo 3) ou criadas explicitamente
            const merged = currentServicos.map((s: any, idx: number) => {
              const existing = selectedLead.subEtapasPasso6.find((sub: any) => sub.id === s.id || sub.titulo === s.nome);
              return {
                id: s.id || existing?.id || `sub_${Date.now()}_${idx + 1}`,
                titulo: s.nome || s.servico || `Serviço ${idx + 1}`,
                concluida: existing ? existing.concluida : (s.status === "concluido" || s.concluida || false),
                preco: typeof s.valor === "number" ? s.valor : (parseFloat(s.valor) || 0),
                statusPagamento: existing?.statusPagamento || (s.pago || s.statusPagamento === "pago" ? "pago" : "pendente"),
                formaPagamento: existing?.formaPagamento || s.formaPagamento,
                dataPagamento: existing?.dataPagamento || s.dataPagamento
              };
            });
            const extraCustom = selectedLead.subEtapasPasso6.filter((sub: any) => 
              (sub.id?.startsWith("sub_custom_") || sub.id?.startsWith("sub_")) && 
              !currentServicos.some((s: any) => s.id === sub.id || s.nome === sub.titulo)
            );
            setEditingSubEtapasPasso6(withoutMensalidades([...merged, ...extraCustom]));
          } else {
            // Se não houver serviços diagnosticados no Passo 3, carrega apenas itens manuais válidos
            const onlyManual = withoutMensalidades(selectedLead.subEtapasPasso6).filter((sub: any) => sub.id?.startsWith("sub_custom_"));
            setEditingSubEtapasPasso6(onlyManual);
          }
        } else if (currentServicos.length > 0) {
          setEditingSubEtapasPasso6(currentServicos.map((s: any, idx: number) => ({
            id: s.id || `sub_${Date.now()}_${idx + 1}`,
            titulo: s.nome || s.servico || `Serviço ${idx + 1}`,
            concluida: s.status === "concluido" || s.concluida || false,
            preco: typeof s.valor === "number" ? s.valor : (parseFloat(s.valor) || 0),
            statusPagamento: s.pago || s.statusPagamento === "pago" ? "pago" : "pendente",
            formaPagamento: s.formaPagamento,
            dataPagamento: s.dataPagamento
          })));
        } else {
          setEditingSubEtapasPasso6([]);
        }
      } else {
        // Bloqueio de Integridade: Lead está nas etapas 1 a 5, não popula sub-etapas do Passo 6 prematuramente
        setEditingSubEtapasPasso6([]);
      }
    } else {
      setEditingPendenciaDesc("");
      setEditingPendenciasMsg("");
      setEditingPendenciasStatus("pendente");
      setEditingSubEtapasPasso6([]);
      setEditingServicosRecomendados([]);
    }
    // Sempre esconde as senhas ao alternar de lead por privacidade
    setShowGovbrSenha(false);
    setShowSerasaSenha(false);
    setShowCertificadoSenha(false);
  }, [selectedLead, customServices]);
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);

  // Ajuste manual de saldo do parceiro (correção de cobranças que falharam)
  const [balanceAdjustPartner, setBalanceAdjustPartner] = useState<Partner | null>(null);
  const [balanceAdjustValue, setBalanceAdjustValue] = useState<string>("");
  const [balanceAdjustReason, setBalanceAdjustReason] = useState<string>("Correção de falha de cobrança");
  const [isSavingBalance, setIsSavingBalance] = useState(false);

  const getPartnerBalance = (partner: Partner | null): number => {
    if (!partner) return 0;
    if (partner.saldoGeral !== undefined && partner.saldoGeral !== null) return Number(partner.saldoGeral) || 0;
    if (partner.saldoConsultas !== undefined && partner.saldoConsultas !== null) return Number(partner.saldoConsultas) || 0;
    return 0;
  };

  const openBalanceAdjust = (partner: Partner) => {
    setBalanceAdjustPartner(partner);
    setBalanceAdjustValue(getPartnerBalance(partner).toFixed(2));
    setBalanceAdjustReason("Correção de falha de cobrança");
  };
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedPartnerId, setCopiedPartnerId] = useState<string | null>(null);
  const [copiedGovbr, setCopiedGovbr] = useState(false);
  const [copiedSerasa, setCopiedSerasa] = useState(false);
  const [copiedCertificado, setCopiedCertificado] = useState(false);

  // Estados de controle de exibição de senhas (máscara)
  const [showGovbrSenha, setShowGovbrSenha] = useState(false);
  const [showSerasaSenha, setShowSerasaSenha] = useState(false);
  const [showCertificadoSenha, setShowCertificadoSenha] = useState(false);

  // Estado para Direcionamento de Lead para Parceiro Master
  const [assigningLead, setAssigningLead] = useState<Lead | null>(null);
  const [selectedMasterPartnerId, setSelectedMasterPartnerId] = useState<string>("");
  const [isAssigningMaster, setIsAssigningMaster] = useState(false);

  useEffect(() => {
    if (assigningLead) {
      setSelectedMasterPartnerId(assigningLead.parceiroId || "");
    } else {
      setSelectedMasterPartnerId("");
    }
  }, [assigningLead]);

  const isMasterPartner = (p: Partner) => {
    if (!p.plano) return false;
    const pName = p.plano.toUpperCase();
    return pName.includes("FRANQUIA") || pName.includes("DIGITAL") || pName.includes("MASTER") || pName === "PLATINUM";
  };

  const isParceiroDireto = (p: Partner) => {
    const plano = String(p.plano || "").toUpperCase();
    if (p.parentPartnerId) return false;
    if (p.isTeamMember === true) return false;
    if (plano.includes("CONSULTOR") || plano.includes("EQUIPE")) return false;
    return true;
  };

  const parceirosDiretos = partners
    .filter(isParceiroDireto)
    .slice()
    .sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || "")));

  const handleConfirmAssignMaster = async () => {
    if (!assigningLead) return;
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para vincular parceiros.");
      return;
    }
    if (!selectedMasterPartnerId) {
      alert("Por favor, selecione um Parceiro.");
      return;
    }

    const masterPartner = partners.find(p => p.id === selectedMasterPartnerId);
    if (!masterPartner) {
      alert("Parceiro selecionado não foi encontrado.");
      return;
    }

    try {
      setIsAssigningMaster(true);
      const leadRef = doc(db, "leads", assigningLead.id);
      await updateDoc(leadRef, {
        parceiroId: masterPartner.id,
        parceiroNome: masterPartner.nome
      });

      // Update local state
      setLeads(prev => prev.map(l => l.id === assigningLead.id ? {
        ...l,
        parceiroId: masterPartner.id,
        parceiroNome: masterPartner.nome
      } : l));

      if (selectedLead?.id === assigningLead.id) {
        setSelectedLead(prev => prev ? {
          ...prev,
          parceiroId: masterPartner.id,
          parceiroNome: masterPartner.nome
        } : null);
      }

      // Notify partner
      try {
        await createNotification(
          masterPartner.id,
          "parceiro",
          "Novo Lead Direcionado",
          `O Administrador direcionou o lead "${assigningLead.razaoSocial || assigningLead.nome}" para a sua carteira de atendimento!`,
          "info"
        );
      } catch (notifErr) {
        console.warn("Não foi possível gerar notificação:", notifErr);
      }

      alert(`Lead "${assigningLead.razaoSocial || assigningLead.nome}" direcionado com sucesso para o Parceiro ${masterPartner.nome}!`);
      setAssigningLead(null);
    } catch (err: any) {
      console.error("Erro ao vincular lead:", err);
      alert("Erro ao vincular lead ao Parceiro: " + (err?.message || String(err)));
    } finally {
      setIsAssigningMaster(false);
    }
  };

  // Announcement States & Handlers
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  const [annTitulo, setAnnTitulo] = useState("");
  const [annMensagem, setAnnMensagem] = useState("");
  const [annImagemUrl, setAnnImagemUrl] = useState("");
  const [annLinkUrl, setAnnLinkUrl] = useState("");
  const [annLinkTexto, setAnnLinkTexto] = useState("");
  const [annPublicoAlvo, setAnnPublicoAlvo] = useState<"todos" | "executive" | "franquia" | "agent">("todos");
  const [annAtivo, setAnnAtivo] = useState(true);

  const handleOpenNewAnnouncement = () => {
    setEditingAnnouncement(null);
    setAnnTitulo("");
    setAnnMensagem("");
    setAnnImagemUrl("");
    setAnnLinkUrl("");
    setAnnLinkTexto("");
    setAnnPublicoAlvo("todos");
    setAnnAtivo(true);
    setShowAnnouncementModal(true);
  };

  const handleOpenEditAnnouncement = (ann: Announcement) => {
    setEditingAnnouncement(ann);
    setAnnTitulo(ann.titulo);
    setAnnMensagem(ann.mensagem);
    setAnnImagemUrl(ann.imagemUrl || "");
    setAnnLinkUrl(ann.linkUrl || "");
    setAnnLinkTexto(ann.linkTexto || "");
    setAnnPublicoAlvo(ann.publicoAlvo);
    setAnnAtivo(ann.ativo);
    setShowAnnouncementModal(true);
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitulo.trim() || !annMensagem.trim()) {
      alert("Por favor, preencha o título e a mensagem.");
      return;
    }

    setSavingAnnouncement(true);
    try {
      const annData = {
        titulo: annTitulo.trim(),
        mensagem: annMensagem.trim(),
        imagemUrl: annImagemUrl.trim() || null,
        linkUrl: annLinkUrl.trim() || null,
        linkTexto: annLinkTexto.trim() || null,
        publicoAlvo: annPublicoAlvo,
        ativo: annAtivo,
        dataCriacao: editingAnnouncement ? editingAnnouncement.dataCriacao : new Date().toISOString()
      };

      if (editingAnnouncement) {
        const docRef = doc(db, "comunicados", editingAnnouncement.id);
        await updateDoc(docRef, annData);
      } else {
        await addDoc(collection(db, "comunicados"), annData);
      }

      await fetchData();
      setShowAnnouncementModal(false);
    } catch (err) {
      console.error("Error saving announcement:", err);
      alert("Erro ao salvar comunicado no Firestore.");
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const handleToggleAnnouncementActive = async (ann: Announcement) => {
    try {
      const docRef = doc(db, "comunicados", ann.id);
      await updateDoc(docRef, { ativo: !ann.ativo });
      await fetchData();
    } catch (err) {
      console.error("Error toggling announcement status:", err);
      alert("Erro ao alterar status do comunicado.");
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para excluir comunicados.");
      return;
    }

    if (!confirm("Tem certeza que deseja excluir permanentemente este comunicado?")) {
      return;
    }

    try {
      const docRef = doc(db, "comunicados", id);
      await deleteDoc(docRef);
      await fetchData();
    } catch (err) {
      console.error("Error deleting announcement:", err);
      alert("Erro ao excluir comunicado.");
    }
  };

  const syncAllExistingLeadsWithCatalog = async (activeCatalog: ServiceCatalogItem[]): Promise<number> => {
    try {
      const leadsSnap = await getDocs(collection(db, "leads"));
      const batchPromises: Promise<any>[] = [];
      let updatedCount = 0;

      for (const d of leadsSnap.docs) {
        const leadData = d.data();
        let changed = false;
        const updates: any = {};

        if (Array.isArray(leadData.servicosRecomendados) && leadData.servicosRecomendados.length > 0) {
          const synced = sanitizeAndSyncServicosList(leadData.servicosRecomendados, activeCatalog);
          updates.servicosRecomendados = synced;
          changed = true;
        }

        if (Array.isArray(leadData.subEtapasPasso6) && leadData.subEtapasPasso6.length > 0) {
          const synced = sanitizeAndSyncServicosList(leadData.subEtapasPasso6, activeCatalog);
          updates.subEtapasPasso6 = synced;
          changed = true;
        }

        if (changed) {
          const rawForMultilevel = updates.subEtapasPasso6 || updates.servicosRecomendados;
          const commPayload = buildLeadMultilevelFirestorePayload(
            { ...leadData, ...updates, id: d.id },
            partners,
            null,
            rawForMultilevel
          );
          updates.subEtapasPasso6 = commPayload.subEtapasPasso6;
          updates.comissaoMultinivel = commPayload.comissaoMultinivel;

          batchPromises.push(updateDoc(d.ref, cleanForFirestore(updates)));
          updatedCount++;
        }
      }

      if (batchPromises.length > 0) {
        await Promise.all(batchPromises);
      }
      return updatedCount;
    } catch (e) {
      console.error("Error batch updating existing leads:", e);
      return 0;
    }
  };

  const handleSyncAllLeadsManual = async () => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para alterar preços.");
      return;
    }
    if (!confirm("Deseja sincronizar os preços do catálogo atual em todos os leads cadastrados no painel? Os valores dos serviços e as comissões multinível serão recalculados.")) {
      return;
    }
    try {
      setLoading(true);
      const sanitizedServices = sanitizeServiceCatalogForFirestore(customServices, catalogSnapshotRef.current);
      const count = await syncAllExistingLeadsWithCatalog(sanitizedServices);
      alert(`Sincronização concluída com sucesso! ${count} lead(s) foram atualizados com a tabela de preços vigente.`);
      await fetchData();
    } catch (err) {
      console.error("Erro na sincronização manual de leads:", err);
      alert("Erro ao sincronizar leads: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const handleSavePrices = async () => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para alterar preços das consultas.");
      return;
    }

    try {
      setLoading(true);
      const configRef = doc(db, "configuracoes", "precos_consultas");

      const sanitizedServices = sanitizeServiceCatalogForFirestore(customServices, catalogSnapshotRef.current);
      catalogSnapshotRef.current = sanitizedServices as ServiceCatalogItem[];
      const sanitizedPrices: Record<string, number> = {};
      if (editPrices && typeof editPrices === "object") {
        for (const [k, v] of Object.entries(editPrices)) {
          if (v !== undefined && v !== null && !isNaN(Number(v))) {
            sanitizedPrices[k] = Number(v);
          }
        }
      }

      const sanitizedMensalidades = normalizeMensalidades(editMensalidades);
      const sanitizedAssinaturaParceiro = normalizeAssinaturaParceiro(editAssinaturaParceiro);

      // Contratos de assessoria: incrementa a versão apenas dos planos cujo texto mudou
      const normalizedContratos = normalizeContratosAssessoria(editContratosAssessoria);
      const salvos = contratosAssessoriaSalvosRef.current;
      const sanitizedContratos = (["essential", "growth", "corporate"] as PlanoAssessoriaKey[]).reduce(
        (acc, key) => {
          const antigo = salvos[key] || { texto: "", versao: 0 };
          const novoTexto = normalizedContratos[key].texto;
          acc[key] =
            novoTexto === antigo.texto
              ? { texto: antigo.texto, versao: antigo.versao }
              : { texto: novoTexto, versao: (antigo.versao || 0) + 1 };
          return acc;
        },
        {} as ContratosAssessoria
      );

      const payload = cleanForFirestore({
        precos: sanitizedPrices,
        servicos: sanitizedServices,
        mensalidades: sanitizedMensalidades,
        assinaturaParceiro: sanitizedAssinaturaParceiro,
        contratosAssessoria: sanitizedContratos,
        updatedAt: new Date().toISOString()
      });


      await setDoc(configRef, payload, { merge: true });

      // Synchronize all existing leads in the database with updated catalog prices & commissions
      const updatedLeadsCount = await syncAllExistingLeadsWithCatalog(sanitizedServices);

      setCustomBasePrices(sanitizedPrices);
      setCustomServices(sanitizedServices);
      setEditMensalidades(sanitizedMensalidades);
      setEditAssinaturaParceiro(sanitizedAssinaturaParceiro);
      setEditContratosAssessoria(sanitizedContratos);
      contratosAssessoriaSalvosRef.current = sanitizedContratos;

      alert(`Tabela de preços de consultas e catálogo de serviços atualizada com sucesso!${updatedLeadsCount > 0 ? `\n\n${updatedLeadsCount} lead(s) cadastrados no painel tiveram seus serviços e comissões atualizados automaticamente.` : ''}`);
      await fetchData();
    } catch (err) {
      console.error("Error saving prices:", err);
      alert("Erro ao salvar preços no Firestore: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const handleResetToDefaults = async () => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para alterar preços.");
      return;
    }

    if (!confirm("Tem certeza que deseja restaurar os preços e serviços para a tabela padrão? Isso também atualizará os serviços nos leads cadastrados.")) {
      return;
    }

    try {
      setLoading(true);
      const configRef = doc(db, "configuracoes", "precos_consultas");
      const defaultSanitized = sanitizeServiceCatalogForFirestore(DEFAULT_SERVICES_CATALOG);

      const payload = cleanForFirestore({
        precos: {},
        servicos: defaultSanitized,
        mensalidades: DEFAULT_MENSALIDADES,
        assinaturaParceiro: DEFAULT_ASSINATURA_PARCEIRO,
        contratosAssessoria: DEFAULT_CONTRATOS_ASSESSORIA,

        updatedAt: new Date().toISOString()
      });

      await setDoc(configRef, payload, { merge: true });

      // Synchronize all existing leads in the database with default catalog prices & commissions
      const updatedLeadsCount = await syncAllExistingLeadsWithCatalog(defaultSanitized);

      setCustomBasePrices({});
      setEditPrices({});
      setCustomServices(defaultSanitized);
      setEditMensalidades(DEFAULT_MENSALIDADES);
      setEditAssinaturaParceiro(DEFAULT_ASSINATURA_PARCEIRO);
      setEditContratosAssessoria(DEFAULT_CONTRATOS_ASSESSORIA);
      contratosAssessoriaSalvosRef.current = DEFAULT_CONTRATOS_ASSESSORIA;

      alert(`Preços e catálogo de serviços restaurados para o padrão!${updatedLeadsCount > 0 ? `\n\n${updatedLeadsCount} lead(s) sincronizados com o padrão.` : ''}`);
      await fetchData();
    } catch (err) {
      console.error("Error resetting prices:", err);
      alert("Erro ao restaurar preços padrão: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomService = () => {
    if (!newServNome.trim()) {
      alert("Por favor, digite o nome do novo serviço.");
      return;
    }
    const val = typeof newServValor === "number" ? newServValor : 0;
    const newServ: ServiceCatalogItem = {
      id: `serv_custom_${Date.now()}`,
      nome: newServNome.trim(),
      valor: val,
      descricao: "",
      ...(newServLinkPagamento.trim() ? { linkPagamento: newServLinkPagamento.trim() } : {})
    };
    setCustomServices(prev => [...prev, newServ]);
    setNewServNome("");
    setNewServValor("");
    setNewServLinkPagamento("");
  };

  const handleRemoveCustomService = (id: string) => {
    setCustomServices(prev => prev.filter(s => s.id !== id));
  };

  const handleApproveRefill = async (refill: any) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para liberar recargas.");
      return;
    }

    const isConsulta = refill.tipo === "consultas";
    const confirmMsg = isConsulta
      ? `Deseja aprovar e liberar R$ ${refill.valor.toFixed(2).replace(".", ",")} de saldo geral (Consultas & Contabilidade) para o parceiro ${refill.partnerNome}?`
      : `Deseja aprovar e liberar ${refill.buscas} buscas para o parceiro ${refill.partnerNome}?`;

    if (!confirm(confirmMsg)) {
      return;
    }

    try {
      // 1. Update refill status
      const refillRef = doc(db, "recargas", refill.id);
      await updateDoc(refillRef, {
        status: "aprovada",
        dataAprovacao: new Date().toISOString()
      });

      // 2. Update partner balance/credits
      const partnerRef = doc(db, "parceiros", refill.partnerId);
      const partner = partners.find(p => p.id === refill.partnerId);

      if (isConsulta) {
        const currentBalance = partner?.saldoGeral !== undefined ? Number(partner.saldoGeral) : (partner?.saldoConsultas !== undefined ? Number(partner.saldoConsultas) : 0.00);
        const newBalance = Number((currentBalance + refill.valor).toFixed(2));
        await updateDoc(partnerRef, {
          saldoGeral: newBalance,
          saldoConsultas: newBalance
        });
        
        // Notify the partner through the notifications system
        try {
          await addDoc(collection(db, "notificacoes"), {
            recipientId: refill.partnerId,
            recipientType: "parceiro",
            titulo: "Saldo Geral Liberado",
            mensagem: `Sua recarga de R$ ${refill.valor.toFixed(2).replace(".", ",")} de saldo geral foi aprovada e já está disponível para Consultas de Crédito e Serviços de Contabilidade!`,
            tipo: "success",
            lida: false,
            dataCriacao: new Date().toISOString()
          });
        } catch (notifErr) {
          console.error("Erro ao criar notificação de recarga aprovada:", notifErr);
        }

        alert(`Recarga de R$ ${refill.valor.toFixed(2).replace(".", ",")} de saldo geral liberada com sucesso para ${refill.partnerNome}!`);
      } else {
        const currentCredits = partner?.cacaLeadsCredits || 0;
        const newCredits = currentCredits + refill.buscas;
        await updateDoc(partnerRef, {
          cacaLeadsCredits: newCredits
        });
        alert(`Recarga de ${refill.buscas} buscas liberada com sucesso para ${refill.partnerNome}!`);
      }

      await fetchData();
    } catch (err) {
      console.error("Erro ao aprovar recarga:", err);
      alert("Erro ao aprovar recarga: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleAdjustPartnerBalance = async () => {
    if (!balanceAdjustPartner) return;

    if (userRole === "contador") {
      toast.error("Acesso restrito: contadores não podem ajustar saldo.");
      return;
    }

    const raw = String(balanceAdjustValue).replace(",", ".").trim();
    const novoSaldo = Number(raw);

    if (raw === "" || !Number.isFinite(novoSaldo) || novoSaldo < 0) {
      toast.error("Informe um novo saldo válido (0 ou maior).");
      return;
    }

    const partner = balanceAdjustPartner;
    const saldoAnterior = getPartnerBalance(partner);
    const saldoNovo = Number(novoSaldo.toFixed(2));
    const diferenca = Number((saldoNovo - saldoAnterior).toFixed(2));
    const motivo = balanceAdjustReason.trim() || "Ajuste manual de saldo pelo Admin";

    const fmt = (v: number) => `R$ ${Math.abs(v).toFixed(2).replace(".", ",")}`;
    const confirmMsg =
      `Confirmar ajuste manual de saldo de ${partner.nome}?\n\n` +
      `Saldo atual: ${fmt(saldoAnterior)}\n` +
      `Novo saldo: ${fmt(saldoNovo)}\n` +
      `Diferença: ${diferenca < 0 ? "-" : "+"}${fmt(diferenca)}\n\n` +
      `Motivo: ${motivo}`;

    if (!confirm(confirmMsg)) return;

    setIsSavingBalance(true);
    try {
      const agora = new Date().toISOString();
      const adminEmail = auth.currentUser?.email || "admin";

      await updateDoc(doc(db, "parceiros", partner.id), {
        saldoGeral: saldoNovo,
        saldoConsultas: saldoNovo,
        saldoAjustadoEm: agora,
        saldoAjustadoPor: adminEmail
      });

      // Registro de auditoria no extrato financeiro
      try {
        await addDoc(collection(db, "recargas"), {
          partnerId: partner.id,
          partnerNome: partner.nome || "",
          partnerEmail: partner.email || "",
          tipo: "ajuste_manual",
          saldoAnterior,
          saldoNovo,
          valor: diferenca,
          motivo,
          status: "aprovado",
          dataSolicitacao: agora,
          dataAprovacao: agora,
          ajustadoPor: adminEmail
        });
      } catch (auditErr) {
        console.error("Erro ao registrar auditoria do ajuste de saldo:", auditErr);
      }

      // Notifica o parceiro
      try {
        await createNotification(
          partner.id,
          "parceiro",
          "Ajuste de Saldo Realizado",
          `Seu saldo geral foi ajustado pela equipe PROSFEC para ${fmt(saldoNovo)}. Motivo: ${motivo}.`,
          diferenca < 0 ? "warning" : "info"
        );
      } catch (notifErr) {
        console.error("Erro ao notificar parceiro sobre ajuste de saldo:", notifErr);
      }

      // Atualiza estado local sem recarregar a página
      setPartners(prev => prev.map(p =>
        p.id === partner.id
          ? { ...p, saldoGeral: saldoNovo, saldoConsultas: saldoNovo, saldoAjustadoEm: agora, saldoAjustadoPor: adminEmail }
          : p
      ));
      setSelectedPartner(prev =>
        prev && prev.id === partner.id
          ? { ...prev, saldoGeral: saldoNovo, saldoConsultas: saldoNovo, saldoAjustadoEm: agora, saldoAjustadoPor: adminEmail }
          : prev
      );

      toast.success(`Saldo de ${partner.nome} ajustado para ${fmt(saldoNovo)}.`);
      setBalanceAdjustPartner(null);
    } catch (err) {
      console.error("Erro ao ajustar saldo do parceiro:", err);
      toast.error("Erro ao ajustar saldo: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSavingBalance(false);
    }
  };

  // Alteração do nível de acesso (plano) do parceiro pelo ADM
  const handleUpdatePartnerPlan = async (partner: Partner, novoPlano: string) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para alterar o nível de acesso do parceiro.");
      return;
    }
    const planoAtual = partner.plano || "";
    if (!novoPlano || novoPlano === planoAtual) return;

    const confirmar = window.confirm(
      `Alterar o nível de acesso de "${partner.nome}"?\n\nNível atual: ${getPlanName(planoAtual)}\nNovo nível: ${getPlanName(novoPlano)}`
    );
    if (!confirmar) return;

    try {
      const agora = new Date().toISOString();
      const adminEmail = auth.currentUser?.email || "admin";
      await updateDoc(doc(db, "parceiros", partner.id), {
        plano: novoPlano,
        planoAlteradoEm: agora,
        planoAlteradoPor: adminEmail
      });

      setPartners(prev => prev.map(p =>
        p.id === partner.id ? { ...p, plano: novoPlano } : p
      ));
      setSelectedPartner(prev =>
        prev && prev.id === partner.id ? { ...prev, plano: novoPlano } : prev
      );

      try {
        await createNotification(
          partner.id,
          "parceiro",
          "Nível de Acesso Atualizado",
          `Seu nível de acesso PROSFEC foi atualizado para: ${getPlanName(novoPlano)}.`,
          "info"
        );
      } catch (notifErr) {
        console.error("Erro ao notificar parceiro sobre alteração de nível:", notifErr);
      }

      toast.success(`Nível de ${partner.nome} alterado para ${getPlanName(novoPlano)}.`);
    } catch (err) {
      console.error("Erro ao alterar nível do parceiro:", err);
      toast.error("Erro ao alterar nível: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  // Atualiza só o nome do perfil dos cadastros antigos de energia para "Parceiro Comercial".
  // Leads, comissões, rede, datas e aceites de contrato não são tocados.
  const handleUnificarPerfisEnergia = async () => {
    if (userRole !== "admin" || unificandoPerfisEnergia) return;
    setUnificandoPerfisEnergia(true);
    try {
      const snap = await getDocs(query(collection(db, "parceiros"), where("plano", "in", [...PLANOS_ENERGIA_LEGADOS])));
      const antigos = new Map<string, string>();
      snap.docs.forEach(d => antigos.set(d.id, String(d.data()["plano"] || "")));
      partners.forEach(p => { if (montarAtualizacaoPerfilEnergia(p.plano || "", "", "")) antigos.set(p.id, p.plano || ""); });
      if (antigos.size === 0) {
        toast.success("Todos os cadastros de energia já estão como Parceiro Comercial.");
        return;
      }
      if (!window.confirm(`${antigos.size} cadastro(s) ainda estão com o nome antigo (Assessor de Energia ou Representante Comercial).\n\nAtualizar todos para "Parceiro Comercial"? Leads, comissões, rede e contratos aceitos não são alterados.`)) return;
      const agora = new Date().toISOString();
      const autor = auth.currentUser?.email || "admin";
      const itens = [...antigos.entries()];
      const atualizados = new Map<string, string>();
      for (let i = 0; i < itens.length; i += 400) {
        const batch = writeBatch(db);
        const lote = itens.slice(i, i + 400);
        lote.forEach(([id, planoAtual]) => {
          const dados = montarAtualizacaoPerfilEnergia(planoAtual, agora, autor);
          if (dados) batch.update(doc(db, "parceiros", id), { ...dados });
        });
        await batch.commit();
        lote.forEach(([id]) => atualizados.set(id, PLANO_PARCEIRO_COMERCIAL));
      }
      setPartners(prev => prev.map(p => atualizados.has(p.id) ? { ...p, plano: PLANO_PARCEIRO_COMERCIAL } : p));
      setSelectedPartner(prev => prev && atualizados.has(prev.id) ? { ...prev, plano: PLANO_PARCEIRO_COMERCIAL } : prev);
      toast.success(`${atualizados.size} cadastro(s) atualizados para Parceiro Comercial.`);
    } catch (err) {
      console.error("Erro ao atualizar perfis antigos de energia:", err);
      toast.error("Não foi possível atualizar todos os cadastros. Tente novamente; os já atualizados não são alterados de novo.");
    } finally {
      setUnificandoPerfisEnergia(false);
    }
  };

  const handleCancelRefill = async (id: string) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para recusar recargas.");
      return;
    }

    if (!confirm("Deseja recusar esta solicitação de recarga?")) {
      return;
    }

    try {
      const refillRef = doc(db, "recargas", id);
      await updateDoc(refillRef, {
        status: "cancelada",
        dataAprovacao: new Date().toISOString()
      });
      alert("Solicitação de recarga recusada com sucesso.");
      await fetchData();
    } catch (err) {
      console.error("Erro ao cancelar recarga:", err);
      alert("Erro ao recusar recarga: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const energiaIdsDoSaque = async (sol: SolicitacaoComissao): Promise<string[]> => {
    const ids = (sol as any).detalhes?.leadIds;
    if (Array.isArray(ids) && ids.length) return ids;
    if (!sol.dataSolicitacao) throw new Error("Saque solar sem contratos vinculados. Confira o histórico antes de pagar.");
    const campoSolicitacao = CAMPOS_COMISSAO[tipoDaOrigem((sol as any).origem) || "vendas"].solicitadaEm;
    const snap = await getDocs(query(collection(db, "leads_energia"), where(campoSolicitacao, "==", sol.dataSolicitacao)));
    if (snap.empty) throw new Error("Nenhum contrato encontrado para este saque. Confira o histórico antes de pagar.");
    return snap.docs.map(d => d.id);
  };

  const liquidarSaqueEnergia = async (sol: SolicitacaoComissao, desfecho: "pago" | "recusado", comprovante?: string) => {
    const ids = await energiaIdsDoSaque(sol);
    if (new Set(ids).size !== ids.length) throw new Error("Saque com contratos repetidos. Confira antes de continuar.");
    const origemSaque = (sol as any).origem;
    const tipo = tipoDaOrigem(origemSaque);
    if (!tipo) throw new Error("Origem do saque não reconhecida. Atualize o painel.");
    const c = CAMPOS_COMISSAO[tipo];
    const now = new Date().toISOString();
    await runTransaction(db, async tx => {
      const saqueRef = doc(db, "solicitacoes_comissao", sol.id);
      const saqueSnap = await tx.get(saqueRef);
      if (!saqueSnap.exists() || saqueSnap.data().status !== "pendente" || saqueSnap.data().origem !== origemSaque) throw new Error("Este saque já foi processado. Atualize o painel.");
      const idsAtuais = saqueSnap.data().detalhes?.leadIds;
      if (Array.isArray(idsAtuais) && JSON.stringify(idsAtuais) !== JSON.stringify(ids)) throw new Error("Os contratos vinculados ao saque mudaram. Atualize o painel.");
      const leadSnaps = await Promise.all(ids.map(id => tx.get(doc(db, "leads_energia", id))));
      const total = leadSnaps.reduce((sum, snap) => {
        const lead = snap.data();
        if (!lead || lead[c.dono] !== sol.partnerId || lead.status !== "concluido" || lead[c.status] !== "solicitada" || lead[c.solicitadaEm] !== saqueSnap.data()?.dataSolicitacao || cicloDoLead(lead) !== (saqueSnap.data().cicloPagamento || "mensal_25")) {
          throw new Error("Os contratos deste saque mudaram. Confira os valores antes de continuar.");
        }
        return sum + Math.round(Number(lead[c.valor] || 0) * 100);
      }, 0);
      if (total !== Math.round(Number(saqueSnap.data().valor) * 100)) throw new Error("O valor do saque não corresponde aos contratos. Confira antes de pagar.");
      tx.update(saqueRef, desfecho === "pago"
        ? { status: "pago", dataPagamento: now, comprovante: comprovante || "Comprovante Pix processado via Administração PROSFEC" }
        : { status: "recusado", observacoes: comprovante || "Solicitação recusada pela administração", dataAtualizacao: now });
      for (const snap of leadSnaps) {
        tx.update(snap.ref, desfecho === "pago"
          ? { [c.status]: "paga", [c.pagaEm]: now }
          : { [c.status]: "acumulada", [c.solicitadaEm]: null });
      }
    });
  };

  const handlePayCommission = async (solicitacao: SolicitacaoComissao) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para liquidar comissões.");
      return;
    }

    const valorFormatado = formatCurrencyBRL(solicitacao.valor);
    if (!confirm(`Confirmar que o pagamento manual de ${valorFormatado} foi realizado via PIX para o parceiro ${solicitacao.partnerNome}?\nChave PIX: ${solicitacao.chavePix}`)) {
      return;
    }

    setProcessingComissaoId(solicitacao.id);
    try {
      const docRef = doc(db, "solicitacoes_comissao", solicitacao.id);
      const comprovanteText = comissaoReceiptText[solicitacao.id]?.trim() || "Comprovante Pix processado via Administração PROSFEC";
      const now = new Date().toISOString();

      if (tipoDaOrigem((solicitacao as any).origem)) {
        await liquidarSaqueEnergia(solicitacao, "pago", comprovanteText);
      } else {
        await updateDoc(docRef, {
          status: "pago",
          dataPagamento: now,
          comprovante: comprovanteText
        });
      }

      // Notify partner
      if (solicitacao.partnerId) {
        try {
          await addDoc(collection(db, "notificacoes"), {
            recipientId: solicitacao.partnerId,
            recipientType: "parceiro",
            titulo: "💰 Comissão Paga com Sucesso!",
            mensagem: `O seu repasse de comissão no valor de ${valorFormatado} foi pago com sucesso na chave PIX: ${solicitacao.chavePix}.`,
            tipo: "success",
            lida: false,
            dataCriacao: now
          });
        } catch (notifErr) {
          console.warn("Erro ao criar notificação de comissão paga:", notifErr);
        }
      }

      alert(`Pagamento de ${valorFormatado} registrado como PAGO com sucesso para ${solicitacao.partnerNome}!`);
      await fetchData();
    } catch (err) {
      console.error("Erro ao marcar comissão como paga:", err);
      alert("Erro ao processar o pagamento: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setProcessingComissaoId(null);
    }
  };

  const handleRejectCommission = async (id: string, partnerNome: string) => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para recusar comissões.");
      return;
    }

    const motivo = prompt(`Informe o motivo da recusa da solicitação de ${partnerNome}:`, "Dados bancários/Pix incorretos ou inconsistência de liquidação");
    if (motivo === null) return;

    setProcessingComissaoId(id);
    try {
      const docRef = doc(db, "solicitacoes_comissao", id);
      const solRef = (comissoes || []).find((s: any) => s.id === id);
      if (solRef && tipoDaOrigem((solRef as any).origem)) {
        await liquidarSaqueEnergia(solRef, "recusado", motivo.trim());
      } else {
        await updateDoc(docRef, {
          status: "recusado",
          observacoes: motivo.trim() || "Solicitação recusada pela administração",
          dataAtualizacao: new Date().toISOString()
        });
      }


      alert("Solicitação de comissão recusada.");
      await fetchData();
    } catch (err) {
      console.error("Erro ao recusar comissão:", err);
      alert("Erro ao recusar solicitação: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setProcessingComissaoId(null);
    }
  };

  const handleApplyPreset = (preset: {
    titulo: string;
    mensagem: string;
    imagemUrl: string;
    linkUrl: string;
    linkTexto: string;
    publicoAlvo: "todos" | "executive" | "franquia" | "agent";
  }) => {
    setAnnTitulo(preset.titulo);
    setAnnMensagem(preset.mensagem);
    setAnnImagemUrl(preset.imagemUrl);
    setAnnLinkUrl(preset.linkUrl);
    setAnnLinkTexto(preset.linkTexto);
    setAnnPublicoAlvo(preset.publicoAlvo);
  };

  const ANNOUNCEMENT_PRESETS = [
    {
      titulo: "Campanha Promocional Pronampe 2026",
      mensagem: "Olá parceiro! Lançamos uma nova campanha de indicação de leads com comissão turbinada para este mês. Indique empresas e receba seus honorários em tempo recorde!",
      imagemUrl: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80",
      linkUrl: "https://t.me/prosfec_parceiros",
      linkTexto: "Acessar Grupo Telegram",
      publicoAlvo: "todos" as const,
    },
    {
      titulo: "Nova Linha de Crédito para Microempresas",
      mensagem: "Atualizamos o simulador com novas taxas reduzidas para microempresas (ME) com faturamento até R$ 360 mil. Aproveite para reengajar seus contatos antigos!",
      imagemUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80",
      linkUrl: "",
      linkTexto: "",
      publicoAlvo: "todos" as const,
    },
    {
      titulo: "Material de Apoio e Treinamento PROSFEC",
      mensagem: "Disponibilizamos novos criativos para você postar no seu Instagram e WhatsApp. Acesse o drive oficial do parceiro clicando no botão abaixo.",
      imagemUrl: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80",
      linkUrl: "https://drive.google.com",
      linkTexto: "Acessar Drive de Materiais",
      publicoAlvo: "todos" as const,
    }
  ];

  const handleCopyPartnerLink = (partnerId: string) => {
    const link = `${getAppDomain()}?ref=${partnerId}`;
    navigator.clipboard.writeText(link);
    setCopiedPartnerId(partnerId);
    setTimeout(() => setCopiedPartnerId(null), 2000);
  };

  // Stats
  const [stats, setStats] = useState({
    totalLeads: 0,
    totalPartners: 0,
    totalCreditSimulated: 0,
    avgFaturamento: 0,
  });

  // Consultas executadas que ainda estão sem o relatório PDF anexado pela equipe
  const buildPendingReports = (docs: any[]) => {
    const byLead: Record<string, number> = {};
    const byDoc: Record<string, number> = {};
    docs.forEach((d) => {
      const data: any = d.data() || {};
      if (d.id.startsWith("ia_diagnostico_")) return;
      if (!data.resultado) return;
      if (data.relatorioPdfUrl) return;
      if (data.leadId) {
        byLead[data.leadId] = (byLead[data.leadId] || 0) + 1;
      } else if (data.documento) {
        const doc = String(data.documento).replace(/\D/g, "");
        if (doc) byDoc[doc] = (byDoc[doc] || 0) + 1;
      }
    });
    return { byLead, byDoc };
  };

  const loadPendingReports = async () => {
    try {
      const snap = await getDocs(collection(db, "consultas_realizadas"));
      setPendingReports(buildPendingReports(snap.docs));
    } catch (err) {
      console.warn("Não foi possível carregar as consultas pendentes de PDF:", err);
    }
  };

  const getPendingReports = (lead: any): number => {
    if (!lead) return 0;
    const porLead = pendingReports.byLead[lead.id] || 0;
    // Registros antigos sem leadId: casa pelo CNPJ da empresa e pelos CPFs dos sócios
    const documentos = new Set<string>();
    const cnpj = String(lead.cnpj || "").replace(/\D/g, "");
    if (cnpj) documentos.add(cnpj);
    (Array.isArray(lead.socios) ? lead.socios : []).forEach((s: any) => {
      const cpf = String(s?.cpf || "").replace(/\D/g, "");
      if (cpf) documentos.add(cpf);
    });
    let porDoc = 0;
    documentos.forEach((docDigits) => {
      porDoc += pendingReports.byDoc[docDigits] || 0;
    });
    return porLead + porDoc;
  };

  const totalPendingPdfLeads = leads.filter(l => getPendingReports(l) > 0).length;

  // ===== Últimas Movimentações (detecção de atualizações recentes no lead) =====
  const JANELA_MOVIMENTACAO_NOVA_MS = 7 * 24 * 60 * 60 * 1000;

  const parseDataMovimentacao = (valor: any): number => {
    if (!valor) return 0;
    try {
      const base = typeof valor?.toDate === "function" ? valor.toDate() : valor;
      const ts = new Date(base).getTime();
      return Number.isNaN(ts) ? 0 : ts;
    } catch {
      return 0;
    }
  };

  const getUltimaMovimentacao = (lead: any): { data: string; ts: number; autor: string; resumo: string } | null => {
    if (!lead) return null;
    const candidatos: Array<{ ts: number; autor: string; resumo: string }> = [];
    const autorPadrao = lead.parceiroNome || "Parceiro";

    const historico = Array.isArray(lead.historicoEtapas) ? lead.historicoEtapas : [];
    historico.forEach((h: any) => {
      const ts = parseDataMovimentacao(h?.data);
      if (!ts) return;
      candidatos.push({
        ts,
        autor: h?.autor === "admin" ? "Mesa de Operações" : (h?.autor || "Sistema"),
        resumo: h?.detalhes || (h?.etapaNova ? `Etapa atualizada para o Passo ${h.etapaNova}` : "Atualização de etapa"),
      });
    });

    if (lead.pendencias?.resposta) {
      const ts = parseDataMovimentacao(lead.pendencias?.dataResposta || lead.pendencias?.respostaEm || lead.dataAtualizacaoStatus);
      if (ts) candidatos.push({ ts, autor: autorPadrao, resumo: "💬 Resposta de pendência enviada" });
    }

    const tsContratos = parseDataMovimentacao(lead.contratosAssinadosAtualizadoEm);
    if (tsContratos) candidatos.push({ ts: tsContratos, autor: autorPadrao, resumo: "📑 Link de contratos assinados anexado" });

    const tsFicha = parseDataMovimentacao(
      lead.fichaRatingCredito?.dataAtualizacao || lead.fichaRatingCredito?.atualizadoEm || lead.fichaRatingCredito?.dataEnvio
    );
    if (tsFicha) candidatos.push({ ts: tsFicha, autor: autorPadrao, resumo: "📝 Ficha documental atualizada" });

    const tsDocs = parseDataMovimentacao(lead.documentosAtualizadoEm || lead.fichaRatingCredito?.documentosAtualizadoEm);
    if (tsDocs) candidatos.push({ ts: tsDocs, autor: autorPadrao, resumo: "📎 Novos documentos anexados" });

    const tsConsulta = parseDataMovimentacao(lead.consultaCreditoAtualizadoEm);
    if (tsConsulta) candidatos.push({ ts: tsConsulta, autor: autorPadrao, resumo: "🔎 Consulta executada — aguardando relatório PDF" });

    const validos = candidatos.filter(c => c.ts > 0).sort((a, b) => b.ts - a.ts);
    if (!validos.length) return null;
    const top = validos[0];
    return { data: new Date(top.ts).toISOString(), ts: top.ts, autor: top.autor, resumo: top.resumo };
  };

  const isMovimentacaoNova = (lead: any): boolean => {
    const mov = getUltimaMovimentacao(lead);
    if (!mov) return false;
    if (Date.now() - mov.ts > JANELA_MOVIMENTACAO_NOVA_MS) return false;
    const vista = movimentacoesVistas[lead.id] || lead.ultimaMovimentacaoAdmVistaEm;
    if (!vista) return true;
    return mov.ts > parseDataMovimentacao(vista);
  };

  const marcarMovimentacaoVista = async (lead: any) => {
    const mov = getUltimaMovimentacao(lead);
    if (!mov) return;
    const vistaAnterior = movimentacoesVistas[lead.id] || lead.ultimaMovimentacaoAdmVistaEm;
    setMovimentacoesVistas(prev => ({ ...prev, [lead.id]: mov.data }));
    setLeads(prev => prev.map(item => item.id === lead.id
      ? { ...item, ultimaMovimentacaoAdmVistaEm: mov.data }
      : item));

    try {
      await updateDoc(doc(db, "leads", lead.id), {
        ultimaMovimentacaoAdmVistaEm: mov.data,
      });
    } catch (error) {
      setMovimentacoesVistas(prev => {
        const next = { ...prev };
        if (vistaAnterior) next[lead.id] = vistaAnterior;
        else delete next[lead.id];
        return next;
      });
      setLeads(prev => prev.map(item => item.id === lead.id
        ? { ...item, ultimaMovimentacaoAdmVistaEm: vistaAnterior }
        : item));
      console.error("Erro ao compartilhar leitura da movimentação:", error);
      toast.error("Não foi possível marcar a movimentação como vista.");
    }
  };

  const abrirWorkspaceLead = (lead: any) => {
    void marcarMovimentacaoVista(lead);
    setWorkspaceLead(lead);
  };

  const formatarTempoRelativo = (ts: number): string => {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 1) return "agora mesmo";
    if (min < 60) return `há ${min} min`;
    const horas = Math.floor(min / 60);
    if (horas < 24) return `hoje às ${new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
    if (horas < 48) return `ontem às ${new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
    return new Date(ts).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  };

  const totalMovimentacoesNovas = leads.filter(l => isMovimentacaoNova(l)).length;

  // ===== Carregamento sob demanda (economia de leituras do Firestore) =====
  // Cada aba busca apenas as coleções de que precisa, uma única vez por sessão.
  // "Sincronizar" e as ações administrativas recarregam somente o que já foi aberto.
  type ColecaoAdmin = "leads" | "partners" | "announcements" | "recargas" | "energia" | "comissoes" | "pendentes";
  const loadedRef = useRef<Set<ColecaoAdmin>>(new Set());
  const [loadedCollections, setLoadedCollections] = useState<Partial<Record<ColecaoAdmin, boolean>>>({});
  const [serverCounts, setServerCounts] = useState<{ leads: number; recargasPendentes: number; comissoesPendentes: number }>({ leads: 0, recargasPendentes: 0, comissoesPendentes: 0 });

  const TAB_COLLECTIONS: Record<string, ColecaoAdmin[]> = {
    leads_energia: ["energia", "partners"],
    leads: ["leads", "partners", "pendentes"],
    partners: ["partners", "leads", "energia"],
    announcements: ["announcements"],
    recargas: ["recargas", "partners"],
    comissoes: ["comissoes", "partners"],
    precos: [],
    servicos_contabilidade: [],
  };

  const marcarCarregada = (c: ColecaoAdmin) => {
    loadedRef.current.add(c);
    setLoadedCollections(prev => (prev[c] ? prev : { ...prev, [c]: true }));
  };

  const loadColecao = async (c: ColecaoAdmin) => {
    if (c === "leads") {
      const snap = await getDocs(query(collection(db, "leads"), orderBy("dataCriacao", "desc")));
      setLeads(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Lead[]);
    } else if (c === "partners") {
      const snap = await getDocs(query(collection(db, "parceiros"), orderBy("dataCriacao", "desc")));
      setPartners(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Partner[]);
    } else if (c === "announcements") {
      try {
        const snap = await getDocs(query(collection(db, "comunicados"), orderBy("dataCriacao", "desc")));
        setAnnouncements(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Announcement[]);
      } catch (errAnn) {
        console.warn("Could not load announcements, might be empty:", errAnn);
        setAnnouncements([]);
      }
    } else if (c === "recargas") {
      try {
        const snap = await getDocs(query(collection(db, "recargas"), orderBy("dataSolicitacao", "desc")));
        setRecargas(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (errRec) {
        console.warn("Could not load recargas:", errRec);
        setRecargas([]);
      }
    } else if (c === "energia") {
      try {
        const snap = await getDocs(collection(db, "leads_energia"));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a: any, b: any) => new Date(b.criadoEm || 0).getTime() - new Date(a.criadoEm || 0).getTime());
        setLeadsEnergia(list);
        carregarConfigReguaFollowup().then(setConfigReguaFollowup).catch(err => console.warn("Could not load regua followup:", err));
      } catch (errEnergia) {
        console.warn("Could not load leads_energia:", errEnergia);
        setLeadsEnergia([]);
      }
    } else if (c === "comissoes") {
      try {
        const snap = await getDocs(query(collection(db, "solicitacoes_comissao"), orderBy("dataSolicitacao", "desc")));
        setComissoes(snap.docs.map(d => ({ id: d.id, ...d.data() })) as SolicitacaoComissao[]);
      } catch (errCom) {
        console.warn("Could not load solicitacoes_comissao:", errCom);
        setComissoes([]);
      }
    } else if (c === "pendentes") {
      await loadPendingReports();
    }
    marcarCarregada(c);
  };

  // Configuração de preços/catálogo: um único documento (1 leitura)
  const loadConfig = async () => {
    try {
      // 6. Fetch Custom Base Prices & Services Catalog
        const configSnap = await getDoc(doc(db, "configuracoes", "precos_consultas"));
        if (configSnap.exists()) {
          const data = configSnap.data();
          setCustomBasePrices(data.precos || {});
          setEditMensalidades(normalizeMensalidades(data.mensalidades));
          setEditAssinaturaParceiro(normalizeAssinaturaParceiro(data.assinaturaParceiro));
          const contratosCarregados = normalizeContratosAssessoria(data.contratosAssessoria);
          setEditContratosAssessoria(contratosCarregados);
          contratosAssessoriaSalvosRef.current = contratosCarregados;

          if (data.servicos && Array.isArray(data.servicos) && data.servicos.length > 0) {
            // Remove obsolete items: "Diagnóstico de Crédito — CPF ou CNPJ", "Recarga do Painel de Oportunidade" e BACEN avulso legado
            const rawServs = data.servicos.filter((s: any) => 
              s.id !== "serv_diagnostico" && 
              s.id !== "serv_caca_leads" && 
              s.id !== "serv_bacen" &&
              !s.nome?.toLowerCase().includes("diagnóstico de crédito") &&
              !s.nome?.toLowerCase().includes("caça-leads") &&
              !s.nome?.toLowerCase().includes("atuação administrativa bacen")
            );
            const hasSeparate = rawServs.some((s: any) => 
              s.id === "serv_score" || 
              s.id === "serv_rating" || 
              (s.nome && s.nome.toLowerCase().includes("score") && !s.nome.toLowerCase().includes("rating")) ||
              (s.nome && s.nome.toLowerCase().includes("rating") && !s.nome.toLowerCase().includes("score"))
            );
            let processedCatalog = rawServs;
            if (hasSeparate) {
              let scoreVal = 400;
              let ratingVal = 700;
              const filtered = rawServs.filter((s: any) => {
                if (s.id === "serv_score" || (s.nome && s.nome.toLowerCase().includes("score") && !s.nome.toLowerCase().includes("rating"))) {
                  if (s.valor) scoreVal = Number(s.valor);
                  return false;
                }
                if (s.id === "serv_rating" || (s.nome && s.nome.toLowerCase().includes("rating") && !s.nome.toLowerCase().includes("score"))) {
                  if (s.valor) ratingVal = Number(s.valor);
                  return false;
                }
                return true;
              });
              if (!filtered.some((s: any) => s.id === "serv_rating_score" || (s.nome && s.nome.toLowerCase().includes("rating") && s.nome.toLowerCase().includes("score")))) {
                filtered.splice(1, 0, {
                  id: "serv_rating_score",
                  nome: "Estruturação Financeira Corporativa",
                  valor: scoreVal + ratingVal
                });
              }
              processedCatalog = filtered;
            }


            setCustomServices(processedCatalog);
            catalogSnapshotRef.current = processedCatalog;
          } else {
            setCustomServices(DEFAULT_SERVICES_CATALOG);
            catalogSnapshotRef.current = DEFAULT_SERVICES_CATALOG;
          }
        } else {
          setCustomBasePrices({});
          setCustomServices(DEFAULT_SERVICES_CATALOG);
        }
    } catch (errConfig) {
      console.warn("Could not load custom base prices:", errConfig);
    }
  };

  // Contadores leves para os avisos do menu (agregação: ~1 leitura cada)
  const loadServerCounts = async () => {
    try {
      const [leadsC, recC, comC] = await Promise.all([
        getCountFromServer(collection(db, "leads")),
        getCountFromServer(query(collection(db, "recargas"), where("status", "==", "pendente"))),
        getCountFromServer(query(collection(db, "solicitacoes_comissao"), where("status", "==", "pendente"))),
      ]);
      setServerCounts({
        leads: leadsC.data().count,
        recargasPendentes: recC.data().count,
        comissoesPendentes: comC.data().count,
      });
    } catch (err) {
      console.warn("Não foi possível carregar os contadores do menu:", err);
    }
  };

  const tratarErroCarga = (err: any) => {
    console.error("Error fetching admin dashboard data:", err);
    const code = String(err?.code || "");
    if (code.includes("permission-denied") || code.includes("unauthenticated")) {
      setError(
        "Acesso negado pelas regras do Firestore. Confirme que você entrou com uma conta autorizada (prosfec.tesouraria@gmail.com) e tente sair e entrar novamente."
      );
    } else {
      setError("Erro ao se conectar ao banco de dados Firestore. Certifique-se de que os cadastros foram realizados e que as permissões de acesso estão corretas.");
    }
  };

  const carregarColecoes = async (lista: ColecaoAdmin[]) => {
    if (!lista.length) return;
    setLoading(true);
    setError(null);
    try {
      await Promise.all(lista.map(loadColecao));
    } catch (err: any) {
      tratarErroCarga(err);
    } finally {
      setLoading(false);
    }
  };

  // Recarrega somente as coleções já abertas nesta sessão (usado após ações administrativas)
  const fetchData = async () => {
    await carregarColecoes(Array.from(loadedRef.current));
  };

  // Sincronização por aba: recarrega apenas as coleções da aba aberta
  const syncActiveTab = async () => {
    if (activeTab === "precos" || activeTab === "servicos_contabilidade") {
      await loadConfig();
      return;
    }
    await carregarColecoes(TAB_COLLECTIONS[activeTab] || []);
  };

  // Estatísticas derivadas da lista em memória (sem leituras extras)
  useEffect(() => {
    const faturamentos = leads.filter(l => l.faturamentoAnual).map(l => l.faturamentoAnual || 0);
    setStats({
      totalLeads: leads.length,
      totalPartners: partners.length,
      totalCreditSimulated: leads.reduce((acc, l) => acc + (l.limiteEstimado || 0), 0),
      avgFaturamento: faturamentos.length > 0 ? faturamentos.reduce((a, v) => a + v, 0) / faturamentos.length : 0,
    });
  }, [leads, partners]);

  // Login: apenas configuração + contadores leves
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        // Garante que o token do Firebase Auth já está disponível antes de ler o Firestore
        await auth.currentUser?.getIdToken();
      } catch {
        /* ignore */
      }
      if (!cancelled) {
        loadConfig();
        loadServerCounts();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Ao abrir uma aba, busca só o que ainda não foi carregado
  useEffect(() => {
    if (!isAuthenticated) return;
    const faltando = (TAB_COLLECTIONS[activeTab] || []).filter(c => !loadedRef.current.has(c));
    if (!faltando.length) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await auth.currentUser?.getIdToken();
      } catch {
        /* ignore */
      }
      if (!cancelled) await carregarColecoes(faltando);
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, activeTab]);


  const ADMIN_UID = "Nso5FBoBVHXNY60RDw6NNKeaCC23";
  const CONTADOR_UID = "vKZFCNniHJfzJ9B3yWlzErNC3892";

  // Mesma lista autorizada das regras do Firestore (firestore.rules)
  const ADMIN_EMAILS = ["prosfec.tesouraria@gmail.com"];
  const CONTADOR_EMAILS = ["contador.prosfec@gmail.com"];

  const resolveRole = (user: any): "admin" | "contador" | null => {
    if (!user) return null;
    const email = String(user.email || "").toLowerCase();
    if (user.uid === ADMIN_UID || ADMIN_EMAILS.includes(email)) return "admin";
    if (user.uid === CONTADOR_UID || CONTADOR_EMAILS.includes(email)) return "contador";
    return null;
  };

  // Sessão administrativa controlada exclusivamente pelo Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const role = resolveRole(user);
      if (user && role) {
        setUserRole(role);
        setIsAuthenticated(true);
      } else {
        if (user) {
          // Usuário autenticado, porém sem permissão administrativa
          try {
            await signOut(auth);
          } catch {
            /* ignore */
          }
          setLoginError("Esta conta não tem permissão de acesso ao painel administrativo.");
        }
        setIsAuthenticated(false);
      }
      setCheckingSession(false);
    });

    return () => unsubscribe();
  }, []);

  // Security: Inactivity auto-logout (30 minutes of no user interaction)
  useEffect(() => {
    if (!isAuthenticated) return;

    const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
    let inactivityTimer: NodeJS.Timeout;

    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        console.warn("[Segurança] Sessão administrativa encerrada por inatividade.");
        handleLogout();
      }, INACTIVITY_TIMEOUT_MS);
    };

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart"];
    events.forEach(evt => window.addEventListener(evt, resetInactivityTimer, { passive: true }));
    resetInactivityTimer();

    return () => {
      clearTimeout(inactivityTimer);
      events.forEach(evt => window.removeEventListener(evt, resetInactivityTimer));
    };
  }, [isAuthenticated]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);

    const normalizedEmail = emailInput.trim().toLowerCase();
    const cleanPassword = passwordInput.trim();

    try {
      // 1. First attempt: Authenticate directly with Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, cleanPassword);
      const user = userCredential.user;
      const detectedRole = resolveRole(user);

      if (!detectedRole) {
        await signOut(auth);
        setLoginError("Esta conta não tem permissão de acesso ao painel administrativo.");
        return;
      }

      setUserRole(detectedRole);
      setIsAuthenticated(true);
      setPasswordInput("");
    } catch (authErr: any) {
      const code = authErr?.code || "";
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found" ||
        code === "auth/invalid-email"
      ) {
        setLoginError("E-mail ou senha incorretos. Verifique suas credenciais.");
      } else if (code === "auth/too-many-requests") {
        setLoginError("Muitas tentativas malsucedidas. Por segurança, tente novamente em alguns instantes.");
      } else if (code === "auth/network-request-failed") {
        setLoginError("Falha de conexão. Verifique sua internet e tente novamente.");
      } else {
        setLoginError("Não foi possível concluir a autenticação. Tente novamente.");
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn("Error signing out from Firebase Auth.");
    }
    setIsAuthenticated(false);
    loadedRef.current.clear();
    setLoadedCollections({});
    setActiveTab("leads_energia");
    setUserRole("admin");
    setEmailInput("");
    setPasswordInput("");
    onExit();
  };

  const handleUpdateStatus = async (id: string, collectionName: "leads" | "parceiros", newStatus: string) => {
    try {
      const docRef = doc(db, collectionName, id);
      await updateDoc(docRef, { status: newStatus });
      
      // Update local state
      if (collectionName === "leads") {
        setLeads(prev => prev.map(item => item.id === id ? { ...item, status: newStatus } : item));
        if (selectedLead?.id === id) {
          setSelectedLead(prev => prev ? { ...prev, status: newStatus } : null);
        }
        
        // Notify Lead and Partner!
        const lead = leads.find(l => l.id === id);
        if (lead) {
          const statusText = getStatusLabel(newStatus);
          
          // Notify Lead
          await createNotification(
            id,
            "lead",
            "Atualização de Status",
            `O status da sua solicitação de crédito para a empresa "${lead.razaoSocial || lead.nome}" foi atualizado para: ${statusText}.`,
            newStatus === "reprovado" ? "error" : newStatus === "aprovado" ? "success" : "info"
          );
          
          // Notify Partner if present
          if (lead.parceiroId) {
            await createNotification(
              lead.parceiroId,
              "parceiro",
              "Status do Lead Atualizado",
              `O lead "${lead.nome}" (${lead.razaoSocial || "Simulação"}) teve seu status alterado para: ${statusText}.`,
              newStatus === "reprovado" ? "error" : newStatus === "aprovado" ? "success" : "info"
            );
          }
        }
      } else {
        setPartners(prev => prev.map(item => item.id === id ? { ...item, status: newStatus } : item));
        if (selectedPartner?.id === id) {
          setSelectedPartner(prev => prev ? { ...prev, status: newStatus } : null);
        }
        
        // Notify Partner about partnership status update
        const partner = partners.find(p => p.id === id);
        if (partner) {
          const statusText = getStatusLabel(newStatus);
          await createNotification(
            id,
            "parceiro",
            "Status da Parceria",
            `Seu cadastro como parceiro PROSFEC foi atualizado para: ${statusText}.`,
            newStatus === "reprovado" ? "error" : newStatus === "aprovado" ? "success" : "info"
          );
        }
      }
    } catch (err) {
      console.error("Error updating status in Firestore:", err);
      alert("Falha ao atualizar o status no Firestore. Tente novamente.");
    }
  };

  const handleUpdateEtapa = async (id: string, newEtapa: number) => {
    try {
      const docRef = doc(db, "leads", id);
      const leadToUpdate = leads.find(l => l.id === id);
      const prevEtapa = leadToUpdate?.etapa || 1;
      
      const newHistoryItem = {
        data: new Date().toISOString(),
        etapaAnterior: prevEtapa,
        etapaNova: newEtapa,
        autor: "Administrador",
        detalhes: `Etapa alterada de "${ETAPAS_LABELS[prevEtapa] || prevEtapa}" para "${ETAPAS_LABELS[newEtapa] || newEtapa}"`
      };
      
      const updatedHistory = leadToUpdate?.historicoEtapas 
        ? [...leadToUpdate.historicoEtapas, newHistoryItem]
        : [newHistoryItem];

      await updateDoc(docRef, { 
        etapa: newEtapa,
        historicoEtapas: updatedHistory
      });
      
      // Update local state
      setLeads(prev => prev.map(item => item.id === id ? { ...item, etapa: newEtapa, historicoEtapas: updatedHistory } : item));
      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { ...prev, etapa: newEtapa, historicoEtapas: updatedHistory } : null);
      }

      // Notify Lead and Partner
      if (leadToUpdate) {
        const stageName = ETAPAS_LABELS[newEtapa] || `Etapa ${newEtapa}`;
        await createNotification(
          id,
          "lead",
          "Avanço da Proposta",
          `Sua solicitação de crédito avançou para a etapa: "${stageName}".`,
          "success"
        );
        
        if (leadToUpdate.parceiroId) {
          await createNotification(
            leadToUpdate.parceiroId,
            "parceiro",
            "Etapa do Lead Atualizada",
            `A proposta do lead "${leadToUpdate.nome}" avançou para a etapa: "${stageName}".`,
            "success"
          );
        }
      }
    } catch (err) {
      console.error("Error updating etapa in Firestore:", err);
      alert("Falha ao atualizar a etapa no Firestore. Tente novamente.");
    }
  };

  const handleUpdateValorAprovado = async (id: string, valor: number) => {
    try {
      const docRef = doc(db, "leads", id);
      const isApproved = valor > 0;
      const updateData: any = { 
        valorAprovado: valor,
        resultadoAnaliseCredito: isApproved ? "aprovado" : "em_analise"
      };
      if (isApproved) {
        updateData.status = "concluido";
        updateData.etapa = 7;
      }
      await updateDoc(docRef, updateData);
      
      // Update local state
      setLeads(prev => prev.map(item => item.id === id ? { 
        ...item, 
        valorAprovado: valor,
        resultadoAnaliseCredito: updateData.resultadoAnaliseCredito,
        status: isApproved ? "concluido" : item.status,
        etapa: isApproved ? 7 : item.etapa
      } : item));

      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { 
          ...prev, 
          valorAprovado: valor,
          resultadoAnaliseCredito: updateData.resultadoAnaliseCredito,
          status: isApproved ? "concluido" : prev.status,
          etapa: isApproved ? 7 : prev.etapa
        } : null);
      }

      // Notify Lead and Partner of approval value
      const leadToUpdate = leads.find(l => l.id === id);
      if (leadToUpdate && isApproved) {
        const formattedValue = formatCurrencyBRL(valor);
        await createNotification(
          id,
          "lead",
          "Crédito Liberado!",
          `Parabéns! Foi liberado um valor aprovado de ${formattedValue} para a sua empresa.`,
          "success"
        );
        
        if (leadToUpdate.parceiroId) {
          await createNotification(
            leadToUpdate.parceiroId,
            "parceiro",
            "Crédito Aprovado para Indicação",
            `Excelente! A proposta do seu indicado "${leadToUpdate.nome}" foi aprovada no valor de ${formattedValue}.`,
            "success"
          );
        }
      }
    } catch (err) {
      console.error("Error updating valorAprovado in Firestore:", err);
      alert("Falha ao atualizar o valor aprovado no Firestore. Tente novamente.");
    }
  };

  const handleSetCreditoRecusado = async (id: string, motivo?: string) => {
    try {
      const docRef = doc(db, "leads", id);
      const updateData = {
        valorAprovado: 0,
        status: "recusado",
        resultadoAnaliseCredito: "recusado",
        motivoRecusa: motivo || "Recusa técnica na esteira bancária devido a apontamentos ou políticas de crédito vigentes.",
        dataResultadoAnalise: new Date().toISOString()
      };
      await updateDoc(docRef, updateData);

      setLeads(prev => prev.map(item => item.id === id ? { ...item, ...updateData } : item));
      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { ...prev, ...updateData } : null);
      }

      const leadToUpdate = leads.find(l => l.id === id);
      if (leadToUpdate) {
        await createNotification(
          id,
          "lead",
          "Resultado da Análise de Crédito",
          `A análise de crédito da empresa "${leadToUpdate.nomeEmpresa || leadToUpdate.nome}" não pôde ser aprovada nesta rodada pelos agentes financeiros parceiros.`,
          "error"
        );

        if (leadToUpdate.parceiroId) {
          await createNotification(
            leadToUpdate.parceiroId,
            "parceiro",
            "Crédito Recusado para Indicação",
            `A proposta de crédito do seu indicado "${leadToUpdate.nome}" foi recusada pelos agentes bancários parceiros.`,
            "error"
          );
        }
      }
      alert("Status do lead atualizado para 'Crédito Recusado' com sucesso!");
    } catch (err) {
      console.error("Error marking credit as refused:", err);
      alert("Falha ao marcar crédito como recusado no Firestore.");
    }
  };

  const handleDesfazerCreditoRecusado = async (id: string) => {
    if (!window.confirm("Deseja desfazer a recusa de crédito deste lead? Ele volta para 'Em Análise Bancária'.")) return;
    setSavingRecusaId(id);
    try {
      const docRef = doc(db, "leads", id);
      const updateData = {
        status: "em atendimento",
        resultadoAnaliseCredito: "em_analise",
        motivoRecusa: "",
        dataResultadoAnalise: new Date().toISOString()
      };
      await updateDoc(docRef, updateData);

      setLeads(prev => prev.map(item => item.id === id ? { ...item, ...updateData } : item));
      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { ...prev, ...updateData } : null);
      }

      const leadToUpdate = leads.find(l => l.id === id) || (selectedLead?.id === id ? selectedLead : null);
      if (leadToUpdate?.parceiroId) {
        await createNotification(
          leadToUpdate.parceiroId,
          "parceiro",
          "Recusa de Crédito Revista",
          `A recusa de crédito do indicado "${leadToUpdate.nome}" foi revista e o lead voltou para análise.`,
          "warning"
        );
      }
    } catch (err) {
      console.error("Error undoing credit refusal:", err);
      alert("Falha ao desfazer a recusa de crédito. Tente novamente.");
    } finally {
      setSavingRecusaId(null);
    }
  };

  const handleUpdateComissaoPaga = async (id: string, paga: boolean, contexto?: { valor?: number; parceiroNome?: string }) => {
    const leadAlvo = leads.find(l => l.id === id) || (selectedLead?.id === id ? selectedLead : null);

    // Trava de segurança: baixa de comissão só com Crédito Real Aprovado válido e sem recusa
    const valorAprovadoAtual = Number(leadAlvo?.valorAprovado || 0);
    const recusado = leadAlvo?.status === "recusado" || leadAlvo?.resultadoAnaliseCredito === "recusado";
    if (!(valorAprovadoAtual > 0) || recusado) {
      alert("Preencha o Crédito Real Aprovado para liberar a baixa da comissão.");
      return;
    }

    // Confirmação explícita nos dois sentidos (evita clique acidental)
    const mensagem = paga
      ? `Confirmar a baixa da comissão de ${formatCurrencyBRL(contexto?.valor || 0)} para o parceiro ${contexto?.parceiroNome || leadAlvo?.parceiroNome || "indicado"}? O parceiro será avisado.`
      : "Deseja realmente estornar a comissão já marcada como paga deste lead? O status volta para Pendente.";
    if (!window.confirm(mensagem)) return;

    setSavingComissaoId(id);
    try {
      const docRef = doc(db, "leads", id);
      await updateDoc(docRef, { comissaoPaga: paga });
      
      // Update local state
      setLeads(prev => prev.map(item => item.id === id ? { ...item, comissaoPaga: paga } : item));
      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { ...prev, comissaoPaga: paga } : null);
      }

      // Notify Partner if present
      const leadToUpdate = leadAlvo;
      if (leadToUpdate && leadToUpdate.parceiroId) {
        if (paga) {
          await createNotification(
            leadToUpdate.parceiroId,
            "parceiro",
            "Comissão Paga!",
            `O pagamento da comissão referente ao indicado "${leadToUpdate.nome}" foi realizado e liquidado com sucesso!`,
            "success"
          );
        } else {
          await createNotification(
            leadToUpdate.parceiroId,
            "parceiro",
            "Baixa de Comissão Estornada",
            `A baixa da comissão do indicado "${leadToUpdate.nome}" foi estornada pela administração e voltou para análise.`,
            "warning"
          );
        }
      }
    } catch (err) {
      console.error("Error updating comissaoPaga in Firestore:", err);
      alert("Falha ao atualizar o status de comissão no Firestore. Tente novamente.");
    } finally {
      setSavingComissaoId(null);
    }
  };

  const handleUpdateSubEtapasPasso6 = async () => {
    if (!selectedLead) return;

    // Verificação de Integridade: Impede salvar sub-etapas do Passo 6 se o lead não estiver na etapa 6
    if ((selectedLead.etapa || 1) < 6) {
      alert("Verificação de Integridade: As sub-etapas do Passo 6 só podem ser persistidas após o lead avançar para a Etapa 6.");
      return;
    }

    const rawDiagnosticoServices = selectedLead.servicosRecomendados || [];
    const verifiedServices = sanitizeAndSyncServicosList(rawDiagnosticoServices, customServices);

    // Filtra e valida sub-etapas garantindo que correspondam ao diagnóstico da Etapa 3 ou a adições manuais explícitas
    const validatedSubEtapas = editingSubEtapasPasso6.filter(sub => {
      if (!sub.titulo || sub.titulo.trim() === "") return false;
      const isDiagnosed = verifiedServices.some(s => s.id === sub.id || s.nome === sub.titulo);
      const isManual = sub.id?.startsWith("sub_custom_") || sub.id?.startsWith("sub_");
      return isDiagnosed || isManual;
    });
    const mensalidadesPreservadas = onlyMensalidades(selectedLead?.subEtapasPasso6 || []);

    setSavingSubEtapas(true);
    try {
      const commissionPayload = buildLeadMultilevelFirestorePayload(
        selectedLead,
        partners,
        null,
        [...withoutMensalidades(validatedSubEtapas), ...mensalidadesPreservadas]
      );

      const firestoreUpdate = cleanForFirestore({
        subEtapasPasso6: commissionPayload.subEtapasPasso6,
        comissaoMultinivel: commissionPayload.comissaoMultinivel
      });

      const docRef = doc(db, "leads", selectedLead.id);
      await updateDoc(docRef, firestoreUpdate);
      setLeads(prev => prev.map(item => item.id === selectedLead.id ? { ...item, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : item));
      setSelectedLead(prev => prev ? { ...prev, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : null);
      alert("Sub-etapas do Passo 6 verificadas e comissões multinível salvas com sucesso!");
    } catch (err) {
      console.error("Erro ao salvar sub-etapas:", err);
      alert("Erro ao salvar sub-etapas do Passo 6.");
    } finally {
      setSavingSubEtapas(false);
    }
  };

  const handleSaveServicosRecomendados = async () => {
    if (!selectedLead) return;
    setSavingServicos(true);
    try {
      const syncedSubEtapas = editingServicosRecomendados.map((s: any, idx: number) => {
        const existing = editingSubEtapasPasso6.find(sub => sub.id === s.id || sub.titulo === s.nome);
        const item: any = {
          id: s.id || `sub_${Date.now()}_${idx + 1}`,
          titulo: s.nome || s.servico || `Serviço ${idx + 1}`,
          concluida: existing ? existing.concluida : (s.status === "concluido" || false),
          preco: typeof s.valor === "number" ? s.valor : (parseFloat(s.valor) || 0),
          statusPagamento: existing?.statusPagamento || (s.status === "concluido" ? "pago" : "pendente"),
          descricao: typeof s.descricao === "string" ? s.descricao : (existing as any)?.descricao || "",
        };
        const linkPg = readPaymentLink(s) || readPaymentLink(existing);
        if (linkPg) item.linkPagamento = linkPg;
        if (existing?.formaPagamento || s.formaPagamento) item.formaPagamento = existing?.formaPagamento || s.formaPagamento;
        if (existing?.dataPagamento || s.dataPagamento) item.dataPagamento = existing?.dataPagamento || s.dataPagamento;
        return item;
      });

      const commissionPayload = buildLeadMultilevelFirestorePayload(
        { ...selectedLead, servicosRecomendados: editingServicosRecomendados },
        partners,
        null,
        [...syncedSubEtapas, ...onlyMensalidades(selectedLead?.subEtapasPasso6 || [])]
      );

      const firestoreUpdate = cleanForFirestore({
        servicosRecomendados: editingServicosRecomendados,
        subEtapasPasso6: commissionPayload.subEtapasPasso6,
        comissaoMultinivel: commissionPayload.comissaoMultinivel
      });

      const docRef = doc(db, "leads", selectedLead.id);
      await updateDoc(docRef, firestoreUpdate);
      setEditingSubEtapasPasso6(withoutMensalidades(commissionPayload.subEtapasPasso6));
      setLeads(prev => prev.map(item => item.id === selectedLead.id ? { ...item, servicosRecomendados: editingServicosRecomendados, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : item));
      setSelectedLead(prev => prev ? { ...prev, servicosRecomendados: editingServicosRecomendados, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : null);
      alert("Serviços recomendados, sub-etapas e comissões sincronizados com sucesso!");
    } catch (err) {
      console.error("Erro ao salvar serviços recomendados:", err);
      alert("Erro ao salvar serviços recomendados.");
    } finally {
      setSavingServicos(false);
    }
  };

  const toggleManualPaymentForSubEtapa = async (idx: number, metodo?: "PIX" | "CARTAO") => {
    if (!selectedLead) return;

    // Verificação de Integridade: Apenas leads no Passo 6 podem ter baixa manual nas sub-etapas
    if ((selectedLead.etapa || 1) < 6) {
      alert("Verificação de Integridade: Confirmação manual de pagamento só é liberada no Passo 6.");
      return;
    }

    const target = editingSubEtapasPasso6[idx];
    const isPaid = (target as any)?.statusPagamento === "pago" || (target as any)?.pago === true;
    const newPaidState = !isPaid;

    const now = new Date();
    const dataPagamentoIso = now.toISOString();
    // Trava de liberação da comissão: 48h para PIX, 15 dias corridos para Cartão
    const dataLiberacaoSaqueIso = new Date(
      now.getTime() + (metodo === "CARTAO" ? 15 * 24 * 60 * 60 * 1000 : 48 * 60 * 60 * 1000)
    ).toISOString();

    const updated = [...editingSubEtapasPasso6];
    updated[idx] = {
      ...updated[idx],
      statusPagamento: newPaidState ? "pago" : "pendente",
      formaPagamento: newPaidState ? (metodo || "PIX") : null,
      dataPagamento: newPaidState ? dataPagamentoIso : null,
      dataLiberacaoSaque: newPaidState ? dataLiberacaoSaqueIso : null,
      origemConfirmacao: newPaidState ? "manual_adm" : null,
      pago: newPaidState,
      concluida: newPaidState ? true : updated[idx].concluida
    } as any;

    const commissionPayload = buildLeadMultilevelFirestorePayload(
      selectedLead,
      partners,
      null,
      [...withoutMensalidades(updated), ...onlyMensalidades(selectedLead?.subEtapasPasso6 || [])]
    );

    setEditingSubEtapasPasso6(withoutMensalidades(commissionPayload.subEtapasPasso6));

    try {
      const firestoreUpdate = cleanForFirestore({ 
        subEtapasPasso6: commissionPayload.subEtapasPasso6,
        comissaoMultinivel: commissionPayload.comissaoMultinivel
      });
      const leadRef = doc(db, "leads", selectedLead.id);
      await updateDoc(leadRef, firestoreUpdate);
      setSelectedLead(prev => prev ? { ...prev, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : null);
      setLeads(prev => prev.map(l => l.id === selectedLead.id ? { ...l, subEtapasPasso6: commissionPayload.subEtapasPasso6, comissaoMultinivel: commissionPayload.comissaoMultinivel } : l));
      alert(newPaidState
        ? `Pagamento ${metodo === "CARTAO" ? "no Cartão" : "no Pix"} confirmado! Comissão liberada para saque em ${new Date(dataLiberacaoSaqueIso).toLocaleDateString("pt-BR")} (${metodo === "CARTAO" ? "15 dias" : "48h"}).`
        : "Status de pagamento alterado para pendente.");
    } catch (err) {
      console.error("Erro ao salvar baixa manual:", err);
      alert("Erro ao registrar confirmação manual no Firestore.");
    }
  };

  const handleUpdatePendencias = async (id: string, status: 'pendente' | 'resolvida', mensagem: string) => {
    setSavingPendencia(true);
    try {
      const docRef = doc(db, "leads", id);
      const isPendente = status === "pendente";
      
      const existingLead = leads.find(l => l.id === id);
      const currentHistorico = existingLead?.pendencias?.historico || [];

      const nowIso = new Date().toISOString();
      const statusFormat = isPendente ? "pendente" : "resolvida";

      // Create history entry if a message or status change occurred
      const newHistoryItem: PendenciaItem | null = mensagem.trim() ? {
        id: Date.now().toString(),
        autor: "admin",
        nomeAutor: "Mesa de Operações",
        mensagem: mensagem.trim(),
        data: nowIso,
        tipo: isPendente ? "pendencia" : "resolucao"
      } : null;

      const updatedHistorico = newHistoryItem ? [...currentHistorico, newHistoryItem] : currentHistorico;
      const lastSummaryMsg = mensagem.trim() || (existingLead?.pendencias as any)?.mensagem || (isPendente ? existingLead?.pendenciaDescricao : "") || "";
      
      const pendenciasObj = {
        id: Date.now().toString(),
        mensagem: isPendente ? lastSummaryMsg : "",
        status: statusFormat,
        dataCriacao: (existingLead?.pendencias as any)?.dataCriacao || nowIso,
        dataResposta: !isPendente ? nowIso : null,
        resposta: "", // Reseta a resposta ao enviar uma nova réplica/instrução do Admin
        historico: updatedHistorico
      };

      await updateDoc(docRef, { 
        pendente: isPendente,
        pendenciaDescricao: isPendente ? lastSummaryMsg : "",
        pendencias: pendenciasObj,
        ...(!isPendente ? { ultimaMovimentacaoAdmVistaEm: nowIso } : {})
      });
      
      // Update local state
      setLeads(prev => prev.map(item => item.id === id ? { 
        ...item, 
        pendente: isPendente, 
        pendenciaDescricao: lastSummaryMsg, 
        pendencias: pendenciasObj 
      } : item));
      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? { 
          ...prev, 
          pendente: isPendente, 
          pendenciaDescricao: lastSummaryMsg, 
          pendencias: pendenciasObj 
        } : null);
      }

      // Ao resolver a pendência, a movimentação sai imediatamente da aba "Últimas Movimentações"
      if (!isPendente) {
        setMovimentacoesVistas(prev => ({ ...prev, [id]: nowIso }));
        setLeads(prev => prev.map(item => item.id === id
          ? { ...item, ultimaMovimentacaoAdmVistaEm: nowIso }
          : item));
      }

      // Notify Lead and Partner of Pendência changes
      if (existingLead) {
        if (status === "pendente") {
          await createNotification(
            id,
            "lead",
            "Pendência de Documentação",
            `Atenção: sua proposta de crédito necessita de ajustes: "${mensagem}". Por favor, envie os documentos solicitados.`,
            "warning"
          );
          
          if (existingLead.parceiroId) {
            await createNotification(
              existingLead.parceiroId,
              "parceiro",
              "Pendência no Indicado",
              `O seu indicado "${existingLead.nome}" possui uma nova pendência: "${mensagem}". Ajude-o a regularizar.`,
              "warning"
            );
          }
        } else if (status === "resolvida") {
          await createNotification(
            id,
            "lead",
            "Pendências Regularizadas",
            `Excelente! Seus documentos pendentes foram recebidos e validados pela assessoria PROSFEC.`,
            "success"
          );
          
          if (existingLead.parceiroId) {
            await createNotification(
              existingLead.parceiroId,
              "parceiro",
              "Pendências Resolvidas",
              `As pendências do seu indicado "${existingLead.nome}" foram regularizadas com sucesso.`,
              "success"
            );
          }
        }
      }

      alert("Pendência atualizada com sucesso!");
      setEditingPendenciasMsg("");
    } catch (err) {
      console.error("Error updating pendencias in Firestore:", err);
      alert("Falha ao atualizar pendências no Firestore. Tente novamente.");
    } finally {
      setSavingPendencia(false);
    }
  };

  const handleClearChatHistory = async (id: string) => {
    if (!window.confirm("Deseja realmente apagar todo o histórico de conversas/pendências deste lead para economizar armazenamento?")) {
      return;
    }
    setSavingPendencia(true);
    try {
      const docRef = doc(db, "leads", id);
      const updatedPendencias = {
        id: Date.now().toString(),
        mensagem: "",
        status: "resolvida",
        dataCriacao: new Date().toISOString(),
        dataResposta: null,
        resposta: "",
        historico: []
      };
      await updateDoc(docRef, {
        pendente: false,
        pendenciaDescricao: "",
        pendencias: updatedPendencias
      });

      setLeads(prev => prev.map(item => item.id === id ? {
        ...item,
        pendente: false,
        pendenciaDescricao: "",
        pendencias: updatedPendencias
      } : item));

      if (selectedLead?.id === id) {
        setSelectedLead(prev => prev ? {
          ...prev,
          pendente: false,
          pendenciaDescricao: "",
          pendencias: updatedPendencias
        } : null);
      }
      setEditingPendenciasMsg("");
      alert("Histórico de conversas limpo com sucesso!");
    } catch (err) {
      console.error("Error clearing chat history:", err);
      alert("Erro ao limpar histórico de conversas.");
    } finally {
      setSavingPendencia(false);
    }
  };

  const handleDeleteRecord = async (id: string, collectionName: "leads" | "parceiros") => {
    if (userRole === "contador") {
      alert("Acesso Restrito: Contadores não possuem permissão para excluir registros.");
      return;
    }

    const itemType = collectionName === "leads" ? "este Lead" : "este Parceiro";
    const confirmed = window.confirm(`Tem certeza que deseja excluir definitivamente ${itemType} do banco de dados Firestore? Esta ação não poderá ser desfeita.`);
    if (!confirmed) return;

    try {
      const docRef = doc(db, collectionName, id);
      await deleteDoc(docRef);
      
      // Update local state
      if (collectionName === "leads") {
        setLeads(prev => prev.filter(item => item.id !== id));
        if (selectedLead?.id === id) setSelectedLead(null);
      } else {
        setPartners(prev => prev.filter(item => item.id !== id));
        if (selectedPartner?.id === id) setSelectedPartner(null);
      }
      
      // Recalculate quick stats
      setStats(prev => {
        if (collectionName === "leads") {
          const removedLead = leads.find(l => l.id === id);
          const newLeadsCount = Math.max(0, prev.totalLeads - 1);
          const newCredit = prev.totalCreditSimulated - (removedLead?.limiteEstimado || 0);
          return {
            ...prev,
            totalLeads: newLeadsCount,
            totalCreditSimulated: Math.max(0, newCredit)
          };
        } else {
          return {
            ...prev,
            totalPartners: Math.max(0, prev.totalPartners - 1)
          };
        }
      });

      // Reset delete state
      setIsDeletingId(null);
      setConfirmDelete(false);
    } catch (err: any) {
      console.error("Error deleting document from Firestore:", err);
      alert(`Falha ao excluir o documento no Firestore: ${err?.message || "Erro desconhecido"}`);
    }
  };

  const handleTogglePartnerStatus = async (partner: Partner, targetStatus?: "ativo" | "bloqueado") => {
    try {
      const currentStatus = (partner as any).statusManual || (partner.status === "bloqueado" ? "bloqueado" : "ativo");
      const newStatus = targetStatus || (currentStatus === "bloqueado" ? "ativo" : "bloqueado");
      const docRef = doc(db, "parceiros", partner.id);
      
      const nowStr = new Date().toISOString();
      const updates: any = { 
        statusManual: newStatus,
        status: newStatus === "bloqueado" ? "bloqueado" : "ativo",
        dataAtualizacaoStatus: nowStr
      };

      // Quando ativa/desbloqueia manualmente: parceiro direto recebe 30 dias (mensal);
      // parceiro de rede (abaixo de um Master) mantém a licença anual.
      if (newStatus === "ativo") {
        updates.dataUltimoPagamento = nowStr;
        updates.duracaoDias = isParceiroDeRede(partner) ? 365 : 30;
      }

      await updateDoc(docRef, updates);

      setPartners(prev => prev.map(p => p.id === partner.id ? { 
        ...p, 
        ...updates
      } : p));

      if (selectedPartner?.id === partner.id) {
        setSelectedPartner(prev => prev ? { 
          ...prev, 
          ...updates
        } : null);
      }
    } catch (err) {
      console.error("Error toggling partner status in Firestore:", err);
      alert("Falha ao alterar o status do parceiro. Tente novamente.");
    }
  };

  const handleRenewSubscription = async (partner: Partner) => {
    try {
      const todayStr = new Date().toISOString();
      // Parceiro direto (Starter/Executive/Master sem superior): renovação mensal de 30 dias.
      // Parceiro de rede (equipe abaixo de um Master): mantém a regra anual.
      const duracaoDias = isParceiroDeRede(partner) ? 365 : 30;
      const docRef = doc(db, "parceiros", partner.id);
      await updateDoc(docRef, {
        dataUltimoPagamento: todayStr,
        duracaoDias
      });

      // Update local state
      setPartners(prev => prev.map(item => item.id === partner.id ? { ...item, dataUltimoPagamento: todayStr, duracaoDias } : item));
      if (selectedPartner?.id === partner.id) {
        setSelectedPartner(prev => prev ? { ...prev, dataUltimoPagamento: todayStr, duracaoDias } : null);
      }
    } catch (err) {
      console.error("Error renewing subscription in Firestore:", err);
      alert("Falha ao renovar o acesso no Firestore. Tente novamente.");
    }
  };

  // Export as CSV
  const exportToCSV = () => {
    const escapeCSV = (field: any) => {
      if (field === undefined || field === null) return '""';
      const str = String(field).replace(/"/g, '""');
      return `"${str}"`;
    };

    let filename = "";
    let headers: string[] = [];
    let rows: string[] = [];

    if (activeTab === "leads") {
      const leadsToExport = filteredLeads.length > 0 ? filteredLeads : leads;
      if (leadsToExport.length === 0) {
        alert("Nenhum lead disponível para exportação.");
        return;
      }

      filename = `Leads_PROSFEC_${new Date().toISOString().slice(0, 10)}.csv`;
      headers = [
        "ID",
        "Data Cadastro",
        "Razão Social / Empresa",
        "Nome Contato",
        "CNPJ",
        "Porte",
        "Status",
        "Etapa do Funil",
        "Faturamento Anual (R$)",
        "Média Receita Mensal (R$)",
        "Limite Estimado (R$)",
        "Nível Preparação",
        "Parceiro Indicador",
        "WhatsApp",
        "E-mail",
        "Cidade",
        "Linha Crédito Govt. Ativa",
        "Linha Crédito Qual",
        "Restrição Serasa",
        "Dívidas Tributárias",
        "Banco Principal",
        "Objetivo Recurso",
        "Pendência Ativa",
        "Mensagem Pendência",
        "Valor Aprovado (R$)"
      ];

      rows = leadsToExport.map((l) => {
        const etapaLabel = ETAPAS_LABELS[l.etapa || 1] || `Etapa ${l.etapa || 1}`;
        const temLinhaGovt = (l as any).possuiLinhaCreditoGovernamentalAtiva ? "Sim" : "Não";
        const linhaGovtQual = (l as any).linhaCreditoGovernamentalQual || "";
        const temPendencia = l.pendente || l.pendencias?.status === "pendente" ? "Sim" : "Não";
        const pendenciaMsg = l.pendencias?.mensagem || l.pendenciaDescricao || "";
        const parceiroNome = l.parceiroNome || (l.parceiroId ? (partners.find(p => p.id === l.parceiroId)?.nome || l.parceiroId) : "Sem parceiro");

        return [
          escapeCSV(l.id),
          escapeCSV(l.dataCriacao ? new Date(l.dataCriacao).toLocaleString("pt-BR") : ""),
          escapeCSV(l.razaoSocial || l.nome || ""),
          escapeCSV(l.nome || ""),
          escapeCSV(l.cnpj || ""),
          escapeCSV(l.porte || ""),
          escapeCSV(l.status || "novo"),
          escapeCSV(`${l.etapa || 1}. ${etapaLabel}`),
          escapeCSV(l.faturamentoAnual ? l.faturamentoAnual.toFixed(2) : "0.00"),
          escapeCSV(l.mediaReceitaMensal ? l.mediaReceitaMensal.toFixed(2) : "0.00"),
          escapeCSV(l.limiteEstimado ? l.limiteEstimado.toFixed(2) : "0.00"),
          escapeCSV(l.nivelPreparacao || ""),
          escapeCSV(parceiroNome),
          escapeCSV(l.whatsapp || ""),
          escapeCSV(l.email || ""),
          escapeCSV(l.cidade || ""),
          escapeCSV(temLinhaGovt),
          escapeCSV(linhaGovtQual),
          escapeCSV(l.possuiRestricaoSerasa ? "Sim" : "Não"),
          escapeCSV(l.possuiDividasTributarias ? "Sim" : "Não"),
          escapeCSV(l.bancoPrincipal || ""),
          escapeCSV(l.objetivoRecurso || ""),
          escapeCSV(temPendencia),
          escapeCSV(pendenciaMsg),
          escapeCSV(l.valorAprovado ? l.valorAprovado.toFixed(2) : "0.00")
        ].join(";");
      });
    } else {
      filename = `Parceiros_PROSFEC_${new Date().toISOString().slice(0, 10)}.csv`;

      const partnersToExport = filteredPartners.length > 0 ? filteredPartners : partners;
      if (partnersToExport.length === 0) {
        alert("Nenhum parceiro disponível para exportação.");
        return;
      }

      headers = [
        "ID",
        "Data Criação",
        "Nome",
        "E-mail",
        "WhatsApp",
        "Cidade/UF",
        "CPF",
        "CNPJ",
        "Data Nascimento",
        "Chave Pix",
        "Plano",
        "Status"
      ];

      rows = partnersToExport.map((p) => {
        return [
          escapeCSV(p.id),
          escapeCSV(p.dataCriacao ? new Date(p.dataCriacao).toLocaleDateString("pt-BR") : ""),
          escapeCSV(p.nome || ""),
          escapeCSV(p.email || ""),
          escapeCSV(p.whatsapp || ""),
          escapeCSV(p.cidade || ""),
          escapeCSV(p.cpf || ""),
          escapeCSV(p.cnpj || ""),
          escapeCSV(p.dataNascimento || ""),
          escapeCSV(p.chavePix || ""),
          escapeCSV(p.plano || ""),
          escapeCSV(p.status || "novo")
        ].join(";");
      });
    }

    // Standard UTF-8 BOM so Microsoft Excel / Google Sheets open Brazilian characters correctly formatted in columns
    const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Helper formatting functions
  const formatDate = (isoStr?: string) => {
    if (!isoStr) return "-";
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString("pt-BR") + " " + date.toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const getStatusBadgeClass = (status?: string) => {
    switch (status?.toLowerCase()) {
      case "novo":
        return "bg-blue-50 text-blue-700 border border-blue-200 font-semibold";
      case "em atendimento":
      case "atendimento":
        return "bg-amber-50 text-amber-700 border border-amber-200 font-semibold";
      case "concluido":
      case "concluído":
      case "parceria ativa":
      case "aprovado":
        return "bg-emerald-50 text-[#00A86B] border border-emerald-200 font-semibold";
      case "perdido":
      case "recusado":
      case "cancelado":
        return "bg-rose-50 text-rose-700 border border-rose-200 font-semibold";
      case "arquivado":
      default:
        return "bg-slate-50 text-slate-700 border border-slate-200 font-semibold";
    }
  };

  const getPreparationBadgeClass = (level?: string) => {
    switch (level?.toLowerCase()) {
      case "alto":
        return "bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold";
      case "medio":
      case "médio":
        return "bg-amber-50 text-amber-800 border border-amber-200 font-semibold";
      case "baixo":
        return "bg-rose-50 text-rose-800 border border-rose-200 font-semibold";
      default:
        return "bg-slate-100 text-slate-700 border border-slate-200 font-medium";
    }
  };

  // Filter logic
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.cnpj && lead.cnpj.includes(searchTerm)) ||
      (lead.razaoSocial && lead.razaoSocial.toLowerCase().includes(searchTerm.toLowerCase()));

    // Quick filter check
    if (quickFilter === "pendentes" && !(lead.pendente === true || lead.pendencias?.status === "pendente")) {
      return false;
    }
    if (quickFilter === "novos" && lead.status !== "novo") {
      return false;
    }
    if (quickFilter === "atendimento" && lead.status !== "em atendimento" && lead.status !== "atendimento") {
      return false;
    }
    if (quickFilter === "concluidos" && lead.status !== "concluido" && lead.status !== "concluído") {
      return false;
    }

    const matchesStatus = statusFilter === "todos" || lead.status === statusFilter;
    const matchesPorte = porteFilter === "todos" || lead.porte === porteFilter;
    const matchesPrep = preparacaoFilter === "todos" || lead.nivelPreparacao === preparacaoFilter;
    const matchesEtapa = etapaFilter === "todos" || String(lead.etapa) === etapaFilter;

    const matchesRating = ratingFilter === "todos" || 
      (ratingFilter === "aguardando_documentos" && (lead.fichaRatingCredito?.faseRating === "aguardando_documentos" || ((!lead.fichaRatingCredito?.faseRating || (lead.fichaRatingCredito?.progressoPercentual || 0) <= 30) && (lead.liberarFichaRating || (lead.etapa && lead.etapa >= 6))))) ||
      (ratingFilter === "documentos_recebidos" && (lead.fichaRatingCredito?.faseRating === "documentos_recebidos" || ((lead.fichaRatingCredito?.progressoPercentual || 0) > 30 && lead.fichaRatingCredito?.faseRating !== "concluido" && lead.fichaRatingCredito?.faseRating !== "em_aplicacao"))) ||
      (ratingFilter === "em_aplicacao" && lead.fichaRatingCredito?.faseRating === "em_aplicacao") ||
      (ratingFilter === "concluido" && (lead.fichaRatingCredito?.faseRating === "concluido" || Boolean(lead.fichaRatingCredito?.conclusaoRating?.notaFinalRating)));

    if (onlyPendingPdf && getPendingReports(lead) === 0) {
      return false;
    }

    if (onlyRecentMoves && !isMovimentacaoNova(lead)) {
      return false;
    }

    return matchesSearch && matchesStatus && matchesPorte && matchesPrep && matchesEtapa && matchesRating;
  });

  const orderedLeads = onlyRecentMoves
    ? [...filteredLeads].sort((a, b) => (getUltimaMovimentacao(b)?.ts || 0) - (getUltimaMovimentacao(a)?.ts || 0))
    : filteredLeads;

  const paginatedLeads = orderedLeads.slice((leadsPage - 1) * itemsPerPage, leadsPage * itemsPerPage);

  const filteredPartners = partners.filter(p => {
    if (hideTeamMembers) {
      const isTeam = p.isTeamMember === true || (p.plano && (p.plano.toUpperCase().includes("CONSULTOR") || p.plano.toUpperCase().includes("EQUIPE")));
      if (p.parentPartnerId && isTeam) {
        return false;
      }
    }

    const matchesSearch = 
      p.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.whatsapp && p.whatsapp.includes(searchTerm)) ||
      (p.cidade && p.cidade.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = true;
    const matchesPlan = porteFilter === "todos" || 
      p.plano === porteFilter ||
      (porteFilter === "STARTER" && (!p.plano || p.plano.toUpperCase() === "SILVER" || p.plano.toUpperCase() === "STARTER")) ||
      (porteFilter === "Executive Partner PROSFEC" && (p.plano?.toUpperCase() === "GOLD" || p.plano?.toUpperCase() === "EXECUTIVE" || p.plano?.toUpperCase() === "EXECUTIVE PARTNER PROSFEC")) ||
      ((porteFilter === "MASTER PARTNER" || porteFilter === "FRANQUIA DIGITAL") && (p.plano?.toUpperCase() === "PLATINUM" || p.plano?.toUpperCase() === "FRANQUIA" || p.plano?.toUpperCase() === "FRANQUIA DIGITAL" || p.plano?.toUpperCase() === "MASTER PARTNER"));

    return matchesSearch && matchesStatus && matchesPlan;
  });

  const paginatedPartners = filteredPartners.slice((partnersPage - 1) * itemsPerPage, partnersPage * itemsPerPage);

  // Converte "1.850,00" ou "1850.00" em número
  const parseValorBR = (valor: string): number => {
    let limpo = String(valor || "").replace(/[^\d,.-]/g, "");
    if (limpo.includes(",")) {
      // Formato BR: ponto = milhar, vírgula = decimal
      limpo = limpo.replace(/\./g, "").replace(",", ".");
    } else if ((limpo.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(limpo)) {
      // "1.850" ou "1.850.000" → pontos de milhar
      limpo = limpo.replace(/\./g, "");
    }
    // Caso contrário, ponto único com 1-2 casas é decimal ("1850.00")
    const n = parseFloat(limpo);
    return Number.isFinite(n) ? n : 0;
  };

  // Hooks must run before the early returns below.
  const calculoFechamento = energiaFechamentoLeadId && energiaFechamentoUsina && catalogoUsinas.data && !catalogoUsinas.isError
    ? calcularComissaoEnergia(energiaFechamentoUsina, parseValorBR(energiaFechamentoFatura), parseValorBR(energiaFechamentoTarifa), parseValorBR(energiaFechamentoDesconto), !!energiaFechamentoIndicador, catalogoUsinas.data.usinas)
    : null;
  useEffect(() => {
    if (!calculoFechamento || calculoFechamento.base <= 0) return;
    if (calculoFechamento.pctVendedor !== null) setEnergiaFechamentoComissao(calculoFechamento.comissaoVendedor.toFixed(2).replace(".", ","));
    setEnergiaFechamentoBonus(calculoFechamento.bonusRede > 0 ? calculoFechamento.bonusRede.toFixed(2).replace(".", ",") : "");
  }, [calculoFechamento?.base, calculoFechamento?.comissaoVendedor, calculoFechamento?.bonusRede]);

  useEffect(() => {
    if (activeTab !== "leads_energia" || energiaSubTab !== "kanban") return;
    setAgoraFollowup(new Date());
    const id = window.setInterval(() => setAgoraFollowup(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, [activeTab, energiaSubTab]);

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4 font-sans">
        <div className="h-10 w-10 rounded-full border-2 border-[#00A86B] border-t-transparent animate-spin" />
        <p className="text-slate-400 text-sm">Verificando sessão administrativa...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans antialiased relative overflow-hidden">
        {/* Decorative subtle ambient lights */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#00A86B] opacity-10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#0A3D2E] opacity-20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
          <div className="mx-auto h-14 w-14 bg-[#00A86B] rounded-2xl flex items-center justify-center text-white shadow-xl transform hover:rotate-12 transition-transform duration-300">
            <TrendingUp className="w-7 h-7" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold font-display text-white tracking-tight">
            Painel de Controle PROSFEC
          </h2>
          <p className="mt-2 text-center text-sm text-slate-400 font-medium">
            Acesse o gerenciamento de Leads e Parceiros Pronampe 2026
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
          <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl border border-slate-100/10">
            <form className="space-y-5" onSubmit={handleLoginSubmit}>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  E-mail de Acesso
                </label>
                <div className="mt-1.5 relative">
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="prosfec.tesouraria@gmail.com"
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#00A86B] focus:border-transparent text-sm font-medium text-slate-900 bg-slate-50 focus:bg-white/75 backdrop-blur-xl transition-all shadow-inner"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  Senha de Segurança
                </label>
                <div className="mt-1.5">
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="appearance-none block w-full px-3.5 py-2.5 border border-slate-200 rounded-xl placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#00A86B] focus:border-transparent text-sm font-medium text-slate-900 bg-slate-50 focus:bg-white/75 backdrop-blur-xl transition-all shadow-inner"
                  />
                </div>
              </div>

              {loginError && (
                <div className="rounded-xl bg-rose-50 p-3.5 border border-rose-100 flex gap-2 text-rose-800 text-xs font-semibold animate-shake">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={onExit}
                  className="text-xs font-bold text-slate-500 hover:text-[#00A86B] cursor-pointer transition-colors"
                >
                  Voltar para o site institucional
                </button>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl text-sm font-black text-white bg-[#0A3D2E] hover:bg-[#00A86B] focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-[#00A86B] transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-98 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {loggingIn ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-emerald-300" />
                      <span>Autenticando no Firebase...</span>
                    </>
                  ) : (
                    <span>Acessar Painel Seguro</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ⚡ Energia Solar — helpers da esteira comercial
  const ENERGIA_STATUS_OPTIONS = [
    { value: "novo", label: "Novo" },
    { value: "atendimento", label: "Atendimento" },
    { value: "contrato_enviado", label: "Contrato enviado" },
    { value: "em_validacao", label: "Em validação" },
    { value: "concluido", label: "Concluído" },
    { value: "arquivado", label: "Cancelado" }
  ];

  const energiaStatusBadge = (status: string) =>
    status === "concluido" ? "bg-emerald-100 text-emerald-800 border-emerald-200"
    : status === "atendimento" ? "bg-blue-100 text-blue-800 border-blue-200"
    : status === "contrato_enviado" ? "bg-violet-100 text-violet-800 border-violet-200"
    : status === "em_validacao" ? "bg-indigo-100 text-indigo-800 border-indigo-200"
    : status === "arquivado" ? "bg-slate-200 text-slate-600 border-slate-300"
    : "bg-amber-100 text-amber-800 border-amber-200";


  // Pré-preenche tarifa/desconto/usina da proposta escolhida e busca o indicador (1ª geração) do vendedor
  const prepararFechamentoComissoes = (alvo: any) => {
    const escolhida = alvo?.propostaEnergiaEscolhida;
    const oferta = escolhida?.ofertaId ? alvo?.ofertasEnergia?.[escolhida.ofertaId] : null;
    const snap = oferta?.propostaProsfec;
    const fmt = (n: any) => (Number(n) > 0 ? String(n).replace(".", ",") : "");
    setEnergiaFechamentoTarifa(alvo?.tarifaKwh ? fmt(alvo.tarifaKwh) : fmt(snap?.tarifa));
    setEnergiaFechamentoDesconto(alvo?.descontoAplicado != null ? fmt(alvo.descontoAplicado) : fmt(snap?.descontoPct));
    if (!alvo?.consumoKwhMes && Number(snap?.consumoKwh) > 0) setEnergiaFechamentoFatura(String(snap.consumoKwh));
    const empresa = alvo?.usinaFechamento || escolhida?.empresa || "";
    setEnergiaFechamentoUsina(catalogoUsinas.data?.usinas.find(u => u.nome === empresa || u.nome === `Usina ${numeroUsina(empresa)}`)?.nome || empresa);
    setEnergiaFechamentoBonus(alvo?.comissaoPatrocinador ? String(alvo.comissaoPatrocinador).replace(".", ",") : "");
    setEnergiaFechamentoIndicador(alvo?.patrocinadorId ? { id: alvo.patrocinadorId, nome: alvo.patrocinadorNome || "" } : null);
    if (!alvo?.patrocinadorId && alvo?.parceiroId) {
      getDoc(doc(db, "parceiros", String(alvo.parceiroId))).then(async (snapP) => {
        const paiId = snapP.exists() ? String(snapP.data()?.parentPartnerId || "") : "";
        if (!paiId) return;
        let nome = String(snapP.data()?.parentPartnerNome || "");
        try { const pai = await getDoc(doc(db, "parceiros", paiId)); if (pai.exists()) nome = String(pai.data()?.nome || nome); else return; } catch {}
        setEnergiaFechamentoIndicador({ id: paiId, nome });
      }).catch((e) => console.error("Erro ao buscar indicador do vendedor:", e));
    }
  };

  // Recalcula comissão e bônus sempre que os dados do cálculo mudam (a Mesa pode ajustar depois)

  const limparFechamentoEnergia = () => {
    setEnergiaFechamentoLeadId(null); setEnergiaFechamentoFatura(""); setEnergiaFechamentoComissao(""); setEnergiaFechamentoEmpresas([]);
    setEnergiaFechamentoTarifa(""); setEnergiaFechamentoDesconto(""); setEnergiaFechamentoUsina(""); setEnergiaFechamentoBonus(""); setEnergiaFechamentoIndicador(null);
  };

  const handleMarcarBonusRedePago = async (lead: any) => {
    if (userRole === "contador") { toast.error("Somente a administração pode liquidar comissões."); return; }
    if (lead.comissaoPatrocinadorStatus === "solicitada") { toast.error("Este bônus está em um pedido de saque. Pague ou recuse pelo pedido em Comissões."); return; }
    if (!window.confirm(`Confirmar pagamento do bônus de rede de ${formatCurrencyBRL(Number(lead.comissaoPatrocinador) || 0)} para ${lead.patrocinadorNome || "o indicador"}?`)) return;
    const agora = new Date().toISOString();
    try {
      // Relê o contrato: o indicador pode ter solicitado o saque enquanto a Mesa conferia.
      await runTransaction(db, async tx => {
        const ref = doc(db, "leads_energia", lead.id);
        const atual = (await tx.get(ref)).data();
        if (!atual || atual.status !== "concluido" || Number(atual.comissaoPatrocinador) <= 0) throw new Error("O bônus deste contrato mudou. Atualize o painel.");
        if ((atual.comissaoPatrocinadorStatus || "acumulada") !== "acumulada") throw new Error(atual.comissaoPatrocinadorStatus === "paga" ? "Este bônus já foi pago." : "Este bônus entrou em um pedido de saque. Pague pelo pedido em Comissões.");
        tx.update(ref, { comissaoPatrocinadorStatus: "paga", comissaoPatrocinadorPagaEm: agora });
      });
      setLeadsEnergia(prev => prev.map((l: any) => l.id === lead.id ? { ...l, comissaoPatrocinadorStatus: "paga", comissaoPatrocinadorPagaEm: agora } : l));
      toast.success("Bônus de rede marcado como pago.");
    } catch (e) {
      console.error("Erro ao marcar bônus de rede:", e);
      toast.error(e instanceof Error ? e.message : "Não foi possível marcar o bônus como pago.");
    }
  };

  const handleUpdateEnergiaStatus = async (leadId: string, novoStatus: string, extras?: Record<string, any>) => {
    // Fechamento financeiro obrigatório ao concluir
    if (novoStatus === "concluido" && !extras) {
      const alvoAtual = leadsEnergia.find((l: any) => l.id === leadId);
      setEnergiaFechamentoLeadId(leadId);
      setEnergiaFechamentoFatura(alvoAtual?.consumoKwhMes ? String(alvoAtual.consumoKwhMes) : "");
      setEnergiaFechamentoComissao(alvoAtual?.comissaoParceiro ? String(alvoAtual.comissaoParceiro) : "");
      setEnergiaFechamentoEmpresas(Array.isArray(alvoAtual?.empresasFechamento) && alvoAtual.empresasFechamento.length ? alvoAtual.empresasFechamento : (alvoAtual?.propostaEnergiaEscolhida?.empresa ? [alvoAtual.propostaEnergiaEscolhida.empresa] : []));
      prepararFechamentoComissoes(alvoAtual);
      return;
    }
    setEnergiaSavingId(leadId);
    try {
      const agora = new Date().toISOString();
      const statusLabel = ENERGIA_STATUS_OPTIONS.find(o => o.value === novoStatus)?.label || novoStatus;
      const alvo = leadsEnergia.find((l: any) => l.id === leadId);
      const notaAutomatica = {
        texto: extras
          ? `Contrato concluído${Array.isArray(extras.empresasFechamento) && extras.empresasFechamento.length ? ` via ${extras.empresasFechamento.join(" + ")}` : ""}. Consumo: ${Number(extras.consumoKwhMes || 0).toLocaleString("pt-BR")} kWh/mês • Comissão do parceiro: ${formatCurrencyBRL(extras.comissaoParceiro || 0)}.`
          : `Status atualizado para ${statusLabel}.`,
        autor: "Mesa PROSFEC",
        papel: "adm",
        data: agora
      };
      const novasNotas = [...(Array.isArray(alvo?.anotacoes) ? alvo.anotacoes : []), notaAutomatica];
      const payload: any = {
        status: novoStatus,
        statusAtualizadoEm: agora,
        followupEstado: zerarFollowupEstado(),
        anotacoes: arrayUnion(notaAutomatica),
        atualizadoEm: agora,
        ultimaMovimentacaoMesaEm: agora,
        ultimaMovimentacaoMesaTexto: notaAutomatica.texto,
        ...(extras || {})
      };
      await updateDoc(doc(db, "leads_energia", leadId), payload);
      setLeadsEnergia(prev => prev.map((l: any) =>
        l.id === leadId
          ? { ...l, ...payload, anotacoes: novasNotas }
          : l
      ));
      toast.success(`Status alterado para ${statusLabel}.`);
    } catch (error) {
      console.error("Erro ao atualizar status do lead de energia:", error);
      toast.error("Não foi possível atualizar o status.");
    } finally {
      setEnergiaSavingId(null);
    }
  };

  const handleConfirmarFechamentoEnergia = async () => {
    if (!energiaFechamentoLeadId) return;
    const consumoKwhMes = parseValorBR(energiaFechamentoFatura);
    const comissaoParceiro = parseValorBR(energiaFechamentoComissao);
    if (consumoKwhMes <= 0 || comissaoParceiro <= 0) {
      toast.error("Informe o consumo (kWh/mês) e a comissão do parceiro.");
      return;
    }
    const leadId = energiaFechamentoLeadId;
    const tarifaKwh = parseValorBR(energiaFechamentoTarifa);
    const descontoAplicado = parseValorBR(energiaFechamentoDesconto);
    const bonus = energiaFechamentoIndicador ? parseValorBR(energiaFechamentoBonus) : 0;
    const calc = calculoFechamento;
    const fechadoEm = new Date();
    const ciclo = calc?.ciclo === "semanal" || calc?.ciclo === "quinzenal" ? calc.ciclo : "mensal_25";
    const alvoFechamento = leadsEnergia.find((l: any) => l.id === leadId);
    const jaFechado = alvoFechamento?.fechadoEm || alvoFechamento?.status === "concluido";
    let pagamentoPrevistoEm = "";
    if (!jaFechado) {
      try { pagamentoPrevistoEm = primeiroPagamento(ciclo, fechadoEm).toISOString(); }
      catch (error) { toast.error(error instanceof Error ? error.message : "Confira a data de fechamento."); return; }
    }
    await handleUpdateEnergiaStatus(leadId, "concluido", {
      consumoKwhMes,
      comissaoParceiro,
      comissaoStatus: jaFechado ? (alvoFechamento?.comissaoStatus || "acumulada") : "acumulada",
      ...(!jaFechado ? { fechadoEm: fechadoEm.toISOString(), calendarioComissaoVersao: 1, pagamentoPrevistoEm, pagamentoPrevistoTimestamp: Timestamp.fromDate(new Date(pagamentoPrevistoEm)) } : {}),
      fechadoPor: "Mesa PROSFEC",
      ...(tarifaKwh > 0 ? { tarifaKwh } : {}),
      ...(energiaFechamentoDesconto.trim() ? { descontoAplicado } : {}),
      ...(calc && calc.base > 0 ? { baseFaturadaEnergia: calc.base } : {}),
      ...(energiaFechamentoUsina ? { usinaFechamento: energiaFechamentoUsina } : {}),
      ...(calc?.pctVendedor != null ? { comissaoParceiroPct: calc.pctVendedor } : {}),
      ...(!jaFechado ? { cicloPagamento: ciclo } : {}),
      ...(calc && calc.base > 0 ? { comissionamentoSnapshot: { ...calc, adesaoRegistrada: comissaoParceiro, usina: energiaFechamentoUsina, kwh: consumoKwhMes, tarifa: tarifaKwh, descontoPct: descontoAplicado } } : {}),
      ...(energiaFechamentoIndicador && bonus > 0 ? {
        patrocinadorId: energiaFechamentoIndicador.id,
        patrocinadorNome: energiaFechamentoIndicador.nome,
        comissaoPatrocinador: bonus,
        comissaoPatrocinadorStatus: "acumulada",
      } : {})
    });
    limparFechamentoEnergia();
  };

  const handleDeleteEnergiaLead = async (leadId: string, nomeEmpresa?: string) => {
    const confirmado = window.confirm(
      `Excluir definitivamente o lead ${nomeEmpresa || "selecionado"} da base de Energia Solar?\n\nEssa ação não pode ser desfeita e o lead deixará de aparecer também no painel do parceiro.`
    );
    if (!confirmado) return;
    setEnergiaSavingId(leadId);
    try {
      await deleteDoc(doc(db, "leads_energia", leadId));
      setLeadsEnergia(prev => prev.filter((l: any) => l.id !== leadId));
      toast.success("Lead excluído da base de Energia Solar.");
    } catch (error) {
      console.error("Erro ao excluir lead de energia:", error);
      toast.error("Não foi possível excluir o lead.");
    } finally {
      setEnergiaSavingId(null);
    }
  };

  const handleMigrarLeadEnergia = async (lead: any, destino: ParceiroMigracaoEnergia) => {
    if (!podeMigrarLeadEnergia(lead, userRole)) {
      toast.error("Somente o ADM pode migrar leads que ainda não foram concluídos.");
      return;
    }
    setMigrandoEnergiaSalvando(true);
    try {
      const { campos, nota } = montarPayloadMigracaoLeadEnergia({
        lead,
        destino,
        userRole,
        migradoPor: auth.currentUser?.email || "Administrador",
      });
      await updateDoc(doc(db, "leads_energia", lead.id), {
        ...campos,
        anotacoes: arrayUnion(nota),
      });
      setLeadsEnergia((prev) =>
        prev.map((l: any) =>
          l.id === lead.id
            ? {
                ...l,
                ...campos,
                anotacoes: [...(Array.isArray(l.anotacoes) ? l.anotacoes : []), nota],
              }
            : l,
        ),
      );
      try {
        await createNotification(
          destino.id,
          "parceiro",
          "Lead de Energia Direcionado",
          `O Administrador direcionou o lead de energia "${lead.nomeEmpresa || "Lead solar"}" para a sua carteira de atendimento.`,
          "info",
        );
      } catch (notifErr) {
        console.warn("Não foi possível notificar o parceiro sobre a migração:", notifErr);
      }
      setMigrandoEnergiaLeadId(null);
      toast.success(`Lead migrado para ${destino.nome}.`);
    } catch (error: any) {
      console.error("Erro ao migrar lead de energia:", error);
      toast.error(error?.message || "Não foi possível migrar o lead.");
    } finally {
      setMigrandoEnergiaSalvando(false);
    }
  };

  // Liquidação direta pela Mesa, separada por ciclo e sem depender de solicitação.
  const handleLiquidarCicloEnergia = async (parceiroId: string, parceiroNome: string, ciclo: CicloSolar, tipo: TipoComissaoSolar = "vendas") => {
    if (userRole === "contador") {
      toast.error("Somente a administração pode liquidar comissões.");
      return;
    }
    const c = CAMPOS_COMISSAO[tipo];
    const rotulo = tipo === "rede" ? "Bônus de rede" : "Comissão";
    const elegiveis = leadsEnergia.filter((l: any) =>
      (l[c.dono] || "") === parceiroId && cicloDoLead(l) === ciclo && liquidavelPelaMesa(visaoComissao(l, tipo))
    );
    if (elegiveis.length === 0) return;
    const total = elegiveis.reduce((acc: number, l: any) => acc + Math.round((Number(l[c.valor]) || 0) * 100), 0) / 100;
    const confirmado = window.confirm(
      `Confirmar o pagamento de ${formatCurrencyBRL(total)} para ${parceiroNome}?\n\n${elegiveis.length} contrato(s) serão marcados como ${rotulo} Pago no painel do parceiro.`
    );
    if (!confirmado) return;
    const chaveSalvando = tipo === "rede" ? `rede:${parceiroId}` : parceiroId;
    setEnergiaSavingId(chaveSalvando);
    try {
      const pendentesSnap = await getDocs(query(collection(db, "solicitacoes_comissao"), where("partnerId", "==", parceiroId)));
      const pendentes = pendentesSnap.docs.filter(s => s.data().origem === c.origem && s.data().status === "pendente" && (s.data().cicloPagamento || "mensal_25") === ciclo);
      const vinculados = await Promise.all(pendentes.map(async s => ({ snap: s, ids: await energiaIdsDoSaque({ id: s.id, ...s.data() } as SolicitacaoComissao) })));
      const idsPendentes = vinculados.flatMap(v => v.ids);
      if (new Set(idsPendentes).size !== idsPendentes.length) throw new Error("Há saques com contratos sobrepostos. Confira antes de pagar.");
      const agora = new Date().toISOString();
      await runTransaction(db, async tx => {
        const saqueSnaps = await Promise.all(vinculados.map(v => tx.get(v.snap.ref)));
        const leadSnaps = await Promise.all(elegiveis.map((l: any) => tx.get(doc(db, "leads_energia", l.id))));
        const leadMap = new Map(leadSnaps.map(s => [s.id, s]));
        const totalAtual = leadSnaps.reduce((sum, snap) => sum + Math.round(Number(snap.data()?.[c.valor] || 0) * 100), 0);
        if (totalAtual !== Math.round(total * 100)) throw new Error("O valor das comissões mudou. Confira antes de pagar.");
        for (let i = 0; i < vinculados.length; i++) {
          const saque = saqueSnaps[i].data();
          const { ids } = vinculados[i];
          if (!saque || saque.status !== "pendente" || saque.origem !== c.origem || saque.partnerId !== parceiroId || (saque.cicloPagamento || "mensal_25") !== ciclo || JSON.stringify(saque.detalhes?.leadIds || ids) !== JSON.stringify(ids) || ids.some(id => !leadMap.has(id))) throw new Error("O saque mudou ou inclui contratos fora deste pagamento. Atualize o painel.");
          const valor = ids.reduce((sum, id) => sum + Math.round(Number(leadMap.get(id)?.data()?.[c.valor] || 0) * 100), 0);
          if (valor !== Math.round(Number(saque.valor) * 100)) throw new Error("O valor de um saque não corresponde aos contratos. Confira antes de pagar.");
        }
        for (const snap of leadSnaps) {
          const lead = snap.data();
          const status = lead?.[c.status] || "acumulada";
          if (!lead || lead[c.dono] !== parceiroId || cicloDoLead(lead) !== ciclo || !liquidavelPelaMesa(visaoComissao(lead, tipo)) || !["acumulada", "solicitada"].includes(status) || (status === "solicitada" && !idsPendentes.includes(snap.id)) || (status === "acumulada" && idsPendentes.includes(snap.id))) {
            throw new Error("Uma comissão mudou ou possui saque sem vínculo confirmado. Atualize o painel.");
          }
          if (status === "solicitada" && !vinculados.some(v => v.ids.includes(snap.id) && lead[c.solicitadaEm] === v.snap.data().dataSolicitacao)) throw new Error("A solicitação deste contrato mudou. Atualize o painel.");
        }
        for (const snap of saqueSnaps) tx.update(snap.ref, { status: "pago", dataPagamento: agora, comprovante: "Pagamento direto registrado pela Mesa PROSFEC" });
        // O bônus de rede não gera movimentação no contrato do vendedor.
        for (const snap of leadSnaps) tx.update(snap.ref, tipo === "rede"
          ? { [c.status]: "paga", [c.pagaEm]: agora }
          : { comissaoStatus: "paga", comissaoPagaEm: agora, atualizadoEm: agora, ultimaMovimentacaoMesaEm: agora, ultimaMovimentacaoMesaTexto: "Comissão paga pela Mesa PROSFEC" });
      });
      const ids = new Set(elegiveis.map((l: any) => l.id));
      setLeadsEnergia(prev => prev.map((l: any) =>
        ids.has(l.id) ? (tipo === "rede" ? { ...l, [c.status]: "paga", [c.pagaEm]: agora } : { ...l, comissaoStatus: "paga", comissaoPagaEm: agora, ultimaMovimentacaoMesaEm: agora }) : l
      ));
      setComissoes(prev => prev.map(s => pendentes.some(p => p.id === s.id) ? { ...s, status: "pago", dataPagamento: agora } : s));
      toast.success(`Pagamento de ${formatCurrencyBRL(total)} registrado para ${parceiroNome}.`);
    } catch (error) {
      console.error("Erro ao liquidar ciclo de energia:", error);
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar o pagamento.");
    } finally {
      setEnergiaSavingId(null);
    }
  };




  // Chamado novo do parceiro ainda não lido pela Mesa (persistido no lead, compartilhado entre a equipe)
  const energiaNovidadeParceiro = (lead: any) => {
    if (!lead?.ultimaMovimentacaoParceiroEm) return false;
    const visto = lead.vistoPeloAdmEm ? new Date(lead.vistoPeloAdmEm).getTime() : 0;
    return new Date(lead.ultimaMovimentacaoParceiroEm).getTime() > visto;
  };

  const marcarEnergiaVistoAdm = async (lead: any) => {
    if (!energiaNovidadeParceiro(lead)) return;
    const agora = new Date().toISOString();
    setLeadsEnergia(prev => prev.map((l: any) => l.id === lead.id ? { ...l, vistoPeloAdmEm: agora } : l));
    try {
      await updateDoc(doc(db, "leads_energia", lead.id), { vistoPeloAdmEm: agora });
    } catch (error) {
      console.error("Erro ao marcar chamado como lido:", error);
    }
  };

  const handleAddEnergiaNota = async (leadId: string) => {
    const arquivo = energiaAnexoDraft[leadId] || null;
    const linkBruto = (energiaLinkDraft[leadId] || "").trim();
    const linkAssinatura = linkBruto ? normalizarLinkAssinatura(linkBruto) : null;
    if (linkBruto && !linkAssinatura) { toast.error("Informe um link válido começando com https://"); return; }
    const texto = (energiaNotaDraft[leadId] || "").trim() || (linkAssinatura ? "Link de assinatura do contrato" : arquivo ? "Documento anexado pela Mesa" : "");
    if (!texto) return;
    setEnergiaSavingId(leadId);
    try {
      const agora = new Date().toISOString();
      const alvo = leadsEnergia.find((l: any) => l.id === leadId);
      const novaNota: any = { texto, autor: "Mesa PROSFEC", papel: "adm", data: agora, ...(energiaNotaInterna[leadId] ? { interna: true } : {}) };
      if (linkAssinatura) novaNota.linkAssinatura = linkAssinatura;
      if (arquivo) {
        const ext = (arquivo.name.split(".").pop() || "").toLowerCase();
        const path = `documentos_energia/${leadId}/chamado_${Date.now()}.${ext}`;
        const r = storageRef(storage, path);
        await uploadBytes(r, arquivo, { contentType: arquivo.type });
        novaNota.anexoUrl = await storageGetUrl(r);
        novaNota.anexoNome = arquivo.name;
        novaNota.anexoTipo = arquivo.type === "application/pdf" ? "pdf" : "imagem";
      }
      // Link de assinatura enviado com o lead em Atendimento: avança para Contrato enviado.
      // A coluna é conferida no banco, dentro da transação, para não mover um lead que outra pessoa já mudou.
      const notaStatus = { texto: "Link de assinatura enviado. Status atualizado para Contrato enviado.", autor: "Mesa PROSFEC", papel: "adm", data: agora };
      const leadRef = doc(db, "leads_energia", leadId);
      const novoStatus = await runTransaction(db, async tx => {
        const snap = await tx.get(leadRef);
        if (!snap.exists()) throw new Error("Lead de energia não encontrado.");
        const destino = statusAposLinkAssinatura(snap.data()?.status, !!linkAssinatura && !energiaNotaInterna[leadId]);
        tx.update(leadRef, {
          anotacoes: destino ? arrayUnion(novaNota, notaStatus) : arrayUnion(novaNota),
          atualizadoEm: agora,
          ultimaMovimentacaoMesaEm: agora,
          ultimaMovimentacaoMesaTexto: destino ? notaStatus.texto : "Nova anotação da Mesa PROSFEC",
          vistoPeloAdmEm: agora,
          ...(destino ? { status: destino, statusAtualizadoEm: agora, followupEstado: zerarFollowupEstado() } : {})
        });
        return destino;
      });
      const novasNotas = [
        ...(Array.isArray(alvo?.anotacoes) ? alvo.anotacoes : []),
        novaNota,
        ...(novoStatus ? [notaStatus] : [])
      ];
      setLeadsEnergia(prev => prev.map((l: any) =>
        l.id === leadId ? { ...l, anotacoes: novasNotas, atualizadoEm: agora, ultimaMovimentacaoMesaEm: agora, vistoPeloAdmEm: agora, ...(novoStatus ? { status: novoStatus, statusAtualizadoEm: agora, followupEstado: zerarFollowupEstado(), ultimaMovimentacaoMesaTexto: notaStatus.texto } : {}) } : l
      ));
      setEnergiaNotaDraft(prev => ({ ...prev, [leadId]: "" }));
      setEnergiaAnexoDraft(prev => ({ ...prev, [leadId]: null }));
      setEnergiaLinkDraft(prev => ({ ...prev, [leadId]: undefined }));
      toast.success(novoStatus ? "Link enviado e lead movido para Contrato enviado." : "Anotação registrada e compartilhada com o parceiro.");
    } catch (error) {
      console.error("Erro ao registrar anotação de energia:", error);
      toast.error("Não foi possível salvar a anotação.");
    } finally {
      setEnergiaSavingId(null);
    }
  };


  const handleLimparHistoricoEnergia = async (leadId: string) => {
    if (energiaLimparConfirmId !== leadId) {
      setEnergiaLimparConfirmId(leadId);
      setTimeout(() => setEnergiaLimparConfirmId(prev => (prev === leadId ? null : prev)), 4000);
      return;
    }
    setEnergiaLimparConfirmId(null);
    setEnergiaSavingId(leadId);
    try {
      const agora = new Date().toISOString();
      await runTransaction(db, async tx => {
        const r = doc(db, "leads_energia", leadId);
        const snap = await tx.get(r);
        if (!snap.exists()) throw new Error("Lead não encontrado.");
        tx.update(r, { anotacoes: [], ultimaMovimentacaoParceiroEm: null, vistoPeloAdmEm: agora, followupEstado: zerarFollowupEstado() });
      });
      setLeadsEnergia(prev => prev.map((l: any) => l.id === leadId
        ? { ...l, anotacoes: [], ultimaMovimentacaoParceiroEm: null, vistoPeloAdmEm: agora, followupEstado: zerarFollowupEstado() }
        : l));
    } catch (error) {
      console.error("Erro ao limpar histórico:", error);
      alert("Não foi possível limpar o histórico. Tente novamente.");
    } finally {
      setEnergiaSavingId(null);
    }
  };

  const handleEnviarPendenciaRapida = async (leadId: string, item: MensagemRapidaPendencia, categoria: CategoriaMensagemMesa = "pendencia") => {
    const nome = categoria === "followup" ? "Follow-up" : "Pendência";
    setEnergiaSavingId(leadId);
    try {
      const agora = new Date().toISOString();
      const notaBase = categoria === "followup" ? criarNotaFollowupMesa(item, agora) : criarNotaPendenciaMesa(item, agora);
      // Pendência que cita documentos libera o reenvio desses itens pelo link do cliente.
      const documentoManual = energiaDocumentoPendencia[leadId] || "";
      const docsLiberados: ChaveDocumentoCliente[] = categoria !== "pendencia" ? [] : documentoManual === "rgAmbos" ? ["rgFrente", "rgVerso"]
        : documentoManual in ROTULOS_DOCUMENTO ? [documentoManual as ChaveDocumentoCliente] : documentosDaPendencia(notaBase.titulo, notaBase.texto);
      const novaNota = docsLiberados.length ? { ...notaBase, documentos: docsLiberados } : notaBase;
      const leadRef = doc(db, "leads_energia", leadId);
      const resultadoPendencia = await runTransaction(db, async tx => {
        const snap = await tx.get(leadRef);
        if (!snap.exists()) throw new Error("Lead de energia não encontrado.");
        const atual = snap.data() as any;
        let proxFollowup: any = undefined;
        if (categoria === "followup") {
          const av = avaliarFollowupLead(atual, new Date(agora), configReguaFollowup);
          const motivo = av.motivo || (item.motivoFollowup as MotivoFollowupSolar | undefined) || null;
          proxFollowup = registrarFollowupTratado(atual?.followupEstado, motivo, av.ancoraEm, new Date(agora));
        }
        tx.update(leadRef, {
          anotacoes: arrayUnion(novaNota),
          atualizadoEm: agora,
          ultimaMovimentacaoMesaEm: agora,
          ultimaMovimentacaoMesaTexto: `${nome}: ${novaNota.titulo}`,
          vistoPeloAdmEm: agora,
          ...(proxFollowup ? { followupEstado: proxFollowup } : {}),
          ...(docsLiberados.length ? { documentosReenvio: { ...(atual?.documentosReenvio || {}), ...Object.fromEntries(docsLiberados.map(c => [c, { notaId: novaNota.id, em: agora }])) } } : {}),
        });
        return { followup: proxFollowup, documentosReenvio: docsLiberados.length ? { ...(atual?.documentosReenvio || {}), ...Object.fromEntries(docsLiberados.map(c => [c, { notaId: novaNota.id, em: agora }])) } : atual?.documentosReenvio };
      });
      const novoFollowupEstado = resultadoPendencia.followup;
      setLeadsEnergia(prev => prev.map((l: any) => l.id === leadId
        ? { ...l, anotacoes: [...(Array.isArray(l.anotacoes) ? l.anotacoes : []), novaNota], atualizadoEm: agora, ultimaMovimentacaoMesaEm: agora, ultimaMovimentacaoMesaTexto: `${nome}: ${novaNota.titulo}`, vistoPeloAdmEm: agora, ...(novoFollowupEstado ? { followupEstado: novoFollowupEstado } : {}), ...(resultadoPendencia.documentosReenvio ? { documentosReenvio: resultadoPendencia.documentosReenvio } : {}) }
        : l));
      if (categoria === "pendencia") setEnergiaDocumentoPendencia(prev => ({ ...prev, [leadId]: "" }));
      toast.success(`${nome} enviado ao parceiro.`);
    } catch (error) {
      console.error("Erro ao enviar pendência rápida:", error);
      toast.error(`Não foi possível enviar ${nome}.`);
      throw error;
    } finally {
      setEnergiaSavingId(null);
    }
  };

  const handleMarcarFollowupTratado = async (leadId: string, motivo: MotivoFollowupSolar | null, ancoraEm: string | null) => {
    setEnergiaSavingId(leadId);
    try {
      const agoraDate = new Date();
      const agora = agoraDate.toISOString();
      const leadRef = doc(db, "leads_energia", leadId);
      const novoEstado = await runTransaction(db, async tx => {
        const snap = await tx.get(leadRef);
        if (!snap.exists()) throw new Error("Lead de energia não encontrado.");
        const proximo = registrarFollowupTratado(snap.data()?.followupEstado, motivo, ancoraEm, agoraDate);
        tx.update(leadRef, { followupEstado: proximo, atualizadoEm: agora });
        return proximo;
      });
      setLeadsEnergia(prev => prev.map((l: any) => l.id === leadId ? { ...l, followupEstado: novoEstado, atualizadoEm: agora } : l));
      toast.success("Follow-up marcado como tratado.");
    } catch (error) {
      console.error("Erro ao marcar follow-up como tratado:", error);
      toast.error("Não foi possível atualizar o follow-up.");
    } finally {
      setEnergiaSavingId(null);
    }
  };

  const filteredLeadsEnergia = leadsEnergia.filter((l: any) => {
    const statusOk = energiaStatusFilter === "todos" || (l.status || "novo") === energiaStatusFilter;
    const termo = `${searchTerm || ""} ${energiaBusca || ""}`.toLowerCase().trim();
    const textoOk = !termo || [l.nomeEmpresa, l.razaoSocial, l.cnpj, l.telefone, l.email, l.cidade, l.parceiroNome]
      .filter(Boolean)
      .some((v: string) => String(v).toLowerCase().includes(termo));
    const parceiroOk = energiaParceiroFilter === "todos" || (l.parceiroId || "") === energiaParceiroFilter;
    const estadoOk = energiaEstadoFilter === "todos" || (l.estado || "") === energiaEstadoFilter;
    return statusOk && textoOk && parceiroOk && estadoOk;
  });

  // Listas dinâmicas para os filtros (client-side, sem índices no banco)
  const energiaParceirosLista = Array.from(
    leadsEnergia.reduce((acc: Map<string, { id: string; nome: string; total: number }>, l: any) => {
      const id = l.parceiroId || "";
      if (!id) return acc;
      const atual = acc.get(id);
      acc.set(id, { id, nome: l.parceiroNome || "Parceiro", total: (atual?.total || 0) + 1 });
      return acc;
    }, new Map()).values()
  ).sort((a, b) => a.nome.localeCompare(b.nome));

  const energiaEstadosLista = Array.from(
    new Set(leadsEnergia.map((l: any) => l.estado).filter(Boolean))
  ).sort() as string[];

  // Totais executivos da esteira solar
  const energiaConcluidos = leadsEnergia.filter((l: any) => (l.status || "novo") === "concluido");
  const energiaTotais = {
    total: leadsEnergia.length,
    atendimento: leadsEnergia.filter((l: any) => (l.status || "novo") === "atendimento").length,
    concluidos: energiaConcluidos.length,
    volumeKwh: energiaConcluidos.reduce((acc: number, l: any) => acc + (Number(l.consumoKwhMes) || 0), 0),
    comissoesQuinzena: energiaConcluidos
      .filter((l: any) => (l.comissaoStatus || "acumulada") === "acumulada")
      .reduce((acc: number, l: any) => acc + (Number(l.comissaoParceiro) || 0), 0)
  };

  const agruparEnergiaPorParceiro = (ciclo: CicloSolar, tipo: TipoComissaoSolar = "vendas") => {
    const c = CAMPOS_COMISSAO[tipo];
    return Array.from(
      energiaConcluidos.filter((l: any) => cicloDoLead(l) === ciclo && ["acumulada", "solicitada"].includes(l[c.status] || "acumulada") && Number(l[c.valor]) > 0)
        .reduce((acc: Map<string, any>, l: any) => {
          const id = l[c.dono] || "";
          if (!id) return acc;
          const atual = acc.get(id) || { id, nome: (tipo === "rede" ? l.patrocinadorNome : l.parceiroNome) || "Parceiro", contratos: 0, total: 0, liquidavel: 0, solicitado: false };
          acc.set(id, { ...atual, contratos: atual.contratos + 1, total: atual.total + Number(l[c.valor]), liquidavel: atual.liquidavel + (liquidavelPelaMesa(visaoComissao(l, tipo)) ? Number(l[c.valor]) : 0), solicitado: atual.solicitado || l[c.status] === "solicitada" });
          return acc;
        }, new Map()).values()
    ).sort((a: any, b: any) => b.total - a.total);
  };
  const energiaPagamentosPorParceiro = (["vendas", "rede"] as const).flatMap(t => CICLOS_SOLARES.flatMap(c => agruparEnergiaPorParceiro(c, t)));


  const adminNavItems = [
    { id: "leads", label: "Leads", icon: Users, badge: (loadedCollections.leads ? leads.length : serverCounts.leads) ? String(loadedCollections.leads ? leads.length : serverCounts.leads) : null, tone: "neutral" },
    {
      id: "leads_energia",
      label: "Leads Energia",
      icon: Zap,
      badge: leadsEnergia.filter((l: any) => (l.status || "novo") === "novo").length || null,
      tone: "warning"
    },
    { id: "partners", label: "Parceiros", icon: Handshake, badge: partners.length ? String(partners.length) : null, tone: "neutral" },
    ...(userRole === "admin" ? [{ id: "usinas", label: "Usinas", icon: Zap, badge: null }] : []),
    { id: "announcements", label: "Comunicados", icon: Megaphone, badge: null },
    {
      id: "recargas",
      label: "Recargas",
      icon: Coins,
      badge: (loadedCollections.recargas ? recargas.filter((r) => r.status === "pendente").length : serverCounts.recargasPendentes) || null,
      tone: "warning"
    },
    {
      id: "comissoes",
      label: "Comissões & Saques",
      icon: Receipt,
      badge: (loadedCollections.comissoes ? comissoes.filter((c) => c.status === "pendente").length : serverCounts.comissoesPendentes) || null,
      tone: "accent"
    },
    { id: "precos", label: "Preços & Serviços", icon: DollarSign, badge: null },
    { id: "servicos_contabilidade", label: "Contabilidade", icon: Calculator, badge: null }
  ];

  const activeNavLabel = adminNavItems.find((i) => i.id === activeTab)?.label || "Painel";

  const renderSidebarNav = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-none">
      <span className="block px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300/50">
        Gestão do sistema
      </span>
      {adminNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id as any);
              setSearchTerm("");
              setStatusFilter("todos");
              if (item.id === "partners") setPartnersPage(1);
              setSidebarOpen(false);
            }}
            className={`sidebar-item ${isActive ? "sidebar-item-active" : ""}`}
          >
            <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-[#00A86B]" : ""}`} strokeWidth={2} />
            <span className="flex-1 text-left truncate">{item.label}</span>
            {item.badge ? (
              <span
                className={`text-[10px] font-black px-1.5 py-0.5 rounded-md tabular ${
                  item.tone === "warning"
                    ? "bg-amber-400/20 text-amber-200"
                    : item.tone === "danger"
                    ? "bg-rose-500/20 text-rose-200"
                    : item.tone === "accent"
                    ? "bg-emerald-400/20 text-emerald-200"
                    : "bg-white/10 text-emerald-100/80"
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );

  const sidebarBrand = (
    <div className="px-5 py-5 border-b border-white/10">
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-xl bg-[#00A86B]/15 border border-[#00A86B]/30">
          <TrendingUp className="w-5 h-5 text-[#00A86B]" />
        </div>
        <div className="min-w-0">
          <p className="font-display font-extrabold text-[15px] text-white leading-none">PROSFEC</p>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300/70 mt-1">
            {userRole === "contador" ? "Área do Contador" : "Mesa de Crédito"}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300/70">
        <span className="flex h-1.5 w-1.5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00A86B] opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#00A86B]" />
        </span>
        Pronampe 2026 online
      </div>
    </div>
  );

  return (
    <div className="soft-ui pf-admin min-h-screen flex font-sans text-ink bg-slate-50 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Sidebar fixa (desktop) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col z-40 bg-[#02241a] border-r border-white/10">
        {sidebarBrand}
        {renderSidebarNav()}
        <div className="px-3 py-4 border-t border-white/10 space-y-1">
          <button
            onClick={toggleTheme}
            className="sidebar-item"
            title={theme === "dark" ? "Voltar para a aparência clara" : "Ativar aparência tecnológica"}
          >
            {theme === "dark" ? (
              <Sun className="w-[18px] h-[18px] text-amber-300" strokeWidth={2} />
            ) : (
              <Moon className="w-[18px] h-[18px]" strokeWidth={2} />
            )}
            <span className="flex-1 text-left">
              {theme === "dark" ? "Aparência: Tecnológica" : "Aparência: Clara"}
            </span>
          </button>
          <button onClick={syncActiveTab} className="sidebar-item" title="Sincronizar dados">
            <RefreshCw className={`w-[18px] h-[18px] ${loading ? "animate-spin" : ""}`} strokeWidth={2} />
            <span className="flex-1 text-left">Sincronizar</span>
          </button>
          <button onClick={handleLogout} className="sidebar-item hover:bg-rose-500/15 hover:text-rose-200">
            <LogOut className="w-[18px] h-[18px]" strokeWidth={2} />
            <span className="flex-1 text-left">Sair</span>
          </button>
        </div>
      </aside>

      {/* Gaveta mobile */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-[#02241a]/60 backdrop-blur-xs" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] flex flex-col bg-[#02241a] border-r border-white/10 animate-in slide-in-from-left duration-200">
            <button
              onClick={() => setSidebarOpen(false)}
              aria-label="Fechar menu"
              className="absolute top-4 right-3 p-1.5 rounded-lg text-emerald-200/70 hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            {sidebarBrand}
            {renderSidebarNav()}
            <div className="px-3 py-4 border-t border-white/10 space-y-1">
              <button
                onClick={toggleTheme}
                className="sidebar-item"
                title={theme === "dark" ? "Voltar para a aparência clara" : "Ativar aparência tecnológica"}
              >
                {theme === "dark" ? (
                  <Sun className="w-[18px] h-[18px] text-amber-300" strokeWidth={2} />
                ) : (
                  <Moon className="w-[18px] h-[18px]" strokeWidth={2} />
                )}
                <span className="flex-1 text-left">
                  {theme === "dark" ? "Aparência: Tecnológica" : "Aparência: Clara"}
                </span>
              </button>
              <button onClick={handleLogout} className="sidebar-item hover:bg-rose-500/15 hover:text-rose-200">
                <LogOut className="w-[18px] h-[18px]" strokeWidth={2} />
                <span className="flex-1 text-left">Sair</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Topbar */}
        <header className="soft-topbar sticky top-0 z-30 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl border-b border-line-soft dark:border-white/10">
          <div className="h-16 px-4 sm:px-6 flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 rounded-xl text-ink-muted hover:bg-surface-sunken"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-[15px] sm:text-base text-brand-primary truncate">
                {activeNavLabel}
              </h1>
              <p className="text-[11px] text-ink-muted truncate">
                {userRole === "contador" ? "Painel contábil" : "Painel executivo"} · PROSFEC
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={syncActiveTab}
                title="Sincronizar dados"
                className="h-9 px-3 rounded-xl border border-line-soft bg-white hover:border-brand-accent/40 text-ink-muted hover:text-brand-primary text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Sincronizar</span>
              </button>
              <span className="hidden md:inline-flex pill-status border-brand-accent/30 bg-brand-accent/10 text-brand-primary">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                {userRole === "contador" ? "Contador" : "Administrador"}
              </span>
              <button
                onClick={handleLogout}
                className="lg:hidden h-9 px-3 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold"
              >
                Sair
              </button>
            </div>
          </div>
        </header>

        {/* Conteúdo */}
        <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6">
          


          {/* Right Column - Main Content Card */}
          <div className="flex-grow w-full space-y-6 min-w-0">
            {/* Main Database view card */}
            <div className="bg-white/75 backdrop-blur-xl rounded-2xl shadow-[0_12px_32px_-12px_rgba(2,36,26,0.18)] border border-slate-200/90 overflow-hidden">
              
              {/* Navigation tabs inside list card */}
              <div className="border-b border-slate-100 bg-slate-50/50 p-4 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
                
                <div>
                  <h3 className="font-display font-extrabold text-sm text-[#064e3b] uppercase tracking-wider flex items-center gap-2">
                    {activeTab === "leads" && <><Users className="w-4 h-4 text-emerald-600" /> Banco de Leads</>}
                    {activeTab === "leads_energia" && <><Zap className="w-4 h-4 text-amber-500" /> Leads Energia Solar</>}
                    {activeTab === "usinas" && <><Zap className="w-4 h-4" /> Catálogo de Usinas</>}
                    {activeTab === "partners" && <><Handshake className="w-4 h-4 text-emerald-600" /> Parceiros de Negócios</>}
                    {activeTab === "announcements" && <><Megaphone className="w-4 h-4 text-emerald-600" /> Painel de Comunicados</>}
                    {activeTab === "recargas" && <><Coins className="w-4 h-4 text-emerald-600" /> Solicitações de Recarga</>}
                    {activeTab === "comissoes" && <><Receipt className="w-4 h-4 text-emerald-600" /> Painel Financeiro &amp; Solicitações de Saque de Comissões</>}
                    {activeTab === "precos" && <><DollarSign className="w-4 h-4 text-emerald-600" /> Preços de Consultas &amp; Catálogo de Serviços</>}
                    {activeTab === "servicos_contabilidade" && <><Calculator className="w-4 h-4 text-emerald-600" /> Catálogo de Serviços de Contabilidade</>}
                  </h3>
                </div>
     
                {/* Export action */}
                {activeTab !== "usinas" && activeTab !== "announcements" && activeTab !== "recargas" && activeTab !== "comissoes" && activeTab !== "precos" && activeTab !== "servicos_contabilidade" && (
                  <button
                    onClick={exportToCSV}
                    disabled={loading || (activeTab === "leads" ? leads.length === 0 : partners.length === 0)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-xs hover:shadow-sm active:scale-98 disabled:opacity-50 cursor-pointer ${
                      activeTab === "leads"
                        ? "bg-[#064e3b] hover:bg-[#047857] text-white border border-emerald-600/30"
                        : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
                    }`}
                    title={activeTab === "leads" ? "Exportar todos os dados dos leads filtrados em planilha CSV" : "Exportar dados em planilha CSV"}
                  >
                    <Download className={`w-3.5 h-3.5 ${activeTab === "leads" ? "text-emerald-300" : ""}`} />
                    <span>{activeTab === "leads" ? "Exportar Leads (CSV)" : "Exportar CSV"}</span>
                  </button>
                )}
              </div>

              {/* Filtering controls bar */}
          {activeTab !== "usinas" && activeTab !== "announcements" && activeTab !== "recargas" && activeTab !== "comissoes" && activeTab !== "precos" && activeTab !== "servicos_contabilidade" && activeTab !== "leads_energia" ? (
            <div className="p-4 bg-white border-b border-slate-100 space-y-3">
              {/* Primary Search & Quick Filter Row */}
              <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                {/* Search Input */}
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={activeTab === "leads" ? "Buscar por empresa, CNPJ, razão social ou email..." : "Buscar por parceiro, WhatsApp, email..."}
                    className="pl-9 pr-8 py-2 w-full text-xs md:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-[#00A86B] focus:bg-white/75 backdrop-blur-xl transition-all text-slate-800 placeholder:text-slate-400"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm("")}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Quick Filters for Leads */}
                {activeTab === "leads" && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                    <button
                      onClick={() => setQuickFilter("todos")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        quickFilter === "todos"
                          ? "bg-[#0A3D2E] text-white shadow-xs"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      }`}
                    >
                      Todos <span className="font-mono font-bold">({leads.length})</span>
                    </button>

                    {(() => {
                      const pendCount = leads.filter(l => l.pendente === true || l.pendencias?.status === "pendente").length;
                      if (pendCount === 0) return null;
                      return (
                        <button
                          onClick={() => setQuickFilter(quickFilter === "pendentes" ? "todos" : "pendentes")}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                            quickFilter === "pendentes"
                              ? "bg-amber-600 text-white shadow-xs"
                              : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Pendências <span className="font-mono font-bold">({pendCount})</span>
                        </button>
                      );
                    })()}

                    <button
                      onClick={() => setQuickFilter(quickFilter === "novos" ? "todos" : "novos")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        quickFilter === "novos"
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100"
                      }`}
                    >
                      Novos <span className="font-mono font-bold">({leads.filter(l => l.status === "novo").length})</span>
                    </button>

                    <button
                      onClick={() => setQuickFilter(quickFilter === "atendimento" ? "todos" : "atendimento")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        quickFilter === "atendimento"
                          ? "bg-amber-600 text-white shadow-xs"
                          : "bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100"
                      }`}
                    >
                      Em Atendimento <span className="font-mono font-bold">({leads.filter(l => l.status === "em atendimento" || l.status === "atendimento").length})</span>
                    </button>

                    <button
                      onClick={() => setQuickFilter(quickFilter === "concluidos" ? "todos" : "concluidos")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                        quickFilter === "concluidos"
                          ? "bg-[#00A86B] text-white shadow-xs"
                          : "bg-emerald-50 text-[#00A86B] border border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      Concluídos <span className="font-mono font-bold">({leads.filter(l => l.status === "concluido" || l.status === "concluído").length})</span>
                    </button>
                  </div>
                )}

                {/* Right controls: Advanced Filter Toggle & View Switcher */}
                <div className="flex items-center gap-2 shrink-0">
                  {/* Advanced Filters Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border cursor-pointer ${
                      showAdvancedFilters || (statusFilter !== "todos" || porteFilter !== "todos" || preparacaoFilter !== "todos" || etapaFilter !== "todos" || ratingFilter !== "todos")
                        ? "bg-emerald-50 text-[#0A3D2E] border-emerald-300 shadow-xs"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Filtros</span>
                    {(() => {
                      const count = (statusFilter !== "todos" ? 1 : 0) + (porteFilter !== "todos" ? 1 : 0) + (preparacaoFilter !== "todos" ? 1 : 0) + (etapaFilter !== "todos" ? 1 : 0) + (ratingFilter !== "todos" ? 1 : 0);
                      if (count > 0) {
                        return (
                          <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-bold">
                            {count}
                          </span>
                        );
                      }
                      return null;
                    })()}
                    {showAdvancedFilters ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>

                  {/* View Mode Toggle */}
                  {(activeTab === "leads" || activeTab === "partners") && (
                    <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => activeTab === "leads" ? setLeadsViewMode("grid") : setViewMode("grid")}
                        className={`py-1 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                          (activeTab === "leads" ? leadsViewMode === "grid" : viewMode === "grid") 
                            ? "bg-white text-slate-900 shadow-xs border border-slate-200/20" 
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                        title="Exibição em Cards"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Cards</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => activeTab === "leads" ? setLeadsViewMode("list") : setViewMode("list")}
                        className={`py-1 px-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                          (activeTab === "leads" ? leadsViewMode === "list" : viewMode === "list") 
                            ? "bg-white text-slate-900 shadow-xs border border-slate-200/20" 
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                        title="Exibição em Tabela"
                      >
                        <List className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tabela</span>
                      </button>
                     </div>
                   )}

                  {/* Filtro: leads com consulta executada aguardando o PDF */}
                  {activeTab === "leads" && (
                    <button
                      type="button"
                      onClick={() => { setOnlyPendingPdf(!onlyPendingPdf); setLeadsPage(1); }}
                      className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                        onlyPendingPdf
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700"
                      }`}
                      title="Mostrar apenas leads com consulta executada aguardando o relatório PDF"
                    >
                      <span className={`w-2 h-2 rounded-full ${onlyPendingPdf ? "bg-white" : "bg-rose-500 animate-pulse"}`}></span>
                      Aguardando PDF ({totalPendingPdfLeads})
                    </button>
                  )}

                  {/* Filtro: leads com movimentações recentes */}
                  {activeTab === "leads" && (
                    <button
                      type="button"
                      onClick={() => { setOnlyRecentMoves(!onlyRecentMoves); setLeadsPage(1); }}
                      className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                        onlyRecentMoves
                          ? "bg-amber-500 text-white border-amber-500"
                          : "bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700"
                      }`}
                      title="Mostrar apenas leads com movimentações recentes, das mais novas para as mais antigas"
                    >
                      <Bell className={`w-3.5 h-3.5 ${onlyRecentMoves ? "text-white" : "text-amber-500"}`} />
                      Últimas Movimentações ({totalMovimentacoesNovas})
                      {totalMovimentacoesNovas > 0 && !onlyRecentMoves && (
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                      )}
                    </button>
                  )}

                   {/* Hide Team Members Switch (Partners Only) */}
                  {activeTab === "partners" && (
                    <button
                      type="button"
                      onClick={() => setHideTeamMembers(!hideTeamMembers)}
                      className={`py-1.5 px-3 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer ${
                        hideTeamMembers
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{hideTeamMembers ? "Ocultar Equipe" : "Ver Todos"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Collapsible Advanced Filters Drawer */}
              {showAdvancedFilters && (
                <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/60 animate-in fade-in duration-200">
                  {/* Status Filter (Leads Only) */}
                  {activeTab !== "partners" && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Status</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="py-1.5 px-2.5 w-full text-xs bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-medium cursor-pointer"
                    >
                      <option value="todos">Todos os Status</option>
                      <option value="novo">Novo</option>
                      <option value="em atendimento">Em Atendimento</option>
                      <option value="concluido">Concluído</option>
                      <option value="arquivado">Arquivado</option>
                    </select>
                  </div>
                  )}

                  {/* Porte / Plano Filter */}
                  {activeTab === "leads" ? (
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Porte Empresarial</label>
                      <select
                        value={porteFilter}
                        onChange={(e) => setPorteFilter(e.target.value)}
                        className="py-1.5 px-2.5 w-full text-xs bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-medium cursor-pointer"
                      >
                        <option value="todos">Todos os Portes</option>
                        <option value="MEI">MEI</option>
                        <option value="ME">ME</option>
                        <option value="EPP">EPP</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Plano do Parceiro</label>
                      <select
                        value={porteFilter}
                        onChange={(e) => setPorteFilter(e.target.value)}
                        className="py-1.5 px-2.5 w-full text-xs bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-medium cursor-pointer"
                      >
                        <option value="todos">Todos os Planos</option>
                        <option value="STARTER">STARTER</option>
                        <option value="Executive Partner PROSFEC">Executive Partner</option>
                        <option value="MASTER PARTNER">MASTER PARTNER</option>
                      </select>
                    </div>
                  )}

                  {/* Preparation Filter (Leads Only) */}
                  {activeTab === "leads" && (
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Nível de Preparação</label>
                      <select
                        value={preparacaoFilter}
                        onChange={(e) => setPreparacaoFilter(e.target.value)}
                        className="py-1.5 px-2.5 w-full text-xs bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-medium cursor-pointer"
                      >
                        <option value="todos">Todos os Níveis</option>
                        <option value="alto">Alto</option>
                        <option value="medio">Médio</option>
                        <option value="baixo">Baixo</option>
                      </select>
                    </div>
                  )}

                  {/* Etapa Filter (Leads Only) */}
                  {activeTab === "leads" && (
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Etapa do Funil</label>
                      <select
                        value={etapaFilter}
                        onChange={(e) => setEtapaFilter(e.target.value)}
                        className="py-1.5 px-2.5 w-full text-xs bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-medium cursor-pointer truncate"
                      >
                        <option value="todos">Todas as Etapas (1 a 8)</option>
                        <option value="1">1. Dados cadastrais CNPJ</option>
                        <option value="2">2. Coleta dados Sócios</option>
                        <option value="3">3. Consulta Diagnóstica</option>
                        <option value="4">4. Assinatura Termos</option>
                        <option value="5">5. Senhas GOV / Serasa</option>
                        <option value="6">6. Estruturação Financeira Corporativa</option>
                        <option value="7">7. Operação Apta</option>
                        <option value="8">8. Crédito Aprovado/Recusado</option>
                      </select>
                    </div>
                  )}

                  {/* Esteira de Rating Filter (Leads Only) */}
                  {activeTab === "leads" && (
                    <div>
                      <label className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">Esteira de Estruturação</label>
                      <select
                        value={ratingFilter}
                        onChange={(e) => setRatingFilter(e.target.value)}
                        className="py-1.5 px-2.5 w-full text-xs bg-emerald-50 border border-emerald-200 rounded-lg focus:outline-hidden focus:border-[#00A86B] text-slate-800 font-bold cursor-pointer truncate"
                      >
                        <option value="todos">Todas as Fases</option>
                        <option value="aguardando_documentos">1. Aguardando Docs</option>
                        <option value="documentos_recebidos">2. Docs Recebidos</option>
                        <option value="em_aplicacao">3. Em Estruturação</option>
                        <option value="concluido">4. Estruturação Concluída</option>
                      </select>
                    </div>
                  )}

                  {/* Reset Filters action */}
                  <div className="sm:col-span-2 lg:col-span-5 flex justify-end items-center pt-1 border-t border-slate-200/50">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter("todos");
                        setPorteFilter("todos");
                        setPreparacaoFilter("todos");
                        setEtapaFilter("todos");
                        setRatingFilter("todos");
                        setQuickFilter("todos");
                        setSearchTerm("");
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Limpar todos os filtros
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* Error State */}
          {error && (
            <div className="p-8 text-center bg-rose-50 text-rose-800 border-b border-rose-100">
              <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
              <p className="font-bold mb-1">Falha na Conexão</p>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">{error}</p>
              <button 
                onClick={syncActiveTab}
                className="mt-4 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="p-20 text-center text-slate-500 space-y-3">
              <RefreshCw className="w-8 h-8 text-[#00A86B] mx-auto animate-spin" />
              <p className="text-sm font-semibold">Carregando dados do Firestore...</p>
            </div>
          ) : (
            <div>
              
              {/* LEADS LIST VIEW */}
              {activeTab === "leads" && (
                <>
                  {/* Visual Funnel Pipeline & Counters */}
                  {(() => {
                    const countsByStage = Array(8).fill(0).map((_, i) => {
                      const stageNum = i + 1;
                      return leads.filter(l => (l.etapa || 1) === stageNum).length;
                    });

                    const shortEtapas = [
                      "Dados CNPJ",
                      "Coleta Sócios",
                      "Diagnóstico",
                      "Assinatura",
                      "Senhas GOV",
                      "Estruturação",
                      "Operação Apta",
                      "Resultado Final"
                    ];

                    return (
                      <div className="mx-4 mt-4 mb-4 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                            <Activity className="w-5 h-5 text-[#00A86B]" strokeWidth={2} />
                            Pipeline de Vendas ({leads.length} Leads Ativos)
                          </h4>
                          {etapaFilter !== "todos" && (
                            <button
                              onClick={() => setEtapaFilter("todos")}
                              className="text-xs bg-white/75 backdrop-blur-xl hover:bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-lg border border-slate-200 transition-all cursor-pointer shadow-[0_12px_32px_-12px_rgba(2,36,26,0.18)]"
                            >
                              Mostrar Todas Etapas
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                          {shortEtapas.map((name, idx) => {
                            const stageNum = idx + 1;
                            const count = countsByStage[idx];
                            const isActive = etapaFilter === String(stageNum);
                            return (
                              <button
                                key={idx}
                                onClick={() => setEtapaFilter(isActive ? "todos" : String(stageNum))}
                                className={`p-2.5 rounded-xl border text-left transition-all duration-150 relative cursor-pointer flex flex-col justify-between min-h-[62px] ${
                                  isActive
                                    ? "bg-[#0A3D2E] text-white border-[#00A86B] shadow-xs ring-2 ring-[#00A86B]/20"
                                    : count > 0
                                      ? "bg-white hover:bg-slate-50 border-slate-200 text-slate-800"
                                      : "bg-slate-50/60 border-slate-200/60 text-slate-400 hover:border-slate-300"
                                }`}
                              >
                                <div className="flex justify-between items-center w-full">
                                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${isActive ? 'bg-[#00A86B] text-white' : 'bg-slate-100 text-slate-700'}`}>
                                    {stageNum}
                                  </span>
                                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                    isActive
                                      ? 'bg-white text-[#0A3D2E]'
                                      : count > 0 
                                        ? 'bg-emerald-50 text-[#0A3D2E] border border-emerald-200' 
                                        : 'bg-slate-100 text-slate-400'
                                  }`}>
                                    {count}
                                  </span>
                                </div>
                                <p className="text-xs font-semibold leading-tight line-clamp-1 mt-1.5" title={name}>{name}</p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Critical Action / Pending Tasks Panel */}
                  {(() => {
                    const pendingLeads = leads.filter(l => {
                      return l.pendente === true || l.pendencias?.status === "pendente";
                    });

                    if (pendingLeads.length === 0) return null;

                    return (
                      <div className="mx-4 mb-4 bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                              <AlertTriangle className="w-5 h-5" strokeWidth={2} />
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                                Atenção Requerida ({pendingLeads.length} {pendingLeads.length === 1 ? "Pendência Ativa" : "Pendências Ativas"})
                              </h4>
                              <p className="text-xs text-amber-800/80 font-normal">
                                Leads aguardando conferência documental ou validação de respostas enviadas pelo parceiro.
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setIsPendingPanelCollapsed(!isPendingPanelCollapsed)}
                            className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-white/80 hover:bg-white rounded-lg border border-amber-200 transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 shadow-xs"
                          >
                            <span>{isPendingPanelCollapsed ? "Expandir" : "Recolher"}</span>
                            {isPendingPanelCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                          </button>
                        </div>

                        {!isPendingPanelCollapsed && (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4 pt-3.5 border-t border-amber-200/80">
                            {pendingLeads.slice(0, 6).map((lead) => {
                              const isAnswered = !!lead.pendencias?.resposta;
                              return (
                                <div 
                                  key={lead.id} 
                                  className={`bg-white p-4 rounded-xl border transition-all ${
                                    isAnswered 
                                      ? "border-emerald-300 shadow-xs ring-2 ring-emerald-500/10" 
                                      : "border-slate-200 hover:border-amber-300 shadow-xs"
                                  }`}
                                >
                                  <div className="flex justify-between items-start gap-1">
                                    <div className="min-w-0 flex-1">
                                      <h5 className="font-bold text-xs text-slate-900 truncate" title={lead.razaoSocial || lead.nome}>
                                        {lead.razaoSocial || lead.nome}
                                      </h5>
                                      <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                                        Indicador: {lead.parceiroNome || partners.find(p => p.id === lead.parceiroId)?.nome || "Direto / Sem parceiro"}
                                      </p>
                                    </div>
                                    {isAnswered ? (
                                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                        RESPONDIDO
                                      </span>
                                    ) : (
                                      <span className="bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                        PENDENTE
                                      </span>
                                    )}
                                  </div>

                                  <div className="mt-2.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-slate-600">
                                    <span className="font-semibold text-[10px] uppercase text-slate-400 block mb-0.5">Motivo:</span>
                                    <span className="line-clamp-2">{lead.pendencias?.mensagem || lead.pendenciaDescricao || "Documento ou login inválido."}</span>
                                  </div>

                                  {isAnswered && (
                                    <div className="mt-2 bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100 text-xs text-emerald-900">
                                      <span className="font-semibold text-[10px] uppercase text-emerald-700 block mb-0.5">Resposta do Parceiro:</span>
                                      <span className="italic line-clamp-2">"{lead.pendencias?.resposta}"</span>
                                    </div>
                                  )}

                                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex gap-2 justify-end">
                                    <a
                                      href={buildWhatsAppUrl(lead.whatsapp, `Olá! Referente ao lead ${lead.razaoSocial || lead.nome}, precisamos verificar a seguinte pendência: ${lead.pendencias?.mensagem || lead.pendenciaDescricao || ""}`)}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-[#00A86B] hover:text-white rounded-lg border border-emerald-200 transition-all flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Phone className="w-4 h-4" strokeWidth={2} />
                                      Cobrar
                                    </a>
                                    <button
                                      onClick={() => setSelectedLead(lead)}
                                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0A3D2E] hover:bg-[#00A86B] rounded-lg transition-all duration-150 cursor-pointer shadow-xs active:scale-95"
                                    >
                                      Resolver
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                            {pendingLeads.length > 6 && (
                              <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300 flex flex-col justify-center items-center text-center">
                                <p className="text-xs font-bold text-slate-800">+{pendingLeads.length - 6} outras pendências</p>
                                <p className="text-xs text-slate-500 mt-0.5">Filtre por "Pendências" para ver todas.</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* MAIN CONTENT ACCORDING TO VIEW MODE TOGGLE */}
                  {filteredLeads.length === 0 ? (
                    <div className="py-20 px-6 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200/80 flex items-center justify-center mx-auto mb-4 text-slate-400">
                        <Users className="w-8 h-8" />
                      </div>
                      <h4 className="text-base font-bold text-slate-800">Nenhum lead encontrado</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                        Não encontramos nenhum registro correspondente aos filtros ou termo de busca aplicados.
                      </p>
                    </div>
                  ) : leadsViewMode === "grid" ? (
                    /* GRID CARDS VIEW FOR LEADS */
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                      {paginatedLeads.map((lead) => {
                        const hasActivePendency = lead.pendente === true || lead.pendencias?.status === "pendente";
                        const isAnswered = !!lead.pendencias?.resposta;
                         const stageNum = lead.etapa || 1;
                         const pdfPendentes = getPendingReports(lead);
                         const ultimaMov = getUltimaMovimentacao(lead);
                         const movNova = isMovimentacaoNova(lead);

                        return (
                          <div 
                            key={lead.id} 
                            className={`bg-white rounded-2xl border transition-all flex flex-col h-full shadow-2xs hover:shadow-md relative overflow-hidden ${
                              hasActivePendency 
                                ? isAnswered 
                                  ? "border-emerald-300 ring-2 ring-emerald-500/15" 
                                  : "border-amber-300 shadow-sm"
                                : "border-slate-200/80 hover:border-slate-300"
                            }`}
                          >
                            {/* Decorative status-based top line accent */}
                            <div className={`h-1.5 w-full ${
                              lead.status === "concluido" || lead.status === "concluído" || lead.status === "aprovado"
                                ? "bg-[#00A86B]" 
                                : lead.status === "em atendimento" || lead.status === "atendimento"
                                  ? "bg-amber-500" 
                                  : lead.status === "perdido" || lead.status === "recusado" || lead.status === "cancelado"
                                    ? "bg-rose-500"
                                    : lead.status === "arquivado" 
                                      ? "bg-slate-400" 
                                      : "bg-blue-500"
                             }`}></div>

                            {pdfPendentes > 0 && (
                              <span
                                className="absolute top-3 right-3 z-10 flex h-2.5 w-2.5"
                                title={`${pdfPendentes} consulta(s) executada(s) aguardando o relatório PDF`}
                              >
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                              </span>
                            )}

                            {ultimaMov && (onlyRecentMoves || movNova) && (
                              <div className={`mx-4 mt-3 p-2.5 rounded-xl border text-left ${
                                movNova ? "bg-amber-50 border-amber-200" : "bg-slate-50 border-slate-200"
                              }`}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`text-[9px] font-black uppercase tracking-wider ${movNova ? "text-amber-700" : "text-slate-500"}`}>
                                    {movNova ? "Nova movimentação" : "Última movimentação"}
                                  </span>
                                  <span className="text-[9px] font-semibold text-slate-500">{formatarTempoRelativo(ultimaMov.ts)}</span>
                                </div>
                                <p className="text-[11px] font-bold text-slate-700 leading-snug mt-1 line-clamp-2">{ultimaMov.resumo}</p>
                                <div className="flex items-center justify-between gap-2 mt-1">
                                  <span className="text-[10px] font-semibold text-slate-500 truncate">por {ultimaMov.autor}</span>
                                  {movNova && (
                                    <button
                                      type="button"
                                    onClick={() => void marcarMovimentacaoVista(lead)}
                                      className="text-[10px] font-bold text-amber-700 hover:text-amber-900 underline cursor-pointer shrink-0"
                                    >
                                      Marcar como visto
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}


                             {/* Header details */}
                            <div className="p-4 flex-1 space-y-2.5">
                              <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0">
                                  <h4 className="font-extrabold text-sm text-slate-900 tracking-tight line-clamp-1" title={lead.razaoSocial || lead.nome || "Não informado"}>
                                    {lead.razaoSocial || lead.nome || "Não informado"}
                                  </h4>
                                   <span className="text-[11px] text-slate-500 dark:text-zinc-500 font-mono block leading-tight">{lead.cnpj || "-"}</span>
                                   {(lead as any).origemCampanha === "clube_beneficios" && (
                                     <span className="inline-block mt-1 text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded uppercase">🎁 Clube de Benefícios</span>
                                   )}
                                   {pdfPendentes > 0 && (
                                     <span
                                       className="mt-1.5 inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md"
                                       title={`${pdfPendentes} consulta(s) executada(s) aguardando o relatório PDF`}
                                     >
                                       <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                                       PDF pendente ({pdfPendentes})
                                     </span>
                                   )}
                                 </div>

                                {/* Quick status dropdown in card */}
                                <select
                                  value={lead.status || "novo"}
                                  onChange={(e) => handleUpdateStatus(lead.id, "leads", e.target.value)}
                                  className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full cursor-pointer focus:outline-hidden transition-all shrink-0 ${getStatusBadgeClass(lead.status)}`}
                                >
                                  <option value="novo">Novo</option>
                                  <option value="em atendimento">Atendimento</option>
                                  <option value="concluido">Concluído</option>
                                  <option value="arquivado">Arquivado</option>
                                </select>
                              </div>

                              {(lead.fichaRatingCredito?.pastaDocumentosUrl || (lead as any).linkDocumentos) && (
                                <a
                                  href={lead.fichaRatingCredito?.pastaDocumentosUrl || (lead as any).linkDocumentos}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 text-[10px] font-black text-emerald-800 hover:bg-emerald-100 transition-colors"
                                  title={lead.fichaRatingCredito?.pastaDocumentosUrl || (lead as any).linkDocumentos}
                                >
                                  <span className="uppercase tracking-wider">Pasta de Documentos — Histórico</span>
                                  <span className="underline">Abrir</span>
                                </a>
                              )}

                              {/* Funnel pipeline visualization bar */}
                              <div>
                                {/* Mini-blocks progress bar */}
                                <div className="flex gap-0.5 mb-1.5">
                                  {Array(8).fill(0).map((_, i) => (
                                    <div
                                      key={i}
                                      className={`h-1 flex-1 rounded-sm transition-all ${
                                        (i + 1) <= stageNum
                                          ? "bg-[#00A86B]"
                                          : "bg-slate-200 dark:bg-white/10"
                                      }`}
                                    ></div>
                                  ))}
                                </div>

                                {/* Stage selector inside card */}
                                <select
                                  value={stageNum}
                                  onChange={(e) => handleUpdateEtapa(lead.id, Number(e.target.value))}
                                  className="w-full text-[10px] px-2 py-1 rounded-lg font-bold bg-white/75 dark:bg-white/5 backdrop-blur-xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 focus:outline-hidden cursor-pointer truncate"
                                >
                                  <option value={1}>1. Dados CNPJ</option>
                                  <option value={2}>2. Dados Sócios</option>
                                  <option value={3}>3. Diagnóstico</option>
                                  <option value={4}>4. Assinatura</option>
                                  <option value={5}>5. Senha GOV</option>
                                  <option value={6}>6. Estruturação</option>
                                  <option value={7}>7. Operação Apta</option>
                                  <option value={8}>8. Crédito Final</option>
                                </select>
                              </div>

                              {/* Financial / Attribution Info */}
                              <div className="grid grid-cols-2 gap-3 divide-x divide-slate-200/70 dark:divide-white/5">
                                <div className="min-w-0">
                                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-bold block uppercase tracking-wider">Limite Estimado</span>
                                  <span className="text-sm font-bold font-mono text-slate-900 dark:text-white truncate block">
                                    {lead.limiteEstimado ? formatCurrencyBRL(lead.limiteEstimado) : "N/D"}
                                  </span>
                                </div>
                                <div className="min-w-0 pl-3">
                                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-bold block uppercase tracking-wider">Certificado</span>
                                  <span className="truncate block mt-0.5">
                                    {lead.certificadoFileBase64 ? (
                                      <span className="pf-badge pf-badge-success text-[10px] px-2 py-0.5">Anexado</span>
                                    ) : lead.certificadoSenha ? (
                                      <span className="pf-badge pf-badge-warning text-[10px] px-2 py-0.5">Pendente</span>
                                    ) : (
                                      <span className="pf-badge pf-badge-neutral text-[10px] px-2 py-0.5">Ausente</span>
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Attribution Handshake / Directing Button */}
                              {lead.parceiroId ? (
                                partners.length > 0 && !partners.find(p => p.id === lead.parceiroId) ? (
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="shrink-0 p-1 rounded-md bg-rose-500/10">
                                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-bold block uppercase tracking-wider leading-tight">Lead órfão</span>
                                      <p className="text-xs text-rose-700 dark:text-rose-400 font-bold truncate leading-tight">
                                        {lead.parceiroNome ? `${lead.parceiroNome} (removido)` : "Parceiro removido do sistema"}
                                      </p>
                                    </div>
                                    <button
                                      onClick={() => setAssigningLead(lead)}
                                      className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer shrink-0"
                                      title="Reatribuir este lead a um Parceiro Master ativo"
                                    >
                                      Reatribuir
                                    </button>
                                  </div>
                                ) : (
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="shrink-0 p-1 rounded-md bg-emerald-500/10">
                                    <Handshake className="w-3.5 h-3.5 text-[#00A86B]" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-bold block uppercase tracking-wider leading-tight">Parceiro</span>
                                    <p className="text-xs text-slate-900 dark:text-white font-bold truncate leading-tight">
                                      {lead.parceiroNome || partners.find(p => p.id === lead.parceiroId)?.nome || "Parceiro"}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => setAssigningLead(lead)}
                                    className="text-xs font-bold text-emerald-600 dark:text-emerald-500 hover:underline cursor-pointer shrink-0"
                                    title="Alterar Parceiro Master"
                                  >
                                    Alterar
                                  </button>
                                </div>
                                )
                              ) : (
                                <button
                                  onClick={() => setAssigningLead(lead)}
                                  className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer py-1"
                                  title="Direcionar este lead para um Parceiro Master"
                                >
                                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                                  <span>Direcionar p/ Master</span>
                                </button>
                              )}

                              {/* Active pendency banner inside card */}
                              {hasActivePendency && (
                                <div className={`p-2 rounded-xl border text-[10px] ${
                                  isAnswered 
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-900" 
                                    : "bg-amber-50 border-amber-100 text-amber-900"
                                }`}>
                                  <p className="font-extrabold uppercase tracking-wider text-[8px] flex items-center gap-1">
                                    <AlertTriangle className={`w-3 h-3 ${isAnswered ? 'text-emerald-600' : 'text-amber-600'}`} />
                                    {isAnswered ? "Respondido pelo parceiro" : "Pendência Ativa"}
                                  </p>
                                  <p className="mt-0.5 line-clamp-1 font-medium italic">
                                    "{isAnswered ? lead.pendencias?.resposta : (lead.pendencias?.mensagem || lead.pendenciaDescricao)}"
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Actions footer bar */}
                            <div className="mx-4 mb-3 pt-3 border-t border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <button
                                  onClick={() => setSelectedLead(lead)}
                                  className="h-8 px-3 bg-[#0A3D2E]/10 hover:bg-[#0A3D2E] text-[#0A3D2E] dark:text-emerald-400 hover:text-white text-xs font-bold rounded-lg transition-all cursor-pointer"
                                >
                                  Operacional
                                </button>

                                <button
                                  onClick={() => abrirWorkspaceLead(lead)}
                                  className="h-8 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-bold rounded-lg transition-all cursor-pointer shrink-0 flex items-center gap-1"
                                  title="Abrir Workspace do Lead & Diagnóstico IA"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Workspace</span>
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={buildWhatsAppUrl(lead.whatsapp)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="h-8 w-8 flex items-center justify-center bg-[#25D366]/10 hover:bg-[#25D366] text-[#20ba5a] hover:text-white rounded-lg transition-all"
                                  title="Chamar no WhatsApp"
                                >
                                  <Phone className="w-3.5 h-3.5 fill-current" />
                                </a>

                                <button
                                  onClick={() => handleDeleteRecord(lead.id, "leads")}
                                  disabled={userRole === "contador"}
                                  className={`h-8 w-8 flex items-center justify-center rounded-lg transition-all ${
                                    userRole === "contador"
                                      ? "bg-slate-100 dark:bg-white/5 text-slate-300 cursor-not-allowed opacity-50"
                                      : isDeletingId === lead.id && confirmDelete
                                        ? "bg-rose-600 text-white animate-bounce cursor-pointer"
                                        : "bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 cursor-pointer"
                                  }`}
                                  title="Excluir"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* REFINED TABLE VIEW FOR LEADS */
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-100/80 text-slate-600 text-[11px] font-extrabold uppercase tracking-wider border-b border-slate-200">
                            <th className="py-3.5 px-4 font-extrabold">Empresa / Razão</th>
                            <th className="py-3.5 px-3 font-extrabold">Porte</th>
                            <th className="py-3.5 px-3 font-extrabold">Limite Est.</th>
                            <th className="py-3.5 px-3 font-extrabold">Preparação</th>
                            <th className="py-3.5 px-3 font-extrabold">Certificado</th>
                            <th className="py-3.5 px-3 font-extrabold">Etapa</th>
                            <th className="py-3.5 px-3 font-extrabold">Status</th>
                            <th className="py-3.5 px-4 text-right font-extrabold">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs md:text-sm">
                          {paginatedLeads.map((lead, idx) => (
                            <tr 
                              key={lead.id} 
                              className={`transition-colors hover:bg-emerald-50/40 ${
                                idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"
                              }`}
                            >
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {getPendingReports(lead) > 0 && (
                                    <span
                                      className="flex h-2.5 w-2.5 shrink-0"
                                      title={`${getPendingReports(lead)} consulta(s) executada(s) aguardando o relatório PDF`}
                                    >
                                      <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-rose-400 opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                                    </span>
                                  )}
                                  <div className="font-bold text-slate-900">{lead.razaoSocial || lead.nome || "Não informado"}</div>
                                  {(lead as any).origemCampanha === "clube_beneficios" && (
                                    <span className="inline-block text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.5 rounded uppercase">🎁 Clube de Benefícios</span>
                                  )}
                                  {getPendingReports(lead) > 0 && (
                                    <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0">
                                      PDF pendente ({getPendingReports(lead)})
                                    </span>
                                  )}
                                  {lead.pendencias?.resposta && (lead.pendencias?.status === "pendente" || lead.pendente) && (
                                    <span className="inline-flex items-center gap-1 bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md animate-pulse shadow-xs shrink-0" title="Parceiro respondeu à pendência!">
                                      <MessageSquare className="w-2.5 h-2.5 text-white fill-white/20" />
                                      <span>RESPONDIDO</span>
                                    </span>
                                  )}
                                  {(() => {
                                    const mov = getUltimaMovimentacao(lead);
                                     if (!mov) return null;
                                    const nova = isMovimentacaoNova(lead);
                                     if (!onlyRecentMoves && !nova) return null;
                                    return (
                                      <span className="inline-flex items-center gap-1 shrink-0">
                                        <span
                                          className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border shrink-0 ${
                                            nova ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-slate-50 text-slate-600 border-slate-200"
                                          }`}
                                          title={`${mov.resumo} — por ${mov.autor}`}
                                        >
                                          <Bell className="w-2.5 h-2.5" />
                                          <span className="normal-case tracking-normal font-bold">{mov.resumo}</span>
                                          <span className="font-semibold text-slate-500 normal-case tracking-normal">· {formatarTempoRelativo(mov.ts)}</span>
                                        </span>
                                        {nova && (
                                          <button
                                            type="button"
                                             onClick={() => void marcarMovimentacaoVista(lead)}
                                            className="text-[9px] font-bold text-amber-700 hover:text-amber-900 underline cursor-pointer shrink-0"
                                            title="Marcar esta movimentação como vista"
                                          >
                                            Marcar como visto
                                          </button>
                                        )}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="text-[11px] text-slate-500 font-mono mt-0.5">{lead.cnpj || "-"}</div>
                                {lead.parceiroId ? (
                                  <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-[#0A3D2E] bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-md w-max" title="Lead indicado por parceiro">
                                    <Handshake className="w-3 h-3 text-[#00A86B] shrink-0" />
                                    <span>{lead.parceiroNome || partners.find(p => p.id === lead.parceiroId)?.nome || "Parceiro PROSFEC"}</span>
                                    <button
                                      onClick={() => setAssigningLead(lead)}
                                      className="ml-1 text-[9px] text-amber-700 hover:text-amber-900 underline font-bold cursor-pointer"
                                      title="Reatribuir lead para outro Parceiro Master"
                                    >
                                      Alterar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setAssigningLead(lead)}
                                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-1.5 py-0.5 rounded-md transition-all shadow-2xs cursor-pointer"
                                    title="Direcionar este lead para um Parceiro Master"
                                  >
                                    <UserPlus className="w-3 h-3 text-amber-600 shrink-0" />
                                    <span>Direcionar p/ Master</span>
                                  </button>
                                )}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className="bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-md">
                                  {lead.porte || "N/A"}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap font-bold font-mono text-[#0A3D2E]">
                                {lead.limiteEstimado ? formatCurrencyBRL(lead.limiteEstimado) : "Simulação Indisp."}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <span className={`text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md ${getPreparationBadgeClass(lead.nivelPreparacao)}`}>
                                  {lead.nivelPreparacao || "-"}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                {lead.certificadoFileBase64 ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 border border-emerald-200 text-[#00A86B] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md" title={lead.certificadoFileName}>
                                    <FileText className="w-3 h-3 shrink-0" />
                                    <span>Anexado</span>
                                  </span>
                                ) : lead.certificadoSenha ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 border border-amber-200 text-amber-700 font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md" title="Senha informada mas arquivo pendente">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    <span>Pendente</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] bg-slate-100 border border-slate-200 text-slate-500 font-medium uppercase tracking-wider px-2 py-0.5 rounded-md">
                                    <span>Ausente</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <select
                                  value={lead.etapa || 1}
                                  onChange={(e) => handleUpdateEtapa(lead.id, Number(e.target.value))}
                                  className="text-[11px] px-2 py-1 rounded-lg font-bold cursor-pointer focus:outline-hidden bg-white/75 backdrop-blur-xl border border-slate-200 text-slate-700 hover:bg-slate-50 max-w-[125px] truncate"
                                >
                                  <option value={1}>1. Dados CNPJ</option>
                                  <option value={2}>2. Sócios</option>
                                  <option value={3}>3. Diagnóstico</option>
                                  <option value={4}>4. Assinatura</option>
                                  <option value={5}>5. Senha Gov</option>
                                  <option value={6}>6. Estruturação</option>
                                  <option value={7}>7. Apto</option>
                                  <option value={8}>8. Aprovado/Recusado</option>
                                </select>
                              </td>
                              <td className="py-3.5 px-3 whitespace-nowrap">
                                <select
                                  value={lead.status || "novo"}
                                  onChange={(e) => handleUpdateStatus(lead.id, "leads", e.target.value)}
                                  className={`text-[11px] uppercase tracking-wider font-semibold px-2.5 py-1 rounded-md cursor-pointer focus:outline-hidden transition-all ${getStatusBadgeClass(lead.status)}`}
                                >
                                  <option value="novo">Novo</option>
                                  <option value="em atendimento">Atendimento</option>
                                  <option value="concluido">Concluído</option>
                                  <option value="arquivado">Arquivado</option>
                                </select>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-right space-x-1.5">
                                <button
                                  onClick={() => setSelectedLead(lead)}
                                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-[#0A3D2E] text-slate-700 hover:text-white rounded-lg font-bold transition-all cursor-pointer"
                                >
                                  Operacional
                                </button>

                                <button
                                  onClick={() => abrirWorkspaceLead(lead)}
                                  className="px-2 py-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                  title="Abrir Workspace do Lead & Diagnóstico IA"
                                >
                                  <Sparkles className="w-3 h-3 text-amber-600" />
                                  <span>Workspace</span>
                                </button>


                                <a
                                  href={buildWhatsAppUrl(lead.whatsapp)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center justify-center p-1.5 bg-[#25D366]/10 hover:bg-[#25D366] text-[#20ba5a] hover:text-white rounded-lg transition-all"
                                  title="Falar no WhatsApp"
                                >
                                  <Phone className="w-3.5 h-3.5 fill-current" />
                                </a>

                                <button
                                  onClick={() => handleDeleteRecord(lead.id, "leads")}
                                  disabled={userRole === "contador"}
                                  className={`p-1.5 rounded-lg transition-all inline-flex items-center ${
                                    userRole === "contador"
                                      ? "bg-slate-100 text-slate-300 cursor-not-allowed opacity-60"
                                      : isDeletingId === lead.id && confirmDelete 
                                        ? "bg-rose-600 text-white animate-bounce cursor-pointer" 
                                        : "bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                  }`}
                                  title={userRole === "contador" ? "Acesso restrito para contador" : isDeletingId === lead.id && confirmDelete ? "Clique novamente para Confirmar Exclusão" : "Excluir Registro"}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Leads Pagination */}
                  {filteredLeads.length > itemsPerPage && (
                    <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-100 rounded-b-2xl">
                      <div className="text-xs text-slate-500 font-medium">
                        Mostrando <span className="font-bold font-mono text-slate-700">{((leadsPage - 1) * itemsPerPage) + 1}</span> a{" "}
                        <span className="font-bold font-mono text-slate-700">{Math.min(leadsPage * itemsPerPage, filteredLeads.length)}</span> de{" "}
                        <span className="font-bold font-mono text-slate-700">{filteredLeads.length}</span> leads
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setLeadsPage(prev => Math.max(prev - 1, 1))}
                          disabled={leadsPage === 1}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white/75 backdrop-blur-xl hover:bg-slate-50 rounded-lg border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                        >
                          Anterior
                        </button>
                        {[...Array(Math.ceil(filteredLeads.length / itemsPerPage))].map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setLeadsPage(i + 1)}
                            className={`px-3 py-1.5 text-xs font-bold font-mono rounded-lg transition-all cursor-pointer ${
                              leadsPage === i + 1
                                ? "bg-[#0A3D2E] text-white"
                                : "text-slate-600 bg-white hover:bg-slate-50 border border-slate-200"
                            }`}
                          >
                            {i + 1}
                          </button>
                        ))}
                        <button
                          onClick={() => setLeadsPage(prev => Math.min(prev + 1, Math.ceil(filteredLeads.length / itemsPerPage)))}
                          disabled={leadsPage === Math.ceil(filteredLeads.length / itemsPerPage)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white/75 backdrop-blur-xl hover:bg-slate-50 rounded-lg border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                        >
                          Próximo
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ⚡ LEADS ENERGIA SOLAR */}
              {activeTab === "leads_energia" && (
                <div className="energy-crm-workspace p-4 md:p-6 space-y-4">
                  <div className="flex justify-end">
                    {userRole === "admin" && (
                      <button
                        type="button"
                        disabled={unificandoPerfisEnergia}
                        onClick={handleUnificarPerfisEnergia}
                        className="mr-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${unificandoPerfisEnergia ? "animate-spin" : ""}`} /> {unificandoPerfisEnergia ? "Atualizando..." : "Atualizar perfis antigos"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(URL_ACESSO_ENERGY);
                        toast.success("Link de cadastro da PROSFEC Energy copiado!");
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" /> Copiar Link de Cadastro Energy
                    </button>
                  </div>
                  {/* Totais executivos */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    {[
                      { label: "Total de Leads", valor: String(energiaTotais.total), cor: "text-slate-800" },
                      { label: "Em Atendimento", valor: String(energiaTotais.atendimento), cor: "text-blue-700" },
                      { label: "Contratos Concluídos", valor: String(energiaTotais.concluidos), cor: "text-emerald-700" },
                      { label: "Cancelados", valor: String(leadsEnergia.filter((l: any) => ["arquivado", "cancelado"].includes(l.status)).length), cor: "text-slate-500" },
                      { label: "Consumo Negociado", valor: `${energiaTotais.volumeKwh.toLocaleString("pt-BR")} kWh/mês`, cor: "text-slate-800" }
                    ].map(card => (
                      <div key={card.label} className="energy-crm-surface border rounded-2xl p-3">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wide">{card.label}</p>
                        <p className={`font-black text-base mt-0.5 tabular-nums ${card.cor}`}>{card.valor}</p>
                      </div>
                    ))}
                  </div>

                  {/* Sub-abas */}
                  <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-xl gap-1">
                    {[
                      { key: "kanban", label: "Funil Kanban de Leads", icon: <Zap className="w-3.5 h-3.5" /> },
                      { key: "ciclo", label: "Ciclo & Comissões", icon: <DollarSign className="w-3.5 h-3.5" /> },
                      { key: "ranking", label: "Ranking & Desempenho", icon: <Trophy className="w-3.5 h-3.5" /> }
                    ].map(t => (
                      <button
                        key={t.key}
                        onClick={() => setEnergiaSubTab(t.key as "kanban" | "ciclo" | "ranking")}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                          energiaSubTab === t.key ? "bg-white text-slate-900 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {t.icon} {t.label}
                        {t.key === "ciclo" && energiaPagamentosPorParceiro.length > 0 && (
                          <span className="ml-0.5 bg-amber-500 text-white rounded-full px-1.5 text-[9px] tabular-nums">{energiaPagamentosPorParceiro.length}</span>
                        )}
                      </button>
                    ))}
                  </div>

                  {energiaSubTab === "ranking" && <RankingEquipeEnergia partners={partners} leads={leadsEnergia} />}

                  {energiaSubTab === "ciclo" && (
                    <div className="space-y-3">
                      {(["vendas", "rede"] as const).map(tipo => <div key={tipo} className="space-y-3" role="group" aria-label={tipo === "rede" ? "Bônus de Rede (5%)" : "Comissões de venda própria"}>
                        <h3 className="text-sm font-extrabold text-slate-900 pt-1">{tipo === "rede" ? "Bônus de Rede (5%) — indicadores" : "Comissões de venda própria"}</h3>
                        {CICLOS_SOLARES.map(ciclo => {
                        const grupos = agruparEnergiaPorParceiro(ciclo, tipo);
                        const salvando = (id: string) => energiaSavingId === (tipo === "rede" ? `rede:${id}` : id);
                        return <section key={ciclo} className="rounded-2xl border border-energy-portal-line bg-energy-portal-surface p-4 text-energy-portal-ink space-y-3">
                          <h4 className="font-bold">Ciclo {NOMES_CICLOS[ciclo]}</h4>
                          <p className="text-sm text-energy-portal-muted">{ciclo === "semanal" ? "Vendas seg–sex; pagamento na sexta seguinte" : ciclo === "quinzenal" ? "Dias 1–15: dia 20; dias 16–fim: dia 5 seguinte" : "Fechamento dia 10; NF dia 20; pagamento dia 25"} • Próxima janela: {formatarDiaPagamento(proximaJanela(ciclo, new Date()))}</p>
                          <p className="text-sm">Total em aberto: <strong>{formatCurrencyBRL(grupos.reduce((sum, p) => sum + p.total, 0))}</strong></p>
                          {grupos.length === 0 && <p className="text-sm text-energy-portal-muted">{tipo === "rede" ? "Nenhum bônus de rede em aberto neste ciclo." : "Nenhuma comissão em aberto neste ciclo."}</p>}
                          {grupos.map(p => <div key={p.id} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-xl bg-energy-portal-soft p-3">
                            <div className="min-w-0"><p className="font-semibold truncate">{p.nome}</p><p className="text-xs">{p.contratos} contrato(s) • Total: {formatCurrencyBRL(p.total)} • A liquidar: {formatCurrencyBRL(p.liquidavel)}{p.solicitado ? " • Saque solicitado" : ""}</p></div>
                            <button onClick={() => handleLiquidarCicloEnergia(p.id, p.nome, ciclo, tipo)} disabled={p.liquidavel <= 0 || salvando(p.id) || userRole === "contador"} className="rounded-lg bg-energy-portal-action text-energy-portal-inverse px-3 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer">{salvando(p.id) ? "Registrando..." : tipo === "rede" ? `Liquidar bônus ${NOMES_CICLOS[ciclo]}` : `Liquidar ${NOMES_CICLOS[ciclo]}`}</button>
                          </div>)}
                        </section>;
                        })}
                      </div>)}
                    </div>
                  )}

                  {fichaEnergiaLeadId && leadsEnergia.find((l: any) => l.id === fichaEnergiaLeadId) && (
                    <FichaLeadErrorBoundary key={fichaEnergiaLeadId} onClose={() => setFichaEnergiaLeadId(null)}>
                    <FichaLeadEnergiaModal
                      lead={leadsEnergia.find((l: any) => l.id === fichaEnergiaLeadId)}
                      podeEditar={false}
                      onClose={() => setFichaEnergiaLeadId(null)}
                    />
                    </FichaLeadErrorBoundary>
                  )}
                  {energiaSubTab === "kanban" && (
                  <>
                  {/* Barra de filtros */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="text"
                      value={energiaBusca}
                      onChange={(e) => setEnergiaBusca(e.target.value)}
                      placeholder="Buscar por empresa, CNPJ, cidade ou parceiro..."
                      className="flex-1 min-w-[220px] px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                    />
                    <select
                      value={energiaParceiroFilter}
                      onChange={(e) => setEnergiaParceiroFilter(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      <option value="todos">Todos os parceiros</option>
                      {energiaParceirosLista.map(p => (
                        <option key={p.id} value={p.id}>{p.nome} ({p.total})</option>
                      ))}
                    </select>
                    <select
                      value={energiaEstadoFilter}
                      onChange={(e) => setEnergiaEstadoFilter(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 cursor-pointer"
                    >
                      <option value="todos">Todos os estados</option>
                      {energiaEstadosLista.map(uf => (
                        <option key={uf} value={uf}>{uf}</option>
                      ))}
                    </select>
                    <ModalConfigReguaFollowup
                      config={configReguaFollowup}
                      podeEditar={userRole === "admin"}
                      onSaved={setConfigReguaFollowup}
                    />
                  </div>



                  {filteredLeadsEnergia.length === 0 ? (
                    <div className="p-16 text-center text-slate-400">
                      <Zap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="font-bold text-slate-600">Nenhum lead de energia solar encontrado</p>
                      <p className="text-xs mt-1">Os parceiros enviam leads pelo botão ⚡ Energia Solar no Painel de Oportunidades.</p>
                    </div>
                  ) : (
                    <div className="energy-crm-board flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-1 px-1 xl:grid xl:grid-cols-6 xl:gap-2 xl:overflow-visible xl:mx-0 xl:px-0">
                      {[
                        { key: "novo", label: "Novos", dot: "bg-amber-500" },
                        { key: "atendimento", label: "Em Atendimento", dot: "bg-blue-500" },
                        { key: "contrato_enviado", label: "Contrato Enviado", dot: "bg-violet-500" },
                        { key: "em_validacao", label: "Em Validação", dot: "bg-indigo-500" },
                        { key: "concluido", label: "Concluídos", dot: "bg-emerald-500" },
                        { key: "arquivado", label: "Cancelados", dot: "bg-slate-400" }
                      ].map(col => {
                        const colLeads = filteredLeadsEnergia.filter((l: any) => {
                          const s = l.status || "novo";
                          if (col.key === "arquivado") return s === "arquivado" || s === "cancelado";
                          if (col.key === "novo") return s === "novo" || !["atendimento", "contrato_enviado", "em_validacao", "concluido", "arquivado", "cancelado"].includes(s);
                          return s === col.key;
                        }).sort((a: any, b: any) => {
                          const pa = energiaNovidadeParceiro(a), pb = energiaNovidadeParceiro(b);
                          if (pa !== pb) return pa ? -1 : 1;
                          if (pa && pb) return new Date(b.ultimaMovimentacaoParceiroEm).getTime() - new Date(a.ultimaMovimentacaoParceiroEm).getTime();
                          const fa = avaliarFollowupLead(a, agoraFollowup, configReguaFollowup);
                          const fb = avaliarFollowupLead(b, agoraFollowup, configReguaFollowup);
                          if (fa.bolinhaAzul !== fb.bolinhaAzul) return fa.bolinhaAzul ? -1 : 1;
                          if (fa.bolinhaAzul && fb.bolinhaAzul) {
                            if (fa.prioridade !== fb.prioridade) return fa.prioridade - fb.prioridade;
                            return fa.vencidoDesdeMs - fb.vencidoDesdeMs;
                          }
                          return 0;
                        });
                        return (
                    <div key={col.key} className="energy-crm-column snap-start shrink-0 w-[85vw] max-w-[340px] xl:w-auto xl:min-w-0 xl:max-w-none border rounded-2xl flex flex-col min-h-[200px]">
                      <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                          <p className="text-[11px] font-black text-slate-800 uppercase tracking-wide">{col.label}</p>
                        </div>
                        <span className="text-[10px] font-black text-slate-500 bg-white border border-slate-200 rounded-full px-2 py-0.5 tabular-nums">{colLeads.length}</span>
                      </div>
                      <div className="p-2 space-y-2.5 overflow-y-auto max-h-[75vh]">
                      {colLeads.length === 0 && (
                        <p className="text-[11px] text-slate-400 font-medium text-center py-6">Nenhum lead nesta etapa.</p>
                      )}
                      {colLeads.map((lead: any) => {
                        const status = lead.status || "novo";
                        const notas = Array.isArray(lead.anotacoes) ? lead.anotacoes : [];
                        const socios = lead.cnpjDetails?.socios || [];
                        const followupLead = avaliarFollowupLead(lead, agoraFollowup, configReguaFollowup);
                        const cardCompleto = (
                          <div key={lead.id} className="lead-dossie grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                            <div className="space-y-3 min-w-0">
                            <p className="dossie-titulo">Dossiê do cliente</p>
                            <DossieOportunidadeEnergia lead={lead} />
                            {/* Identificação */}
                            <div className="dossie-card flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-black text-sm text-slate-800 line-clamp-1">{lead.nomeEmpresa}</p>
{lead.faturaAnexada === true && (
<span className="inline-flex items-center gap-1 mt-1 bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase">⚡ Com fatura · pronto para cotação</span>
)}
                                {lead.razaoSocial && lead.razaoSocial !== lead.nomeEmpresa && (
                                  <p className="text-[11px] text-slate-500 font-semibold line-clamp-1">{lead.razaoSocial}</p>
                                )}
                                {lead.ramo && (
                                  <span className="inline-block mt-1 text-[9px] bg-slate-100 text-slate-600 font-extrabold px-1.5 py-0.5 rounded uppercase">
                                    {lead.ramo}
                                  </span>
                                )}
                                {lead.origem === "cadastro_manual" && (
                                  <span className="inline-block mt-1 ml-1 text-[9px] bg-amber-100 text-amber-700 font-extrabold px-1.5 py-0.5 rounded uppercase">
                                    Cadastro manual
                                  </span>
                                )}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <span className={`border font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase ${energiaStatusBadge(status)}`}>
                                  {ENERGIA_STATUS_OPTIONS.find(o => o.value === status)?.label || status}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEnergiaLead(lead.id, lead.nomeEmpresa)}
                                  disabled={energiaSavingId === lead.id}
                                  title="Excluir lead da base de Energia Solar"
                                  aria-label="Excluir lead da base de Energia Solar"
                                  className="cursor-pointer rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Dados cadastrais */}
                            <div className="dossie-card grid grid-cols-1 gap-2 text-[11px] text-slate-600 font-medium break-words">
                              {lead.cnpjDetails ? (
                                <FichaCnpjBotao details={lead.cnpjDetails} nome={lead.nomeEmpresa || lead.nome} endereco={lead.endereco} />
                              ) : lead.cnpj && (
                                <p className="flex items-center gap-1">
                                  <FileText className="w-3.5 h-3.5 text-slate-400" /> {lead.cnpj}
                                </p>
                              )}
                              {lead.telefone && (
                                <p className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {lead.telefone}</p>
                              )}
                              {lead.email && (
                                <p className="flex items-center gap-1 truncate"><Mail className="w-3.5 h-3.5 text-slate-400" /> {lead.email}</p>
                              )}
                              {(lead.cidade || lead.estado) && (
                                <p className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {[lead.cidade, lead.estado].filter(Boolean).join(" / ")}</p>
                              )}
                              {lead.endereco && (
                                <p className="sm:col-span-2 flex items-start gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5" /> <span className="line-clamp-2">{lead.endereco}</span></p>
                              )}
                              {lead.website && (
                                <p className="sm:col-span-2 flex items-center gap-1 truncate">
                                  <Link2 className="w-3.5 h-3.5 text-slate-400" />
                                  <a href={lead.website} target="_blank" rel="noreferrer" className="text-blue-600 font-semibold hover:underline truncate">
                                    {String(lead.website).replace(/https?:\/\/(www\.)?/, "")}
                                  </a>
                                </p>
                              )}
                            </div>


                            {/* Parceiro indicador */}
                            <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-2.5 text-[11px]">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[9px] font-black text-indigo-400 uppercase tracking-wide mb-0.5">Afiliado indicador</p>
                                  <p className="font-extrabold text-indigo-800 truncate">{lead.parceiroNome || "Sem parceiro vinculado"}</p>
                                  {lead.parceiroEmail && <p className="text-indigo-600 font-medium truncate">{lead.parceiroEmail}</p>}
                                  <p className="text-indigo-500/80 font-semibold">
                                    Indicado em {lead.criadoEm ? new Date(lead.criadoEm).toLocaleString("pt-BR") : "-"}
                                  </p>
                                </div>
                                {podeMigrarLeadEnergia(lead, userRole) && (
                                  <button
                                    type="button"
                                    onClick={() => setMigrandoEnergiaLeadId(lead.id)}
                                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-extrabold shadow-xs cursor-pointer"
                                  >
                                    <ArrowRightLeft className="w-3 h-3" />
                                    {lead.parceiroId ? "Migrar parceiro" : "Vincular parceiro"}
                                  </button>
                                )}
                              </div>
                              {Array.isArray(lead.historicoMigracoes) && lead.historicoMigracoes.length > 0 && (() => {
                                const ultima = lead.historicoMigracoes[lead.historicoMigracoes.length - 1];
                                return (
                                  <p className="mt-1.5 pt-1.5 border-t border-indigo-200/70 text-[10px] font-semibold text-indigo-700">
                                    Última migração: {ultima.deParceiroNome} → {ultima.paraParceiroNome} ({new Date(ultima.migradoEm).toLocaleDateString("pt-BR")})
                                  </p>
                                );
                              })()}
                            </div>

                            {/* Fechamento financeiro registrado */}
                            {Number(lead.comissaoParceiro) > 0 && (
                              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-[11px] flex items-center justify-between gap-2 flex-wrap">
                                <span className="font-extrabold text-emerald-800">
                                  {lead.consumoKwhMes ? `Consumo: ${Number(lead.consumoKwhMes).toLocaleString("pt-BR")} kWh/mês` : `Fatura: ${formatCurrencyBRL(Number(lead.valorFatura) || 0)}`} • Repasse: {formatCurrencyBRL(Number(lead.comissaoParceiro) || 0)}
                                </span>
                                {Array.isArray(lead.empresasFechamento) && lead.empresasFechamento.length > 0 && (
                                  <span className="flex flex-wrap gap-1 w-full">
                                    {lead.empresasFechamento.map((emp: string) => (
                                      <span key={emp} className="bg-white border border-emerald-300 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase">{emp}</span>
                                    ))}
                                  </span>
                                )}
                                <span className="bg-emerald-600 text-white font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase">
                                  {lead.comissaoStatus === "paga" ? "Paga" : lead.comissaoStatus === "solicitada" ? "Saque solicitado" : "Acumulada"}
                                </span>
                                {Number(lead.comissaoPatrocinador) > 0 && (
                                  <span className="w-full flex items-center justify-between gap-2 flex-wrap border-t border-emerald-200 pt-1.5">
                                    <span className="font-bold text-emerald-800">🤝 Bônus de rede: {formatCurrencyBRL(Number(lead.comissaoPatrocinador))} → {lead.patrocinadorNome || "indicador"}</span>
                                    {lead.comissaoPatrocinadorStatus === "paga" ? (
                                      <span className="bg-emerald-600 text-white font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase">Paga</span>
                                    ) : lead.comissaoPatrocinadorStatus === "solicitada" ? (
                                      <span className="bg-sky-600 text-white font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase">Saque solicitado</span>
                                    ) : (
                                      <button onClick={() => handleMarcarBonusRedePago(lead)} className="bg-white border border-emerald-400 text-emerald-800 font-extrabold px-2 py-0.5 rounded-full text-[9px] uppercase cursor-pointer">Marcar bônus como pago</button>
                                    )}
                                  </span>
                                )}
                              </div>
                            )}
                            </div>

                            <div className="space-y-3 min-w-0">
                            <p className="dossie-titulo">Central operacional</p>


                            {/* Formulário de conclusão */}
                            {energiaFechamentoLeadId === lead.id && (
                              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-2">
                                <p className="text-[10px] font-black text-amber-700 uppercase tracking-wide">Concluir contrato</p>
                                {energiaFechamentoIndicador && (
                                  <p className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">⚡ Indicado por: {energiaFechamentoIndicador.nome || "parceiro"} — bônus de rede de {BONUS_REDE_PCT}% ativo</p>
                                )}
                                <div className="grid grid-cols-3 gap-2">
                                  <label className="grid gap-0.5 text-[10px] font-bold text-amber-800">Tarifa (R$/kWh)
                                    <input type="text" inputMode="decimal" value={energiaFechamentoTarifa} onChange={(e) => setEnergiaFechamentoTarifa(e.target.value)} placeholder="0,85" className="px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700" />
                                  </label>
                                  <label className="grid gap-0.5 text-[10px] font-bold text-amber-800">Desconto (%)
                                    <input type="text" inputMode="decimal" value={energiaFechamentoDesconto} onChange={(e) => setEnergiaFechamentoDesconto(e.target.value)} placeholder="20" className="px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700" />
                                  </label>
                                  <label className="grid gap-0.5 text-[10px] font-bold text-amber-800">Usina fechada
                                    <select aria-label="Usina fechada" value={energiaFechamentoUsina} onChange={(e) => setEnergiaFechamentoUsina(e.target.value)} className="px-2 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700">
                                      <option value="">Outra (digitar)</option>
                                      {energiaFechamentoUsina && !nomesUsinas.includes(energiaFechamentoUsina) && <option value={energiaFechamentoUsina}>{energiaFechamentoUsina} (histórico)</option>}
                                      {nomesUsinas.map(u => <option key={u} value={u}>{u}</option>)}
                                    </select>
                                  </label>
                                </div>
                                {calculoFechamento && calculoFechamento.base > 0 && (
                                  <div className="rounded-lg bg-white border border-amber-200 px-2.5 py-2 text-[11px] text-slate-700 space-y-0.5">
                                    <p><strong>Base faturada:</strong> {formatCurrencyBRL(calculoFechamento.base)}</p>
                                    {calculoFechamento.faixa && <p><strong>Faixa:</strong> {calculoFechamento.faixa.de === 0 || calculoFechamento.faixa.de === 250 ? "De" : "Acima de"} {calculoFechamento.faixa.de.toLocaleString("pt-BR")}{calculoFechamento.faixa.ate !== null ? ` até ${calculoFechamento.faixa.ate.toLocaleString("pt-BR")}` : " (sem limite)"} {calculoFechamento.faixa.criterio === "kwh" ? "kWh" : "R$"}</p>}
                                    {calculoFechamento.pctVendedor !== null && <p><strong>Adesão do vendedor:</strong> {formatCurrencyBRL(calculoFechamento.comissaoVendedor)} ({calculoFechamento.pctVendedor}% — {energiaFechamentoUsina})</p>}
                                    {calculoFechamento.antecipacaoPct > 0 && <p><strong>Antecipação — 1º boleto pago:</strong> {formatCurrencyBRL(calculoFechamento.antecipacaoPrimeiroBoleto)} ({calculoFechamento.antecipacaoPct}%, não incluída na adesão)</p>}
                                    {calculoFechamento.recorrenciaPct > 0 && <p><strong>Recorrência estimada:</strong> {formatCurrencyBRL(calculoFechamento.recorrenciaEstimada)} ({calculoFechamento.recorrenciaPct}% sobre cada boleto pago em dia; depende do valor efetivamente quitado)</p>}
                                    {calculoFechamento.ciclo && <p><strong>Ciclo:</strong> {ROTULO_CICLO[calculoFechamento.ciclo]}</p>}
                                    {calculoFechamento.bonusRede > 0 && <p><strong>Bônus de rede:</strong> {formatCurrencyBRL(calculoFechamento.bonusRede)} ({BONUS_REDE_PCT}% para {energiaFechamentoIndicador?.nome || "o indicador"})</p>}
                                  </div>
                                )}
                                <div className={`grid gap-2 ${energiaFechamentoIndicador ? "grid-cols-3" : "grid-cols-2"}`}>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={energiaFechamentoFatura}
                                    onChange={(e) => setEnergiaFechamentoFatura(e.target.value)}
                                    placeholder="Consumo (kWh/mês)"
                                    className="px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                                  />
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={energiaFechamentoComissao}
                                    onChange={(e) => setEnergiaFechamentoComissao(e.target.value)}
                                    placeholder="Comissão do parceiro (R$)"
                                    className="px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                                  />
                                  {energiaFechamentoIndicador && (
                                    <input type="text" inputMode="decimal" aria-label="Bônus de rede (R$)" value={energiaFechamentoBonus} onChange={(e) => setEnergiaFechamentoBonus(e.target.value)} placeholder="Bônus de rede (R$)" className="px-2.5 py-1.5 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-slate-700" />
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={handleConfirmarFechamentoEnergia}
                                    disabled={energiaSavingId === lead.id}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-extrabold text-[10px] cursor-pointer disabled:opacity-50"
                                  >
                                    Confirmar Conclusão
                                  </button>
                                  <button
                                    onClick={limparFechamentoEnergia}
                                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg font-extrabold text-[10px] cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Ações */}
                            <div className="dossie-card grid grid-cols-1 gap-2">
                              <label className="grid min-w-0 gap-1 text-xs font-semibold text-simulation-ink">
                                Etapa
                                <select
                                  aria-label="Etapa do lead"
                                  value={status}
                                  onChange={(e) => handleUpdateEnergiaStatus(lead.id, e.target.value)}
                                  disabled={energiaSavingId === lead.id}
                                  className="h-10 w-full min-w-0 rounded-md border border-simulation-border bg-simulation-surface px-3 text-xs text-simulation-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-simulation-action disabled:opacity-50"
                                >
                                  {ENERGIA_STATUS_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                  ))}
                                </select>
                              </label>
                              <Button
                                variant="outline"
                                onClick={() => setFichaEnergiaLeadId(lead.id)}
                                className="simulacao-button h-auto min-h-10 w-full whitespace-normal text-xs"
                              >
                                📋 Ficha & Documentos ({fichaDocumentosEnviados(lead)}/{fichaDocumentosTotal(lead)})
                              </Button>
                              <Button
                                className="simulacao-primary h-auto min-h-10 w-full whitespace-normal text-xs"
                                disabled={["concluido", "arquivado", "cancelado"].includes(status) || !!lead.propostaEnergiaEscolhida}
                                onClick={() => setSimulacaoEnergiaLeadId(lead.id)}
                              >
                                <Zap /> Montar Proposta / Simulação
                              </Button>
                              {status === "concluido" && energiaFechamentoLeadId !== lead.id && (
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setEnergiaFechamentoLeadId(lead.id);
                                    setEnergiaFechamentoFatura(lead.consumoKwhMes ? String(lead.consumoKwhMes) : "");
                                    setEnergiaFechamentoComissao(lead.comissaoParceiro ? String(lead.comissaoParceiro) : "");
                                    setEnergiaFechamentoEmpresas(Array.isArray(lead.empresasFechamento) ? lead.empresasFechamento : []);
                                    prepararFechamentoComissoes(lead);
                                  }}
                                  className="simulacao-button h-auto min-h-10 w-full whitespace-normal text-xs"
                                >
                                  Editar valores
                                </Button>
                              )}
                            </div>


                            {/* Chat operacional */}
                            <div className="chat-op">
                              <div className="simulacao-solicitar">
                                {lead.cotacaoEnergiaStatus === "solicitada" && <p className="simulacao-muted mb-2">Cotação solicitada pelo assessor</p>}
                                {lead.propostaEnergiaEscolhida && <p className="simulacao-muted mb-2">Proposta escolhida: {lead.propostaEnergiaEscolhida.empresa}</p>}
                              </div>
                              <div className="chat-op-head">
                                <p className="flex items-center gap-1.5 flex-wrap">
                                  Chat operacional
                                  {energiaNovidadeParceiro(lead) && (
                                    <button type="button" onClick={() => marcarEnergiaVistoAdm(lead)} title="Marcar como lida" className="chat-op-nova">Nova · marcar lida</button>
                                  )}
                                  {!energiaNovidadeParceiro(lead) && followupLead.bolinhaAzul && followupLead.rotulo && (
                                    <button type="button" disabled={energiaSavingId === lead.id} onClick={() => handleMarcarFollowupTratado(lead.id, followupLead.motivo, followupLead.ancoraEm)} title={followupLead.rotulo} className="chat-op-followup">
                                      {followupLead.rotulo} · marcar tratado
                                    </button>
                                  )}
                                  {!energiaNovidadeParceiro(lead) && !followupLead.bolinhaAzul && followupLead.esgotado && followupLead.rotuloEsgotado && (
                                    <span className="chat-op-esgotado">{followupLead.rotuloEsgotado}</span>
                                  )}
                                </p>
                                {notas.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleLimparHistoricoEnergia(lead.id); }}
                                    disabled={energiaSavingId === lead.id}
                                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-extrabold cursor-pointer disabled:opacity-40 ${energiaLimparConfirmId === lead.id ? "bg-red-600 text-white" : "text-slate-400 hover:text-red-600 hover:bg-red-50"}`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    {energiaLimparConfirmId === lead.id ? "Clique para confirmar" : "Limpar"}
                                  </button>
                                )}
                              </div>
                              <LinkClienteChatEnergia lead={lead} onUpdated={u => setLeadsEnergia(prev => prev.map((l: any) => l.id === lead.id ? { ...l, ...u } : l))} />
                              {notas.length === 0 ? (
                                <p className="text-center text-xs text-slate-400 py-6">Sem movimentações registradas.</p>
                              ) : (
                                <ChatOperacionalCorpo total={notas.length}>
                                  {notas.map((nota: any, idx: number) => {
                                    if (ehSolicitacaoCotacaoSolar(nota)) return <CardSolicitacaoCotacaoEnergia key={nota.id || idx} lead={lead} nota={nota} mesa onMontar={() => setSimulacaoEnergiaLeadId(lead.id)} />;
                                    if (ehPropostaSelecionadaSolar(nota, lead)) return <CardPropostaSelecionadaEnergia key={nota.id || idx} lead={lead} nota={nota} />;
                                    if (ehPendenciaMesaSolar(nota)) return <CardPendenciaMesaEnergia key={nota.id || idx} nota={nota} />;
                                    if (ehFollowupMesaSolar(nota)) return <CardFollowupMesaEnergia key={nota.id || idx} nota={nota} />;
                                    if (nota?.tipo === "simulacao") return <CardPropostasChatEnergia key={nota.id || idx} lead={lead} ofertaIds={nota.ofertaIds} mesa pacoteId={typeof nota.id === "string" ? nota.id : undefined} onUpdated={u => setLeadsEnergia(prev => prev.map(l => l.id === lead.id ? { ...l, ...u } : l))} />;
                                    const doCliente = nota.papel === "cliente";
                                    const doParceiro = nota.papel === "parceiro";
                                    return (
                                      <div key={idx} className={`flex ${doParceiro || doCliente ? "justify-start" : "justify-end"}`}>
                                        <div className={`chat-bolha ${doCliente ? "chat-bolha-cliente" : doParceiro ? "chat-bolha-mesa" : "chat-bolha-eu"} ${nota.interna ? "chat-bolha-interna" : ""}`}>
                                          <p className="chat-bolha-autor">{nota.interna ? "🔒 Nota interna · " : ""}{doCliente ? `Cliente · ${nota.autor || "Cliente"}` : nota.autor || (doParceiro ? "Assessor" : "Mesa PROSFEC")}</p>
                                          <p className="whitespace-pre-wrap break-words">{nota.texto}</p>
                                          {nota.anexoUrl && <AnexoChamadoBotao url={nota.anexoUrl} nome={nota.anexoNome} tipo={nota.anexoTipo} />}
                                          {nota.linkAssinatura && <LinkAssinaturaChat link={nota.linkAssinatura} />}
                                          <p className="chat-bolha-hora">{nota.data ? new Date(nota.data).toLocaleString("pt-BR") : ""}</p>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </ChatOperacionalCorpo>
                              )}
                              <div className="chat-op-input chat-op-input-mesa">
                                <textarea
                                  rows={2}
                                  value={energiaNotaDraft[lead.id] || ""}
                                  onChange={(e) => setEnergiaNotaDraft(prev => ({ ...prev, [lead.id]: e.target.value }))}
                                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleAddEnergiaNota(lead.id); } }}
                                  placeholder={energiaNotaInterna[lead.id] ? "Nota interna: só a Mesa e o parceiro veem..." : "Mensagem visível ao assessor e ao cliente... (Shift+Enter pula linha)"}
                                />
                                <label title="Anexar PDF ou imagem" className="px-2 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg text-[12px] cursor-pointer shrink-0">
                                  📎
                                  <input
                                    type="file"
                                    accept="application/pdf,image/jpeg,image/png,image/webp"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0] || null;
                                      e.target.value = "";
                                      if (f && f.size > 15 * 1024 * 1024) { toast.error("Arquivo acima de 15 MB."); return; }
                                      setEnergiaAnexoDraft(prev => ({ ...prev, [lead.id]: f }));
                                    }}
                                  />
                                </label>
                                <button type="button" title="Enviar link de assinatura de contrato" onClick={() => setEnergiaLinkDraft(prev => ({ ...prev, [lead.id]: prev[lead.id] === undefined ? "" : undefined }))} className="px-2 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg text-[12px] cursor-pointer shrink-0">🔗</button>
                                <label className="chat-nota-interna chat-nota-interna-mesa">
                                  <input type="checkbox" checked={!!energiaNotaInterna[lead.id]} onChange={(e) => setEnergiaNotaInterna(prev => ({ ...prev, [lead.id]: e.target.checked }))} />
                                  <span>Nota interna <small>(o cliente não vê)</small></span>
                                </label>
                                <label className="chat-documento-pendencia">
                                  <span>Documento para reenvio na próxima pendência</span>
                                  <select value={energiaDocumentoPendencia[lead.id] || ""} onChange={e => setEnergiaDocumentoPendencia(prev => ({ ...prev, [lead.id]: e.target.value }))}>
                                    <option value="">Identificar pelo texto da mensagem</option>
                                    {documentosDoCliente(lead).map(c => <option key={c} value={c}>{ROTULOS_DOCUMENTO[c]}</option>)}
                                    <option value="rgAmbos">RG/CNH frente e verso</option>
                                  </select>
                                </label>
                                <div className="chat-mensagens-rapidas" role="group" aria-label="Mensagens rápidas da Mesa">
                                  <MensagensRapidasPendencia disabled={energiaSavingId === lead.id} onEnviar={(item) => handleEnviarPendenciaRapida(lead.id, item)} />
                                  <MensagensRapidasPendencia categoria="followup" motivoRecomendado={followupLead.motivo} disabled={energiaSavingId === lead.id} onEnviar={(item) => handleEnviarPendenciaRapida(lead.id, item, "followup")} />
                                </div>
                                <button
                                  onClick={() => handleAddEnergiaNota(lead.id)}
                                  disabled={energiaSavingId === lead.id || (!(energiaNotaDraft[lead.id] || "").trim() && !energiaAnexoDraft[lead.id] && !(energiaLinkDraft[lead.id] || "").trim())}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-extrabold text-[10px] flex items-center gap-1 cursor-pointer disabled:opacity-40"
                                >
                                  {energiaSavingId === lead.id ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />} Registrar
                                </button>
                              </div>
                              {energiaLinkDraft[lead.id] !== undefined && (
                                <div className="flex items-center gap-1.5 px-3 pb-2">
                                  <input type="url" autoFocus value={energiaLinkDraft[lead.id] || ""} onChange={(e) => setEnergiaLinkDraft(prev => ({ ...prev, [lead.id]: e.target.value }))} placeholder="Cole o link de assinatura (https://...)" className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[12px] text-slate-900 dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700" />
                                  <button type="button" onClick={() => setEnergiaLinkDraft(prev => ({ ...prev, [lead.id]: undefined }))} className="text-slate-400 hover:text-red-600 cursor-pointer text-[12px]">✕</button>
                                </div>
                              )}
                              {energiaAnexoDraft[lead.id] && (
                                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold max-w-full">
                                  <span className="truncate">📎 {energiaAnexoDraft[lead.id]!.name}</span>
                                  <button type="button" onClick={() => setEnergiaAnexoDraft(prev => ({ ...prev, [lead.id]: null }))} className="text-slate-400 hover:text-red-600 cursor-pointer">✕</button>
                                </div>
                              )}
                            </div>
                            </div>
                          </div>
                        );
                        return (
                          <React.Fragment key={lead.id}>
                            <LeadEnergiaCardCompacto
                              lead={lead}
                              novidade={energiaNovidadeParceiro(lead)}
                              followup={followupLead}
                              onOpen={() => setDetalheEnergiaLeadId(lead.id)}
                              whatsappUrl={null}
                            />
                            {detalheEnergiaLeadId === lead.id && !fichaEnergiaLeadId && (
                              <LeadEnergiaDetalheModal visualCrm titulo={lead.nomeEmpresa || "Lead"} onClose={() => setDetalheEnergiaLeadId(null)}>
                                {cardCompleto}
                              </LeadEnergiaDetalheModal>
                            )}
                            {simulacaoEnergiaLeadId === lead.id && <ModalCriarSimulacaoEnergia lead={lead} onClose={() => setSimulacaoEnergiaLeadId(null)} onUpdated={u => { setLeadsEnergia(prev => prev.map(l => l.id === lead.id ? { ...l, ...u } : l)); toast.success("Simulações enviadas ao assessor."); }} />}
                            {migrandoEnergiaLeadId === lead.id && podeMigrarLeadEnergia(lead, userRole) && (
                              <ModalMigrarLeadEnergia
                                lead={lead}
                                parceiros={partners}
                                salvando={migrandoEnergiaSalvando}
                                onClose={() => setMigrandoEnergiaLeadId(null)}
                                onConfirm={(destino) => handleMigrarLeadEnergia(lead, destino)}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                      </div>
                    </div>
                        );
                      })}
                    </div>
                  )}
                  </>
                  )}
                </div>
              )}

              {/* PARTNERS LIST TABLE */}
              {activeTab === "partners" && (
                <>
                  {filteredPartners.length === 0 ? (
                    <div className="p-16 text-center text-slate-400">
                      <Handshake className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="font-bold text-slate-600">Nenhum parceiro encontrado</p>
                      <p className="text-xs mt-1">Tente ajustar seus filtros de busca.</p>
                    </div>
                  ) : viewMode === "grid" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                      {paginatedPartners.map((partner) => {
                        const partnerLeads = leads.filter(l => l.parceiroId === partner.id);
                        const partnerLeadsEnergiaCount = leadsEnergia.filter((l: any) => l.parceiroId === partner.id).length;
                        
                        // team members
                        const isFranquia = partner.plano?.toUpperCase().includes("FRANQUIA") || partner.plano?.toUpperCase().includes("DIGITAL") || partner.plano?.toUpperCase().includes("MASTER") || partner.plano?.toUpperCase() === "PLATINUM";
                        const teamMembers = partners.filter(p => p.parentPartnerId === partner.id);
                        const teamLeads = leads.filter(l => teamMembers.some(m => m.id === l.parceiroId));
                        
                        // pendencies count
                        const pendingLeadsCount = [...partnerLeads, ...teamLeads].filter(l => l.pendente === true || l.pendencias?.status === "pendente").length;
                        
                        const sub = getSubscriptionStatus(partner);
                        
                        // initials for avatar
                        const initials = partner.nome ? partner.nome.split(" ").slice(0, 2).map(n => n[0]).join("").toUpperCase() : "P";

                        return (
                          <div key={partner.id} className="bg-white rounded-2xl border border-slate-150 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4 hover:border-emerald-500/40 relative overflow-hidden group">
                            {/* Subtle top bar decorative */}
                            <div className={`absolute top-0 left-0 right-0 h-1 ${
                              partner.plano?.toUpperCase().includes("FRANQUIA") || partner.plano?.toUpperCase().includes("DIGITAL") || partner.plano?.toUpperCase().includes("MASTER") || partner.plano?.toUpperCase() === "PLATINUM"
                                ? "bg-indigo-500"
                                : partner.plano?.toUpperCase().includes("EXECUTIVE")
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}></div>

                            {/* Header Section */}
                            <div className="flex items-start justify-between gap-3 pt-1">
                              <div className="flex items-center gap-3">
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                                  partner.plano?.toUpperCase().includes("FRANQUIA") || partner.plano?.toUpperCase().includes("DIGITAL") || partner.plano?.toUpperCase().includes("MASTER") || partner.plano?.toUpperCase() === "PLATINUM"
                                    ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                                    : partner.plano?.toUpperCase().includes("EXECUTIVE")
                                      ? "bg-amber-50 text-amber-700 border border-amber-100"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                }`}>
                                  {initials}
                                </div>
                                <div className="text-left">
                                  <h4 className="font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors line-clamp-1">{partner.nome}</h4>
                                  <div className="flex flex-wrap items-center gap-1 mt-1">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-[#0A3D2E]">
                                      {getPlanName(partner.plano)}
                                    </span>
                                    {partner.parentPartnerNome && (
                                      <span className="text-[9px] font-bold bg-slate-100 text-slate-600 px-1 py-0.2 rounded-sm border border-slate-200">
                                        Filiado a {partner.parentPartnerNome}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                            </div>

                            {/* Contact & Info */}
                            <div className="space-y-2 text-xs text-slate-600 border-t border-slate-50 pt-3 text-left">
                              <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="truncate" title={partner.email}>{partner.email}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="font-mono">{partner.whatsapp}</span>
                              </div>
                              {partner.cidade && (
                                <div className="flex items-center gap-2">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>{partner.cidade}</span>
                                </div>
                              )}
                              
                              {/* Access Status Badge inside Card */}
                              <div className="pt-1">
                                {(() => {
                                  const isConsultant = !!partner.parentPartnerId || partner.isTeamMember === true || (partner.plano && (partner.plano.toUpperCase().includes("CONSULTOR") || partner.plano.toUpperCase().includes("EQUIPE")));
                                  const isBlocked = partner.statusManual === "bloqueado" || partner.status === "bloqueado";
                                  const sub = getSubscriptionStatus(partner);

                                  if (isConsultant) {
                                    const isInactive = contaInativa(partner);

                                    if (isInactive) {
                                      return (
                                        <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-rose-100">
                                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                          Consultor Inativo
                                        </span>
                                      );
                                    }

                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-blue-100">
                                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                                        Consultor Ativo
                                      </span>
                                    );
                                  } else if (isBlocked) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-rose-100">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                        Parceiro Bloqueado
                                      </span>
                                    );
                                  } else if (sub.status === "vencida") {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-amber-200">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                                        {sub.isTrial ? "Trial Vencido" : "Licença Vencida"}
                                      </span>
                                    );
                                  } else if (sub.isTrial) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-amber-200">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                                        Teste Grátis ({sub.daysLeft}d)
                                      </span>
                                    );
                                  } else {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md border border-emerald-100">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                                        Parceiro Ativo
                                      </span>
                                    );
                                  }
                                })()}
                              </div>
                            </div>

                            {/* Balances Strip: Saldo Geral & Painel de Oportunidade */}
                            <div className="grid grid-cols-2 gap-2 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100/90 text-left">
                              <div>
                                <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Saldo Geral</span>
                                <span className="text-xs font-mono font-extrabold text-emerald-800 block truncate">
                                  {formatCurrencyBRL(
                                    partner.saldoGeral !== undefined
                                      ? Number(partner.saldoGeral)
                                      : (partner.saldoConsultas !== undefined ? Number(partner.saldoConsultas) : 0)
                                  )}
                                </span>
                              </div>
                              <div>
                                <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Painel de Oportunidade</span>
                                <span className="text-xs font-mono font-extrabold text-slate-700 block truncate">
                                  {partner.cacaLeadsCredits || 0} <span className="text-[9px] font-normal text-slate-500">buscas</span>
                                </span>
                              </div>
                            </div>

                            {/* Performance Grid */}
                            <div className="grid grid-cols-3 gap-2 border-t border-slate-50 pt-3 text-center">
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">Leads</span>
                                <span className="text-sm font-black text-slate-800">{partnerLeads.length + partnerLeadsEnergiaCount}</span>
                              </div>
                              <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                                <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">Equipe</span>
                                <span className="text-sm font-black text-slate-800">
                                  {isFranquia ? teamMembers.length : "-"}
                                </span>
                              </div>
                              <div className={`p-2 rounded-xl border transition-all ${
                                pendingLeadsCount > 0 
                                  ? "bg-amber-50 border-amber-200" 
                                  : "bg-slate-50 border-slate-100"
                              }`}>
                                <span className={`text-[9px] font-bold block uppercase tracking-wider ${pendingLeadsCount > 0 ? "text-amber-700 font-black animate-pulse" : "text-slate-400"}`}>Pendentes</span>
                                <span className={`text-sm font-black ${pendingLeadsCount > 0 ? "text-amber-700" : "text-slate-800"}`}>
                                  {pendingLeadsCount}
                                </span>
                              </div>
                            </div>

                            {/* Actions Footer */}
                            <div className="border-t border-slate-50 pt-3 flex items-center justify-between gap-2 mt-auto">
                              <button
                                type="button"
                                onClick={() => setSelectedPartner(partner)}
                                className="flex-1 py-1.5 bg-[#0A3D2E]/10 hover:bg-[#0A3D2E] text-[#0A3D2E] hover:text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-98"
                              >
                                Abrir Operação
                              </button>



                              <button
                                type="button"
                                onClick={() => openBalanceAdjust(partner)}
                                disabled={userRole === "contador"}
                                className={`p-1.5 rounded-lg border transition-all shrink-0 ${
                                  userRole === "contador"
                                    ? "bg-slate-100 text-slate-300 border-slate-100 cursor-not-allowed opacity-50"
                                    : "bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-100 cursor-pointer"
                                }`}
                                title="Ajustar Saldo"
                              >
                                <Coins className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCopyPartnerLink(partner.id)}
                                className={`p-1.5 rounded-lg border transition-all cursor-pointer shrink-0 ${
                                  copiedPartnerId === partner.id 
                                    ? "bg-emerald-600 text-white border-emerald-600" 
                                    : "bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
                                }`}
                                title="Copiar Link de Indicação"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              <a
                                href={buildWhatsAppUrl(partner.whatsapp)}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1.5 bg-[#25D366]/10 hover:bg-[#25D366] text-[#20ba5a] hover:text-white rounded-lg transition-all shrink-0 border border-[#25D366]/20"
                                title="WhatsApp"
                              >
                                <Phone className="w-3.5 h-3.5 fill-current" />
                              </a>

                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(partner.id, "parceiros")}
                                disabled={userRole === "contador"}
                                className={`p-1.5 rounded-lg border transition-all shrink-0 ${
                                  userRole === "contador"
                                    ? "bg-slate-100 text-slate-300 border-slate-100 cursor-not-allowed opacity-50"
                                    : isDeletingId === partner.id && confirmDelete 
                                      ? "bg-rose-600 text-white border-rose-600 animate-bounce cursor-pointer" 
                                      : "bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-100 cursor-pointer"
                                }`}
                                title="Excluir"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
                          <th className="py-3.5 px-4">Data / Hora</th>
                          <th className="py-3.5 px-4">Nome Parceiro</th>
                          <th className="py-3.5 px-4">E-mail / WhatsApp</th>
                          <th className="py-3.5 px-4">Cidade / UF</th>
                          <th className="py-3.5 px-4">Chave Pix</th>
                          <th className="py-3.5 px-4">Plano</th>
                          <th className="py-3.5 px-4">Saldos da Conta</th>
                          <th className="py-3.5 px-4">Situação / Acesso</th>
                          <th className="py-3.5 px-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {paginatedPartners.map((partner) => (
                          <tr key={partner.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-xs">
                              {formatDate(partner.dataCriacao)}
                            </td>
                            <td className="py-3 px-4 text-slate-900">
                              <div className="font-extrabold text-left">{partner.nome}</div>
                              {partner.parentPartnerNome ? (
                                <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-md text-[9px] font-black">
                                  ✦ Equipe: {partner.parentPartnerNome}
                                </span>
                              ) : (partner.plano?.toUpperCase().includes("FRANQUIA") || partner.plano?.toUpperCase().includes("DIGITAL") || partner.plano?.toUpperCase().includes("MASTER") || partner.plano?.toUpperCase() === "PLATINUM") ? (
                                <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-100 rounded-md text-[9px] font-black">
                                  👑 Gestor de Equipe
                                </span>
                              ) : null}
                            </td>
                            <td className="py-3 px-4 text-left">
                              <div className="font-medium text-slate-700">{partner.email}</div>
                              <div className="text-xs text-slate-500 font-mono mt-0.5">{partner.whatsapp}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-700 font-medium text-left">
                              {partner.cidade || "-"}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-600 text-left">
                              {partner.chavePix || "-"}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-left">
                              <span className="bg-amber-100 text-amber-800 font-bold text-xs px-2.5 py-0.5 rounded-full border border-amber-200">
                                {getPlanName(partner.plano)} ({getCommissionRateText(partner.plano)})
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-left">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-bold text-slate-400 uppercase">Geral:</span>
                                  <span className="font-mono font-extrabold text-emerald-800 text-xs">
                                    {formatCurrencyBRL(
                                      partner.saldoGeral !== undefined
                                        ? Number(partner.saldoGeral)
                                        : (partner.saldoConsultas !== undefined ? Number(partner.saldoConsultas) : 0)
                                    )}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-bold text-slate-400 uppercase">Buscas:</span>
                                  <span className="font-mono font-bold text-slate-700 text-xs">
                                    {partner.cacaLeadsCredits || 0}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-left">
                              {(() => {
                                const isConsultant = !!partner.parentPartnerId || partner.isTeamMember === true || (partner.plano && (partner.plano.toUpperCase().includes("CONSULTOR") || partner.plano.toUpperCase().includes("EQUIPE")));
                                const isBlocked = partner.statusManual === "bloqueado" || partner.status === "bloqueado";
                                const sub = getSubscriptionStatus(partner);

                                if (isConsultant) {
                                  const isInactive = contaInativa(partner);

                                  if (isInactive) {
                                    return (
                                      <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-full border border-rose-100">
                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                        Consultor Inativo
                                      </span>
                                    );
                                  }

                                  return (
                                    <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full border border-blue-100">
                                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                                      Consultor Ativo
                                    </span>
                                  );
                                } else if (isBlocked) {
                                  return (
                                    <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-full border border-rose-100">
                                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
                                      Parceiro Bloqueado
                                    </span>
                                  );
                                } else if (sub.status === "vencida") {
                                  return (
                                    <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-700 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-200">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                                      {sub.isTrial ? "Trial Vencido" : "Licença Vencida"}
                                    </span>
                                  );
                                } else if (sub.isTrial) {
                                  return (
                                    <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-200">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                                      Teste Grátis ({sub.daysLeft}d)
                                    </span>
                                  );
                                } else {
                                  return (
                                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full border border-emerald-100">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                      Parceiro Ativo
                                    </span>
                                  );
                                }
                              })()}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-right space-x-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedPartner(partner)}
                                className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-[#0A3D2E] text-slate-700 hover:text-white rounded-md font-bold transition-all cursor-pointer"
                              >
                                Detalhes
                              </button>

                              <button
                                type="button"
                                onClick={() => openBalanceAdjust(partner)}
                                disabled={userRole === "contador"}
                                className={`px-2.5 py-1 text-xs rounded-md font-bold transition-all ${
                                  userRole === "contador"
                                    ? "bg-slate-100 text-slate-300 cursor-not-allowed opacity-60"
                                    : "bg-amber-50 hover:bg-amber-500 hover:text-white text-amber-700 border border-amber-200 cursor-pointer"
                                }`}
                                title="Ajustar Saldo do Parceiro"
                              >
                                Ajustar Saldo
                              </button>

                              <button
                                type="button"
                                onClick={() => handleCopyPartnerLink(partner.id)}
                                className={`px-2.5 py-1 text-xs rounded-md font-bold transition-all cursor-pointer ${
                                  copiedPartnerId === partner.id 
                                    ? "bg-emerald-600 text-white animate-pulse" 
                                    : "bg-emerald-50 hover:bg-[#00A86B]/25 text-[#0A3D2E] border border-emerald-100"
                                }`}
                                title="Copiar Link de Indicação do Parceiro"
                              >
                                {copiedPartnerId === partner.id ? "Copiado!" : "Copiar Link"}
                              </button>

                              <a
                                href={buildWhatsAppUrl(partner.whatsapp)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center justify-center p-1 bg-[#25D366]/10 hover:bg-[#25D366] text-[#20ba5a] hover:text-white rounded-md transition-all"
                                title="Falar no WhatsApp"
                              >
                                <Phone className="w-4.5 h-4.5 fill-current p-0.5" />
                              </a>

                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(partner.id, "parceiros")}
                                disabled={userRole === "contador"}
                                className={`p-1.5 rounded-md transition-all inline-flex items-center ${
                                  userRole === "contador"
                                    ? "bg-slate-100 text-slate-300 cursor-not-allowed opacity-60"
                                    : isDeletingId === partner.id && confirmDelete 
                                      ? "bg-rose-600 text-white animate-bounce cursor-pointer" 
                                      : "bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                                }`}
                                title={userRole === "contador" ? "Acesso restrito para contador" : isDeletingId === partner.id && confirmDelete ? "Clique novamente para Confirmar Exclusão" : "Excluir Registro"}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  )}

                  {/* Partners Pagination */}
                  {filteredPartners.length > itemsPerPage && (
                    <div className="flex items-center justify-between px-6 py-4 bg-slate-50 border-t border-slate-100 rounded-b-2xl">
                      <div className="text-xs text-slate-500 font-medium">
                        Mostrando <span className="font-bold text-slate-700">{((partnersPage - 1) * itemsPerPage) + 1}</span> a{" "}
                        <span className="font-bold text-slate-700">{Math.min(partnersPage * itemsPerPage, filteredPartners.length)}</span> de{" "}
                        <span className="font-bold text-slate-700">{filteredPartners.length}</span> parceiros
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setPartnersPage(prev => Math.max(prev - 1, 1))}
                          disabled={partnersPage === 1}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white/75 backdrop-blur-xl hover:bg-slate-50 rounded-lg border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                        >
                          Anterior
                        </button>
                        {[...Array(Math.ceil(filteredPartners.length / itemsPerPage))].map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setPartnersPage(i + 1)}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                              partnersPage === i + 1
                                ? "bg-[#0A3D2E] text-white"
                                : "text-slate-600 bg-white hover:bg-slate-50 border border-slate-200"
                            }`}
                          >
                            {i + 1}
                          </button>
                        ))}
                        <button
                          onClick={() => setPartnersPage(prev => Math.min(prev + 1, Math.ceil(filteredPartners.length / itemsPerPage)))}
                          disabled={partnersPage === Math.ceil(filteredPartners.length / itemsPerPage)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 bg-white/75 backdrop-blur-xl hover:bg-slate-50 rounded-lg border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                        >
                          Próximo
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ANNOUNCEMENTS MANAGER VIEW */}
              {activeTab === "announcements" && (
                <div className="p-6">
                  {/* Header / Intro */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">Comunicados e Campanhas de Incentivo</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Crie e gerencie informativos ou campanhas que aparecerão na tela inicial dos seus parceiros assim que eles acessarem o portal.
                      </p>
                    </div>
                    <button
                      onClick={handleOpenNewAnnouncement}
                      className="py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 cursor-pointer self-start"
                    >
                      <Plus className="w-4 h-4" />
                      Novo Comunicado
                    </button>
                  </div>

                  {/* List of current announcements */}
                  {announcements.length === 0 ? (
                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-8 rounded-2xl text-center">
                      <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-slate-600 font-bold text-sm">Nenhum comunicado criado ainda</p>
                      <p className="text-slate-400 text-xs mt-1 mb-4">Que tal criar o seu primeiro comunicado usando um dos nossos modelos?</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {ANNOUNCEMENT_PRESETS.map((preset, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              handleOpenNewAnnouncement();
                              handleApplyPreset(preset);
                            }}
                            className="px-3 py-1.5 bg-white/75 backdrop-blur-xl border border-slate-200 hover:border-indigo-400 rounded-lg text-xs font-bold text-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3 text-indigo-500" />
                            {preset.titulo}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {announcements.map((ann) => (
                        <div
                          key={ann.id}
                          className={`bg-white border rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col relative ${
                            ann.ativo ? "border-slate-200" : "border-slate-150 opacity-70"
                          }`}
                        >
                          {/* Image preview or standard icon banner */}
                          {ann.imagemUrl ? (
                            <div className="h-40 w-full overflow-hidden bg-slate-100 relative">
                              <img
                                src={ann.imagemUrl}
                                alt={ann.titulo}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              {!ann.ativo && (
                                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center">
                                  <span className="bg-slate-800 text-slate-200 text-xs font-black px-3 py-1 rounded-full border border-slate-700 uppercase tracking-wider">
                                    Inativo / Oculto
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="h-32 bg-indigo-50 flex items-center justify-center relative">
                              <Megaphone className="w-12 h-12 text-indigo-400" />
                              {!ann.ativo && (
                                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center">
                                  <span className="bg-slate-800 text-slate-200 text-xs font-black px-3 py-1 rounded-full border border-slate-700 uppercase tracking-wider">
                                    Inativo / Oculto
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Content */}
                          <div className="p-4 flex-1 flex flex-col">
                            <div className="flex items-center justify-between mb-2">
                              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                ann.publicoAlvo === "todos" 
                                  ? "bg-slate-100 text-slate-800" 
                                  : ann.publicoAlvo === "executive" 
                                  ? "bg-amber-100 text-amber-800"
                                  : ann.publicoAlvo === "franquia"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}>
                                {ann.publicoAlvo === "todos" ? "Todos os Planos" : ann.publicoAlvo === "executive" ? "Executive Partner" : ann.publicoAlvo === "franquia" ? "Master Partner" : "Vendedor Isento"}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(ann.dataCriacao).toLocaleDateString("pt-BR")}
                              </span>
                            </div>

                            <h3 className="font-bold text-slate-800 line-clamp-1 text-sm">{ann.titulo}</h3>
                            <p className="text-xs text-slate-500 mt-1 flex-1 line-clamp-3 leading-relaxed whitespace-pre-wrap">{ann.mensagem}</p>

                            {/* CTA link preview */}
                            {ann.linkUrl && (
                              <div className="mt-3 p-2 bg-slate-50 rounded-lg border border-slate-150 flex items-center gap-2 text-[11px] text-slate-600">
                                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="font-bold shrink-0">{ann.linkTexto || "Botão"}:</span>
                                <span className="truncate text-slate-400 font-mono">{ann.linkUrl}</span>
                              </div>
                            )}

                            {/* Actions footer */}
                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                              <button
                                onClick={() => handleToggleAnnouncementActive(ann)}
                                className={`text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                                  ann.ativo
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                    : "bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200"
                                }`}
                              >
                                {ann.ativo ? "Ativo" : "Pausado"}
                              </button>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleOpenEditAnnouncement(ann)}
                                  className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition-all cursor-pointer"
                                  title="Editar"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteAnnouncement(ann.id)}
                                  disabled={userRole === "contador"}
                                  className={`p-1.5 rounded-lg transition-all ${
                                    userRole === "contador"
                                      ? "text-slate-300 cursor-not-allowed bg-slate-50 opacity-50"
                                      : "hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                                  }`}
                                  title={userRole === "contador" ? "Acesso restrito para contador" : "Excluir"}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab RECARGAS CAÇA-LEADS */}
              {activeTab === "recargas" && (
                <div className="p-6 animate-fade-in">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                        <Coins className="w-5 h-5 text-emerald-600" />
                        Aprovação de Recargas (Saldo Geral &amp; Painel de Oportunidade)
                      </h2>
                      <p className="text-slate-500 text-xs mt-1">
                        Aprove ou cancele as solicitações de recarga enviadas manualmente pelos parceiros.
                      </p>
                    </div>
                    {userRole !== "contador" && (
                      <button
                        onClick={async () => {
                          const processadas = recargas.filter((r) => r.status !== "pendente");
                          if (processadas.length === 0) return;
                          if (!window.confirm(`Deseja excluir definitivamente ${processadas.length} recarga(s) do histórico? As solicitações pendentes serão mantidas.`)) return;
                          try {
                            for (let i = 0; i < processadas.length; i += 400) {
                              const batch = writeBatch(db);
                              processadas.slice(i, i + 400).forEach((r) => batch.delete(doc(db, "recargas", r.id)));
                              await batch.commit();
                            }
                            setRecargas((prev) => prev.filter((r) => r.status === "pendente"));
                          } catch (err) {
                            console.error("Erro ao limpar histórico de recargas:", err);
                            alert("Não foi possível limpar o histórico. Tente novamente.");
                          }
                        }}
                        disabled={!recargas.some((r) => r.status !== "pendente")}
                        className="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <X className="w-3.5 h-3.5" />
                        Limpar Histórico ({recargas.filter((r) => r.status !== "pendente").length})
                      </button>
                    )}
                  </div>

                  {recargas.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Coins className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-slate-600 text-sm font-bold">Nenhuma solicitação de recarga registrada</p>
                      <p className="text-slate-400 text-xs mt-1">As solicitações enviadas pelos parceiros aparecerão aqui.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase border-b border-slate-100">
                            <th className="py-3 px-4">Parceiro</th>
                            <th className="py-3 px-4">Pacote / Buscas</th>
                            <th className="py-3 px-4">Valor</th>
                            <th className="py-3 px-4">Data Solicitação</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {recargas.map((refill) => (
                            <tr key={refill.id} className="hover:bg-slate-50/50 transition-all">
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-800">{refill.partnerNome}</div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">{refill.partnerWhatsapp || "N/A"}</div>
                              </td>
                              <td className="py-3 px-4">
                                {refill.tipo === "consultas" ? (
                                  <span className="font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 uppercase tracking-wide">
                                    Saldo Geral (Consultas / Contab.)
                                  </span>
                                ) : (
                                  <>
                                    <span className="font-black text-[#0A3D2E] bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 uppercase tracking-wide">
                                      {refill.pacote}
                                    </span>
                                    <span className="ml-2 font-medium text-slate-600">
                                      ({refill.buscas} buscas)
                                    </span>
                                  </>
                                )}
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-700">
                                {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(refill.valor)}
                              </td>
                              <td className="py-3 px-4 text-slate-500">
                                {refill.dataSolicitacao ? new Date(refill.dataSolicitacao).toLocaleString("pt-BR") : "N/A"}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  refill.status === "pendente" 
                                    ? "bg-amber-100 text-amber-800 border border-amber-200" 
                                    : refill.status === "aprovada"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                    : "bg-rose-100 text-rose-800 border border-rose-200"
                                }`}>
                                  {refill.status === "pendente" && <Clock className="w-3 h-3 animate-spin" />}
                                  {refill.status === "aprovada" && <CheckCircle className="w-3 h-3" />}
                                  {refill.status === "cancelada" && <X className="w-3 h-3" />}
                                  {refill.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {refill.status === "pendente" ? (
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      onClick={() => handleApproveRefill(refill)}
                                      disabled={userRole === "contador"}
                                      className={`px-2.5 py-1 rounded-lg text-white font-bold transition-all text-[11px] flex items-center gap-1 shrink-0 ${
                                        userRole === "contador"
                                          ? "bg-slate-300 cursor-not-allowed opacity-50"
                                          : "bg-[#00A86B] hover:bg-[#008F5A] active:scale-95 cursor-pointer animate-pulse"
                                      }`}
                                      title={userRole === "contador" ? "Acesso restrito para contador" : "Aprovar e Liberar Crédito"}
                                    >
                                      <CheckCircle className="w-3.5 h-3.5" />
                                      Aprovar
                                    </button>
                                    <button
                                      onClick={() => handleCancelRefill(refill.id)}
                                      disabled={userRole === "contador"}
                                      className={`px-2.5 py-1 rounded-lg text-slate-700 bg-white border border-slate-200 font-bold transition-all text-[11px] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 flex items-center gap-1 shrink-0 ${
                                        userRole === "contador"
                                          ? "bg-slate-300 cursor-not-allowed opacity-50"
                                          : "active:scale-95 cursor-pointer"
                                      }`}
                                      title={userRole === "contador" ? "Acesso restrito para contador" : "Recusar / Cancelar Solicitação"}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Recusar
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic">
                                    Processada {refill.dataAprovacao ? `em ${new Date(refill.dataAprovacao).toLocaleDateString("pt-BR")}` : ""}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab COMISSÕES & SAQUES FINANCEIROS DE TODA A BASE */}
              {activeTab === "comissoes" && (
                <div className="p-6 animate-fade-in space-y-6 text-left">
                  {/* Header */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-5">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 font-display">
                        <Receipt className="w-5 h-5 text-emerald-600" />
                        Desempenho &amp; Controle Financeiro de Comissões
                      </h2>
                      <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                        Gerencie todas as solicitações de saque de comissões enviadas pelos parceiros, acompanhe a compensação dos pagamentos (Pix 48h / Cartão 15 dias) e controle os pagamentos manuais via Pix.
                      </p>
                    </div>

                    <button
                      onClick={syncActiveTab}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Atualizar Dados
                    </button>
                  </div>

                  {/* Top KPI Metric Cards for Financial Overview */}
                  {(() => {
                    // Global calculations based on all leads in base with tiered and multilevel commission logic
                    let totalVolumeServicosGeral = 0;
                    let totalComissoesGeradasGeral = 0;
                    let totalComissoesLiquidadas = 0;
                    let totalComissoesAguardando = 0;
                    let totalComissoesPendentesCliente = 0;

                    leads.forEach((l) => {
                      const summary = calculateLeadMultilevelCommissions(l, partners);
                      totalVolumeServicosGeral += summary.valorTotalServicos;
                      totalComissoesGeradasGeral += summary.valorTotalComissao;
                      totalComissoesLiquidadas += summary.valorComissaoLiberadaSaque;
                      totalComissoesAguardando += summary.valorAguardandoCompensacao;
                      totalComissoesPendentesCliente += summary.valorComissaoPendente;
                    });

                    const totalSolicitacoesPendentesValor = comissoes
                      .filter(c => c.status === "pendente")
                      .reduce((acc, c) => acc + (c.valor || 0), 0);

                    const totalSolicitacoesPagasValor = comissoes
                      .filter(c => c.status === "pago")
                      .reduce((acc, c) => acc + (c.valor || 0), 0);

                    return (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                          {/* Card 1 */}
                          <div className="bg-gradient-to-br from-emerald-50 to-teal-50/40 p-4 rounded-2xl border border-emerald-200/80 shadow-2xs">
                            <div className="flex items-center justify-between text-emerald-800 mb-1">
                              <span className="text-[11px] font-black uppercase tracking-wider font-mono">Saques Pendentes</span>
                              <Clock className="w-4 h-4 text-emerald-700" />
                            </div>
                            <div className="text-xl font-black text-[#022118] font-display">
                              {formatCurrencyBRL(totalSolicitacoesPendentesValor)}
                            </div>
                            <p className="text-[10px] text-emerald-700 font-semibold mt-1">
                              {comissoes.filter(c => c.status === "pendente").length} solicitação(ões) aguardando Pix
                            </p>
                          </div>

                          {/* Card 2 */}
                          <div className="bg-white/75 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-2xs">
                            <div className="flex items-center justify-between text-slate-600 mb-1">
                              <span className="text-[11px] font-black uppercase tracking-wider font-mono">Comissões Pagas</span>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div className="text-xl font-black text-slate-900 font-display">
                              {formatCurrencyBRL(totalSolicitacoesPagasValor)}
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold mt-1">
                              {comissoes.filter(c => c.status === "pago").length} repasse(s) já liquidados via Pix
                            </p>
                          </div>

                          {/* Card 3 */}
                          <div className="bg-white/75 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-2xs">
                            <div className="flex items-center justify-between text-blue-800 mb-1">
                              <span className="text-[11px] font-black uppercase tracking-wider font-mono">Aguardando Compensação</span>
                              <Clock className="w-4 h-4 text-blue-600" />
                            </div>
                            <div className="text-xl font-black text-blue-950 font-display">
                              {formatCurrencyBRL(totalComissoesAguardando)}
                            </div>
                            <p className="text-[10px] text-blue-700 font-semibold mt-1">
                              Em compensação (Pix 48h / Cartão 15d)
                            </p>
                          </div>

                          {/* Card 4 */}
                          <div className="bg-white/75 backdrop-blur-xl p-4 rounded-2xl border border-slate-200 shadow-2xs">
                            <div className="flex items-center justify-between text-slate-600 mb-1">
                              <span className="text-[11px] font-black uppercase tracking-wider font-mono">Volume Total Serviços</span>
                              <TrendingUp className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div className="text-xl font-black text-slate-900 font-display">
                              {formatCurrencyBRL(totalVolumeServicosGeral)}
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold mt-1">
                              Potencial Total de Comissões: {formatCurrencyBRL(totalComissoesGeradasGeral)}
                            </p>
                          </div>
                        </div>

                        {/* Política de compensação */}
                        <div className="bg-slate-50 border border-slate-200/90 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="flex items-center gap-2.5">
                            <Info className="w-4 h-4 text-emerald-700 shrink-0" />
                            <div className="text-slate-700">
                              <strong className="text-slate-900">Regra de Saque &amp; Execução dos Serviços:</strong> Pix liberado após <strong>48h úteis</strong> e Cartão de Crédito após <strong>15 dias corridos</strong>. Os serviços só devem ser iniciados após o dinheiro estar disponível.
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-900 font-bold rounded-lg border border-emerald-200">Pix: 48h</span>
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-900 font-bold rounded-lg border border-blue-200">Cartão: 15d</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setComissoesFilter("todas")}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          comissoesFilter === "todas"
                            ? "bg-[#0A3D2E] text-white shadow-xs"
                            : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        Todas ({comissoes.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => setComissoesFilter("pendente")}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                          comissoesFilter === "pendente"
                            ? "bg-amber-600 text-white shadow-xs"
                            : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        <span>Pendentes</span>
                        {comissoes.filter(c => c.status === "pendente").length > 0 && (
                          <span className="bg-amber-100 text-amber-900 text-[9px] px-1.5 py-0.2 rounded-full font-black">
                            {comissoes.filter(c => c.status === "pendente").length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setComissoesFilter("pago")}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                          comissoesFilter === "pago"
                            ? "bg-emerald-700 text-white shadow-xs"
                            : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
                        }`}
                      >
                        Pagas ({comissoes.filter(c => c.status === "pago").length})
                      </button>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={comissoesSearch}
                        onChange={(e) => setComissoesSearch(e.target.value)}
                        placeholder="Buscar por parceiro, e-mail, chave PIX..."
                        className="w-full bg-white/75 backdrop-blur-xl border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* List / Table of Commission Requests */}
                  {(() => {
                    const filteredComissoes = comissoes.filter((c) => {
                      let matches = true;
                      if (comissoesFilter !== "todas") {
                        matches = c.status === comissoesFilter;
                      }
                      const q = comissoesSearch.toLowerCase().trim();
                      if (matches && q) {
                        matches = (
                          (c.partnerNome && c.partnerNome.toLowerCase().includes(q)) ||
                          (c.partnerEmail && c.partnerEmail.toLowerCase().includes(q)) ||
                          (c.partnerWhatsapp && c.partnerWhatsapp.includes(q)) ||
                          (c.chavePix && c.chavePix.toLowerCase().includes(q)) ||
                          (c.detalhes?.leadsEnvolvidos && c.detalhes.leadsEnvolvidos.some(ln => ln.toLowerCase().includes(q)))
                        );
                      }
                      return matches;
                    });

                    if (filteredComissoes.length === 0) {
                      return (
                        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                          <p className="text-slate-600 text-sm font-bold">Nenhuma solicitação de saque encontrada</p>
                          <p className="text-slate-400 text-xs mt-1">
                            Quando os parceiros solicitarem o repasse de suas comissões liberadas, elas aparecerão listadas aqui para controle e pagamento manual via Pix.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="overflow-x-auto border border-slate-100 rounded-2xl shadow-2xs">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-[11px] font-black tracking-wider text-slate-600 uppercase border-b border-slate-100">
                              <th className="py-3 px-4">Data Solicitação</th>
                              <th className="py-3 px-4">Parceiro</th>
                              <th className="py-3 px-4">Chave PIX Informada</th>
                              <th className="py-3 px-4">Valor do Saque</th>
                              <th className="py-3 px-4">Leads / Detalhes</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Ação Financeira (ADM)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-xs">
                            {filteredComissoes.map((sol) => (
                              <tr key={sol.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                                  {sol.dataSolicitacao ? new Date(sol.dataSolicitacao).toLocaleString("pt-BR") : "N/A"}
                                </td>

                                <td className="py-3 px-4">
                                  <div className="font-extrabold text-slate-900">{sol.partnerNome}</div>
                                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">{sol.partnerEmail}</div>
                                  {sol.partnerWhatsapp && (
                                    <div className="text-[10px] text-emerald-700 font-mono">{sol.partnerWhatsapp}</div>
                                  )}
                                  <span className={`inline-block mt-1 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                                    (sol as any).origem === "vendas"
                                      ? "bg-sky-50 text-sky-700 border border-sky-200"
                                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  }`}>
                                    {(sol as any).origem === "vendas" ? "Comissões de Vendas" : (sol as any).origem === "energia_solar" ? `Energia Solar — ${NOMES_CICLOS[(sol as any).cicloPagamento || "mensal_25"] || "Mensal"}` : (sol as any).origem === "energia_rede" ? `Bônus de Rede (5%) — ${NOMES_CICLOS[(sol as any).cicloPagamento || "mensal_25"] || "Mensal"}` : "Serviços Passo 6"}
                                  </span>
                                </td>

                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 select-all">
                                      {sol.chavePix}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard.writeText(sol.chavePix);
                                        alert("Chave Pix copiada para a área de transferência!");
                                      }}
                                      className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors cursor-pointer"
                                      title="Copiar Chave Pix"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>

                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className="font-black text-emerald-800 text-sm font-mono">
                                    {formatCurrencyBRL(sol.valor)}
                                  </span>
                                </td>

                                <td className="py-3 px-4">
                                  {sol.detalhes?.leadsEnvolvidos && sol.detalhes.leadsEnvolvidos.length > 0 ? (
                                    <div className="space-y-0.5">
                                      <span className="text-[10px] text-slate-400 font-semibold block uppercase">Leads:</span>
                                      <span className="text-slate-700 font-medium text-[11px] block truncate max-w-[200px]" title={sol.detalhes.leadsEnvolvidos.join(", ")}>
                                        {sol.detalhes.leadsEnvolvidos.join(", ")}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">Comissão de serviços</span>
                                  )}
                                </td>

                                <td className="py-3 px-4 whitespace-nowrap">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                    sol.status === "pendente"
                                      ? "bg-amber-100 text-amber-900 border border-amber-200"
                                      : sol.status === "pago"
                                      ? "bg-emerald-100 text-emerald-900 border border-emerald-200"
                                      : "bg-rose-100 text-rose-900 border border-rose-200"
                                  }`}>
                                    {sol.status === "pendente" && <Clock className="w-3 h-3 text-amber-700" />}
                                    {sol.status === "pago" && <CheckCircle2 className="w-3 h-3 text-emerald-700" />}
                                    {sol.status === "recusado" && <X className="w-3 h-3 text-rose-700" />}
                                    {sol.status === "pendente" ? "Aguardando Pix" : sol.status === "pago" ? "Pago via Pix" : "Recusado"}
                                  </span>
                                </td>

                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  {sol.status === "pendente" ? (
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        disabled={processingComissaoId === sol.id || userRole === "contador"}
                                        onClick={() => handlePayCommission(sol)}
                                        className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                        title="Confirmar pagamento manual via PIX"
                                      >
                                        {processingComissaoId === sol.id ? (
                                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                        )}
                                        <span>Confirmar Pix Pago</span>
                                      </button>

                                      <button
                                        type="button"
                                        disabled={processingComissaoId === sol.id || userRole === "contador"}
                                        onClick={() => handleRejectCommission(sol.id, sol.partnerNome)}
                                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-600 font-bold text-xs rounded-xl transition-all border border-slate-200 flex items-center gap-1 cursor-pointer"
                                        title="Recusar solicitação"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Recusar</span>
                                      </button>
                                    </div>
                                  ) : sol.status === "pago" ? (
                                    <div className="text-right">
                                      <span className="text-[10px] text-emerald-800 font-bold block">
                                        Pago em {sol.dataPagamento ? new Date(sol.dataPagamento).toLocaleDateString("pt-BR") : "N/A"}
                                      </span>
                                      {sol.comprovante && (
                                        <span className="text-[10px] text-slate-400 font-mono truncate max-w-[160px] inline-block" title={sol.comprovante}>
                                          {sol.comprovante}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-right">
                                      <span className="text-[10px] text-rose-700 font-bold block">Recusada</span>
                                      {sol.observacoes && (
                                        <span className="text-[10px] text-slate-400 truncate max-w-[160px] inline-block" title={sol.observacoes}>
                                          {sol.observacoes}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Tab TABELA DE PREÇOS CONSULTAS */}
              {activeTab === "precos" && (
                <div className="p-6 animate-fade-in">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-emerald-600" />
                        Tabela de Preços Base (Consultas de Crédito)
                      </h2>
                      <p className="text-slate-500 text-xs mt-1">
                        Defina o custo base das consultas. O sistema aplicará automaticamente o <strong>markup de 40% (lucro)</strong> sobre esses valores base antes de exibi-los aos parceiros.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleResetToDefaults}
                        className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Restaurar Padrões
                      </button>
                      <button
                        onClick={handleSavePrices}
                        className="px-3.5 py-2 bg-[#0A3D2E] hover:bg-[#072a20] text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Salvar Todos os Preços
                      </button>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex gap-3 text-amber-800 text-xs">
                    <Info className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Como funciona a precificação:</p>
                      <p className="mt-1">
                        O parceiro vê e paga o valor calculado com 40% de margem (Valor Final). O lucro da plataforma é a diferença entre o custo real e o Valor Final pago pelo parceiro.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase border-b border-slate-100">
                          <th className="py-3 px-4 w-20">Código</th>
                          <th className="py-3 px-4">Nome da Consulta</th>
                          <th className="py-3 px-4 w-40">Preço de Custo Base (R$)</th>
                          <th className="py-3 px-4 w-48">Preço p/ Parceiro (Margem Real de 40%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {CREDIT_PRODUCTS.map((prod) => {
                          const customVal = editPrices[prod.code];
                          const basePrice = customVal !== undefined ? customVal : prod.defaultPrice;
                          const partnerPrice = Number((basePrice * 1.40).toFixed(2));

                          return (
                            <tr key={prod.code} className="hover:bg-slate-50/50 transition-all">
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-600">
                                {prod.code}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-bold text-slate-800">{prod.name}</span>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="relative rounded-lg shadow-xs max-w-[120px]">
                                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5">
                                    <span className="text-slate-400 text-[11px] font-medium">R$</span>
                                  </div>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={customVal !== undefined ? customVal : ""}
                                    placeholder={prod.defaultPrice.toFixed(2)}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setEditPrices(prev => ({
                                        ...prev,
                                        [prod.code]: val === "" ? prod.defaultPrice : Number(val)
                                      }));
                                    }}
                                    className="block w-full rounded-lg border border-slate-200 py-1 pl-7 pr-2 text-xs focus:border-[#00A86B] focus:ring-[#00A86B]/30 focus:outline-hidden font-bold text-slate-700 bg-slate-50/50"
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-[#0A3D2E] text-sm">
                                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(partnerPrice)}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    (Lucro: R$ {(partnerPrice - basePrice).toFixed(2).replace(".", ",")})
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Section 2: Catálogo de Serviços de Saneamento & Adequação (Diagnóstico / Workspace do Lead) */}
                  <div className="mt-10 pt-8 border-t border-slate-200">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                      <div>
                        <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                          <Settings className="w-5 h-5 text-emerald-600" />
                          Catálogo de Serviços de Saneamento & Adequação
                        </h2>
                        <p className="text-slate-500 text-xs mt-1">
                          Gerencie os serviços disponíveis no Diagnóstico/Workspace do Lead (Renegociação de Dívidas, Estruturação Financeira, BACEN, Contabilidade, entre outros) e ajuste seus valores de referência ou adicione novos serviços personalizados.
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-6">
                      <h3 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1.5">
                        <Plus className="w-4 h-4 text-emerald-600" />
                        Adicionar Novo Serviço ao Catálogo
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Nome do Serviço / Solução</label>
                          <input
                            type="text"
                            value={newServNome}
                            onChange={(e) => setNewServNome(e.target.value)}
                            placeholder="Ex: Regularização de Protestos e Cartórios"
                            className="w-full bg-white/75 backdrop-blur-xl border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Valor (R$)</label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={newServValor}
                            onChange={(e) => setNewServValor(e.target.value === "" ? "" : Number(e.target.value))}
                            placeholder="350.00"
                            className="w-full bg-white/75 backdrop-blur-xl border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Link de Pagamento (Opcional)</label>
                          <div className="relative">
                            <input
                              type="url"
                              value={newServLinkPagamento}
                              onChange={(e) => setNewServLinkPagamento(e.target.value)}
                              placeholder="https://..."
                              className="w-full bg-white/75 backdrop-blur-xl border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 font-mono"
                            />
                            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={handleAddCustomService}
                            className="w-full px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs"
                          >
                            <Plus className="w-4 h-4" />
                            Adicionar
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase border-b border-slate-100">
                            <th className="py-3 px-4">Nome do Serviço</th>
                            <th className="py-3 px-4 w-36">Valor (R$)</th>
                            <th className="py-3 px-4">Link de Pagamento</th>
                            <th className="py-3 px-4 w-20 text-center">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {customServices.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-6 text-center text-slate-400 font-medium">
                                Nenhum serviço cadastrado no catálogo. Adicione novos serviços acima.
                              </td>
                            </tr>
                          ) : (
                            customServices.map((serv, sIdx) => (
                              <tr key={serv.id || sIdx} className="hover:bg-slate-50/50 transition-all">
                                <td className="py-3 px-4">
                                  <input
                                    type="text"
                                    value={serv.nome}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCustomServices(prev => prev.map((item, idx) => idx === sIdx ? { ...item, nome: val } : item));
                                    }}
                                    className="w-full bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 font-bold text-slate-800 py-1 outline-none text-xs"
                                  />
                                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-2 mb-1">
                                    Descrição do serviço (exibida ao parceiro e ao cliente)
                                  </label>
                                  <textarea
                                    rows={3}
                                    maxLength={600}
                                    value={(serv as any).descricao || ""}
                                    placeholder="Ex.: Necessário para a remoção de negativações, protestos e saldos vencidos vinculados ao CNPJ e aos sócios."
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCustomServices(prev => prev.map((item, idx) => idx === sIdx ? { ...item, descricao: val } : item));
                                    }}
                                    className="w-full min-w-[220px] rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white p-2 text-[11px] text-slate-700 leading-relaxed focus:border-emerald-500 focus:outline-none resize-y"
                                  />
                                  <p className="text-[10px] text-slate-400 mt-1">
                                    {((serv as any).descricao || "").length}/600 caracteres
                                  </p>

                                  <div className="flex items-center justify-between mt-3 mb-1 gap-2">
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                      Cláusulas contratuais (Contrato Avulso)
                                    </label>
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[9px] font-black tracking-wider whitespace-nowrap">
                                      {formatTemplateLabel(serv)}
                                    </span>
                                  </div>
                                  <textarea
                                    rows={5}
                                    maxLength={12000}
                                    value={(serv as any).clausulas || ""}
                                    placeholder={"Objeto específico: ...\nAtividades incluídas: ...\nCondições específicas: ...\nPrazo: ...\nRemuneração: ...\nLimitações: ...\nResponsabilidades específicas: ..."}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setCustomServices(prev => prev.map((item, idx) => idx === sIdx ? { ...item, clausulas: val } : item));
                                    }}
                                    className="w-full min-w-[220px] rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white p-2 text-[11px] text-slate-700 leading-relaxed focus:border-emerald-500 focus:outline-none resize-y font-mono"
                                  />
                                  <p className="text-[10px] text-slate-400 mt-1">
                                    {((serv as any).clausulas || "").length}/12000 caracteres — ao salvar uma alteração nas cláusulas, a versão do template é incrementada. Contratos já assinados não mudam.
                                  </p>

                                </td>
                                <td className="py-3 px-4">
                                  <div className="relative rounded-lg shadow-xs max-w-[130px]">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2">
                                      <span className="text-slate-400 text-[11px] font-medium">R$</span>
                                    </div>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={serv.valor}
                                      onChange={(e) => {
                                        const val = parseFloat(e.target.value) || 0;
                                        setCustomServices(prev => prev.map((item, idx) => idx === sIdx ? { ...item, valor: val } : item));
                                      }}
                                      className="block w-full rounded-lg border border-slate-200 py-1 pl-6 pr-2 text-xs focus:border-[#00A86B] focus:ring-[#00A86B]/30 focus:outline-hidden font-bold text-slate-800 bg-slate-50/50"
                                    />
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <div className="relative flex-1">
                                      <input
                                        type="url"
                                        value={readPaymentLink(serv)}
                                        placeholder="https://..."
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setCustomServices(prev => prev.map((item, idx) => {
                                            if (idx !== sIdx) return item;
                                            const updated: any = { ...item };
                                            
                                            if (val.trim()) {
                                              updated.linkPagamento = val.trim();
                                            } else {
                                              delete updated.linkPagamento;
                                            }
                                            return updated;
                                          }));
                                        }}
                                        className="w-full rounded-lg border border-slate-200 py-1 pl-7 pr-2 text-xs font-mono text-slate-700 bg-slate-50/50 focus:bg-white/75 backdrop-blur-xl focus:border-emerald-500 focus:outline-none"
                                      />
                                      <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                                    </div>
                                    {readPaymentLink(serv).startsWith("http") && (
                                      <a
                                        href={readPaymentLink(serv)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-1.5 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition-colors shrink-0"
                                        title="Testar Link de Pagamento"
                                      >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                      </a>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCustomService(serv.id)}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                                    title="Remover Serviço"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Botão de Salvar Rápido do Catálogo e Sincronização */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                      <p className="text-[11px] text-slate-500">
                        {customServices.length} serviço(s) configurado(s) no catálogo de saneamento e adequação.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={handleSyncAllLeadsManual}
                          disabled={loading || userRole === "contador"}
                          className="w-full sm:w-auto px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          title="Recalcula preços e comissões de todos os leads cadastrados no painel usando o catálogo atual"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Sincronizar Leads Existentes
                        </button>
                        <button
                          type="button"
                          onClick={handleSavePrices}
                          disabled={loading || userRole === "contador"}
                          className="w-full sm:w-auto px-4 py-2 bg-[#00A86B] hover:bg-[#008f5b] disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Save className="w-4 h-4" />
                          {loading ? "Salvando no Firestore..." : "Salvar Catálogo & Preços"}
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
                    <div className="mb-4">
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                        Assinatura do Parceiro
                      </h3>
                      <p className="text-slate-500 text-[11px] mt-1">
                        Valor mensal de cada plano de parceiro, exibido nos cards da página inicial.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {([
                        { key: "starter" as const, label: "Preço Mensal Starter" },
                        { key: "executive" as const, label: "Preço Mensal Executive" },
                        { key: "master" as const, label: "Preço Mensal Master" },
                      ]).map((f) => (
                        <div key={f.key}>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                            {f.label}
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">R$</span>
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              disabled={userRole === "contador"}
                              value={editAssinaturaParceiro[f.key]}
                              onChange={(e) =>
                                setEditAssinaturaParceiro((prev) => ({
                                  ...prev,
                                  [f.key]: e.target.value === "" ? 0 : Number(e.target.value),
                                }))
                              }
                              className="w-full pl-10 pr-3 py-2.5 bg-slate-50/50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-hidden transition-all disabled:opacity-60"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}


              {/* Tab SERVIÇOS DE CONTABILIDADE */}
              {activeTab === "usinas" && userRole === "admin" && <AdminUsinasTab userRole={userRole} />}
              {activeTab === "servicos_contabilidade" && (
                <AdminServicosContabilidadeTab userRole={userRole} />
              )}


            </div>
          )}

          {/* Table Footer count info */}
          {activeTab !== "usinas" && <div className="p-4 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 font-medium flex justify-between items-center">
            <div>
              Exibindo {activeTab === "leads" ? filteredLeads.length : activeTab === "recargas" ? recargas.length : activeTab === "precos" ? CREDIT_PRODUCTS.length : activeTab === "servicos_contabilidade" ? 33 : activeTab === "leads_energia" ? leadsEnergia.length : activeTab === "partners" ? filteredPartners.length : partners.length} registros
            </div>
            <div>
              Desenvolvido de forma segura &bull; Firestore ativo
            </div>
          </div>}
        </div>
      </div>

      </main>
      </div>


      {/* LEAD DETAIL MODAL - Caixa Flutuante (Floating Modal) */}
      {selectedLead && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 animate-fade-in">
          <div className="bg-slate-50 w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 animate-scale-in">
            
            {/* Header */}
            <div className="flex justify-between items-center gap-4 border-b border-slate-200 px-5 py-4 bg-white shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Operacional</p>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-1 font-display leading-tight truncate">{selectedLead.nome}</h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5 font-mono truncate">{selectedLead.id}</p>
              </div>
              <button 
                onClick={() => setSelectedLead(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-all shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Details Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-left bg-slate-50">
              
              {/* Controle de Pendências e Alertas para o Parceiro */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden text-left">
                <div className="flex items-center gap-2 border-b border-slate-200 bg-amber-50/50 px-4 py-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider font-display">
                    Chat de Pendências &amp; Atendimento (Mesa de Operações)
                  </h4>
                </div>

                <div className="space-y-3 p-4">
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Troque mensagens diretamente com o parceiro deste lead. Cada orientação enviada fica registrada no histórico em tempo real.
                  </p>

                  {/* Histórico estilo Chat de Conversa */}
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3 text-left">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        Linha do Tempo da Conversa
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-white text-slate-600 font-bold px-2.5 py-0.5 rounded-full border border-slate-200">
                          {selectedLead.pendencias?.historico?.length || (selectedLead.pendencias?.resposta ? 1 : 0)} mensagem(ns)
                        </span>
                        {((selectedLead.pendencias?.historico && selectedLead.pendencias.historico.length > 0) || selectedLead.pendencias?.resposta || selectedLead.pendencias?.mensagem) && (
                          <button
                            type="button"
                            onClick={() => handleClearChatHistory(selectedLead.id)}
                            disabled={savingPendencia}
                            className="text-xs bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold px-2.5 py-0.5 rounded-full border border-rose-100 transition-all cursor-pointer"
                            title="Apagar todo o histórico de mensagens deste lead"
                          >
                            Limpar Chat
                          </button>
                        )}
                      </div>
                    </div>


                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {selectedLead.pendencias?.historico && selectedLead.pendencias.historico.length > 0 ? (
                        selectedLead.pendencias.historico.map((item, idx) => {
                          const isAdmin = item.autor === "admin";
                          return (
                            <div
                              key={item.id || idx}
                              className={`flex flex-col ${isAdmin ? "items-start" : "items-end"}`}
                            >
                              <div
                                className={`max-w-[88%] p-3.5 rounded-xl text-xs space-y-1.5 shadow-sm border ${
                                  isAdmin
                                    ? "bg-white border-slate-200 text-slate-900 rounded-tl-xs"
                                    : "bg-emerald-50 border-emerald-100 text-slate-900 rounded-tr-xs"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-1">
                                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                    isAdmin ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                                  }`}>
                                    {isAdmin ? "Mesa de Operações" : `${item.nomeAutor || "Parceiro"}`}
                                  </span>
                                  {item.data && (
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {new Date(item.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                                    </span>
                                  )}
                                </div>
                                <p className="font-medium leading-relaxed whitespace-pre-wrap text-slate-700">
                                  {item.mensagem}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      ) : selectedLead.pendencias?.resposta ? (
                        <div className="flex flex-col items-end">
                          <div className="max-w-[88%] bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl rounded-tr-xs text-xs space-y-1.5 shadow-sm">
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                              Resposta do Parceiro
                            </span>
                            <p className="font-medium leading-relaxed whitespace-pre-wrap text-slate-700">
                              {selectedLead.pendencias.resposta}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-6 text-slate-400 text-xs font-medium">
                          Nenhuma mensagem registrada. Digite uma instrução abaixo para iniciar o chat com o parceiro.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
                      Status Atual da Pendência
                    </label>
                    <select
                      value={editingPendenciasStatus}
                      onChange={(e) => setEditingPendenciasStatus(e.target.value as 'pendente' | 'resolvida')}
                      className="w-full text-sm font-medium text-slate-900 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 transition-all focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                      <option value="pendente">Pendente (Requer Atenção do Parceiro)</option>
                      <option value="resolvida">Resolvida / Sem Pendências</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
                      Enviar Nova Mensagem da Mesa de Operações
                    </label>
                    <textarea
                      rows={3}
                      value={editingPendenciasMsg}
                      onChange={(e) => setEditingPendenciasMsg(e.target.value)}
                      placeholder="Ex: Por gentileza, nos envie a declaração de faturamento dos últimos 12 meses assinada pelo contador."
                      className="w-full text-sm font-medium text-slate-900 p-3 rounded-lg border border-slate-200 bg-slate-50/50 transition-all focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleUpdatePendencias(selectedLead.id, editingPendenciasStatus, editingPendenciasMsg)}
                      disabled={savingPendencia}
                      className="px-4 py-2 bg-[#0A3D2E] hover:bg-[#00A86B] text-white text-sm font-semibold rounded-lg transition-all hover:shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-2"
                    >
                      {savingPendencia ? "Enviando..." : "Enviar Mensagem no Chat"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Painel Financeiro e Comissões do Lead */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden text-left">
                <div className="flex items-center gap-2 border-b border-slate-200 bg-emerald-50/40 px-4 py-3">
                  <Coins className="w-4 h-4 text-[#0A3D2E]" />
                  <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider font-display">
                    Painel Financeiro &amp; Controle de Comissão
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                  {/* Campo de Valor Real Aprovado & Controles de Análise */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
                          Crédito Real Aprovado (R$)
                        </label>
                        {selectedLead.status === "recusado" || selectedLead.resultadoAnaliseCredito === "recusado" ? (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                            Crédito Recusado
                          </span>
                        ) : (selectedLead.valorAprovado && selectedLead.valorAprovado > 0) ? (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-100 text-green-700">
                            Aprovado: {formatCurrencyBRL(selectedLead.valorAprovado)}
                          </span>
                        ) : (
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                            Em Análise Bancária
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-xs font-semibold text-slate-400">R$</span>
                        <input
                          type="number"
                          placeholder="0,00"
                          value={selectedLead.valorAprovado ?? ""}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            handleUpdateValorAprovado(selectedLead.id, val);
                          }}
                          className="w-full text-sm font-semibold text-slate-900 pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 transition-all focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                      </div>
                      <span className="text-xs text-slate-400 block">
                        *Preencha o valor liberado pelos bancos parceiros na Etapa 7.
                      </span>
                    </div>

                    {/* Ação Rápida: Crédito Recusado */}
                    <div className="grid grid-cols-1 gap-2 pt-3 border-t border-slate-200">
                      {/* Botão de Crédito Recusado (reversível) */}
                      {(() => {
                        const estaRecusado = selectedLead.status === "recusado" || selectedLead.resultadoAnaliseCredito === "recusado";
                        const processandoRecusa = savingRecusaId === selectedLead.id;
                        return (
                          <button
                            type="button"
                            disabled={processandoRecusa}
                            onClick={() => {
                              if (processandoRecusa) return;
                              if (estaRecusado) {
                                handleDesfazerCreditoRecusado(selectedLead.id);
                              } else {
                                if (window.confirm(`Deseja marcar a análise de crédito do lead "${selectedLead.nome}" como RECUSADA?`)) {
                                  handleSetCreditoRecusado(selectedLead.id);
                                }
                              }
                            }}
                            className={`py-2 px-3 rounded-xl text-[11px] font-black uppercase transition-all flex items-center justify-center gap-1.5 shadow-xs ${
                              processandoRecusa ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                            } ${
                              estaRecusado
                                ? "bg-rose-600 hover:bg-rose-700 text-white"
                                : "bg-white hover:bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                            title={estaRecusado ? "Desfazer a recusa e voltar o lead para análise bancária" : "Marcar crédito do lead como recusado no sistema e notificar parceiro"}
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>
                              {processandoRecusa ? "Processando..." : estaRecusado ? "Desfazer Recusa" : "Marcar Recusado"}
                            </span>
                          </button>
                        );
                      })()}

                    </div>
                  </div>

                  {/* Detalhes de Comissão se houver parceiro */}
                  {selectedLead.parceiroId ? (() => {
                    const partnerObj = partners.find(p => p.id === selectedLead.parceiroId);
                    const commissionMultiplier = getCommissionMultiplier(partnerObj?.plano);
                    const creditoRecusadoLead = selectedLead.status === "recusado" || selectedLead.resultadoAnaliseCredito === "recusado";
                    const creditoBase = creditoRecusadoLead ? 0 : Number(selectedLead.valorAprovado || 0);
                    const directCommissionValue = creditoBase * commissionMultiplier;

                    return (
                      <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-3 text-left">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">Parceiro</span>
                            <span className="text-sm font-medium text-slate-900 truncate block">{partnerObj?.nome || selectedLead.parceiroNome || "Não identificado"}</span>
                          </div>
                          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                            Plano {partnerObj?.plano || "Starter"}
                          </span>
                        </div>

                        <div className="border-t border-slate-200 pt-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Repasse ({(commissionMultiplier * 100).toFixed(1)}%)</span>
                            <span className="text-sm font-bold text-[#0A3D2E] font-display">
                              {formatCurrencyBRL(directCommissionValue)}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 block mt-1">Calculado sobre o Crédito Real Aprovado.</span>
                        </div>

                        <div className="flex flex-wrap justify-between items-center gap-2 border-t border-slate-200 pt-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Status Repasse</span>
                            {selectedLead.comissaoPaga ? (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-100 text-green-700">
                                Pago
                              </span>
                            ) : creditoBase > 0 ? (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                                Pendente
                              </span>
                            ) : (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600">
                                Aguardando Crédito Aprovado
                              </span>
                            )}
                          </div>

                          {(() => {
                            const creditoRecusado = selectedLead.status === "recusado" || selectedLead.resultadoAnaliseCredito === "recusado";
                            const liberado = Number(selectedLead.valorAprovado || 0) > 0 && !creditoRecusado;
                            const processando = savingComissaoId === selectedLead.id;
                            return (
                              <button
                                disabled={!liberado || processando}
                                title={
                                  !liberado
                                    ? "Preencha o Crédito Real Aprovado para liberar a baixa da comissão."
                                    : selectedLead.comissaoPaga
                                      ? "Estornar a baixa da comissão deste lead"
                                      : "Confirmar a baixa da comissão deste lead"
                                }
                                onClick={() => handleUpdateComissaoPaga(selectedLead.id, !selectedLead.comissaoPaga, {
                                  valor: directCommissionValue,
                                  parceiroNome: partnerObj?.nome || selectedLead.parceiroNome || ""
                                })}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                  !liberado || processando
                                    ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                                    : selectedLead.comissaoPaga
                                      ? "bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 hover:shadow-md cursor-pointer"
                                      : "bg-[#0A3D2E] hover:bg-[#00A86B] text-white hover:shadow-md cursor-pointer"
                                }`}
                              >
                                {processando
                                  ? "Processando..."
                                  : selectedLead.comissaoPaga
                                    ? "Estornar Comissão"
                                    : "Marcar Comissão Paga"}
                              </button>
                            );
                          })()}
                          {!(Number(selectedLead.valorAprovado || 0) > 0 && selectedLead.status !== "recusado" && selectedLead.resultadoAnaliseCredito !== "recusado") && (
                            <span className="w-full text-[11px] font-medium text-amber-700">
                              Preencha o Crédito Real Aprovado para liberar a baixa da comissão.
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })() : (
                    <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg flex items-center justify-center text-center text-xs font-medium text-slate-400">
                      Este lead não possui parceiro indicado associado. Nenhuma comissão é gerada.
                    </div>
                  )}
                </div>
              </div>

            </div>

             {/* Modal Actions Footer */}
            <div className="border-t border-slate-200 p-4 bg-white flex flex-wrap gap-2.5 justify-end shrink-0">
              <button 
                onClick={() => setSelectedLead(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-semibold text-slate-600 bg-white hover:bg-slate-50 transition-all hover:shadow-md cursor-pointer"
              >
                Fechar
              </button>


            </div>

          </div>
        </div>
      )}

      {/* PARTNER DETAIL MODAL - Caixa Flutuante (Floating Modal) */}
      {selectedPartner && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 animate-fade-in">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100 animate-scale-in">
            
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 p-6 bg-slate-50/50 shrink-0">
              <div>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Parceiro Comercial
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-2 font-display leading-tight">{selectedPartner.nome}</h2>
                <p className="text-xs text-slate-500 mt-1 font-mono">ID do Registro: {selectedPartner.id}</p>
              </div>
              <button 
                onClick={() => setSelectedPartner(null)}
                className="p-1 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 cursor-pointer transition-all"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content Details Grid */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-left">
              
              {/* Quick Contact & Status Bar */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div className="space-y-1.5">
                  <p className="text-xs text-slate-400 font-bold uppercase">Status da Parceria</p>
                  <select
                    value={selectedPartner.status || "novo"}
                    onChange={(e) => handleUpdateStatus(selectedPartner.id, "parceiros", e.target.value)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-extrabold cursor-pointer focus:outline-hidden ${getStatusBadgeClass(selectedPartner.status)}`}
                  >
                    <option value="novo">Novo</option>
                    <option value="em atendimento">Em Atendimento</option>
                    <option value="parceria ativa">Parceria Ativa</option>
                    <option value="arquivado">Arquivado</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-slate-400 font-bold uppercase">Data de Cadastro</p>
                  <p className="text-sm text-slate-700 font-medium font-mono">{formatDate(selectedPartner.dataCriacao)}</p>
                </div>
              </div>

              {/* Informações Pessoais do Parceiro */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Dados Básicos do Parceiro</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100 p-4 rounded-xl bg-white shadow-xs">
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">Nome Completo</span>
                    <span className="text-sm text-slate-800 font-semibold">{selectedPartner.nome}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">CPF</span>
                    <span className="text-sm text-slate-800 font-mono font-bold">{selectedPartner.cpf || "-"}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">Data de Nascimento</span>
                    <span className="text-sm text-slate-800 font-semibold">{selectedPartner.dataNascimento || "-"}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">Cidade / UF</span>
                    <span className="text-sm text-slate-800 font-semibold flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {selectedPartner.cidade || "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Informações de Contato e Financeiras */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Contato e Chave PIX (Para pagamento de indicações)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100 p-4 rounded-xl bg-white shadow-xs">
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">WhatsApp</span>
                    <a 
                      href={buildWhatsAppUrl(selectedPartner.whatsapp)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-emerald-600 hover:text-[#25D366] font-bold flex items-center gap-1 inline-block mt-0.5"
                    >
                      <Phone className="w-4 h-4 fill-current" /> {selectedPartner.whatsapp} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">E-mail</span>
                    <a 
                      href={`mailto:${selectedPartner.email}`}
                      className="text-sm text-blue-600 hover:underline font-semibold flex items-center gap-1 inline-block mt-0.5"
                    >
                      <Mail className="w-4 h-4" /> {selectedPartner.email}
                    </a>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-xs text-slate-400 block font-bold">Chave PIX Cadastrada</span>
                    <span className="text-sm text-slate-800 font-mono font-bold bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg inline-block mt-1 w-full text-center">
                      {selectedPartner.chavePix || "Não declarada"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Plano Selecionado */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Plano de Parceria e Termos</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100 p-4 rounded-xl bg-white shadow-xs">
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">Plano Escolhido</span>
                    <span className="text-lg font-black text-[#0A3D2E] block mt-0.5">
                      {getPlanName(selectedPartner.plano)}
                    </span>
                    {(() => {
                      const planoUpper = (selectedPartner.plano || "").toUpperCase();
                      const isConsultorEquipe =
                        !!selectedPartner.parentPartnerId ||
                        selectedPartner.isTeamMember === true ||
                        planoUpper.includes("CONSULTOR") ||
                        planoUpper.includes("EQUIPE");

                      if (isConsultorEquipe) {
                        return (
                          <p className="text-[10px] text-slate-500 font-semibold mt-2 bg-slate-50 border border-slate-100 rounded-lg px-2 py-1.5">
                            Consultor de equipe: o nível é gerido pelo Parceiro Master responsável.
                          </p>
                        );
                      }

                      const valorAtual = isParceiroComercialEnergia(selectedPartner.plano)
                        ? PLANO_PARCEIRO_COMERCIAL
                        : planoUpper.includes("FRANQUIA") || planoUpper.includes("DIGITAL") || planoUpper.includes("MASTER") || planoUpper === "PLATINUM"
                          ? "MASTER PARTNER"
                          : planoUpper.includes("EXECUTIVE") || planoUpper === "GOLD"
                            ? "Executive Partner PROSFEC"
                            : "STARTER";

                      return (
                        <div className="mt-2">
                          <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider mb-1">
                            Alterar Nível de Acesso
                          </span>
                          <select
                            value={valorAtual}
                            disabled={userRole === "contador"}
                            onChange={(e) => handleUpdatePartnerPlan(selectedPartner, e.target.value)}
                            className={`w-full text-xs font-extrabold rounded-lg border px-2.5 py-2 outline-none transition-all ${
                              userRole === "contador"
                                ? "bg-slate-100 text-slate-400 border-slate-100 cursor-not-allowed"
                                : "bg-white text-slate-700 border-slate-200 hover:border-emerald-500 cursor-pointer"
                            }`}
                          >
                            <option value="STARTER">Starter</option>
                            <option value="Executive Partner PROSFEC">Executive Partner PROSFEC</option>
                            <option value="MASTER PARTNER">Master Partner</option>
                            <option value={PLANO_PARCEIRO_COMERCIAL}>Parceiro Comercial (Gratuito)</option>
                          </select>
                        </div>
                      );
                    })()}
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block font-bold">Comissão Estimada por Conversão</span>
                    <span className="text-sm text-slate-800 font-bold block mt-1">
                      {getCommissionDetailText(selectedPartner.plano)}
                    </span>
                  </div>
                  {selectedPartner.parentPartnerNome && (
                    <div className="md:col-span-2 bg-emerald-50 border border-emerald-100 p-3 rounded-xl flex items-center gap-2 mt-1">
                      <Users className="w-4 h-4 text-emerald-700 shrink-0 animate-bounce" />
                      <div className="text-left">
                        <span className="text-[9px] text-slate-400 block font-bold uppercase tracking-wider">Vendedor Vinculado ao Master Partner</span>
                        <span className="text-xs text-emerald-900 font-bold">
                          Filiado à: <strong className="font-black underline">{selectedPartner.parentPartnerNome}</strong>
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <span className="text-xs text-slate-400 block font-bold font-semibold">Declaração de Termos Aceitos</span>
                    <span className="text-sm text-emerald-800 font-bold block mt-1 flex items-center gap-1">
                      ✓ Aceitou os termos de compartilhamento e responsabilidade civil em {formatDate(selectedPartner.dataCriacao)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Saldos e Créditos da Conta */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Saldos e Créditos da Conta</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100 p-4 rounded-xl bg-white shadow-xs">
                  <div className="bg-emerald-50/60 border border-emerald-100 p-3.5 rounded-xl text-left">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <Coins className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-wide">Saldo Geral (Consultas &amp; Serviços)</span>
                    </div>
                    <span className="text-2xl font-black font-mono text-emerald-950 block mt-1.5">
                      {formatCurrencyBRL(
                        selectedPartner.saldoGeral !== undefined
                          ? Number(selectedPartner.saldoGeral)
                          : (selectedPartner.saldoConsultas !== undefined ? Number(selectedPartner.saldoConsultas) : 0)
                      )}
                    </span>
                    <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">
                      Válido para consultas SPC/Serasa e serviços contábeis
                    </span>
                  </div>

                  <div className="bg-teal-50/60 border border-teal-100 p-3.5 rounded-xl text-left">
                    <div className="flex items-center gap-2 text-teal-800">
                      <Search className="w-4 h-4" />
                      <span className="text-xs font-bold uppercase tracking-wide">Saldo Painel de Oportunidade (buscas)</span>
                    </div>
                    <span className="text-2xl font-black font-mono text-teal-950 block mt-1.5">
                      {selectedPartner.cacaLeadsCredits || 0}{" "}
                      <span className="text-xs font-bold font-sans uppercase text-teal-700">buscas</span>
                    </span>
                    <span className="text-[10px] text-teal-700 font-medium block mt-0.5">
                      Créditos de prospecção e busca de empresas em tempo real
                    </span>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openBalanceAdjust(selectedPartner)}
                    disabled={userRole === "contador"}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      userRole === "contador"
                        ? "bg-slate-100 text-slate-300 cursor-not-allowed opacity-60"
                        : "bg-amber-500 hover:bg-amber-600 text-white cursor-pointer shadow-xs"
                    }`}
                  >
                    <Coins className="w-4 h-4" /> Ajustar Saldo
                  </button>
                </div>
              </div>

              {/* Se for Franquia Digital, mostrar equipe e override */}
              {(() => {
                const isFranquia = selectedPartner.plano?.toUpperCase().includes("FRANQUIA") || selectedPartner.plano?.toUpperCase().includes("DIGITAL") || selectedPartner.plano?.toUpperCase().includes("MASTER") || selectedPartner.plano?.toUpperCase() === "PLATINUM";
                if (!isFranquia) return null;

                const teamMembers = partners.filter(p => 
                  p.parentPartnerId === selectedPartner.id && 
                  (p.isTeamMember === true || (p.plano && (p.plano.toUpperCase().includes("CONSULTOR") || p.plano.toUpperCase().includes("EQUIPE"))))
                );
                const teamLeads = leads.filter(l => teamMembers.some(m => m.id === l.parceiroId));
                
                const concludedTeamLeads = teamLeads.filter(l => l.status === "concluido");
                const totalConcludedTeamSales = concludedTeamLeads.reduce((acc, l) => acc + (l.limiteEstimado || 0), 0);
                
                // Dynamic override calculation
                const totalOverrideEarned = concludedTeamLeads.reduce((acc, l) => {
                  const m = teamMembers.find(member => member.id === l.parceiroId);
                  const isExecutive = m?.plano?.toUpperCase().includes("EXEC");
                  const overrideMultiplier = isExecutive ? 0.015 : 0.025;
                  return acc + ((l.limiteEstimado || 0) * overrideMultiplier);
                }, 0);

                return (
                  <div className="space-y-3 bg-[#0A3D2E]/5 border border-[#0A3D2E]/10 p-5 rounded-2xl text-left">
                    <div className="flex items-center justify-between border-b border-emerald-850/10 pb-2">
                      <div className="flex items-center gap-1.5 text-[#0A3D2E]">
                        <Users className="w-4.5 h-4.5" />
                        <h4 className="text-xs font-black uppercase tracking-wider font-display">Gestão de Equipe (Master Partner)</h4>
                      </div>
                      <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2 py-0.5 rounded-full border border-emerald-200 uppercase">
                        {teamMembers.length} Consultor(es)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div className="bg-white border border-slate-100 p-3 rounded-xl shadow-xs">
                        <span className="text-[9px] text-slate-400 uppercase font-black block">Faturamento da Equipe (Concluído)</span>
                        <span className="text-sm font-black text-slate-800 block mt-0.5">
                          {formatCurrencyBRL(totalConcludedTeamSales)}
                        </span>
                        <span className="text-[8px] text-slate-400 block mt-0.5">Total de {teamLeads.length} leads indicados</span>
                      </div>
                      <div className="bg-amber-500/5 border border-amber-500/15 p-3 rounded-xl shadow-xs">
                        <span className="text-[9px] text-amber-700 uppercase font-black block">Override da Equipe Dinâmico</span>
                        <span className="text-sm font-black text-amber-700 block mt-0.5">
                          {formatCurrencyBRL(totalOverrideEarned)}
                        </span>
                        <span className="text-[8px] text-amber-600 block mt-0.5">Ganhos indiretos a pagar</span>
                      </div>
                    </div>

                    {teamMembers.length > 0 && (
                      <div className="mt-3">
                        <span className="text-[9px] text-slate-400 uppercase font-black block mb-1.5">Membros da Equipe</span>
                        <div className="max-h-40 overflow-y-auto border border-slate-150 rounded-lg bg-white divide-y divide-slate-100">
                          {teamMembers.map(member => {
                            const memberLeadsCount = teamLeads.filter(l => l.parceiroId === member.id).length;
                            const memberConcluded = teamLeads.filter(l => l.parceiroId === member.id && l.status === "concluido");
                            const memberConcludedValue = memberConcluded.reduce((acc, l) => acc + (l.limiteEstimado || 0), 0);
                            const isExec = member.plano?.toUpperCase().includes("EXEC");
                            
                            const lastActiveStr = member.dataUltimoAcesso || member.dataCriacao;
                            const isInactive = contaInativa(member);

                            return (
                              <div key={member.id} className={`p-2.5 flex justify-between items-center text-xs transition-all ${isInactive ? "bg-rose-50/40 hover:bg-rose-50/70" : "hover:bg-slate-50"}`}>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-800 block">{member.nome}</span>
                                    <span className={`text-[8.5px] font-black px-1.5 py-0.2 rounded border ${
                                      isInactive
                                        ? "bg-rose-100 text-rose-800 border-rose-200"
                                        : "bg-emerald-100 text-emerald-800 border-emerald-200"
                                    }`}>
                                      {isInactive ? "Inativo" : "Ativo"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[9px] text-purple-700 font-bold bg-purple-50 border border-purple-100/50 px-1.5 py-0.2 rounded">
                                      {isExec ? "Executive (1.5%)" : "Starter (0.5%)"}
                                    </span>
                                    <span className="text-[9px] text-slate-500">{member.whatsapp}</span>
                                    {lastActiveStr && (
                                      <span className="text-[8.5px] text-slate-400 font-mono">
                                        Último: {new Date(lastActiveStr).toLocaleDateString("pt-BR")}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right flex items-center gap-2">
                                  <div>
                                    <span className="font-bold text-slate-700 block">{memberLeadsCount} Leads</span>
                                    <span className="text-[9px] text-emerald-700 font-bold block">{formatCurrencyBRL(memberConcludedValue)} concluído</span>
                                  </div>
                                  {isInactive && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          const nowIso = new Date().toISOString();
                                          await updateDoc(doc(db, "parceiros", member.id), {
                                            status: "ativo",
                                            inativoPorInatividade: false,
                                            motivoInativacao: null,
                                            dataUltimoAcesso: nowIso,
                                            dataReativacao: nowIso
                                          });
                                          setPartners(prev => prev.map(p => p.id === member.id ? {
                                            ...p,
                                            status: "ativo",
                                            inativoPorInatividade: false,
                                            motivoInativacao: undefined,
                                            dataUltimoAcesso: nowIso,
                                            dataReativacao: nowIso
                                          } : p));
                                        } catch (e) {
                                          console.error("Error reactivating member from admin:", e);
                                        }
                                      }}
                                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[9px] font-bold transition-all cursor-pointer shrink-0"
                                      title="Reativar acesso do consultor"
                                    >
                                      Reativar
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Controle de Acesso do Parceiro (Status e Teste Grátis) */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>🔐 Controle de Acesso do Parceiro</span>
                  <span className="text-[10px] text-emerald-600 font-mono font-bold">Gestão de Assinatura & Teste Grátis</span>
                </h4>
                <div className="border border-slate-100 p-4 rounded-xl bg-white shadow-xs space-y-4">
                  {(() => {
                    const sub = getSubscriptionStatus(selectedPartner);
                    const planName = getPlanName(selectedPartner.plano);
                    const commissionText = getCommissionRateText(selectedPartner.plano);
                    const isManualBlocked = selectedPartner.statusManual === "bloqueado" || selectedPartner.status === "bloqueado";

                    return (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <span className="text-xs text-slate-400 block font-bold">Data de Cadastro / Início</span>
                            <span className="text-sm text-slate-800 font-semibold font-mono">
                              {formatDate(selectedPartner.dataCriacao)}
                            </span>
                          </div>
                          <div>
                            <span className="text-xs text-slate-400 block font-bold">Situação de Acesso</span>
                            <span className="text-sm text-slate-800 font-semibold font-mono flex items-center gap-1.5 mt-0.5">
                              {isManualBlocked ? (
                                <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2 py-0.5 rounded-md border border-rose-200 flex items-center gap-1">
                                  <UserX className="w-3.5 h-3.5 text-rose-600" />
                                  Acesso Bloqueado
                                </span>
                              ) : sub.status === "vencida" ? (
                                <span className="bg-rose-100 text-rose-800 text-[11px] font-bold px-2 py-0.5 rounded-md border border-rose-200 flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-rose-600" />
                                  {sub.isTrial ? "Trial Vencido (Expirado)" : "Licença Anual Vencida"}
                                </span>
                              ) : sub.isTrial ? (
                                <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                                  Teste Grátis Ativo ({sub.daysLeft}d restantes)
                                </span>
                              ) : (
                                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                                  <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                  Acesso Liberado ({sub.daysLeft}d restantes - até {sub.formattedExpiry})
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        {/* Quick action buttons for Activation / Blocking */}
                        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2 flex-wrap">
                          {isManualBlocked || sub.status === "vencida" ? (
                            <button
                              onClick={() => handleTogglePartnerStatus(selectedPartner, "ativo")}
                              className="w-full sm:flex-1 py-2.5 px-4 bg-[#00A86B] hover:bg-[#008f5a] text-white text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-98"
                            >
                              <UserCheck className="w-4 h-4" />
                              <span>{isParceiroDeRede(selectedPartner) ? "Ativar / Liberar Acesso (Rede — 1 Ano)" : "Ativar / Liberar Acesso (30 dias)"}</span>
                            </button>
                          ) : (
                            <>
                              <button
                                onClick={() => handleRenewSubscription(selectedPartner)}
                                className="w-full sm:flex-1 py-2.5 px-4 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                              >
                                <Clock className="w-4 h-4 text-emerald-600" />
                                <span>{isParceiroDeRede(selectedPartner) ? "Renovar Acesso (Rede — 1 Ano)" : "Renovar Acesso (30 dias)"}</span>
                              </button>
                              <button
                                onClick={() => handleTogglePartnerStatus(selectedPartner, "bloqueado")}
                                className="w-full sm:w-auto py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-98"
                              >
                                <UserX className="w-4 h-4" />
                                <span>Bloquear Acesso</span>
                              </button>
                            </>
                          )}

                          <a
                            href={buildWhatsAppUrl(selectedPartner.whatsapp, `Olá ${selectedPartner.nome}! Tudo bem? Gostaria de conversar referente ao seu acesso e parceria na PROSFEC.`)}
                            target="_blank"
                            rel="noreferrer"
                            className="w-full sm:w-auto py-2.5 px-4 border border-slate-200 hover:border-[#25D366] text-slate-700 hover:text-[#20ba5a] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
                          >
                            <Mail className="w-4 h-4 text-slate-400" />
                            <span>Contato WhatsApp</span>
                          </a>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Referred Leads by this Partner & Team Operation */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4.5 h-4.5 text-[#00A86B]" /> 🏆 Painel Operacional de Leads (Parceiro & Vendedores)
                </h4>
                <div className="border border-slate-150 p-4 rounded-xl bg-white shadow-xs space-y-3">
                  {(() => {
                    const planoOperacao = (selectedPartner.plano || "").toUpperCase();
                    const perfilEnergia = isParceiroComercialEnergia(selectedPartner.plano);
                    const blocoSolar = (() => {
                      const solares = leadsEnergia
                        .filter((l: any) => l.parceiroId === selectedPartner.id)
                        .sort((a: any, b: any) => String(b.dataCriacao || b.criadoEm || "").localeCompare(String(a.dataCriacao || a.criadoEm || "")));
                      const cont = (s: string) => solares.filter((l: any) => (l.status || "novo") === s).length;
                      const statusLabel: Record<string, string> = { novo: "Novo", atendimento: "Em atendimento", concluido: "Concluído", arquivado: "Cancelado" };
                      const statusTone: Record<string, string> = { novo: "bg-sky-50 text-sky-700", atendimento: "bg-amber-50 text-amber-700", concluido: "bg-emerald-50 text-emerald-700", arquivado: "bg-rose-50 text-rose-700" };
                      const fmtData = (v: any) => { const d = v?.toDate ? v.toDate() : (v ? new Date(v) : null); return d && !isNaN(d.getTime()) ? d.toLocaleDateString("pt-BR") : "-"; };
                      if (!perfilEnergia && solares.length === 0) return null;
                      return (
                        <div className="space-y-3">
                          <p className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-500" /> Leads de Energia Solar</p>
                          <div className="grid grid-cols-5 gap-2 text-center">
                            {[["Total", solares.length], ["Novos", cont("novo")], ["Atendimento", cont("atendimento")], ["Concluídos", cont("concluido")], ["Cancelados", cont("arquivado")]].map(([k, v]) => (
                              <div key={k as string} className="rounded-lg bg-slate-50 border border-slate-100 py-2">
                                <p className="text-lg font-black text-slate-900">{v as number}</p>
                                <p className="text-[10px] font-bold uppercase text-slate-500">{k as string}</p>
                              </div>
                            ))}
                          </div>
                          {solares.length === 0 ? (
                            <p className="text-xs text-slate-500 text-center py-6 font-medium">Nenhum lead de energia solar cadastrado por este parceiro até o momento.</p>
                          ) : (
                            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                              {solares.map((l: any) => {
                                const st = l.status || "novo";
                                const notas = Array.isArray(l.anotacoes) ? l.anotacoes : [];
                                const ultima = notas[notas.length - 1];
                                return (
                                  <div key={l.id} className="border border-slate-100 rounded-lg p-3 bg-white space-y-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />{l.nome || l.nomeEmpresa || l.empresa || "Lead sem nome"}</p>
                                        <p className="text-[11px] text-slate-500">Cadastro: {fmtData(l.dataCriacao || l.criadoEm)}</p>
                                      </div>
                                      {st === "concluido" ? (
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${statusTone[st]}`}>{statusLabel[st]}</span>
                                      ) : (
                                        <select
                                          value={st}
                                          onChange={(e) => handleUpdateEnergiaStatus(l.id, e.target.value)}
                                          className={`text-[10px] font-bold px-2 py-1 rounded-md cursor-pointer ${statusTone[st] || ""}`}
                                        >
                                          <option value="novo">Novo</option>
                                          <option value="atendimento">Em atendimento</option>
                                          <option value="arquivado">Cancelado</option>
                                        </select>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                                      {(l.telefone || l.whatsapp) && (
                                        <a href={buildWhatsAppUrl(l.telefone || l.whatsapp)} target="_blank" rel="noopener noreferrer" className="text-emerald-700 font-semibold hover:underline">{l.telefone || l.whatsapp}</a>
                                      )}
                                      {l.consumoKwhMes ? <span>{Number(l.consumoKwhMes).toLocaleString("pt-BR")} kWh/mês</span> : l.valorFatura ? <span>Fatura {formatCurrencyBRL(Number(l.valorFatura))}</span> : null}
                                      {l.cidade && <span>{l.cidade}</span>}
                                    </div>
                                    {ultima?.texto && (
                                      <p className="text-[11px] text-slate-500 bg-slate-50 rounded px-2 py-1 line-clamp-2">Última anotação: {ultima.texto}</p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          <p className="text-[10px] text-slate-400">Para concluir um contrato, use a aba Leads Energia (registra consumo e comissão).</p>
                        </div>
                      );
                    })();
                    const isFranquia = selectedPartner.plano?.toUpperCase().includes("FRANQUIA") || selectedPartner.plano?.toUpperCase().includes("DIGITAL") || selectedPartner.plano?.toUpperCase().includes("MASTER") || selectedPartner.plano?.toUpperCase() === "PLATINUM";
                    const teamMembers = partners.filter(p => p.parentPartnerId === selectedPartner.id);
                    const directLeads = leads.filter(l => l.parceiroId === selectedPartner.id);
                    const teamLeads = leads.filter(l => teamMembers.some(m => m.id === l.parceiroId));
                    
                    const combinedLeads = [
                      ...directLeads.map(l => ({ ...l, originType: "Direto" as const, originName: selectedPartner.nome })),
                      ...teamLeads.map(l => {
                        const member = teamMembers.find(m => m.id === l.parceiroId);
                        return { ...l, originType: "Equipe" as const, originName: member ? member.nome : "Vendedor" };
                      })
                    ];

                    if (combinedLeads.length === 0) {
                      // Perfis de energia sem leads financeiros mostram só a operação solar
                      if (blocoSolar) return blocoSolar;
                      return (
                        <p className="text-xs text-slate-500 text-center py-6 font-medium">
                          Nenhum lead registrado por este parceiro ou equipe até o momento.
                        </p>
                      );
                    }

                    return (
                      <div className="space-y-5">
                      {blocoSolar}
                      {blocoSolar && <p className="text-xs font-extrabold text-slate-700 border-t border-slate-100 pt-4">Leads Financeiros</p>}
                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                          <p className="text-xs text-slate-600 font-extrabold">Total de {combinedLeads.length} lead(s) na operação:</p>
                          {isFranquia && (
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                              Equipe de Vendas: {teamMembers.length} consultores
                            </span>
                          )}
                        </div>
                        <div className="space-y-3 divide-y divide-slate-100 pt-1">
                          {combinedLeads.map((lead, idx) => {
                            const hasPendency = lead.pendente === true || lead.pendencias?.status === "pendente";
                            
                            return (
                              <div key={lead.id} className={`pt-3 first:pt-0 pb-3 flex flex-col gap-3 text-left ${idx > 0 ? "border-t border-slate-100" : ""}`}>
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                                  <div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-extrabold text-slate-950 text-sm">{lead.nome}</span>
                                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                        lead.originType === "Direto" 
                                          ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                                          : "bg-indigo-50 text-indigo-800 border border-indigo-100"
                                      }`}>
                                        {lead.originType === "Direto" ? "Indicação Direta" : `Vendedor: ${lead.originName}`}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 font-mono mt-1">{lead.razaoSocial || "Razão Social não informada"} • CNPJ: {lead.cnpj || "-"}</p>
                                  </div>

                                  <div className="text-left sm:text-right shrink-0">
                                    <p className="font-extrabold text-[#00A86B] text-sm">
                                      {lead.limiteEstimado ? formatCurrencyBRL(lead.limiteEstimado) : "Sob Consulta"}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-bold">Faturamento: {lead.faturamentoAnual ? formatCurrencyBRL(lead.faturamentoAnual) : "-"}</p>
                                  </div>
                                </div>

                                {/* Controller Section: Interactive Etapa and Status */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                                  <div>
                                    <label className="text-[9px] font-black uppercase text-slate-400 block mb-1">Etapa do Funil</label>
                                    <select
                                      value={lead.etapa}
                                      onChange={(e) => handleUpdateEtapa(lead.id, Number(e.target.value))}
                                      className="w-full py-1 px-2 bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 cursor-pointer focus:border-[#00A86B] focus:outline-hidden"
                                    >
                                      <option value="1">1. Dados cadastrais CNPJ</option>
                                      <option value="2">2. Coleta de dados dos Sócios</option>
                                      <option value="3">3. Consulta Diagnóstica</option>
                                      <option value="4">4. Assinatura Eletrônica</option>
                                      <option value="5">5. Recolhimento Senhas</option>
                                      <option value="6">6. Estruturação</option>
                                      <option value="7">7. Operação Apta</option>
                                      <option value="8">8. Crédito Aprovado/Recusado</option>
                                    </select>
                                  </div>

                                  <div>
                                    <label className="text-[9px] font-black uppercase text-slate-400 block mb-1">Status Interno</label>
                                    <select
                                      value={lead.status}
                                      onChange={(e) => handleUpdateStatus(lead.id, "leads", e.target.value)}
                                      className="w-full py-1 px-2 bg-white/75 backdrop-blur-xl border border-slate-200 rounded-lg text-[11px] font-bold text-slate-800 cursor-pointer focus:border-[#00A86B] focus:outline-hidden"
                                    >
                                      <option value="novo">Novo</option>
                                      <option value="em atendimento">Em Atendimento</option>
                                      <option value="concluido">Concluído</option>
                                      <option value="arquivado">Arquivado</option>
                                    </select>
                                  </div>
                                </div>

                                {/* Display and Resolve Pendency Controller */}
                                {hasPendency && (
                                  <div className="bg-amber-500/5 border border-amber-200 p-2.5 rounded-lg space-y-1.5">
                                    <p className="text-[10px] font-black text-amber-800 uppercase flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                      Pendência Ativa Cadastrada:
                                    </p>
                                    <p className="text-slate-800 font-bold text-[11px]">"{lead.pendenciaDescricao}"</p>
                                    
                                    {lead.pendencias?.resposta ? (
                                      <div className="bg-white p-2 rounded border border-amber-100 text-[11px]">
                                        <p className="text-[9px] font-black text-emerald-800 uppercase">💬 Resposta enviada pelo parceiro:</p>
                                        <p className="text-slate-700 italic mt-0.5">"{lead.pendencias.resposta}"</p>
                                      </div>
                                    ) : (
                                      <p className="text-[10px] text-amber-600 italic">Aguardando resposta do parceiro no portal...</p>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleUpdatePendencias(lead.id, "resolvida", lead.pendenciaDescricao || "")}
                                      className="py-1 px-2.5 bg-emerald-600 hover:bg-[#00A86B] text-white font-extrabold rounded text-[10px] shadow-2xs cursor-pointer inline-flex items-center gap-1 transition-colors"
                                    >
                                      <CheckCircle className="w-3 h-3" />
                                      Marcar Pendência como Resolvida
                                    </button>
                                  </div>
                                )}

                                {/* Action Buttons */}
                                <div className="flex items-center gap-1.5 justify-end mt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedLead(lead);
                                    }}
                                    className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-all border border-slate-250/30"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                                    Visualizar Ficha Completa do Lead
                                  </button>

                                  <a
                                    href={buildWhatsAppUrl(lead.whatsapp || "")}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="py-1 px-2.5 bg-[#25D366]/10 hover:bg-[#25D366] text-[#20ba5a] hover:text-white rounded-lg font-bold text-[10px] flex items-center gap-1 transition-all border border-[#25D366]/20"
                                  >
                                    <Phone className="w-3.5 h-3.5 fill-current" />
                                    Falar com o Cliente no WhatsApp
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="border-t border-slate-100 p-4 bg-slate-50 flex gap-3 justify-end shrink-0">
              <button 
                onClick={() => setSelectedPartner(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Fechar Detalhes
              </button>
              
              <a
                href={buildWhatsAppUrl(selectedPartner.whatsapp, `Olá ${selectedPartner.nome}! Sou responsável pelo Programa de Parceiros da PROSFEC. Gostaria de dar as boas vindas e explicar os próximos passos do seu cadastro.`)}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-sm rounded-lg flex items-center gap-1.5 shadow-xs active:scale-95 transition-all"
              >
                <Phone className="w-4 h-4 fill-current" />
                Chamar Parceiro WhatsApp
              </a>
            </div>

          </div>
        </div>
      )}

      {/* ANNOUNCEMENT CREATE / EDIT MODAL */}
      {showAnnouncementModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-100 flex flex-col md:flex-row overflow-hidden max-h-[90vh] animate-scale-up">
            
            {/* Form Column */}
            <form onSubmit={handleSaveAnnouncement} className="flex-1 p-6 overflow-y-auto space-y-4 border-r border-slate-100">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">
                    {editingAnnouncement ? "Editar Comunicado" : "Novo Comunicado"}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Defina as informações e imagens da campanha</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAnnouncementModal(false)}
                  className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Models / Presets Quick Selection */}
              {!editingAnnouncement && (
                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100/50">
                  <p className="text-[11px] font-bold text-indigo-800 mb-2 flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5" />
                    Modelos Rápidos (Prefill):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ANNOUNCEMENT_PRESETS.map((preset, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className="px-2.5 py-1 bg-white/75 backdrop-blur-xl hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 border border-slate-200 rounded-lg text-[10px] font-bold transition-all shadow-2xs hover:border-indigo-300 cursor-pointer"
                      >
                        {preset.titulo.split(" ")[0]} - {preset.titulo.split(" ").slice(1, 3).join(" ")}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Título do Comunicado *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Super Campanha de Indicação Pronampe"
                  value={annTitulo}
                  onChange={(e) => setAnnTitulo(e.target.value)}
                  className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mensagem do Comunicado *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Escreva a mensagem detalhada que o parceiro irá visualizar. Dica: você pode pular linhas para organizar o texto."
                  value={annMensagem}
                  onChange={(e) => setAnnMensagem(e.target.value)}
                  className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Image URL */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">URL da Imagem de Campanha (opcional)</label>
                  <input
                    type="url"
                    placeholder="https://exemplo.com/banner.jpg"
                    value={annImagemUrl}
                    onChange={(e) => setAnnImagemUrl(e.target.value)}
                    className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Use uma URL pública de imagem JPG/PNG.</span>
                </div>

                {/* Target Plan */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Público-Alvo (Plano)</label>
                  <select
                    value={annPublicoAlvo}
                    onChange={(e) => setAnnPublicoAlvo(e.target.value as any)}
                    className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all"
                  >
                    <option value="todos">Todos os Parceiros</option>
                    <option value="executive">Apenas Executive Partners</option>
                    <option value="franquia">Apenas Master Partners / Gestores</option>
                    <option value="agent">Apenas Parceiros Isentos</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Link URL */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Link do Botão de Ação (opcional)</label>
                  <input
                    type="url"
                    placeholder="https://t.me/seu_grupo"
                    value={annLinkUrl}
                    onChange={(e) => setAnnLinkUrl(e.target.value)}
                    className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all font-mono"
                  />
                </div>

                {/* Link Text */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Texto do Botão de Ação</label>
                  <input
                    type="text"
                    placeholder="Ex: Acessar Grupo Telegram"
                    value={annLinkTexto}
                    onChange={(e) => setAnnLinkTexto(e.target.value)}
                    className="w-full text-sm py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-500 focus:bg-white/75 backdrop-blur-xl text-slate-800 transition-all"
                  />
                </div>
              </div>

              {/* Ativo Status Toggle */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="annAtivo"
                  checked={annAtivo}
                  onChange={(e) => setAnnAtivo(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="annAtivo" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Exibir imediatamente para o público-alvo (Ativo)
                </label>
              </div>

              {/* Form Actions Footer */}
              <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAnnouncementModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAnnouncement}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg disabled:opacity-50 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {savingAnnouncement ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar Comunicado"
                  )}
                </button>
              </div>
            </form>

            {/* Live Preview Column */}
            <div className="w-full md:w-80 bg-slate-50 p-6 flex flex-col justify-between overflow-y-auto max-h-[40vh] md:max-h-none">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-4">
                  Visualização em Tempo Real (Portal do Parceiro)
                </span>

                <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-sm flex flex-col">
                  {annImagemUrl ? (
                    <div className="h-32 bg-slate-100 overflow-hidden relative">
                      <img
                        src={annImagemUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=400&q=80";
                        }}
                      />
                    </div>
                  ) : (
                    <div className="h-24 bg-indigo-50 flex items-center justify-center text-indigo-400">
                      <Megaphone className="w-10 h-10" />
                    </div>
                  )}

                  <div className="p-3.5">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span className="text-[9px] font-black uppercase bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-full">
                        {annPublicoAlvo === "todos" ? "Todos os Planos" : annPublicoAlvo === "executive" ? "Executive Partner" : annPublicoAlvo === "franquia" ? "Master Partner" : "Isento"}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-800 text-xs line-clamp-1">
                      {annTitulo || "Título de Exemplo"}
                    </h4>

                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-4 leading-relaxed whitespace-pre-wrap">
                      {annMensagem || "Digite a mensagem para ver a prévia..."}
                    </p>

                    {annLinkUrl && (
                      <button
                        type="button"
                        className="w-full mt-3.5 py-2 px-3 bg-indigo-600 text-white rounded-lg text-xs font-bold text-center block"
                      >
                        {annLinkTexto || "Botão de Ação"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 mt-6 pt-3 border-t border-slate-200 font-medium leading-relaxed">
                ℹ️ Este comunicado aparecerá em destaque na tela inicial do parceiro logo após ele entrar no sistema.
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL DE DIRECIOMANENTO DE LEAD PARA PARCEIRO MASTER */}
      {assigningLead && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Direcionar Lead para Parceiro
                  </h3>
                  <p className="text-xs text-slate-500">
                    Vincule este lead a um parceiro direto para atendimento dedicado.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAssigningLead(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Details Box */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 font-medium">Empresa / Razão:</span>
                <span className="font-bold text-slate-800">{assigningLead.razaoSocial || assigningLead.nome}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 font-medium">CNPJ:</span>
                <span className="font-mono text-slate-700">{assigningLead.cnpj || "Não informado"}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400 font-medium">Contato / Cidade:</span>
                <span className="text-slate-700">{assigningLead.nome} ({assigningLead.cidade || "N/I"})</span>
              </div>
              {assigningLead.parceiroId && (
                <div className="flex justify-between text-xs pt-1.5 border-t border-slate-200/80 mt-1">
                  <span className="text-amber-700 font-bold">Atualmente vinculado a:</span>
                  <span className="font-bold text-amber-900">
                    {assigningLead.parceiroNome || partners.find(p => p.id === assigningLead.parceiroId)?.nome || "Parceiro"}
                  </span>
                </div>
              )}
            </div>

            {/* Select Direct Partner */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Selecione o Parceiro Responsável
              </label>
              {parceirosDiretos.length === 0 ? (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-center text-rose-800 text-xs font-medium">
                  Nenhum parceiro direto encontrado no sistema.
                </div>
              ) : (
                <select
                  value={selectedMasterPartnerId}
                  onChange={(e) => setSelectedMasterPartnerId(e.target.value)}
                  className="w-full text-xs font-bold p-3 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#00A86B]"
                >
                  <option value="">-- Selecione um Parceiro --</option>
                  {parceirosDiretos.map((parceiro) => (
                    <option key={parceiro.id} value={parceiro.id}>
                      {parceiro.nome} ({getPlanName(parceiro.plano)}) - {parceiro.cidade || "Sem Cidade"} - {parceiro.whatsapp || parceiro.email}
                    </option>
                  ))}
                </select>
              )}
              <p className="text-[11px] text-slate-400 italic">
                * Apenas parceiros diretos (sem vínculo com Master) recebem leads direcionados pelo Administrador.
              </p>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssigningLead(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmAssignMaster}
                disabled={!selectedMasterPartnerId || isAssigningMaster || parceirosDiretos.length === 0}
                className="px-5 py-2 text-xs font-extrabold text-white bg-[#0A3D2E] hover:bg-[#00A86B] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                {isAssigningMaster ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Vinculando...
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    Confirmar Direcionamento
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lead Workspace Modal for Credit Queries and IA Diagnosis */}
      {workspaceLead && (
        <LeadWorkspaceModal
          lead={workspaceLead}
          allPartners={partners}
          isAdmin={true}
          onClose={() => { setWorkspaceLead(null); loadPendingReports(); }}
          onRefreshLeads={async () => {
            // Recarga silenciosa e focada apenas nos leads (não derruba a tela com loading global)
            try {
              const leadsSnapshot = await getDocs(query(collection(db, "leads"), orderBy("dataCriacao", "desc")));
              const leadsList = leadsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as Lead[];
              setLeads(leadsList);
              const refreshed = leadsList.find(l => l.id === workspaceLead.id);
              if (refreshed) {
                setWorkspaceLead(refreshed);
                if (selectedLead?.id === refreshed.id) setSelectedLead(refreshed);
              }
            } catch (err) {
              console.warn("Erro ao recarregar leads no Admin após salvar:", err);
            }
          }}
          onLeadUpdated={(updated) => {
            setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
            if (selectedLead?.id === updated.id) {
              setSelectedLead(updated);
            }
            setWorkspaceLead(updated);
          }}
        />
      )}

      {/* Modal de Ajuste Manual de Saldo */}
      {balanceAdjustPartner && (() => {
        const saldoAtual = getPartnerBalance(balanceAdjustPartner);
        const parsed = Number(String(balanceAdjustValue).replace(",", ".").trim());
        const valido = Number.isFinite(parsed) && parsed >= 0 && String(balanceAdjustValue).trim() !== "";
        const diferenca = valido ? Number((parsed - saldoAtual).toFixed(2)) : 0;

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[70] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
              <div className="flex items-start justify-between p-5 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-black text-slate-900 font-display">Ajustar Saldo</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{balanceAdjustPartner.nome}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBalanceAdjustPartner(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Saldo atual (Saldo Geral)</span>
                  <span className="text-2xl font-black font-mono text-slate-900 block mt-1">
                    {formatCurrencyBRL(saldoAtual)}
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1.5">Novo saldo (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={balanceAdjustValue}
                    onChange={(e) => setBalanceAdjustValue(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0A3D2E] focus:outline-hidden font-mono font-bold text-slate-900"
                    placeholder="0.00"
                  />
                  {valido && (
                    <span className={`text-[11px] font-bold block mt-1.5 ${diferenca < 0 ? "text-rose-600" : diferenca > 0 ? "text-emerald-700" : "text-slate-400"}`}>
                      Diferença: {diferenca < 0 ? "−" : diferenca > 0 ? "+" : ""}{formatCurrencyBRL(Math.abs(diferenca))}
                    </span>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1.5">Motivo do ajuste (opcional)</label>
                  <input
                    type="text"
                    value={balanceAdjustReason}
                    onChange={(e) => setBalanceAdjustReason(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-[#0A3D2E] focus:outline-hidden text-sm text-slate-800"
                    placeholder="Ex.: Correção de falha de cobrança"
                  />
                </div>
              </div>

              <div className="flex gap-2 p-5 pt-0">
                <button
                  type="button"
                  onClick={() => setBalanceAdjustPartner(null)}
                  disabled={isSavingBalance}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAdjustPartnerBalance}
                  disabled={!valido || isSavingBalance || userRole === "contador"}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${
                    !valido || isSavingBalance || userRole === "contador"
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-[#0A3D2E] hover:bg-[#0d4f3b] text-white cursor-pointer"
                  }`}
                >
                  {isSavingBalance ? "Salvando..." : "Confirmar ajuste"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}


    </div>
  );
}
