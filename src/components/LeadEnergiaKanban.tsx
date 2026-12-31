import { useEffect, useMemo, type ReactNode } from "react";
import { resumoIntelOportunidade } from "./DossieOportunidadeEnergia";
import type { ResultadoFollowupLead } from "../lib/reguaFollowupEnergia";

const COR_FAIXA: Record<string, string> = {
  critico: "bg-rose-50 text-rose-700 border-rose-200",
  alto: "bg-amber-50 text-amber-700 border-amber-200",
  medio: "bg-emerald-50 text-emerald-700 border-emerald-200",
  leve: "bg-slate-100 text-slate-600 border-slate-200",
};
import { createPortal } from "react-dom";
import { MapPin, Send, X, Zap } from "lucide-react";
import { fichaDocumentosEnviados, fichaDocumentosTotal } from "./FichaLeadEnergiaModal";

/**
 * Card compacto do Kanban solar (ADM e Assessor) + caixa flutuante com a visão completa.
 * O card mostra só o essencial; clique abre o detalhe. Atalhos de WhatsApp e Proposta
 * não abrem o detalhe (stopPropagation).
 */

const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  atendimento: "Em Atendimento",
  contrato_enviado: "Contrato Enviado",
  em_validacao: "Em Validação",
  concluido: "Concluído",
  arquivado: "Cancelado",
  cancelado: "Cancelado",
};

const STATUS_STYLE: Record<string, string> = {
  concluido: "bg-emerald-100 text-emerald-800 border-emerald-200",
  atendimento: "bg-blue-100 text-blue-800 border-blue-200",
  contrato_enviado: "bg-violet-100 text-violet-800 border-violet-200",
  em_validacao: "bg-indigo-100 text-indigo-800 border-indigo-200",
  arquivado: "bg-slate-200 text-slate-600 border-slate-300",
  cancelado: "bg-slate-200 text-slate-600 border-slate-300",
  novo: "bg-amber-100 text-amber-800 border-amber-200",
};

export function nomeCurtoLeadEnergia(lead: any): string {
  const pessoa = String(lead?.ficha?.nomeCompleto || "").trim();
  if (pessoa) return pessoa.split(/\s+/)[0];
  return String(lead?.nomeEmpresa || lead?.nome || "Lead").trim();
}

interface CompactoProps {
  lead: any;
  novidade: boolean;
  followup?: ResultadoFollowupLead | null;
  onOpen: () => void;
  whatsappUrl?: string | null;
  onProposta?: (() => void) | null;
  extra?: ReactNode;
}

