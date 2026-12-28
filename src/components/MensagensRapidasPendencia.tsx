import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, MessageCircle, Loader2, Pencil, Plus, Send, Trash2, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  catalogoMensagensRapidasInicial,
  LIMITE_TEXTO_MENSAGEM_RAPIDA,
  LIMITE_TITULO_MENSAGEM_RAPIDA,
  type CatalogoMensagensRapidas,
  type CategoriaMensagemMesa,
  type MensagemRapidaPendencia,
} from "../lib/chatEventosEnergia";
import {
  carregarMensagensRapidasPendencia,
  excluirMensagemRapidaPendencia,
  salvarMensagemRapidaPendencia,
} from "../lib/mensagensRapidasPendenciaFirestore";
import type { MotivoFollowupSolar } from "../lib/reguaFollowupEnergia";

interface Props {
  disabled?: boolean;
  categoria?: CategoriaMensagemMesa;
  motivoRecomendado?: MotivoFollowupSolar | null;
  onEnviar: (item: MensagemRapidaPendencia) => Promise<void> | void;
}

export function MensagensRapidasPendencia({ disabled = false, onEnviar, categoria = "pendencia", motivoRecomendado = null }: Props) {
  const followup = categoria === "followup";
  const nome = followup ? "Follow-up" : "Pendência";
  const descricao = followup ? "follow-up" : "pendência";
  const Icone = followup ? MessageCircle : AlertTriangle;
  const [open, setOpen] = useState(false);
  const [catalogo, setCatalogo] = useState<CatalogoMensagensRapidas>(catalogoMensagensRapidasInicial);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [editando, setEditando] = useState<{ id?: string; titulo: string; texto: string } | null>(null);
  const itensOrdenados = followup && motivoRecomendado
    ? [...catalogo.itens].sort((a, b) => Number(b.motivoFollowup === motivoRecomendado) - Number(a.motivoFollowup === motivoRecomendado))
    : catalogo.itens;

  useEffect(() => {
    if (!open) return;
    let ativo = true;
    setCarregando(true);
    setErro("");
    carregarMensagensRapidasPendencia(categoria)
      .then(c => { if (ativo) setCatalogo(c); })
      .catch(e => { if (ativo) setErro(e instanceof Error ? e.message : "Não foi possível carregar as mensagens rápidas."); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [open, categoria]);

  async function salvarModelo(e: React.FormEvent) {
    e.preventDefault();
    if (!editando || salvando) return;
    setSalvando(true);
    setErro("");
    try {
      const proximo = await salvarMensagemRapidaPendencia(editando, catalogo.revisao, categoria);
      setCatalogo(proximo);
      setEditando(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível salvar a mensagem rápida.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluirModelo(item: MensagemRapidaPendencia) {
    if (salvando || !window.confirm(`Excluir a mensagem rápida "${item.titulo}"?`)) return;
    setSalvando(true);
    setErro("");
    try {
      const proximo = await excluirMensagemRapidaPendencia(item.id, catalogo.revisao, categoria);
      setCatalogo(proximo);
      if (editando?.id === item.id) setEditando(null);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível excluir a mensagem rápida.");
    } finally {
      setSalvando(false);
    }
  }

  async function disparar(item: MensagemRapidaPendencia) {
    if (enviandoId || disabled) return;
    setEnviandoId(item.id);
    setErro("");
    try {
      await onEnviar(item);
      setOpen(false);
    } catch (err) {
      setErro(err instanceof Error ? err.message : `Não foi possível enviar ${nome}.`);
    } finally {
      setEnviandoId(null);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditando(null); setErro(""); } }}>
      <Dialog.Trigger asChild>
        <button type="button" disabled={disabled} title={`Mensagens rápidas de ${descricao}`} aria-label={`Mensagens rápidas de ${descricao}`} className={`chat-mensagem-rapida chat-mensagem-rapida-${categoria}`}>
          <Icone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{nome}</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="simulacao-overlay" />
        <Dialog.Content className="simulacao-modal" aria-describedby={undefined}>
          <div className="simulacao-modal-head">
            <div className="min-w-0">
              <span className="simulacao-eyebrow">MESA DE OPERAÇÕES · ENVIO DIRETO</span>
              <Dialog.Title className="text-lg font-bold mt-0.5">Mensagens rápidas de {descricao}</Dialog.Title>
              <p className="simulacao-muted mt-1">Clique em um modelo para enviar o card de {descricao} diretamente no chat.</p>
            </div>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Fechar mensagens rápidas"><X className="w-4 h-4" /></Button>
            </Dialog.Close>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="simulacao-muted">{catalogo.itens.length} {catalogo.itens.length === 1 ? "modelo salvo" : "modelos salvos"}</span>
              {!editando && (
                <Button type="button" size="sm" className="simulacao-primary" onClick={() => { setErro(""); setEditando({ titulo: "", texto: "" }); }}>
                  <Plus className="w-4 h-4" /> Nova mensagem rápida
                </Button>
              )}
            </div>

            {editando && (
              <form onSubmit={salvarModelo} className="simulacao-editor simulacao-campos space-y-3">
                <h3>{editando.id ? "Editar mensagem rápida" : "Nova mensagem rápida"}</h3>
                <div>
                  <label className="block text-xs font-semibold mb-1">Título do card de {descricao}</label>
                  <input type="text" required maxLength={LIMITE_TITULO_MENSAGEM_RAPIDA} placeholder={followup ? "Título do acompanhamento" : "Ex.: Fatura incompleta"} value={editando.titulo} onChange={(e) => setEditando({ ...editando, titulo: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Texto de {descricao}</label>
                  <textarea rows={3} required maxLength={LIMITE_TEXTO_MENSAGEM_RAPIDA} placeholder={followup ? "Escreva a mensagem de acompanhamento para o parceiro..." : "Descreva exatamente o que o parceiro precisa corrigir ou anexar..."} value={editando.texto} onChange={(e) => setEditando({ ...editando, texto: e.target.value })} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" className="simulacao-button" disabled={salvando} onClick={() => { setEditando(null); setErro(""); }}>Cancelar</Button>
                  <Button type="submit" size="sm" className="simulacao-primary" disabled={salvando}>
                    {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Salvar modelo
                  </Button>
                </div>
              </form>
            )}

            {erro && <p role="alert" className="simulacao-error">{erro}</p>}

            {carregando ? (
              <div className="flex items-center justify-center gap-2 py-8 simulacao-muted">
                <Loader2 className="w-4 h-4 animate-spin" /> Carregando modelos…
              </div>
            ) : catalogo.itens.length === 0 ? (
              <p className="simulacao-muted text-center py-6">Nenhuma mensagem rápida cadastrada ainda. Crie a primeira acima para agilizar os avisos de {descricao}.</p>
            ) : (
              <ul className="space-y-2.5">
                {itensOrdenados.map(item => {
                  const recomendado = followup && Boolean(motivoRecomendado && item.motivoFollowup === motivoRecomendado);
                  return (
                  <li key={item.id} className={`simulacao-editor flex items-start gap-3 justify-between${recomendado ? " chat-rapida-recomendada" : ""}`}>
                    <button type="button" disabled={!!enviandoId || salvando} onClick={() => disparar(item)} className="flex-1 min-w-0 text-left cursor-pointer disabled:opacity-50 group">
                      <div className="flex items-center gap-1.5 font-bold text-sm flex-wrap">
                        <Icone className={`w-4 h-4 shrink-0 chat-rapida-icone-${categoria}`} aria-hidden="true" />
                        <span className="truncate group-hover:underline">{item.titulo}</span>
                        {recomendado && <span className="chat-rapida-badge-recomendado">Motivo ativo</span>}
                      </div>
                      <p className="simulacao-muted mt-1 whitespace-pre-wrap break-words">{item.texto}</p>
                      <span className={`inline-flex items-center gap-1 text-xs font-bold mt-2 chat-rapida-icone-${categoria}`}>
                        {enviandoId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                        {enviandoId === item.id ? "Enviando…" : "Clique para enviar agora"}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button type="button" variant="ghost" size="icon" aria-label={`Editar ${item.titulo}`} disabled={salvando || !!enviandoId} onClick={() => { setErro(""); setEditando({ id: item.id, titulo: item.titulo, texto: item.texto }); }}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Excluir ${item.titulo}`} className="text-red-600 hover:text-red-700" disabled={salvando || !!enviandoId} onClick={() => excluirModelo(item)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}