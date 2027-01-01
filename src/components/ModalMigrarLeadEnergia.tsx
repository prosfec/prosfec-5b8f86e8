import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightLeft, RefreshCw, Search, UserCheck, X } from "lucide-react";
import {
  parceirosElegiveisMigracaoEnergia,
  type ParceiroMigracaoEnergia,
} from "../lib/migracaoLeadEnergia";

interface ModalMigrarLeadEnergiaProps {
  lead: {
    id: string;
    nomeEmpresa?: string;
    cnpj?: string;
    cidade?: string;
    estado?: string;
    parceiroId?: string;
    parceiroNome?: string;
  };
  parceiros: ParceiroMigracaoEnergia[];
  salvando: boolean;
  onClose: () => void;
  onConfirm: (destino: ParceiroMigracaoEnergia) => void;
}

export function ModalMigrarLeadEnergia({
  lead,
  parceiros,
  salvando,
  onClose,
  onConfirm,
}: ModalMigrarLeadEnergiaProps) {
  const [busca, setBusca] = useState("");
  const [destinoId, setDestinoId] = useState("");

  const elegiveis = useMemo(
    () => parceirosElegiveisMigracaoEnergia(parceiros, lead.parceiroId, busca),
    [parceiros, lead.parceiroId, busca],
  );

  const destinoSelecionado = useMemo(
    () => elegiveis.find((p) => p.id === destinoId) || null,
    [elegiveis, destinoId],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !salvando) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, salvando]);

  const semVinculo = !lead.parceiroId;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="energy-crm-overlay fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4"
      onClick={() => !salvando && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-migrar-energia-titulo"
    >
      <div
        className="energy-crm-modal energy-crm-form-modal w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <ArrowRightLeft className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 id="modal-migrar-energia-titulo" className="text-sm font-extrabold text-slate-900 truncate">
                {semVinculo ? "Vincular parceiro ao lead" : "Migrar lead de energia"}
              </h3>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                {lead.nomeEmpresa || "Lead sem nome"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={salvando}
            aria-label="Fechar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs space-y-1">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Empresa:</span>
              <span className="font-bold text-slate-800 text-right truncate">{lead.nomeEmpresa || "Não informada"}</span>
            </div>
            {(lead.cidade || lead.estado || lead.cnpj) && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{lead.cnpj ? "CNPJ:" : "Local:"}</span>
                <span className="font-semibold text-slate-700 text-right truncate">
                  {lead.cnpj || [lead.cidade, lead.estado].filter(Boolean).join(" / ")}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2 pt-1.5 mt-1 border-t border-slate-200/80">
              <span className="text-indigo-700 dark:text-indigo-300 font-bold">Responsável atual:</span>
              <span className="font-extrabold text-indigo-900 dark:text-indigo-200 text-right truncate">
                {semVinculo ? "Sem parceiro vinculado" : lead.parceiroNome || "Parceiro"}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="busca-parceiro-migracao" className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Buscar parceiro de destino
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="busca-parceiro-migracao"
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, e-mail, cidade ou WhatsApp..."
                className="w-full pl-9 pr-3 py-2 text-xs font-medium rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {elegiveis.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center text-xs font-semibold text-amber-800">
                Nenhum parceiro ativo encontrado para este filtro.
              </div>
            ) : (
              <select
                aria-label="Selecione o novo parceiro"
                value={destinoId}
                onChange={(e) => setDestinoId(e.target.value)}
                size={Math.min(6, Math.max(3, elegiveis.length))}
                className="w-full text-xs font-semibold p-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
              >
                {elegiveis.map((p) => (
                  <option key={p.id} value={p.id} className="py-1.5 px-2 rounded-md">
                    {p.nome}
                    {p.cidade ? ` · ${p.cidade}` : ""}
                    {p.email ? ` · ${p.email}` : ""}
                  </option>
                ))}
              </select>
            )}
            <p className="text-[11px] text-slate-500">
              O lead sairá da carteira atual, entrará na carteira do novo parceiro e o histórico da transferência ficará registrado no chat.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 dark:bg-slate-950">
          <button
            type="button"
            onClick={onClose}
            disabled={salvando}
            className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl disabled:opacity-40 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => destinoSelecionado && onConfirm(destinoSelecionado)}
            disabled={!destinoSelecionado || salvando}
            className="px-4 py-2 text-xs font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            {salvando ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Migrando...
              </>
            ) : (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                {semVinculo ? "Confirmar vínculo" : "Confirmar migração"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}