export function LeadEnergiaCardCompacto({ lead, novidade, followup, onOpen, whatsappUrl, onProposta, extra }: CompactoProps) {
  const status = lead?.status || "novo";
  const enviados = fichaDocumentosEnviados(lead);
  const total = fichaDocumentosTotal(lead);
  const completo = total > 0 && enviados >= total;
  const local = [lead?.cidade, lead?.estado].filter(Boolean).join(" / ");
  const intel = useMemo(() => resumoIntelOportunidade(lead?.intelOportunidade), [lead?.intelOportunidade]);
  const mostrarBolinhaAzul = !novidade && Boolean(followup?.bolinhaAzul && followup.rotulo);
  const mostrarEsgotado = !novidade && !mostrarBolinhaAzul && Boolean(followup?.esgotado && followup.rotuloEsgotado);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      className="energy-crm-lead relative border rounded-xl p-3 xl:p-2.5 space-y-2 min-w-0 cursor-pointer hover:border-emerald-400 hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
    >
      {novidade && (
        <span className="absolute -top-1 -right-1 z-10 flex w-3 h-3" title="Novidade no Chat operacional" aria-label="Novidade no Chat operacional">
          <span className="absolute inline-flex w-full h-full rounded-full opacity-60 animate-ping" style={{ backgroundColor: "#EF4444" }} />
          <span className="relative inline-flex w-3 h-3 rounded-full border-2" style={{ backgroundColor: "#DC2626", borderColor: "#FFFFFF" }} />
        </span>
      )}
      {mostrarBolinhaAzul && followup?.rotulo && (
        <span className="kanban-dot-followup" title={followup.rotulo} aria-label={followup.rotulo}>
          <span className="kanban-dot-followup-ping" />
          <span className="kanban-dot-followup-core" />
        </span>
      )}
      <div className="flex items-start justify-between gap-2">
        <p className="font-extrabold text-sm text-slate-800 line-clamp-1 min-w-0">{nomeCurtoLeadEnergia(lead)}</p>
        <span className={`shrink-0 border font-extrabold px-1.5 py-0.5 rounded-full text-[9px] uppercase ${STATUS_STYLE[status] || STATUS_STYLE.novo}`}>
          {STATUS_LABEL[status] || status}
        </span>
      </div>
      {mostrarBolinhaAzul && followup?.rotulo && (
        <p className="kanban-selo-followup" title={followup.rotulo}>
          <span className="kanban-selo-followup-dot" aria-hidden="true" />
          <span className="truncate">{followup.rotulo}</span>
        </p>
      )}
      {mostrarEsgotado && followup?.rotuloEsgotado && (
        <p className="kanban-selo-esgotado" title={followup.rotuloEsgotado}>
          <span className="truncate">{followup.rotuloEsgotado}</span>
        </p>
      )}
      <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-semibold text-slate-500">
        {lead?.ramo && <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded uppercase font-extrabold text-[9px] truncate max-w-[140px]">{lead.ramo}</span>}
        {local && <span className="flex items-center gap-0.5 truncate"><MapPin className="w-3 h-3 text-slate-400" />{local}</span>}
        {intel && <span className="bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded font-extrabold text-[9px]">{intel.porte}</span>}
      </div>
      {intel && (
        <div className="flex items-center gap-1.5 flex-wrap text-[9px] font-extrabold">
          <span className={`px-1.5 py-0.5 rounded border ${COR_FAIXA[intel.faixa] || COR_FAIXA.leve}`}>⚡ {intel.kwhMin.toLocaleString("pt-BR")}–{intel.kwhMax.toLocaleString("pt-BR")} kWh/mês</span>
          {lead.intelOportunidade?.estacionamento && <span className="px-1.5 py-0.5 rounded border bg-emerald-50 text-emerald-700 border-emerald-200">🚗 Carport</span>}
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${completo ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
          📋 {enviados}/{total}
        </span>
        <div className="flex items-center gap-1">
          {extra}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              title="WhatsApp"
              aria-label="Abrir WhatsApp"
              className="w-7 h-7 rounded-lg bg-[#25D366] hover:bg-[#128C7E] text-white flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5 fill-current" />
            </a>
          )}
          {onProposta && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onProposta(); }}
              title="Gerar Proposta"
              aria-label="Gerar Proposta"
              className="w-7 h-7 rounded-lg bg-slate-900 hover:bg-slate-700 text-amber-300 flex items-center justify-center cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function LeadEnergiaDetalheModal({ titulo, subtitulo = "PROSFEC Energy · Lead solar", visualCrm = false, onClose, children }: { titulo: string; subtitulo?: string; visualCrm?: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className={`${visualCrm ? "energy-crm-overlay" : ""} fixed inset-0 z-[110] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-6`}
      style={visualCrm ? undefined : { backgroundColor: "rgba(4,29,22,0.6)", backdropFilter: "blur(4px)" }}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`${visualCrm ? "energy-crm-modal" : ""} relative my-auto w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl ring-1 ring-black/5`} style={visualCrm ? undefined : { backgroundColor: "#F4F7F5" }}>
        <div className={`${visualCrm ? "energy-crm-modal-head" : ""} relative flex items-center justify-between gap-3 px-5 sm:px-6 py-4`} style={visualCrm ? undefined : { background: "linear-gradient(120deg, #062B20 0%, #0A3D2E 55%, #0F5A42 100%)" }}>
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: "rgba(183,243,74,0.14)", color: "#B7F34A" }}>
              <Zap className="w-5 h-5 fill-current" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em]" style={{ color: "#B7F34A" }}>{subtitulo}</p>
              <p className="text-lg font-extrabold truncate leading-tight" style={{ color: "#FFFFFF" }}>{titulo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition hover:scale-105"
            style={{ color: "#FFFFFF", backgroundColor: "rgba(255,255,255,0.1)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6 max-h-[84vh] overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
}
