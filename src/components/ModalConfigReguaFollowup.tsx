import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Clock, Loader2, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  configReguaFollowupInicial,
  formatarMinutosHora,
  parseHoraMinutos,
  type ConfigReguaFollowup,
} from "../lib/reguaFollowupEnergia";
import { carregarConfigReguaFollowup, salvarConfigReguaFollowup } from "../lib/reguaFollowupFirestore";

interface Props {
  config: ConfigReguaFollowup;
  podeEditar: boolean;
  onSaved: (nova: ConfigReguaFollowup) => void;
}

export function ModalConfigReguaFollowup({ config, podeEditar, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ConfigReguaFollowup>(config);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setCarregando(true);
    setErro("");
    carregarConfigReguaFollowup()
      .then(c => { if (ativo) setDraft(c); })
      .catch(e => { if (ativo) setErro(e instanceof Error ? e.message : "Não foi possível carregar a régua."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!podeEditar || salvando) return;
    if (draft.horarioFimMin <= draft.horarioInicioMin) {
      setErro("O horário final precisa ser posterior ao horário inicial.");
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      const { versao: _v, revisao, ...entrada } = draft;
      const salva = await salvarConfigReguaFollowup(entrada, revisao);
      setDraft(salva);
      onSaved(salva);
      setOpen(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar a régua de follow-up.");
    } finally {
      setSalvando(false);
    }
  }

  function restaurarPadrao() {
    const padrao = configReguaFollowupInicial();
    setDraft(prev => ({ ...padrao, revisao: prev.revisao }));
    setErro("");
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { setOpen(v); if (!v) setErro(""); }}>
      <Dialog.Trigger asChild>
        <button type="button" className="regua-followup-trigger" title="Configurar régua de follow-up">
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Régua de Follow-up</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="simulacao-overlay" />
        <Dialog.Content className="simulacao-modal" aria-describedby={undefined}>
          <div className="simulacao-modal-head">
            <div className="min-w-0">
              <span className="simulacao-eyebrow">BOLINHA AZUL · CONFIGURAÇÃO DA RÉGUA</span>
              <Dialog.Title className="text-lg font-bold mt-0.5">Régua de prazos de follow-up</Dialog.Title>
              <p className="simulacao-muted mt-1">A bolinha azul apenas sinaliza prazos vencidos em horário comercial (seg–sex, America/Araguaina). Nenhuma mensagem é enviada automaticamente.</p>
            </div>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Fechar régua de follow-up"><X className="w-4 h-4" /></Button>
            </Dialog.Close>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {carregando ? (
              <div className="flex items-center justify-center gap-2 py-8 simulacao-muted">
                <Loader2 className="w-4 h-4 animate-spin" /> Carregando configuração…
              </div>
            ) : (
              <>
                <div className="simulacao-editor simulacao-campos space-y-3">
                  <h3 className="flex items-center gap-1.5"><Clock className="w-4 h-4" aria-hidden="true" /> Horário comercial (seg–sex · America/Araguaina)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Início</label>
                      <input type="time" required disabled={!podeEditar} value={formatarMinutosHora(draft.horarioInicioMin)} onChange={e => setDraft({ ...draft, horarioInicioMin: parseHoraMinutos(e.target.value, draft.horarioInicioMin) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Fim</label>
                      <input type="time" required disabled={!podeEditar} value={formatarMinutosHora(draft.horarioFimMin)} onChange={e => setDraft({ ...draft, horarioFimMin: parseHoraMinutos(e.target.value, draft.horarioFimMin) })} />
                    </div>
                  </div>
                </div>

                <div className="simulacao-editor simulacao-campos space-y-3">
                  <h3>Proposta não selecionada e validade</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">1º follow-up (horas úteis)</label>
                      <input type="number" min={1} max={72} required disabled={!podeEditar} value={draft.propostaPrimeiroHorasUteis} onChange={e => setDraft({ ...draft, propostaPrimeiroHorasUteis: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Validade da proposta (dias)</label>
                      <input type="number" min={1} max={30} required disabled={!podeEditar} value={draft.validadePropostaDias} onChange={e => setDraft({ ...draft, validadePropostaDias: Number(e.target.value) })} />
                    </div>
                  </div>
                </div>

                <div className="simulacao-editor simulacao-campos space-y-3">
                  <h3>Contrato aguardando assinatura</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">1º aviso (horas)</label>
                      <input type="number" min={1} max={168} required disabled={!podeEditar} value={draft.contratoPrimeiroHoras} onChange={e => setDraft({ ...draft, contratoPrimeiroHoras: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Repetir a cada (horas)</label>
                      <input type="number" min={1} max={240} required disabled={!podeEditar} value={draft.contratoIntervaloHoras} onChange={e => setDraft({ ...draft, contratoIntervaloHoras: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Máx. de cobranças</label>
                      <input type="number" min={1} max={10} required disabled={!podeEditar} value={draft.contratoMaximo} onChange={e => setDraft({ ...draft, contratoMaximo: Number(e.target.value) })} />
                    </div>
                  </div>
                </div>

                <div className="simulacao-editor simulacao-campos space-y-3">
                  <h3>Pendência sem regularização</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">1º aviso (horas úteis)</label>
                      <input type="number" min={1} max={168} required disabled={!podeEditar} value={draft.pendenciaPrimeiroHorasUteis} onChange={e => setDraft({ ...draft, pendenciaPrimeiroHorasUteis: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">2º aviso (dias úteis)</label>
                      <input type="number" min={1} max={30} required disabled={!podeEditar} value={draft.pendenciaSegundoDiasUteis} onChange={e => setDraft({ ...draft, pendenciaSegundoDiasUteis: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Máx. de cobranças</label>
                      <input type="number" min={1} max={10} required disabled={!podeEditar} value={draft.pendenciaMaximo} onChange={e => setDraft({ ...draft, pendenciaMaximo: Number(e.target.value) })} />
                    </div>
                  </div>
                </div>

                {erro && <p role="alert" className="simulacao-error">{erro}</p>}

                <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                  {podeEditar ? (
                    <Button type="button" variant="outline" size="sm" className="simulacao-button" disabled={salvando} onClick={restaurarPadrao}>
                      <RotateCcw className="w-3.5 h-3.5" /> Restaurar padrão
                    </Button>
                  ) : (
                    <span className="simulacao-muted">Somente administradores podem alterar a régua.</span>
                  )}
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" className="simulacao-button" disabled={salvando} onClick={() => setOpen(false)}>Fechar</Button>
                    {podeEditar && (
                      <Button type="submit" size="sm" className="simulacao-primary" disabled={salvando}>
                        {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Salvar régua
                      </Button>
                    )}
                  </div>
                </div>
              </>
            )}
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}